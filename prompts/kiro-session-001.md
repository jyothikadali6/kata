# Kiro AI Session — Event Ticket Booking System

**Date:** December 11, 2026  
**Tool:** Kiro IDE (built-in AI assistant)  
**Duration:** Full session from project scaffolding through completion

---

## Session Overview

This file contains a complete record of the AI-assisted development session for the Event Ticket Booking System TDD Kata (Incubyte assessment).

---

## Tasks Completed

### 1. Project Setup & Tooling Installation
- Installed Git 2.56.1, Python 3.11.9, Node.js 26.15.0, Docker Desktop via winget
- Configured PATH and verified all tools

### 2. Backend Architecture (FastAPI + SQLAlchemy)
- **Models:** User, Event, Booking (SQLAlchemy ORM with async support)
- **Repositories:** Data access layer (UserRepository, EventRepository, BookingRepository)
- **Services:** Business logic layer (AuthService, EventService, BookingService) — all business rules enforced here
- **Routes:** Thin handlers that delegate to services
- **Core modules:** Config (pydantic-settings), Security (JWT + bcrypt)

### 3. Test-Driven Development
- Wrote 38 tests (8 unit + 30 integration)
- Used SQLite (aiosqlite) for test isolation
- Tests covered:
  - Password hashing and JWT encoding/decoding
  - Event model properties (is_past, is_sold_out)
  - Auth endpoints (register, login, duplicate handling)
  - Event CRUD + search (by name, venue, category, price, date)
  - Booking flows (create, cancel, seat management)
  - All business rules: unique event codes, ticket limits, past-event rejection, ownership-only cancellation, no double-cancel

### 4. Frontend (React + TypeScript + Tailwind CSS)
- Pages: Home, Login, Register, Events (search/filter/book), My Bookings (cancel), Admin (CRUD events, add seats)
- Components: Navbar, EventCard, Button, Input
- Context: AuthContext with localStorage persistence
- API client: Axios with JWT auto-inject and 401 redirect interceptor
- Role-based route guards (ProtectedRoute, AdminRoute)

### 5. DevOps & Infrastructure
- Alembic migrations (initial schema: users, events, bookings)
- Docker Compose (PostgreSQL + backend + frontend with nginx proxy)
- GitHub Actions CI/CD (backend tests + frontend build + lint)
- Seed script for admin user

### 6. Debugging & Fixes
- **Timezone comparison issue:** SQLite stores naive datetimes; added explicit timezone normalization in `Event.is_past` and `BookingService.cancel_booking`
- **Test isolation:** Fixed DB state leaking between tests by truncating all tables in conftest fixture
- **Pydantic v2 config:** Migrated from class-based `Config` to `ConfigDict`
- **Missing dependencies:** Added greenlet, email-validator, sqlalchemy[asyncio], pydantic[email]
- **TypeScript errors:** Removed unused imports (useEffect, useAuth, useNavigate) in AuthContext and AdminPage
- **Admin route guard:** Split ProtectedRoute and AdminRoute to enforce role check at routing level

---

## AI Contribution vs. Manual Work

### AI-Generated
- File structure and boilerplate (models, schemas, repositories, routes, components)
- Initial test suite scaffolding
- Docker and CI/CD config templates
- Component styling with Tailwind CSS utility classes

### Manual Review & Fixes
- Business logic implementation in service layer (carefully reviewed every rule)
- TDD cycle discipline (test → fail → implement → pass → commit)
- Architecture decisions (layered separation: routes → services → repositories → models)
- Debugging timezone-naive datetime comparisons
- Fixing test isolation and conftest fixture design
- TypeScript type errors and import cleanup

---

## Reflections

**What worked well:**
- AI drastically accelerated boilerplate generation (models, schemas, routes)
- TDD kept the implementation honest — every test was a real requirement
- Layered architecture made business rules easy to test in isolation

**What required careful human oversight:**
- Business rule correctness (e.g., seat restoration on cancel, no double-cancel check)
- Edge cases (timezone-naive datetime comparisons, test isolation)
- Architecture boundaries (keeping routes thin, services fat, repositories pure data access)

**Key takeaway:** AI is excellent at structure and repetition, but the genuinely valuable work — designing boundaries, enforcing constraints, debugging subtle bugs — requires deliberate reasoning.

---

## Commit History Mapping

| Commit | Description | AI Contribution |
|---|---|---|
| `d7e9525` | Initial scaffold | 95% — structure, boilerplate, tests |
| (next commits follow TDD pattern) | Test → Implementation → Refactor | Mixed — AI suggests, human verifies and fixes |

---

**End of session log.**
