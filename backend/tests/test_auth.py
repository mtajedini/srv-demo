"""Authentication tests."""

from app.core import security


def test_register_returns_user(client, make_user):
    response = client.post(
        "/auth/register",
        json={
            "email": "new@example.com",
            "full_name": "New User",
            "password": "password123",
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["email"] == "new@example.com"
    assert body["role"] == "requester"
    assert "hashed_password" not in body


def test_register_duplicate_email_conflicts(client, make_user):
    make_user("dupe@example.com")
    response = client.post(
        "/auth/register",
        json={
            "email": "dupe@example.com",
            "full_name": "Dupe",
            "password": "password123",
        },
    )
    assert response.status_code == 409


def test_login_success_returns_token(client, make_user):
    make_user("login@example.com")
    response = client.post(
        "/auth/login",
        json={"email": "login@example.com", "password": "password123"},
    )
    assert response.status_code == 200, response.text
    assert response.json()["token_type"] == "bearer"
    assert response.json()["access_token"]


def test_login_wrong_password_is_401(client, make_user):
    make_user("wrong@example.com")
    response = client.post(
        "/auth/login",
        json={"email": "wrong@example.com", "password": "nope"},
    )
    assert response.status_code == 401


def test_me_requires_token(client):
    assert client.get("/auth/me").status_code == 401


def test_me_returns_current_user(client, make_user):
    user = make_user("me@example.com")
    response = client.get("/auth/me", headers={
        "Authorization": f"Bearer {security.create_access_token(str(user.id))}"
    })
    assert response.status_code == 200
    assert response.json()["email"] == "me@example.com"


def test_expired_token_is_rejected(client, make_user):
    import jwt
    from datetime import datetime, timedelta, timezone

    from app.core.config import settings

    user = make_user("expired@example.com")
    token = jwt.encode(
        {
            "sub": str(user.id),
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        settings.jwt_secret_key,
        algorithm="HS256",
    )
    response = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401
