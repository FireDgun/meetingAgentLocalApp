"""GDPR compliance endpoints: data export and account deletion."""
import json
import logging
import os
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from starlette.responses import Response

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.computer import Computer
from app.models.meeting import Meeting
from app.models.meeting_analysis import MeetingAnalysis
from app.models.organization import OrganizationMember
from app.models.transcript import Transcript
from app.models.usage_log import UsageLog
from app.models.user import User
from app.schemas.auth import MessageResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/gdpr", tags=["gdpr"])


@router.get("/export")
async def export_user_data(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export all user data as JSON (GDPR: right to data portability).

    Includes: profile, meetings (with transcripts & analyses including
    sentiment/speaker data), computers, usage logs, and organization memberships.
    """
    # Get all meetings with transcripts and analyses
    result = await db.execute(
        select(Meeting)
        .options(selectinload(Meeting.transcript), selectinload(Meeting.analysis))
        .where(Meeting.user_id == user.id)
        .order_by(Meeting.recorded_at.desc())
    )
    meetings = result.scalars().all()

    # Get computers
    computers_result = await db.execute(
        select(Computer).where(Computer.user_id == user.id)
    )
    computers = computers_result.scalars().all()

    # Get usage logs
    usage_result = await db.execute(
        select(UsageLog).where(UsageLog.user_id == user.id).order_by(UsageLog.created_at.desc())
    )
    usage_logs = usage_result.scalars().all()

    # Get organization memberships
    org_result = await db.execute(
        select(OrganizationMember)
        .options(selectinload(OrganizationMember.organization))
        .where(OrganizationMember.user_id == user.id)
    )
    org_memberships = org_result.scalars().all()

    data = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "user": {
            "id": str(user.id),
            "email": user.email,
            "full_name": user.full_name,
            "company_name": user.company_name,
            "role": user.role,
            "plan_id": str(user.plan_id) if user.plan_id else None,
            "created_at": user.created_at.isoformat() if user.created_at else None,
        },
        "computers": [
            {
                "id": str(c.id),
                "name": c.name,
                "machine_id": c.machine_id,
                "last_seen": c.last_seen.isoformat() if c.last_seen else None,
                "created_at": c.created_at.isoformat() if c.created_at else None,
            }
            for c in computers
        ],
        "organizations": [
            {
                "organization_id": str(m.organization_id),
                "organization_name": m.organization.name if m.organization else None,
                "role": m.role,
                "joined_at": m.joined_at.isoformat() if m.joined_at else None,
            }
            for m in org_memberships
        ],
        "usage_logs": [
            {
                "id": str(u.id),
                "meeting_id": str(u.meeting_id) if u.meeting_id else None,
                "duration_seconds": u.duration_seconds,
                "month": u.month,
                "created_at": u.created_at.isoformat() if u.created_at else None,
            }
            for u in usage_logs
        ],
        "meetings": [],
    }

    for m in meetings:
        meeting_data = {
            "id": str(m.id),
            "title": m.title,
            "recorded_at": m.recorded_at.isoformat() if m.recorded_at else None,
            "duration_seconds": m.duration_seconds,
            "status": m.status,
            "transcript": None,
            "analysis": None,
        }

        if m.transcript:
            meeting_data["transcript"] = {
                "full_text": m.transcript.full_text,
                "language": m.transcript.language,
                "segments": m.transcript.segments,
            }

        if m.analysis:
            a = m.analysis
            meeting_data["analysis"] = {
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

        data["meetings"].append(meeting_data)

    content = json.dumps(data, ensure_ascii=False, indent=2)
    return Response(
        content=content,
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="meetingmind-data-export-{datetime.now(timezone.utc).strftime("%Y%m%d")}.json"'
        },
    )


@router.delete("/delete-account", response_model=MessageResponse)
async def delete_account(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete user account and all associated data (GDPR: right to be forgotten).

    Deletes: user profile, meetings (with transcripts & analyses),
    computers, usage logs, organization memberships, and uploaded files from disk.
    """
    # Collect file paths for cleanup BEFORE deleting DB records
    result = await db.execute(select(Meeting).where(Meeting.user_id == user.id))
    meetings = result.scalars().all()
    files_to_delete = [m.local_video_path for m in meetings if m.local_video_path]
    meeting_count = len(meetings)
    user_email = user.email

    # With cascade="all, delete-orphan" configured on User model,
    # deleting the user will cascade to: meetings (-> transcripts, analyses, usage_logs),
    # computers, usage_logs, and org_memberships.
    await db.delete(user)
    await db.commit()

    # Clean up uploaded files from disk (after successful DB deletion)
    for file_path in files_to_delete:
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
                logger.info(f"GDPR: Deleted file {file_path}")
        except OSError as e:
            logger.warning(f"GDPR: Failed to delete file {file_path}: {e}")

    logger.info(f"GDPR: Deleted account and {meeting_count} meetings for user {user_email}")
    return MessageResponse(message="Account and all associated data have been permanently deleted.")
