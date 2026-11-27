import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import BigInteger, Column, DateTime, Table, Text, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import hash_password, rate_limit_signup
from app.db import get_session
from app.models import Base, Wallet
from app.schemas import SignupRequest, SignupResponse

log = logging.getLogger("echogrove.users")
router = APIRouter(prefix="/users", tags=["users"])

_users = Table(
    "users", Base.metadata,
    Column("id", BigInteger, primary_key=True),
    Column("email", Text, nullable=False, unique=True),
    Column("password_hash", Text, nullable=False),
    Column("display_name", Text, nullable=False),
    Column("created_at", DateTime(timezone=True), nullable=False),
    extend_existing=True,
)

_GENERIC_MESSAGE = "If that address is available, check your email."
_DUMMY_HASH = hash_password("not-a-real-password-just-for-timing")

@router.post("", response_model=SignupResponse, status_code=status.HTTP_202_ACCEPTED)
async def signup(
    request: Request,
    payload: SignupRequest,
    _: None = Depends(rate_limit_signup),
    session: AsyncSession = Depends(get_session),
):
    local_part = payload.email.split("@", 1)[0].lower()
    if local_part and local_part in payload.password.lower():
        raise HTTPException(422, "password must not contain your email local-part")

    email_norm = payload.email.lower().strip()
    existing = await session.execute(select(_users.c.id).where(_users.c.email == email_norm))
    is_duplicate = existing.first() is not None

    if is_duplicate:
        _ = hash_password(payload.password)
        log.info("signup: existing email=%s ip=%s", email_norm, request.client.host if request.client else "?")
        return SignupResponse(message=_GENERIC_MESSAGE)

    now = datetime.now(timezone.utc)
    pw_hash = hash_password(payload.password)

    try:
        result = await session.execute(
            _users.insert().values(
                email=email_norm,
                password_hash=pw_hash,
                display_name=payload.display_name.strip(),
                created_at=now,
            ).returning(_users.c.id)
        )
        new_id = result.scalar_one()
        session.add(Wallet(user_id=new_id, balance_cents=0, updated_at=now))
        await session.commit()
    except IntegrityError:
        await session.rollback()
        log.info("signup: race duplicate email=%s", email_norm)
        return SignupResponse(message=_GENERIC_MESSAGE)

    log.info("signup: created user_id=%s email=%s", new_id, email_norm)
    return SignupResponse(message=_GENERIC_MESSAGE)