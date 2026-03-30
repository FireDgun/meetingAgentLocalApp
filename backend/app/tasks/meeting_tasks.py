"""Celery tasks for meeting processing (transcription + analysis)."""
import asyncio
import logging
import uuid

from app.worker import celery_app

logger = logging.getLogger(__name__)


def _run_async(coro):
    """Helper to run async code in sync Celery task."""
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()


@celery_app.task(
    bind=True,
    max_retries=3,
    default_retry_delay=60,
    soft_time_limit=1500,  # 25 min soft limit
    time_limit=1800,       # 30 min hard limit
)
def process_meeting_task(self, meeting_id: str, file_path: str, user_id: str):
    """Background task: transcribe + analyze a meeting via Celery."""
    try:
        _run_async(_process_meeting_async(meeting_id, file_path, user_id))
    except Exception as exc:
        logger.error(f"Meeting processing failed for {meeting_id}: {exc}")
        # Use Celery's retry mechanism with exponential backoff
        raise self.retry(exc=exc, countdown=60 * (2 ** self.request.retries))


async def _process_meeting_async(meeting_id: str, file_path: str, user_id: str):
    """Async implementation of meeting processing."""
    from app.database import async_session
    from app.models.meeting import Meeting
    from app.models.meeting_analysis import MeetingAnalysis
    from app.models.transcript import Transcript
    from app.services.gemini_service import transcribe_audio, analyze_video
    from app.services.meeting_service import log_usage
    from sqlalchemy import select

    mid = uuid.UUID(meeting_id)
    uid = uuid.UUID(user_id)

    async with async_session() as db:
        try:
            # Update status to transcribing
            result = await db.execute(select(Meeting).where(Meeting.id == mid))
            meeting = result.scalar_one()
            meeting.status = "transcribing"
            await db.commit()

            # Transcribe
            transcription = await transcribe_audio(file_path)

            transcript = Transcript(
                meeting_id=mid,
                full_text=transcription["full_text"],
                language="he",
                segments=transcription["segments"],
            )
            db.add(transcript)
            meeting.status = "transcribed"
            await db.commit()

            # Analyze
            meeting.status = "analyzing"
            await db.commit()

            analysis_data = await analyze_video(file_path, transcription["full_text"])

            analysis = MeetingAnalysis(
                meeting_id=mid,
                summary=analysis_data.get("summary"),
                meeting_type=analysis_data.get("meeting_type", "general"),
                key_topics=analysis_data.get("key_topics"),
                action_items=analysis_data.get("action_items"),
                decisions=analysis_data.get("decisions"),
                follow_ups=analysis_data.get("follow_ups"),
                questions=analysis_data.get("questions"),
                keywords=analysis_data.get("keywords"),
                sentiment_timeline=analysis_data.get("sentiment_timeline"),
                speaker_stats=analysis_data.get("speaker_stats"),
            )
            db.add(analysis)
            meeting.status = "ready"
            await db.commit()

            # Log usage
            await log_usage(uid, mid, meeting.duration_seconds or 0, db)

        except Exception as e:
            # Set meeting status to error so the user knows
            try:
                meeting.status = "error"
                await db.commit()
            except Exception:
                pass  # DB may be in a broken state
            raise  # Re-raise so Celery retry mechanism can handle it
