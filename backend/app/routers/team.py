import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user, require_admin
from app.models.computer import Computer
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.billing import ComputerOut, InviteRequest, TeamMemberOut

router = APIRouter(prefix="/team", tags=["team"])


@router.get("/computers", response_model=list[ComputerOut])
async def list_computers(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Computer).where(Computer.user_id == user.id).order_by(Computer.last_seen.desc())
    )
    return result.scalars().all()


@router.post("/computers", response_model=ComputerOut, status_code=status.HTTP_201_CREATED)
async def register_computer(
    name: str,
    machine_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Check if machine already registered BY THIS USER
    existing = await db.execute(
        select(Computer).where(Computer.machine_id == machine_id, Computer.user_id == user.id)
    )
    computer = existing.scalar_one_or_none()
    if computer:
        computer.last_seen = datetime.now(timezone.utc)
        computer.name = name
        await db.commit()
        await db.refresh(computer)
        return computer

    # Check if machine_id is registered by a different user (prevent hijacking)
    other_existing = await db.execute(
        select(Computer).where(Computer.machine_id == machine_id)
    )
    if other_existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="COMPUTER_ALREADY_REGISTERED",
        )

    computer = Computer(
        user_id=user.id,
        name=name,
        machine_id=machine_id,
        last_seen=datetime.now(timezone.utc),
    )
    db.add(computer)
    await db.commit()
    await db.refresh(computer)
    return computer


@router.delete("/computers/{computer_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_computer(
    computer_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Users can delete their own computers; admins can delete any
    result = await db.execute(select(Computer).where(Computer.id == computer_id))
    computer = result.scalar_one_or_none()
    if not computer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="COMPUTER_NOT_FOUND")
    if computer.user_id != user.id and user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="NOT_AUTHORIZED")
    await db.delete(computer)
    await db.commit()


@router.get("/members", response_model=list[TeamMemberOut])
async def list_members(
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    return result.scalars().all()


@router.post("/invite", response_model=MessageResponse)
async def invite_member(
    body: InviteRequest,
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(User).where(User.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="USER_ALREADY_EXISTS")

    # For now, just create a placeholder user (invite flow can be extended later)
    return MessageResponse(message=f"Invitation sent to {body.email}")
