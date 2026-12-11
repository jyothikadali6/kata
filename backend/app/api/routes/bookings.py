"""Booking routes — my bookings, cancel, and admin all-bookings."""
from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user, require_admin
from app.db.session import get_db
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.repositories.user_repository import UserRepository
from app.schemas.booking import BookingAdminOut, BookingOut
from app.services.booking_service import BookingService

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


def _service(db: AsyncSession = Depends(get_db)) -> BookingService:
    return BookingService(
        BookingRepository(db),
        EventRepository(db),
        UserRepository(db),
    )


@router.get("/me", response_model=list[BookingOut])
async def my_bookings(
    current_user: User = Depends(get_current_user),
    service: BookingService = Depends(_service),
):
    return await service.get_my_bookings(current_user.id)


@router.get("/all", response_model=list[BookingAdminOut])
async def all_bookings(
    _: User = Depends(require_admin),
    service: BookingService = Depends(_service),
):
    return await service.get_all_bookings()


@router.post("/{booking_id}/cancel", response_model=BookingOut)
async def cancel_booking(
    booking_id: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    service: BookingService = Depends(_service),
):
    """Cancel a booking and email the user a cancellation confirmation."""
    return await service.cancel_booking(
        booking_id,
        current_user.id,
        user_email=current_user.email,
        username=current_user.username,
        background_tasks=background_tasks,
    )
