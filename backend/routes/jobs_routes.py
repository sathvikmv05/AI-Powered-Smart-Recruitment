"""
Jobs Management Routes
Endpoints for creating, searching, updating, and generating job listings.
"""

from datetime import datetime
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import require_auth, log_audit_event
from backend.services.gemini_service import generate_job_description_with_gemini

jobs_bp = Blueprint("jobs", __name__, url_prefix="/api/v1/jobs")

def serialize_doc(doc: dict) -> dict:
    if not doc:
        return {}
    clean = dict(doc)
    if "_id" in clean:
        clean["id"] = str(clean["_id"])
        del clean["_id"]
    return clean

@jobs_bp.route("", methods=["GET"])
def get_jobs():
    search = request.args.get("search", "").strip()
    skill = request.args.get("skill", "").strip()
    status = request.args.get("status", "active")
    recruiter_id = request.args.get("recruiterId")
    
    query = {}
    if status and status != "all":
        query["status"] = status
    if recruiter_id:
        query["recruiterId"] = recruiter_id
        
    db = get_db()
    jobs_cursor = db.jobs.find(query).sort("postedDate", -1)
    jobs_list = [serialize_doc(j) for j in jobs_cursor]
    
    # In-memory filter for search and skill if provided
    if search:
        s_lower = search.lower()
        jobs_list = [
            j for j in jobs_list 
            if s_lower in j.get("title", "").lower() 
            or s_lower in j.get("company", "").lower()
            or s_lower in j.get("description", "").lower()
        ]
        
    if skill and skill.lower() != "all":
        sk_lower = skill.lower()
        jobs_list = [
            j for j in jobs_list
            if any(sk_lower in s.lower() for s in (j.get("essentialSkills", []) + j.get("secondarySkills", [])))
        ]
        
    return jsonify({
        "success": True,
        "count": len(jobs_list),
        "jobs": jobs_list
    }), 200

@jobs_bp.route("/<job_id>", methods=["GET"])
def get_job(job_id):
    db = get_db()
    job = None
    try:
        job = db.jobs.find_one({"_id": ObjectId(job_id)})
    except Exception:
        job = db.jobs.find_one({"id": job_id})
        
    if not job:
        return jsonify({"error": "Not Found", "message": "Job listing not found."}), 404
        
    return jsonify({"success": True, "job": serialize_doc(job)}), 200

