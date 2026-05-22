from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.vulnerability import Vulnerability, Severity
from app.schemas.vulnerability import VulnerabilityResponse

router = APIRouter(prefix="/api/v1/tasks/{task_id}/vulnerabilities", tags=["vulnerabilities"])


@router.get("/", response_model=list[VulnerabilityResponse])
async def list_vulnerabilities(
    task_id: str,
    severity: str | None = Query(None),
    plugin_name: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    query = select(Vulnerability).where(Vulnerability.scan_task_id == task_id)

    if severity:
        query = query.where(Vulnerability.severity == severity)
    if plugin_name:
        query = query.where(Vulnerability.plugin_name == plugin_name)

    query = query.order_by(
        Vulnerability.severity.asc(), Vulnerability.created_at.desc()
    )

    result = await db.execute(query)
    vulns = result.scalars().all()
    return [VulnerabilityResponse.model_validate(v) for v in vulns]
