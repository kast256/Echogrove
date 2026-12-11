import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import BigInteger, Column, DateTime, Table, Text, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import (
    require_user,
    create_access_token,
    hash_password,
    rate_limit_signup,
    verify_password,
)
from app.config import settings
from app.db import get_session
from app.models import Base, Copy, Track, Wallet
from app.schemas import (
    LoginRequest,
    SignupRequest,
    SignupResponse,
    TokenResponse,
)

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

@router.post("/login", response_model=TokenResponse)
async def login(
    payload: LoginRequest,
    session: AsyncSession = Depends(get_session),
):
    email_norm = payload.email.lower().strip()
    row = await session.execute(
        select(_users.c.id, _users.c.password_hash).where(_users.c.email == email_norm)
    )
    found = row.first()

    # Always run a verify (dummy hash when user not found) so timing is constant.
    stored_hash = found[1] if found else _DUMMY_HASH
    password_ok = verify_password(payload.password, stored_hash)

    if not found or not password_ok:
        # Same 401 for "no such user" and "wrong password".
        log.info("login: failed email=%s", email_norm)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    user_id = int(found[0])
    token = create_access_token(user_id)
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=settings.jwt_expire_minutes * 60,
    )
@router.get("/me/copies")
async def my_copies(
    user_id: int = Depends(require_user),
    session: AsyncSession = Depends(get_session),
):
    from sqlalchemy import select as _select
    rows = (await session.execute(
        _select(
            Copy.id.label("copy_id"),
            Track.id.label("track_id"),
            Track.title,
            Track.artist_name,
        )
        .join(Track, Track.id == Copy.track_id)
        .where(Copy.owner_id == user_id)
        .order_by(Copy.id)
    )).all()
    return [
        {
            "copy_id": r.copy_id,
            "track_id": r.track_id,
            "title": r.title,
            "artist_name": r.artist_name,
        }
        for r in rows
    ]
@router.get("/me")
async def get_me(
    user_id: int = Depends(require_user),
    session: AsyncSession = Depends(get_session),
):
    # Fetch user info
    user = (await session.execute(
        select(_users.c.display_name, _users.c.email).where(_users.c.id == user_id)
    )).first()
    
    if not user:
        raise HTTPException(404, "User not found")

    # Fetch wallet balance
    wallet = await session.get(Wallet, user_id)
    balance = wallet.balance_cents if wallet else 0

    return {
        "id": user_id,
        "display_name": user[0],
        "email": user[1],
        "balance_cents": balance,
    }
from pydantic import BaseModel

class TopUpRequest(BaseModel):
    amount_cents: int

@router.post("/me/topup")
async def top_up_wallet(
    payload: TopUpRequest,
    user_id: int = Depends(require_user),
    session: AsyncSession = Depends(get_session),
):
    if payload.amount_cents <= 0:
        raise HTTPException(400, "Amount must be positive")
        
    wallet = await session.get(Wallet, user_id)
    if not wallet:
        wallet = Wallet(user_id=user_id, balance_cents=payload.amount_cents, updated_at=datetime.now(timezone.utc))
        session.add(wallet)
    else:
        wallet.balance_cents += payload.amount_cents
        wallet.updated_at = datetime.now(timezone.utc)
        
    await session.commit()
    return {"message": "Funds added", "new_balance": wallet.balance_cents}