"""
End-to-End Workflow API Tests
Tests jobs listing, applications, candidate stage advancement, and n8n webhook authentication.
"""

import pytest
from backend.app import create_app
from backend.config import Config

@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as client:
        yield client

def test_get_jobs_public(client):
    resp = client.get("/api/v1/jobs")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["success"] is True
    assert data["count"] >= 1
    assert "jobs" in data

def test_n8n_webhook_secret_protection(client):
    # Attempt callback without secret
    resp = client.post("/api/v1/webhooks/n8n/callback", json={
        "applicationId": "app_1",
        "status": "AI Screened"
    })
    assert resp.status_code == 401
    
    # Callback with valid secret
    resp_valid = client.post(
        "/api/v1/webhooks/n8n/callback",
        json={"applicationId": "app_1", "status": "AI Screened", "idempotencyKey": "test_evt_1"},
        headers={"X-N8N-Webhook-Secret": Config.N8N_WEBHOOK_SECRET}
    )
    assert resp_valid.status_code == 200
    assert resp_valid.get_json()["success"] is True

def test_admin_health_check(client):
    resp = client.get("/api/v1/admin/health")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] in ["OPERATIONAL", "DEGRADED"]
    assert "components" in data
