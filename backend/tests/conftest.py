"""Shared test fixtures for MeetingMind backend tests."""
import asyncio
import uuid
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.models.meeting import Meeting
from app.models.plan import Plan


@pytest.fixture(scope="session")
def event_loop():
    """Create event loop for async tests."""
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest.fixture
def mock_db():
    """Create a mock async database session."""
    session = AsyncMock(spec=AsyncSession)
    session.commit = AsyncMock()
    session.refresh = AsyncMock()
    session.delete = AsyncMock()
    session.add = MagicMock()
    return session


@pytest.fixture
def sample_user():
    """Create a sample user for testing."""
    user = User(
        id=uuid.uuid4(),
        email="test@example.com",
        password_hash="$2b$12$fakehashfortest",
        full_name="Test User",
        company_name="Test Corp",
        role="user",
        created_at=datetime.now(timezone.utc),
    )
    return user


@pytest.fixture
def admin_user():
    """Create an admin user for testing."""
    user = User(
        id=uuid.uuid4(),
        email="admin@example.com",
        password_hash="$2b$12$fakehashfortest",
        full_name="Admin User",
        role="admin",
        created_at=datetime.now(timezone.utc),
    )
    return user


@pytest.fixture
def sample_meeting(sample_user):
    """Create a sample meeting for testing."""
    meeting = Meeting(
        id=uuid.uuid4(),
        user_id=sample_user.id,
        title="Test Meeting",
        recorded_at=datetime.now(timezone.utc),
        duration_seconds=3600,
        status="ready",
        created_at=datetime.now(timezone.utc),
    )
    return meeting


@pytest.fixture
def free_plan():
    """Create a free plan for testing."""
    return Plan(
        id=uuid.uuid4(),
        name="Free",
        price_monthly=0,
        max_meetings_per_month=10,
        max_hours_per_month=5,
    )
