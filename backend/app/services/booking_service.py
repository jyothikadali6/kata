"""
BookingService — all business logic for booking and cancellation.
Business rules enforced here:
  - Cannot book a past event
  - Ticket count must be >= 1 and <= seats_available
  - Only the booking owner can cancel
  - Cannot cancel after the event has started
  - Cannot cancel a booking twice

Email notifications are sent via FastAPI BackgroundTasks after each
booking/cancellation so they never block the response or conflict with
the DB session.  The caller passes (email, username) so the background
task needs no extra DB access.
"""
from datetime import datetime, timezone

from fastapi import BackgroundTasks, HTTPException, status

from app.models.booking import Booking, BookingStatus
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.repositories.user_repository import UserRepository
from app.schemas.booking import BookingOut, BookTicketsRequest
from app.services.email_service import EmailService


class BookingService:
    def __init__(
        self,
        booking_repo: BookingRepository,
        event_repo: EventRepository,
        user_repo: UserRepository | None = None,
    ) -> None:
        self._booking_repo = booking_repo
        self._event_repo = event_repo
        self._user_repo = user_repo
        self._email = EmailService()

    async def book_tickets(
        self,
        event_id: str,
        user_id: str,
        payload: BookTicketsRequest,
        user_email: str = "",
        username: str = "",
        background_tasks: BackgroundTasks | None = None,
    ) -> BookingOut:
        """
        Book *payload.tickets* seats for the given event.
        Decrements seats_available atomically in the same transaction.
        Queues a confirmation email via BackgroundTasks if provided.
        """
        event = await self._event_repo.get_by_id(event_id)
        if not event:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

        if event.is_past:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot book tickets for an event that has already passed",
            )

        if payload.tickets < 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Number of tickets must be at least 1",
            )
        if payload.tickets > event.seats_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Only {event.seats_available} seat(s) available; "
                    f"requested {payload.tickets}"
                ),
            )

        total_price = float(event.ticket_price) * payload.tickets

        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            tickets=payload.tickets,
            total_price=total_price,
            status=BookingStatus.CONFIRMED,
        )

        event.seats_available -= payload.tickets
        await self._event_repo.update(event)

        saved = await self._booking_repo.create(booking)
        result = self._to_out(saved, event.name, event.event_datetime, event.venue)

        # Queue email — runs after the response is sent, never blocks
        if background_tasks and user_email:
            background_tasks.add_task(
                self._email.send_booking_confirmation_sync,
                to_email=user_email,
                username=username,
                event_name=result.event_name,
                event_venue=result.event_venue,
                event_datetime=result.event_datetime,
                tickets=result.tickets,
                total_price=result.total_price,
                booking_id=result.id,
            )

        return result

    async def cancel_booking(
        self,
        booking_id: str,
        user_id: str,
        user_email: str = "",
        username: str = "",
        background_tasks: BackgroundTasks | None = None,
    ) -> BookingOut:
        """
        Cancel a booking.
        Only the owner may cancel, only before the event starts, and only once.
        """
        booking = await self._booking_repo.get_by_id(booking_id)
        if not booking:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found"
            )

        if booking.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not authorised to cancel this booking",
            )

        if booking.is_cancelled:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Booking is already cancelled",
            )

        event_dt = booking.event.event_datetime
        if event_dt.tzinfo is None:
            event_dt = event_dt.replace(tzinfo=timezone.utc)
        if event_dt <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot cancel a booking after the event has started",
            )

        booking.event.seats_available += booking.tickets
        await self._event_repo.update(booking.event)

        booking.status = BookingStatus.CANCELLED
        updated = await self._booking_repo.update(booking)
        result = self._to_out(
            updated, booking.event.name, booking.event.event_datetime, booking.event.venue
        )

        if background_tasks and user_email:
            background_tasks.add_task(
                self._email.send_cancellation_confirmation_sync,
                to_email=user_email,
                username=username,
                event_name=result.event_name,
                event_venue=result.event_venue,
                event_datetime=result.event_datetime,
                tickets=result.tickets,
                total_price=result.total_price,
                booking_id=result.id,
            )

        return result

    async def get_my_bookings(self, user_id: str) -> list[BookingOut]:
        bookings = await self._booking_repo.list_by_user(user_id)
        return [
            self._to_out(b, b.event.name, b.event.event_datetime, b.event.venue)
            for b in bookings
        ]

    async def get_all_bookings(self) -> list:
        """Return every booking across all users (admin only)."""
        from app.schemas.booking import BookingAdminOut
        bookings = await self._booking_repo.list_all()
        return [
            BookingAdminOut(
                **self._to_out(b, b.event.name, b.event.event_datetime, b.event.venue).model_dump(),
                username=b.user.username,
            )
            for b in bookings
        ]

    @staticmethod
    def _to_out(booking: Booking, event_name: str, event_datetime, event_venue: str) -> BookingOut:
        return BookingOut(
            id=booking.id,
            event_id=booking.event_id,
            user_id=booking.user_id,
            tickets=booking.tickets,
            total_price=float(booking.total_price),
            status=booking.status,
            booked_at=booking.booked_at,
            event_name=event_name,
            event_datetime=event_datetime,
            event_venue=event_venue,
        )
