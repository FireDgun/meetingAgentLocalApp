import hashlib
import hmac
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Header, Request, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.plan import Plan
from app.models.usage_log import UsageLog
from app.models.user import User
from app.schemas.billing import CurrentPlanOut, PlanOut, SubscribeRequest
from app.services.grow_service import grow_service

router = APIRouter(prefix="/billing", tags=["billing"])


@router.get("/plans", response_model=list[PlanOut])
async def list_plans(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Plan).order_by(Plan.price_monthly))
    return result.scalars().all()


@router.get("/current", response_model=CurrentPlanOut)
async def current_plan(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    plan = None
    if user.plan_id:
        result = await db.execute(select(Plan).where(Plan.id == user.plan_id))
        plan = result.scalar_one_or_none()

    current_month = datetime.now(timezone.utc).strftime("%Y-%m")

    count_result = await db.execute(
        select(func.count(UsageLog.id))
        .where(UsageLog.user_id == user.id, UsageLog.month == current_month)
    )
    meetings_used = count_result.scalar() or 0

    hours_result = await db.execute(
        select(func.coalesce(func.sum(UsageLog.duration_seconds), 0))
        .where(UsageLog.user_id == user.id, UsageLog.month == current_month)
    )
    total_seconds = hours_result.scalar() or 0

    return CurrentPlanOut(
        plan=plan,
        meetings_used=meetings_used,
        hours_used=round(total_seconds / 3600, 2),
    )


@router.post("/subscribe")
async def subscribe(
    body: SubscribeRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Plan).where(Plan.id == body.plan_id))
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="PLAN_NOT_FOUND")

    # Allow downgrade to Free without payment
    if plan.price_monthly == 0:
        user.plan_id = plan.id
        await db.commit()
        return {"message": f"Switched to {plan.name} plan"}

    # Paid plans REQUIRE payment provider to be configured
    if not settings.GROW_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="PAYMENT_NOT_CONFIGURED",
        )

    # Create Grow customer if needed
    if not user.grow_customer_id:
        try:
            customer = await grow_service.create_customer(user.email, user.full_name or user.email)
            user.grow_customer_id = customer.get("id")
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="PAYMENT_PROVIDER_ERROR",
            )

    # Create subscription in Grow — plan must have grow_plan_id for paid plans
    if not plan.grow_plan_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="PLAN_NOT_AVAILABLE",
        )

    try:
        await grow_service.create_subscription(user.grow_customer_id, plan.grow_plan_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="SUBSCRIPTION_CREATION_FAILED",
        )

    # Only update plan after successful payment processing
    user.plan_id = plan.id
    await db.commit()

    return {"message": f"Subscribed to {plan.name} plan"}


@router.post("/webhook")
async def grow_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    body = await request.body()

    # Webhook signature verification is REQUIRED when secret is configured
    if settings.GROW_WEBHOOK_SECRET:
        signature = request.headers.get("x-grow-signature", "")
        if not signature:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="MISSING_SIGNATURE")
        expected = hmac.new(
            settings.GROW_WEBHOOK_SECRET.encode(),
            body,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(signature, expected):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="INVALID_SIGNATURE")
    else:
        # In production, webhook secret MUST be set
        import logging
        logging.getLogger(__name__).warning("GROW_WEBHOOK_SECRET is not set! Webhook signature verification is disabled.")

    data = await request.json()
    event_type = data.get("type")
    customer_id = data.get("customer_id")

    if not customer_id:
        return {"status": "ignored"}

    result = await db.execute(select(User).where(User.grow_customer_id == customer_id))
    user = result.scalar_one_or_none()
    if not user:
        return {"status": "user_not_found"}

    if event_type in ("payment_failed", "subscription_cancelled"):
        # Downgrade to Free plan
        free_plan = await db.execute(select(Plan).where(Plan.name == "Free"))
        plan = free_plan.scalar_one_or_none()
        if plan:
            user.plan_id = plan.id
            await db.commit()

    return {"status": "ok"}
