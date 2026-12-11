from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db            # un path-ku match pannunga
from app.models.registration import Registration
from app.models.event import Event
from app.models.user import User

router = APIRouter(prefix="/verify", tags=["verify"])


@router.get("/{certificate_code}")
def verify_certificate(certificate_code: str, db: Session = Depends(get_db)):
    reg = db.execute(
        select(Registration).where(
            Registration.certificate_code == certificate_code,
            Registration.checked_in_at.is_not(None),
        )
    ).scalar_one_or_none()

    if reg is None:
        raise HTTPException(status_code=404, detail="Certificate not found")

    student = db.get(User, reg.user_id)
    event = db.get(Event, reg.event_id)
    organizer = db.get(User, event.organizer_id)

    return {
        "valid": True,
        "student_name": student.name,
        "event_title": event.title,
        "event_date": event.start_time.strftime("%d %B %Y"),
        "organizer_name": organizer.name,
    }