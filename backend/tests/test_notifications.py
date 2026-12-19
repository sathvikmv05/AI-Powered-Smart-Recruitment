"""
Test Suite: Transactional Email & Automated Notification System
Validates email templates, preference enforcement, in-app notifications,
unread counter, mark-as-read, deduplication, and test email delivery.
"""

import pytest
from backend.app import create_app
from backend.database import get_db
from backend.services.email_service import EmailService, render_email_template, is_valid_email
from backend.services.notification_service import (
    notify_user, get_user_preferences, update_user_preferences,
    create_in_app_notification, DEFAULT_PREFERENCES
)


@pytest.fixture
def app():
    app = create_app()
    app.config["TESTING"] = True
    return app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def auth_student(client):
    """Registers and authenticates a test student for notification tests."""
    import time
    ts = int(time.time() * 1000)
    email = f"notif.student_{ts}@test.edu"
    reg_res = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": "Password123!",
        "name": "Jordan Notification Test",
        "role": "student"
    })
    data = reg_res.get_json()
    token = data["token"]
    user_id = data["user"]["id"]
    return {
        "token": token,
        "user_id": user_id,
        "email": email,
        "name": "Jordan Notification Test",
        "headers": {"Authorization": f"Bearer {token}"}
    }


def test_email_validation():
    """Validates email format checking."""
    assert is_valid_email("student@university.edu") is True
    assert is_valid_email("recruiter+team@company.co.uk") is True
    assert is_valid_email("invalid-email") is False
    assert is_valid_email("") is False
    assert is_valid_email(None) is False


def test_email_template_rendering():
    """Verifies all required email templates render without Jinja errors."""
    templates = [
        "welcome.html",
        "profile_completed.html",
        "resume_uploaded.html",
        "resume_analyzed.html",
        "job_recommendation.html",
        "application_received.html",
        "application_status.html",
        "interview_invitation.html",
        "interview_reminder.html",
        "recruiter_new_application.html",
        "admin_event_alert.html"
    ]
    sample_context = {
        "name": "Alex Candidate",
        "role": "student",
        "job_title": "Full Stack Engineer",
        "company": "Anthropic AI",
        "filename": "Alex_Resume_2026.pdf",
        "score": 92,
        "skills": ["Python", "React", "MongoDB"],
        "date": "2026-11-15",
        "time": "10:00 AM",
        "timezone": "PST",
        "meeting_link": "https://meet.google.com/test-room",
        "candidate_name": "Alex Candidate",
        "candidate_email": "alex@candidate.test",
        "event_title": "Recruitment Drive Approved",
        "event_type": "DRIVE_SCHEDULED",
        "message": "Campus Drive confirmed for Fall 2026."
    }

    for tmpl in templates:
        html, text = render_email_template(tmpl, sample_context)
        assert len(html) > 100, f"Template {tmpl} rendered empty HTML"
        assert "Smart Hiring" in html, f"Template {tmpl} missing platform branding"
        assert len(text) > 20, f"Template {tmpl} generated empty plain text"


def test_email_service_unconfigured_honest_reporting(auth_student, monkeypatch):
    """Verifies missing credentials report 'not_configured' and never falsely report delivered."""
    from backend.config import Config
    monkeypatch.setattr(Config, "RESEND_API_KEY", "")
    monkeypatch.setattr(Config, "SMTP_HOST", "")
    monkeypatch.setattr(Config, "SMTP_USER", "")
    monkeypatch.setattr(Config, "SMTP_PASSWORD", "")
    monkeypatch.setattr(Config, "EMAIL_PROVIDER", "auto")

    res = EmailService.send_email_sync(
        recipient_email=auth_student["email"],
        subject="Welcome to VerifiHire AI",
        template_name="welcome.html",
        context={"name": auth_student["name"], "role": "student"},
        recipient_name=auth_student["name"],
        event_type="welcome",
        idempotency_key=f"test_unconf_{auth_student['user_id']}"
    )
    assert res["success"] is False
    assert res["configured"] is False
    assert res["status"] == "not_configured"
    assert res["log_id"] is not None

    from bson import ObjectId
    db = get_db()
    log_doc = db.email_logs.find_one({"_id": ObjectId(res["log_id"])})
    assert log_doc is not None
    assert log_doc["status"] == "not_configured"


def test_email_service_configured_dispatch(auth_student, monkeypatch):
    """Verifies transactional dispatch when a provider is configured."""
    import time
    from backend.config import Config
    monkeypatch.setattr(Config, "RESEND_API_KEY", "re_test_mock_123")
    monkeypatch.setattr(Config, "EMAIL_PROVIDER", "resend")
    monkeypatch.setattr(EmailService, "_dispatch_via_resend", staticmethod(lambda **kw: f"re_{int(time.time())}"))

    res = EmailService.send_email_sync(
        recipient_email=auth_student["email"],
        subject="Welcome to Smart Hiring Platform",
        template_name="welcome.html",
        context={"name": auth_student["name"], "role": "student"},
        recipient_name=auth_student["name"],
        event_type="welcome",
        idempotency_key=f"test_idem_{auth_student['user_id']}"
    )
    assert res["success"] is True
    assert res["status"] == "sent"
    assert res["log_id"] is not None

    # Check delivery log in MongoDB by log_id
    from bson import ObjectId
    db = get_db()
    log_doc = db.email_logs.find_one({"_id": ObjectId(res["log_id"])})
    assert log_doc is not None
    assert log_doc["subject"] == "Welcome to Smart Hiring Platform"


