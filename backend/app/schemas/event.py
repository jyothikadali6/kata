"""Pydantic schemas for Event request/response shapes."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, field_validator

VALID_CATEGORIES = {"concert", "conference", "sports", "theatre"}


class EventCreate(BaseModel):
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: float
    seats_available: int

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        if v.lower() not in VALID_CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(sorted(VALID_CATEGORIES))}")
        return v.lower()

    @field_validator("ticket_price")
    @classmethod
    def price_must_be_positive(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("Ticket price must be greater than 0")
        return v

    @field_validator("seats_available")
    @classmethod
    def seats_must_be_positive(cls, v: int) -> int:
        if v < 1:
            raise ValueError("Seats available must be at least 1")
        return v

    @field_validator("event_code")
    @classmethod
    def event_code_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Event code cannot be blank")
        return v.strip().upper()


class EventUpdate(BaseModel):
    event_code: Optional[str] = None
    name: Optional[str] = None
    venue: Optional[str] = None
    category: Optional[str] = None
    event_datetime: Optional[datetime] = None
    ticket_price: Optional[float] = None
    seats_available: Optional[int] = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v.lower() not in VALID_CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(sorted(VALID_CATEGORIES))}")
        return v.lower() if v else v

    @field_validator("event_code")
    @classmethod
    def event_code_not_blank(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError("Event code cannot be blank")
        return v.strip().upper() if v else v


class AddSeatsRequest(BaseModel):
    seats: int

    @field_validator("seats")
    @classmethod
    def seats_must_be_positive(cls, v: int) -> int:
        if v < 1:
            raise ValueError("Seats to add must be at least 1")
        return v


class EventOut(BaseModel):
    id: str
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: float
    seats_available: int
    is_past: bool
    is_sold_out: bool

    model_config = {"from_attributes": True}


class EventSearchParams(BaseModel):
    name: Optional[str] = None
    venue: Optional[str] = None
    category: Optional[str] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    price_min: Optional[float] = None
    price_max: Optional[float] = None
