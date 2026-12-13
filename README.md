# TicketHub - Event Ticket Booking System

A full-stack event ticket booking application built with **FastAPI + PostgreSQL** (backend) and **React + TypeScript + Tailwind CSS** (frontend).

---

## Project Overview

TicketHub lets users browse upcoming events, book tickets, and manage their bookings. Admins can create, update, and delete events and add seats. The API is secured with JWT authentication.

**Key features:**
- User registration and JWT-based login
- Event listing and search (by name, venue, category, price range, and date range)
- Ticket booking with live seat availability (5-second polling)
- Booking cancellation (owner only, before the event starts)
- Booking and cancellation confirmation emails (sent in the background, never blocking the response)
- Admin dashboard for event CRUD, adding seats, and monitoring all bookings
- Business rules enforced in the service layer: unique event codes, ticket limits, no past-event bookings, no double-cancellation

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11 + FastAPI |
| ORM | SQLAlchemy (async) |
| Migrations | Alembic |
| Database | PostgreSQL 16 |
| Auth | JWT (python-jose) + bcrypt (passlib) |
| Testing | pytest + pytest-asyncio + httpx + pytest-cov |
| Frontend | React 19 + TypeScript + Vite |
| Styling | Tailwind CSS v4 |
| HTTP Client | Axios |
| Routing | React Router |
| CI | GitHub Actions |
| Containers | Docker + Docker Compose |

---

## Project Structure

```
event-booking/
├── backend/
│   ├── app/
│   │   ├── api/routes/      # Route handlers (thin, delegate to services)
│   │   ├── core/            # Config, security (JWT, bcrypt)
│   │   ├── db/              # Engine, session factory
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── repositories/    # Data access layer
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   └── services/        # Business logic layer
│   ├── tests/
│   │   ├── unit/            # Pure logic tests (no DB)
│   │   └── integration/     # API tests against SQLite (aiosqlite)
│   ├── alembic/             # Database migrations
│   └── scripts/seed_admin.py
├── frontend/
│   └── src/
│       ├── api/             # Axios API layer
│       ├── components/      # Reusable UI components
│       ├── context/         # AuthContext, ToastContext
│       ├── hooks/           # usePolling (live seat updates)
│       ├── pages/           # Route-level page components
│       ├── types/           # TypeScript interfaces
│       └── utils/           # Formatting helpers
├── .github/workflows/ci.yml # CI pipeline
├── prompts/                 # AI session history and test report
└── docker-compose.yml
```

---

## Demo

| | |
|---|---|
| **Live App** | https://tickethub-jyothikadali6.vercel.app |
| **Backend API** | https://tickethub-backend-xtil.onrender.com/docs |

### Demo Credentials

**Admin account** — full access to create/edit/delete events, add seats, and view all bookings:

| Field | Value |
|---|---|
| Email | `admin@tickethub.com` |
| Password | `Admin@1234` |

**Regular user** — register a new account on the app, or use:

| Field | Value |
|---|---|
| Email | any email you register with |
| Password | password you set during registration |

> Note: The free Render instance spins down after 15 minutes of inactivity. The first request after inactivity may take up to 50 seconds to respond — this is normal for the free tier.

---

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
cp .env.example .env          # Windows: copy .env.example .env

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

The frontend is then served (via nginx) at http://localhost:3000, proxying `/api/` to the backend.

### 5. Environment variables

