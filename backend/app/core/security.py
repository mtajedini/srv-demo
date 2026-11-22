"""Password hashing and JWT creation/decoding. Auth logic stays out of services."""

import uuid
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher

from app.core.config import settings

_pw = PasswordHash((Argon2Hasher(),))
ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return _pw.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bool(_pw.verify(password, hashed))
    except Exception:
        return False


def create_access_token(subject: str, expire_minutes: int | None = None) -> str:
    minutes = expire_minutes or settings.access_token_expire_minutes
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(subject),
        "iat": now,
        "exp": now + timedelta(minutes=minutes),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=ALGORITHM)


def decode_access_token(token: str) -> str:
    """Return the subject (user id string). Raises jwt.PyJWTError when invalid."""
    payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[ALGORITHM])
    subject = payload.get("sub")
    if not subject:
        raise jwt.PyJWTError("Token has no subject")
    # Validate the subject is a well-formed UUID before any DB lookup.
    uuid.UUID(str(subject))
    return str(subject)
