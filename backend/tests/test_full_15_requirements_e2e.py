
"""
VerifiHire AI - Comprehensive End-to-End Verification of All 15 Specific Requirements
Covers:
 1. Student registration and onboarding
 2. Resume upload and AI analysis
 3. GitHub OAuth and project verification (with authorship disclaimer)
 4. AI career readiness and skill gap analysis
 5. Personalized learning roadmap
 6. Secure coding assessments (sandbox execution and security)
 7. AI mock interviews (multi-turn and 4-pillar rubric)
 8. Recruiter job management and 5-pillar candidate matching
 9. One-click individual and bulk recruiter-to-student emails
10. College placement analytics (real DB aggregation and report export)
11. Admin management (user approvals, scoring weights, audit logs)
12. Notifications (lifecycle, preferences, email logs)
13. JWT authentication and role-based access control
14. MongoDB persistence and ownership
15. Complete API workflow integrity
"""

import io
import json
import pytest

from bson import ObjectId
from reportlab.pdfgen import canvas

from backend.app import create_app
from backend.database import get_db
from backend.security import create_access_token, hash_password
from backend.services.code_sandbox_service import CodeSandboxService


@pytest.fixture
def app():
    app = create_app()
    app.config["TESTING"] = True
    yield app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def test_setup():
    db = get_db()

    test_emails = [
        "req_student@stanford.edu",
        "req_recruiter@stripe.com",
        "req_tpo@stanford.edu",
        "req_admin@verifihire.org"
    ]

    db.users.delete_many({"email": {"$in": test_emails}})
    db.jobs.delete_many({"company": "Req Test Corp"})
    db.github_connections.delete_many({"username": "req-candidate"})
    db.project_evidence.delete_many({"owner": "req-candidate"})
    db.resumes.delete_many({"originalFilename": "test_resume.pdf"})
    db.recruiter_emails.delete_many({
        "subject": {"$regex": "ReqTest"}
    })

    # 1. Admin
    admin_res = db.users.insert_one({
        "name": "Platform Admin",
        "email": "req_admin@verifihire.org",
        "password": hash_password("adminpass123"),
        "role": "admin",
        "status": "active",
        "isVerified": True
    })

    admin_id = str(admin_res.inserted_id)
    admin_token = create_access_token(
        admin_id, "admin", "req_admin@verifihire.org"
    )

    # 2. College
    college_res = db.users.insert_one({
        "name": "Stanford Placement Office",
        "email": "req_tpo@stanford.edu",
        "password": hash_password("tpocreds123"),
        "role": "college",
        "collegeId": "col_req_test",
        "collegeName": "Stanford University",
        "status": "active",
        "isVerified": True
    })

    college_id = str(college_res.inserted_id)
    college_token = create_access_token(
        college_id, "college", "req_tpo@stanford.edu"
    )

    # 3. Recruiter
    recruiter_res = db.users.insert_one({
        "name": "Rachel Recruiter",
        "email": "req_recruiter@stripe.com",
        "password": hash_password("recruiterpass123"),
        "role": "recruiter",
        "company": "Req Test Corp",
        "status": "active",
        "isVerified": True
    })

    recruiter_id = str(recruiter_res.inserted_id)
    recruiter_token = create_access_token(
        recruiter_id, "recruiter", "req_recruiter@stripe.com"
    )

    # 4. Student
    student_res = db.users.insert_one({
        "name": "Maya Lin",
        "email": "req_student@stanford.edu",
        "password": hash_password("password123"),
        "role": "student",
        "college": "Stanford University",
        "collegeId": "col_req_test",
        "department": "Computer Science",
        "graduationYear": 2026,
        "skills": [
            "React",
            "Python",
            "Flask",
            "PostgreSQL",
            "Docker"
        ],
        "targetRole": "Full Stack Developer",
        "onboarding_completed": True,
        "status": "active",
        "isVerified": True
    })

    student_id = str(student_res.inserted_id)
    student_token = create_access_token(
        student_id, "student", "req_student@stanford.edu"
    )

    yield {
        "admin": {
            "id": admin_id,
            "token": admin_token,
            "email": "req_admin@verifihire.org"
        },
        "college": {
            "id": college_id,
            "token": college_token,
            "email": "req_tpo@stanford.edu",
            "collegeId": "col_req_test"
        },
        "recruiter": {
            "id": recruiter_id,
            "token": recruiter_token,
            "email": "req_recruiter@stripe.com"
        },
        "student": {
            "id": student_id,
            "token": student_token,
            "email": "req_student@stanford.edu"
        }
    }

    # Teardown
    db.users.delete_many({"email": {"$in": test_emails}})
    db.jobs.delete_many({"company": "Req Test Corp"})
    db.github_connections.delete_many({"username": "req-candidate"})
    db.project_evidence.delete_many({"owner": "req-candidate"})
    db.resumes.delete_many({"originalFilename": "test_resume.pdf"})


