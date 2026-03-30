from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.meeting import Meeting
from app.models.plan import Plan
from app.models.usage_log import UsageLog
from app.models.user import User


async def check_usage_limits(user_id: UUID, db: AsyncSession) -> dict | None:
    """Check if user has reached plan limits. Returns error dict if limit reached, None if OK."""
    result = await db.execute(
        select(User).where(User.id == user_id)
    )
    user = result.scalar_one_or_none()
    if not user or not user.plan_id:
        return None

    plan_result = await db.execute(select(Plan).where(Plan.id == user.plan_id))
    plan = plan_result.scalar_one_or_none()
    if not plan:
        return None

    current_month = datetime.now(timezone.utc).strftime("%Y-%m")

    # Check meetings count
    if plan.max_meetings_per_month is not None:
        count_result = await db.execute(
            select(func.count(UsageLog.id))
            .where(UsageLog.user_id == user_id, UsageLog.month == current_month)
        )
        meetings_count = count_result.scalar() or 0
        if meetings_count >= plan.max_meetings_per_month:
            return {
                "error": "limit_reached",
                "limit_type": "meetings",
                "current": meetings_count,
                "max": plan.max_meetings_per_month,
            }

    # Check hours
    if plan.max_hours_per_month is not None:
        hours_result = await db.execute(
            select(func.coalesce(func.sum(UsageLog.duration_seconds), 0))
            .where(UsageLog.user_id == user_id, UsageLog.month == current_month)
        )
        total_seconds = hours_result.scalar() or 0
        total_hours = total_seconds / 3600
        if total_hours >= plan.max_hours_per_month:
            return {
                "error": "limit_reached",
                "limit_type": "hours",
                "current": total_hours,
                "max": plan.max_hours_per_month,
            }

    return None


async def log_usage(user_id: UUID, meeting_id: UUID, duration_seconds: int, db: AsyncSession):
    log = UsageLog(
        user_id=user_id,
        meeting_id=meeting_id,
        duration_seconds=duration_seconds,
        month=datetime.now(timezone.utc).strftime("%Y-%m"),
    )
    db.add(log)
    await db.commit()
