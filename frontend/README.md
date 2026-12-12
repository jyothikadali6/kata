# TicketHub — Frontend

React 19 + TypeScript + Vite + Tailwind CSS v4 single-page application for the TicketHub event booking system.

The full project documentation — overview, backend and frontend setup, screenshots, test report, and the **My AI Usage** section — lives in the repository root: [`../README.md`](../README.md).

## Run locally

```bash
cd frontend
npm install
npm run dev        # dev server with proxy to http://localhost:8000
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | TypeScript compile (`tsc -b`) + Vite production build to `dist/` |
| `npm run lint` | Oxlint static analysis |
| `npm run preview` | Serve the production build locally |

## Configuration

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` when the backend is not reached through the dev proxy (e.g. production deployments). Local development needs no `.env` — `vite.config.ts` proxies `/api` to `http://localhost:8000`.

## Structure

- `src/api/` — Axios client and typed endpoint wrappers (events, bookings, auth)
- `src/components/` — shared UI (Navbar, EventCard, Button, Input, Modal)
- `src/context/` — AuthContext (JWT persistence) and ToastContext
- `src/hooks/usePolling.ts` — live seat/booking refresh every 5 seconds
- `src/pages/` — Home, Login, Register, Events, My Bookings, Admin
- `src/types/`, `src/utils/` — shared types and formatting helpers

## Production container

`Dockerfile` builds this app and serves it through nginx (`nginx.conf`), which proxies `/api/` to the backend container. Run the whole stack with `docker-compose up --build` from the repository root.
