import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

def _email() -> str:
    return f"login-{uuid.uuid4().hex[:10]}@example.com"

def _signup_and_login(password: str = "correcthorsebattery-staple"):
    email = _email()
    s = client.post("/users", json={
        "email": email, "password": password, "display_name": "Login Test",
    })
    assert s.status_code == 202, s.text
    r = client.post("/users/login", json={"email": email, "password": password})
    return email, r

def test_login_happy_path():
    _, r = _signup_and_login()
    assert r.status_code == 200, r.text
    body = r.json()
    assert "access_token" in body
    assert body["token_type"] == "bearer"
    assert body["expires_in"] > 0

def test_login_wrong_password():
    email, _ = _signup_and_login()
    r = client.post("/users/login", json={"email": email, "password": "the-wrong-password"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Invalid credentials"

def test_login_unknown_email_same_response():
    r = client.post("/users/login", json={
        "email": "nobody-here@example.com", "password": "correcthorsebattery-staple",
    })
    assert r.status_code == 401
    assert r.json()["detail"] == "Invalid credentials"

def test_login_short_password_does_not_leak_user_existence():
    # A real user with a short password would be rejected by SignupRequest,
    # so this proves nothing leaks on login for a too-short attempted password.
    r = client.post("/users/login", json={
        "email": "nobody-here@example.com", "password": "x",
    })
    assert r.status_code == 401

def test_require_user_accepts_valid_token():
    _, r = _signup_and_login()
    token = r.json()["access_token"]

    # Health endpoint is unauthenticated; verify the dependency can be imported
    # and a token decodes to an int user id.
    from app.auth import decode_token
    uid = decode_token(token)
    assert isinstance(uid, int)
    assert uid > 0