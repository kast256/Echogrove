import io
import os
import wave

from fastapi.testclient import TestClient

from app.config import settings
from app.main import app

client = TestClient(app)
UPLOAD_KEY = {"X-API-Key": settings.api_key}
MOD_KEY = {"X-Moderator-Key": settings.moderator_key}

def _tiny_wav_bytes() -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(8000)
        w.writeframes(os.urandom(1600))
    return buf.getvalue()

def _upload_track(title: str, supply: int = 5) -> int:
    r = client.post("/tracks", headers=UPLOAD_KEY, data={
        "title": title, "artist_name": "Kast256",
        "supply": str(supply), "primary_price_cents": "100",
        "terms_version": "v1-2026-11",
    }, files={"file": (f"{title}.wav", _tiny_wav_bytes(), "audio/wav")})
    assert r.status_code == 201, r.text
    return r.json()["id"]

def test_activate_requires_moderator_key():
    tid = _upload_track("Act-NoKey")
    r = client.post(f"/tracks/{tid}/activate")
    assert r.status_code == 401
    r = client.post(f"/tracks/{tid}/activate", headers={"X-Moderator-Key": "wrong"})
    assert r.status_code == 401

def test_activate_nonexistent_track():
    r = client.post("/tracks/999999/activate", headers=MOD_KEY)
    assert r.status_code == 404

def test_activate_pending_track_mints_copies():
    tid = _upload_track("Act-Happy", supply=7)
    r = client.post(f"/tracks/{tid}/activate", headers=MOD_KEY)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["status"] == "active"
    assert body["supply"] == 7
    assert body["copies_minted"] == 7

def test_activate_twice_returns_409():
    tid = _upload_track("Act-Twice", supply=3)
    assert client.post(f"/tracks/{tid}/activate", headers=MOD_KEY).status_code == 200
    assert client.post(f"/tracks/{tid}/activate", headers=MOD_KEY).status_code == 409

def test_get_track_by_id():
    tid = _upload_track("Get-By-Id", supply=2)
    r = client.get(f"/tracks/{tid}")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "pending"
    assert body["copies_minted"] == 0