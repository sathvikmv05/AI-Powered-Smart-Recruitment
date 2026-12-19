"""
Comprehensive Full-Platform End-to-End Verification Test Suite
Smart Recruitment Platform: Testing Student, Recruiter, College, Admin, and n8n Workflows.
"""

import time
import requests

BASE_URL = "http://localhost:5000/api/v1"

def print_section(title):
    print("\n" + "=" * 65)
    print(f"  {title}")
    print("=" * 65)

def run_all_tests():
    ts = int(time.time())
    
    # =========================================================================
    # PHASE 1: STUDENT LIFECYCLE & ONBOARDING
    # =========================================================================
    print_section("PHASE 1: STUDENT REGISTRATION, ONBOARDING & AI APPLICATIONS")
    
    student_email = f"marcus.wright_{ts}@caltech.edu"
    student_pass = "securepass123"
    
    # 1.1 Register New Student
    print(f"[1.1] Registering student: {student_email}")
    reg_res = requests.post(f"{BASE_URL}/auth/register", json={
        "name": "Marcus Wright",
        "email": student_email,
        "password": student_pass,
        "role": "student"
    })
    assert reg_res.status_code == 201, f"Expected 201, got {reg_res.status_code}: {reg_res.text}"
    student_token = reg_res.json()["token"]
    student_user = reg_res.json()["user"]
    student_id = student_user.get("id") or student_user.get("_id")
    print(f"      [PASSED] Student registered (ID: {student_id}, onboarding_completed: {student_user.get('onboarding_completed')})")
    assert student_user.get("onboarding_completed") is False
    
    # 1.2 Duplicate Registration Guard (409 Conflict)
    print("[1.2] Testing duplicate email registration guard")
    dup_res = requests.post(f"{BASE_URL}/auth/register", json={
        "name": "Marcus Wright Duplicate",
        "email": student_email,
        "password": student_pass,
        "role": "student"
    })
    assert dup_res.status_code == 409, f"Expected 409, got {dup_res.status_code}"
    print("      [PASSED] Duplicate email correctly rejected with 409 Conflict")
    
    student_headers = {"Authorization": f"Bearer {student_token}", "Content-Type": "application/json"}
    
    # 1.3 Check Onboarding Status
    print("[1.3] Checking onboarding status via GET /student/onboarding/status")
    onboard_stat = requests.get(f"{BASE_URL}/student/onboarding/status", headers=student_headers)
    assert onboard_stat.status_code == 200
    assert onboard_stat.json()["onboarding_completed"] is False
    print("      [PASSED] Status confirmed: onboarding_completed is False")
    
    # 1.4 Submit Multi-Step Onboarding Data
    print("[1.4] Submitting 6-step onboarding wizard data")
    onboard_payload = {
        "personal": {
            "name": "Marcus Wright",
            "phone": "+1 (626) 395-6811",
            "location": "Pasadena, CA",
            "bio": "Robotics & Machine Learning candidate focusing on autonomous systems."
        },
        "academic": {
            "college": "California Institute of Technology",
            "department": "Computing and Mathematical Sciences",
            "degree": "B.S. in Computer Science",
            "graduationYear": "2026",
            "currentSemester": "7",
            "cgpa": "3.96"
        },
        "professional": {
            "skills": ["Python", "C++", "PyTorch", "ROS2", "Linux", "Docker", "FastAPI"],
            "programmingLanguages": ["Python", "C++", "Rust"],
            "frameworks": ["PyTorch", "ROS2", "FastAPI"],
            "tools": ["Git", "Docker", "CMake"]
        },
        "links": {
            "linkedin": "https://linkedin.com/in/marcus-wright-caltech",
            "github": "https://github.com/marcus-wright-ai"
        }
    }
    onboard_post = requests.post(f"{BASE_URL}/student/onboarding", headers=student_headers, json=onboard_payload)
    assert onboard_post.status_code == 200
    updated_profile = onboard_post.json()["profile"]
    assert updated_profile.get("onboarding_completed") is True
    print("      [PASSED] Onboarding successfully completed, flag updated to True")
    
    # 1.5 Verify Profile Retrieval
    print("[1.5] Verifying profile via GET /student/profile")
    prof_res = requests.get(f"{BASE_URL}/student/profile", headers=student_headers)
    assert prof_res.status_code == 200
    profile_data = prof_res.json()["profile"]
    assert profile_data.get("college") == "California Institute of Technology"
    assert "ROS2" in profile_data.get("skills", [])
    print(f"      [PASSED] Verified profile: {profile_data.get('name')} | Skills: {profile_data.get('skills')}")
    
    # 1.6 Explainable AI Recommendations (60/25/15)
    print("[1.6] Fetching 60/25/15 explainable AI job recommendations")
    rec_res = requests.get(f"{BASE_URL}/student/recommendations", headers=student_headers)
    assert rec_res.status_code == 200
    recs = rec_res.json()["recommendations"]
    assert len(recs) > 0, "Should return at least 1 job recommendation"
    best_match = recs[0]
    print(f"      [PASSED] Recommended Job: '{best_match.get('title')}' at '{best_match.get('company')}'")
    print(f"      [PASSED] AI Match Score: {best_match.get('matchScore')}% (Fit: {best_match.get('fitLevel')})")
    target_job_id = best_match.get("id") or best_match.get("_id")
    
    # 1.7 Apply for Job
    print(f"[1.7] Applying for job: {target_job_id}")
    app_res = requests.post(f"{BASE_URL}/applications", headers=student_headers, json={"jobId": target_job_id})
    assert app_res.status_code == 201, f"Expected 201, got {app_res.status_code}: {app_res.text}"
    created_app = app_res.json()["application"]
    app_id = created_app.get("id") or created_app.get("_id")
    print(f"      [PASSED] Application created: ID {app_id} | Status: {created_app.get('status')} | Score: {created_app.get('matchScore')}%")
    
    # 1.8 Duplicate Application Guard
    print("[1.8] Testing duplicate job application guard")
    dup_app = requests.post(f"{BASE_URL}/applications", headers=student_headers, json={"jobId": target_job_id})
    assert dup_app.status_code == 409
    print("      [PASSED] Duplicate application blocked with 409 Conflict")
    
    # 1.9 Query Student's Own Applications
    print("[1.9] Querying student's own applications via GET /student/applications")
    my_apps = requests.get(f"{BASE_URL}/student/applications", headers=student_headers)
    assert my_apps.status_code == 200
    assert len(my_apps.json()["applications"]) >= 1
    print(f"      [PASSED] Found {len(my_apps.json()['applications'])} application(s) for Marcus Wright")
    
    
    # =========================================================================
    # PHASE 2: RECRUITER ATS & PIPELINE WORKFLOW
    # =========================================================================
    print_section("PHASE 2: RECRUITER ATS PIPELINE, BULK SCREENING & INTERVIEWS")
    
    # 2.1 Login as Recruiter
    recruiter_email = "sarah.chen@stripe.com"
    print(f"[2.1] Logging in as Recruiter: {recruiter_email}")
    rec_login = requests.post(f"{BASE_URL}/auth/login", json={
        "email": recruiter_email,
        "password": "password123"
    })
    assert rec_login.status_code == 200, f"Recruiter login failed: {rec_login.text}"
    rec_token = rec_login.json()["token"]
    rec_user = rec_login.json()["user"]
    recruiter_id = rec_user.get("id") or rec_user.get("_id")
    rec_headers = {"Authorization": f"Bearer {rec_token}", "Content-Type": "application/json"}
    print(f"      [PASSED] Recruiter authenticated (ID: {recruiter_id}, Company: {rec_user.get('company')})")
    
    # 2.2 Create New Job Requisition
    print("[2.2] Creating new job posting via POST /jobs")
    new_job_payload = {
        "title": "Autonomous Systems Software Engineer",
        "company": "Stripe",
        "location": "San Francisco, CA / Hybrid",
        "type": "Full-Time",
        "salary": "$155,000 - $190,000",
        "essentialSkills": ["Python", "C++", "ROS2", "Docker"],
        "secondarySkills": ["PyTorch", "Linux", "FastAPI"],
        "screeningThreshold": 70,
        "description": "Develop autonomous real-time robotics and distributed orchestration pipelines."
    }
    job_post = requests.post(f"{BASE_URL}/jobs", headers=rec_headers, json=new_job_payload)
    assert job_post.status_code == 201, f"Expected 201, got {job_post.status_code}: {job_post.text}"
    created_job = job_post.json()["job"]
    new_job_id = created_job.get("id") or created_job.get("_id")
    print(f"      [PASSED] Job posted: '{created_job.get('title')}' (ID: {new_job_id})")
    
    # 2.3 Fetch Recruiter Pipeline
    print(f"[2.3] Fetching recruiter candidate pipeline via GET /recruiters/{recruiter_id}/pipeline")
    pipe_res = requests.get(f"{BASE_URL}/recruiters/{recruiter_id}/pipeline", headers=rec_headers)
    assert pipe_res.status_code == 200
    pipe_data = pipe_res.json()
    print(f"      [PASSED] Pipeline retrieved: Funnel conversion rate {pipe_data.get('funnel', {}).get('conversionRate')}")
    
    # 2.4 Run 1-Click Bulk Screening
    print(f"[2.4] Running 1-Click Bulk Screening for job {target_job_id} at 60% threshold")
    bulk_res = requests.post(f"{BASE_URL}/recruiters/bulk-screen", headers=rec_headers, json={
        "jobId": target_job_id,
        "threshold": 60,
        "targetStage": "Shortlisted"
    })
    assert bulk_res.status_code == 200
    print(f"      [PASSED] Bulk screening response: {bulk_res.json().get('message')}")
    
    # 2.5 Schedule Interview
    print(f"[2.5] Scheduling technical interview for application {app_id}")
    interview_payload = {
        "applicationId": app_id,
        "date": "2026-11-15",
        "time": "11:00 AM",
        "timezone": "PST",
        "type": "Technical Round 1",
        "format": "Google Meet",
        "meetingLink": "https://meet.google.com/rvk-ptxw-dfg",
        "notes": "System architecture, real-time robotics control, and concurrency deep-dive."
    }
    iv_res = requests.post(f"{BASE_URL}/recruiters/interviews", headers=rec_headers, json=interview_payload)
    assert iv_res.status_code == 201, f"Expected 201, got {iv_res.status_code}: {iv_res.text}"
    created_interview = iv_res.json()["interview"]
    print(f"      [PASSED] Interview scheduled: {created_interview.get('candidateName')} on {created_interview.get('date')} at {created_interview.get('time')}")
    
    # 2.6 Advance Application to Offered
    print(f"[2.6] Extending job offer via PATCH /applications/{app_id}/status")
    status_res = requests.patch(f"{BASE_URL}/applications/{app_id}/status", headers=rec_headers, json={
        "status": "Offered",
        "note": "Exceptional technical performance in coding & architecture rounds."
    })
    assert status_res.status_code == 200
    assert status_res.json()["application"]["status"] == "Offered"
    print("      [PASSED] Candidate promoted to 'Offered' status successfully")
    
    
    # =========================================================================
    # PHASE 3: COLLEGE TPO PLACEMENT PORTAL
    # =========================================================================
    print_section("PHASE 3: COLLEGE TPO ELIGIBILITY, DRIVES & PLACEMENT ANALYTICS")
    
    tpo_email = "tpo@stanford.edu"
    print(f"[3.1] Logging in as College Placement Officer: {tpo_email}")
    tpo_login = requests.post(f"{BASE_URL}/auth/login", json={
        "email": tpo_email,
        "password": "password123"
    })
    assert tpo_login.status_code == 200
    tpo_token = tpo_login.json()["token"]
    tpo_user = tpo_login.json()["user"]
    tpo_headers = {"Authorization": f"Bearer {tpo_token}", "Content-Type": "application/json"}
    print(f"      [PASSED] TPO authenticated: {tpo_user.get('name')} ({tpo_user.get('collegeName')})")
    
    # 3.2 Fetch College Student Pool
    print("[3.2] Fetching college student directory via GET /colleges/col_1/students")
    stud_list = requests.get(f"{BASE_URL}/colleges/col_1/students", headers=tpo_headers)
    assert stud_list.status_code == 200
    students_count = len(stud_list.json()["students"])
    print(f"      [PASSED] College student count: {students_count}")
    
    # 3.3 Toggle Student Eligibility
    print(f"[3.3] Toggling student placement clearance for: {student_id}")
    elig_res = requests.patch(f"{BASE_URL}/colleges/students/{student_id}/eligibility", headers=tpo_headers)
    assert elig_res.status_code == 200
    print(f"      [PASSED] Eligibility update: {elig_res.json().get('message')}")
    
    # 3.4 Schedule On-Campus Placement Drive
    print("[3.4] Scheduling on-campus corporate drive via POST /colleges/col_1/drives")
    drive_payload = {
        "title": "Stripe Fall Autonomous Systems Recruitment Drive",
        "company": "Stripe",
        "driveDate": "2026-11-20",
        "minGpaRequirement": 3.5,
        "eligibleDepartments": ["Computing and Mathematical Sciences", "Electrical Engineering"],
        "venue": "Annenberg Leadership Hall",
        "salaryOffer": "$155,000 - $190,000"
    }
    drive_res = requests.post(f"{BASE_URL}/colleges/col_1/drives", headers=tpo_headers, json=drive_payload)
    assert drive_res.status_code == 201
    created_drive = drive_res.json()["drive"]
    print(f"      [PASSED] Campus drive confirmed: '{created_drive.get('title')}' on {created_drive.get('driveDate')}")
    
    # 3.5 Institutional Placement Analytics
    print("[3.5] Fetching institutional analytics via GET /colleges/col_1/analytics")
    analytics_res = requests.get(f"{BASE_URL}/colleges/col_1/analytics", headers=tpo_headers)
    assert analytics_res.status_code == 200
    analytics_data = analytics_res.json()["analytics"]
    print(f"      [PASSED] Placement rate: {analytics_data.get('placementRate')} | Avg Package: {analytics_data.get('averagePackage')}")
    
    
    # =========================================================================
    # PHASE 4: SUPER ADMIN GOVERNANCE & CONFIGURATION
    # =========================================================================
    print_section("PHASE 4: SUPER ADMIN GOVERNANCE, METRICS & SCORING WEIGHTS")
    
    admin_email = "admin.vance@smarthire.org"
    print(f"[4.1] Logging in as Super Admin: {admin_email}")
    admin_login = requests.post(f"{BASE_URL}/auth/login", json={
        "email": admin_email,
        "password": "password123"
    })
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}
    print("      [PASSED] Super Admin authenticated with root authority")
    
    # 4.2 Platform Macro Metrics
    print("[4.2] Retrieving macro platform metrics via GET /admin/stats")
    stats_res = requests.get(f"{BASE_URL}/admin/stats", headers=admin_headers)
    assert stats_res.status_code == 200
    stats = stats_res.json()["stats"]
    print(f"      [PASSED] Metrics -> Students: {stats.get('studentsCount')}, Jobs: {stats.get('jobsCount')}, Apps: {stats.get('applicationsCount')}")
    
    # 4.3 Configure AI Compatibility Weights (Validated strictly to 100%)
    print("[4.3] Updating AI scoring weights to 60/25/15 with strict sum validation")
    weights_res = requests.put(f"{BASE_URL}/admin/scoring-weights", headers=admin_headers, json={
        "essential": 0.60,
        "secondary": 0.25,
        "baseline": 0.15
    })
    assert weights_res.status_code == 200
    print(f"      [PASSED] AI weights validated: {weights_res.json().get('weights')}")
    
    # 4.4 Test Invalid Weight Sum Rejection
    print("[4.4] Testing invalid weight sum rejection (sum = 110%)")
    bad_weights = requests.put(f"{BASE_URL}/admin/scoring-weights", headers=admin_headers, json={
        "essential": 0.70,
        "secondary": 0.25,
        "baseline": 0.15
    })
    assert bad_weights.status_code == 400
    print("      [PASSED] Invalid weight configuration rejected with 400 Bad Request")
    
    # 4.5 Security Audit Logs
    print("[4.5] Inspecting security audit logs via GET /admin/audit-logs")
    audit_res = requests.get(f"{BASE_URL}/admin/audit-logs?limit=5", headers=admin_headers)
    assert audit_res.status_code == 200
    logs = audit_res.json()["logs"]
    assert len(logs) > 0
    print(f"      [PASSED] Retrieved {len(logs)} audit log entries. Most recent: '{logs[0].get('action')}' by {logs[0].get('role')}")
    
    # 4.6 System Health Ping
    print("[4.6] Pinging system health via GET /admin/health")
    health_res = requests.get(f"{BASE_URL}/admin/health")
    assert health_res.status_code == 200
    health = health_res.json()
    assert health.get("status") == "OPERATIONAL"
    print(f"      [PASSED] System Status: {health.get('status')} | Database: {health.get('database')}")
    
    
    # =========================================================================
    # PHASE 5: n8n AUTOMATION & WEBHOOK ENGINE
    # =========================================================================
    print_section("PHASE 5: n8n AUTOMATION & WEBHOOK ENGINE")
    
    # 5.1 Trigger n8n Workflow
    print("[5.1] Dispatching automated recruitment workflow via POST /webhooks/n8n/trigger")
    webhook_res = requests.post(f"{BASE_URL}/webhooks/n8n/trigger", json={
        "workflowId": "wf_1",
        "payload": {
            "event": "Automated Candidate Screening & Radar Dispatch",
            "studentName": "Marcus Wright",
            "jobTitle": "Autonomous Systems Software Engineer",
            "fitScore": 88
        }
    })
    assert webhook_res.status_code == 200
    log_doc = webhook_res.json()["log"]
    print(f"      [PASSED] Workflow executed: '{log_doc.get('workflowName')}' (Time: {log_doc.get('executionTimeMs')}ms)")
    
    print("\n" + "=" * 65)
    print("  >>> ALL 5 ROLES & 22 END-TO-END TESTS PASSED SUCCESSFULLY! <<<")
    print("=" * 65 + "\n")

if __name__ == "__main__":
    run_all_tests()
