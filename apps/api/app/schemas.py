from pydantic import BaseModel

class TrackUploadResponse(BaseModel):
    id: int
    title: str
    status: str
    sha256: str
    duration_seconds: float | None = None

class ErrorResponse(BaseModel):
    detail: str