"""
Integration tests for auth endpoints.
Tests run against the real FastAPI app with a SQLite test database.
"""
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
class TestRegister:
    async def test_register_returns_201_and_user_data(self, client: AsyncClient):
        response = await client.post("/api/auth/register", json={
            "email": "alice@example.com",
            "username": "alice",
            "password": "password123",
        })
        assert response.status_code == 201
        data = response.json()
        assert data["email"] == "alice@example.com"
        assert data["username"] == "alice"
        assert "id" in data
        assert "hashed_password" not in data  # never leak the hash

    async def test_register_duplicate_email_returns_409(self, client: AsyncClient):
        payload = {"email": "bob@example.com", "username": "bob", "password": "password123"}
        await client.post("/api/auth/register", json=payload)
        response = await client.post("/api/auth/register", json={
            "email": "bob@example.com", "username": "bob2", "password": "password123"
        })
        assert response.status_code == 409

    async def test_register_duplicate_username_returns_409(self, client: AsyncClient):
        await client.post("/api/auth/register", json={
            "email": "charlie@example.com", "username": "charlie", "password": "password123"
        })
        response = await client.post("/api/auth/register", json={
            "email": "charlie2@example.com", "username": "charlie", "password": "password123"
        })
        assert response.status_code == 409

    async def test_register_weak_password_returns_422(self, client: AsyncClient):
        response = await client.post("/api/auth/register", json={
            "email": "dave@example.com", "username": "dave", "password": "123"
        })
        assert response.status_code == 422

    async def test_register_invalid_email_returns_422(self, client: AsyncClient):
        response = await client.post("/api/auth/register", json={
            "email": "not-an-email", "username": "eve", "password": "password123"
        })
        assert response.status_code == 422


@pytest.mark.asyncio
class TestLogin:
    async def test_login_returns_token(self, client: AsyncClient):
        await client.post("/api/auth/register", json={
            "email": "frank@example.com", "username": "frank", "password": "password123"
        })
        response = await client.post("/api/auth/login", json={
            "email": "frank@example.com", "password": "password123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["user"]["email"] == "frank@example.com"

    async def test_login_wrong_password_returns_401(self, client: AsyncClient):
        await client.post("/api/auth/register", json={
            "email": "grace@example.com", "username": "grace", "password": "password123"
        })
        response = await client.post("/api/auth/login", json={
            "email": "grace@example.com", "password": "wrongpassword"
        })
        assert response.status_code == 401

    async def test_login_nonexistent_user_returns_401(self, client: AsyncClient):
        response = await client.post("/api/auth/login", json={
            "email": "ghost@example.com", "password": "password123"
        })
        assert response.status_code == 401
