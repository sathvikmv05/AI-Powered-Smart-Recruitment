"""
VerifiHire AI - Coding Assessment Routes
Endpoints:
- GET  /api/v1/assessments/problems     : List problems
- GET  /api/v1/assessments/problems/<id>: Problem details & starter code
- POST /api/v1/assessments/run          : Dry-run test cases in isolated sandbox
- POST /api/v1/assessments/submit       : Full evaluation against hidden test cases and record results
- GET  /api/v1/assessments/results      : Student's assessment history
"""

from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import require_auth
from backend.services.assessment_service import AssessmentService
from backend.services.code_sandbox_service import CodeSandboxService

assessment_bp = Blueprint("assessment_bp", __name__, url_prefix="/api/v1/assessments")

@assessment_bp.route("/problems", methods=["GET"])
@require_auth(allowed_roles=["student", "recruiter", "college", "admin"])
def list_problems():
    """Lists coding problems filtered by role target or difficulty."""
    role_target = request.args.get("roleTarget")
    difficulty = request.args.get("difficulty")
    problems = AssessmentService.get_problems(role_target=role_target, difficulty=difficulty)
    return jsonify({
        "success": True,
        "problems": problems
    }), 200

@assessment_bp.route("/problems/<problem_id>", methods=["GET"])
@require_auth(allowed_roles=["student", "recruiter", "college", "admin"])
def get_problem(problem_id):
    """Retrieves full problem details with starter code and public test cases."""
    p = AssessmentService.get_problem_by_id(problem_id)
    if not p:
        return jsonify({"success": False, "error": "Problem not found"}), 404

    # Filter out hidden test cases for student view
    public_cases = [tc for tc in p["testCases"] if not tc.get("isHidden")]
    prob_data = dict(p)
    prob_data["testCases"] = public_cases

    return jsonify({
        "success": True,
        "problem": prob_data
    }), 200

@assessment_bp.route("/run", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def run_code():
    """Executes student code against public test cases only (dry-run)."""
    data = request.get_json(silent=True) or {}
    problem_id = data.get("problemId")
    language = data.get("language", "python")
    source_code = data.get("sourceCode", "")

    if not source_code:
        return jsonify({"success": False, "error": "Source code cannot be empty"}), 400

    p = AssessmentService.get_problem_by_id(problem_id)
    if not p:
        return jsonify({"success": False, "error": "Problem not found"}), 404

    # Run only against public test cases
    public_cases = [tc for tc in p["testCases"] if not tc.get("isHidden")]
    eval_result = CodeSandboxService.evaluate_test_cases(language, source_code, public_cases)

    return jsonify({
        "success": True,
        "runResult": eval_result
    }), 200

@assessment_bp.route("/submit", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def submit_solution():
    """Evaluates solution against all test cases (public + hidden) and saves result."""
    current_user = request.current_user
    db = get_db()
    student_id = str(current_user["_id"])
    data = request.get_json(silent=True) or {}

    problem_id = data.get("problemId")
    language = data.get("language", "python")
    source_code = data.get("sourceCode", "")

    if not source_code:
        return jsonify({"success": False, "error": "Source code cannot be empty"}), 400

    p = AssessmentService.get_problem_by_id(problem_id)
    if not p:
        return jsonify({"success": False, "error": "Problem not found"}), 404

    # Run against all test cases
    eval_result = CodeSandboxService.evaluate_test_cases(language, source_code, p["testCases"])
    score = eval_result["scorePercentage"]
    passed = eval_result["allPassed"]

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    # Record assessment submission in db.assessment_results
    result_doc = {
        "studentId": student_id,
        "studentName": current_user.get("name"),
        "problemId": problem_id,
        "problemTitle": p["title"],
        "category": p["category"],
        "roleTarget": p.get("roleTarget", "Software Developer"),
        "language": language,
        "score": score,
        "passed": passed,
        "passedCount": eval_result["passedCount"],
        "totalCount": eval_result["totalCount"],
        "totalExecutionTimeMs": eval_result["totalExecutionTimeMs"],
        "testCaseResults": eval_result["testCaseResults"],
        "createdAt": now_iso
    }

    db.assessment_results.insert_one(result_doc)

    # If passed (>= 70%), update student profile and trigger re-evaluation
    if score >= 70:
        db.users.update_one(
            {"_id": ObjectId(student_id)},
            {
                "$addToSet": {"assessmentBadges": f"{p['title']} ({language})"},
                "$set": {"lastAssessmentDate": now_iso}
            }
        )

    return jsonify({
        "success": True,
        "message": f"Assessment evaluated: {score}% test cases passed.",
        "submission": {
            "score": score,
            "passed": passed,
            "passedCount": eval_result["passedCount"],
            "totalCount": eval_result["totalCount"],
            "testCaseResults": eval_result["testCaseResults"]
        }
    }), 201

@assessment_bp.route("/results", methods=["GET"])
@require_auth(allowed_roles=["student", "recruiter", "college", "admin"])
def get_results():
    """Retrieves student assessment history."""
    current_user = request.current_user
    db = get_db()

    target_id = request.args.get("studentId")
    if target_id and current_user.get("role") in ["recruiter", "college", "admin"]:
        student_id = target_id
    else:
        student_id = str(current_user["_id"])

    cursor = db.assessment_results.find({"studentId": student_id}).sort("createdAt", -1).limit(20)
    results = []
    for doc in cursor:
        results.append({
            "id": str(doc["_id"]),
            "problemTitle": doc.get("problemTitle"),
            "category": doc.get("category"),
            "language": doc.get("language"),
            "score": doc.get("score"),
            "passed": doc.get("passed"),
            "passedCount": doc.get("passedCount"),
            "totalCount": doc.get("totalCount"),
            "date": doc.get("createdAt")
        })

    return jsonify({
        "success": True,
        "results": results
    }), 200
