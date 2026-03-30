from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class MeetingOut(BaseModel):
    id: UUID
    user_id: UUID
    computer_id: UUID | None = None
    title: str | None = None
    recorded_at: datetime
    duration_seconds: int | None = None
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class MeetingStatusOut(BaseModel):
    id: UUID
    status: str

    model_config = {"from_attributes": True}


class MeetingDetailOut(MeetingOut):
    transcript: "TranscriptOut | None" = None
    analysis: "AnalysisOut | None" = None


class TranscriptOut(BaseModel):
    id: UUID
    full_text: str | None = None
    language: str
    segments: list | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AnalysisOut(BaseModel):
    id: UUID
    summary: str | None = None
    meeting_type: str | None = None
    key_topics: list | None = None
    action_items: list | None = None
    decisions: list | None = None
    follow_ups: list | None = None
    questions: list | None = None
    keywords: list | None = None
    sentiment_timeline: list | None = None
    speaker_stats: dict | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


MeetingDetailOut.model_rebuild()
