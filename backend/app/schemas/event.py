from pydantic import BaseModel, ConfigDict, Field, AwareDatetime, model_validator
from typing import Literal

# TODO: unga form-la irukkura values mattum podunga
EventType = Literal["workshop", "seminar", "hackathon", "cultural", "sports", "other"]
# TODO: signup-la use panna same department list copy pannunga + "All"
Department = Literal["CSE", "IT", "ECE", "EEE", "MECH", "CIVIL", "All"]


class EventBase(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=10)
    event_type: EventType
    department: Department
    venue: str = Field(min_length=2, max_length=150)
    start_time: AwareDatetime
    end_time: AwareDatetime
    registration_deadline: AwareDatetime
    capacity: int = Field(gt=0, le=10000)
    poster_url: str | None = Field(default=None, max_length=300)

    @model_validator(mode="after")
    def check_times(self):
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        if self.registration_deadline > self.start_time:
            raise ValueError("registration_deadline must be before start_time")
        return self


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=150)
    description: str | None = Field(default=None, min_length=10)
    event_type: EventType | None = None
    department: Department | None = None
    venue: str | None = Field(default=None, min_length=2, max_length=150)
    start_time: AwareDatetime | None = None
    end_time: AwareDatetime | None = None
    registration_deadline: AwareDatetime | None = None
    capacity: int | None = Field(default=None, gt=0, le=10000)
    poster_url: str | None = Field(default=None, max_length=300)


class EventResponse(EventBase):
    id: int
    organizer_id: int
    registered_count: int = 0
    checked_in_count: int = 0
    seats_left: int = 0
    model_config = ConfigDict(from_attributes=True)