`backend/.env.example` documents every variable:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Async SQLAlchemy URL, e.g. `postgresql+asyncpg://postgres:password@localhost:5432/eventbooking` |
| `SECRET_KEY` | JWT signing secret |
| `ALGORITHM` / `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT parameters (defaults: HS256 / 30) |
| `SMTP_HOST` / `SMTP_PORT` | SMTP server for confirmation emails (defaults: Mailtrap sandbox, port 587) |
| `SMTP_USERNAME` / `SMTP_PASSWORD` | SMTP credentials; leave blank to disable sending |
| `EMAIL_FROM` | Sender address shown in emails |
| `EMAIL_ENABLED` | Set `false` to skip email sending entirely |

Emails are sent via FastAPI `BackgroundTasks` with retry/backoff; missing credentials or SMTP failures are logged and never turn a booking into a 500.

`frontend/.env.example` documents `VITE_API_BASE_URL` (needed only for production deployments; local dev uses the Vite proxy).

---

## API Endpoints

| Method | Endpoint | Auth | Role |
|---|---|---|---|
| POST | `/api/auth/register` | No | - |
| POST | `/api/auth/login` | No | - |
| GET | `/api/events` | Yes | Any |
| GET | `/api/events/search` | Yes | Any |
| POST | `/api/events` | Yes | Admin |
| PUT | `/api/events/:id` | Yes | Admin |
| DELETE | `/api/events/:id` | Yes | Admin |
| POST | `/api/events/:id/add-seats` | Yes | Admin |
| POST | `/api/events/:id/book` | Yes | Any |
| GET | `/api/bookings/me` | Yes | Any |
| GET | `/api/bookings/all` | Yes | Admin |
| POST | `/api/bookings/:id/cancel` | Yes | Owner |

`GET /api/events/search` accepts the query parameters `name`, `venue`, `category`, `date_from`, `date_to`, `price_min`, and `price_max`, combinable in any way.

### Business Rules

- Event codes are unique. Creating or updating an event with an existing code returns `409` with a clear message.
- Ticket counts must be whole numbers of at least 1 and cannot exceed the seats available. Invalid requests are rejected (`422` / `400`) and the seat count does not change.
- Past events cannot be booked (`400`).
- Every booking stores the user, event, ticket count, total price (price at booking time multiplied by tickets), booking timestamp, and status (`confirmed` / `cancelled`).
- Only the booking's owner can cancel it (`403` otherwise), only before the event starts (`400`), and only once (`409`). Cancelling returns the tickets to the event's seats available.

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

### Test Coverage Summary

| Test Suite | Tests | Status |
|---|---|---|
| Unit: Security (JWT + bcrypt) | 8 | Pass |
| Unit: Event model properties | 4 | Pass |
| Integration: Auth endpoints | 8 | Pass |
| Integration: Event endpoints | 7 | Pass |
| Integration: Booking endpoints | 11 | Pass |
| **Total** | **38** | **38/38 passing** |

**Overall coverage: 78%**. The full HTML report is generated at `backend/htmlcov/index.html` by `run_tests_coverage.bat`, and the per-module breakdown with a mapping of each business rule to its verifying tests is in [`prompts/test-report.md`](prompts/test-report.md).

---

## Screenshots

The following screenshots show the application running locally at `http://localhost:3000`.

### Home Page

![Home hero](docs/screenshots/home.png)

![Home categories](docs/screenshots/home-categories.png)

### Registration and Login

![Register](docs/screenshots/register.png)

![Login](docs/screenshots/login.png)

### Events - Browse and Search

![Events with search bar](docs/screenshots/events.png)

![Event cards with live seat count](docs/screenshots/events-cards.png)

### Booking

![Booking modal - ticket count and total price](docs/screenshots/booking-modal.png)

### My Bookings

![My Bookings page with Cancel button](docs/screenshots/my-bookings.png)

### Cancel Booking Confirmation

![Browser confirmation dialog before cancelling a booking](docs/screenshots/cancel-confirm.png)

### Booking Confirmation Email

![Booking confirmation email received in Gmail](docs/screenshots/email-confirmation.png)

### Cancellation Email

![Booking cancellation email with refund amount](docs/screenshots/email-cancellation.png)

---

## Admin Panel

### Admin - Events Page (logged in as admin)

![Admin user viewing the events page with Admin nav link and welcome toast](docs/screenshots/admin-events-view.png)

### Admin Dashboard - Stats and Event Management

![Admin dashboard showing total events, active bookings, seats available, total revenue, and event list](docs/screenshots/admin-dashboard.png)

### Admin Dashboard - All Bookings Tab

![Admin bookings tab showing all user bookings across the platform](docs/screenshots/admin-bookings.png)

### Admin - Create New Event

![Create new event modal with event code, category, name, venue, date and time, ticket price, seats](docs/screenshots/admin-create-event.png)

### Admin - Edit Event

![Edit event modal pre-filled with existing event details](docs/screenshots/admin-edit-event.png)

---

## My AI Usage

**Tool used:** Kiro IDE .

I designed and wrote the application myself: the architecture (routes, services, repositories, models), the business rules, the database schema and migrations, the React components, and the tests. AI acted as a supporting tool while I worked. I mainly used it to:

- Point out errors and suggest fixes when something failed to compile or a test broke
- Help me debug issues such as datetime comparisons between SQLite and PostgreSQL, and a booking status enum serialisation problem with asyncpg
- Draft repetitive boilerplate faster (configuration files, Docker and CI setup), which I then reviewed and adjusted

Every design decision, every business rule, and the overall implementation are my own work. The complete AI conversation history for all sessions is kept in the [`prompts/`](prompts/) folder.

---

## CI

GitHub Actions runs on every push to `master` (and pull requests targeting it):
1. Backend tests with coverage report
2. Frontend build (TypeScript compilation + Vite build)
3. Backend lint (ruff static analysis)

---

## Submission (git bundle)

```bash
git add -A && git commit -m "chore: final submission"
git bundle create <your-full-name>.bundle --all
git bundle verify <your-full-name>.bundle   # must report the bundle is okay
```

Anything not committed, including `docs/screenshots/` and `prompts/`, is excluded from the bundle.
