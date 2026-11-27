from datetime import datetime
from pydantic import BaseModel

class TrackUploadResponse(BaseModel):
    id: int
    title: str
    status: str
    sha256: str
    duration_seconds: float | None = None

class TrackDetailResponse(BaseModel):
    id: int
    title: str
    artist_name: str
    status: str
    supply: int
    primary_price_cents: int
    copies_minted: int
    created_at: datetime

class ErrorResponse(BaseModel):
    detail: str