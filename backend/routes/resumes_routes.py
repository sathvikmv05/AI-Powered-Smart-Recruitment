
"""
Resume Upload & AI Parsing Routes
Secure file handling, PDF/TXT extraction, skill identification,
and evidence-based resume quality scoring.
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
from backend.services.resume_parser_service import (
    extract_text_from_file,
    parse_resume_content
)
from backend.services.notification_service import notify_user

resumes_bp = Blueprint("resumes", __name__, url_prefix="/api/v1/resumes")


def allowed_file(filename: str) -> bool:
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower()
        in Config.ALLOWED_EXTENSIONS
    )


@resumes_bp.route("/upload", methods=["POST"])
@require_auth()
def upload_resume():
    user = request.current_user

    if "resume" not in request.files and "file" not in request.files:
        return jsonify({
            "error": "Bad Request",
            "message": "No file uploaded in form data."
        }), 400

    file = request.files.get("resume") or request.files.get("file")

    if file.filename == "":
        return jsonify({
            "error": "Bad Request",
            "message": "No file selected."
        }), 400

    if not allowed_file(file.filename):
        return jsonify({
            "error": "Bad Request",
            "message": (
                "Invalid file format. Allowed extensions: "
                f"{', '.join(Config.ALLOWED_EXTENSIONS)}"
            )
        }), 400

    original_name = secure_filename(file.filename)
    extension = original_name.rsplit(".", 1)[1].lower()

    unique_filename = f"{uuid.uuid4().hex}.{extension}"
    save_path = Path(Config.UPLOAD_FOLDER) / unique_filename

    save_path.parent.mkdir(parents=True, exist_ok=True)
    file.save(str(save_path))

    try:
        raw_text = extract_text_from_file(save_path)

        # Local parser is authoritative for all resume analysis.
        analysis = parse_resume_content(raw_text)

        db = get_db()
        user_id_str = str(user.get("_id", user.get("id")))

        # Remove previous resume files and records.
        try:
            prior_resumes = list(
                db.resumes.find({"userId": user_id_str})
            )

            for prior in prior_resumes:
                prior_path = prior.get("filePath")

                if prior_path:
                    old_path = Path(prior_path)

                    if old_path.exists() and old_path != save_path:
                        try:
                            old_path.unlink()
                        except Exception as cleanup_error:
                            print(
                                f"Old resume cleanup note: {cleanup_error}"
                            )

            db.resumes.delete_many({"userId": user_id_str})

        except Exception as cleanup_error:
            print(f"Resume synchronization warning: {cleanup_error}")

        resume_score = int(analysis.get("resumeScore", 0))
        extracted_skills = analysis.get("extractedSkills", [])

        resume_doc = {
            "userId": user_id_str,
            "originalFilename": original_name,
            "storedFilename": unique_filename,
            "filePath": str(save_path),
            "rawText": raw_text[:5000],
            "extractedSkills": extracted_skills,
            "technicalSkills": analysis.get("technicalSkills", extracted_skills),
            "softSkills": analysis.get("softSkills", []),
            "fullName": analysis.get("fullName", ""),
            "email": analysis.get("email", ""),
            "phone": analysis.get("phone", ""),
            "resumeScore": resume_score,
            "resumeQualityScore": analysis.get(
                "resumeQualityScore", resume_score
            ),
            "experienceYears": analysis.get("experienceYears", 0),
            "experienceDuration": analysis.get("experienceDuration", ""),
            "workExperience": analysis.get("workExperience", []),
            "education": analysis.get("education", ""),
            "educationDetails": analysis.get("educationDetails", {}),
            "degree": analysis.get("degree", ""),
            "college": analysis.get("college", ""),
            "graduationYear": analysis.get("graduationYear", ""),
            "projects": analysis.get("projects", []),
            "certifications": analysis.get("certifications", []),
            "professionalSummary": analysis.get(
                "professionalSummary", ""
            ),
            "strengths": analysis.get("strengths", []),
            "suggestedImprovements": analysis.get(
                "suggestedImprovements", []
            ),
            "uploadedAt": datetime.now(timezone.utc).timestamp()
        }

        result = db.resumes.insert_one(resume_doc)
        resume_id = str(result.inserted_id)

        # Synchronize student profile.
        if user.get("role") == "student":
            db.users.update_one(
                {"_id": user["_id"]},
                {
                    "$set": {
                        "skills": extracted_skills,
                        "resumeScore": resume_score,
                        "technicalSkills": analysis.get(
                            "technicalSkills", extracted_skills
                        ),
                        "softSkills": analysis.get("softSkills", []),
                        "experienceYears": analysis.get("experienceYears", 0),
                        "experienceDuration": analysis.get(
                            "experienceDuration", ""
                        ),
                        "workExperience": analysis.get("workExperience", []),
                        "education": analysis.get("education", ""),
                        "educationDetails": analysis.get(
                            "educationDetails", {}
                        ),
                        "degree": analysis.get("degree", ""),
                        "college": analysis.get("college", ""),
                        "graduationYear": analysis.get(
                            "graduationYear", ""
                        ),
                        "projects": analysis.get("projects", []),
                        "certifications": analysis.get(
                            "certifications", []
                        ),
                        "professionalSummary": analysis.get(
                            "professionalSummary", ""
                        ),
                        "headline": analysis.get(
                            "headline",
                            user.get("headline")
                        ),
                        "resumeId": resume_id,
                        "resumeFilename": original_name,
                        "resumeUploadedAt": (
                            datetime.now(timezone.utc).isoformat()
                        ),
                        "profile_complete": True
                    }
                }
            )

        log_audit_event(
            str(user.get("_id")),
            user.get("role"),
            "RESUME_UPLOADED",
            f"Uploaded and synchronized resume {original_name}"
        )

        # Notifications and job recommendations.
        try:
            user_email = user.get("email")
            user_name = user.get("name", "Student")

            notify_user(
                user_id=user_id_str,
                event_type="resume_uploaded",
                recipient_email=user_email,
                recipient_name=user_name,
                context={
                    "name": user_name,
                    "filename": original_name,
                    "title": "Resume Uploaded Successfully",
                    "message": (
                        f"Your resume '{original_name}' "
                        "was securely uploaded and parsed."
                    )
                },
                related_id=resume_id
            )

            notify_user(
                user_id=user_id_str,
                event_type="resume_analyzed",
                recipient_email=user_email,
                recipient_name=user_name,
                context={
                    "name": user_name,
                    "score": resume_score,
                    "skills": extracted_skills[:6],
                    "strengths": analysis.get("strengths", [])[:3],
                    "improvements": analysis.get(
                        "suggestedImprovements", []
                    )[:3],
                    "title": f"AI ATS Analysis: {resume_score}/100 Score",
                    "message": (
                        f"Your resume was analyzed with an ATS quality "
                        f"score of {resume_score}/100. "
                        f"{len(extracted_skills)} skills were identified."
                    )
                },
                related_id=resume_id
            )

            if extracted_skills and user.get("role") == "student":
                from backend.services.ai_matching_service import (
                    calculate_job_match
                )

                active_jobs = list(
                    db.jobs.find({"status": "active"}).limit(10)
                )

                matched_jobs = []

                for job in active_jobs:
                    match = calculate_job_match(
                        extracted_skills,
                        job,
                        resume_score
                    )

                    if match.get("score", 0) >= 80:
                        matched_jobs.append({
                            "title": job.get("title"),
                            "company": job.get("company"),
                            "matchScore": match.get("score"),
                            "location": job.get("location"),
                            "salary": job.get("salary"),
                            "matched_skills": match.get(
                                "essentialMatched", []
                            )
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
                            "title": (
                                f"{len(matched_jobs)} High Match Jobs Found!"
                            ),
                            "message": (
                                "We discovered job openings matching "
                                "your newly parsed profile."
                            )
                        },
                        related_id=resume_id
                    )

        except Exception as notification_error:
            print(
                "Resume notification trigger warning: "
                f"{notification_error}"
            )

        return jsonify({
            "success": True,
            "message": "Resume uploaded and analyzed successfully.",
            "resumeId": resume_id,
            "filename": original_name,
            "analysis": analysis
        }), 201

    except Exception as error:
        print(f"Resume upload error: {error}")
        return jsonify({
            "success": False,
            "error": "Resume processing failed.",
            "message": str(error)
        }), 500


@resumes_bp.route("/parse-text", methods=["POST"])
def parse_text():
    data = request.get_json(silent=True) or {}
    text = data.get("text", "")

    if not isinstance(text, str) or not text.strip():
        return jsonify({
            "error": "Bad Request",
            "message": "Text content is required."
        }), 400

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
        resume_doc = db.resumes.find_one({
            "_id": ObjectId(resume_id)
        })
    except Exception:
        resume_doc = db.resumes.find_one({
            "storedFilename": resume_id
        })

    if not resume_doc:
        return jsonify({
            "error": "Not Found",
            "message": "Resume document not found."
        }), 404

    owner_id = resume_doc.get("userId")
    user_id = str(user.get("_id", user.get("id")))

    if (
        user.get("role") not in ["admin", "recruiter", "college"]
        and owner_id != user_id
    ):
        return jsonify({
            "error": "Forbidden",
            "message": "Access to private candidate resume denied."
        }), 403

    path = Path(resume_doc.get("filePath", ""))

    if not path.exists():
        return jsonify({
            "error": "Not Found",
            "message": "Stored resume file missing on disk."
        }), 404

    return send_file(
        str(path),
        as_attachment=True,
        download_name=resume_doc.get(
            "originalFilename",
            "resume.pdf"
        )
    )


@resumes_bp.route("/latest", methods=["GET"])
@resumes_bp.route("/analysis", methods=["GET"])
@require_auth()
def get_latest_resume_analysis():
    user = request.current_user
    db = get_db()

    user_id = str(user.get("_id", user.get("id")))

    resume = None

    if user.get("resumeId"):
        try:
            resume = db.resumes.find_one({
                "_id": ObjectId(user["resumeId"])
            })
        except Exception:
            pass

    if not resume:
        resume = db.resumes.find_one(
            {"userId": user_id},
            sort=[("uploadedAt", -1)]
        )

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
            "technicalSkills": resume.get(
                "technicalSkills", resume.get("extractedSkills", [])
            ),
            "softSkills": resume.get("softSkills", []),
            "fullName": resume.get("fullName", ""),
            "email": resume.get("email", ""),
            "phone": resume.get("phone", ""),
            "resumeScore": resume.get("resumeScore", 0),
            "resumeQualityScore": resume.get(
                "resumeQualityScore", resume.get("resumeScore", 0)
            ),
            "experienceYears": resume.get("experienceYears", 0),
            "experienceDuration": resume.get("experienceDuration", ""),
            "workExperience": resume.get("workExperience", []),
            "education": resume.get("education", ""),
            "educationDetails": resume.get("educationDetails", {}),
            "degree": resume.get("degree", ""),
            "college": resume.get("college", ""),
            "graduationYear": resume.get("graduationYear", ""),
            "projects": resume.get("projects", []),
            "certifications": resume.get("certifications", []),
            "professionalSummary": resume.get(
                "professionalSummary", ""
            ),
            "strengths": resume.get("strengths", []),
            "suggestedImprovements": resume.get(
                "suggestedImprovements", []
            ),
            "uploadedAt": resume.get("uploadedAt")
        }
    }), 200


@resumes_bp.route("/extracted-data", methods=["PUT"])
@require_auth()
def update_extracted_data():
    user = request.current_user
    db = get_db()

    user_id = str(user.get("_id", user.get("id")))
    data = request.get_json(silent=True) or {}

    allowed_updates = {}

    if "skills" in data and isinstance(data["skills"], list):
        allowed_updates["extractedSkills"] = data["skills"]

    if "education" in data:
        allowed_updates["education"] = str(
            data["education"]
        ).strip()

    if "experienceYears" in data:
        try:
            years = int(data["experienceYears"])

            if 0 <= years <= 40:
                allowed_updates["experienceYears"] = years

        except (ValueError, TypeError):
            pass

    if not allowed_updates:
        return jsonify({
            "success": False,
            "error": "No valid fields provided for update"
        }), 400

    # Find the latest resume first.
    latest_resume = db.resumes.find_one(
        {"userId": user_id},
        sort=[("uploadedAt", -1)]
    )

    if not latest_resume:
        return jsonify({
            "success": False,
            "error": "No uploaded resume found."
        }), 404

    db.resumes.update_one(
        {"_id": latest_resume["_id"]},
        {"$set": allowed_updates}
    )

    # Synchronize corrected skills with the student profile.
    if (
        "extractedSkills" in allowed_updates
        and user.get("role") == "student"
    ):
        db.users.update_one(
            {"_id": user["_id"]},
            {
                "$set": {
                    "skills": allowed_updates["extractedSkills"]
                }
            }
        )

    return jsonify({
        "success": True,
        "message": "Extracted resume information corrected successfully.",
        "updated": allowed_updates
    }), 200
