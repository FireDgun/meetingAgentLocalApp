import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    full_name = Column(String(255))
    company_name = Column(String(255))
    role = Column(String(50), default="user")
    plan_id = Column(UUID(as_uuid=True), ForeignKey("plans.id"), nullable=True)
    grow_customer_id = Column(String(255))
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    plan = relationship("Plan", back_populates="users")
    computers = relationship("Computer", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    meetings = relationship("Meeting", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    usage_logs = relationship("UsageLog", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    org_memberships = relationship("OrganizationMember", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
