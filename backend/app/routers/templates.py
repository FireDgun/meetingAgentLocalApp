"""Meeting template CRUD endpoints."""
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.meeting_template import MeetingTemplate
from app.models.organization import OrganizationMember
from app.models.user import User

router = APIRouter(prefix="/templates", tags=["templates"])


# ── Schemas ──

class TemplateCreate(BaseModel):
    name: str
    description: str | None = None
    prompt_additions: str | None = None
    organization_id: uuid.UUID | None = None
    is_default: bool = False


class TemplateUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    prompt_additions: str | None = None
    is_default: bool | None = None


class TemplateOut(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None
    prompt_additions: str | None
    organization_id: uuid.UUID | None
    is_default: bool
    created_at: datetime
    model_config = {"from_attributes": True}


# ── Helpers ──

async def _get_user_org_ids(user: User, db: AsyncSession) -> list[uuid.UUID]:
    """Return all organization IDs the user belongs to."""
    result = await db.execute(
        select(OrganizationMember.organization_id).where(
            OrganizationMember.user_id == user.id
        )
    )
    return [row[0] for row in result.all()]


async def _require_org_admin_for_template(
    user: User, organization_id: uuid.UUID, db: AsyncSession
) -> None:
    """Ensure user is an admin or owner of the given organization."""
    result = await db.execute(
        select(OrganizationMember).where(
            OrganizationMember.organization_id == organization_id,
            OrganizationMember.user_id == user.id,
        )
    )
    member = result.scalar_one_or_none()
    if not member or member.role not in ("owner", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required for this organization",
        )


# ── Endpoints ──

@router.get("", response_model=list[TemplateOut])
async def list_templates(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List templates: all default templates + templates for the user's organizations."""
    org_ids = await _get_user_org_ids(user, db)

    conditions = [MeetingTemplate.is_default == True]  # noqa: E712
    if org_ids:
        conditions.append(MeetingTemplate.organization_id.in_(org_ids))

    result = await db.execute(
        select(MeetingTemplate)
        .where(or_(*conditions))
        .order_by(MeetingTemplate.is_default.desc(), MeetingTemplate.name)
    )
    return result.scalars().all()


@router.post("", response_model=TemplateOut, status_code=status.HTTP_201_CREATED)
async def create_template(
    body: TemplateCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new meeting template. Requires org admin for org-scoped templates."""
    if body.organization_id:
        await _require_org_admin_for_template(user, body.organization_id, db)

    # Only system admins can create global default templates
    if body.is_default and not body.organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CANNOT_CREATE_DEFAULT_TEMPLATE",
        )

    template = MeetingTemplate(
        name=body.name,
        description=body.description,
        prompt_additions=body.prompt_additions,
        organization_id=body.organization_id,
        is_default=body.is_default,
    )
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return template


@router.put("/{template_id}", response_model=TemplateOut)
async def update_template(
    template_id: uuid.UUID,
    body: TemplateUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an existing template. Org admin required for org templates."""
    result = await db.execute(
        select(MeetingTemplate).where(MeetingTemplate.id == template_id)
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")

    # Check permissions: org templates require org admin
    if template.organization_id:
        await _require_org_admin_for_template(user, template.organization_id, db)

    # Default templates cannot be edited by non-system users
    if template.is_default and not template.organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Default templates cannot be modified",
        )

    if body.name is not None:
        template.name = body.name
    if body.description is not None:
        template.description = body.description
    if body.prompt_additions is not None:
        template.prompt_additions = body.prompt_additions
    if body.is_default is not None:
        template.is_default = body.is_default

    await db.commit()
    await db.refresh(template)
    return template


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template(
    template_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a template. Org admin required for org templates. Default templates cannot be deleted."""
    result = await db.execute(
        select(MeetingTemplate).where(MeetingTemplate.id == template_id)
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")

    # Default templates cannot be deleted
    if template.is_default and not template.organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Default templates cannot be deleted",
        )

    # Check permissions: org templates require org admin
    if template.organization_id:
        await _require_org_admin_for_template(user, template.organization_id, db)

    await db.delete(template)
    await db.commit()
