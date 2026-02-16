# Access Governance Console

Access Governance Console is a Next.js (App Router) + TypeScript application for enterprise role access request review, risk analysis, approvals, and audit tracking.

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- SQLite (`better-sqlite3`)
- Zod validation
- Vitest (unit tests)

## Core Features

- Dashboard with request/risk metrics and recent activity
- Create Request workflow with searchable user/role selection
- Real-time risk analysis with SoD conflict detection
- Request detail and AI summary generation (`/api/ai/explain`)
- Approvals queue and approver decision flow
- Audit page with filters and JSON export

## Project Structure

- `app/(shell)` - UI pages (`dashboard`, `create`, `approvals`, `audit`, request detail)
- `app/api` - API routes for requests, dashboard, approvals, audit, AI summary
- `components/enterprise` - reusable enterprise UI components
- `lib` - db singleton, risk engine, query helpers
- `db` - schema + deterministic seed scripts

## Local Setup

1) Install dependencies

```bash
npm install
```

2) Initialize database schema

```bash
npm run db:init
```

3) Seed realistic deterministic data

```bash
npm run db:seed
```

4) Start development server

```bash
npm run dev
```

5) Open app

`http://localhost:3000`

## NPM Scripts

- `npm run dev` - run Next.js dev server
- `npm run build` - create production build
- `npm run start` - run production server
- `npm run lint` - run ESLint
- `npm run test` - run unit tests
- `npm run db:init` - initialize schema in `db/app.db`
- `npm run db:seed` - seed deterministic sample data
- `npm run db:reset` - reinitialize and reseed database

## API Overview

- `POST /api/requests/create` - create request and compute risk
- `POST /api/ai/explain` - generate AI summary for request
- `POST /api/approvals/decide` - approve/reject a pending request
- `GET /api/dashboard/summary` - dashboard aggregates
- `GET /api/approvals/pending` - pending approvals queue
- `GET /api/audit` - filtered audit dataset
- `GET /api/raas/*` - user/roles/history/rules helper endpoints

## Notes

- Seed data includes a guaranteed high-risk sample request (`req_0001`) for testing.
- Data is deterministic, so repeated seeding generates the same dataset shape.
