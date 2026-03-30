import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    computer_id = Column(UUID(as_uuid=True), ForeignKey("computers.id", ondelete="SET NULL"), nullable=True)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255))
    recorded_at = Column(DateTime, nullable=False, index=True)
    duration_seconds = Column(Integer)
    local_video_path = Column(Text)
    status = Column(String(50), default="uploaded", index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="meetings")
    computer = relationship("Computer", back_populates="meetings")
    transcript = relationship("Transcript", back_populates="meeting", uselist=False, cascade="all, delete-orphan", passive_deletes=True)
    analysis = relationship("MeetingAnalysis", back_populates="meeting", uselist=False, cascade="all, delete-orphan", passive_deletes=True)
    usage_logs = relationship("UsageLog", back_populates="meeting", cascade="all, delete-orphan", passive_deletes=True)
