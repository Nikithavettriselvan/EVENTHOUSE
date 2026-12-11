from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_role
from app.models.event import Event
from app.models.registration import Registration
from app.models.user import User
from app.schemas.registration import RegistrationOut, TicketOut
from app.schemas.event import EventResponse
from app.schemas.registration import (
    CheckInRequest,
    CheckInResponse,
    RegistrationOut,
    TicketOut,
    AttendeeOut
)
from io import BytesIO
from typing import Literal

from fastapi import Query
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
import secrets
import os
from fastapi.responses import StreamingResponse
from app.services.certificate import build_certificate_pdf
from app.services.event_report import build_event_report_pdf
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

@router.get("/mine", response_model=list[TicketOut])
def my_tickets(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("student")),
):
    rows = db.execute(
        select(Registration, Event)
        .join(Event, Event.id == Registration.event_id)
        .where(Registration.user_id == current_user.id)
        .order_by(Registration.created_at.desc())
    ).all()

    return [
        TicketOut(
            id=reg.id,
            ticket_code=reg.ticket_code,
            checked_in_at=reg.checked_in_at,
            created_at=reg.created_at,
            event=EventResponse.model_validate(event),
        )
        for reg, event in rows
    ]


@router.post("/check-in", response_model=CheckInResponse)
def check_in(
    payload: CheckInRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("organizer")),
):
    # 1. Ticket lock pannitu edu (rendu organizer same QR-ah same time scan panna, oru thadava mattum pogum)
    reg = db.execute(
        select(Registration)
        .where(Registration.ticket_code == payload.ticket_code)
        .with_for_update()
    ).scalar_one_or_none()

    if reg is None:
        raise HTTPException(status_code=404, detail="Invalid ticket")

    event = db.get(Event, reg.event_id)

    # 2. Indha organizer-oda event-ah?
    if event.organizer_id != current_user.id:
        raise HTTPException(status_code=403, detail="This ticket is not for your event")
    if reg.event_id != payload.event_id:
        raise HTTPException(status_code=400, detail="This ticket is for a different event")
    # 3. Already scan aagiducha?
    if reg.checked_in_at is not None:
        raise HTTPException(status_code=409, detail="Already checked in")

    # 4. Mark
    reg.checked_in_at = datetime.now(timezone.utc)
    reg.certificate_code = secrets.token_urlsafe(12)
    student = db.get(User, reg.user_id)
    db.commit()
    db.refresh(reg)

    attended = db.scalar(
        select(func.count(Registration.id)).where(
            Registration.event_id == event.id,
            Registration.checked_in_at.is_not(None),
        )
    )

    return CheckInResponse(
        student_name=student.name,
        event_title=event.title,
        checked_in_at=reg.checked_in_at,
        attended_count=attended or 0,
    )

@router.get("/events/{event_id}/attendees", response_model=list[AttendeeOut])
def event_attendees(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("organizer")),
):
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.organizer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your event")

    rows = db.execute(
        select(Registration, User)
        .join(User, User.id == Registration.user_id)
        .where(Registration.event_id == event_id)
        .order_by(Registration.created_at)
    ).all()

    return [
        AttendeeOut(
            registration_id=reg.id,
            name=u.name,
            email=u.email,
            department=u.department,
            register_number=u.register_number,
            registered_at=reg.created_at,
            checked_in_at=reg.checked_in_at,
        )
        for reg, u in rows
    ]

def _safe(value):
    # Excel formula injection thadukka: =, +, -, @ la aarambichaa ' munnadi podurom
    if isinstance(value, str) and value[:1] in ("=", "+", "-", "@"):
        return "'" + value
    return value


