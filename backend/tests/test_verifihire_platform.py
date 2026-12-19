"""
VerifiHire AI - Comprehensive Platform Acceptance Test Suite
Verifies the end-to-end evidence-based career growth & recruitment cycle:
Candidate Profile → Resume Analysis → GitHub Evidence → Career Readiness → Skill Gap Analysis
→ Learning Roadmap → Practical Assessment Sandbox → AI Mock Interview → 5-Pillar Explainable Matching
→ Recruiter Feedback → College Placement Analytics → Security & Access Isolation.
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
def platform_fixtures():
    db = get_db()
    # Clean previous test records
    db.users.delete_many({"email": {"$in": ["vh_student@stanford.edu", "vh_recruiter@stripe.com", "vh_tpo@stanford.edu"]}})
    db.github_connections.delete_many({"username": "vh-candidate"})
    db.project_evidence.delete_many({"owner": "vh-candidate"})
    db.readiness_reports.delete_many({"studentId": {"$exists": True}})
    db.learning_roadmaps.delete_many({"studentId": {"$exists": True}})
    db.assessment_results.delete_many({"studentId": {"$exists": True}})
    db.mock_interviews.delete_many({"studentId": {"$exists": True}})
    db.recruiter_feedback.delete_many({"studentId": {"$exists": True}})

    # 1. Create Student
    s_res = db.users.insert_one({
        "name": "Sarah Connor",
        "email": "vh_student@stanford.edu",
        "role": "student",
        "college": "Stanford University",
        "collegeId": "col_stanford",
        "department": "Computer Science",
        "graduationYear": 2026,
        "skills": ["React", "Python", "Flask", "SQL", "JavaScript"],
        "targetRole": "Full Stack Developer",
        "onboarding_completed": True
    })
    student_id = str(s_res.inserted_id)
    student_token = create_access_token(student_id, "student", "vh_student@stanford.edu")

    # 2. Create Recruiter
    r_res = db.users.insert_one({
        "name": "Rachel Vance",
        "email": "vh_recruiter@stripe.com",
        "role": "recruiter",
        "company": "Stripe"
    })
    recruiter_id = str(r_res.inserted_id)
    recruiter_token = create_access_token(recruiter_id, "recruiter", "vh_recruiter@stripe.com")

    # 3. Create College TPO
    c_res = db.users.insert_one({
        "name": "Dr. Arthur Pendelton",
        "email": "vh_tpo@stanford.edu",
        "role": "college",
        "collegeId": "col_stanford",
        "collegeName": "Stanford University"
    })
    college_id = str(c_res.inserted_id)
    college_token = create_access_token(college_id, "college", "vh_tpo@stanford.edu")

    # 4. Create Job Requisition
    j_res = db.jobs.insert_one({
        "title": "Full Stack AI Engineer",
        "company": "Stripe",
        "recruiterId": recruiter_id,
        "essentialSkills": ["React", "Python", "SQL", "REST APIs"],
        "secondarySkills": ["Docker", "MongoDB", "Testing & QA"],
        "screeningThreshold": 75,
        "status": "active"
    })
    job_id = str(j_res.inserted_id)

    yield {
        "student": {"id": student_id, "token": student_token, "email": "vh_student@stanford.edu"},
        "recruiter": {"id": recruiter_id, "token": recruiter_token, "email": "vh_recruiter@stripe.com"},
        "college": {"id": college_id, "token": college_token, "email": "vh_tpo@stanford.edu"},
        "jobId": job_id
    }

    # Cleanup
    db.users.delete_many({"email": {"$in": ["vh_student@stanford.edu", "vh_recruiter@stripe.com", "vh_tpo@stanford.edu"]}})
    db.jobs.delete_many({"_id": j_res.inserted_id})
    db.github_connections.delete_many({"studentId": student_id})
    db.project_evidence.delete_many({"studentId": student_id})
    db.readiness_reports.delete_many({"studentId": student_id})
    db.learning_roadmaps.delete_many({"studentId": student_id})
    db.assessment_results.delete_many({"studentId": student_id})
    db.mock_interviews.delete_many({"studentId": student_id})
    db.recruiter_feedback.delete_many({"studentId": student_id})

def test_verifihire_complete_lifecycle(client, platform_fixtures):
    s_tok = platform_fixtures["student"]["token"]
    s_id = platform_fixtures["student"]["id"]
    r_tok = platform_fixtures["recruiter"]["token"]
    c_tok = platform_fixtures["college"]["token"]
    job_id = platform_fixtures["jobId"]

    student_headers = {"Authorization": f"Bearer {s_tok}", "Content-Type": "application/json"}
    recruiter_headers = {"Authorization": f"Bearer {r_tok}", "Content-Type": "application/json"}
    college_headers = {"Authorization": f"Bearer {c_tok}", "Content-Type": "application/json"}

    # ── 1. GitHub Connection & Verification Analysis ──────────────────────────
    connect_res = client.post("/api/v1/github/connect", json={"username": "vh-candidate"}, headers=student_headers)
    assert connect_res.status_code == 200

    analyze_res = client.post("/api/v1/github/analyze", json={
        "repoName": "ai-recruitment-platform",
        "owner": "vh-candidate",
        "candidateNotes": "Engineered Flask REST APIs, database schemas, and unit tests."
    }, headers=student_headers)
    assert analyze_res.status_code == 201
    evidence_matrix = analyze_res.get_json()["evidenceReport"]["evidenceMatrix"]
    assert len(evidence_matrix) > 0
    # Confirm evidence fields
    first_ev = evidence_matrix[0]
    assert "skill" in first_ev
    assert "status" in first_ev
    assert "evidenceSource" in first_ev
    assert "confidence" in first_ev

    # ── 2. Career Readiness Evaluation & Skill Gaps ───────────────────────────
    readiness_res = client.post("/api/v1/readiness/evaluate", json={"targetRole": "Full Stack Developer"}, headers=student_headers)
    assert readiness_res.status_code == 200
    readiness_data = readiness_res.get_json()["readiness"]
    assert 0 <= readiness_data["overallReadinessScore"] <= 100
    assert len(readiness_data["skillBreakdown"]) > 0
    assert "meetingRequirements" in readiness_data["gapSummary"]
    assert "requiringImprovement" in readiness_data["gapSummary"]

    # ── 3. Personalized Learning Roadmap Generation ───────────────────────────
    roadmap_res = client.post("/api/v1/roadmap/generate", json={"targetRole": "Full Stack Developer"}, headers=student_headers)
    assert roadmap_res.status_code == 201
    roadmap = roadmap_res.get_json()["roadmap"]
    assert len(roadmap["modules"]) >= 4
    mod_1_id = roadmap["modules"][0]["id"]

    # Advance progress
    prog_res = client.put("/api/v1/roadmap/progress", json={"moduleId": mod_1_id, "completed": True}, headers=student_headers)
    assert prog_res.status_code == 200
    assert prog_res.get_json()["progressPercentage"] > 0

    # ── 4. Practical Coding Assessment in Sandbox ─────────────────────────────
    probs_res = client.get("/api/v1/assessments/problems", headers=student_headers)
    assert probs_res.status_code == 200
    prob = probs_res.get_json()["problems"][0]

    submit_code_res = client.post("/api/v1/assessments/submit", json={
        "problemId": prob["id"],
        "language": "python",
        "sourceCode": prob["starterTemplates"]["python"]
    }, headers=student_headers)
    assert submit_code_res.status_code == 201
    assert submit_code_res.get_json()["submission"]["score"] == 100

    # ── 5. AI Mock Interview Multi-Turn Session ───────────────────────────────
    start_iv_res = client.post("/api/v1/interviews/start", json={
        "category": "Technical Interview",
        "targetRole": "Full Stack Developer"
    }, headers=student_headers)
    assert start_iv_res.status_code == 201
    iv_session_id = start_iv_res.get_json()["sessionId"]
    iv_q = start_iv_res.get_json()["questions"][0]["question"]

    answer_res = client.post("/api/v1/interviews/answer", json={
        "sessionId": iv_session_id,
        "question": iv_q,
        "answer": "We isolate microservices using RESTful JSON boundaries and maintain idempotent transactional logs in MongoDB.",
        "category": "Technical Interview",
        "targetRole": "Full Stack Developer"
    }, headers=student_headers)
    assert answer_res.status_code == 200
    rubric_eval = answer_res.get_json()["evaluation"]
    assert rubric_eval["overallScore"] > 0

    complete_iv_res = client.post("/api/v1/interviews/complete", json={
        "sessionId": iv_session_id,
        "category": "Technical Interview",
        "targetRole": "Full Stack Developer",
        "answers": [
            {"question": iv_q, "answer": "Detailed architecture answer.", "evaluation": rubric_eval}
        ]
    }, headers=student_headers)
    assert complete_iv_res.status_code == 200
    assert complete_iv_res.get_json()["report"]["overallScore"] > 0

    # ── 6. Recruiter Candidate Dossier & 5-Pillar Explainable Match ───────────
    dossier_res = client.get(f"/api/v1/recruiters/candidate/{s_id}?jobId={job_id}", headers=recruiter_headers)
    assert dossier_res.status_code == 200
    cand = dossier_res.get_json()["candidate"]
    assert cand["name"] == "Sarah Connor"
    assert cand["githubVerified"] is True
    assert cand["verifiedProjectsCount"] >= 1
    assert "explainableMatch" in cand
    match_data = cand["explainableMatch"]
    assert "fivePillars" in match_data
    five_p = match_data["fivePillars"]
    assert len(five_p["pillars"]) == 5
    pillar_names = [p["pillar"] for p in five_p["pillars"]]
    assert "Technical Skill Evidence" in pillar_names
    assert "Project Evidence (GitHub AST)" in pillar_names
    assert "Coding Assessment Performance" in pillar_names
    assert "Education & Eligibility" in pillar_names
    assert "Experience & Certifications" in pillar_names

    # ── 7. Recruiter Provides Candidate Feedback ──────────────────────────────
    fb_res = client.post("/api/v1/recruiters/feedback", json={
        "studentId": s_id,
        "feedback": "Strong architecture fundamentals and proven AST project evidence. Proceeding to final round.",
        "strengths": ["Clean REST API structure", "AST verified"],
        "recommendations": ["Review Redis cache invalidation"]
    }, headers=recruiter_headers)
    assert fb_res.status_code == 201

    # ── 8. College Placement Analytics & Skill Gap Heatmap ────────────────────
    col_res = client.get(f"/api/v1/colleges/col_stanford/analytics", headers=college_headers)
    assert col_res.status_code == 200
    col_data = col_res.get_json()["analytics"]
    assert "readinessDistribution" in col_data
    assert "commonMissingSkills" in col_data
    assert "trainingRecommendations" in col_data

    # ── 9. Security & Access Isolation ────────────────────────────────────────
    # Unauthenticated rejected
    unauth_res = client.get("/api/v1/readiness")
    assert unauth_res.status_code == 401

    # Student cannot view another student's admin-only / restricted resources without permissions
    student_cant_bulk = client.post("/api/v1/recruiters/bulk-screen", json={"jobId": job_id}, headers=student_headers)
    assert student_cant_bulk.status_code in [401, 403]
