import asyncio
import uuid
from datetime import datetime, timezone

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text, update

from app.auth import create_access_token
from app.config import settings
from app.db import SessionLocal
from app.main import app
from app.models import Wallet


def _email(prefix: str = "buyer") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}@example.com"


async def _create_user(balance_cents: int = 0) -> int:
    async with SessionLocal() as s:
        result = await s.execute(
            text(
                "INSERT INTO users (email, password_hash, display_name, created_at) "
                "VALUES (:e, '!', 'Buyer Test', now()) RETURNING id"
            ),
            {"e": _email()},
        )
        uid = result.scalar_one()
        s.add(Wallet(user_id=uid, balance_cents=balance_cents, updated_at=datetime.now(timezone.utc)))
        await s.commit()
    return uid


async def _create_active_track(supply: int, price_cents: int) -> int:
    async with SessionLocal() as s:
        result = await s.execute(
            text(
                "INSERT INTO tracks (uploader_id, title, artist_name, license_scope, status, "
                "master_path, supply, primary_price_cents, artist_royalty_bps, created_at) "
                "VALUES (1, :t, 'Kast256', 'collectible', 'active', 'media/masters/t.wav', "
                ":s, :p, 1000, now()) RETURNING id"
            ),
            {"t": f"Buy Test {uuid.uuid4().hex[:6]}", "s": supply, "p": price_cents},
        )
        tid = result.scalar_one()
        now = datetime.now(timezone.utc)
        for _ in range(supply):
            await s.execute(
                text("INSERT INTO copies (track_id, owner_id, created_at) VALUES (:t, 1, :n)"),
                {"t": tid, "n": now},
            )
        await s.commit()
    return tid


def _token(uid: int) -> str:
    return create_access_token(uid)


def _auth(uid: int) -> dict:
    return {"Authorization": f"Bearer {_token(uid)}"}


async def _wallet_balance(uid: int) -> int:
    async with SessionLocal() as s:
        bal = await s.scalar(text("SELECT balance_cents FROM wallets WHERE user_id = :u"), {"u": uid})
    return int(bal or 0)


async def _copy_owner(track_id: int) -> int:
    async with SessionLocal() as s:
        owner = await s.scalar(
            text("SELECT owner_id FROM copies WHERE track_id = :t LIMIT 1"), {"t": track_id}
        )
    return int(owner or 0)


async def _copies_owned_by(track_id: int, owner_id: int) -> int:
    async with SessionLocal() as s:
        n = await s.scalar(
            text("SELECT count(*) FROM copies WHERE track_id = :t AND owner_id = :o"),
            {"t": track_id, "o": owner_id},
        )
    return int(n or 0)
def test_buy_requires_auth():
    # sync TestClient works fine for auth-negative
    from fastapi.testclient import TestClient
    c = TestClient(app)
    r = c.post("/tracks/1/buy")
    assert r.status_code == 401


@pytest.mark.anyio
async def test_buy_insufficient_funds():
    buyer = await _create_user(balance_cents=10)
    tid = await _create_active_track(supply=1, price_cents=500)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r = await ac.post(f"/tracks/{tid}/buy", headers=_auth(buyer))
    assert r.status_code == 402, r.text
    assert (await _wallet_balance(buyer)) == 10
    assert (await _copy_owner(tid)) == 1  # unchanged


@pytest.mark.anyio
async def test_buy_self_trade():
    tid = await _create_active_track(supply=1, price_cents=100)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # user 1 is the uploader of every _create_active_track
        r = await ac.post(f"/tracks/{tid}/buy", headers=_auth(1))
    assert r.status_code == 403


@pytest.mark.anyio
async def test_buy_success_moves_copy_and_money():
    buyer = await _create_user(balance_cents=1000)
    tid = await _create_active_track(supply=3, price_cents=200)
    artist_before = await _wallet_balance(1)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r = await ac.post(f"/tracks/{tid}/buy", headers=_auth(buyer))
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["price_cents"] == 200
    assert body["platform_fee_cents"] == 10   # 5% of 200
    assert body["artist_credited_cents"] == 190

    assert (await _wallet_balance(buyer)) == 800
    assert (await _wallet_balance(1)) == artist_before + 190
    assert (await _copies_owned_by(tid, buyer)) == 1


@pytest.mark.anyio
async def test_buy_sold_out():
    buyer1 = await _create_user(balance_cents=1000)
    buyer2 = await _create_user(balance_cents=1000)
    tid = await _create_active_track(supply=1, price_cents=100)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r1 = await ac.post(f"/tracks/{tid}/buy", headers=_auth(buyer1))
        r2 = await ac.post(f"/tracks/{tid}/buy", headers=_auth(buyer2))
    assert r1.status_code == 201
    assert r2.status_code == 409


@pytest.mark.anyio
async def test_buy_concurrent_only_one_wins():
    # The critical test: two buyers race for one copy. The FOR UPDATE lock
    # must serialize them so exactly one pays and one 409s. No overdraw.
    buyer1 = await _create_user(balance_cents=1000)
    buyer2 = await _create_user(balance_cents=1000)
    tid = await _create_active_track(supply=1, price_cents=300)
    artist_before = await _wallet_balance(1)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r1, r2 = await asyncio.gather(
            ac.post(f"/tracks/{tid}/buy", headers=_auth(buyer1)),
            ac.post(f"/tracks/{tid}/buy", headers=_auth(buyer2)),
        )
    statuses = sorted([r1.status_code, r2.status_code])
    assert statuses == [201, 409], (r1.status_code, r1.text, r2.status_code, r2.text)

    # Exactly one buyer paid, artist credited exactly once.
    b1 = await _wallet_balance(buyer1)
    b2 = await _wallet_balance(buyer2)
    assert (b1 == 700 and b2 == 1000) or (b1 == 1000 and b2 == 700)
    assert (await _wallet_balance(1)) == artist_before + 285  # 300 - 5%