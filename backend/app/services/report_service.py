from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.meeting import Meeting
from app.models.meeting_analysis import MeetingAnalysis


async def generate_period_report(
    user_id: UUID,
    period: str,
    start_date: str | None,
    end_date: str | None,
    db: AsyncSession,
) -> dict:
    now = datetime.now(timezone.utc)

    if period == "daily":
        dt_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        dt_end = dt_start + timedelta(days=1)
    elif period == "weekly":
        dt_start = now - timedelta(days=now.weekday())
        dt_start = dt_start.replace(hour=0, minute=0, second=0, microsecond=0)
        dt_end = dt_start + timedelta(weeks=1)
    elif period == "monthly":
        dt_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if now.month == 12:
            dt_end = now.replace(year=now.year + 1, month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        else:
            dt_end = now.replace(month=now.month + 1, day=1, hour=0, minute=0, second=0, microsecond=0)
    elif period == "custom" and start_date and end_date:
        dt_start = datetime.fromisoformat(start_date)
        dt_end = datetime.fromisoformat(end_date)
    else:
        dt_start = now - timedelta(days=30)
        dt_end = now

    # Get meetings in range
    result = await db.execute(
        select(Meeting).where(
            Meeting.user_id == user_id,
            Meeting.recorded_at >= dt_start,
            Meeting.recorded_at < dt_end,
        )
    )
    meetings = result.scalars().all()

    total_meetings = len(meetings)
    total_duration = sum(m.duration_seconds or 0 for m in meetings)
    avg_duration = total_duration / total_meetings if total_meetings > 0 else 0

    status_counts: dict[str, int] = {}
    for m in meetings:
        status_counts[m.status] = status_counts.get(m.status, 0) + 1

    # Get top topics from analyses
    meeting_ids = [m.id for m in meetings]
    top_topics: list[str] = []
    if meeting_ids:
        analyses_result = await db.execute(
            select(MeetingAnalysis).where(MeetingAnalysis.meeting_id.in_(meeting_ids))
        )
        analyses = analyses_result.scalars().all()
        topic_counts: dict[str, int] = {}
        for a in analyses:
            if a.key_topics:
                for topic in a.key_topics:
                    topic_counts[topic] = topic_counts.get(topic, 0) + 1
        top_topics = sorted(topic_counts, key=topic_counts.get, reverse=True)[:10]

    return {
        "period": period,
        "start_date": dt_start.isoformat(),
        "end_date": dt_end.isoformat(),
        "total_meetings": total_meetings,
        "total_duration_seconds": total_duration,
        "total_hours": round(total_duration / 3600, 2),
        "avg_duration_seconds": round(avg_duration, 2),
        "meetings_by_status": status_counts,
        "top_topics": top_topics,
        "sentiment_avg": None,
    }
