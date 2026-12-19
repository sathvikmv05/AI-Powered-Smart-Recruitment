"""
VerifiHire AI - AI Mock Interview Routes
Endpoints:
- GET  /api/v1/interviews/categories : List 6 interview types
- POST /api/v1/interviews/start      : Start interview and generate personalized questions
- POST /api/v1/interviews/answer     : Submit single answer and receive rubric feedback
- POST /api/v1/interviews/complete   : Complete interview, generate comprehensive report, save to DB
- GET  /api/v1/interviews/history    : Retrieve past mock interview sessions
"""

from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import require_auth
from backend.services.interview_service import InterviewService

interview_bp = Blueprint("interview_bp", __name__, url_prefix="/api/v1/interviews")

@interview_bp.route("/categories", methods=["GET"])
def get_categories():
    """Returns the 6 supported interview categories."""
    cats = InterviewService.get_categories()
    return jsonify({
        "success": True,
        "categories": cats
    }), 200

@interview_bp.route("/start", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def start_interview():
    """Initializes an interview session and returns personalized questions."""
    current_user = request.current_user
    db = get_db()
    student_id = str(current_user["_id"])
    data = request.get_json(silent=True) or {}

    category = data.get("category", "Technical Interview")
    target_role = data.get("targetRole") or current_user.get("targetRole") or "Software Developer"

    # Fetch verified project names for context
    evidences = list(db.project_evidence.find({"studentId": student_id}))
    project_names = [ev.get("repoName") for ev in evidences]

    questions = InterviewService.generate_interview_questions(
        category=category,
        target_role=target_role,
        student_name=current_user.get("name", "Candidate"),
        verified_projects=project_names
    )

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    # Create active session doc
    session_doc = {
        "studentId": student_id,
        "studentName": current_user.get("name"),
        "category": category,
        "targetRole": target_role,
        "questions": questions,
        "responses": [],
        "status": "In Progress",
        "createdAt": now_iso
    }

    res = db.mock_interviews.insert_one(session_doc)
    session_id = str(res.inserted_id)

    return jsonify({
        "success": True,
        "sessionId": session_id,
        "category": category,
        "targetRole": target_role,
        "questions": questions
    }), 201

@interview_bp.route("/answer", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def evaluate_answer():
    """Evaluates an answer to a question in an active interview session."""
    data = request.get_json(silent=True) or {}
    session_id = data.get("sessionId")
    question = data.get("question", "")
    answer = data.get("answer", "")
    category = data.get("category", "Technical Interview")
    target_role = data.get("targetRole", "Software Developer")

    if not answer:
        return jsonify({"success": False, "error": "Answer cannot be empty"}), 400

    evaluation = InterviewService.evaluate_answer(
        question=question,
        answer=answer,
        category=category,
        target_role=target_role
    )

    return jsonify({
        "success": True,
        "evaluation": evaluation
    }), 200

@interview_bp.route("/complete", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def complete_interview():
    """Finalizes the interview, aggregates performance report, and updates student profile."""
    current_user = request.current_user
    db = get_db()
    student_id = str(current_user["_id"])
    data = request.get_json(silent=True) or {}

    session_id = data.get("sessionId")
    answers = data.get("answers", [])  # list of {question, answer, evaluation}
    category = data.get("category", "Technical Interview")
    target_role = data.get("targetRole", "Software Developer")

    if not answers:
        return jsonify({"success": False, "error": "No interview answers provided"}), 400

    # Calculate average rubric scores across questions
    avg_score = round(sum(a.get("evaluation", {}).get("overallScore", 75) for a in answers) / len(answers))
    all_strengths = []
    all_improvements = []
    for a in answers:
        ev = a.get("evaluation", {})
        all_strengths.extend(ev.get("strengths", []))
        all_improvements.extend(ev.get("improvements", []))

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    report = {
        "studentId": student_id,
        "studentName": current_user.get("name"),
        "category": category,
        "targetRole": target_role,
        "overallScore": avg_score,
        "answersCount": len(answers),
        "strengths": list(dict.fromkeys(all_strengths))[:4],
        "improvements": list(dict.fromkeys(all_improvements))[:4],
        "answers": answers,
        "disclaimer": "AI feedback is generated for practice guidance only and does not represent an automated hiring decision.",
        "completedAt": now_iso
    }

    if session_id:
        try:
            db.mock_interviews.update_one(
                {"_id": ObjectId(session_id)},
                {"$set": {"report": report, "status": "Completed", "completedAt": now_iso}}
            )
        except Exception:
            db.mock_interviews.insert_one(report)
    else:
        db.mock_interviews.insert_one(report)

    # Update student profile
    db.users.update_one(
        {"_id": ObjectId(student_id)},
        {"$set": {
            "lastInterviewScore": avg_score,
            "lastInterviewDate": now_iso
        }}
    )

    return jsonify({
        "success": True,
        "message": f"Mock interview completed with an overall score of {avg_score}/100",
        "report": report
    }), 200

@interview_bp.route("/history", methods=["GET"])
@require_auth(allowed_roles=["student", "recruiter", "college", "admin"])
def get_interview_history():
    """Retrieves student's completed mock interview sessions."""
    current_user = request.current_user
    db = get_db()

    target_id = request.args.get("studentId")
    if target_id and current_user.get("role") in ["recruiter", "college", "admin"]:
        student_id = target_id
    else:
        student_id = str(current_user["_id"])

    cursor = db.mock_interviews.find({"studentId": student_id, "status": "Completed"}).sort("completedAt", -1).limit(10)
    history = []
    for doc in cursor:
        rep = doc.get("report") or doc
        history.append({
            "id": str(doc["_id"]),
            "category": rep.get("category"),
            "targetRole": rep.get("targetRole"),
            "overallScore": rep.get("overallScore"),
            "strengths": rep.get("strengths", []),
            "improvements": rep.get("improvements", []),
            "date": doc.get("completedAt") or doc.get("createdAt")
        })

    return jsonify({
        "success": True,
        "history": history
    }), 200
