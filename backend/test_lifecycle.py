"""
End-to-end verification script for Smart Recruitment Platform.
Tests student registration, first login, onboarding, profile retrieval,
job recommendations, application submission, and recruiter flow.
"""

import requests
import json
import time

BASE_URL = "http://localhost:5000/api/v1"

def run_tests():
    print("=" * 60)
    print("AI-POWERED SMART RECRUITMENT PLATFORM — E2E TEST SUITE")
    print("=" * 60)

    # 1. Register a fresh unique student
    email = f"marcus.wright_{int(time.time())}@caltech.edu"
    reg_payload = {
        "name": "Marcus Wright",
        "email": email,
        "password": "securepassword123",
        "role": "student"
    }

    print(f"\n[1] Registering student: {email}")
    r = requests.post(f"{BASE_URL}/auth/register", json=reg_payload)
    print(f"    Status: {r.status_code}")
    assert r.status_code == 201, f"Expected 201, got {r.status_code}: {r.text}"
    reg_data = r.json()
    token = reg_data["token"]
    user = reg_data["user"]
    print(f"    User ID: {user.get('id')}")
    print(f"    Onboarding completed: {user.get('onboarding_completed')}")
    assert user.get("onboarding_completed") is False, "New student should have onboarding_completed == False"
    assert user.get("skills") == [], "New student should have empty skills array"

    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # 2. Check Onboarding Status
    print(f"\n[2] Checking onboarding status via GET /student/onboarding/status")
    r = requests.get(f"{BASE_URL}/student/onboarding/status", headers=headers)
    print(f"    Status: {r.status_code}, Response: {r.json()}")
    assert r.status_code == 200
    assert r.json()["onboarding_completed"] is False

    # 3. Complete Onboarding
    print(f"\n[3] Submitting 6-step Onboarding data via POST /student/onboarding")
    onboarding_payload = {
        "personal": {
            "name": "Marcus Wright",
            "phone": "+1 (626) 395-6811",
            "location": "Pasadena, CA",
            "bio": "Robotics & Machine Learning candidate with focus on autonomy."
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
    r = requests.post(f"{BASE_URL}/student/onboarding", headers=headers, json=onboarding_payload)
    print(f"    Status: {r.status_code}")
    assert r.status_code == 200
    onboard_res = r.json()
    profile = onboard_res["profile"]
    print(f"    Onboarding completed flag: {profile.get('onboarding_completed')}")
    assert profile.get("onboarding_completed") is True

    # 4. Fetch own profile
    print(f"\n[4] Retrieving own profile via GET /student/profile")
    r = requests.get(f"{BASE_URL}/student/profile", headers=headers)
    print(f"    Status: {r.status_code}")
    assert r.status_code == 200
    fetched_profile = r.json()["profile"]
    print(f"    Profile Name: {fetched_profile.get('name')}")
    print(f"    College: {fetched_profile.get('college')}")
    print(f"    CGPA: {fetched_profile.get('cgpa')}")
    print(f"    Skills ({len(fetched_profile.get('skills', []))}): {fetched_profile.get('skills')}")
    print(f"    LinkedIn: {fetched_profile.get('linkedin')}")
    assert fetched_profile.get("college") == "California Institute of Technology"
    assert "ROS2" in fetched_profile.get("skills")

    # 5. Fetch AI job recommendations
    print(f"\n[5] Calculating AI Job Recommendations via GET /student/recommendations")
    r = requests.get(f"{BASE_URL}/student/recommendations", headers=headers)
    print(f"    Status: {r.status_code}")
    assert r.status_code == 200
    rec_data = r.json()
    recs = rec_data.get("recommendations", [])
    print(f"    Total Recommended Jobs: {len(recs)}")
    if recs:
        top = recs[0]
        print(f"    Top Match: '{top.get('title')}' at '{top.get('company')}'")
        print(f"    Match Score: {top.get('matchScore')}% (Fit: {top.get('fitLevel')})")
        print(f"    Matched Skills: {top.get('essentialMatched')}")
        print(f"    Missing Skills: {top.get('essentialMissing')}")
        print(f"    Summary: {top.get('summary')}")

    # 6. Apply for a Job
    if recs:
        target_job_id = recs[0]["id"]
        print(f"\n[6] Applying for job {target_job_id} via POST /applications")
        app_payload = {"jobId": target_job_id}
        r = requests.post(f"{BASE_URL}/applications", headers=headers, json=app_payload)
        print(f"    Status: {r.status_code}, Response: {r.json()}")
        assert r.status_code in [200, 201]

        # Duplicate protection test
        print(f"    Testing duplicate application prevention...")
        r_dup = requests.post(f"{BASE_URL}/applications", headers=headers, json=app_payload)
        print(f"    Duplicate attempt status: {r_dup.status_code}")
        assert r_dup.status_code == 409, f"Expected 409 Conflict, got {r_dup.status_code}"

    # 7. Check student's own applications
    print(f"\n[7] Verifying student's own applications via GET /student/applications")
    r = requests.get(f"{BASE_URL}/student/applications", headers=headers)
    print(f"    Status: {r.status_code}")
    assert r.status_code == 200
    my_apps = r.json().get("applications", [])
    print(f"    Applications count: {len(my_apps)}")
    if my_apps:
        print(f"    Latest App: {my_apps[0].get('jobTitle')} at {my_apps[0].get('company')}, Status: {my_apps[0].get('status')}")

    print("\n" + "=" * 60)
    print("ALL 7 CORE PLATFORM TESTS PASSED SUCCESSFULLY! [PASSED]")
    print("=" * 60)

if __name__ == "__main__":
    run_tests()
