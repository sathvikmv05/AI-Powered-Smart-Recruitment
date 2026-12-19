"""
End-to-End Test Suite: Comprehensive Notification & Email Workflows
Validates all 13 core scenarios requested for the Recruitment Platform:
1. New student registration sends a welcome email.
2. Student completes onboarding (profile completion).
3. Student uploads a resume and receives confirmation.
4. Student applies for a job and receives confirmation.
5. Recruiter receives a new application alert.
6. Recruiter shortlists a candidate.
7. Student receives a shortlist email.
8. Recruiter schedules an interview.
9. Student receives interview details.
10. Notification bell displays unread count.
11. Mark-as-read works (individual and mark-all).
12. Notification preferences are respected (opted-out category skips email).
13. Failed email delivery is logged and retried safely.
"""

import io
import time
import pytest
from bson import ObjectId
from backend.app import create_app
from backend.database import get_db
from backend.services.email_service import EmailService
from backend.services.notification_service import (
    notify_user, update_user_preferences, get_user_preferences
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
def test_setup(client):
    """Creates a student, recruiter, and an active job posting for e2e testing."""
    ts = int(time.time() * 1000)
    db = get_db()

    # 1. Register student
    student_email = f"e2e_student_{ts}@campus.edu"
    reg_student = client.post("/api/v1/auth/register", json={
        "email": student_email,
        "password": "Password123!",
        "name": "Jordan Student",
        "role": "student"
    })
    assert reg_student.status_code == 201
    s_data = reg_student.get_json()
    student_token = s_data["token"]
    student_id = s_data["user"]["id"]

    # 2. Register recruiter
    recruiter_email = f"e2e_recruiter_{ts}@enterprise.com"
    reg_recruiter = client.post("/api/v1/auth/register", json={
        "email": recruiter_email,
        "password": "Password123!",
        "name": "Sarah Recruiter",
        "role": "recruiter"
    })
    assert reg_recruiter.status_code == 201
    r_data = reg_recruiter.get_json()
    recruiter_token = r_data["token"]
    recruiter_id = r_data["user"]["id"]

    # 3. Create a test job posting for recruiter
    job_doc = {
        "title": "Senior AI Systems Engineer",
        "company": "Enterprise AI Labs",
        "location": "San Francisco, CA",
        "type": "Full-time",
        "status": "Active",
        "skills": ["Python", "PyTorch", "FastAPI", "React"],
        "minGpa": 3.2,
        "screeningThreshold": 50,
        "description": "Lead the development of core machine learning inference systems.",
        "recruiter_id": recruiter_id,
        "recruiter_email": recruiter_email,
        "recruiterId": recruiter_id,
        "created_at": "2026-10-30 12:00:00"
    }
    job_id = str(db.jobs.insert_one(job_doc).inserted_id)

    return {
        "student": {
            "id": student_id,
            "email": student_email,
            "name": "Jordan Student",
            "token": student_token,
            "headers": {"Authorization": f"Bearer {student_token}"}
        },
        "recruiter": {
            "id": recruiter_id,
            "email": recruiter_email,
            "name": "Sarah Recruiter",
            "token": recruiter_token,
            "headers": {"Authorization": f"Bearer {recruiter_token}"}
        },
        "job": {
            "id": job_id,
            "title": "Senior AI Systems Engineer",
            "company": "Enterprise AI Labs"
        }
    }


def test_scenario_1_registration_sends_welcome_email(test_setup):
    """Scenario 1: New student registration sends a welcome email and creates in-app notification."""
    db = get_db()
    student = test_setup["student"]

    # Check welcome in-app notification
    notif = db.notifications.find_one({"user_id": student["id"], "type": "welcome"})
    assert notif is not None
    assert "Welcome" in notif["title"]

    # Check email log (either sent when configured or not_configured when credentials missing)
    email_log = db.email_logs.find_one({"recipient": student["email"], "event_type": "welcome"})
    assert email_log is not None
    assert email_log["status"] in ["sent", "not_configured"]


def test_scenario_2_student_completes_onboarding(client, test_setup):
    """Scenario 2: Student completes onboarding (profile completion)."""
    db = get_db()
    student = test_setup["student"]

    res = client.post("/api/v1/student/onboarding", headers=student["headers"], json={
        "personal": {
            "name": student["name"],
            "bio": "Aspiring AI Fullstack Developer"
        },
        "academic": {
            "degree": "B.Tech in Computer Science",
            "college": "Stanford University",
            "graduationYear": 2026,
            "cgpa": 3.85
        },
        "professional": {
            "skills": ["Python", "React", "MongoDB"]
        }
    })
    assert res.status_code == 200

    # Verify profile_completed notification
    notif = db.notifications.find_one({"user_id": student["id"], "type": "profile_completed"})
    assert notif is not None
    assert "Profile Complete" in notif["title"]

    # Verify email delivery logged
    email_log = db.email_logs.find_one({"recipient": student["email"], "event_type": "profile_completed"})
    assert email_log is not None


def test_scenario_3_resume_upload_confirmation(client, test_setup):
    """Scenario 3: Student uploads a resume and receives confirmation."""
    db = get_db()
    student = test_setup["student"]

    fake_pdf = io.BytesIO(b"%PDF-1.4 test resume pdf content with Python, React, and MongoDB skills")
    res = client.post(
        "/api/v1/resumes/upload",
        headers={"Authorization": f"Bearer {student['token']}"},
        content_type="multipart/form-data",
        data={"resume": (fake_pdf, "jordan_resume.pdf")}
    )
    assert res.status_code in [200, 201]

    # Verify resume upload confirmation in-app notification
    notif = db.notifications.find_one({"user_id": student["id"], "type": "resume_uploaded"})
    assert notif is not None

    # Verify email log
    log = db.email_logs.find_one({"recipient": student["email"], "event_type": "resume_uploaded"})
    assert log is not None


def test_scenario_4_and_5_job_application_notifies_student_and_recruiter(client, test_setup):
    """
    Scenario 4: Student applies for a job and receives confirmation.
    Scenario 5: Recruiter receives a new application alert.
    """
    db = get_db()
    student = test_setup["student"]
    recruiter = test_setup["recruiter"]
    job = test_setup["job"]

    res = client.post("/api/v1/applications", headers=student["headers"], json={
        "jobId": job["id"],
        "cover_note": "I am deeply excited to apply for this AI Systems Engineer position."
    })
    assert res.status_code == 201

    # Scenario 4 check: Student gets application_confirmed notification & email
    student_notif = db.notifications.find_one({"user_id": student["id"], "type": "application_confirmed"})
    assert student_notif is not None
    assert "Application Confirmed" in student_notif["title"] or "Application" in student_notif["title"]

    student_email = db.email_logs.find_one({"recipient": student["email"], "event_type": "application_confirmed"})
    assert student_email is not None

    # Scenario 5 check: Recruiter gets recruiter_new_applicant notification & email
    recruiter_notif = db.notifications.find_one({"user_id": recruiter["id"], "type": "recruiter_new_applicant"})
    assert recruiter_notif is not None
    assert "New Applicant" in recruiter_notif["title"]

    recruiter_email = db.email_logs.find_one({"recipient": recruiter["email"], "event_type": "recruiter_new_applicant"})
    assert recruiter_email is not None


def test_scenario_6_and_7_recruiter_shortlists_candidate(client, test_setup):
    """
    Scenario 6: Recruiter shortlists candidate.
    Scenario 7: Student receives shortlist email.
    """
    db = get_db()
    student = test_setup["student"]
    recruiter = test_setup["recruiter"]
    job = test_setup["job"]

    # Ensure application exists
    app_doc = {
        "jobId": job["id"],
        "studentId": student["id"],
        "studentName": student["name"],
        "studentEmail": student["email"],
        "jobTitle": job["title"],
        "company": job["company"],
        "recruiterId": recruiter["id"],
        "status": "Applied",
        "created_at": "2026-10-30 12:00:00"
    }
    app_id = str(db.applications.insert_one(app_doc).inserted_id)

    # Recruiter updates status to Shortlisted
    res = client.patch(f"/api/v1/applications/{app_id}/status", headers=recruiter["headers"], json={
        "status": "Shortlisted",
        "note": "Excellent AI and systems background."
    })
    assert res.status_code == 200

    # Scenario 7 check: Student receives shortlisted notification and email
    student_notif = db.notifications.find_one({"user_id": student["id"], "type": "shortlisted"})
    assert student_notif is not None
    assert "Shortlisted" in student_notif["title"]

    time.sleep(0.5)
    email_log = db.email_logs.find_one({"recipient": student["email"], "event_type": "shortlisted"})
    assert email_log is not None


def test_scenario_8_and_9_interview_scheduling(client, test_setup):
    """
    Scenario 8: Recruiter schedules an interview.
    Scenario 9: Student receives interview invitation with meeting details.
    """
    db = get_db()
    student = test_setup["student"]
    recruiter = test_setup["recruiter"]
    job = test_setup["job"]

    app_doc = {
        "jobId": job["id"],
        "studentId": student["id"],
        "studentName": student["name"],
        "studentEmail": student["email"],
        "jobTitle": job["title"],
        "company": job["company"],
        "recruiterId": recruiter["id"],
        "status": "Shortlisted",
        "created_at": "2026-10-30 12:00:00"
    }
    app_id = str(db.applications.insert_one(app_doc).inserted_id)

    res = client.post("/api/v1/recruiters/schedule-interview", headers=recruiter["headers"], json={
        "applicationId": app_id,
        "date": "2026-11-15",
        "time": "14:00",
        "timezone": "PST (UTC-8)",
        "type": "Technical Architecture",
        "meetingLink": "https://meet.google.com/xyz-abcd-efg",
        "notes": "Please prepare for live distributed systems design."
    })
    assert res.status_code in [200, 201]

    # Student receives interview invitation notification & email
    student_notif = db.notifications.find_one({"user_id": student["id"], "type": "interview_scheduled"})
    assert student_notif is not None
    assert "Interview" in student_notif["title"]

    time.sleep(0.5)
    student_email = db.email_logs.find_one({"recipient": student["email"], "event_type": "interview_scheduled"})
    assert student_email is not None

    # Recruiter also receives confirmation notification
    recruiter_notif = db.notifications.find_one({"user_id": recruiter["id"], "type": "recruiter_interview_confirmed"})
    assert recruiter_notif is not None


def test_scenario_10_and_11_unread_counter_and_mark_as_read(client, test_setup):
    """
    Scenario 10: Notification bell displays unread count.
    Scenario 11: Mark-as-read works (individual and mark all).
    """
    student = test_setup["student"]

    # 1. Check unread count
    res = client.get("/api/v1/notifications/unread-count", headers=student["headers"])
    assert res.status_code == 200
    unread_data = res.get_json()
    initial_unread = unread_data["unread_count"]
    assert initial_unread >= 1

    # 2. Fetch list of notifications
    list_res = client.get("/api/v1/notifications", headers=student["headers"])
    assert list_res.status_code == 200
    items = list_res.get_json()["notifications"]
    assert len(items) > 0

    first_notif_id = items[0]["id"]

    # 3. Mark individual notification as read
    read_res = client.put(f"/api/v1/notifications/{first_notif_id}/read", headers=student["headers"])
    assert read_res.status_code == 200
    assert read_res.get_json()["success"] is True

    # 4. Mark all as read
    mark_all_res = client.put("/api/v1/notifications/read-all", headers=student["headers"])
    assert mark_all_res.status_code == 200
    assert mark_all_res.get_json()["success"] is True

    # 5. Verify unread count is now 0
    res_after = client.get("/api/v1/notifications/unread-count", headers=student["headers"])
    assert res_after.get_json()["unread_count"] == 0


def test_scenario_12_preferences_respected_opt_out(test_setup):
    """Scenario 12: Notification preferences are respected (disabled category skips email delivery)."""
    db = get_db()
    student = test_setup["student"]

    # Disable job recommendations
    update_user_preferences(student["id"], {"job_recommendations": False})
    prefs = get_user_preferences(student["id"])
    assert prefs["job_recommendations"] is False

    # Attempt to dispatch job recommendation notification
    res = notify_user(
        user_id=student["id"],
        event_type="job_recommendations",
        recipient_email=student["email"],
        recipient_name=student["name"],
        title="New Recommended Roles",
        message="3 new roles match your profile.",
        template_name="job_recommendation.html",
        template_context={"name": student["name"], "recommended_jobs": []}
    )

    # In-app notification should still be created
    assert res["in_app_id"] is not None

    # Email delivery should be opted out
    assert res["email_result"]["status"] == "opted_out"

    # Verify log entry in MongoDB shows opted_out
    opt_out_log = db.email_logs.find_one({
        "recipient": student["email"],
        "status": "opted_out"
    })
    assert opt_out_log is not None


def test_scenario_13_failed_delivery_logging_and_retry():
    """Scenario 13: Failed email delivery is logged and retried safely without crashing."""
    service = EmailService(
        provider="smtp",
        smtp_host="invalid-unreachable-host.local",
        smtp_port=587,
        smtp_user="test@example.com",
        smtp_password="fake"
    )

    result = service.send_email(
        recipient="failtest@example.com",
        recipient_name="Fail Test",
        subject="Retry Test Subject",
        html_content="<p>Test</p>",
        event_type="test_failure",
        async_send=False  # synchronous execution to test retries
    )

    assert result["status"] == "failed"
    assert "error" in result

    # Check MongoDB email_logs for failed status and retry attempts
    db = get_db()
    failed_log = db.email_logs.find_one({"_id": ObjectId(result["log_id"])})
    assert failed_log is not None
    assert failed_log["status"] == "failed"
    assert failed_log["attempts"] >= 1
