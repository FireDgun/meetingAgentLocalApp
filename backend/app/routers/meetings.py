import logging
import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.meeting import Meeting
from app.models.meeting_analysis import MeetingAnalysis
from app.models.transcript import Transcript
from app.models.user import User
from app.schemas.meeting import MeetingDetailOut, MeetingOut, MeetingStatusOut
from app.services.gemini_service import transcribe_audio, analyze_video
from app.services.meeting_service import check_usage_limits, log_usage

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/meetings", tags=["meetings"])

# Allowed file extensions and MIME types for uploads
ALLOWED_EXTENSIONS = {".mp4", ".mp3", ".wav", ".webm", ".m4a", ".ogg", ".mpeg"}
ALLOWED_MIME_TYPES = {
    "video/mp4", "video/webm",
    "audio/mpeg", "audio/mp3", "audio/wav", "audio/webm",
    "audio/mp4", "audio/m4a", "audio/ogg", "audio/x-m4a",
}


def _cleanup_file(file_path: str) -> None:
    """Safely delete an uploaded file."""
    try:
        if file_path and os.path.exists(file_path):
            os.remove(file_path)
    except OSError as e:
        logger.warning(f"Failed to delete file {file_path}: {e}")


async def _process_meeting(meeting_id: uuid.UUID, file_path: str, user_id: uuid.UUID):
    """Background task: transcribe + analyze a meeting."""
    from app.database import async_session

    async with async_session() as db:
        try:
            # Update status to transcribing
            result = await db.execute(select(Meeting).where(Meeting.id == meeting_id))
            meeting = result.scalar_one()
            meeting.status = "transcribing"
            await db.commit()

            # Transcribe
            transcription = await transcribe_audio(file_path)

            transcript = Transcript(
                meeting_id=meeting_id,
                full_text=transcription["full_text"],
                language="he",
                segments=transcription["segments"],
            )
            db.add(transcript)
            meeting.status = "transcribed"
            await db.commit()

            # Analyze (send video/audio to Gemini for full visual + audio analysis)
            meeting.status = "analyzing"
            await db.commit()

            analysis_data = await analyze_video(file_path, transcription["full_text"])

            analysis = MeetingAnalysis(
                meeting_id=meeting_id,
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
            await log_usage(user_id, meeting_id, meeting.duration_seconds or 0, db)

        except Exception as e:
            meeting.status = "error"
            await db.commit()
            raise


@router.post("/upload", response_model=MeetingOut, status_code=status.HTTP_201_CREATED)
async def upload_meeting(
    file: UploadFile,
    title: str = Query(None),
    computer_id: str = Query(None),
    duration_seconds: int = Query(None),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Check usage limits
    limit_error = await check_usage_limits(user.id, db)
    if limit_error:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=limit_error)

    # Validate file type
    file_ext = os.path.splitext(file.filename or "recording.mp4")[1].lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"INVALID_FILE_TYPE",
        )

    if file.content_type and file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"INVALID_FILE_TYPE",
        )

    # Save uploaded file with sanitized name
    file_id = str(uuid.uuid4())
    file_path = os.path.join(settings.UPLOAD_DIR, f"{file_id}{file_ext}")

    content = await file.read()

    # Verify file size doesn't exceed limit
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="FILE_TOO_LARGE",
        )

    with open(file_path, "wb") as f:
        f.write(content)

    # Create meeting record
    meeting = Meeting(
        user_id=user.id,
        computer_id=uuid.UUID(computer_id) if computer_id else None,
        title=title or f"Meeting {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M')}",
        recorded_at=datetime.now(timezone.utc),
        duration_seconds=duration_seconds,
        local_video_path=file_path,  # Store server-side path for cleanup
        status="uploaded",
    )
    db.add(meeting)
    await db.commit()
    await db.refresh(meeting)

    # Start background processing
    if settings.TASK_BACKEND == "celery":
        from app.tasks.meeting_tasks import process_meeting_task
        process_meeting_task.delay(str(meeting.id), file_path, str(user.id))
    else:
        background_tasks.add_task(_process_meeting, meeting.id, file_path, user.id)

    return meeting


