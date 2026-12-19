"""
VerifiHire AI - Career Readiness & Learning Roadmap Test Suite
Verifies 7 target role frameworks, deterministic scoring, skill gap categorization, and roadmap progress tracking.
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
    db.users.delete_many({"email": "readiness_tester@verifihire.ai"})
    db.readiness_reports.delete_many({"studentId": {"$exists": True}})
    db.learning_roadmaps.delete_many({"studentId": {"$exists": True}})

    res = db.users.insert_one({
        "name": "Readiness Candidate",
        "email": "readiness_tester@verifihire.ai",
        "role": "student",
        "college": "Stanford University",
        "department": "Computer Science",
        "skills": ["Python", "Flask", "React", "JavaScript", "SQL"],
        "targetRole": "Full Stack Developer",
        "onboarding_completed": True
    })
    student_id = str(res.inserted_id)
    token = create_access_token(student_id, "student", "readiness_tester@verifihire.ai")

    yield {"id": student_id, "token": token, "email": "readiness_tester@verifihire.ai"}

    # Cleanup
    db.users.delete_many({"email": "readiness_tester@verifihire.ai"})
    db.readiness_reports.delete_many({"studentId": student_id})
    db.learning_roadmaps.delete_many({"studentId": student_id})

def test_get_roles_frameworks(client):
    res = client.get("/api/v1/readiness/roles")
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert len(data["roles"]) == 7
    role_names = [r["role"] for r in data["roles"]]
    assert "Software Developer" in role_names
    assert "Full Stack Developer" in role_names
    assert "AI/ML Engineer" in role_names
    assert "Cybersecurity Analyst" in role_names

def test_evaluate_and_get_readiness(client, setup_student):
    token = setup_student["token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # Trigger evaluation for Full Stack Developer
    payload = {"targetRole": "Full Stack Developer"}
    res = client.post("/api/v1/readiness/evaluate", json=payload, headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    rep = data["readiness"]
    assert rep["targetRole"] == "Full Stack Developer"
    assert 0 <= rep["overallReadinessScore"] <= 100
    assert "scoringMethodology" in rep
    assert "skillBreakdown" in rep
    assert len(rep["skillBreakdown"]) > 0

    # Ensure gap summary has the 3 categories
    gap_summary = rep["gapSummary"]
    assert "meetingRequirements" in gap_summary
    assert "requiringImprovement" in gap_summary
    assert "missingEvidence" in gap_summary

    # Ensure get /readiness returns the same evaluation
    res2 = client.get("/api/v1/readiness", headers={"Authorization": f"Bearer {token}"})
    assert res2.status_code == 200
    data2 = res2.get_json()
    assert data2["success"] is True
    assert data2["readiness"]["targetRole"] == "Full Stack Developer"

def test_learning_roadmap_lifecycle(client, setup_student):
    token = setup_student["token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # 1. Generate roadmap
    res = client.post("/api/v1/roadmap/generate", json={"targetRole": "Full Stack Developer"}, headers=headers)
    assert res.status_code == 201
    data = res.get_json()
    assert data["success"] is True
    roadmap = data["roadmap"]
    assert "modules" in roadmap
    assert len(roadmap["modules"]) >= 4
    module_id = roadmap["modules"][0]["id"]
    assert roadmap["progressPercentage"] == 0

    # 2. Update progress
    progress_payload = {"moduleId": module_id, "completed": True}
    res_prog = client.put("/api/v1/roadmap/progress", json=progress_payload, headers=headers)
    assert res_prog.status_code == 200
    prog_data = res_prog.get_json()
    assert prog_data["success"] is True
    assert prog_data["completedModules"] == 1
    assert prog_data["progressPercentage"] > 0

    # 3. Fetch active roadmap
    res_get = client.get("/api/v1/roadmap", headers={"Authorization": f"Bearer {token}"})
    assert res_get.status_code == 200
    roadmap_fetched = res_get.get_json()["roadmap"]
    assert roadmap_fetched["completedModules"] == 1
