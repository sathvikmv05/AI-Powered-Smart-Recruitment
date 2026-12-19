"""
Resume Upload & AI Parsing Routes
Secure file handling, pdfplumber extraction, skill identification, and ATS quality scoring.
"""

import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from bson import ObjectId
from flask import Blueprint, request, jsonify, send_file
from werkzeug.utils import secure_filename
from backend.config import Config
from backend.database import get_db
from backend.security import require_auth, log_audit_event
from backend.services.resume_parser_service import extract_text_from_file, parse_resume_content
from backend.services.gemini_service import analyze_resume_with_gemini
from backend.services.notification_service import notify_user

resumes_bp = Blueprint("resumes", __name__, url_prefix="/api/v1/resumes")

def allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in Config.ALLOWED_EXTENSIONS

@resumes_bp.route("/upload", methods=["POST"])
@require_auth()
def upload_resume():
    user = request.current_user
    
    if "resume" not in request.files and "file" not in request.files:
        return jsonify({"error": "Bad Request", "message": "No file uploaded in form data."}), 400
        
    file = request.files.get("resume") or request.files.get("file")
    if file.filename == "":
        return jsonify({"error": "Bad Request", "message": "No file selected."}), 400
        
    if not allowed_file(file.filename):
        return jsonify({
            "error": "Bad Request", 
            "message": f"Invalid file format. Allowed extensions: {', '.join(Config.ALLOWED_EXTENSIONS)}"
        }), 400
        
    original_name = secure_filename(file.filename)
    extension = original_name.rsplit(".", 1)[1].lower()
    unique_filename = f"{uuid.uuid4().hex}.{extension}"
    save_path = Path(Config.UPLOAD_FOLDER) / unique_filename
    
    file.save(str(save_path))
    
    # Extract text from file using pdfplumber
    raw_text = extract_text_from_file(save_path)
    
    # Try Gemini if key is provided, or use local deterministic NLP
    analysis = analyze_resume_with_gemini(raw_text)
    if not analysis:
        analysis = parse_resume_content(raw_text)
        
    # Save record to database and synchronize previous resume replacements
    db = get_db()
    user_id_str = str(user.get("_id", user.get("id")))

    # Remove/unlink prior physical resume files to guarantee old resumes never linger or collide
    try:
        prior_resumes = list(db.resumes.find({"userId": user_id_str}))
        for pr in prior_resumes:
            pr_path = pr.get("filePath")
            if pr_path:
                p = Path(pr_path)
                if p.exists() and p != save_path:
                    try:
                        p.unlink()
                    except Exception as unl_err:
                        print(f"Old resume cleanup note: {unl_err}")
        # Clear previous resume docs for this user so only the current active resume remains
        db.resumes.delete_many({"userId": user_id_str})
    except Exception as cleanup_err:
        print(f"Resume synchronization cleanup note: {cleanup_err}")

    resume_doc = {
        "userId": user_id_str,
        "originalFilename": original_name,
        "storedFilename": unique_filename,
        "filePath": str(save_path),
        "rawText": raw_text[:5000], # store preview
        "extractedSkills": analysis.get("extractedSkills", []),
        "resumeScore": analysis.get("resumeScore", 85),
        "experienceYears": analysis.get("experienceYears", 1),
        "education": analysis.get("education", ""),
        "strengths": analysis.get("strengths", []),
        "suggestedImprovements": analysis.get("suggestedImprovements", []),
        "uploadedAt": datetime.now(timezone.utc).timestamp()
    }
    
    res = db.resumes.insert_one(resume_doc)
    resume_id = str(res.inserted_id)
    
    # Synchronize student profile with the newly parsed resume metadata
    if user.get("role") == "student":
        db.users.update_one(
            {"_id": user["_id"]},
            {
                "$set": {
                    "skills": analysis.get("extractedSkills", []),
                    "resumeScore": analysis.get("resumeScore", 85),
                    "headline": analysis.get("headline", user.get("headline")),
                    "resumeId": resume_id,
                    "resumeFilename": original_name,
                    "resumeUploadedAt": datetime.now(timezone.utc).isoformat(),
                    "profile_complete": True
                }
            }
        )
        
    log_audit_event(str(user.get("_id")), user.get("role"), "RESUME_UPLOADED", f"Uploaded and synchronized resume {original_name}")
    
    # ── Notification Triggers: Resume Upload & AI Analysis Completed ─────────
    try:
        user_id_str = str(user.get("_id", user.get("id")))
        user_email = user.get("email")
        user_name = user.get("name", "Student")

        # 1. Dispatch Resume Upload Confirmation
        notify_user(
            user_id=user_id_str,
            event_type="resume_uploaded",
            recipient_email=user_email,
            recipient_name=user_name,
            context={
                "name": user_name,
                "filename": original_name,
                "title": "Resume Uploaded Successfully",
                "message": f"Your resume '{original_name}' was securely uploaded and parsed."
            },
            related_id=resume_id
        )

        # 2. Dispatch AI Resume Analysis Results
        resume_score = analysis.get("resumeScore", 85)
        extracted_skills = analysis.get("extractedSkills", [])
        strengths = analysis.get("strengths", [])
        improvements = analysis.get("suggestedImprovements", [])

        notify_user(
            user_id=user_id_str,
            event_type="resume_analyzed",
            recipient_email=user_email,
            recipient_name=user_name,
            context={
                "name": user_name,
                "score": resume_score,
                "skills": extracted_skills[:6],
                "strengths": strengths[:3],
                "improvements": improvements[:3],
                "title": f"AI ATS Analysis: {resume_score}/100 Score",
                "message": f"Your resume was analyzed with an ATS compatibility score of {resume_score}/100. {len(extracted_skills)} skills were identified."
            },
            related_id=resume_id
        )

        # 3. Check for high-matching jobs to recommend
        if extracted_skills and user.get("role") == "student":
            from backend.services.ai_matching_service import calculate_job_match
            active_jobs = list(db.jobs.find({"status": "active"}).limit(10))
            matched_jobs = []
            for j in active_jobs:
                m = calculate_job_match(extracted_skills, j, resume_score)
                if m.get("score", 0) >= 80:
                    matched_jobs.append({
                        "title": j.get("title"),
                        "company": j.get("company"),
                        "matchScore": m.get("score"),
                        "location": j.get("location"),
                        "salary": j.get("salary"),
                        "matched_skills": m.get("essentialMatched", [])
                    })

            if matched_jobs:
                notify_user(
                    user_id=user_id_str,
                    event_type="job_recommendation",
                    recipient_email=user_email,
                    recipient_name=user_name,
                    context={
                        "name": user_name,
                        "jobs": matched_jobs[:3],
                        "title": f"{len(matched_jobs)} High Match Jobs Found!",
                        "message": f"We discovered {len(matched_jobs)} job openings matching your newly parsed technical profile with 80%+ compatibility."
                    },
                    related_id=resume_id
                )
    except Exception as notif_err:
        print(f"Resume notification trigger warning: {notif_err}")
    
    return jsonify({
        "success": True,
        "message": "Resume uploaded and analyzed successfully.",
        "resumeId": resume_id,
        "filename": original_name,
        "analysis": analysis
    }), 201

