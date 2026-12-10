from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.event import EventResponse



class RegistrationOut(BaseModel):
    id: int
    event_id: int
    user_id: int
    ticket_code: str
    checked_in_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class TicketOut(BaseModel):
    id: int
    ticket_code: str
    checked_in_at: datetime | None = None
    created_at: datetime
    event: EventResponse

    model_config = ConfigDict(from_attributes=True)

class CheckInRequest(BaseModel):
    ticket_code: str = Field(min_length=1, max_length=64)
    event_id: int


class CheckInResponse(BaseModel):
    student_name: str
    event_title: str
    checked_in_at: datetime
    attended_count: int

class AttendeeOut(BaseModel):
    registration_id: int
    name: str
    email: str
    department: str
    register_number: str | None = None
    registered_at: datetime
    checked_in_at: datetime | None = None