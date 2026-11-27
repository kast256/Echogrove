import hashlib
import io
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from mutagen import File as MutagenFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_uploader
from app.config import UPLOAD_ROOT, settings
from app.db import get_session
from app.models import RightsAttestation, Track
from app.schemas import TrackUploadResponse
from app.util import safe_ip

router = APIRouter(prefix="/tracks", tags=["uploads"])

_MAGIC = {
    b"RIFF": "wav",
    b"ID3": "mp3",
    b"\xff\xfb": "mp3",
    b"\xff\xf3": "mp3",
    b"\xff\xf2": "mp3",
    b"fLaC": "flac",
}

def _sniff(head: bytes) -> str | None:
    for sig, ext in _MAGIC.items():
        if head.startswith(sig):
            if ext == "wav":
                if len(head) >= 12 and head[8:12] == b"WAVE":
                    return "wav"
                continue
            return ext
    return None

@router.post("", response_model=TrackUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_track(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(...),
    artist_name: str = Form(...),
    isrc: str | None = Form(default=None),
    supply: int = Form(...),
    primary_price_cents: int = Form(...),
    terms_version: str = Form(...),
    uploader_id: int = Depends(require_uploader),
    session: AsyncSession = Depends(get_session),
):
    if supply <= 0:
        raise HTTPException(400, "supply must be positive")
    if primary_price_cents < 0:
        raise HTTPException(400, "primary_price_cents must be >= 0")

    hasher = hashlib.sha256()
    total = 0
    head = b""
    buf = bytearray()
    chunk_size = 1024 * 1024
    while True:
        chunk = await file.read(chunk_size)
        if not chunk:
            break
        total += len(chunk)
        if total > settings.max_upload_bytes:
            raise HTTPException(413, "file too large")
        if len(head) < 12:
            head += chunk[: 12 - len(head)]
        hasher.update(chunk)
        buf.extend(chunk)

    ext = _sniff(head)
    if ext is None:
        raise HTTPException(400, "unsupported or unrecognized audio format")

    sha256 = hasher.hexdigest()

    existing = await session.execute(
        Track.__table__.select().where(Track.master_path.like(f"%{sha256}%")).limit(1)
    )
    if existing.first() is not None:
        raise HTTPException(409, "identical master already exists")

    duration: float | None = None
    try:
        parsed = MutagenFile(io.BytesIO(bytes(buf)))
        if parsed is not None and parsed.info is not None:
            duration = float(parsed.info.length)
    except Exception:
        duration = None

    master_dir = UPLOAD_ROOT / "masters"
    master_dir.mkdir(parents=True, exist_ok=True)
    master_path = master_dir / f"{sha256}.{ext}"
    if not master_path.exists():
        master_path.write_bytes(bytes(buf))

    now = datetime.now(timezone.utc)
    client_ip = safe_ip(request.client.host if request.client else None)

    track = Track(
        uploader_id=uploader_id,
        title=title,
        artist_name=artist_name,
        isrc=isrc,
        license_scope="collectible",
        status="pending",
        master_path=str(master_path.relative_to(UPLOAD_ROOT.parent)),
        preview_path=None,
        supply=supply,
        primary_price_cents=primary_price_cents,
        artist_royalty_bps=1000,
        created_at=now,
    )
    session.add(track)
    await session.flush()

    attestation = RightsAttestation(
        user_id=uploader_id,
        track_id=track.id,
        terms_version=terms_version,
        agreed_at=now,
        ip_address=client_ip,
    )
    session.add(attestation)
    await session.commit()

    return TrackUploadResponse(
        id=track.id,
        title=track.title,
        status=track.status,
        sha256=sha256,
        duration_seconds=duration,
    )