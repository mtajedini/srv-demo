# Deployment

Container deployment with Docker Compose: PostgreSQL + backend + Nginx.

## Architecture

```
browser ──▶ Nginx (:80) ──▶ frontend static assets
                    └──▶ /api/* ──▶ backend (:8000) ──▶ PostgreSQL
```

## Prerequisites

- Docker Engine + Docker Compose v2
- A strong `JWT_SECRET_KEY` (32+ bytes)

## Steps

```bash
cp .env.example .env
# edit .env and set JWT_SECRET_KEY
npm --prefix frontend run build      # produce frontend/dist
docker compose up --build -d
```

- App: <http://localhost>
- API: <http://localhost:8000/docs>

The backend container runs `alembic upgrade head` before starting, so schema
migrations are applied automatically on every deploy.

## Environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `JWT_SECRET_KEY` | **yes** | — | JWT signing key (32+ bytes) |
| `POSTGRES_USER` | no | `srv` | database user |
| `POSTGRES_PASSWORD` | no | `srv` | database password |
| `POSTGRES_DB` | no | `srv` | database name |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | no | `60` | token lifetime |
| `CORS_ORIGINS` | no | `http://localhost:5173` | allowed browser origins |
| `MAX_UPLOAD_MB` | no | `5` | attachment size limit |

**Never hardcode secrets in `docker-compose.yml`** — values are substituted from
the environment with `${VAR:-default}`.

## Database

- `postgres:17-alpine` with a named volume `db_data`.
- Health check gates the backend start.
- Change credentials from the defaults before any real use.

## Backups

```bash
docker compose exec db pg_dump -U srv srv > backup.sql
```

Restore:

```bash
docker compose exec -T db psql -U srv srv < backup.sql
```

Take a backup before every migration or deploy.

## Rollback

```bash
# revert the schema one revision
docker compose exec backend alembic downgrade -1

# redeploy a previous image
docker compose up --build -d
```

Revert the application by rebuilding the previous commit; keep the database
backup so the schema can be rolled back with `alembic downgrade`.

## Operational notes

- The backend runs as a non-root user (`appuser`).
- Uploads live in the `uploads` volume, so they survive container rebuilds.
- Rate limiting uses in-memory storage, so counts are per worker. For multiple
  workers, add a Redis backend later.
- Set `CORS_ORIGINS` to the real frontend origin in production.

## Production checklist

- [ ] Strong `JWT_SECRET_KEY` set
- [ ] PostgreSQL credentials changed
- [ ] `CORS_ORIGINS` set to the real origin
- [ ] Backup tested (restore verified)
- [ ] Rollback plan recorded
- [ ] Health endpoint monitored (`/health`)
