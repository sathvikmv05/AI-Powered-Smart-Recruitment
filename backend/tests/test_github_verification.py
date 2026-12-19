"""
VerifiHire AI - GitHub Project Verification Engine Test Suite
Tests account linking, repository analysis, evidence report generation, and student access isolation.
"""

import pytest
from backend.app import create_app
from backend.database import get_db
from backend.security import create_access_token

@pytest.fixture
def app():
    app = create_app()
    app.config["TESTING"] = True
    yield app

@pytest.fixture
def client(app):
    return app.test_client()

@pytest.fixture
def setup_student():
    db = get_db()
    # Clean previous test records
    db.users.delete_many({"email": "github_tester@verifihire.ai"})
    db.github_connections.delete_many({"username": "verifihire-tester"})
    db.project_evidence.delete_many({"owner": "verifihire-tester"})

    res = db.users.insert_one({
        "name": "GitHub Test Student",
        "email": "github_tester@verifihire.ai",
        "role": "student",
        "college": "Stanford University",
        "department": "Computer Science",
        "graduationYear": 2026,
        "onboarding_completed": True
    })
    student_id = str(res.inserted_id)
    token = create_access_token(student_id, "student", "github_tester@verifihire.ai")

    yield {"id": student_id, "token": token, "email": "github_tester@verifihire.ai"}

    # Cleanup
    db.users.delete_many({"email": "github_tester@verifihire.ai"})
    db.github_connections.delete_many({"studentId": student_id})
    db.project_evidence.delete_many({"studentId": student_id})

def test_github_connect_and_connection_status(client, setup_student):
    token = setup_student["token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # 1. Connect GitHub account
    payload = {"username": "verifihire-tester"}
    res = client.post("/api/v1/github/connect", json=payload, headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert data["connection"]["username"] == "verifihire-tester"

    # 2. Get connection status
    res2 = client.get("/api/v1/github/connection", headers=headers)
    assert res2.status_code == 200
    data2 = res2.get_json()
    assert data2["success"] is True
    assert data2["connected"] is True
    assert data2["connection"]["username"] == "verifihire-tester"

def test_github_list_repositories(client, setup_student):
    token = setup_student["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Connect account first
    client.post("/api/v1/github/connect", json={"username": "verifihire-tester"}, headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})

    # Fetch repositories
    res = client.get("/api/v1/github/repositories", headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert isinstance(data["repositories"], list)
    assert len(data["repositories"]) > 0
    assert "name" in data["repositories"][0]

def test_github_analyze_repository_and_get_evidence(client, setup_student):
    token = setup_student["token"]
    student_id = setup_student["id"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # Connect
    client.post("/api/v1/github/connect", json={"username": "verifihire-tester"}, headers=headers)

    # Analyze repository
    analyze_payload = {
        "repoName": "ai-recruitment-platform",
        "owner": "verifihire-tester",
        "candidateNotes": "Designed Flask REST endpoints and pymongo database schema."
    }
    res = client.post("/api/v1/github/analyze", json=analyze_payload, headers=headers)
    assert res.status_code == 201
    data = res.get_json()
    assert data["success"] is True
    assert "evidenceReport" in data
    rep = data["evidenceReport"]
    assert "evidenceMatrix" in rep
    assert len(rep["evidenceMatrix"]) > 0

    # Verify status categories
    statuses = set(item["status"] for item in rep["evidenceMatrix"])
    assert "Supported by available evidence" in statuses

    # Verify each evidence item has required explainability keys
    for item in rep["evidenceMatrix"]:
        assert "skill" in item
        assert "status" in item
        assert "evidenceSource" in item
        assert "confidence" in item
        assert "explanation" in item
        assert "limitations" in item

    # Retrieve evidence list
    res_ev = client.get("/api/v1/github/evidence", headers={"Authorization": f"Bearer {token}"})
    assert res_ev.status_code == 200
    ev_data = res_ev.get_json()
    assert ev_data["success"] is True
    assert ev_data["totalProjects"] == 1
    assert len(ev_data["evidenceReports"]) == 1
    evidence_id = ev_data["evidenceReports"][0]["id"]

    # Delete evidence
    res_del = client.delete(f"/api/v1/github/evidence/{evidence_id}", headers={"Authorization": f"Bearer {token}"})
    assert res_del.status_code == 200
    assert res_del.get_json()["success"] is True
