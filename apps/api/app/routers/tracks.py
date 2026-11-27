from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.models import Track

router = APIRouter(prefix="/tracks", tags=["tracks"])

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