@router.get("", response_model=list[MeetingOut])
async def list_meetings(
    date_from: str = Query(None),
    date_to: str = Query(None),
    meeting_status: str = Query(None, alias="status"),
    computer_id: str = Query(None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Meeting).where(Meeting.user_id == user.id).order_by(Meeting.recorded_at.desc())

    if date_from:
        query = query.where(Meeting.recorded_at >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.where(Meeting.recorded_at <= datetime.fromisoformat(date_to))
    if meeting_status:
        query = query.where(Meeting.status == meeting_status)
    if computer_id:
        query = query.where(Meeting.computer_id == uuid.UUID(computer_id))

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{meeting_id}", response_model=MeetingDetailOut)
async def get_meeting(
    meeting_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Meeting)
        .options(selectinload(Meeting.transcript), selectinload(Meeting.analysis))
        .where(Meeting.id == meeting_id, Meeting.user_id == user.id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MEETING_NOT_FOUND")
    return meeting


@router.get("/{meeting_id}/status", response_model=MeetingStatusOut)
async def get_meeting_status(
    meeting_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Meeting).where(Meeting.id == meeting_id, Meeting.user_id == user.id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MEETING_NOT_FOUND")
    return meeting


@router.patch("/{meeting_id}", response_model=MeetingOut)
async def update_meeting(
    meeting_id: uuid.UUID,
    title: str = Query(None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Meeting).where(Meeting.id == meeting_id, Meeting.user_id == user.id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MEETING_NOT_FOUND")

    if title is not None:
        meeting.title = title
    await db.commit()
    await db.refresh(meeting)
    return meeting


@router.delete("/{meeting_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_meeting(
    meeting_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Meeting).where(Meeting.id == meeting_id, Meeting.user_id == user.id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MEETING_NOT_FOUND")

    # Clean up uploaded file from disk
    if meeting.local_video_path:
        _cleanup_file(meeting.local_video_path)

    await db.delete(meeting)
    await db.commit()


@router.get("/search/all")
async def search_meetings(
    q: str = Query(..., min_length=1),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Search meetings by title, transcript text, or topics.

    Uses PostgreSQL full-text search (tsvector/tsquery) for queries with 3+ characters.
    Falls back to ILIKE for very short queries (1-2 chars) where full-text search is less effective.
    """
    use_fts = len(q.strip()) >= 3

    if use_fts:
        # PostgreSQL full-text search for longer queries
        search_query = func.plainto_tsquery('english', q)

        # Search in meeting titles using tsvector
        title_vector = func.to_tsvector('english', Meeting.title)
        title_result = await db.execute(
            select(Meeting)
            .where(Meeting.user_id == user.id)
            .where(title_vector.op('@@')(search_query))
            .order_by(Meeting.recorded_at.desc())
            .limit(20)
        )
        title_matches = title_result.scalars().all()

        # Search in transcripts using tsvector
        transcript_vector = func.to_tsvector('english', Transcript.full_text)
        transcript_result = await db.execute(
            select(Meeting)
            .join(Transcript, Transcript.meeting_id == Meeting.id)
            .where(Meeting.user_id == user.id)
            .where(transcript_vector.op('@@')(search_query))
            .order_by(Meeting.recorded_at.desc())
            .limit(20)
        )
        transcript_matches = transcript_result.scalars().all()
    else:
        # ILIKE fallback for very short queries (1-2 chars)
        search_term = f"%{q.lower()}%"

        title_result = await db.execute(
            select(Meeting)
            .where(Meeting.user_id == user.id)
            .where(Meeting.title.ilike(search_term))
            .order_by(Meeting.recorded_at.desc())
            .limit(20)
        )
        title_matches = title_result.scalars().all()

        transcript_result = await db.execute(
            select(Meeting)
            .join(Transcript, Transcript.meeting_id == Meeting.id)
            .where(Meeting.user_id == user.id)
            .where(Transcript.full_text.ilike(search_term))
            .order_by(Meeting.recorded_at.desc())
            .limit(20)
        )
        transcript_matches = transcript_result.scalars().all()

    # Combine and deduplicate
    seen_ids = set()
    results = []
    for m in list(title_matches) + list(transcript_matches):
        if m.id not in seen_ids:
            seen_ids.add(m.id)
            results.append({
                "id": str(m.id),
                "title": m.title,
                "recorded_at": m.recorded_at.isoformat(),
                "duration_seconds": m.duration_seconds,
                "status": m.status,
            })

    return results


@router.get("/{meeting_id}/export/markdown")
async def export_meeting_markdown(
    meeting_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export meeting as markdown text."""
    from starlette.responses import Response

    result = await db.execute(
        select(Meeting)
        .options(selectinload(Meeting.transcript), selectinload(Meeting.analysis))
        .where(Meeting.id == meeting_id, Meeting.user_id == user.id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MEETING_NOT_FOUND")

    md = f"# {meeting.title or 'Meeting'}\n\n"
    md += f"**Date**: {meeting.recorded_at.strftime('%Y-%m-%d %H:%M')}\n"
    if meeting.duration_seconds:
        minutes = meeting.duration_seconds // 60
        md += f"**Duration**: {minutes} minutes\n"
    md += "\n---\n\n"

    if meeting.analysis:
        a = meeting.analysis
        if a.meeting_type:
            md += f"**Meeting Type**: {a.meeting_type}\n\n"

        if a.summary:
            md += f"## Summary\n\n{a.summary}\n\n"

        if a.key_topics:
            md += "## Key Topics\n\n"
            for topic in a.key_topics:
                md += f"- {topic}\n"
            md += "\n"

        if a.action_items:
            md += "## Action Items\n\n"
            for item in a.action_items:
                text = item if isinstance(item, str) else item.get("text", "")
                assignee = "" if isinstance(item, str) else item.get("assignee", "")
                deadline = "" if isinstance(item, str) else item.get("deadline", "")
                md += f"- [ ] {text}"
                if assignee:
                    md += f" (Assignee: {assignee})"
                if deadline:
                    md += f" (Due: {deadline})"
                md += "\n"
            md += "\n"

        if a.decisions:
            md += "## Decisions\n\n"
            for d in a.decisions:
                text = d if isinstance(d, str) else d.get("text", "")
                md += f"- {text}\n"
            md += "\n"

        if a.follow_ups:
            md += "## Follow-ups\n\n"
            for fu in a.follow_ups:
                text = fu if isinstance(fu, str) else fu.get("text", "")
                owner = "" if isinstance(fu, str) else fu.get("owner", "")
                md += f"- {text}"
                if owner:
                    md += f" (Owner: {owner})"
                md += "\n"
            md += "\n"

    if meeting.transcript and meeting.transcript.full_text:
        md += "## Transcript\n\n"
        md += meeting.transcript.full_text + "\n"

    filename = f"{meeting.title or 'meeting'}.md".replace(" ", "-").lower()
    return Response(
        content=md,
        media_type="text/markdown",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{meeting_id}/export/json")
async def export_meeting_json(
    meeting_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export full meeting data as JSON (GDPR data export)."""
    result = await db.execute(
        select(Meeting)
        .options(selectinload(Meeting.transcript), selectinload(Meeting.analysis))
        .where(Meeting.id == meeting_id, Meeting.user_id == user.id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MEETING_NOT_FOUND")

    data = {
        "id": str(meeting.id),
        "title": meeting.title,
        "recorded_at": meeting.recorded_at.isoformat(),
        "duration_seconds": meeting.duration_seconds,
        "status": meeting.status,
        "transcript": None,
        "analysis": None,
    }

    if meeting.transcript:
        data["transcript"] = {
            "full_text": meeting.transcript.full_text,
            "language": meeting.transcript.language,
            "segments": meeting.transcript.segments,
        }

    if meeting.analysis:
        a = meeting.analysis
        data["analysis"] = {
            "summary": a.summary,
            "meeting_type": a.meeting_type,
            "key_topics": a.key_topics,
            "action_items": a.action_items,
            "decisions": a.decisions,
            "follow_ups": a.follow_ups,
            "questions": a.questions,
            "keywords": a.keywords,
            "sentiment_timeline": a.sentiment_timeline,
            "speaker_stats": a.speaker_stats,
        }

    return data
