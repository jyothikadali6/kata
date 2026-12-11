"""
Booking ORM model.
Stores everything required by the spec: user, event, ticket count,
total price at booking time, timestamp, and status.
"""
import uuid
from datetime import datetime, timezone
from enum import Enum as PyEnum
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, Numeric, String, TypeDecorator, VARCHAR
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class BookingStatus(str, PyEnum):
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"


class BookingStatusType(TypeDecorator):
    """
    Stores BookingStatus as a plain VARCHAR in the database using the enum
    *value* (lowercase).  This avoids the asyncpg native-enum serialiser
    sending the Python member *name* (CONFIRMED) instead of the value.
    """
    impl = VARCHAR(20)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if isinstance(value, BookingStatus):
            return value.value  # "confirmed" / "cancelled"
        return str(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return BookingStatus(value)


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    event_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tickets: Mapped[int] = mapped_column(Integer, nullable=False)
    total_price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    status: Mapped[BookingStatus] = mapped_column(
        BookingStatusType(),
        nullable=False,
        default=BookingStatus.CONFIRMED,
    )
    booked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="bookings")  # noqa: F821
    event: Mapped["Event"] = relationship("Event", back_populates="bookings")  # noqa: F821

    @property
    def is_cancelled(self) -> bool:
        return self.status == BookingStatus.CANCELLED