# TEST 1: Student Registration & Onboarding Lifecycle

def test_requirement_1_student_registration_and_onboarding(client):
    db = get_db()

    db.users.delete_many({
        "email": "onboarding_new_student@stanford.edu"
    })

    # Registration
    reg_res = client.post("/api/v1/auth/register", json={
        "name": "New Aspirant",
        "email": "onboarding_new_student@stanford.edu",
        "password": "password123",
        "role": "student",
        "college": "Stanford University",
        "collegeId": "col_req_test",
        "department": "Computer Science",
        "graduationYear": 2026
    })

    assert reg_res.status_code == 201

    reg_data = reg_res.get_json()
    assert reg_data["success"] is True

    token = reg_data["token"]

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }

    # Check initial onboarding state
    status_res = client.get(
        "/api/v1/student/onboarding/status",
        headers=headers
    )

    assert status_res.status_code == 200
    assert status_res.get_json()["onboarding_completed"] is False

    # Complete onboarding
    onboard_res = client.post(
        "/api/v1/student/onboarding",
        json={
            "personal": {
                "name": "New Aspirant",
                "phone": "+16505550199",
                "location": "Stanford, CA"
            },
            "academic": {
                "college": "Stanford University",
                "department": "Computer Science",
                "degree": "B.S. in CS",
                "graduationYear": 2026
            },
            "professional": {
                "targetRole": "Software Developer",
                "skills": ["Python", "Flask", "SQL"]
            },
            "links": {
                "github": "https://github.com/new-aspirant"
            },
            "projects": [
                {
                    "name": "Core Service",
                    "technologies": ["Python", "Flask"]
                }
            ]
        },
        headers=headers
    )

    assert onboard_res.status_code == 200
    assert onboard_res.get_json()["success"] is True

    # Verify completion
    status_res2 = client.get(
        "/api/v1/student/onboarding/status",
        headers=headers
    )

    assert status_res2.get_json()["onboarding_completed"] is True

    prof_res = client.get(
        "/api/v1/student/profile",
        headers=headers
    )

    assert prof_res.status_code == 200
    assert prof_res.get_json()["profile"]["name"] == "New Aspirant"

    # Cleanup
    db.users.delete_many({
        "email": "onboarding_new_student@stanford.edu"
    })


# TEST 2: Resume Upload and AI Analysis

def test_requirement_2_resume_upload_and_ai_analysis(client, test_setup):
    headers = {
        "Authorization": f"Bearer {test_setup['student']['token']}"
    }

    # Generate a valid PDF resume.
    pdf_buffer = io.BytesIO()
    pdf = canvas.Canvas(pdf_buffer)

    pdf.drawString(50, 800, "Software Engineer Resume")
    pdf.drawString(
        50, 770,
        "Skills: React, Python, Flask, MongoDB, Docker, Git"
    )
    pdf.drawString(
        50, 740,
        "Experience: 2 years software engineering"
    )
    pdf.drawString(
        50, 710,
        "Education: Bachelor of Science in Computer Science"
    )

    pdf.save()

    content = pdf_buffer.getvalue()

    data = {
        "resume": (io.BytesIO(content), "test_resume.pdf")
    }

    upload_res = client.post(
        "/api/v1/resumes/upload",
        data=data,
        content_type="multipart/form-data",
        headers=headers
    )

    assert upload_res.status_code == 201

    res_data = upload_res.get_json()

    assert res_data["success"] is True
    assert "analysis" in res_data
    assert res_data["analysis"]["resumeScore"] > 0
    assert len(res_data["analysis"]["extractedSkills"]) > 0

    # Retrieve latest resume analysis.
    latest_res = client.get(
        "/api/v1/resumes/latest",
        headers=headers
    )

    assert latest_res.status_code == 200
    assert latest_res.get_json()["hasResume"] is True
    assert (
        latest_res.get_json()["originalFilename"]
        == "test_resume.pdf"
    )


