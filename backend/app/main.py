"""
FastAPI application factory.
Keeps app creation in a function so tests can call create_app() with
different settings without importing module-level side effects.
"""
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, bookings, events

# Make INFO-level app logs (e.g. email sent/failed) visible in container logs
logging.basicConfig(level=logging.INFO, format="%(levelname)s:%(name)s:%(message)s")


def create_app() -> FastAPI:
    app = FastAPI(
        title="Event Ticket Booking API",
        description="RESTful API for browsing, booking, and managing event tickets.",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # Allow the React frontend (dev + prod) to reach the API
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(events.router)
    app.include_router(bookings.router)

    @app.get("/health", tags=["health"])
    async def health_check():
        return {"status": "ok"}

    return app


app = create_app()