@resumes_bp.route("/parse-text", methods=["POST"])
def parse_text():
    data = request.get_json() or {}
    text = data.get("text", "")
    if not text:
        return jsonify({"error": "Bad Request", "message": "Text content is required."}), 400
        
    analysis = analyze_resume_with_gemini(text)
    if not analysis:
        analysis = parse_resume_content(text)
        
    return jsonify({
        "success": True,
        "analysis": analysis
    }), 200

@resumes_bp.route("/<resume_id>/file", methods=["GET"])
@require_auth()
def get_resume_file(resume_id):
    user = request.current_user
    db = get_db()
    
    resume_doc = None
    try:
        from bson import ObjectId
        resume_doc = db.resumes.find_one({"_id": ObjectId(resume_id)})
    except Exception:
        resume_doc = db.resumes.find_one({"storedFilename": resume_id})
        
    if not resume_doc:
        return jsonify({"error": "Not Found", "message": "Resume document not found."}), 404
        
    # Authorization check: only owner, recruiters, colleges, or admin
    owner_id = resume_doc.get("userId")
    user_id = str(user.get("_id", user.get("id")))
    if user.get("role") not in ["admin", "recruiter", "college"] and owner_id != user_id:
        return jsonify({"error": "Forbidden", "message": "Access to private candidate resume denied."}), 403
        
    path = Path(resume_doc.get("filePath", ""))
    if not path.exists():
        return jsonify({"error": "Not Found", "message": "Stored resume file missing on disk."}), 404
        
    return send_file(
        str(path),
        as_attachment=True,
        download_name=resume_doc.get("originalFilename", "resume.pdf")
    )