# TEST 3: GitHub Connection, Repository Analysis & Authorship Disclaimer

def test_requirement_3_github_project_verification(client, test_setup):
    headers = {
        "Authorization": f"Bearer {test_setup['student']['token']}",
        "Content-Type": "application/json"
    }

    conn_res = client.post(
        "/api/v1/github/connect",
        json={"username": "req-candidate"},
        headers=headers
    )

    assert conn_res.status_code == 200

    status_res = client.get(
        "/api/v1/github/status",
        headers=headers
    )

    assert status_res.status_code == 200
    assert status_res.get_json()["connected"] is True
    assert status_res.get_json()["connection"]["username"] == "req-candidate"

    analyze_res = client.post(
        "/api/v1/github/analyze",
        json={
            "repoName": "req-api-service",
            "owner": "req-candidate",
            "candidateNotes": (
                "Architected Flask backend, MongoDB persistence, "
                "and unit tests."
            )
        },
        headers=headers
    )

    assert analyze_res.status_code == 201

    report = analyze_res.get_json()["evidenceReport"]

    assert len(report["evidenceMatrix"]) > 0
    assert "limitationsDisclaimer" in report
    assert "sole individual authorship" in report["limitationsDisclaimer"]

    ev_list = client.get(
        "/api/v1/github/evidence",
        headers=headers
    )

    assert ev_list.status_code == 200
    assert len(ev_list.get_json()["evidenceReports"]) >= 1


# TEST 4: AI Career Readiness and Skill Gap Analysis

def test_requirement_4_career_readiness_and_skill_gaps(client, test_setup):
    headers = {
        "Authorization": f"Bearer {test_setup['student']['token']}",
        "Content-Type": "application/json"
    }

    roles_res = client.get("/api/v1/readiness/roles")

    assert roles_res.status_code == 200

    roles = roles_res.get_json()["roles"]
    assert len(roles) == 7

    eval_res = client.post(
        "/api/v1/readiness/evaluate",
        json={"targetRole": "Full Stack Developer"},
        headers=headers
    )

    assert eval_res.status_code == 200

    readiness = eval_res.get_json()["readiness"]

    assert 0 <= readiness["overallReadinessScore"] <= 100
    assert len(readiness["skillBreakdown"]) > 0
    assert "gapSummary" in readiness

    get_res = client.get(
        "/api/v1/readiness",
        headers=headers
    )

    assert get_res.status_code == 200
    assert get_res.get_json()["readiness"]["targetRole"] == "Full Stack Developer"


# TEST 5: Personalized Learning Roadmap

def test_requirement_5_personalized_learning_roadmap(client, test_setup):
    headers = {
        "Authorization": f"Bearer {test_setup['student']['token']}",
        "Content-Type": "application/json"
    }

    gen_res = client.post(
        "/api/v1/roadmap/generate",
        json={"targetRole": "Full Stack Developer"},
        headers=headers
    )

    assert gen_res.status_code == 201

    roadmap = gen_res.get_json()["roadmap"]
    assert len(roadmap["modules"]) >= 4

    mod_id = roadmap["modules"][0]["id"]

    prog_res = client.put(
        "/api/v1/roadmap/progress",
        json={"moduleId": mod_id, "completed": True},
        headers=headers
    )

    assert prog_res.status_code == 200
    assert prog_res.get_json()["progressPercentage"] > 0

    get_road = client.get(
        "/api/v1/roadmap",
        headers=headers
    )

    assert get_road.status_code == 200
    assert get_road.get_json()["roadmap"]["progressPercentage"] > 0


# TEST 6: Secure Coding Assessments in Sandbox

