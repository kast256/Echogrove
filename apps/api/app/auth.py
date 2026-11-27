import secrets
from fastapi import Header, HTTPException, status

from app.config import settings

_DEFAULT_UPLOADER_ID = 1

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