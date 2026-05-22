import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class ScanLogLevel(str, enum.Enum):
    info = "info"
    success = "success"
    warning = "warning"
    error = "error"


class ScanLog(Base):
    __tablename__ = "scan_logs"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    scan_task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("scan_tasks.id", ondelete="CASCADE"), nullable=False
    )
    level: Mapped[ScanLogLevel] = mapped_column(
        Enum(ScanLogLevel, create_constraint=False), nullable=False, default=ScanLogLevel.info
    )
    message: Mapped[str] = mapped_column(Text, nullable=False)
    plugin_name: Mapped[str | None] = mapped_column(String(50), nullable=True)
    progress: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=func.now()
    )

    scan_task: Mapped["ScanTask"] = relationship("ScanTask", back_populates="logs")
