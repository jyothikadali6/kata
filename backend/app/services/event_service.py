"""
EventService — all business logic for creating, updating, deleting, and querying events.
Business rules enforced here:
  - Unique event code (checked before DB write to give a clear error)
  - Only admins may mutate events (enforced at route level, not here)
"""
from datetime import datetime
from typing import Optional

from fastapi import HTTPException, status

from app.models.event import Event
from app.repositories.event_repository import EventRepository
from app.schemas.event import AddSeatsRequest, EventCreate, EventOut, EventUpdate


class EventService:
    def __init__(self, repo: EventRepository) -> None:
        self._repo = repo

    async def create_event(self, payload: EventCreate) -> EventOut:
        """
        Create a new event.
        Rejects duplicate event codes with 409.
        """
        existing = await self._repo.get_by_code(payload.event_code)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Event code '{payload.event_code}' is already in use",
            )

        event = Event(
            event_code=payload.event_code,
            name=payload.name,
            venue=payload.venue,
            category=payload.category,
            event_datetime=payload.event_datetime,
            ticket_price=payload.ticket_price,
            seats_available=payload.seats_available,
        )
        saved = await self._repo.create(event)
        return self._to_out(saved)

    async def list_upcoming(self) -> list[EventOut]:
        events = await self._repo.list_upcoming()
        return [self._to_out(e) for e in events]

    async def search(
        self,
        name: Optional[str] = None,
        venue: Optional[str] = None,
        category: Optional[str] = None,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
        price_min: Optional[float] = None,
        price_max: Optional[float] = None,
    ) -> list[EventOut]:
        events = await self._repo.search(
            name=name,
            venue=venue,
            category=category,
            date_from=date_from,
            date_to=date_to,
            price_min=price_min,
            price_max=price_max,
        )
        return [self._to_out(e) for e in events]

    async def update_event(self, event_id: str, payload: EventUpdate) -> EventOut:
        """
        Partial update — only fields supplied in the payload are changed.
        Rejects code changes that collide with an existing event.
        """
        event = await self._get_or_404(event_id)

        if payload.event_code and payload.event_code != event.event_code:
            conflict = await self._repo.get_by_code(payload.event_code)
            if conflict:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Event code '{payload.event_code}' is already in use",
                )
            event.event_code = payload.event_code

        if payload.name is not None:
            event.name = payload.name
        if payload.venue is not None:
            event.venue = payload.venue
        if payload.category is not None:
            event.category = payload.category
        if payload.event_datetime is not None:
            event.event_datetime = payload.event_datetime
        if payload.ticket_price is not None:
            event.ticket_price = payload.ticket_price
        if payload.seats_available is not None:
            event.seats_available = payload.seats_available

        updated = await self._repo.update(event)
        return self._to_out(updated)

    async def delete_event(self, event_id: str) -> None:
        event = await self._get_or_404(event_id)
        await self._repo.delete(event)

    async def add_seats(self, event_id: str, payload: AddSeatsRequest) -> EventOut:
        event = await self._get_or_404(event_id)
        event.seats_available += payload.seats
        updated = await self._repo.update(event)
        return self._to_out(updated)

    async def get_event(self, event_id: str) -> EventOut:
        event = await self._get_or_404(event_id)
        return self._to_out(event)

    # ------------------------------------------------------------------ helpers

    async def _get_or_404(self, event_id: str) -> Event:
        event = await self._repo.get_by_id(event_id)
        if not event:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
        return event

    @staticmethod
    def _to_out(event: Event) -> EventOut:
        return EventOut(
            id=event.id,
            event_code=event.event_code,
            name=event.name,
            venue=event.venue,
            category=event.category,
            event_datetime=event.event_datetime,
            ticket_price=float(event.ticket_price),
            seats_available=event.seats_available,
            is_past=event.is_past,
            is_sold_out=event.is_sold_out,
        )
