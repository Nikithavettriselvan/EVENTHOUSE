from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_role
from app.models.event import Event
from app.schemas.event import EventCreate, EventUpdate, EventResponse
from app.models.registration import Registration

router = APIRouter(prefix="/events", tags=["Events"])


def get_event_or_404(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event

def to_event_response(
    event: Event, registered_count: int, checked_in_count: int = 0
) -> EventResponse:
    data = EventResponse.model_validate(event)
    data.registered_count = registered_count
    data.checked_in_count = checked_in_count
    data.seats_left = max(event.capacity - registered_count, 0)
    return data
@router.post("/", response_model=EventResponse, status_code=201)
def create_event(
    data: EventCreate,
    db: Session = Depends(get_db),
    user=Depends(require_role("organizer")),
):
    event = Event(**data.model_dump(), organizer_id=user.id)
    db.add(event)
    db.commit()
    db.refresh(event)
    return to_event_response(event, 0, 0)   


@router.get("/", response_model=list[EventResponse])
def list_events(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Event, func.count(Registration.id), func.count(Registration.checked_in_at))
        .outerjoin(Registration, Registration.event_id == Event.id)
        .group_by(Event.id)
        .order_by(Event.start_time.desc())
        .offset(skip)
        .limit(limit)
    )
    rows = db.execute(stmt).all()
    return [to_event_response(e, reg, att) for e, reg, att in rows]

@router.get("/mine", response_model=list[EventResponse])
def my_events(
    db: Session = Depends(get_db),
    user=Depends(require_role("organizer")),
):
    stmt = (
        select(
            Event,
            func.count(Registration.id),
            func.count(Registration.checked_in_at),
        )
        .outerjoin(Registration, Registration.event_id == Event.id)
        .where(Event.organizer_id == user.id)
        .group_by(Event.id)
        .order_by(Event.start_time.desc())
    )
    rows = db.execute(stmt).all()
    return [to_event_response(e, reg, att) for e, reg, att in rows]

@router.get("/{event_id}", response_model=EventResponse)
def get_event(event_id: int, db: Session = Depends(get_db)):
    event = get_event_or_404(db, event_id)
    reg, att = db.execute(
        select(func.count(Registration.id), func.count(Registration.checked_in_at))
        .where(Registration.event_id == event_id)
    ).one()
    return to_event_response(event, reg, att)

@router.patch("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    data: EventUpdate,
    db: Session = Depends(get_db),
    user=Depends(require_role("organizer")),
):
    event = get_event_or_404(db, event_id)
    if event.organizer_id != user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own events")

    reg, att = db.execute(
        select(func.count(Registration.id), func.count(Registration.checked_in_at))
        .where(Registration.event_id == event_id)
    ).one()

    changes = data.model_dump(exclude_unset=True)

    if "capacity" in changes and changes["capacity"] < reg:
        raise HTTPException(
            status_code=400,
            detail=f"Capacity cannot be less than registered count ({reg})",
        )

    for field, value in changes.items():
        setattr(event, field, value)

    if event.end_time <= event.start_time:
        raise HTTPException(status_code=422, detail="end_time must be after start_time")
    if event.registration_deadline > event.start_time:
        raise HTTPException(status_code=422, detail="registration_deadline must be before start_time")

    db.commit()
    db.refresh(event)
    return to_event_response(event, reg, att)


@router.delete("/{event_id}", status_code=204)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    user=Depends(require_role("organizer")),
):
    event = get_event_or_404(db, event_id)
    if event.organizer_id != user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own events")
    db.delete(event)
    db.commit()

