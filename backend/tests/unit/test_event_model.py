"""
Unit tests for Event model properties (is_past, is_sold_out).
Pure logic tests — no database involved.
"""
from datetime import datetime, timedelta, timezone

import pytest

from app.models.event import Event


def _make_event(offset_hours: int, seats: int = 10) -> Event:
    """Helper — builds an Event with event_datetime offset from now."""
    return Event(
        id="test-id",
        event_code="TEST01",
        name="Test Event",
        venue="Test Venue",
        category="concert",
        event_datetime=datetime.now(timezone.utc) + timedelta(hours=offset_hours),
        ticket_price=50.0,
        seats_available=seats,
    )


class TestEventIsPast:
    def test_future_event_is_not_past(self):
        event = _make_event(offset_hours=1)
        assert event.is_past is False

    def test_past_event_is_past(self):
        event = _make_event(offset_hours=-1)
        assert event.is_past is True


class TestEventIsSoldOut:
    def test_event_with_seats_is_not_sold_out(self):
        event = _make_event(offset_hours=1, seats=5)
        assert event.is_sold_out is False

    def test_event_with_zero_seats_is_sold_out(self):
        event = _make_event(offset_hours=1, seats=0)
        assert event.is_sold_out is True
