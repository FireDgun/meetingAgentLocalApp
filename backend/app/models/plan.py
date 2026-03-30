import uuid
from decimal import Decimal

from sqlalchemy import Column, Integer, Numeric, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


class Plan(Base):
    __tablename__ = "plans"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False)
    max_meetings_per_month = Column(Integer)
    max_hours_per_month = Column(Integer)
    price_monthly = Column(Numeric(10, 2), default=Decimal("0.00"))
    grow_plan_id = Column(String(255))

    users = relationship("User", back_populates="plan")
