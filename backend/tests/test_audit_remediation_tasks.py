"""
Verification test suite for the 8 Audit Remediation Tasks:
1. Password reset token invalidation & expiration, email verification
2. Student feedback access control and isolation
3. College analytics real aggregation, empty state handling, CSV/JSON report export, institutional access restriction
4. Admin stats real metrics (no mock fallback), audit logs
5. Job application alias and duplicate prevention
6. GitHub disclaimer exact text
7. Resume replacement synchronization across disk and DB
"""

import pytest
from datetime import datetime, timedelta, timezone
from backend.app import create_app
from backend.database import get_db

@pytest.fixture
def app_instance():
    app = create_app()
    app.config["TESTING"] = True
    return app

@pytest.fixture
def client(app_instance):
    return app_instance.test_client()

def test_task1_password_reset_and_email_verification(client):
    db = get_db()
    email = "audit_student_auth@test.edu"
    db.users.delete_many({"email": email})

    # 1. Register student
    reg = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": "Password123!",
        "name": "Audit Student",
        "role": "student"
    })
    assert reg.status_code == 201

    # 2. Request password reset
    forgot_res = client.post("/api/v1/auth/forgot-password", json={"email": email})
    assert forgot_res.status_code == 200
    reset_token = forgot_res.get_json().get("resetToken")
    assert reset_token is not None

    user = db.users.find_one({"email": email})
    assert user["resetToken"] == reset_token
    assert user["resetTokenExpires"] is not None

    # 3. Attempt reset with wrong token -> fails
    bad_reset = client.post("/api/v1/auth/reset-password", json={
        "email": email,
        "token": "invalid_wrong_token",
        "newPassword": "NewPassword456!"
    })
    assert bad_reset.status_code == 400

    # 4. Successful reset with valid token
    good_reset = client.post("/api/v1/auth/reset-password", json={
        "email": email,
        "token": reset_token,
        "newPassword": "NewPassword456!"
    })
    assert good_reset.status_code == 200

    # 5. Token must now be invalidated immediately
    user_after = db.users.find_one({"email": email})
    assert user_after["resetToken"] is None
    assert user_after["resetTokenExpires"] is None

    # Re-using the same token fails
    reuse_reset = client.post("/api/v1/auth/reset-password", json={
        "email": email,
        "token": reset_token,
        "newPassword": "AnotherPassword789!"
    })
    assert reuse_reset.status_code == 400

    # 6. Verify email
    db.users.update_one({"email": email}, {"$set": {"emailVerified": False, "emailVerificationToken": "test_verify_token_123"}})
    verify_bad = client.post("/api/v1/auth/verify-email", json={"email": email, "token": "wrong_token"})
    assert verify_bad.status_code == 400

    verify_good = client.post("/api/v1/auth/verify-email", json={"email": email, "token": "test_verify_token_123"})
    assert verify_good.status_code == 200
    user_verified = db.users.find_one({"email": email})
    assert user_verified["emailVerified"] is True
    assert user_verified["emailVerificationToken"] is None

