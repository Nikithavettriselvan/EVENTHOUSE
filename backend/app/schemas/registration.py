from datetime import datetime
from pydantic import BaseModel, ConfigDict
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