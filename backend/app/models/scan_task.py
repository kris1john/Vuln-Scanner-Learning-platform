import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class ScanStatus(str, enum.Enum):
    pending = "pending"
    running = "running"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


class ScanType(str, enum.Enum):
    full = "full"
    xss = "xss"
    sqli = "sqli"
    csrf = "csrf"
    headers = "headers"
    ports = "ports"


class ScanTask(Base):
    __tablename__ = "scan_tasks"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    target_url: Mapped[str] = mapped_column(String(2048), nullable=False)
    scan_type: Mapped[ScanType] = mapped_column(
        Enum(ScanType, create_constraint=False), nullable=False, default=ScanType.full
    )
    status: Mapped[ScanStatus] = mapped_column(
        Enum(ScanStatus, create_constraint=False),
        nullable=False,
        default=ScanStatus.pending,
    )
    progress: Mapped[int] = mapped_column(Integer, default=0)
    current_step: Mapped[str | None] = mapped_column(String(100), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=func.now()
    )

    vulnerabilities: Mapped[list["Vulnerability"]] = relationship(
        "Vulnerability", back_populates="scan_task", cascade="all, delete-orphan"
    )
    logs: Mapped[list["ScanLog"]] = relationship(
        "ScanLog", back_populates="scan_task", cascade="all, delete-orphan"
    )
