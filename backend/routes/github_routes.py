"""
VerifiHire AI - GitHub Project Verification API Routes
Endpoints:
- POST /api/v1/github/connect      : Link GitHub username / token
- GET  /api/v1/github/connection   : Get student's linked GitHub account
- GET  /api/v1/github/repositories : List candidate's repositories
- POST /api/v1/github/analyze      : Analyze selected repo and generate evidence report
- GET  /api/v1/github/evidence     : Retrieve verified evidence matrix
- GET  /api/v1/github/evidence/<id>: Get single project evidence report
- DELETE /api/v1/github/evidence/<id>: Delete project evidence report
"""

from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import require_auth
from backend.services.github_service import GitHubVerificationService

github_bp = Blueprint("github_bp", __name__, url_prefix="/api/v1/github")

@github_bp.route("/connect", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def connect_github():
    """Links or updates student's GitHub username."""
    current_user = request.current_user
    db = get_db()
    data = request.get_json(silent=True) or {}
    username = data.get("username", "").strip()
    token = data.get("token", "").strip()  # Optional personal access token for higher rate limits
    
    if not username:
        return jsonify({"success": False, "error": "GitHub username is required"}), 400

    clean_user = username.lstrip("@").split("/")[-1].strip()
    student_id = str(current_user["_id"])
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    connection_doc = {
        "studentId": student_id,
        "username": clean_user,
        "tokenProvided": bool(token),
        "connectedAt": now_iso,
        "updatedAt": now_iso
    }
    if token:
        connection_doc["githubToken"] = token

    db.github_connections.update_one(
        {"studentId": student_id},
        {"$set": connection_doc},
        upsert=True
    )

    # Update student profile
    db.users.update_one(
        {"_id": ObjectId(student_id)},
        {"$set": {"githubUsername": clean_user, "githubConnected": True, "updatedAt": now_iso}}
    )

    return jsonify({
        "success": True,
        "message": f"Successfully connected GitHub profile @{clean_user}",
        "connection": {
            "username": clean_user,
            "connectedAt": now_iso,
            "hasToken": bool(token)
        }
    }), 200

@github_bp.route("/connection", methods=["GET"])
@github_bp.route("/status", methods=["GET"])
@require_auth(allowed_roles=["student", "recruiter", "college", "admin"])
def get_connection():
    """Returns the connected GitHub profile for the student."""
    current_user = request.current_user
    db = get_db()
    
    # If recruiter or college requests, they can supply studentId query param
    target_id = request.args.get("studentId")
    if target_id and current_user.get("role") in ["recruiter", "college", "admin"]:
        student_id = target_id
    else:
        student_id = str(current_user["_id"])

    connection = db.github_connections.find_one({"studentId": student_id})
    if not connection:
        return jsonify({
            "success": True,
            "connected": False,
            "connection": None
        }), 200

    return jsonify({
        "success": True,
        "connected": True,
        "connection": {
            "username": connection.get("username"),
            "connectedAt": connection.get("connectedAt"),
            "hasToken": connection.get("tokenProvided", False)
        }
    }), 200

@github_bp.route("/repositories", methods=["GET"])
@require_auth(allowed_roles=["student", "admin"])
def list_repositories():
    """Fetches candidate repositories from GitHub API."""
    current_user = request.current_user
    db = get_db()
    student_id = str(current_user["_id"])
    
    # Check for connected account or query param
    username = request.args.get("username", "").strip()
    token = None
    
    if not username:
        conn = db.github_connections.find_one({"studentId": student_id})
        if conn:
            username = conn.get("username")
            token = conn.get("githubToken")
        else:
            # Check user record
            username = current_user.get("githubUsername") or current_user.get("github")
    
    if not username:
        return jsonify({
            "success": False,
            "error": "No GitHub account connected. Please connect your GitHub username first."
        }), 400

    repos = GitHubVerificationService.fetch_user_repositories(username, token=token)
    return jsonify({
        "success": True,
        "username": username,
        "repositories": repos
    }), 200

@github_bp.route("/analyze", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def analyze_repository():
    """
    Analyzes a selected GitHub repository, generates evidence matrix, and saves to database.
    """
    current_user = request.current_user
    db = get_db()
    student_id = str(current_user["_id"])
    data = request.get_json(silent=True) or {}
    
    repo_name = data.get("repoName", "").strip()
    candidate_notes = data.get("candidateNotes", "").strip()
    custom_owner = data.get("owner", "").strip()

    if not repo_name:
        return jsonify({"success": False, "error": "Repository name (repoName) is required"}), 400

    # Determine repository owner
    conn = db.github_connections.find_one({"studentId": student_id})
    owner = custom_owner or (conn.get("username") if conn else "") or current_user.get("githubUsername") or "candidate"
    token = conn.get("githubToken") if conn else None

    # Perform repository verification analysis
    evidence_report = GitHubVerificationService.analyze_repository(
        owner=owner,
        repo_name=repo_name,
        token=token,
        candidate_notes=candidate_notes
    )

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    # Upsert into db.project_evidence
    evidence_doc = {
        "studentId": student_id,
        "studentName": current_user.get("name"),
        "studentEmail": current_user.get("email"),
        "owner": owner,
        "repoName": repo_name,
        "candidateNotes": candidate_notes,
        "report": evidence_report,
        "createdAt": now_iso,
        "updatedAt": now_iso
    }

    result = db.project_evidence.update_one(
        {"studentId": student_id, "repoName": repo_name},
        {"$set": evidence_doc},
        upsert=True
    )

    # Aggregate student's verified skills
    all_evidences = list(db.project_evidence.find({"studentId": student_id}))
    verified_skills = set()
    for ev in all_evidences:
        for item in ev.get("report", {}).get("evidenceMatrix", []):
            if item.get("status") == "Supported by available evidence":
                verified_skills.add(item.get("skill"))

    # Update student profile verification state
    db.users.update_one(
        {"_id": ObjectId(student_id)},
        {"$set": {
            "githubVerified": True,
            "verifiedProjectsCount": len(all_evidences),
            "verifiedSkills": list(verified_skills),
            "updatedAt": now_iso
        }}
    )

    return jsonify({
        "success": True,
        "message": f"Successfully analyzed and verified repository '{repo_name}'",
        "evidenceReport": evidence_report,
        "verifiedSkillsCount": len(verified_skills)
    }), 201

@github_bp.route("/evidence", methods=["GET"])
@require_auth(allowed_roles=["student", "recruiter", "college", "admin"])
def get_evidence():
    """Retrieves all verified project evidence reports for a student."""
    current_user = request.current_user
    db = get_db()
    target_id = request.args.get("studentId")
    
    # Recruiter, college, and admin can view candidate's evidence
    if target_id and current_user.get("role") in ["recruiter", "college", "admin"]:
        student_id = target_id
    else:
        student_id = str(current_user["_id"])

    evidence_cursor = db.project_evidence.find({"studentId": student_id}).sort("updatedAt", -1)
    evidences = []
    all_skills_supported = set()

    for doc in evidence_cursor:
        doc_id = str(doc["_id"])
        rep = doc.get("report", {})
        for item in rep.get("evidenceMatrix", []):
            if item.get("status") == "Supported by available evidence":
                all_skills_supported.add(item.get("skill"))
        evidences.append({
            "id": doc_id,
            "repoName": doc.get("repoName"),
            "owner": doc.get("owner"),
            "candidateNotes": doc.get("candidateNotes", ""),
            "report": rep,
            "createdAt": doc.get("createdAt"),
            "updatedAt": doc.get("updatedAt")
        })

    return jsonify({
        "success": True,
        "studentId": student_id,
        "totalProjects": len(evidences),
        "uniqueVerifiedSkills": list(all_skills_supported),
        "evidenceReports": evidences
    }), 200

@github_bp.route("/evidence/<evidence_id>", methods=["DELETE"])
@require_auth(allowed_roles=["student", "admin"])
def delete_evidence(evidence_id):
    """Deletes a specific project evidence record."""
    current_user = request.current_user
    db = get_db()
    student_id = str(current_user["_id"])

    query = {"_id": ObjectId(evidence_id)}
    if current_user.get("role") != "admin":
        query["studentId"] = student_id

    result = db.project_evidence.delete_one(query)
    if result.deleted_count == 0:
        return jsonify({"success": False, "error": "Evidence record not found"}), 404

    # Recalculate remaining verified skills
    remaining = list(db.project_evidence.find({"studentId": student_id}))
    verified_skills = set()
    for doc in remaining:
        for item in doc.get("report", {}).get("evidenceMatrix", []):
            if item.get("status") == "Supported by available evidence":
                verified_skills.add(item.get("skill"))

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    db.users.update_one(
        {"_id": ObjectId(student_id)},
        {"$set": {
            "githubVerified": len(remaining) > 0,
            "verifiedProjectsCount": len(remaining),
            "verifiedSkills": list(verified_skills),
            "updatedAt": now_iso
        }}
    )

    return jsonify({
        "success": True,
        "message": "Project evidence removed successfully."
    }), 200