@resumes_bp.route("/latest", methods=["GET"])
@resumes_bp.route("/analysis", methods=["GET"])
@require_auth()
def get_latest_resume_analysis():
    """Retrieves the latest parsed resume record and extraction metadata for authenticated user."""
    user = request.current_user
    db = get_db()
    user_id = str(user.get("_id", user.get("id")))

    resume = None
    if user.get("resumeId"):
        try:
            resume = db.resumes.find_one({"_id": ObjectId(user["resumeId"])})
        except Exception:
            pass
    if not resume:
        resume = db.resumes.find_one({"userId": user_id}, sort=[("uploadedAt", -1)])
    if not resume:
        return jsonify({
            "success": True,
            "hasResume": False,
            "analysis": None
        }), 200

    return jsonify({
        "success": True,
        "hasResume": True,
        "resumeId": str(resume["_id"]),
        "originalFilename": resume.get("originalFilename"),
        "analysis": {
            "extractedSkills": resume.get("extractedSkills", []),
            "resumeScore": resume.get("resumeScore", 80),
            "experienceYears": resume.get("experienceYears", 1),
            "education": resume.get("education", ""),
            "strengths": resume.get("strengths", []),
            "suggestedImprovements": resume.get("suggestedImprovements", []),
            "uploadedAt": resume.get("uploadedAt")
        }
    }), 200

@resumes_bp.route("/extracted-data", methods=["PUT"])
@require_auth()
def update_extracted_data():
    """Allows student to correct or update inaccurate resume extractions without modifying underlying file."""
    user = request.current_user
    db = get_db()
    user_id = str(user.get("_id", user.get("id")))
    data = request.get_json(silent=True) or {}

    allowed_updates = {}
    if "skills" in data and isinstance(data["skills"], list):
        allowed_updates["extractedSkills"] = data["skills"]
    if "education" in data:
        allowed_updates["education"] = str(data["education"]).strip()
    if "experienceYears" in data:
        try:
            allowed_updates["experienceYears"] = int(data["experienceYears"])
        except ValueError:
            pass

    if not allowed_updates:
        return jsonify({"success": False, "error": "No valid fields provided for update"}), 400

    # Update latest resume doc
    res = db.resumes.update_one(
        {"userId": user_id},
        {"$set": allowed_updates},
        sort=[("uploadedAt", -1)]
    )

    # Sync with student user profile if skills updated
    if "extractedSkills" in allowed_updates and user.get("role") == "student":
        db.users.update_one(
            {"_id": user["_id"]},
            {"$set": {"skills": allowed_updates["extractedSkills"]}}
        )

    return jsonify({
        "success": True,
        "message": "Extracted resume information corrected successfully.",
        "updated": allowed_updates
    }), 200

