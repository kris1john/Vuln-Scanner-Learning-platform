from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class ScanTaskCreate(BaseModel):
    target_url: str = Field(..., max_length=2048, pattern=r"^https?://")
    scan_type: Literal["full", "xss", "sqli", "headers"] = "full"


class VulnerabilityBrief(BaseModel):
    id: str
    plugin_name: str
    vuln_type: str
    severity: str
    title: str
    description: str
    url: str
    parameter: str | None = None
    evidence: str
    remediation: str

    model_config = {"from_attributes": True}


class ScanLogResponse(BaseModel):
    id: str
    level: str
    message: str
    plugin_name: str | None = None
    progress: int | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ScanTaskResponse(BaseModel):
    id: str
    target_url: str
    scan_type: str
    status: str
    progress: int
    current_step: str | None = None
    error_message: str | None = None
    started_at: datetime | None = None
    completed_at: datetime | None = None
    created_at: datetime
    vulnerabilities: list[VulnerabilityBrief] = []
    logs: list[ScanLogResponse] = []

    model_config = {"from_attributes": True}


class ScanTaskListResponse(BaseModel):
    items: list[ScanTaskResponse]
    total: int
    page: int
    page_size: int
