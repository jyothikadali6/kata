# 🎟️ TicketHub — Event Ticket Booking System

A full-stack event ticket booking application built with **FastAPI + PostgreSQL** (backend) and **React + TypeScript + Tailwind CSS** (frontend), following Test-Driven Development practices.

---

## Project Overview

TicketHub lets users browse upcoming events, book tickets, and manage their bookings. Admins can create, update, delete events, and add seats. The API is secured with JWT authentication.

**Key features:**
- User registration and JWT-based login
- Event listing, search (by name, venue, category, price range, date range)
- Ticket booking with real-time seat management
- Booking cancellation (owner only, before the event starts)
- Admin panel for full event management
- Business rules enforced at the service layer: unique event codes, ticket limits, no past-event bookings, no double-cancellation

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11 + FastAPI |
| ORM | SQLAlchemy (async) |
| Migrations | Alembic |
| Database | PostgreSQL 16 |
| Auth | JWT (python-jose) + bcrypt (passlib) |
| Testing | pytest + pytest-asyncio + httpx |
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS v4 |
| HTTP Client | Axios |
| Routing | React Router v6 |
| CI/CD | GitHub Actions |
| Containers | Docker + Docker Compose |

---

## Project Structure

```
event-booking/
├── backend/
│   ├── app/
│   │   ├── api/routes/      # Route handlers (thin — delegate to services)
│   │   ├── core/            # Config, security (JWT, bcrypt)
│   │   ├── db/              # Engine, session factory
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── repositories/    # Data access layer
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   └── services/        # Business logic layer
│   ├── tests/
│   │   ├── unit/            # Pure logic tests (no DB)
│   │   └── integration/     # API tests against SQLite
│   ├── alembic/             # Database migrations
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── api/             # Axios API layer
│       ├── components/      # Reusable UI components
│       ├── context/         # AuthContext
│       ├── pages/           # Route-level page components
│       ├── types/           # TypeScript interfaces
│       └── utils/           # Formatting helpers
├── .github/workflows/       # CI/CD pipeline
└── docker-compose.yml
```

---

## Local Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- Docker Desktop (for PostgreSQL)

### 1. Start the database

```bash
docker-compose up db -d
```

### 2. Backend setup

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements-dev.txt greenlet "sqlalchemy[asyncio]" "pydantic[email]"

# Copy and configure environment
cp .env.example .env

# Run migrations
alembic upgrade head

# Seed the admin user (email: admin@tickethub.com, password: Admin@1234)
python scripts/seed_admin.py

# Start the API server
uvicorn app.main:app --reload
```

API available at: http://localhost:8000
Interactive docs: http://localhost:8000/docs

### 3. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Frontend available at: http://localhost:5173

### 4. Full stack with Docker

```bash
docker-compose up --build
```

---

## Running Tests

```bash
cd backend
# Windows
run_tests.bat

# Mac/Linux
SECRET_KEY=test DATABASE_URL=sqlite+aiosqlite:///./test.db \
  python -m pytest tests/ -v --asyncio-mode=auto
```

### Test coverage summary

| Test Suite | Tests | Status |
|---|---|---|
| Unit: Security (JWT + bcrypt) | 8 | ✅ Pass |
| Unit: Event model properties | 4 | ✅ Pass |
| Integration: Auth endpoints | 8 | ✅ Pass |
| Integration: Event endpoints | 7 | ✅ Pass |
| Integration: Booking endpoints | 11 | ✅ Pass |
| **Total** | **38** | **✅ 38/38** |

**Overall coverage: 79%** — full HTML report available at `backend/htmlcov/index.html` after running `run_tests_coverage.bat`.

See [`prompts/test-report.md`](prompts/test-report.md) for the complete per-module breakdown and business rule coverage map.

---

## API Endpoints

| Method | Endpoint | Auth | Role |
|---|---|---|---|
| POST | `/api/auth/register` | — | — |
| POST | `/api/auth/login` | — | — |
| GET | `/api/events` | ✅ | Any |
| GET | `/api/events/search` | ✅ | Any |
| POST | `/api/events` | ✅ | Admin |
| PUT | `/api/events/:id` | ✅ | Admin |
| DELETE | `/api/events/:id` | ✅ | Admin |
| POST | `/api/events/:id/add-seats` | ✅ | Admin |
| POST | `/api/events/:id/book` | ✅ | Any |
| GET | `/api/bookings/me` | ✅ | Any |
| POST | `/api/bookings/:id/cancel` | ✅ | Owner |

---

## My AI Usage

**Tools used:** Kiro (Kiro IDE's built-in AI assistant)

**How I used it:**
- Scaffolding the initial project structure and boilerplate (models, repositories, services, routes)
- Generating test cases for all business rules (duplicate event codes, past-event booking, ticket count validation, cancellation constraints)
- Debugging timezone comparison issues between SQLite (naive datetimes) and Python's `datetime.now(timezone.utc)`
- Writing the React frontend components and Tailwind styling
- Setting up the GitHub Actions CI/CD pipeline configuration

**What I did manually / reviewed carefully:**
- Every business rule implementation in `booking_service.py` and `event_service.py`
- The TDD cycle — writing failing tests first, then implementing to make them pass
- Architecture decisions: Repository pattern to separate data access from business logic, service layer for all business rules, thin route handlers
- Fixing test isolation issues (database state leaking between tests)

**Reflection:**
AI significantly accelerated the boilerplate-heavy parts (file structure, schema definitions, Alembic config). The genuinely valuable work — designing the layer boundaries, enforcing the business rules correctly, debugging the datetime timezone edge case, ensuring tests are meaningful rather than trivial — required deliberate reasoning that AI assisted with but didn't replace. The TDD discipline kept the implementation honest: every failing test was a real requirement, not a checkbox.

---

## CI/CD

GitHub Actions runs on every push to `main` and `develop`:
1. **Backend tests** — full test suite with coverage report
2. **Frontend build** — TypeScript compilation + Vite build
3. **Backend lint** — ruff static analysis
