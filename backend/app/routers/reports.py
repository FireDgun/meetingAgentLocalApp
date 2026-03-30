from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.report import PeriodReportOut
from app.services.report_service import generate_period_report

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/period", response_model=PeriodReportOut)
async def get_period_report(
    period: str = Query("monthly", regex="^(daily|weekly|monthly|custom)$"),
    start_date: str = Query(None),
    end_date: str = Query(None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    report = await generate_period_report(user.id, period, start_date, end_date, db)
    return report
