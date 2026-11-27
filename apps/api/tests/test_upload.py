import io
import os
import wave

from fastapi.testclient import TestClient

from app.config import settings
from app.main import app

client = TestClient(app)
KEY = {"X-API-Key": settings.api_key}

def _tiny_wav() -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(8000)
        w.writeframes(os.urandom(1600))
    return buf.getvalue()

def test_upload_requires_api_key():
    r = client.post("/tracks", data={
        "title": "x", "artist_name": "x", "supply": "1",
        "primary_price_cents": "0", "terms_version": "v1-2026-11",
    }, files={"file": ("a.wav", _tiny_wav(), "audio/wav")})
    assert r.status_code == 401

def test_upload_rejects_non_audio():
    r = client.post("/tracks", headers=KEY, data={
        "title": "x", "artist_name": "x", "supply": "1",
        "primary_price_cents": "0", "terms_version": "v1-2026-11",
    }, files={"file": ("a.wav", b"not audio at all", "audio/wav")})
    assert r.status_code == 400

def test_upload_creates_pending_track():
    payload = {
        "title": "Upload Test", "artist_name": "Kast256",
        "supply": "10", "primary_price_cents": "100",
        "terms_version": "v1-2026-11",
    }
    r = client.post("/tracks", headers=KEY, data=payload,
                    files={"file": ("a.wav", _tiny_wav(), "audio/wav")})
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["status"] == "pending"
    assert len(body["sha256"]) == 64