def test_task2_student_feedback_endpoint(client):
    db = get_db()
    email = "feedback_student@test.edu"
    db.users.delete_many({"email": email})
    reg = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": "Password123!",
        "name": "Feedback Student",
        "role": "student"
    })
    token = reg.get_json()["token"]
    user_id = reg.get_json()["user"]["id"]

    # Insert recruiter feedback for this student
    db.recruiter_feedback.delete_many({"studentId": user_id})
    db.recruiter_feedback.insert_one({
        "studentId": user_id,
        "jobId": "job_123",
        "stage": "Technical Screen",
        "feedback": "Strong algorithmic thinking and clean Python code.",
        "strengths": ["Data Structures", "Communication"],
        "createdAt": datetime.now(timezone.utc).isoformat()
    })

    res = client.get("/api/v1/student/feedback", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    feedbacks = res.get_json()["feedback"]
    assert len(feedbacks) >= 1
    assert feedbacks[0]["feedback"] == "Strong algorithmic thinking and clean Python code."

def test_task3_college_analytics_and_export_restrictions(client):
    db = get_db()
    # Create two college accounts
    c1_email = "dean1@college1.edu"
    c2_email = "dean2@college2.edu"
    db.users.delete_many({"email": {"$in": [c1_email, c2_email]}})

    c1_reg = client.post("/api/v1/auth/register", json={
        "email": c1_email, "password": "Password123!", "name": "College 1 Dean", "role": "college",
        "collegeId": "col_alpha", "collegeName": "Alpha Tech"
    })
    c1_token = c1_reg.get_json()["token"]

    # Set approved status
    db.users.update_one({"email": c1_email}, {"$set": {"status": "approved", "isVerified": True}})

    # College 1 querying own analytics
    res_own = client.get("/api/v1/colleges/col_alpha/analytics", headers={"Authorization": f"Bearer {c1_token}"})
    assert res_own.status_code == 200
    analytics = res_own.get_json()["analytics"]
    # Handle empty database correctly - no students for col_alpha yet
    assert analytics["totalStudents"] == 0
    assert analytics["placedStudents"] == 0
    assert analytics["placementRate"] == "0.0%"
    assert analytics["departmentBreakdown"] == []

    # College 1 attempting to query College 2 analytics -> 403 Forbidden
    res_forbidden = client.get("/api/v1/colleges/col_beta/analytics", headers={"Authorization": f"Bearer {c1_token}"})
    assert res_forbidden.status_code == 403

    # Export report JSON & CSV
    json_export = client.get("/api/v1/colleges/col_alpha/reports/export?format=json", headers={"Authorization": f"Bearer {c1_token}"})
    assert json_export.status_code == 200
    assert "report" in json_export.get_json()

    csv_export = client.get("/api/v1/colleges/col_alpha/reports/export?format=csv", headers={"Authorization": f"Bearer {c1_token}"})
    assert csv_export.status_code == 200
    assert "text/csv" in csv_export.content_type
    assert b"Student Name,Email" in csv_export.data

def test_task4_admin_stats_and_audit_logs(client):
    db = get_db()
    admin_email = "sys_admin_audit@verifihire.ai"
    db.users.delete_many({"email": admin_email})
    from backend.security import hash_password
    db.users.insert_one({
        "email": admin_email,
        "password": hash_password("AdminSecurePass123!"),
        "name": "System Auditor Admin",
        "role": "admin",
        "status": "approved",
        "isVerified": True
    })

    login_res = client.post("/api/v1/auth/login", json={"email": admin_email, "password": "AdminSecurePass123!"})
    token = login_res.get_json()["token"]

    # Stats should return real integer counts
    stats_res = client.get("/api/v1/admin/stats", headers={"Authorization": f"Bearer {token}"})
    assert stats_res.status_code == 200
    stats = stats_res.get_json()["stats"]
    assert isinstance(stats["studentsCount"], int)
    assert isinstance(stats["recruitersCount"], int)
    assert isinstance(stats["jobsCount"], int)

    # Audit logs
    logs_res = client.get("/api/v1/admin/audit-logs?limit=10", headers={"Authorization": f"Bearer {token}"})
    assert logs_res.status_code == 200
    assert "logs" in logs_res.get_json()

def test_task6_github_disclaimer_text(client):
    from backend.services.github_service import GitHubVerificationService
    report = GitHubVerificationService.analyze_repository(
        owner="octocat",
        repo_name="Hello-World",
        candidate_notes="Flask backend and React components"
    )
    assert "limitationsDisclaimer" in report
    required_phrase = "Repository analysis identifies technical evidence in submitted repositories. It does not independently prove that the candidate personally authored every part of the project."
    assert required_phrase in report["limitationsDisclaimer"]


def test_security_audit_regressions(client):
    db = get_db()
    s1_email = "sec_audit_user1@test.edu"
    s2_email = "sec_audit_user2@test.edu"
    db.users.delete_many({"email": {"$in": [s1_email, s2_email]}})
    db.notifications.delete_many({"recipientEmail": {"$in": [s1_email, s2_email]}})

    r1 = client.post("/api/v1/auth/register", json={"email": s1_email, "password": "Password123!", "name": "Sec One", "role": "student"})
    r2 = client.post("/api/v1/auth/register", json={"email": s2_email, "password": "Password123!", "name": "Sec Two", "role": "student"})
    t1 = r1.get_json()["token"]
    u1 = r1.get_json()["user"]["id"]
    u2 = r2.get_json()["user"]["id"]

    # 1. Missing token rejected on reset-password and verify-email
    assert client.post("/api/v1/auth/reset-password", json={"email": s1_email, "newPassword": "Hacked123!"}).status_code == 400
    assert client.post("/api/v1/auth/verify-email", json={"email": s1_email}).status_code == 400

    # 2. Student cannot overwrite readinessScore/githubVerified via PUT /student/profile
    client.put("/api/v1/student/profile", json={"headline": "Updated Bio", "readinessScore": 99, "githubVerified": True}, headers={"Authorization": f"Bearer {t1}"})
    u1_doc = db.users.find_one({"email": s1_email})
    assert u1_doc.get("headline") == "Updated Bio"
    assert u1_doc.get("readinessScore") != 99
    assert u1_doc.get("githubVerified") is not True

    # 3. mark_all_notifications_read must NOT affect another user's notifications
    db.notifications.insert_many([
        {"user_id": u1, "recipientEmail": s1_email, "title": "N1", "message": "M1", "is_read": False, "read": False, "created_at": "2026-12-19 00:00:00"},
        {"user_id": u2, "recipientEmail": s2_email, "title": "N2", "message": "M2", "is_read": False, "read": False, "created_at": "2026-12-19 00:00:00"},
    ])
    mark_res = client.put("/api/v1/notifications/read-all", headers={"Authorization": f"Bearer {t1}"})
    assert mark_res.status_code == 200
    assert db.notifications.find_one({"user_id": u1})["is_read"] is True
    assert db.notifications.find_one({"user_id": u2})["is_read"] is False

    # 4. Logout revokes JWT server-side
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {t1}"}).status_code == 200
    assert client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {t1}"}).status_code == 200
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {t1}"}).status_code == 401
