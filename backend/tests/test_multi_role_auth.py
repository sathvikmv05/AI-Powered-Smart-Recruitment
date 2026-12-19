"""
Test Multi-Role Authentication, Registration & RBAC Access Control
Validates:
1. Student registration & immediate onboarding access
2. Recruiter registration with pending status & restrictions (job posting, candidate dossiers)
3. College registration with pending status & restrictions (student placement analytics)
4. Strict prohibition of public administrative registration
5. Portal role mismatch enforcement (e.g. Student credentials rejected on Recruiter portal)
6. Admin approval workflow (unlocks permissions for recruiter)
7. Admin rejection workflow (suspends account)
8. Password reset and verification dispatch
"""

import pytest
from bson import ObjectId
from backend.app import create_app
from backend.database import get_db

@pytest.fixture
def app():
    app = create_app()
    app.config["TESTING"] = True
    return app

@pytest.fixture
def client(app):
    return app.test_client()

@pytest.fixture
def db():
    return get_db()


def test_public_admin_registration_prohibited(client):
    """Admin accounts must NOT be registerable via public endpoints."""
    res = client.post("/api/v1/auth/register", json={
        "name": "Malicious Admin Candidate",
        "email": "hacker.admin@domain.com",
        "password": "password123",
        "role": "admin"
    })
    assert res.status_code == 403
    data = res.get_json()
    assert "Public registration is not permitted for administrative accounts" in data.get("message", "")


def test_student_registration_and_login(client, db):
    """Students can register and directly access student features."""
    email = "test.student.rbac@stanford.edu"
    db.users.delete_one({"email": email})

    res = client.post("/api/v1/auth/register", json={
        "name": "Jordan Lee",
        "email": email,
        "password": "password123",
        "role": "student",
        "collegeName": "Stanford University",
        "department": "Computer Science",
        "graduationYear": "2026"
    })
    assert res.status_code == 201
    data = res.get_json()
    assert data["success"] is True
    assert data["isVerified"] is True
    assert data["status"] == "active"
    token = data["token"]
    assert token is not None

    # Login through student portal
    login_res = client.post("/api/v1/auth/login", json={
        "email": email,
        "password": "password123",
        "role": "student"
    })
    assert login_res.status_code == 200
    login_data = login_res.get_json()
    assert login_data["role"] == "student"


def test_portal_role_mismatch_protection(client, db):
    """Ensure student cannot log into the Recruiter portal with student credentials."""
    email = "jordan.mismatch@stanford.edu"
    db.users.delete_one({"email": email})

    client.post("/api/v1/auth/register", json={
        "name": "Jordan Mismatch",
        "email": email,
        "password": "password123",
        "role": "student"
    })

    # Attempt login through Recruiter Portal
    res = client.post("/api/v1/auth/login", json={
        "email": email,
        "password": "password123",
        "role": "recruiter"
    })
    assert res.status_code == 403
    data = res.get_json()
    assert "registered as a 'Student', not a 'Recruiter'" in data.get("message", "")


