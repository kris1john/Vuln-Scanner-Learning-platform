import traceback
from datetime import datetime

import aiohttp

from app.engine.base_plugin import BasePlugin
from app.models.scan_log import ScanLog, ScanLogLevel
from app.models.scan_task import ScanTask, ScanStatus
from app.models.vulnerability import Vulnerability, Severity
from app.websocket.manager import ConnectionManager


class Scanner:
    def __init__(
        self,
        plugins: list[BasePlugin],
        ws_manager: ConnectionManager,
        db_session_factory,
    ):
        self.plugins = plugins
        self.ws_manager = ws_manager
        self.db_session_factory = db_session_factory

    async def _record_log(
        self,
        task_id: str,
        message: str,
        level: ScanLogLevel = ScanLogLevel.info,
        plugin_name: str | None = None,
        progress: int | None = None,
    ) -> None:
        async with self.db_session_factory() as db:
            log = ScanLog(
                scan_task_id=task_id,
                level=level,
                message=message,
                plugin_name=plugin_name,
                progress=progress,
            )
            db.add(log)
            await db.commit()
            await db.refresh(log)

        await self.ws_manager.broadcast(task_id, {
            "type": "scan_log",
            "data": {
                "id": log.id,
                "level": log.level.value,
                "message": log.message,
                "plugin_name": log.plugin_name,
                "progress": log.progress,
                "created_at": log.created_at.isoformat(),
            },
        })

    async def run_scan(self, task_id: str, target_url: str) -> None:
        try:
            async with self.db_session_factory() as db:
                task = await db.get(ScanTask, task_id)
                if not task:
                    return
                task.status = ScanStatus.running
                task.started_at = datetime.utcnow()
                task.progress = 0
                await db.commit()

            await self.ws_manager.broadcast(task_id, {
                "type": "scan_started",
                "data": {"target_url": target_url},
            })
            await self._record_log(task_id, f"扫描任务启动，目标：{target_url}", progress=0)

            total_plugins = len(self.plugins)
            all_findings: list[dict] = []

            connector = aiohttp.TCPConnector(limit=10, limit_per_host=5)
            async with aiohttp.ClientSession(connector=connector) as session:
                for idx, plugin in enumerate(self.plugins):
                    await self.ws_manager.broadcast(task_id, {
                        "type": "plugin_start",
                        "data": {"plugin_name": plugin.name},
                    })
                    await self._record_log(
                        task_id,
                        f"开始执行插件：{plugin.name}",
                        plugin_name=plugin.name,
                        progress=int((idx / total_plugins) * 100),
                    )

                    async with self.db_session_factory() as db:
                        task = await db.get(ScanTask, task_id)
                        if task:
                            task.current_step = f"正在执行 {plugin.name} 检测..."
                            task.progress = int((idx / total_plugins) * 100)
                            await db.commit()

                    async def plugin_progress(pct: int, step: str):
                        base = int((idx / total_plugins) * 100)
                        overall = base + int(pct / total_plugins)
                        async with self.db_session_factory() as db:
                            t = await db.get(ScanTask, task_id)
                            if t:
                                t.progress = min(overall, 99)
                                t.current_step = step
                                await db.commit()
                        await self.ws_manager.broadcast(task_id, {
                            "type": "progress",
                            "data": {"progress": min(overall, 99), "current_step": step},
                        })
                        await self._record_log(
                            task_id,
                            step,
                            plugin_name=plugin.name,
                            progress=min(overall, 99),
                        )

                    try:
                        findings = await plugin.scan(target_url, session, plugin_progress)
                    except Exception:
                        findings = []
                        error = traceback.format_exc()[:500]
                        await self.ws_manager.broadcast(task_id, {
                            "type": "plugin_error",
                            "data": {
                                "plugin_name": plugin.name,
                                "error": error,
                            },
                        })
                        await self._record_log(
                            task_id,
                            f"插件执行异常：{error}",
                            level=ScanLogLevel.error,
                            plugin_name=plugin.name,
                        )

                    async with self.db_session_factory() as db:
                        for vuln_dict in findings:
                            vuln = Vulnerability(
                                scan_task_id=task_id,
                                plugin_name=vuln_dict["plugin_name"],
                                vuln_type=vuln_dict["vuln_type"],
                                severity=Severity(vuln_dict["severity"]),
                                title=vuln_dict["title"],
                                description=vuln_dict["description"],
                                url=vuln_dict["url"],
                                parameter=vuln_dict.get("parameter"),
                                evidence=vuln_dict["evidence"],
                                remediation=vuln_dict["remediation"],
                            )
                            db.add(vuln)
                        await db.commit()

                    all_findings.extend(findings)

                    await self.ws_manager.broadcast(task_id, {
                        "type": "plugin_complete",
                        "data": {"plugin_name": plugin.name, "findings": len(findings)},
                    })
                    await self._record_log(
                        task_id,
                        f"插件 {plugin.name} 执行完成，发现 {len(findings)} 个问题",
                        level=ScanLogLevel.success,
                        plugin_name=plugin.name,
                    )

                    for v in findings:
                        await self.ws_manager.broadcast(task_id, {
                            "type": "vuln_found",
                            "data": {
                                "id": str(v.get("id", "")),
                                "plugin_name": v["plugin_name"],
                                "vuln_type": v["vuln_type"],
                                "severity": v["severity"],
                                "title": v["title"],
                                "url": v["url"],
                                "parameter": v.get("parameter"),
                            },
                        })

            async with self.db_session_factory() as db:
                task = await db.get(ScanTask, task_id)
                if task:
                    task.status = ScanStatus.completed
                    task.progress = 100
                    task.current_step = "扫描完成"
                    task.completed_at = datetime.utcnow()
                    await db.commit()

            await self.ws_manager.broadcast(task_id, {
                "type": "scan_complete",
                "data": {"status": "completed", "total_findings": len(all_findings)},
            })
            await self._record_log(
                task_id,
                f"扫描完成，共发现 {len(all_findings)} 个问题",
                level=ScanLogLevel.success,
                progress=100,
            )
        except Exception:
            error = traceback.format_exc()[:1000]
            async with self.db_session_factory() as db:
                task = await db.get(ScanTask, task_id)
                if task:
                    task.status = ScanStatus.failed
                    task.error_message = error
                    task.completed_at = datetime.utcnow()
                    await db.commit()

            await self.ws_manager.broadcast(task_id, {
                "type": "scan_error",
                "data": {"error": error},
            })
            await self._record_log(
                task_id,
                f"扫描失败：{error}",
                level=ScanLogLevel.error,
            )
