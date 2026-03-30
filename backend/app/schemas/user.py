from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr


class UserOut(BaseModel):
    id: UUID
    email: EmailStr
    full_name: str | None = None
    company_name: str | None = None
    role: str
    plan_id: UUID | None = None
    created_at: datetime

    model_config = {"from_attributes": True}
