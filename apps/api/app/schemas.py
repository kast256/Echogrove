from datetime import datetime
from pydantic import BaseModel, EmailStr, Field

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

class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12)
    display_name: str = Field(min_length=1, max_length=80)

class SignupResponse(BaseModel):
    message: str

class ErrorResponse(BaseModel):
    detail: str