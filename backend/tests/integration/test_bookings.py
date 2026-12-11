"""
Integration tests for booking endpoints.
Every business rule gets its own test.
"""
from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient


FUTURE = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
PAST = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()


async def _make_admin(db_session, email: str, username: str):
    from app.models.user import User
    from app.core.security import hash_password
    admin = User(
        email=email, username=username,
        hashed_password=hash_password("adminpass"), role="admin"
    )
    db_session.add(admin)
    await db_session.commit()
    return admin


async def _login(client: AsyncClient, email: str, password: str = "adminpass") -> dict:
    r = await client.post("/api/auth/login", json={"email": email, "password": password})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


async def _register_user(client: AsyncClient, email: str, username: str) -> dict:
    await client.post("/api/auth/register", json={
        "email": email, "username": username, "password": "userpass"
    })
    return await _login(client, email, "userpass")


async def _create_event(client, headers, code, seats=50, date=None, price=100.0):
    r = await client.post("/api/events", json={
        "event_code": code, "name": f"Event {code}", "venue": "Venue",
        "category": "concert", "event_datetime": date or FUTURE,
        "ticket_price": price, "seats_available": seats,
    }, headers=headers)
    assert r.status_code == 201
    return r.json()


@pytest.mark.asyncio
class TestBookTickets:
    async def test_user_can_book_tickets(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_bk1@t.com", "admin_bk1")
        admin_h = await _login(client, "admin_bk1@t.com")
        event = await _create_event(client, admin_h, "BK001", seats=10)

        user_h = await _register_user(client, "user_bk1@t.com", "user_bk1")
        response = await client.post(
            f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_h
        )
        assert response.status_code == 201
        data = response.json()
        assert data["tickets"] == 2
        assert data["total_price"] == pytest.approx(200.0)
        assert data["status"] == "confirmed"

    async def test_booking_decreases_seats(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_bk2@t.com", "admin_bk2")
        admin_h = await _login(client, "admin_bk2@t.com")
        event = await _create_event(client, admin_h, "BK002", seats=10)

        user_h = await _register_user(client, "user_bk2@t.com", "user_bk2")
        await client.post(f"/api/events/{event['id']}/book", json={"tickets": 3}, headers=user_h)

        events_r = await client.get("/api/events", headers=user_h)
        updated = next(e for e in events_r.json() if e["id"] == event["id"])
        assert updated["seats_available"] == 7

    async def test_cannot_book_more_tickets_than_available(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_bk3@t.com", "admin_bk3")
        admin_h = await _login(client, "admin_bk3@t.com")
        event = await _create_event(client, admin_h, "BK003", seats=5)

        user_h = await _register_user(client, "user_bk3@t.com", "user_bk3")
        response = await client.post(
            f"/api/events/{event['id']}/book", json={"tickets": 10}, headers=user_h
        )
        assert response.status_code == 400

    async def test_cannot_book_zero_tickets(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_bk4@t.com", "admin_bk4")
        admin_h = await _login(client, "admin_bk4@t.com")
        event = await _create_event(client, admin_h, "BK004", seats=5)

        user_h = await _register_user(client, "user_bk4@t.com", "user_bk4")
        response = await client.post(
            f"/api/events/{event['id']}/book", json={"tickets": 0}, headers=user_h
        )
        assert response.status_code == 422  # Pydantic validation

    async def test_cannot_book_past_event(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_bk5@t.com", "admin_bk5")
        admin_h = await _login(client, "admin_bk5@t.com")
        event = await _create_event(client, admin_h, "BK005", seats=5, date=PAST)

        user_h = await _register_user(client, "user_bk5@t.com", "user_bk5")
        response = await client.post(
            f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_h
        )
        assert response.status_code == 400

    async def test_total_price_is_price_times_tickets(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_bk6@t.com", "admin_bk6")
        admin_h = await _login(client, "admin_bk6@t.com")
        event = await _create_event(client, admin_h, "BK006", price=75.0, seats=20)

        user_h = await _register_user(client, "user_bk6@t.com", "user_bk6")
        r = await client.post(
            f"/api/events/{event['id']}/book", json={"tickets": 4}, headers=user_h
        )
        assert r.status_code == 201
        assert r.json()["total_price"] == pytest.approx(300.0)


@pytest.mark.asyncio
class TestCancelBooking:
    async def test_user_can_cancel_own_booking(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_cn1@t.com", "admin_cn1")
        admin_h = await _login(client, "admin_cn1@t.com")
        event = await _create_event(client, admin_h, "CN001", seats=10)

        user_h = await _register_user(client, "user_cn1@t.com", "user_cn1")
        booking_r = await client.post(
            f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_h
        )
        booking_id = booking_r.json()["id"]

        cancel_r = await client.post(f"/api/bookings/{booking_id}/cancel", headers=user_h)
        assert cancel_r.status_code == 200
        assert cancel_r.json()["status"] == "cancelled"

    async def test_cancellation_returns_seats(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_cn2@t.com", "admin_cn2")
        admin_h = await _login(client, "admin_cn2@t.com")
        event = await _create_event(client, admin_h, "CN002", seats=10)

        user_h = await _register_user(client, "user_cn2@t.com", "user_cn2")
        booking_r = await client.post(
            f"/api/events/{event['id']}/book", json={"tickets": 3}, headers=user_h
        )
        booking_id = booking_r.json()["id"]

        await client.post(f"/api/bookings/{booking_id}/cancel", headers=user_h)

        events_r = await client.get("/api/events", headers=user_h)
        updated = next(e for e in events_r.json() if e["id"] == event["id"])
        assert updated["seats_available"] == 10  # restored

    async def test_another_user_cannot_cancel_booking(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_cn3@t.com", "admin_cn3")
        admin_h = await _login(client, "admin_cn3@t.com")
        event = await _create_event(client, admin_h, "CN003", seats=10)

        user1_h = await _register_user(client, "user_cn3a@t.com", "user_cn3a")
        user2_h = await _register_user(client, "user_cn3b@t.com", "user_cn3b")

        booking_r = await client.post(
            f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user1_h
        )
        booking_id = booking_r.json()["id"]

        cancel_r = await client.post(f"/api/bookings/{booking_id}/cancel", headers=user2_h)
        assert cancel_r.status_code == 403

    async def test_cannot_cancel_booking_twice(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_cn4@t.com", "admin_cn4")
        admin_h = await _login(client, "admin_cn4@t.com")
        event = await _create_event(client, admin_h, "CN004", seats=10)

        user_h = await _register_user(client, "user_cn4@t.com", "user_cn4")
        booking_r = await client.post(
            f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_h
        )
        booking_id = booking_r.json()["id"]

        await client.post(f"/api/bookings/{booking_id}/cancel", headers=user_h)
        second_cancel = await client.post(f"/api/bookings/{booking_id}/cancel", headers=user_h)
        assert second_cancel.status_code == 409

    async def test_my_bookings_returns_user_bookings(self, client: AsyncClient, db_session):
        await _make_admin(db_session, "admin_cn5@t.com", "admin_cn5")
        admin_h = await _login(client, "admin_cn5@t.com")
        event = await _create_event(client, admin_h, "CN005", seats=10)

        user_h = await _register_user(client, "user_cn5@t.com", "user_cn5")
        await client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_h)

        r = await client.get("/api/bookings/me", headers=user_h)
        assert r.status_code == 200
        assert len(r.json()) >= 1
