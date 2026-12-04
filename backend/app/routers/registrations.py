from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_role
from app.models.event import Event
from app.models.registration import Registration
from app.models.user import User
from app.schemas.registration import RegistrationOut

router = APIRouter(prefix="/registrations", tags=["Registrations"])


@router.post(
    "/events/{event_id}",
    response_model=RegistrationOut,
    status_code=status.HTTP_201_CREATED,
)
def register_for_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("student")),
):
    # 1. Event-ah lock pannitu edu (2 students same time vandha, oru aal wait pannum)
    event = db.execute(
        select(Event).where(Event.id == event_id).with_for_update()
    ).scalar_one_or_none()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    # 2. Deadline check
    if event.registration_deadline < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Registration closed")

    # 3. Already registered check
    existing = db.execute(
        select(Registration).where(
            Registration.event_id == event_id,
            Registration.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="Already registered")

    # 4. Seats full check
    count = len(
        db.execute(
            select(Registration.id).where(Registration.event_id == event_id)
        ).all()
    )
    if count >= event.capacity:
        raise HTTPException(status_code=409, detail="Event is full")

    # 5. Save
    registration = Registration(event_id=event_id, user_id=current_user.id)
    db.add(registration)
    try:
        db.commit()
    except IntegrityError as e:
        db.rollback()
        raise HTTPException(status_code=409, detail="Already registered")
    db.refresh(registration)
    return registration