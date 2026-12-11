"""
EventRepository — all database operations for the Event model.
Keeps SQL out of the service layer.
"""
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.event import Event


class EventRepository:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    async def get_by_id(self, event_id: str) -> Optional[Event]:
        result = await self._db.execute(select(Event).where(Event.id == event_id))
        return result.scalars().first()

    async def get_by_code(self, event_code: str) -> Optional[Event]:
        result = await self._db.execute(
            select(Event).where(Event.event_code == event_code.upper())
        )
        return result.scalars().first()

    async def list_upcoming(self) -> list[Event]:
        now = datetime.now(timezone.utc)
        result = await self._db.execute(
            select(Event).where(Event.event_datetime > now).order_by(Event.event_datetime)
        )
        return list(result.scalars().all())

    async def search(
        self,
        name: Optional[str] = None,
        venue: Optional[str] = None,
        category: Optional[str] = None,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
        price_min: Optional[float] = None,
        price_max: Optional[float] = None,
    ) -> list[Event]:
        query = select(Event)
        if name:
            query = query.where(Event.name.ilike(f"%{name}%"))
        if venue:
            query = query.where(Event.venue.ilike(f"%{venue}%"))
        if category:
            query = query.where(Event.category == category.lower())
        if date_from:
            query = query.where(Event.event_datetime >= date_from)
        if date_to:
            query = query.where(Event.event_datetime <= date_to)
        if price_min is not None:
            query = query.where(Event.ticket_price >= price_min)
        if price_max is not None:
            query = query.where(Event.ticket_price <= price_max)
        result = await self._db.execute(query.order_by(Event.event_datetime))
        return list(result.scalars().all())

    async def create(self, event: Event) -> Event:
        self._db.add(event)
        await self._db.commit()
        await self._db.refresh(event)
        return event

    async def update(self, event: Event) -> Event:
        await self._db.commit()
        await self._db.refresh(event)
        return event

    async def delete(self, event: Event) -> None:
        await self._db.delete(event)
        await self._db.commit()
