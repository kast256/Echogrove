import logging
import secrets
import time
from collections import deque
from datetime import datetime, timedelta, timezone

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Header, HTTPException, Request, status
from jose import JWTError, jwt

from app.config import settings

log = logging.getLogger("echogrove.auth")

_DEFAULT_UPLOADER_ID = 1

_hasher = PasswordHasher(time_cost=3, memory_cost=64 * 1024, parallelism=2)

def hash_password(password: str) -> str:
    return _hasher.hash(password)

def verify_password(password: str, hash: str) -> bool:
    try:
        return _hasher.verify(hash, password)
    except VerifyMismatchError:
        return False
    except Exception:
        return False

_ALGORITHM = "HS256"

def create_access_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    claims = {
        "sub": str(user_id),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.jwt_expire_minutes)).timestamp()),
    }
    return jwt.encode(claims, settings.jwt_secret, algorithm=_ALGORITHM)

def decode_token(token: str) -> int:
    try:
        claims = jwt.decode(token, settings.jwt_secret, algorithms=[_ALGORITHM])
        return int(claims["sub"])
    except (JWTError, KeyError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

def require_user(
    request: Request,
    authorization: str | None = Header(default=None),
) -> int:
    token: str | None = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
    if not token:
        token = request.cookies.get("session")
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing bearer token or session cookie")
    return decode_token(token)

def require_uploader(x_api_key: str | None = Header(default=None)) -> int:
    if not x_api_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing X-API-Key")
    if not secrets.compare_digest(x_api_key, settings.api_key):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid API key")
    return _DEFAULT_UPLOADER_ID

def require_moderator(x_moderator_key: str | None = Header(default=None)) -> None:
    if not x_moderator_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing X-Moderator-Key")
    if not secrets.compare_digest(x_moderator_key, settings.moderator_key):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid moderator key")

_signup_window_sec = 60
_signup_limit = 5
_signup_hits: dict[str, deque[float]] = {}

def rate_limit_signup(request: Request) -> None:
    ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    dq = _signup_hits.setdefault(ip, deque())
    while dq and now - dq[0] > _signup_window_sec:
        dq.popleft()
    if len(dq) >= _signup_limit:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many signup attempts")
    dq.append(now)