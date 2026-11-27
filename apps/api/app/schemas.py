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

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int

class PurchaseResponse(BaseModel):
    transfer_id: int
    copy_id: int
    price_cents: int
    platform_fee_cents: int
    artist_credited_cents: int

class ErrorResponse(BaseModel):
    detail: str