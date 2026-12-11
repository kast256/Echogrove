from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import func, insert, select, text, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_moderator, require_user
from app.config import settings
from app.db import get_session
from app.models import Copy, Track, Transfer, Wallet
from app.schemas import PurchaseResponse, TrackDetailResponse

router = APIRouter(prefix="/tracks", tags=["tracks"])

def _to_detail(track: Track, copies_minted: int) -> TrackDetailResponse:
    return TrackDetailResponse(
        id=track.id,
        title=track.title,
        artist_name=track.artist_name,
        status=track.status,
        supply=track.supply,
        primary_price_cents=track.primary_price_cents,
        copies_minted=copies_minted,
        created_at=track.created_at,
    )

async def _copies_count(session: AsyncSession, track_id: int) -> int:
    result = await session.scalar(
        select(func.count()).select_from(Copy).where(Copy.track_id == track_id)
    )
    return int(result or 0)

async def _platform_user_id(session: AsyncSession) -> int:
    pid = await session.scalar(
        text("SELECT id FROM users WHERE email = :email"),
        {"email": settings.platform_user_email},
    )
    if pid is None:
        raise HTTPException(500, "platform account not configured")
    return int(pid)

@router.get("")
async def list_tracks(session: AsyncSession = Depends(get_session)):
    result = await session.execute(
        select(Track).where(Track.status == "active").order_by(Track.created_at.desc())
    )
    tracks = result.scalars().all()
    return [
        {
            "id": t.id,
            "title": t.title,
            "artist_name": t.artist_name,
            "supply": t.supply,
            "primary_price_cents": t.primary_price_cents,
            "artist_royalty_bps": t.artist_royalty_bps,
        }
        for t in tracks
    ]

@router.get("/{track_id}", response_model=TrackDetailResponse)
async def get_track(track_id: int, session: AsyncSession = Depends(get_session)):
    track = await session.get(Track, track_id)
    if track is None:
        raise HTTPException(404, "track not found")
    return _to_detail(track, await _copies_count(session, track_id))

