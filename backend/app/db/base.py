"""
SQLAlchemy async engine and session factory.
All database models import DeclarativeBase from here.
"""
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""
    pass


def build_engine(url: str):
    """Build an async engine. Accepts an explicit URL to allow test overrides."""
    return create_async_engine(url, echo=False, future=True)


def build_session_factory(engine) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


# Module-level singletons used by the application at runtime.
engine = build_engine(get_settings().database_url)
AsyncSessionLocal = build_session_factory(engine)
