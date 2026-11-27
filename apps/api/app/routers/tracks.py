from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, insert, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_moderator
from app.db import get_session
from app.models import Copy, Track
from app.schemas import TrackDetailResponse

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