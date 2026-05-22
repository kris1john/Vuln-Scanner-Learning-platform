from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.scan_task import ScanTask, ScanStatus
from app.models.vulnerability import Vulnerability, Severity

router = APIRouter(prefix="/api/v1/stats", tags=["stats"])


@router.get("/")
async def get_stats(db: AsyncSession = Depends(get_db)):
    total_scans = (await db.execute(select(func.count()).select_from(ScanTask))).scalar() or 0
    completed_scans = (
        await db.execute(
            select(func.count()).select_from(ScanTask).where(ScanTask.status == ScanStatus.completed)
        )
    ).scalar() or 0
    total_vulns = (
        await db.execute(select(func.count()).select_from(Vulnerability))
    ).scalar() or 0

    # By severity
    severity_counts: dict[str, int] = {}
    for sev in Severity:
        count = (
            await db.execute(
                select(func.count()).select_from(Vulnerability).where(Vulnerability.severity == sev)
            )
        ).scalar() or 0
        severity_counts[sev.value] = count

    # By plugin type
    plugin_result = await db.execute(
        select(Vulnerability.plugin_name, func.count())
        .group_by(Vulnerability.plugin_name)
    )
    by_type = {row[0]: row[1] for row in plugin_result}

    # Recent scans
    recent_result = await db.execute(
        select(ScanTask).order_by(ScanTask.created_at.desc()).limit(5)
    )
    recent_scans = []
    for t in recent_result.scalars().all():
        recent_scans.append({
            "id": t.id,
            "target_url": t.target_url,
            "status": t.status.value,
            "scan_type": t.scan_type.value,
            "created_at": t.created_at.isoformat(),
        })

    return {
        "total_scans": total_scans,
        "completed_scans": completed_scans,
        "total_vulnerabilities": total_vulns,
        "by_severity": severity_counts,
        "by_type": by_type,
        "recent_scans": recent_scans,
    }