def test_email_deduplication_idempotency(auth_student, monkeypatch):
    """Verifies that duplicate email requests with the same idempotency key are suppressed."""
    import time
    from backend.config import Config
    monkeypatch.setattr(Config, "RESEND_API_KEY", "re_test_mock_123")
    monkeypatch.setattr(Config, "EMAIL_PROVIDER", "resend")
    monkeypatch.setattr(EmailService, "_dispatch_via_resend", staticmethod(lambda **kw: f"re_{int(time.time())}"))

    key = f"unique_key_{auth_student['user_id']}_123"
    res1 = EmailService.send_email_sync(
        recipient_email=auth_student["email"],
        subject="Deduplication Test 1",
        template_name="welcome.html",
        context={"name": auth_student["name"]},
        idempotency_key=key
    )
    assert res1["success"] is True

    # Immediate second call with identical idempotency key
    res2 = EmailService.send_email_sync(
        recipient_email=auth_student["email"],
        subject="Deduplication Test 2",
        template_name="welcome.html",
        context={"name": auth_student["name"]},
        idempotency_key=key
    )
    assert res2["success"] is True
    assert res2["status"] == "duplicate_suppressed"


def test_notification_preferences_flow(client, auth_student):
    """Verifies reading and updating notification preferences."""
    # 1. GET preferences
    get_res = client.get("/api/v1/notifications/preferences", headers=auth_student["headers"])
    assert get_res.status_code == 200
    prefs = get_res.get_json()["preferences"]
    assert prefs["application_updates"] is True

    # 2. PUT preferences: toggle job_recommendations to False
    put_res = client.put("/api/v1/notifications/preferences", headers=auth_student["headers"], json={
        "preferences": {
            "job_recommendations": False,
            "weekly_digest": True
        }
    })
    assert put_res.status_code == 200
    updated_prefs = put_res.get_json()["preferences"]
    assert updated_prefs["job_recommendations"] is False
    assert updated_prefs["weekly_digest"] is True

    # 3. Test that notify_user skips email when preference is disabled
    notif_res = notify_user(
        user_id=auth_student["user_id"],
        event_type="job_recommendation",
        recipient_email=auth_student["email"],
        recipient_name=auth_student["name"],
        context={"name": auth_student["name"], "jobs": []}
    )
    assert notif_res["email_status"] == "opted_out"
    assert notif_res["in_app_created"] is True


def test_in_app_notification_lifecycle(client, auth_student):
    """Verifies creating, listing, unread counting, marking read, and deleting notifications."""
    user_id = auth_student["user_id"]
    headers = auth_student["headers"]

    # 1. Create two in-app notifications
    n1 = create_in_app_notification(user_id, "Shortlisted!", "You were shortlisted by Stripe.", "shortlisted", "app_1")
    n2 = create_in_app_notification(user_id, "Interview Scheduled", "Interview on Nov 10.", "interview_scheduled", "app_1")

    # 2. Check unread count
    count_res = client.get("/api/v1/notifications/unread-count", headers=headers)
    assert count_res.status_code == 200
    count_data = count_res.get_json()
    assert count_data["unread_count"] >= 2

    # 3. Fetch notifications list
    list_res = client.get("/api/v1/notifications", headers=headers)
    assert list_res.status_code == 200
    items = list_res.get_json()["notifications"]
    assert len(items) >= 2

    # 4. Mark single notification as read
    notif_id = n1["id"]
    read_res = client.put(f"/api/v1/notifications/{notif_id}/read", headers=headers)
    assert read_res.status_code == 200

    # 5. Mark all as read
    all_read_res = client.put("/api/v1/notifications/read-all", headers=headers)
    assert all_read_res.status_code == 200

    # 6. Verify unread count is now 0
    count_res2 = client.get("/api/v1/notifications/unread-count", headers=headers)
    assert count_res2.get_json()["unread_count"] == 0

    # 7. Delete notification
    del_res = client.delete(f"/api/v1/notifications/{notif_id}", headers=headers)
    assert del_res.status_code == 200


def test_test_email_endpoint(client, auth_student, monkeypatch):
    """Verifies the test-email verification endpoint both when unconfigured and configured."""
    from backend.config import Config
    import time

    # 1. Unconfigured returns success=False, status=not_configured
    monkeypatch.setattr(Config, "RESEND_API_KEY", "")
    monkeypatch.setattr(Config, "SMTP_HOST", "")
    monkeypatch.setattr(Config, "EMAIL_PROVIDER", "auto")
    unconf = client.post("/api/v1/notifications/test-email", headers=auth_student["headers"], json={
        "email": auth_student["email"],
        "name": auth_student["name"]
    })
    assert unconf.status_code == 200
    assert unconf.get_json()["success"] is False
    assert unconf.get_json()["status"] == "not_configured"

    # 2. Configured returns success=True, status=sent
    monkeypatch.setattr(Config, "RESEND_API_KEY", "re_test_mock_123")
    monkeypatch.setattr(Config, "EMAIL_PROVIDER", "resend")
    monkeypatch.setattr(EmailService, "_dispatch_via_resend", staticmethod(lambda **kw: f"re_{int(time.time())}"))
    res = client.post("/api/v1/notifications/test-email", headers=auth_student["headers"], json={
        "email": auth_student["email"],
        "name": auth_student["name"]
    })
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert data["status"] == "sent"