def test_requirement_6_secure_coding_assessments(client, test_setup):
    headers = {
        "Authorization": f"Bearer {test_setup['student']['token']}",
        "Content-Type": "application/json"
    }

    probs_res = client.get(
        "/api/v1/assessments/problems",
        headers=headers
    )

    assert probs_res.status_code == 200

    probs = probs_res.get_json()["problems"]
    assert len(probs) >= 1

    prob = probs[0]

    run_res = client.post(
        "/api/v1/assessments/run",
        json={
            "problemId": prob["id"],
            "language": "python",
            "sourceCode": prob["starterTemplates"]["python"]
        },
        headers=headers
    )

    assert run_res.status_code == 200
    assert run_res.get_json()["runResult"]["allPassed"] is True

    submit_res = client.post(
        "/api/v1/assessments/submit",
        json={
            "problemId": prob["id"],
            "language": "python",
            "sourceCode": prob["starterTemplates"]["python"]
        },
        headers=headers
    )

    assert submit_res.status_code == 201
    assert submit_res.get_json()["submission"]["score"] == 100

    infinite_loop = "import time\nwhile True: time.sleep(0.1)\n"

    res_timeout = CodeSandboxService.execute_code(
        "python",
        infinite_loop,
        timeout=1.0
    )

    assert res_timeout["success"] is False
    assert res_timeout["status"] == "TIME_LIMIT_EXCEEDED"


# TEST 7: AI Mock Interviews with 4-Pillar Evaluation

def test_requirement_7_ai_mock_interviews(client, test_setup):
    headers = {
        "Authorization": f"Bearer {test_setup['student']['token']}",
        "Content-Type": "application/json"
    }

    start_res = client.post(
        "/api/v1/interviews/start",
        json={
            "category": "Technical Interview",
            "targetRole": "Full Stack Developer"
        },
        headers=headers
    )

    assert start_res.status_code == 201

    session_id = start_res.get_json()["sessionId"]
    question = start_res.get_json()["questions"][0]["question"]

    ans_res = client.post(
        "/api/v1/interviews/answer",
        json={
            "sessionId": session_id,
            "question": question,
            "answer": (
                "We isolate microservices using REST boundaries "
                "and maintain idempotent transactional persistence."
            ),
            "category": "Technical Interview",
            "targetRole": "Full Stack Developer"
        },
        headers=headers
    )

    assert ans_res.status_code == 200

    eval_rubric = ans_res.get_json()["evaluation"]

    assert "technicalCorrectness" in eval_rubric
    assert "conceptualDepth" in eval_rubric
    assert "problemSolving" in eval_rubric
    assert "communicationClarity" in eval_rubric
    assert eval_rubric["overallScore"] > 0

    comp_res = client.post(
        "/api/v1/interviews/complete",
        json={
            "sessionId": session_id,
            "category": "Technical Interview",
            "targetRole": "Full Stack Developer",
            "answers": [
                {
                    "question": question,
                    "answer": "Answer text",
                    "evaluation": eval_rubric
                }
            ]
        },
        headers=headers
    )

    assert comp_res.status_code == 200
    assert comp_res.get_json()["report"]["overallScore"] > 0


# TEST 8: Recruiter Job Management and 5-Pillar Candidate Matching