@jobs_bp.route("", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def create_job():
    data = request.get_json() or {}
    user = request.current_user

    # Block unverified/pending recruiters
    if user.get("role") == "recruiter" and (user.get("status") == "pending" or user.get("isVerified") is False):
        return jsonify({
            "error": "Forbidden",
            "message": "Your recruiter account is pending administrative verification. Job posting permissions will be activated once your corporate credentials have been approved."
        }), 403
    
    title = data.get("title", "").strip()
    company = data.get("company", "").strip() or user.get("company", "Company")
    
    if not title:
        return jsonify({"error": "Bad Request", "message": "Job title is required."}), 400
        
    now_date = datetime.utcnow().strftime("%Y-%m-%d")
    
    new_job = {
        "title": title,
        "company": company,
        "recruiterId": str(user.get("_id", user.get("id"))),
        "recruiterName": user.get("name", "Hiring Lead"),
        "logo": data.get("logo") or "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80",
        "location": data.get("location", "Remote / Hybrid"),
        "type": data.get("type", "Full-Time"),
        "experienceLevel": data.get("experienceLevel", "Entry to Mid (0-3 Yrs)"),
        "salary": data.get("salary", "$130,000 - $165,000 + Equity"),
        "postedDate": now_date,
        "deadline": data.get("deadline", "2026-10-30"),
        "description": data.get("description", ""),
        "essentialSkills": data.get("essentialSkills", ["React", "TypeScript", "Python"]),
        "secondarySkills": data.get("secondarySkills", ["Docker", "PostgreSQL"]),
        "requirements": data.get("requirements", ["1+ years of experience in software development", "Proficiency in modern web stack"]),
        "perks": data.get("perks", ["Competitive compensation", "Health coverage", "Continuous learning stipend"]),
        "status": "active",
        "featured": bool(data.get("featured", False)),
        "applicantsCount": 0,
        "screeningThreshold": int(data.get("screeningThreshold", 75)),
        "approvedColleges": data.get("approvedColleges", ["col_1", "col_2"])
    }
    
    db = get_db()
    result = db.jobs.insert_one(new_job)
    new_job["id"] = str(result.inserted_id)
    
    log_audit_event(str(user.get("_id")), user.get("role"), "JOB_CREATED", f"Job {title} posted for {company}")
    
    return jsonify({
        "success": True,
        "message": "Job listing posted successfully.",
        "job": serialize_doc(new_job)
    }), 201

@jobs_bp.route("/<job_id>", methods=["PUT"])
@require_auth(allowed_roles=["recruiter", "admin"])
def update_job(job_id):
    data = request.get_json() or {}
    user = request.current_user
    db = get_db()
    
    job = None
    try:
        job = db.jobs.find_one({"_id": ObjectId(job_id)})
    except Exception:
        job = db.jobs.find_one({"id": job_id})
        
    if not job:
        return jsonify({"error": "Not Found", "message": "Job listing not found."}), 404
        
    # Check ownership unless admin
    if user.get("role") != "admin" and job.get("recruiterId") != str(user.get("_id")):
        return jsonify({"error": "Forbidden", "message": "You can only edit your own job postings."}), 403
        
    allowed_fields = [
        "title", "description", "salary", "location", "type", "experienceLevel",
        "essentialSkills", "secondarySkills", "requirements", "perks", "status",
        "screeningThreshold", "deadline"
    ]
    updates = {k: v for k, v in data.items() if k in allowed_fields}
    
    db.jobs.update_one({"_id": job["_id"]}, {"$set": updates})
    updated_job = db.jobs.find_one({"_id": job["_id"]})
    
    log_audit_event(str(user.get("_id")), user.get("role"), "JOB_UPDATED", f"Job {job_id} updated")
    
    return jsonify({
        "success": True,
        "message": "Job updated successfully.",
        "job": serialize_doc(updated_job)
    }), 200

@jobs_bp.route("/<job_id>", methods=["DELETE"])
@require_auth(allowed_roles=["recruiter", "admin"])
def delete_job(job_id):
    user = request.current_user
    db = get_db()
    
    job = None
    try:
        job = db.jobs.find_one({"_id": ObjectId(job_id)})
    except Exception:
        job = db.jobs.find_one({"id": job_id})
        
    if not job:
        return jsonify({"error": "Not Found", "message": "Job listing not found."}), 404
        
    if user.get("role") != "admin" and job.get("recruiterId") != str(user.get("_id")):
        return jsonify({"error": "Forbidden", "message": "You can only delete your own job postings."}), 403
        
    db.jobs.delete_one({"_id": job["_id"]})
    log_audit_event(str(user.get("_id")), user.get("role"), "JOB_DELETED", f"Job {job_id} deleted")
    
    return jsonify({"success": True, "message": "Job listing removed successfully."}), 200

@jobs_bp.route("/generate-description", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def generate_job_description():
    data = request.get_json() or {}
    prompt = data.get("prompt", "")
    role_title = data.get("roleTitle", "")
    
    # Try Gemini if configured
    gemini_result = generate_job_description_with_gemini(prompt, role_title)
    if gemini_result:
        return jsonify({"success": True, "source": "gemini", "jobData": gemini_result}), 200
        
    # Built-in intelligent template generator
    role = role_title or "Fullstack Software Engineer"
    generated = {
        "title": role,
        "experienceLevel": "Entry to Mid (0-3 Yrs)",
        "salary": "$135,000 - $170,000 + Equity",
        "description": f"We are seeking a high-caliber {role} to build and scale next-generation applications. You will architect high-throughput services, design reactive client components, and collaborate directly with product leads.",
        "essentialSkills": ["React", "TypeScript", "Node.js", "Python", "PostgreSQL"],
        "secondarySkills": ["Docker", "AWS", "FastAPI", "GraphQL", "TailwindCSS"],
        "requirements": [
            f"1+ years experience building production software with modern fullstack or distributed architectures.",
            "Solid grasp of data structures, algorithms, and clean system design.",
            "Passion for building intuitive, accessible user interfaces and robust APIs."
        ],
        "perks": [
            "Top-tier compensation and equity grants",
            "Comprehensive health, dental, and vision insurance",
            "Flexible remote work options with home setup stipend",
            "Continuous learning and conference budget"
        ],
        "screeningThreshold": 75
    }
    
    return jsonify({"success": True, "source": "local_nlp", "jobData": generated}), 200

@jobs_bp.route("/<job_id>/apply", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def apply_to_job(job_id):
    """Direct application endpoint under /jobs/:id/apply forwarding to application engine."""
    from backend.routes.applications_routes import apply_for_job
    # Inject jobId into json body if not present
    if not request.is_json:
        request.get_json = lambda silent=False: {"jobId": job_id}
    else:
        req_data = request.get_json(silent=True) or {}
        req_data["jobId"] = job_id
        request.get_json = lambda silent=False: req_data
    return apply_for_job()
