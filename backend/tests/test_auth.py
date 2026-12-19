"""
Authentication & Authorization Unit and API Tests
Tests password hashing, token validation, user registration, and login.
"""

import pytest
from backend.app import create_app
from backend.security import hash_password, check_password, create_access_token, decode_access_token

@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as client:
        yield client

def test_password_hashing():
    raw_pass = "SecureSecret123!"
    hashed = hash_password(raw_pass)
    assert hashed != raw_pass
    assert check_password(raw_pass, hashed) is True
    assert check_password("WrongPassword", hashed) is False

def test_jwt_token_cycle():
    token = create_access_token("user_123", "student", "test@stanford.edu")
    assert isinstance(token, str)
    decoded = decode_access_token(token)
    assert decoded is not None
    assert decoded["sub"] == "user_123"
    assert decoded["role"] == "student"
    assert decoded["email"] == "test@stanford.edu"

def test_login_seeded_user(client):
    # Log in as seeded student Alex Rivera
    resp = client.post("/api/v1/auth/login", json={
        "email": "alex.rivera@stanford.edu",
        "password": "password123"
    })
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["success"] is True
    assert "token" in data
    assert data["user"]["role"] == "student"
    assert "password" not in data["user"]

def test_login_invalid_password(client):
    resp = client.post("/api/v1/auth/login", json={
        "email": "alex.rivera@stanford.edu",
        "password": "incorrect_password"
    })
    assert resp.status_code == 401

def test_protected_route_without_token(client):
    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 401
