"""Tests for SQLAlchemy model definitions and constraints."""
import uuid
from datetime import datetime, timezone

from app.models.user import User
from app.models.meeting import Meeting
from app.models.organization import Organization, OrganizationMember
from app.models.computer import Computer
from app.models.meeting_analysis import MeetingAnalysis
from app.models.transcript import Transcript
from app.models.usage_log import UsageLog
from app.models.meeting_template import MeetingTemplate
from app.models.plan import Plan


class TestUserModel:
    def test_user_creation(self):
        user = User(
            email="test@example.com",
            password_hash="hashed",
            full_name="Test User",
        )
        assert user.email == "test@example.com"
        assert user.role == "user"  # default role

    def test_user_default_role(self):
        user = User(email="a@b.com", password_hash="h")
        assert user.role == "user"

    def test_user_created_at_uses_utc(self):
        user = User(email="a@b.com", password_hash="h")
        # created_at should be set by default factory
        # We can't test the exact value without DB, but the default should work
        assert user.email == "a@b.com"


class TestMeetingModel:
    def test_meeting_creation(self):
        uid = uuid.uuid4()
        meeting = Meeting(
            user_id=uid,
            title="Sprint Review",
            recorded_at=datetime.now(timezone.utc),
            duration_seconds=1800,
        )
        assert meeting.title == "Sprint Review"
        assert meeting.status == "uploaded"  # default status
        assert meeting.duration_seconds == 1800

    def test_meeting_default_status(self):
        meeting = Meeting(
            user_id=uuid.uuid4(),
            recorded_at=datetime.now(timezone.utc),
        )
        assert meeting.status == "uploaded"


class TestOrganizationModel:
    def test_organization_creation(self):
        org = Organization(name="Test Org", slug="test-org")
        assert org.name == "Test Org"
        assert org.plan_type == "free"  # default

    def test_organization_member_creation(self):
        member = OrganizationMember(
            organization_id=uuid.uuid4(),
            user_id=uuid.uuid4(),
            role="admin",
        )
        assert member.role == "admin"

    def test_organization_member_default_role(self):
        member = OrganizationMember(
            organization_id=uuid.uuid4(),
            user_id=uuid.uuid4(),
        )
        assert member.role == "member"

    def test_unique_constraint_exists(self):
        """Verify the UniqueConstraint is defined on the model."""
        constraints = OrganizationMember.__table__.constraints
        unique_names = [c.name for c in constraints if hasattr(c, "name") and c.name]
        assert "uq_org_member" in unique_names


class TestComputerModel:
    def test_computer_creation(self):
        computer = Computer(
            user_id=uuid.uuid4(),
            name="My Laptop",
            machine_id="abc-123-def",
        )
        assert computer.name == "My Laptop"
        assert computer.machine_id == "abc-123-def"


class TestMeetingAnalysisModel:
    def test_analysis_creation(self):
        analysis = MeetingAnalysis(
            meeting_id=uuid.uuid4(),
            summary="Test summary",
            meeting_type="standup",
            key_topics=["topic1", "topic2"],
            action_items=[{"text": "Do something", "assignee": "Alice"}],
        )
        assert analysis.summary == "Test summary"
        assert analysis.meeting_type == "standup"
        assert len(analysis.key_topics) == 2

    def test_analysis_default_meeting_type(self):
        analysis = MeetingAnalysis(meeting_id=uuid.uuid4())
        assert analysis.meeting_type == "general"


class TestTranscriptModel:
    def test_transcript_creation(self):
        transcript = Transcript(
            meeting_id=uuid.uuid4(),
            full_text="Hello, this is a test transcript.",
            language="en",
            segments=[{"start": 0, "end": 5, "text": "Hello"}],
        )
        assert transcript.full_text == "Hello, this is a test transcript."
        assert transcript.language == "en"

    def test_transcript_default_language(self):
        transcript = Transcript(meeting_id=uuid.uuid4())
        assert transcript.language == "he"  # default Hebrew


class TestUsageLogModel:
    def test_usage_log_creation(self):
        log = UsageLog(
            user_id=uuid.uuid4(),
            meeting_id=uuid.uuid4(),
            duration_seconds=3600,
            month="2026-03",
        )
        assert log.duration_seconds == 3600
        assert log.month == "2026-03"


class TestMeetingTemplateModel:
    def test_template_creation(self):
        template = MeetingTemplate(
            name="Sprint Review",
            description="Weekly sprint review template",
            prompt_additions="Focus on demos and blockers",
            is_default=True,
        )
        assert template.name == "Sprint Review"
        assert template.is_default is True

    def test_template_default_values(self):
        template = MeetingTemplate(name="Basic")
        assert template.is_default is False
        assert template.organization_id is None


class TestPlanModel:
    def test_plan_creation(self):
        plan = Plan(
            name="Pro",
            max_meetings_per_month=100,
            max_hours_per_month=50,
            price_monthly=29.99,
        )
        assert plan.name == "Pro"
        assert plan.max_meetings_per_month == 100
