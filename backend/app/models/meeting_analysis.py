import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import relationship

from app.database import Base


class MeetingAnalysis(Base):
    __tablename__ = "meeting_analyses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    meeting_id = Column(UUID(as_uuid=True), ForeignKey("meetings.id", ondelete="CASCADE"), unique=True, nullable=False)
    summary = Column(Text)
    meeting_type = Column(String, default="general")
    key_topics = Column(JSONB)
    action_items = Column(JSONB)
    decisions = Column(JSONB)
    follow_ups = Column(JSONB)
    questions = Column(JSONB)
    keywords = Column(JSONB)
    sentiment_timeline = Column(JSONB)
    speaker_stats = Column(JSONB)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    meeting = relationship("Meeting", back_populates="analysis")
