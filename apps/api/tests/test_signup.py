import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

def _email() -> str:
    return f"user-{uuid.uuid4().hex[:10]}@example.com"

def _body(email: str, password: str = "correcthorsebattery-staple"):
    return {"email": email, "password": password, "display_name": "Test User"}

def test_signup_happy_path():
    r = client.post("/users", json=_body(_email()))
    assert r.status_code == 202, r.text
    assert "message" in r.json()

def test_signup_duplicate_email_same_response():
    email = _email()
    r1 = client.post("/users", json=_body(email))
    r2 = client.post("/users", json=_body(email))
    assert r1.status_code == 202
    assert r2.status_code == 202
    assert r1.json() == r2.json()

def test_signup_rejects_short_password():
    r = client.post("/users", json=_body(_email(), password="short"))
    assert r.status_code == 422

def test_signup_rejects_password_containing_email_local_part():
    email = f"alice{uuid.uuid4().hex[:4]}@example.com"
    local = email.split("@")[0]
    r = client.post("/users", json=_body(email, password=f"x{local}x-extra-long-password"))
    assert r.status_code == 422

def test_signup_rate_limit():
    for i in range(5):
        client.post("/users", json=_body(_email()))
    r = client.post("/users", json=_body(_email()))
    assert r.status_code == 429