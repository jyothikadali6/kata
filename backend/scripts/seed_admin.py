"""
Seed script: creates an admin user if one does not already exist.

Usage:
    python scripts/seed_admin.py
    ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=secret python scripts/seed_admin.py

Environment variables (optional — fall back to defaults shown below):
    ADMIN_EMAIL     default: admin@tickethub.com
    ADMIN_USERNAME  default: admin
    ADMIN_PASSWORD  default: Admin@1234
"""
import asyncio
import os
import sys

# Allow running from the repo root or the backend/ directory
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Import ALL models first so SQLAlchemy can resolve all relationships
import app.models  # noqa: F401
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy import select

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.user import User


async def seed() -> None:
    settings = get_settings()
    engine = create_async_engine(settings.database_url, echo=False)
    factory = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

    email = os.getenv("ADMIN_EMAIL", "admin@tickethub.com")
    username = os.getenv("ADMIN_USERNAME", "admin")
    password = os.getenv("ADMIN_PASSWORD", "Admin@1234")

    async with factory() as session:
        existing = await session.execute(select(User).where(User.email == email))
        if existing.scalars().first():
            print(f"Admin user '{email}' already exists — skipping.")
            return

        admin = User(
            email=email,
            username=username,
            hashed_password=hash_password(password),
            role="admin",
        )
        session.add(admin)
        await session.commit()
        print(f"✅  Admin user created: {email} / {password}")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
