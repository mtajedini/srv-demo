# Setup

Complete local setup for SRV. No paid services are required.

## Prerequisites

- Python 3.14 (or 3.12+)
- Node.js 20+ and npm
- (Optional) Docker Desktop / Docker Engine for the container path

## Backend

```bash
cd backend
python -m venv .venv

# Activate
.venv\Scripts\activate        # Windows
source .venv/bin/activate     # macOS / Linux

pip install -r requirements.txt
```

### Configuration

```bash
cp .env.example .env
```

Edit `.env` and set a strong secret (at least 32 bytes):

```
DATABASE_URL=sqlite:///./srv.db
JWT_SECRET_KEY=<long-random-string>
ACCESS_TOKEN_EXPIRE_MINUTES=60
CORS_ORIGINS=http://localhost:5173
UPLOAD_DIR=./uploads
MAX_UPLOAD_MB=5
```

The app refuses to start if `JWT_SECRET_KEY` is missing or shorter than 32 bytes.

### Database schema

```bash
alembic upgrade head
```

This creates all tables. To start over, delete `srv.db` and run the command again.

### Demo data

```bash
python -m scripts.seed
```

Creates four demo accounts, three departments, six categories and five sample requests.

### Run

```bash
uvicorn app.main:app --reload --port 8000
```

API docs (OpenAPI): <http://localhost:8000/docs>

## Frontend

```bash
cd frontend
npm install
npm run dev
```

The dev server runs on <http://localhost:5173> and proxies `/api/*` to the backend
on port 8000 (see `vite.config.ts`).

## Verify

```bash
cd backend
python -m pytest -q          # 20 tests
```

Then sign in at <http://localhost:5173> with `user@demo.io` / `demo12345`.

## Common issues

| Symptom | Cause | Fix |
|---|---|---|
| `JWT_SECRET_KEY is missing…` | weak/missing secret | set a 32+ byte value in `.env` |
| Frontend calls fail with 404 | proxy path mismatch | keep the `/api` rewrite in `vite.config.ts` |
| `email-validator is not installed` | missing dependency | `pip install email-validator` |
| Uploads fail silently | `uploads/` missing | the app creates it automatically |
