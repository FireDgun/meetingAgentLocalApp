"""Organization management and admin dashboard endpoints."""
import re
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.computer import Computer
from app.models.meeting import Meeting
from app.models.meeting_analysis import MeetingAnalysis
from app.models.organization import Organization, OrganizationMember
from app.models.user import User

router = APIRouter(prefix="/orgs", tags=["organizations"])


# ── Schemas ──

class OrgCreateRequest(BaseModel):
    name: str


class OrgOut(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    plan_type: str
    created_at: datetime
    model_config = {"from_attributes": True}


class OrgMemberOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    email: str
    full_name: str | None
    role: str
    joined_at: datetime


class InviteRequest(BaseModel):
    email: str
    role: str = "member"


class ChangeRoleRequest(BaseModel):
    role: str


class EmployeeStatOut(BaseModel):
    user_id: uuid.UUID
    email: str
    full_name: str | None
    total_recordings: int
    total_hours: float
    avg_duration_minutes: float
    last_active: datetime | None


class OrgStatsOut(BaseModel):
    total_meetings: int
    total_hours: float
    avg_meetings_per_employee: float
    most_common_meeting_type: str | None
    most_active_day: str | None
    total_members: int


class MeetingTypeBreakdownOut(BaseModel):
    meeting_type: str
    count: int
    percentage: float


class OrgComputerOut(BaseModel):
    id: uuid.UUID
    name: str | None
    machine_id: str | None
    last_seen: datetime | None
    user_id: uuid.UUID
    user_email: str
    user_full_name: str | None


# ── Helpers ──

def _slugify(name: str) -> str:
    slug = re.sub(r"[^\w\s-]", "", name.lower().strip())
    return re.sub(r"[\s_]+", "-", slug)


async def _get_org_member(user_id: uuid.UUID, org_id: uuid.UUID, db: AsyncSession) -> OrganizationMember | None:
    result = await db.execute(
        select(OrganizationMember).where(
            OrganizationMember.organization_id == org_id,
            OrganizationMember.user_id == user_id,
        )
    )
    return result.scalar_one_or_none()


async def _require_org_admin(user: User, org_id: uuid.UUID, db: AsyncSession) -> OrganizationMember:
    member = await _get_org_member(user.id, org_id, db)
    if not member or member.role not in ("owner", "admin"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="NOT_ORG_ADMIN")
    return member


# ── CRUD Endpoints ──

@router.get("/my")
async def get_my_organizations(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return all orgs the current user belongs to."""
    result = await db.execute(
        select(OrganizationMember, Organization)
        .join(Organization, OrganizationMember.organization_id == Organization.id)
        .where(OrganizationMember.user_id == user.id)
    )
    rows = result.all()
    return [
        {
            "org_id": str(org.id),
            "org_name": org.name,
            "role": member.role,
        }
        for member, org in rows
    ]


@router.post("", response_model=OrgOut, status_code=status.HTTP_201_CREATED)
async def create_organization(
    body: OrgCreateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    slug = _slugify(body.name)
    # Ensure unique slug
    existing = await db.execute(select(Organization).where(Organization.slug == slug))
    if existing.scalar_one_or_none():
        slug = f"{slug}-{uuid.uuid4().hex[:6]}"

    org = Organization(name=body.name, slug=slug)
    db.add(org)
    await db.flush()

    # Add creator as owner
    member = OrganizationMember(organization_id=org.id, user_id=user.id, role="owner")
    db.add(member)
    await db.commit()
    await db.refresh(org)
    return org


@router.get("/{org_id}", response_model=OrgOut)
async def get_organization(
    org_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    member = await _get_org_member(user.id, org_id, db)
    if not member:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="NOT_ORG_MEMBER")

    result = await db.execute(select(Organization).where(Organization.id == org_id))
    org = result.scalar_one_or_none()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="ORG_NOT_FOUND")
    return org


@router.get("/{org_id}/members", response_model=list[OrgMemberOut])
async def list_members(
    org_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    member = await _get_org_member(user.id, org_id, db)
    if not member:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="NOT_ORG_MEMBER")

    result = await db.execute(
        select(OrganizationMember, User)
        .join(User, OrganizationMember.user_id == User.id)
        .where(OrganizationMember.organization_id == org_id)
    )
    rows = result.all()
    return [
        OrgMemberOut(
            id=m.id,
            user_id=m.user_id,
            email=u.email,
            full_name=u.full_name,
            role=m.role,
            joined_at=m.joined_at,
        )
        for m, u in rows
    ]


@router.post("/{org_id}/invite", response_model=OrgMemberOut)
async def invite_member(
    org_id: uuid.UUID,
    body: InviteRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_admin(user, org_id, db)

    # Find user by email
    result = await db.execute(select(User).where(User.email == body.email))
    target_user = result.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="USER_NOT_FOUND")

    # Check not already a member
    existing = await _get_org_member(target_user.id, org_id, db)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="ALREADY_MEMBER")

    if body.role not in ("admin", "member", "viewer"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="INVALID_ROLE")

    member = OrganizationMember(
        organization_id=org_id,
        user_id=target_user.id,
        role=body.role,
    )
    db.add(member)
    await db.commit()
    await db.refresh(member)

    return OrgMemberOut(
        id=member.id,
        user_id=target_user.id,
        email=target_user.email,
        full_name=target_user.full_name,
        role=member.role,
        joined_at=member.joined_at,
    )


@router.put("/{org_id}/members/{member_user_id}")
async def change_member_role(
    org_id: uuid.UUID,
    member_user_id: uuid.UUID,
    body: ChangeRoleRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    caller_member = await _require_org_admin(user, org_id, db)

    member = await _get_org_member(member_user_id, org_id, db)
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MEMBER_NOT_FOUND")

    # Cannot change owner's role
    if member.role == "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CANNOT_CHANGE_OWNER_ROLE",
        )

    # Non-owner admins cannot promote others to admin (only owner can)
    if body.role == "admin" and caller_member.role != "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="ONLY_OWNER_CAN_PROMOTE_ADMIN",
        )

    if body.role not in ("admin", "member", "viewer"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="INVALID_ROLE")

    member.role = body.role
    await db.commit()
    return {"success": True}


@router.get("/{org_id}/meetings", response_model=list)
async def list_org_meetings(
    org_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    member = await _get_org_member(user.id, org_id, db)
    if not member:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="NOT_ORG_MEMBER")

    # Get all user IDs in this org
    members_result = await db.execute(
        select(OrganizationMember.user_id).where(OrganizationMember.organization_id == org_id)
    )
    user_ids = [row[0] for row in members_result.all()]

    # Get meetings from all org members
    result = await db.execute(
        select(Meeting)
        .where(Meeting.user_id.in_(user_ids))
        .order_by(Meeting.recorded_at.desc())
        .limit(100)
    )
    meetings = result.scalars().all()
    return [
        {
            "id": str(m.id),
            "user_id": str(m.user_id),
            "title": m.title,
            "recorded_at": m.recorded_at.isoformat(),
            "duration_seconds": m.duration_seconds,
            "status": m.status,
        }
        for m in meetings
    ]


# ── Admin Dashboard Endpoints ──

@router.get("/{org_id}/admin/stats", response_model=OrgStatsOut)
async def get_org_stats(
    org_id: uuid.UUID,
    start_date: str = Query(None, description="Filter meetings from this date (ISO format)"),
    end_date: str = Query(None, description="Filter meetings until this date (ISO format)"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_admin(user, org_id, db)

    # Get member user IDs
    members_result = await db.execute(
        select(OrganizationMember.user_id).where(OrganizationMember.organization_id == org_id)
    )
    user_ids = [row[0] for row in members_result.all()]
    total_members = len(user_ids)

    # Build date filter conditions
    date_filters = []
    if start_date:
        date_filters.append(Meeting.recorded_at >= datetime.fromisoformat(start_date))
    if end_date:
        date_filters.append(Meeting.recorded_at <= datetime.fromisoformat(end_date))

    # Total meetings & hours
    stats_q = select(
        func.count(Meeting.id),
        func.coalesce(func.sum(Meeting.duration_seconds), 0),
    ).where(Meeting.user_id.in_(user_ids))
    for f in date_filters:
        stats_q = stats_q.where(f)

    stats_result = await db.execute(stats_q)
    row = stats_result.one()
    total_meetings = row[0]
    total_seconds = row[1]
    total_hours = round(total_seconds / 3600, 1) if total_seconds else 0

    # Most common meeting type
    type_q = (
        select(MeetingAnalysis.meeting_type, func.count(MeetingAnalysis.id))
        .join(Meeting, MeetingAnalysis.meeting_id == Meeting.id)
        .where(Meeting.user_id.in_(user_ids))
    )
    for f in date_filters:
        type_q = type_q.where(f)
    type_q = type_q.group_by(MeetingAnalysis.meeting_type).order_by(func.count(MeetingAnalysis.id).desc()).limit(1)

    type_result = await db.execute(type_q)
    type_row = type_result.first()
    most_common = type_row[0] if type_row else None

    # Most active day
    day_q = (
        select(
            func.extract("dow", Meeting.recorded_at).label("day"),
            func.count(Meeting.id),
        )
        .where(Meeting.user_id.in_(user_ids))
    )
    for f in date_filters:
        day_q = day_q.where(f)
    day_q = day_q.group_by("day").order_by(func.count(Meeting.id).desc()).limit(1)

    day_result = await db.execute(day_q)
    day_row = day_result.first()
    day_names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    most_active_day = day_names[int(day_row[0])] if day_row else None

    return OrgStatsOut(
        total_meetings=total_meetings,
        total_hours=total_hours,
        avg_meetings_per_employee=round(total_meetings / max(total_members, 1), 1),
        most_common_meeting_type=most_common,
        most_active_day=most_active_day,
        total_members=total_members,
    )


@router.get("/{org_id}/admin/employees", response_model=list[EmployeeStatOut])
async def get_employee_stats(
    org_id: uuid.UUID,
    start_date: str = Query(None, description="Filter meetings from this date (ISO format)"),
    end_date: str = Query(None, description="Filter meetings until this date (ISO format)"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_admin(user, org_id, db)

    # Build meeting join condition with optional date filters
    meeting_conditions = [Meeting.user_id == User.id]
    if start_date:
        meeting_conditions.append(Meeting.recorded_at >= datetime.fromisoformat(start_date))
    if end_date:
        meeting_conditions.append(Meeting.recorded_at <= datetime.fromisoformat(end_date))

    # Get all org members with their stats
    result = await db.execute(
        select(
            User.id,
            User.email,
            User.full_name,
            func.count(Meeting.id).label("total_recordings"),
            func.coalesce(func.sum(Meeting.duration_seconds), 0).label("total_seconds"),
            func.coalesce(func.avg(Meeting.duration_seconds), 0).label("avg_duration"),
            func.max(Meeting.recorded_at).label("last_active"),
        )
        .join(OrganizationMember, OrganizationMember.user_id == User.id)
        .outerjoin(Meeting, and_(*meeting_conditions))
        .where(OrganizationMember.organization_id == org_id)
        .group_by(User.id, User.email, User.full_name)
        .order_by(func.coalesce(func.sum(Meeting.duration_seconds), 0).desc())
    )

    rows = result.all()
    return [
        EmployeeStatOut(
            user_id=row[0],
            email=row[1],
            full_name=row[2],
            total_recordings=row[3],
            total_hours=round(row[4] / 3600, 1) if row[4] else 0,
            avg_duration_minutes=round(row[5] / 60, 1) if row[5] else 0,
            last_active=row[6],
        )
        for row in rows
    ]


@router.get("/{org_id}/admin/meeting-types", response_model=list[MeetingTypeBreakdownOut])
async def get_meeting_type_breakdown(
    org_id: uuid.UUID,
    start_date: str = Query(None, description="Filter meetings from this date (ISO format)"),
    end_date: str = Query(None, description="Filter meetings until this date (ISO format)"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_admin(user, org_id, db)

    # Get member user IDs
    members_result = await db.execute(
        select(OrganizationMember.user_id).where(OrganizationMember.organization_id == org_id)
    )
    user_ids = [row[0] for row in members_result.all()]

    # Get meeting type counts with optional date filtering
    types_q = (
        select(
            func.coalesce(MeetingAnalysis.meeting_type, "general"),
            func.count(MeetingAnalysis.id),
        )
        .join(Meeting, MeetingAnalysis.meeting_id == Meeting.id)
        .where(Meeting.user_id.in_(user_ids))
    )
    if start_date:
        types_q = types_q.where(Meeting.recorded_at >= datetime.fromisoformat(start_date))
    if end_date:
        types_q = types_q.where(Meeting.recorded_at <= datetime.fromisoformat(end_date))
    types_q = types_q.group_by(MeetingAnalysis.meeting_type).order_by(func.count(MeetingAnalysis.id).desc())

    result = await db.execute(types_q)

    rows = result.all()
    total = sum(row[1] for row in rows) or 1

    return [
        MeetingTypeBreakdownOut(
            meeting_type=row[0] or "general",
            count=row[1],
            percentage=round(row[1] / total * 100, 1),
        )
        for row in rows
    ]


@router.get("/{org_id}/computers", response_model=list[OrgComputerOut])
async def list_org_computers(
    org_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all computers belonging to members of this organization. Requires admin/owner role."""
    await _require_org_admin(user, org_id, db)

    # Join Computer with User where user is an org member
    result = await db.execute(
        select(Computer, User)
        .join(User, Computer.user_id == User.id)
        .join(OrganizationMember, OrganizationMember.user_id == User.id)
        .where(OrganizationMember.organization_id == org_id)
        .order_by(Computer.last_seen.desc())
    )
    rows = result.all()

    return [
        OrgComputerOut(
            id=computer.id,
            name=computer.name,
            machine_id=computer.machine_id,
            last_seen=computer.last_seen,
            user_id=u.id,
            user_email=u.email,
            user_full_name=u.full_name,
        )
        for computer, u in rows
    ]
