"""FastAPI application entrypoint."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.rate_limit import setup_rate_limit
from app.routers import admin, auth, insights, requests


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.validate_secret()
    yield


app = FastAPI(title="SRV — Service Request System", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

setup_rate_limit(app)

app.include_router(auth.router)
app.include_router(requests.router)
app.include_router(admin.router)
app.include_router(insights.router)


@app.get("/health", tags=["meta"])
def health() -> dict:
    return {"status": "ok", "service": "srv"}
