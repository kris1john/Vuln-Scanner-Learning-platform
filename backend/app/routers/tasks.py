import asyncio
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.scan_task import ScanTask, ScanStatus, ScanType
from app.schemas.scan_task import ScanTaskCreate, ScanTaskResponse, ScanTaskListResponse
from app.security import validate_scan_target
from app.services.scan_service import SUPPORTED_SCAN_TYPES, create_scanner

router = APIRouter(prefix="/api/v1/tasks", tags=["tasks"])

TASK_SORT_COLUMNS = {
    "created_at": ScanTask.created_at,
    "started_at": ScanTask.started_at,
    "completed_at": ScanTask.completed_at,
    "target_url": ScanTask.target_url,
    "scan_type": ScanTask.scan_type,
    "status": ScanTask.status,
    "progress": ScanTask.progress,
}

SEVERITY_LABELS = {
    "critical": "严重",
    "high": "高危",
    "medium": "中危",
    "low": "低危",
    "info": "信息",
}


def build_markdown_report(task: ScanTask) -> str:
    lines = [
        f"# 扫描报告：{task.target_url}",
        "",
        "## 任务信息",
        "",
        f"- 任务 ID：`{task.id}`",
        f"- 扫描类型：`{task.scan_type.value}`",
        f"- 当前状态：`{task.status.value}`",
        f"- 进度：{task.progress}%",
        f"- 创建时间：{task.created_at}",
        f"- 开始时间：{task.started_at or '未记录'}",
        f"- 完成时间：{task.completed_at or '未记录'}",
        "",
        "## 风险统计",
        "",
    ]

    severity_counts = {key: 0 for key in SEVERITY_LABELS}
    for vuln in task.vulnerabilities:
        severity_counts[vuln.severity.value] += 1
    for severity, label in SEVERITY_LABELS.items():
        lines.append(f"- {label}：{severity_counts[severity]}")

    lines.extend(["", "## 发现详情", ""])
    if not task.vulnerabilities:
        lines.append("本次扫描未发现漏洞。")
    for index, vuln in enumerate(task.vulnerabilities, start=1):
        lines.extend([
            f"### {index}. {vuln.title}",
            "",
            f"- 严重度：{SEVERITY_LABELS.get(vuln.severity.value, vuln.severity.value)}",
            f"- 插件：`{vuln.plugin_name}`",
            f"- 类型：{vuln.vuln_type}",
            f"- URL：`{vuln.url}`",
            f"- 参数：`{vuln.parameter or '无'}`",
            "",
            "**说明**",
            "",
            vuln.description,
            "",
            "**证据**",
            "",
            "```text",
            vuln.evidence,
            "```",
            "",
            "**修复建议**",
            "",
            vuln.remediation,
            "",
        ])

    lines.extend(["## 扫描过程日志", ""])
    if not task.logs:
        lines.append("暂无扫描过程日志。")
    for log in sorted(task.logs, key=lambda item: item.created_at):
        plugin = f" [{log.plugin_name}]" if log.plugin_name else ""
        progress = f" ({log.progress}%)" if log.progress is not None else ""
        lines.append(f"- {log.created_at} `{log.level.value}`{plugin}{progress}：{log.message}")

    lines.extend([
        "",
        "## 学习用途声明",
        "",
        "本报告仅用于授权目标的安全学习、测试和加固参考。请勿用于未授权扫描。",
        "",
    ])
    return "\n".join(lines)


