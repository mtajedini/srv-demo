"""Test configuration: in-memory SQLite, isolated data, limiter disabled."""

import os

os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-that-is-long-enough-32bytes")
os.environ.setdefault("DATABASE_URL", "sqlite://")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

import app.core.database as database  # noqa: E402
from app.core import security  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.rate_limit import limiter  # noqa: E402
from app.main import app  # noqa: E402
from app.models.models import Base, Role, User  # noqa: E402

settings.upload_dir = "./test_uploads"

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
    future=True,
)
TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
Base.metadata.create_all(engine)

# Point the application's session factory at the test engine.
database.SessionLocal = TestingSession
limiter.enabled = False


@pytest.fixture(autouse=True)
def _clean_tables():
    session = TestingSession()
    try:
        for table in reversed(Base.metadata.sorted_tables):
            session.execute(table.delete())
        session.commit()
    finally:
        session.close()
    yield


@pytest.fixture
def db():
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def make_user(db):
    def factory(email: str, role: Role = Role.requester, department_id=None,
                password: str = "password123"):
        user = User(
            email=email,
            full_name=email.split("@")[0].replace(".", " ").title(),
            hashed_password=security.hash_password(password),
            role=role,
            department_id=department_id,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    return factory


@pytest.fixture
def make_category(db):
    from app.models.models import Category

    def factory(name: str, description: str | None = None):
        category = Category(name=name, description=description, is_active=True)
        db.add(category)
        db.commit()
        db.refresh(category)
        return category

    return factory


@pytest.fixture
def make_department(db):
    from app.models.models import Department

    def factory(name: str, description: str | None = None):
        department = Department(name=name, description=description)
        db.add(department)
        db.commit()
        db.refresh(department)
        return department

    return factory


def auth_header(user: User) -> dict:
    return {"Authorization": f"Bearer {security.create_access_token(str(user.id))}"}
