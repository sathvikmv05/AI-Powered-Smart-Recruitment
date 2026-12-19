"""
VerifiHire AI - Career Readiness & Learning Roadmap Routes
Endpoints:
- GET  /api/v1/readiness/roles    : List 7 standard role frameworks
- GET  /api/v1/readiness          : Get student's current career readiness & skill gap report
- POST /api/v1/readiness/evaluate : Trigger deterministic readiness evaluation for target role
- GET  /api/v1/readiness/history  : Historical readiness trends
- GET  /api/v1/roadmap            : Get candidate's personalized learning roadmap
- POST /api/v1/roadmap/generate   : Generate/re-generate roadmap based on latest skill gaps
- PUT  /api/v1/roadmap/progress   : Update module completion status
"""

from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import require_auth
from backend.services.readiness_service import CareerReadinessService, ROLE_FRAMEWORKS

readiness_bp = Blueprint("readiness_bp", __name__, url_prefix="/api/v1")

@readiness_bp.route("/readiness/roles", methods=["GET"])
def get_roles():
    """Returns all 7 configurable role frameworks and their required skill profiles."""
    roles = CareerReadinessService.get_supported_roles()
    return jsonify({
        "success": True,
        "roles": roles
    }), 200

@readiness_bp.route("/readiness", methods=["GET"])
@require_auth(allowed_roles=["student", "recruiter", "college", "admin"])
def get_readiness():
    """Retrieves the latest career readiness and skill gap evaluation for student."""
    current_user = request.current_user
    db = get_db()

    target_id = request.args.get("studentId")
    if target_id and current_user.get("role") in ["recruiter", "college", "admin"]:
        student_id = target_id
        student = db.users.find_one({"_id": ObjectId(student_id)})
    else:
        student_id = str(current_user["_id"])
        student = current_user

    if not student:
        return jsonify({"success": False, "error": "Student not found"}), 404

    # Fetch latest readiness report
    latest_report = db.readiness_reports.find_one(
        {"studentId": student_id},
        sort=[("createdAt", -1)]
    )

    if not latest_report:
        # Generate initial evaluation
        target_role = student.get("targetRole") or student.get("preferredJobRole") or "Full Stack Developer"
        evaluation = _run_evaluation(student, target_role, db)
        return jsonify({
            "success": True,
            "readiness": evaluation
        }), 200

    report_data = latest_report.get("report", {})
    return jsonify({
        "success": True,
        "readiness": report_data
    }), 200