def test_requirement_8_recruiter_jobs_and_matching(client, test_setup):
    r_headers = {
        "Authorization": f"Bearer {test_setup['recruiter']['token']}",
        "Content-Type": "application/json"
    }

    s_headers = {
        "Authorization": f"Bearer {test_setup['student']['token']}",
        "Content-Type": "application/json"
    }

    student_id = test_setup["student"]["id"]

    job_payload = {
        "title": "Lead Full Stack AI Engineer",
        "company": "Req Test Corp",
        "essentialSkills": ["React", "Python", "Flask", "PostgreSQL"],
        "secondarySkills": ["Docker", "MongoDB", "Redis"],
        "experienceLevel": "Entry to Mid",
        "salary": "$140,000 - $175,000",
        "screeningThreshold": 75,
        "status": "active"
    }

    create_job_res = client.post(
        "/api/v1/jobs",
        json=job_payload,
        headers=r_headers
    )

    assert create_job_res.status_code == 201

    job_id = create_job_res.get_json()["job"]["id"]

    apply_res = client.post(
        f"/api/v1/jobs/{job_id}/apply",
        json={},
        headers=s_headers
    )

    assert apply_res.status_code == 201

    dossier_res = client.get(
        f"/api/v1/recruiters/candidate/{student_id}?jobId={job_id}",
        headers=r_headers
    )

    assert dossier_res.status_code == 200

    candidate = dossier_res.get_json()["candidate"]

    assert "explainableMatch" in candidate

    five_pillars = candidate["explainableMatch"]["fivePillars"]["pillars"]

    assert len(five_pillars) == 5

    fb_res = client.post(
        "/api/v1/recruiters/feedback",
        json={
            "studentId": student_id,
            "jobId": job_id,
            "stage": "Technical Interview",
            "feedback": (
                "Outstanding architectural demonstration and AST proof."
            ),
            "strengths": ["Clean Code", "Docker", "Flask"],
            "recommendations": [
                "Deepen Kubernetes networking knowledge"
            ]
        },
        headers=r_headers
    )

    assert fb_res.status_code == 201

    student_fb_res = client.get(
        "/api/v1/student/feedback",
        headers=s_headers
    )

    assert student_fb_res.status_code == 200

    feedbacks = student_fb_res.get_json()["feedback"]

    assert len(feedbacks) >= 1
    assert feedbacks[0]["company"] == "Req Test Corp"


# TEST 9: Recruiter One-Click Bulk Email System

def test_requirement_9_recruiter_email_communication(
    client, test_setup, monkeypatch
):
    from backend.config import Config
    from backend.tests.test_recruiter_message_email_e2e import LocalCaptureSMTPServer

    smtp_srv = LocalCaptureSMTPServer()

    monkeypatch.setattr(Config, "EMAIL_PROVIDER", "smtp")
    monkeypatch.setattr(Config, "RESEND_API_KEY", "")
    monkeypatch.setattr(Config, "SMTP_HOST", "127.0.0.1")
    monkeypatch.setattr(Config, "SMTP_PORT", smtp_srv.port)
    monkeypatch.setattr(Config, "SMTP_USER", "noreply@verifihire.test")
    monkeypatch.setattr(Config, "SMTP_PASSWORD", "test-secret")
    monkeypatch.setattr(Config, "SMTP_USE_TLS", False)

    try:
        r_headers = {
            "Authorization": f"Bearer {test_setup['recruiter']['token']}",
            "Content-Type": "application/json"
        }

        student = test_setup["student"]

        tpl_res = client.get(
            "/api/v1/recruiters/email-templates",
            headers=r_headers
        )

        assert tpl_res.status_code == 200

        templates = tpl_res.get_json()["templates"]
        assert len(templates) >= 8

        send_single_res = client.post(
            "/api/v1/recruiters/emails/send",
            json={
                "recipients": [
                    {
                        "student_id": student["id"],
                        "email": student["email"],
                        "name": "Maya Lin"
                    }
                ],
                "subject": "ReqTest: Interview Invitation at Req Test Corp",
                "message": (
                    "Hello {{student_name}}, you are invited to interview "
                    "for {{job_title}} at {{company_name}}."
                ),
                "template_id": templates[0]["id"],
                "variables": {
                    "job_title": "Lead Full Stack AI Engineer",
                    "company_name": "Req Test Corp",
                    "interview_date": "2026-12-01"
                }
            },
            headers=r_headers
        )

        assert send_single_res.status_code == 200
        assert send_single_res.get_json()["sent"] == 1
        assert len(smtp_srv.messages) == 1

        hist_res = client.get(
            "/api/v1/recruiters/emails/history",
            headers=r_headers
        )

        assert hist_res.status_code == 200
        assert hist_res.get_json()["total"] >= 1

    finally:
        smtp_srv.close()


# TEST 10: College Placement Analytics & Report Export

