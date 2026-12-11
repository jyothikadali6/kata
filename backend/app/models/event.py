"""
Event ORM model.
event_code has a unique constraint enforced at both DB and service layer.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (UniqueConstraint("event_code", name="uq_events_event_code"),)

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    event_code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    venue: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)  # concert | conference | sports | theatre
    event_datetime: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ticket_price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    seats_available: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    bookings: Mapped[list["Booking"]] = relationship(  # noqa: F821
        "Booking", back_populates="event", lazy="select"
    )

    @property
    def is_past(self) -> bool:
        """True when the event's start time has already passed."""
        event_dt = self.event_datetime
        # SQLite stores datetimes without timezone; normalise before comparing.
        if event_dt.tzinfo is None:
            event_dt = event_dt.replace(tzinfo=timezone.utc)
        return event_dt < datetime.now(timezone.utc)

    @property
    def is_sold_out(self) -> bool:
        return self.seats_available == 0