@router.post("/", response_model=ScanTaskResponse, status_code=201)
async def create_task(data: ScanTaskCreate, db: AsyncSession = Depends(get_db)):
    try:
        await validate_scan_target(data.target_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    task = ScanTask(
        target_url=data.target_url,
        scan_type=ScanType(data.scan_type),
        status=ScanStatus.pending,
    )
    db.add(task)
    await db.commit()

    # Re-query with eager loading to avoid lazy-load in async context
    query = (
        select(ScanTask)
        .where(ScanTask.id == task.id)
        .options(selectinload(ScanTask.vulnerabilities), selectinload(ScanTask.logs))
    )
    result = await db.execute(query)
    task = result.scalar_one()

    # Run scan in background
    scanner = create_scanner(data.scan_type)
    asyncio.create_task(scanner.run_scan(task.id, task.target_url))

    return task


@router.get("/", response_model=ScanTaskListResponse)
async def list_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: ScanStatus | None = Query(None),
    sort_by: Literal[
        "created_at",
        "started_at",
        "completed_at",
        "target_url",
        "scan_type",
        "status",
        "progress",
    ] = Query("created_at"),
    order: Literal["asc", "desc"] = Query("desc"),
    db: AsyncSession = Depends(get_db),
):
    base_query = select(ScanTask).options(
        selectinload(ScanTask.vulnerabilities), selectinload(ScanTask.logs)
    )

    if status:
        base_query = base_query.where(ScanTask.status == status)

    # Count total
    count_query = select(func.count()).select_from(ScanTask)
    if status:
        count_query = count_query.where(ScanTask.status == status)
    total = (await db.execute(count_query)).scalar() or 0

    # Sort
    sort_col = TASK_SORT_COLUMNS[sort_by]
    if order == "asc":
        base_query = base_query.order_by(sort_col.asc())
    else:
        base_query = base_query.order_by(sort_col.desc())

    offset = (page - 1) * page_size
    base_query = base_query.offset(offset).limit(page_size)

    result = await db.execute(base_query)
    tasks = result.scalars().unique().all()

    return ScanTaskListResponse(
        items=[ScanTaskResponse.model_validate(t) for t in tasks],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{task_id}", response_model=ScanTaskResponse)
async def get_task(task_id: str, db: AsyncSession = Depends(get_db)):
    query = (
        select(ScanTask)
        .where(ScanTask.id == task_id)
        .options(selectinload(ScanTask.vulnerabilities), selectinload(ScanTask.logs))
    )
    result = await db.execute(query)
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return ScanTaskResponse.model_validate(task)


@router.get("/{task_id}/report")
async def export_task_report(task_id: str, db: AsyncSession = Depends(get_db)):
    query = (
        select(ScanTask)
        .where(ScanTask.id == task_id)
        .options(selectinload(ScanTask.vulnerabilities), selectinload(ScanTask.logs))
    )
    result = await db.execute(query)
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    content = build_markdown_report(task)
    return Response(
        content=content,
        media_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="scan-report-{task.id}.md"',
        },
    )


@router.delete("/{task_id}", status_code=204)
async def delete_task(task_id: str, db: AsyncSession = Depends(get_db)):
    query = select(ScanTask).where(ScanTask.id == task_id)
    result = await db.execute(query)
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    await db.delete(task)
    await db.commit()
    return None


@router.post("/{task_id}/retry", response_model=ScanTaskResponse, status_code=201)
async def retry_task(task_id: str, db: AsyncSession = Depends(get_db)):
    query = select(ScanTask).where(ScanTask.id == task_id)
    result = await db.execute(query)
    original = result.scalar_one_or_none()
    if not original:
        raise HTTPException(status_code=404, detail="Task not found")
    if original.scan_type.value not in SUPPORTED_SCAN_TYPES:
        raise HTTPException(status_code=400, detail="该扫描类型暂未实现，无法重试")

    try:
        await validate_scan_target(original.target_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    new_task = ScanTask(
        target_url=original.target_url,
        scan_type=original.scan_type,
        status=ScanStatus.pending,
    )
    db.add(new_task)
    await db.commit()

    query2 = (
        select(ScanTask)
        .where(ScanTask.id == new_task.id)
        .options(selectinload(ScanTask.vulnerabilities), selectinload(ScanTask.logs))
    )
    result2 = await db.execute(query2)
    new_task = result2.scalar_one()

    scanner = create_scanner(str(original.scan_type.value))
    asyncio.create_task(scanner.run_scan(new_task.id, new_task.target_url))

    return ScanTaskResponse.model_validate(new_task)