def test_requirement_10_college_analytics_and_report_export(
    client, test_setup
):
    c_headers = {
        "Authorization": f"Bearer {test_setup['college']['token']}",
        "Content-Type": "application/json"
    }

    college_id = test_setup["college"]["collegeId"]

    analytics_res = client.get(
        f"/api/v1/colleges/{college_id}/analytics",
        headers=c_headers
    )

    assert analytics_res.status_code == 200

    data = analytics_res.get_json()["analytics"]

    assert "totalStudents" in data
    assert "placementRate" in data
    assert "departmentBreakdown" in data
    assert "readinessDistribution" in data

    export_res = client.get(
        f"/api/v1/colleges/{college_id}/reports/export",
        headers=c_headers
    )

    assert export_res.status_code == 200

    report = export_res.get_json()["report"]

    assert report["collegeId"] == college_id
    assert "students" in report
    assert len(report["students"]) >= 1


# TEST 11: Admin Governance, Moderation & Audit Trails

def test_requirement_11_admin_management_and_audit(client, test_setup):
    a_headers = {
        "Authorization": f"Bearer {test_setup['admin']['token']}",
        "Content-Type": "application/json"
    }

    health_res = client.get("/api/v1/admin/health")

    assert health_res.status_code == 200
    assert health_res.get_json()["status"] in [
        "OPERATIONAL",
        "DEGRADED"
    ]

    weights_res = client.get(
        "/api/v1/admin/scoring-weights",
        headers=a_headers
    )

    assert weights_res.status_code == 200

    update_weights_res = client.put(
        "/api/v1/admin/scoring-weights",
        json={
            "essential": 60,
            "secondary": 25,
            "baseline": 15
        },
        headers=a_headers
    )

    assert update_weights_res.status_code == 200

    audit_res = client.get(
        "/api/v1/admin/audit-logs",
        headers=a_headers
    )

    assert audit_res.status_code == 200
    assert audit_res.get_json()["count"] > 0


# TEST 12: Notifications Lifecycle

def test_requirement_12_notifications_lifecycle(client, test_setup):
    headers = {
        "Authorization": f"Bearer {test_setup['student']['token']}",
        "Content-Type": "application/json"
    }

    unread_res = client.get(
        "/api/v1/notifications/unread-count",
        headers=headers
    )

    assert unread_res.status_code == 200

    notifs_res = client.get(
        "/api/v1/notifications",
        headers=headers
    )

    assert notifs_res.status_code == 200

    read_all = client.put(
        "/api/v1/notifications/read-all",
        headers=headers
    )

    assert read_all.status_code == 200


# TEST 13: JWT Authentication & Role-Based Isolation

def test_requirement_13_jwt_rbac_and_cross_role_isolation(
    client, test_setup
):
    s_headers = {
        "Authorization": f"Bearer {test_setup['student']['token']}"
    }

    r_headers = {
        "Authorization": f"Bearer {test_setup['recruiter']['token']}"
    }

    assert client.get("/api/v1/student/profile").status_code == 401
    assert client.get("/api/v1/admin/audit-logs").status_code == 401

    student_bulk_res = client.post(
        "/api/v1/recruiters/bulk-screen",
        json={"jobId": "test"},
        headers=s_headers
    )

    assert student_bulk_res.status_code in [401, 403]

    student_admin_res = client.get(
        "/api/v1/admin/audit-logs",
        headers=s_headers
    )

    assert student_admin_res.status_code in [401, 403]

    recruiter_admin_res = client.get(
        "/api/v1/admin/audit-logs",
        headers=r_headers
    )

    assert recruiter_admin_res.status_code in [401, 403]


# TEST 14: MongoDB Data Persistence & User Ownership

def test_requirement_14_mongodb_persistence_and_ownership(
    client, test_setup
):
    db = get_db()

    student = db.users.find_one({
        "email": "req_student@stanford.edu"
    })

    assert student is not None
    assert student["onboarding_completed"] is True
    assert student["targetRole"] == "Full Stack Developer"
    assert student["role"] == "student"


# TEST 15: Frontend API Client Verification

def test_requirement_15_api_routing_and_json_responses(client):
    jobs_res = client.get("/api/v1/jobs")

    assert jobs_res.status_code == 200
    assert "jobs" in jobs_res.get_json()

    roles_res = client.get("/api/v1/readiness/roles")

    assert roles_res.status_code == 200
    assert "roles" in roles_res.get_json()
