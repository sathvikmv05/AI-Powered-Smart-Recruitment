"""
End-to-End Test for the Student Application Pipeline:
- Recommended job discovery
- 1-Click apply / apply alias
- Persistence in MongoDB
- Student applications retrieval with full pipeline stages & match scores
- Duplicate prevention (409 Conflict)
- Status progression through the pipeline
"""

import pytest
from backend.app import create_app
from backend.database import get_db
from bson import ObjectId

@pytest.fixture
def app_instance():
    app = create_app()
    app.config["TESTING"] = True
    return app

@pytest.fixture
def client(app_instance):
    return app_instance.test_client()

def test_student_application_pipeline_e2e(client):
    db = get_db()
    student_email = "pipelinestudent@test.edu"
    recruiter_email = "pipelinerecruiter@test.com"

    # Clean up test records
    db.users.delete_many({"email": {"$in": [student_email, recruiter_email]}})
    db.jobs.delete_many({"company": "Pipeline Tech Inc"})
    db.applications.delete_many({"studentEmail": student_email})

    # 1. Register student
    reg_student = client.post("/api/v1/auth/register", json={
        "name": "Pipeline Student",
        "email": student_email,
        "password": "Password123!",
        "role": "student",
        "skills": ["React", "Python", "Node.js", "MongoDB"],
        "resumeScore": 90
    })
    assert reg_student.status_code == 201
    student_token = reg_student.get_json()["token"]
    student_headers = {"Authorization": f"Bearer {student_token}"}

    # 2. Register recruiter & post job
    reg_recruiter = client.post("/api/v1/auth/register", json={
        "name": "Pipeline Recruiter",
        "email": recruiter_email,
        "password": "Password123!",
        "role": "recruiter",
        "company": "Pipeline Tech Inc"
    })
    assert reg_recruiter.status_code == 201
    recruiter_token = reg_recruiter.get_json()["token"]
    recruiter_headers = {"Authorization": f"Bearer {recruiter_token}"}
    
    # Mark recruiter as active/verified
    db.users.update_one({"email": recruiter_email}, {"$set": {"status": "active", "isVerified": True}})

    post_job = client.post("/api/v1/jobs", headers=recruiter_headers, json={
        "title": "Full Stack AI Engineer",
        "company": "Pipeline Tech Inc",
        "location": "Remote",
        "type": "Full-time",
        "salary": "$120,000 - $150,000",
        "essentialSkills": ["React", "Python", "Node.js"],
        "secondarySkills": ["MongoDB", "Docker"],
        "screeningThreshold": 75,
        "description": "Develop full-stack web and AI applications."
    })
    assert post_job.status_code == 201
    job_id = post_job.get_json()["job"]["id"]

    # 3. Verify student has 0 initial applications
    init_apps = client.get("/api/v1/student/applications", headers=student_headers)
    assert init_apps.status_code == 200
    assert len(init_apps.get_json()["applications"]) == 0

    # 4. Student applies to the recommended role
    apply_res = client.post("/api/v1/applications", headers=student_headers, json={
        "jobId": job_id
    })
    assert apply_res.status_code == 201
    app_data = apply_res.get_json()["application"]
    app_id = app_data["id"]
    assert app_data["jobTitle"] == "Full Stack AI Engineer"
    assert app_data["company"] == "Pipeline Tech Inc"
    assert app_data["status"] in ["Applied", "AI Screened"]
    assert app_data["matchScore"] >= 75
    assert len(app_data["stageHistory"]) >= 1

    # 5. Duplicate application returns 409 Conflict
    dup_res = client.post("/api/v1/applications", headers=student_headers, json={
        "jobId": job_id
    })
    assert dup_res.status_code == 409
    assert "already" in dup_res.get_json()["message"].lower()

    # 6. Verify student's application pipeline returns the new application
    student_apps_res = client.get("/api/v1/student/applications", headers=student_headers)
    assert student_apps_res.status_code == 200
    apps_list = student_apps_res.get_json()["applications"]
    assert len(apps_list) == 1
    found_app = apps_list[0]
    assert found_app["id"] == app_id
    assert found_app["jobTitle"] == "Full Stack AI Engineer"
    assert found_app["company"] == "Pipeline Tech Inc"
    assert found_app["status"] in ["Applied", "AI Screened"]
    assert "stageHistory" in found_app
    assert "matchScore" in found_app

    # 7. Recruiter advances application to 'Shortlisted'
    status_update = client.patch(f"/api/v1/applications/{app_id}/status", headers=recruiter_headers, json={
        "status": "Shortlisted",
        "note": "Candidate shows strong React & Python alignment."
    })
    assert status_update.status_code == 200

    # 8. Student pipeline reflects the updated 'Shortlisted' status
    updated_apps_res = client.get("/api/v1/student/applications", headers=student_headers)
    assert updated_apps_res.status_code == 200
    updated_app = updated_apps_res.get_json()["applications"][0]
    assert updated_app["status"] == "Shortlisted"
    assert any(stage["stage"] == "Shortlisted" for stage in updated_app["stageHistory"])

def test_job_apply_alias_endpoint(client):
    db = get_db()
    student_email = "alias_student@test.edu"
    recruiter_email = "alias_recruiter@test.com"

    db.users.delete_many({"email": {"$in": [student_email, recruiter_email]}})
    db.jobs.delete_many({"company": "Alias Cloud Co"})
    db.applications.delete_many({"studentEmail": student_email})

    reg_student = client.post("/api/v1/auth/register", json={
        "name": "Alias Student",
        "email": student_email,
        "password": "Password123!",
        "role": "student",
        "skills": ["Python", "Flask", "Docker"]
    })
    student_token = reg_student.get_json()["token"]
    student_headers = {"Authorization": f"Bearer {student_token}"}

    reg_recruiter = client.post("/api/v1/auth/register", json={
        "name": "Alias Recruiter",
        "email": recruiter_email,
        "password": "Password123!",
        "role": "recruiter",
        "company": "Alias Cloud Co"
    })
    recruiter_token = reg_recruiter.get_json()["token"]
    recruiter_headers = {"Authorization": f"Bearer {recruiter_token}"}
    db.users.update_one({"email": recruiter_email}, {"$set": {"status": "active", "isVerified": True}})

    post_job = client.post("/api/v1/jobs", headers=recruiter_headers, json={
        "title": "Backend Systems Architect",
        "company": "Alias Cloud Co",
        "location": "Remote",
        "essentialSkills": ["Python", "Flask"]
    })
    job_id = post_job.get_json()["job"]["id"]

    # Apply via /jobs/:id/apply alias
    alias_apply = client.post(f"/api/v1/jobs/{job_id}/apply", headers=student_headers)
    assert alias_apply.status_code == 201
    assert alias_apply.get_json()["success"] is True

    # Retrieve via /api/v1/applications with student scope
    general_apps = client.get("/api/v1/applications", headers=student_headers)
    assert general_apps.status_code == 200
    assert len(general_apps.get_json()["applications"]) == 1
    assert general_apps.get_json()["applications"][0]["jobTitle"] == "Backend Systems Architect"

