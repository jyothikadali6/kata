"""
BookingRepository — all database operations for the Booking model.
"""
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.booking import Booking


class BookingRepository:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    async def get_by_id(self, booking_id: str) -> Optional[Booking]:
        result = await self._db.execute(
            select(Booking)
            .options(selectinload(Booking.event), selectinload(Booking.user))
            .where(Booking.id == booking_id)
        )
        return result.scalars().first()

    async def list_by_user(self, user_id: str) -> list[Booking]:
        result = await self._db.execute(
            select(Booking)
            .options(selectinload(Booking.event))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc())
        )
        return list(result.scalars().all())

    async def list_all(self) -> list[Booking]:
        """Return every booking across all users (admin use)."""
        result = await self._db.execute(
            select(Booking)
            .options(selectinload(Booking.event), selectinload(Booking.user))
            .order_by(Booking.booked_at.desc())
        )
        return list(result.scalars().all())

    async def create(self, booking: Booking) -> Booking:
        self._db.add(booking)
        await self._db.commit()
        await self._db.refresh(booking)
        return booking

    async def update(self, booking: Booking) -> Booking:
        await self._db.commit()
        await self._db.refresh(booking)
        return booking
