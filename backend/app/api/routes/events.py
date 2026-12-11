"""Event routes — list, search, create (admin), update (admin), delete (admin), add-seats (admin), book."""
from typing import Optional
from datetime import datetime

from fastapi import APIRouter, BackgroundTasks, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user, require_admin
from app.db.session import get_db
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.repositories.user_repository import UserRepository
from app.schemas.booking import BookTicketsRequest, BookingOut
from app.schemas.event import AddSeatsRequest, EventCreate, EventOut, EventUpdate
from app.services.booking_service import BookingService
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["events"])


def _event_service(db: AsyncSession = Depends(get_db)) -> EventService:
    return EventService(EventRepository(db))


def _booking_service(db: AsyncSession = Depends(get_db)) -> BookingService:
    return BookingService(BookingRepository(db), EventRepository(db), UserRepository(db))


@router.get("", response_model=list[EventOut])
async def list_events(
    _: User = Depends(get_current_user),
    service: EventService = Depends(_event_service),
):
    """Return all upcoming events."""
    return await service.list_upcoming()


@router.get("/search", response_model=list[EventOut])
async def search_events(
    name: Optional[str] = None,
    venue: Optional[str] = None,
    category: Optional[str] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    price_min: Optional[float] = None,
    price_max: Optional[float] = None,
    _: User = Depends(get_current_user),
    service: EventService = Depends(_event_service),
):
    """Search/filter events by any combination of fields."""
    return await service.search(
        name=name,
        venue=venue,
        category=category,
        date_from=date_from,
        date_to=date_to,
        price_min=price_min,
        price_max=price_max,
    )


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
async def create_event(
    payload: EventCreate,
    _: User = Depends(require_admin),
    service: EventService = Depends(_event_service),
):
    """Create a new event (admin only)."""
    return await service.create_event(payload)


@router.put("/{event_id}", response_model=EventOut)
async def update_event(
    event_id: str,
    payload: EventUpdate,
    _: User = Depends(require_admin),
    service: EventService = Depends(_event_service),
):
    """Update an event's details (admin only)."""
    return await service.update_event(event_id, payload)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: str,
    _: User = Depends(require_admin),
    service: EventService = Depends(_event_service),
):
    """Delete an event (admin only)."""
    await service.delete_event(event_id)


@router.post("/{event_id}/add-seats", response_model=EventOut)
async def add_seats(
    event_id: str,
    payload: AddSeatsRequest,
    _: User = Depends(require_admin),
    service: EventService = Depends(_event_service),
):
    """Add seats to an event (admin only)."""
    return await service.add_seats(event_id, payload)


@router.post("/{event_id}/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
async def book_event(
    event_id: str,
    payload: BookTicketsRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    service: BookingService = Depends(_booking_service),
):
    """Book tickets and email a confirmation."""
    return await service.book_tickets(
        event_id,
        current_user.id,
        payload,
        user_email=current_user.email,
        username=current_user.username,
        background_tasks=background_tasks,
    )
