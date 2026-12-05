# Case study — SRV Service Request System

**Client:** internal demonstration project
**Delivered by:** AI Software Studio
**Scope:** full-stack service request management, from requirements to deployment

## The problem

Small organisations track service requests in email and spreadsheets: no owner,
no status, no history. This demo shows a complete, production-shaped delivery of
a system that fixes exactly that — without overbuilding it.

## What was delivered

| Deliverable | Detail |
|---|---|
| Requirements | roles, 10 functional requirements, acceptance criteria, explicit out-of-scope |
| Architecture | layered FastAPI + SQLAlchemy, JWT auth, Docker Compose |
| Database | 7 tables, Alembic migration, audit log |
| Backend | 13 endpoints, role-based access, rate limiting, file upload |
| Frontend | React + TypeScript SPA, 6 pages, responsive |
| Internationalisation | English, فارسی (RTL) and Français — dependency-free i18n, runtime language switch, persisted choice, locale-aware dates |
| Tests | 20 automated tests (auth, permissions, lifecycle, reporting) |
| QA | independent verification pass (separate agent) |
| Operations | setup guide, deployment guide, backup/rollback, demo data |

## Key decisions

- **Simple first.** No microservices, no workflow engine, no extra infrastructure.
- **Role-based visibility** enforced in the service layer, not the UI.
- **Audit trail on every change**, so the history is never lost.
- **Migrations, not `create_all`,** for schema changes.
- **Frontend built on the host** and served by Nginx — avoids the Windows
  `node_modules` shim problem inside Alpine.

## Result

A running application with real authentication, real data, automated tests and
operational documentation — reproducible locally and deployable with one command.

## How this maps to a client engagement

The same pipeline is used for paid work: discovery → scope (owner-approved) →
estimate → proposal (owner-approved) → architecture → development → independent
QA → deployment (owner-approved) → handover → maintenance.

## Honest limitations

- Rate limiting is per-process (in-memory), not distributed.
- Attachments are stored on local disk, not object storage.
- The demo runs on SQLite locally; production uses PostgreSQL.
- No SMS/email notifications or multi-step approval workflows.