@router.post("/{track_id}/activate", response_model=TrackDetailResponse)
async def activate_track(
    track_id: int,
    _: None = Depends(require_moderator),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(
        update(Track)
        .where(Track.id == track_id, Track.status == "pending")
        .values(status="active")
        .returning(Track.uploader_id, Track.supply)
    )
    row = result.first()
    if row is None:
        existing = await session.get(Track, track_id)
        if existing is None:
            raise HTTPException(404, "track not found")
        raise HTTPException(409, f"track status is '{existing.status}', expected 'pending'")

    uploader_id, supply = row
    now = datetime.now(timezone.utc)
    await session.execute(
        insert(Copy).values(
            [{"track_id": track_id, "owner_id": uploader_id, "created_at": now} for _ in range(supply)]
        )
    )
    await session.commit()

    track = await session.get(Track, track_id)
    return _to_detail(track, await _copies_count(session, track_id))

@router.post("/{track_id}/buy", response_model=PurchaseResponse, status_code=status.HTTP_201_CREATED)
async def buy_track(
    track_id: int,
    buyer_id: int = Depends(require_user),
    session: AsyncSession = Depends(get_session),
):
    track = await session.get(Track, track_id)
    if track is None or track.status != "active":
        raise HTTPException(404, "track not available for purchase")

    if track.uploader_id == buyer_id:
        raise HTTPException(403, "cannot buy your own track")

    price = track.primary_price_cents
    fee = (price * settings.platform_fee_bps) // 10000
    artist_credit = price - fee

    # Lock any available copy owned by the artist. skip_locked means a
    # concurrent buyer's lock causes us to skip to the next copy instead of
    # blocking, keeping throughput up under contention.
    copy = await session.scalar(
        select(Copy)
        .where(Copy.track_id == track_id, Copy.owner_id == track.uploader_id)
        .with_for_update(skip_locked=True)
        .limit(1)
    )
    if copy is None:
        await session.rollback()
        raise HTTPException(409, "no copies available")

    # Conditional debit: the WHERE clause prevents overdraw even if two
    # requests race on the same wallet. rowcount==0 means insufficient funds.
    debited = await session.execute(
        update(Wallet)
        .where(Wallet.user_id == buyer_id, Wallet.balance_cents >= price)
        .values(balance_cents=Wallet.balance_cents - price)
    )
    if debited.rowcount == 0:
        await session.rollback()
        raise HTTPException(402, "insufficient funds")

    await session.execute(
        update(Wallet)
        .where(Wallet.user_id == track.uploader_id)
        .values(balance_cents=Wallet.balance_cents + artist_credit)
    )

    platform_id = await _platform_user_id(session)
    await session.execute(
        update(Wallet)
        .where(Wallet.user_id == platform_id)
        .values(balance_cents=Wallet.balance_cents + fee)
    )

    copy.owner_id = buyer_id
    now = datetime.now(timezone.utc)
    transfer = Transfer(
        copy_id=copy.id,
        from_user_id=track.uploader_id,
        to_user_id=buyer_id,
        price_cents=price,
        platform_fee_cents=fee,
        artist_royalty_cents=0,
        kind="primary",
        created_at=now,
    )
    session.add(transfer)
    await session.commit()

    return PurchaseResponse(
        transfer_id=transfer.id,
        copy_id=copy.id,
        price_cents=price,
        platform_fee_cents=fee,
        artist_credited_cents=artist_credit,
    )

@router.get("/admin/pending")
async def list_pending_tracks(
    _: None = Depends(require_moderator),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(
        select(Track).where(Track.status == "pending").order_by(Track.created_at.desc())
    )
    tracks = result.scalars().all()
    return [
        {
            "id": t.id,
            "title": t.title,
            "artist_name": t.artist_name,
            "supply": t.supply,
            "primary_price_cents": t.primary_price_cents,
            "created_at": t.created_at,
        }
        for t in tracks
    ]
@router.get("/{track_id}/stream")
async def stream_track(track_id: int, session: AsyncSession = Depends(get_session)):
    track = await session.get(Track, track_id)
    if track is None or track.status != "active":
        raise HTTPException(404, "track not found")

    path = track.master_path
    if not path:
        raise HTTPException(404, "no audio file for this track")
        
    import os
    import mimetypes
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    full_path = os.path.join(base_dir, path)
    
    if not os.path.exists(full_path):
        raise HTTPException(404, "audio file not found on disk")
        
    media_type, _ = mimetypes.guess_type(full_path)
    return FileResponse(full_path, media_type=media_type or "application/octet-stream")
from pydantic import BaseModel
from app.models import Listing

class ListingRequest(BaseModel):
    price_cents: int

@router.post("/copies/{copy_id}/list")
async def list_copy(
    copy_id: int,
    payload: ListingRequest,
    user_id: int = Depends(require_user),
    session: AsyncSession = Depends(get_session),
):
    if payload.price_cents <= 0:
        raise HTTPException(400, "Price must be greater than 0")

    # Verify the user owns this copy
    copy = await session.get(Copy, copy_id)
    if not copy:
        raise HTTPException(404, "Copy not found")
    if copy.owner_id != user_id:
        raise HTTPException(403, "You do not own this copy")

    # Check if already listed
    existing = await session.scalar(
        select(Listing).where(Listing.copy_id == copy_id, Listing.status == "active")
    )
    if existing:
        raise HTTPException(409, "Copy is already listed")

    # Create the listing
    from datetime import datetime, timezone
    listing = Listing(
        copy_id=copy_id,
        seller_id=user_id,
        price_cents=payload.price_cents,
        status="active",
        created_at=datetime.now(timezone.utc)
    )
    session.add(listing)
    await session.commit()

    return {"message": "Listed for sale", "listing_id": listing.id}