def test_recruiter_registration_pending_and_restrictions(client, db):
    """Recruiters register with pending verification and are blocked from restricted actions until approved."""
    email = "claire.recruiter@hypergrowth.io"
    db.users.delete_one({"email": email})

    # 1. Register Recruiter
    res = client.post("/api/v1/auth/register", json={
        "name": "Claire Vance",
        "email": email,
        "password": "password123",
        "role": "recruiter",
        "company": "HyperGrowth AI",
        "designation": "Talent Acquisition Lead",
        "website": "https://hypergrowth.io"
    })
    assert res.status_code == 201
    data = res.get_json()
    assert data["isVerified"] is False
    assert data["status"] == "pending"
    recruiter_token = data["token"]
    recruiter_id = data["user"]["id"]

    headers = {"Authorization": f"Bearer {recruiter_token}"}

    # 2. Unverified recruiter attempts to post a job -> BLOCKED
    job_res = client.post("/api/v1/jobs", headers=headers, json={
        "title": "Senior AI Systems Engineer",
        "company": "HyperGrowth AI",
        "description": "Building high-throughput inference engines"
    })
    assert job_res.status_code == 403
    assert "pending administrative verification" in job_res.get_json().get("message", "")

    # 3. Admin logs in and approves the recruiter
    admin_login = client.post("/api/v1/auth/login", json={
        "email": "admin.vance@smarthire.org",
        "password": "password123",
        "role": "admin"
    })
    assert admin_login.status_code == 200
    admin_token = admin_login.get_json()["token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    approve_res = client.post(f"/api/v1/admin/users/{recruiter_id}/approve", headers=admin_headers)
    assert approve_res.status_code == 200
    assert approve_res.get_json()["user"]["isVerified"] is True
    assert approve_res.get_json()["user"]["status"] == "active"

    # 4. Now approved recruiter posts the job -> ALLOWED
    job_res2 = client.post("/api/v1/jobs", headers=headers, json={
        "title": "Senior AI Systems Engineer",
        "company": "HyperGrowth AI",
        "description": "Building high-throughput inference engines"
    })
    assert job_res2.status_code in [200, 201]


def test_college_registration_pending_and_restrictions(client, db):
    """Colleges register with pending verification and are blocked from student placement analytics until approved."""
    email = "tpo.director@california.edu"
    db.users.delete_one({"email": email})

    # 1. Register College Placement Cell
    res = client.post("/api/v1/auth/register", json={
        "name": "Prof. David Miller",
        "email": email,
        "password": "password123",
        "role": "college",
        "collegeName": "California State Tech",
        "universityAffiliation": "CalState System",
        "department": "Career & Placement Bureau",
        "phone": "+1-555-019-8833"
    })
    assert res.status_code == 201
    data = res.get_json()
    assert data["isVerified"] is False
    assert data["status"] == "pending"
    college_token = data["token"]
    college_id = data["user"]["id"]

    headers = {"Authorization": f"Bearer {college_token}"}

    # 2. Unverified college attempts to access placement analytics -> BLOCKED
    analytics_res = client.get(f"/api/v1/colleges/{college_id}/analytics", headers=headers)
    assert analytics_res.status_code == 403
    assert "Institutional verification pending administrator approval" in analytics_res.get_json().get("message", "")


def test_admin_rejection_workflow(client, db):
    """Admin rejection marks user as rejected, suspended, and prevents login."""
    email = "spam.recruiter@fakecorp.com"
    db.users.delete_one({"email": email})

    reg_res = client.post("/api/v1/auth/register", json={
        "name": "Spam Lead",
        "email": email,
        "password": "password123",
        "role": "recruiter",
        "company": "Fake Corp",
        "designation": "Bot"
    })
    user_id = reg_res.get_json()["user"]["id"]

    # Admin login
    admin_login = client.post("/api/v1/auth/login", json={
        "email": "admin.vance@smarthire.org",
        "password": "password123"
    })
    admin_token = admin_login.get_json()["token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Reject user
    rej_res = client.post(f"/api/v1/admin/users/{user_id}/reject", headers=admin_headers, json={
        "reason": "Unverifiable company credentials"
    })
    assert rej_res.status_code == 200
    assert rej_res.get_json()["user"]["status"] == "rejected"
    assert rej_res.get_json()["user"]["isSuspended"] is True

    # User cannot log in anymore
    login_res = client.post("/api/v1/auth/login", json={
        "email": email,
        "password": "password123"
    })
    assert login_res.status_code == 403
    assert "suspended" in login_res.get_json().get("message", "").lower()


def test_password_reset_and_verification_endpoints(client):
    """Verify password reset request and verification resend endpoints return safe responses."""
    # Forgot password
    res1 = client.post("/api/v1/auth/forgot-password", json={
        "email": "alex.rivera@stanford.edu"
    })
    assert res1.status_code == 200
    assert "dispatched" in res1.get_json().get("message", "").lower()

    # Resend verification
    res2 = client.post("/api/v1/auth/resend-verification", json={
        "email": "alex.rivera@stanford.edu"
    })
    assert res2.status_code == 200
    assert "dispatched" in res2.get_json().get("message", "").lower()
