"""Pydantic schemas for Booking request/response shapes."""
from datetime import datetime

from pydantic import BaseModel, field_validator

from app.models.booking import BookingStatus


class BookTicketsRequest(BaseModel):
    tickets: int

    @field_validator("tickets")
    @classmethod
    def tickets_at_least_one(cls, v: int) -> int:
        if v < 1:
            raise ValueError("Number of tickets must be at least 1")
        return v


class BookingOut(BaseModel):
    id: str
    event_id: str
    user_id: str
    tickets: int
    total_price: float
    status: BookingStatus
    booked_at: datetime

    # Nested event summary for convenience
    event_name: str = ""
    event_datetime: datetime | None = None
    event_venue: str = ""

    model_config = {"from_attributes": True}


class BookingAdminOut(BookingOut):
    """Extended booking schema for admin — includes the booker's username."""
    username: str = ""