@router.get("/events/{event_id}/export")
def export_attendees(
    event_id: int,
    type: Literal["registered", "attended"] = Query("registered"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("organizer")),
):
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.organizer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your event")

    stmt = (
        select(Registration, User)
        .join(User, User.id == Registration.user_id)
        .where(Registration.event_id == event_id)
        .order_by(User.name)
    )
    if type == "attended":
        stmt = stmt.where(Registration.checked_in_at.is_not(None))
    rows = db.execute(stmt).all()

    ist = timezone(timedelta(hours=5, minutes=30))
    fmt = lambda d: d.astimezone(ist).strftime("%d-%m-%Y %H:%M") if d else ""

    wb = Workbook()
    ws = wb.active
    ws.title = "Attended" if type == "attended" else "Registered"
    headers = ["S.No", "Name", "Register No", "Department", "Email", "Registered At"]
    if type == "attended":
        headers.append("Checked In At")
    else:
        headers.append("Status")
    ws.append(headers)

    for i, (reg, u) in enumerate(rows, start=1):
        row = [
            i,
            _safe(u.name),
            _safe(u.register_number or ""),
            _safe(u.department),
            _safe(u.email),
            fmt(reg.created_at),
        ]
        if type == "attended":
            row.append(fmt(reg.checked_in_at))
        else:
            row.append("Attended" if reg.checked_in_at else "Not attended")
        ws.append(row)

    for col, width in zip("ABCDEFG", (6, 24, 16, 14, 30, 18, 18)):
        ws.column_dimensions[col].width = width

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)

    slug = "".join(c if c.isalnum() else "_" for c in event.title)[:40]
    filename = f"{slug}_{type}.xlsx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

@router.get("/{registration_id}/certificate")
def download_certificate(
    registration_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("student")),
):
    reg = db.get(Registration, registration_id)
    if reg is None or reg.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Registration not found")

    if reg.checked_in_at is None:
        raise HTTPException(status_code=403, detail="Certificate is only for attended students")

    event = db.get(Event, reg.event_id)
    if event.end_time > datetime.now(timezone.utc):
        raise HTTPException(status_code=403, detail="Certificate available after the event ends")

    # Old check-ins-ku fallback
    if reg.certificate_code is None:
        reg.certificate_code = secrets.token_urlsafe(12)
        db.commit()
        db.refresh(reg)

    organizer = db.get(User, event.organizer_id)
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")

    pdf = build_certificate_pdf(
        student_name=current_user.name,
        event_title=event.title,
        event_date=event.start_time.strftime("%d %B %Y"),
        organizer_name=organizer.name,
        certificate_code=reg.certificate_code,
        verify_url=f"{frontend_url}/verify/{reg.certificate_code}",
    )

    return StreamingResponse(
        pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="certificate.pdf"'},
    )

@router.get("/events/{event_id}/report")
def event_report(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("organizer")),
):
    event = db.get(Event, event_id)
    if event is None or event.organizer_id != current_user.id:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.end_time > datetime.now(timezone.utc):
        raise HTTPException(status_code=403, detail="Report available after the event ends")

    result = db.execute(
        select(Registration, User)
        .join(User, User.id == Registration.user_id)
        .where(Registration.event_id == event_id)
        .order_by(User.name)
    ).all()

    rows = [
        {
            "name": u.name,
            "register_number": u.register_number,
            "department": u.department,
            "attended": r.checked_in_at is not None,
        }
        for r, u in result
    ]

    pdf = build_event_report_pdf(
        {
            "title": event.title,
            "event_type": event.event_type,
            "department": event.department,
            "venue": event.venue,
            "organizer_name": current_user.name,
            "date": event.start_time.strftime("%d %B %Y"),
            "capacity": event.capacity,
        },
        rows,
    )
    return StreamingResponse(
        pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="event-report.pdf"'},
    )

@router.delete("/{registration_id}", status_code=204)
def cancel_registration(
    registration_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("student")),
):
    reg = db.execute(
        select(Registration)
        .where(Registration.id == registration_id)
        .with_for_update()
    ).scalar_one_or_none()

    if reg is None or reg.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Registration not found")
    if reg.checked_in_at is not None:
        raise HTTPException(status_code=409, detail="Cannot cancel after check-in")

    event = db.get(Event, reg.event_id)
    if event.start_time <= datetime.now(timezone.utc):
        raise HTTPException(status_code=403, detail="Cannot cancel after the event has started")

    db.delete(reg)
    db.commit()