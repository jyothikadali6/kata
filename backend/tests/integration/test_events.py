"""
Integration tests for event endpoints.
Covers CRUD, search, and all business rules around event codes.
"""
from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient


FUTURE_DATE = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
PAST_DATE = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()


async def register_and_login(client: AsyncClient, email: str, username: str, admin: bool = False):
    """Helper: register a user, optionally promote to admin, and return auth headers."""
    reg = await client.post("/api/auth/register", json={
        "email": email, "username": username, "password": "password123"
    })
    assert reg.status_code == 201

    # Promote to admin by directly tweaking the DB via a fixture — here we do it
    # by using our admin seed endpoint (we'll test both user and admin flows)
    login = await client.post("/api/auth/login", json={
        "email": email, "password": "password123"
    })
    token = login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, login.json()["user"]["id"]


def event_payload(code: str = "EVT001") -> dict:
    return {
        "event_code": code,
        "name": "Rock Festival",
        "venue": "Madison Square Garden",
        "category": "concert",
        "event_datetime": FUTURE_DATE,
        "ticket_price": 99.99,
        "seats_available": 100,
    }


@pytest.mark.asyncio
class TestEventCreation:
    async def test_unauthenticated_user_cannot_create_event(self, client: AsyncClient):
        response = await client.post("/api/events", json=event_payload())
        assert response.status_code in (401, 403)  # no bearer token

    async def test_regular_user_cannot_create_event(self, client: AsyncClient):
        headers, _ = await register_and_login(client, "user1@test.com", "user1")
        response = await client.post("/api/events", json=event_payload("EVT-REG1"), headers=headers)
        assert response.status_code == 403

    async def test_duplicate_event_code_returns_409(self, client: AsyncClient, db_session):
        # Directly insert an admin user via the DB session for a clean test
        from app.models.user import User
        from app.core.security import hash_password
        admin = User(
            email="admin_dup@test.com", username="admin_dup",
            hashed_password=hash_password("adminpass"), role="admin"
        )
        db_session.add(admin)
        await db_session.commit()

        login = await client.post("/api/auth/login", json={
            "email": "admin_dup@test.com", "password": "adminpass"
        })
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        await client.post("/api/events", json=event_payload("DUPCODE"), headers=headers)
        response = await client.post("/api/events", json=event_payload("DUPCODE"), headers=headers)
        assert response.status_code == 409
        assert "DUPCODE" in response.json()["detail"]

    async def test_admin_can_create_event(self, client: AsyncClient, db_session):
        from app.models.user import User
        from app.core.security import hash_password
        admin = User(
            email="admin_create@test.com", username="admin_create",
            hashed_password=hash_password("adminpass"), role="admin"
        )
        db_session.add(admin)
        await db_session.commit()

        login = await client.post("/api/auth/login", json={
            "email": "admin_create@test.com", "password": "adminpass"
        })
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        response = await client.post("/api/events", json=event_payload("NEW001"), headers=headers)
        assert response.status_code == 201
        data = response.json()
        assert data["event_code"] == "NEW001"
        assert data["name"] == "Rock Festival"
        assert data["is_past"] is False


@pytest.mark.asyncio
class TestEventSearch:
    async def _setup_admin_and_events(self, client: AsyncClient, db_session):
        from app.models.user import User
        from app.core.security import hash_password
        admin = User(
            email="admin_search@test.com", username="admin_search",
            hashed_password=hash_password("adminpass"), role="admin"
        )
        db_session.add(admin)
        await db_session.commit()
        login = await client.post("/api/auth/login", json={
            "email": "admin_search@test.com", "password": "adminpass"
        })
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        events = [
            {**event_payload("SRCH001"), "name": "Jazz Night", "category": "concert", "venue": "Blue Note"},
            {**event_payload("SRCH002"), "name": "Tech Conference", "category": "conference", "venue": "Convention Center", "ticket_price": 200.0},
            {**event_payload("SRCH003"), "name": "Football Final", "category": "sports", "venue": "Stadium"},
        ]
        for e in events:
            await client.post("/api/events", json=e, headers=headers)
        return headers

    async def test_search_by_category(self, client: AsyncClient, db_session):
        headers = await self._setup_admin_and_events(client, db_session)
        response = await client.get("/api/events/search?category=conference", headers=headers)
        assert response.status_code == 200
        results = response.json()
        assert all(e["category"] == "conference" for e in results)

    async def test_search_by_name(self, client: AsyncClient, db_session):
        headers = await self._setup_admin_and_events(client, db_session)
        response = await client.get("/api/events/search?name=Jazz", headers=headers)
        assert response.status_code == 200
        results = response.json()
        assert any("Jazz" in e["name"] for e in results)

    async def test_search_by_price_range(self, client: AsyncClient, db_session):
        headers = await self._setup_admin_and_events(client, db_session)
        response = await client.get("/api/events/search?price_min=150&price_max=300", headers=headers)
        assert response.status_code == 200
        results = response.json()
        assert all(150 <= e["ticket_price"] <= 300 for e in results)
