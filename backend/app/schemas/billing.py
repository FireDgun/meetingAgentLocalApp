from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel


class PlanOut(BaseModel):
    id: UUID
    name: str
    max_meetings_per_month: int | None = None
    max_hours_per_month: int | None = None
    price_monthly: Decimal

    model_config = {"from_attributes": True}


class CurrentPlanOut(BaseModel):
    plan: PlanOut | None = None
    meetings_used: int = 0
    hours_used: float = 0.0


class SubscribeRequest(BaseModel):
    plan_id: UUID


class ComputerOut(BaseModel):
    id: UUID
    user_id: UUID
    name: str | None = None
    machine_id: str | None = None
    last_seen: str | None = None
    created_at: str

    model_config = {"from_attributes": True}


class TeamMemberOut(BaseModel):
    id: UUID
    email: str
    full_name: str | None = None
    role: str
    created_at: str

    model_config = {"from_attributes": True}


class InviteRequest(BaseModel):
    email: str
    role: str = "user"