@readiness_bp.route("/readiness/evaluate", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def evaluate_readiness():
    """Performs deterministic evaluation for a target role."""
    current_user = request.current_user
    db = get_db()
    data = request.get_json(silent=True) or {}
    
    target_role = data.get("targetRole") or current_user.get("targetRole") or "Software Developer"
    if target_role not in ROLE_FRAMEWORKS:
        target_role = "Software Developer"

    evaluation = _run_evaluation(current_user, target_role, db)
    return jsonify({
        "success": True,
        "message": f"Career readiness evaluated for '{target_role}'",
        "readiness": evaluation
    }), 200

@readiness_bp.route("/readiness/history", methods=["GET"])
@require_auth(allowed_roles=["student", "college", "admin"])
def get_readiness_history():
    """Returns historical readiness evaluations for student."""
    current_user = request.current_user
    db = get_db()

    target_id = request.args.get("studentId")
    if target_id and current_user.get("role") in ["college", "admin"]:
        student_id = target_id
    else:
        student_id = str(current_user["_id"])

    cursor = db.readiness_reports.find({"studentId": student_id}).sort("createdAt", -1).limit(10)
    history = []
    for doc in cursor:
        rep = doc.get("report", {})
        history.append({
            "targetRole": doc.get("targetRole"),
            "score": rep.get("overallReadinessScore"),
            "tier": rep.get("readinessTier"),
            "date": doc.get("createdAt")
        })

    return jsonify({
        "success": True,
        "history": history
    }), 200

@readiness_bp.route("/roadmap", methods=["GET"])
@require_auth(allowed_roles=["student", "recruiter", "college", "admin"])
def get_roadmap():
    """Retrieves candidate's active learning roadmap."""
    current_user = request.current_user
    db = get_db()

    target_id = request.args.get("studentId")
    if target_id and current_user.get("role") in ["recruiter", "college", "admin"]:
        student_id = target_id
    else:
        student_id = str(current_user["_id"])

    roadmap = db.learning_roadmaps.find_one({"studentId": student_id})
    if not roadmap:
        # Generate initial roadmap based on readiness
        target_role = current_user.get("targetRole") or "Full Stack Developer"
        eval_doc = db.readiness_reports.find_one({"studentId": student_id}, sort=[("createdAt", -1)])
        gap_summary = eval_doc.get("report", {}).get("gapSummary", {}) if eval_doc else {}
        roadmap_data = CareerReadinessService.generate_learning_roadmap(target_role, gap_summary)
        
        roadmap_doc = {
            "studentId": student_id,
            "roadmap": roadmap_data,
            "createdAt": roadmap_data["createdAt"],
            "updatedAt": roadmap_data["updatedAt"]
        }
        db.learning_roadmaps.update_one({"studentId": student_id}, {"$set": roadmap_doc}, upsert=True)
        return jsonify({
            "success": True,
            "roadmap": roadmap_data
        }), 200

    return jsonify({
        "success": True,
        "roadmap": roadmap.get("roadmap", {})
    }), 200

@readiness_bp.route("/roadmap/generate", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def generate_roadmap():
    """Generates an updated personalized roadmap based on latest skill gaps."""
    current_user = request.current_user
    db = get_db()
    student_id = str(current_user["_id"])
    data = request.get_json(silent=True) or {}

    target_role = data.get("targetRole") or current_user.get("targetRole") or "Full Stack Developer"
    eval_doc = db.readiness_reports.find_one({"studentId": student_id, "targetRole": target_role}, sort=[("createdAt", -1)])
    if not eval_doc:
        eval_doc = db.readiness_reports.find_one({"studentId": student_id}, sort=[("createdAt", -1)])

    gap_summary = eval_doc.get("report", {}).get("gapSummary", {}) if eval_doc else {}
    roadmap_data = CareerReadinessService.generate_learning_roadmap(target_role, gap_summary)

    db.learning_roadmaps.update_one(
        {"studentId": student_id},
        {"$set": {
            "studentId": student_id,
            "roadmap": roadmap_data,
            "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
        }},
        upsert=True
    )

    return jsonify({
        "success": True,
        "message": f"Personalized learning roadmap generated for '{target_role}'",
        "roadmap": roadmap_data
    }), 201

@readiness_bp.route("/roadmap/progress", methods=["PUT"])
@require_auth(allowed_roles=["student", "admin"])
def update_roadmap_progress():
    """Updates status for a specific roadmap module."""
    current_user = request.current_user
    db = get_db()
    student_id = str(current_user["_id"])
    data = request.get_json(silent=True) or {}

    module_id = data.get("moduleId")
    completed = data.get("completed", True)

    if not module_id:
        return jsonify({"success": False, "error": "moduleId is required"}), 400

    roadmap_doc = db.learning_roadmaps.find_one({"studentId": student_id})
    if not roadmap_doc:
        return jsonify({"success": False, "error": "No active roadmap found"}), 404

    roadmap_data = roadmap_doc.get("roadmap", {})
    modules = roadmap_data.get("modules", [])

    module_found = False
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    for mod in modules:
        if mod.get("id") == module_id:
            mod["completed"] = bool(completed)
            mod["status"] = "Completed" if completed else "In Progress"
            mod["completedAt"] = now_iso if completed else None
            module_found = True
            break

    if not module_found:
        return jsonify({"success": False, "error": "Module not found in roadmap"}), 404

    completed_count = sum(1 for m in modules if m.get("completed"))
    total_count = len(modules)
    progress_pct = round((completed_count / total_count) * 100) if total_count > 0 else 0

    roadmap_data["completedModules"] = completed_count
    roadmap_data["progressPercentage"] = progress_pct
    roadmap_data["updatedAt"] = now_iso

    db.learning_roadmaps.update_one(
        {"studentId": student_id},
        {"$set": {"roadmap": roadmap_data, "updatedAt": now_iso}}
    )

    return jsonify({
        "success": True,
        "message": "Module progress updated successfully.",
        "progressPercentage": progress_pct,
        "completedModules": completed_count,
        "totalModules": total_count
    }), 200

def _run_evaluation(student: dict, target_role: str, db) -> dict:
    """Internal helper to aggregate evidence and compute deterministic readiness."""
    student_id = str(student.get("_id", student.get("id")))

    # 1. Declared skills
    declared_skills = student.get("skills", [])
    if isinstance(student.get("skillsTaxonomy"), dict):
        for v in student["skillsTaxonomy"].values():
            if isinstance(v, list):
                declared_skills.extend(v)

    # 2. Resume skills
    resume_skills = []
    latest_resume = db.resumes.find_one({"userId": student_id}, sort=[("uploadedAt", -1)])
    if latest_resume:
        resume_skills = latest_resume.get("extractedSkills", [])

    # 3. GitHub verified skills
    github_skills = []
    evidences = list(db.project_evidence.find({"studentId": student_id}))
    for ev in evidences:
        for item in ev.get("report", {}).get("evidenceMatrix", []):
            if item.get("status") == "Supported by available evidence":
                github_skills.append(item.get("skill"))

    # 4. Assessment results
    assessments = list(db.assessment_results.find({"studentId": student_id}))

    # 5. Mock interviews
    interviews = list(db.mock_interviews.find({"studentId": student_id}))

    # Deterministic calculation
    evaluation = CareerReadinessService.evaluate_candidate_readiness(
        target_role=target_role,
        declared_skills=declared_skills,
        resume_skills=resume_skills,
        verified_github_skills=github_skills,
        assessment_results=assessments,
        mock_interview_results=interviews
    )

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    # Store evaluation snapshot
    db.readiness_reports.insert_one({
        "studentId": student_id,
        "targetRole": target_role,
        "report": evaluation,
        "createdAt": now_iso
    })

    # Update student profile
    db.users.update_one(
        {"_id": ObjectId(student_id)},
        {"$set": {
            "targetRole": target_role,
            "readinessScore": evaluation["overallReadinessScore"],
            "readinessTier": evaluation["readinessTier"],
            "updatedAt": now_iso
        }}
    )

    return evaluation
