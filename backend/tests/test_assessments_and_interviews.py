"""
VerifiHire AI - Coding Assessments & Mock Interview Test Suite
Verifies sandbox process isolation, timeout limits, rubric evaluations, and data recording.
"""

import pytest
from backend.app import create_app
from backend.database import get_db
from backend.security import create_access_token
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
def setup_student():
    db = get_db()
    db.users.delete_many({"email": "assessment_tester@verifihire.ai"})
    db.assessment_results.delete_many({"studentId": {"$exists": True}})
    db.mock_interviews.delete_many({"studentId": {"$exists": True}})

    res = db.users.insert_one({
        "name": "Assessment Student",
        "email": "assessment_tester@verifihire.ai",
        "role": "student",
        "college": "Stanford University",
        "department": "Computer Science",
        "targetRole": "Software Developer",
        "onboarding_completed": True
    })
    student_id = str(res.inserted_id)
    token = create_access_token(student_id, "student", "assessment_tester@verifihire.ai")

    yield {"id": student_id, "token": token, "email": "assessment_tester@verifihire.ai"}

    # Cleanup
    db.users.delete_many({"email": "assessment_tester@verifihire.ai"})
    db.assessment_results.delete_many({"studentId": student_id})
    db.mock_interviews.delete_many({"studentId": student_id})

def test_sandbox_execution_and_timeout():
    # 1. Normal execution
    code = "import sys\nprint('VERIFIED_SANDBOX')\n"
    res = CodeSandboxService.execute_code("python", code)
    assert res["success"] is True
    assert res["status"] == "SUCCESS"
    assert "VERIFIED_SANDBOX" in res["stdout"]

    # 2. Timeout test (simulates non-terminating while loop)
    infinite_loop = "import time\nwhile True: time.sleep(0.1)\n"
    res_timeout = CodeSandboxService.execute_code("python", infinite_loop, timeout=1.0)
    assert res_timeout["success"] is False
    assert res_timeout["status"] == "TIME_LIMIT_EXCEEDED"

def test_assessment_endpoints(client, setup_student):
    token = setup_student["token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # 1. List problems
    res = client.get("/api/v1/assessments/problems", headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert len(data["problems"]) > 0
    prob_1 = data["problems"][0]
    prob_id = prob_1["id"]

    # Ensure hidden test cases are NOT exposed in public problem list
    for tc in prob_1["testCases"]:
        assert tc.get("isHidden") is False

    # 2. Run valid solution
    valid_python = prob_1["starterTemplates"]["python"]
    res_run = client.post("/api/v1/assessments/run", json={
        "problemId": prob_id,
        "language": "python",
        "sourceCode": valid_python
    }, headers=headers)
    assert res_run.status_code == 200
    run_data = res_run.get_json()
    assert run_data["success"] is True
    assert run_data["runResult"]["allPassed"] is True

    # 3. Submit solution
    res_sub = client.post("/api/v1/assessments/submit", json={
        "problemId": prob_id,
        "language": "python",
        "sourceCode": valid_python
    }, headers=headers)
    assert res_sub.status_code == 201
    sub_data = res_sub.get_json()
    assert sub_data["success"] is True
    assert sub_data["submission"]["score"] == 100

    # 4. Get results
    res_res = client.get("/api/v1/assessments/results", headers={"Authorization": f"Bearer {token}"})
    assert res_res.status_code == 200
    assert len(res_res.get_json()["results"]) == 1

def test_mock_interview_lifecycle(client, setup_student):
    token = setup_student["token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # 1. Categories
    res_cats = client.get("/api/v1/interviews/categories")
    assert res_cats.status_code == 200
    cats = res_cats.get_json()["categories"]
    assert len(cats) == 6

    # 2. Start interview
    start_payload = {
        "category": "Technical Interview",
        "targetRole": "Software Developer"
    }
    res_start = client.post("/api/v1/interviews/start", json=start_payload, headers=headers)
    assert res_start.status_code == 201
    start_data = res_start.get_json()
    assert start_data["success"] is True
    session_id = start_data["sessionId"]
    assert len(start_data["questions"]) >= 2
    q1 = start_data["questions"][0]["question"]

    # 3. Answer question
    ans_payload = {
        "sessionId": session_id,
        "question": q1,
        "answer": "Asynchronous I/O uses a single event loop to multiplex socket connections without thread context switching, whereas multi-threading delegates concurrency to OS kernel threads.",
        "category": "Technical Interview",
        "targetRole": "Software Developer"
    }
    res_ans = client.post("/api/v1/interviews/answer", json=ans_payload, headers=headers)
    assert res_ans.status_code == 200
    ev = res_ans.get_json()["evaluation"]
    assert 0 <= ev["overallScore"] <= 100
    assert "technicalCorrectness" in ev
    assert "conceptualDepth" in ev
    assert "problemSolving" in ev
    assert "communicationClarity" in ev
    assert "feedback" in ev

    # 4. Complete interview
    comp_payload = {
        "sessionId": session_id,
        "category": "Technical Interview",
        "targetRole": "Software Developer",
        "answers": [
            {"question": q1, "answer": ans_payload["answer"], "evaluation": ev}
        ]
    }
    res_comp = client.post("/api/v1/interviews/complete", json=comp_payload, headers=headers)
    assert res_comp.status_code == 200
    comp_data = res_comp.get_json()
    assert comp_data["success"] is True
    assert "report" in comp_data
    assert comp_data["report"]["overallScore"] > 0
    assert len(comp_data["report"]["strengths"]) > 0

    # 5. Get history
    res_hist = client.get("/api/v1/interviews/history", headers={"Authorization": f"Bearer {token}"})
    assert res_hist.status_code == 200
    assert len(res_hist.get_json()["history"]) >= 1
