"""
Student Profile & Onboarding Routes
Secure student-specific endpoints: profile retrieval, profile update,
onboarding flow, job recommendations, and own application listing.
All endpoints use JWT identity — never trust frontend-supplied user IDs.
"""

from datetime import datetime
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import require_auth, log_audit_event
from backend.services.ai_matching_service import calculate_job_match
from backend.services.notification_service import notify_user

student_bp = Blueprint("student", __name__, url_prefix="/api/v1/student")


def _serialize(doc: dict) -> dict:
    """Converts MongoDB doc to JSON-safe dict."""
    if not doc:
        return {}
    out = dict(doc)
    if "_id" in out:
        out["id"] = str(out.pop("_id"))
    out.pop("password", None)
    out.pop("mfaSecret", None)
    return out


# ── GET own profile ────────────────────────────────────────────────────────────
@student_bp.route("/profile", methods=["GET"])
@require_auth(allowed_roles=["student", "admin"])
def get_profile():
    """Returns the authenticated student's full profile from MongoDB."""
    user = request.current_user
    db = get_db()

    # Always resolve from JWT identity — never from query params
    student = db.users.find_one({"_id": user["_id"]})
    if not student:
        return jsonify({"error": "Not Found", "message": "Profile not found."}), 404

    # Merge resume metadata if available
    profile = _serialize(student)
    if student.get("resumeId"):
        try:
            resume_doc = db.resumes.find_one({"_id": ObjectId(student["resumeId"])})
            if resume_doc:
                profile["resumeAnalysis"] = {
                    "resumeScore": resume_doc.get("resumeScore", 0),
                    "extractedSkills": resume_doc.get("extractedSkills", []),
                    "strengths": resume_doc.get("strengths", []),
                    "suggestedImprovements": resume_doc.get("suggestedImprovements", []),
                    "experienceYears": resume_doc.get("experienceYears", 0),
                    "education": resume_doc.get("education", ""),
                    "uploadedAt": resume_doc.get("uploadedAt"),
                    "originalFilename": resume_doc.get("originalFilename", "")
                }
        except Exception:
            pass

    return jsonify({"success": True, "profile": profile}), 200


# ── PUT update own profile ─────────────────────────────────────────────────────
@student_bp.route("/profile", methods=["PUT"])
@require_auth(allowed_roles=["student"])
def update_profile():
    """Allows student to update their own profile fields."""
    user = request.current_user
    data = request.get_json() or {}
    db = get_db()

    # Whitelist of fields a student can update
    allowed_fields = [
        "name", "phone", "dateOfBirth", "location", "bio", "headline",
        "college", "collegeName", "department", "degree", "graduationYear",
        "currentSemester", "cgpa", "academicAchievements",
        "skills", "programmingLanguages", "frameworks", "databases", "tools", "softSkills",
        "projects", "internships", "certifications", "areasOfInterest",
        "linkedin", "github", "portfolio", "avatar",
        "targetRole", "preferredJobRole", "careerObjective", "githubUsername"
    ]

    update_data = {k: v for k, v in data.items() if k in allowed_fields}

    if not update_data:
        return jsonify({"error": "Bad Request", "message": "No updatable fields provided."}), 400

    update_data["updatedAt"] = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

    db.users.update_one(
        {"_id": user["_id"]},
        {"$set": update_data}
    )

    log_audit_event(str(user["_id"]), "student", "PROFILE_UPDATED", "Student updated their profile")

    updated = db.users.find_one({"_id": user["_id"]})
    return jsonify({"success": True, "message": "Profile updated successfully.", "profile": _serialize(updated)}), 200


# ── GET onboarding status ──────────────────────────────────────────────────────
@student_bp.route("/onboarding/status", methods=["GET"])
@require_auth(allowed_roles=["student"])
def get_onboarding_status():
    """Returns whether the authenticated student has completed onboarding."""
    user = request.current_user
    db = get_db()

    student = db.users.find_one({"_id": user["_id"]})
    if not student:
        return jsonify({"error": "Not Found", "message": "User not found."}), 404

    return jsonify({
        "success": True,
        "onboarding_completed": student.get("onboarding_completed", False),
        "profile_complete": student.get("profile_complete", False)
    }), 200


# ── POST complete onboarding ───────────────────────────────────────────────────
@student_bp.route("/onboarding", methods=["POST"])
@require_auth(allowed_roles=["student"])
def complete_onboarding():
    """
    Saves the complete multi-step onboarding data for the authenticated student.
    Sets onboarding_completed=True so the system knows not to redirect again.
    """
    user = request.current_user
    data = request.get_json() or {}
    db = get_db()

    # Step 1: Personal
    personal = data.get("personal", {})
    # Step 2: Academic
    academic = data.get("academic", {})
    # Step 3: Professional
    professional = data.get("professional", {})
    # Step 4: Social links
    links = data.get("links", {})
    # Resume is handled separately via /resumes/upload

    onboarding_data = {
        # Personal Info
        "name": personal.get("name", user.get("name", "")),
        "phone": personal.get("phone", ""),
        "dateOfBirth": personal.get("dateOfBirth", ""),
        "location": personal.get("location", ""),
        "avatar": personal.get("avatar", user.get("avatar", "")),
        "bio": personal.get("bio", ""),

        # Academic Info
        "college": academic.get("college", ""),
        "collegeName": academic.get("college", ""),
        "department": academic.get("department", ""),
        "degree": academic.get("degree", ""),
        "graduationYear": academic.get("graduationYear", ""),
        "currentSemester": academic.get("currentSemester", ""),
        "cgpa": academic.get("cgpa", None),
        "academicAchievements": academic.get("achievements", []),

        # Professional Info & Target Role
        "careerObjective": professional.get("careerObjective") or professional.get("objective", ""),
        "preferredJobRole": professional.get("preferredJobRole") or professional.get("targetRole", "Software Developer"),
        "targetRole": professional.get("targetRole") or professional.get("preferredJobRole", "Software Developer"),
        "skills": professional.get("skills", []),
        "programmingLanguages": professional.get("programmingLanguages", []),
        "frameworks": professional.get("frameworks", []),
        "databases": professional.get("databases", []),
        "tools": professional.get("tools", []),
        "softSkills": professional.get("softSkills", []),
        "projects": data.get("projects") or professional.get("projects", []),
        "internships": professional.get("internships", []),
        "certifications": professional.get("certifications", []),
        "areasOfInterest": professional.get("areasOfInterest", []),

        # Social & Verification Links
        "linkedin": links.get("linkedin", ""),
        "github": links.get("github", ""),
        "portfolio": links.get("portfolio", ""),
        "githubUsername": links.get("githubUsername") or (links.get("github", "").rstrip("/").split("/")[-1] if "github.com" in links.get("github", "") else ""),

        # Onboarding status
        "onboarding_completed": True,
        "profile_complete": True,
        "updatedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S"),

        # Defaults — overwritten once resume is uploaded
        "resumeScore": 0,
        "headline": f"{academic.get('degree', 'Student')} @ {academic.get('college', 'University')}",
        "eligibilityCleared": True,
        "placementStatus": "In Process"
    }

    db.users.update_one(
        {"_id": user["_id"]},
        {"$set": onboarding_data}
    )

    log_audit_event(
        str(user["_id"]), "student", "ONBOARDING_COMPLETED",
        f"Student {user.get('email')} completed onboarding"
    )

    # Dispatch profile completed notification
    try:
        notify_user(
            user_id=str(user["_id"]),
            event_type="profile_completed",
            recipient_email=user.get("email"),
            recipient_name=onboarding_data.get("name") or user.get("name"),
            context={
                "name": onboarding_data.get("name") or user.get("name"),
                "college": academic.get("college", "University"),
                "degree": academic.get("degree", "Engineering"),
                "department": academic.get("department", "Computer Science"),
                "graduationYear": academic.get("graduationYear", "2026"),
                "title": "Profile Completed!",
                "message": "Your profile has been created and verified. You can now apply for jobs and track placement drives."
            }
        )
    except Exception as e:
        print(f"Profile completed notification trigger warning: {e}")

    updated = db.users.find_one({"_id": user["_id"]})
    return jsonify({
        "success": True,
        "message": "Onboarding completed successfully. Welcome to Smart Hiring!",
        "profile": _serialize(updated)
    }), 200


# ── GET AI job recommendations ─────────────────────────────────────────────────
@student_bp.route("/recommendations", methods=["GET"])
@require_auth(allowed_roles=["student"])
def get_recommendations():
    """
    Returns personalized job recommendations for the authenticated student
    based on their actual skill profile using the 60/25/15 AI matching engine.
    Never uses random or hardcoded data.
    """
    user = request.current_user
    db = get_db()

    student = db.users.find_one({"_id": user["_id"]})
    if not student:
        return jsonify({"error": "Not Found", "message": "Student profile not found."}), 404

    student_skills = student.get("skills", [])
    resume_score = student.get("resumeScore", 70)

    # Fetch active jobs
    jobs_cursor = db.jobs.find({"status": "active"}).limit(50)
    jobs = list(jobs_cursor)

    scored_jobs = []
    for job in jobs:
        job_id = str(job.get("_id", ""))
        match_result = calculate_job_match(student_skills, job, resume_score)
        job_serialized = {
            "id": job_id,
            "title": job.get("title", ""),
            "company": job.get("company", ""),
            "location": job.get("location", ""),
            "salary": job.get("salary", ""),
            "type": job.get("type", "Full-Time"),
            "experienceLevel": job.get("experienceLevel", ""),
            "essentialSkills": job.get("essentialSkills", []),
            "secondarySkills": job.get("secondarySkills", []),
            "logo": job.get("logo", ""),
            "postedDate": job.get("postedDate", ""),
            "status": job.get("status", "active"),
            "matchScore": match_result.get("score", 0),
            "fitLevel": match_result.get("fitLevel", ""),
            "recommendation": match_result.get("recommendation", ""),
            "essentialMatched": match_result.get("essentialMatched", []),
            "essentialMissing": match_result.get("essentialMissing", []),
            "secondaryMatched": match_result.get("secondaryMatched", []),
            "summary": match_result.get("summary", ""),
            "match": match_result
        }
        scored_jobs.append(job_serialized)

    # Sort by match score descending
    scored_jobs.sort(key=lambda x: x["matchScore"], reverse=True)

    return jsonify({
        "success": True,
        "recommendations": scored_jobs,
        "studentSkills": student_skills,
        "totalJobs": len(scored_jobs)
    }), 200


# ── GET own applications ───────────────────────────────────────────────────────
@student_bp.route("/applications", methods=["GET"])
@require_auth(allowed_roles=["student"])
def get_own_applications():
    """Returns the authenticated student's own applications — no cross-access."""
    user = request.current_user
    db = get_db()

    student_id = str(user["_id"])
    ids_to_check = [student_id]
    if user.get("id"):
        ids_to_check.append(str(user["id"]))

    query_filter = {
        "$or": [
            {"studentId": {"$in": ids_to_check}},
            {"studentEmail": user.get("email")}
        ]
    }
    apps_cursor = db.applications.find(query_filter).sort("appliedDate", -1)
    apps = []

    for app in apps_cursor:
        job_doc = None
        try:
            job_doc = db.jobs.find_one({"_id": ObjectId(app.get("jobId", ""))})
        except Exception:
            job_doc = db.jobs.find_one({"id": app.get("jobId", "")})

        status_raw = app.get("status", "Applied")
        status_map = {
            "applied": "Applied",
            "ai screened": "AI Screened",
            "under review": "Under Review",
            "shortlisted": "Shortlisted",
            "interview": "Interview",
            "selected": "Selected",
            "offered": "Offered",
            "rejected": "Rejected"
        }
        status_clean = status_map.get(status_raw.lower(), status_raw)

        app_serialized = {
            "id": str(app.get("_id", app.get("id", ""))),
            "_id": str(app.get("_id", "")),
            "jobId": str(app.get("jobId", "")),
            "studentId": str(app.get("studentId", student_id)),
            "studentName": app.get("studentName", user.get("name", "")),
            "studentEmail": app.get("studentEmail", user.get("email", "")),
            "status": status_clean,
            "appliedDate": app.get("appliedDate", ""),
            "matchScore": app.get("matchScore", app.get("fitScore", 85)),
            "fitScore": app.get("fitScore", app.get("matchScore", 85)),
            "fitLevel": app.get("fitLevel", "Strong Fit"),
            "stageHistory": app.get("stageHistory", [
                {"stage": "Applied", "timestamp": app.get("appliedDate", ""), "note": "Application submitted via Campus UAG Gateway"}
            ]),
            "aiSummary": app.get("aiSummary", "Application submitted successfully."),
            "jobTitle": app.get("jobTitle") or (job_doc.get("title") if job_doc else "Software Engineer"),
            "company": app.get("company") or (job_doc.get("company") if job_doc else "Company"),
            "location": app.get("location") or (job_doc.get("location") if job_doc else "Remote"),
            "logo": app.get("logo") or (job_doc.get("logo") if job_doc else ""),
            "salary": app.get("salary") or (job_doc.get("salary") if job_doc else "$110k - $140k"),
            "type": app.get("type") or (job_doc.get("type") if job_doc else "Full-time")
        }

        apps.append(app_serialized)

    return jsonify({
        "success": True,
        "applications": apps,
        "total": len(apps)
    }), 200


# ── GET own interview schedule ─────────────────────────────────────────────────
@student_bp.route("/interviews", methods=["GET"])
@require_auth(allowed_roles=["student"])
def get_own_interviews():
    """Returns the authenticated student's scheduled interviews — no cross-access."""
    user = request.current_user
    db = get_db()

    student_id = str(user["_id"])
    interviews_cursor = db.interviews.find({"studentId": student_id}).sort("scheduledTime", 1)
    interviews = []

    for iv in interviews_cursor:
        sched = iv.get("scheduledTime") or f"{iv.get('date', '')} {iv.get('time', '')}".strip()
        serialized = {
            "id": str(iv.get("_id", "")),
            "applicationId": iv.get("applicationId", ""),
            "jobTitle": iv.get("jobTitle", ""),
            "company": iv.get("company", ""),
            "scheduledTime": sched,
            "date": iv.get("date", ""),
            "time": iv.get("time", ""),
            "meetingLink": iv.get("meetingLink", ""),
            "round": iv.get("round") or iv.get("type", "Technical Round"),
            "status": iv.get("status", "scheduled"),
            "notes": iv.get("notes", ""),
            "interviewer": iv.get("interviewer", ""),
        }
        interviews.append(serialized)

    return jsonify({
        "success": True,
        "interviews": interviews,
        "total": len(interviews)
    }), 200


# ── GET notifications ──────────────────────────────────────────────────────────
@student_bp.route("/notifications", methods=["GET"])
@require_auth(allowed_roles=["student"])
def get_notifications():
    """Returns notifications addressed to the authenticated student."""
    user = request.current_user
    db = get_db()

    ids = [str(user["_id"])]
    if user.get("id"):
        ids.append(str(user["id"]))
    clauses = [{"user_id": {"$in": ids}}, {"userId": {"$in": ids}}]
    if user.get("email"):
        clauses.append({"recipientEmail": user["email"].strip().lower()})

    notifs_cursor = db.notifications.find({"$or": clauses}).sort([("created_at", -1), ("createdAt", -1)]).limit(30)
    notifs = []

    for n in notifs_cursor:
        is_read = n.get("is_read") if "is_read" in n else n.get("read", False)
        notifs.append({
            "id": str(n.get("_id", "")),
            "title": n.get("title", ""),
            "message": n.get("message", ""),
            "type": n.get("type", "info"),
            "read": is_read,
            "is_read": is_read,
            "emailStatus": n.get("email_status"),
            "createdAt": n.get("created_at") or n.get("createdAt") or n.get("timestamp", "")
        })

    return jsonify({
        "success": True,
        "notifications": notifs,
        "unreadCount": sum(1 for n in notifs if not n["read"])
    }), 200


# ── GET recruiter direct emails received ──────────────────────────────────────
@student_bp.route("/emails", methods=["GET"])
@require_auth(allowed_roles=["student", "admin"])
def get_student_received_emails():
    """Returns direct recruiter emails and messages received by the authenticated student."""
    user = request.current_user
    db = get_db()
    ids = [str(user.get("_id"))]
    if user.get("id"):
        ids.append(str(user.get("id")))
    student_email = (user.get("email") or "").strip().lower()

    or_clauses = [{"recipient_student_id": {"$in": ids}}]
    if student_email:
        or_clauses.append({"recipient_email": student_email})

    cursor = db.recruiter_emails.find({"$or": or_clauses}).sort("sent_timestamp", -1).limit(50)

    emails = []
    unread_count = 0
    for doc in cursor:
        is_read = bool(doc.get("is_read", False))
        if not is_read:
            unread_count += 1
        sent_ts = doc.get("sent_timestamp", "")
        att_name = doc.get("attachment_name")
        has_att = bool(doc.get("has_attachments", False))
        attachments = [{"filename": att_name}] if (has_att and att_name) else []
        recruiter_name = doc.get("recruiter_name", "Recruiter")
        emails.append({
            "id": str(doc.get("_id")),
            "senderName": recruiter_name,
            "recruiterName": recruiter_name,
            "recruiterEmail": doc.get("recruiter_email", ""),
            "company": doc.get("company", "Employer"),
            "jobTitle": doc.get("job_title", ""),
            "subject": doc.get("subject", ""),
            "body": doc.get("body_text", ""),
            "templateSlug": doc.get("template_slug", "custom"),
            "sentTimestamp": sent_ts,
            "sentAt": sent_ts,
            "deliveryStatus": doc.get("delivery_status", "pending"),
            "emailStatus": doc.get("delivery_status", "pending"),
            "status": doc.get("delivery_status", "pending"),
            "isRead": is_read,
            "readAt": doc.get("read_at"),
            "hasAttachments": has_att,
            "attachmentName": att_name,
            "attachments": attachments,
            "recruiterId": doc.get("recruiter_id")
        })

    return jsonify({
        "success": True,
        "count": len(emails),
        "unreadCount": unread_count,
        "emails": emails
    }), 200


# ── PUT mark recruiter email message as read ──────────────────────────────────
@student_bp.route("/emails/<email_id>/read", methods=["PUT", "PATCH"])
@require_auth(allowed_roles=["student", "admin"])
def mark_student_email_read(email_id):
    """Marks a received recruiter message as read by the authenticated student."""
    user = request.current_user
    db = get_db()
    ids = [str(user.get("_id"))]
    if user.get("id"):
        ids.append(str(user.get("id")))
    student_email = (user.get("email") or "").strip().lower()

    query = {"_id": ObjectId(email_id)} if ObjectId.is_valid(email_id) else {"id": email_id}
    doc = db.recruiter_emails.find_one(query)
    if not doc:
        return jsonify({"error": "Not Found", "message": "Message not found."}), 404

    owner_id = str(doc.get("recipient_student_id") or "")
    owner_email = (doc.get("recipient_email") or "").strip().lower()
    if user.get("role") != "admin" and owner_id not in ids and (not student_email or owner_email != student_email):
        return jsonify({"error": "Forbidden", "message": "Access denied."}), 403

    now_iso = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    db.recruiter_emails.update_one(query, {"$set": {"is_read": True, "read_at": now_iso}})
    return jsonify({"success": True, "id": email_id, "isRead": True, "readAt": now_iso}), 200


# ── POST opt-out / toggle communication preferences ───────────────────────────
@student_bp.route("/communication/opt-out", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def toggle_recruiter_opt_out():
    """Allows student to opt-out from a specific recruiter or all recruiters."""
    user = request.current_user
    db = get_db()
    data = request.get_json() or {}
    student_id = str(user.get("_id", user.get("id")))
    student_email = (user.get("email") or "").strip().lower()

    recruiter_id = data.get("recruiterId")
    opt_out_all = bool(data.get("optOutAll", False))
    opt_out_active = data.get("optOut", True)

    now_iso = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

    if opt_out_active:
        db.communication_opt_outs.update_one(
            {"student_id": student_id, "recruiter_id": str(recruiter_id) if recruiter_id else None},
            {
                "$set": {
                    "student_id": student_id,
                    "student_email": student_email,
                    "recruiter_id": str(recruiter_id) if recruiter_id else None,
                    "opt_out_all": opt_out_all,
                    "created_at": now_iso
                }
            },
            upsert=True
        )
        msg = "Recruiter communication preference updated (opted out)."
    else:
        query = {"student_id": student_id}
        if recruiter_id:
            query["recruiter_id"] = str(recruiter_id)
        db.communication_opt_outs.delete_many(query)
        msg = "Recruiter communication preference updated (opted in)."

    log_audit_event(
        student_id,
        user.get("role", "student"),
        "COMMUNICATION_PREFERENCE_UPDATED",
        f"Opt-out updated for recruiter {recruiter_id or 'ALL'}: {opt_out_active}"
    )

    return jsonify({"success": True, "message": msg}), 200


# ── POST report unwanted communication ────────────────────────────────────────
@student_bp.route("/communication/report", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def report_unwanted_communication():
    """Allows student to report unwanted communication or spam from a recruiter."""
    user = request.current_user
    db = get_db()
    data = request.get_json() or {}
    student_id = str(user.get("_id", user.get("id")))
    student_email = (user.get("email") or "").strip().lower()

    recruiter_id = data.get("recruiterId")
    email_id = data.get("emailId")
    reason = data.get("reason", "Spam / Unsolicited")
    notes = data.get("notes", "")

    now_iso = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

    # Save report
    report_doc = {
        "student_id": student_id,
        "student_email": student_email,
        "recruiter_id": str(recruiter_id) if recruiter_id else None,
        "email_id": str(email_id) if email_id else None,
        "reason": reason,
        "notes": notes,
        "created_at": now_iso,
        "status": "pending_review"
    }
    db.communication_reports.insert_one(report_doc)

    # Automatically block/opt-out this recruiter for this student
    if recruiter_id:
        db.communication_opt_outs.update_one(
            {"student_id": student_id, "recruiter_id": str(recruiter_id)},
            {
                "$set": {
                    "student_id": student_id,
                    "student_email": student_email,
                    "recruiter_id": str(recruiter_id),
                    "created_at": now_iso,
                    "reason": f"Reported: {reason}"
                }
            },
            upsert=True
        )

    log_audit_event(
        student_id,
        user.get("role", "student"),
        "COMMUNICATION_REPORTED",
        f"Reported communication from recruiter {recruiter_id} (Reason: {reason})"
    )

    return jsonify({
        "success": True,
        "message": "Report submitted successfully. This recruiter has been blocked from contacting you."
    }), 201


# ── GET Recruiter Feedback ──────────────────────────────────────────────────
@student_bp.route("/feedback", methods=["GET"])
@require_auth(allowed_roles=["student", "admin"])
def get_student_feedback():
    """Returns feedback provided by recruiters on applications and interviews."""
    user = request.current_user
    db = get_db()
    student_id = str(user.get("_id", user.get("id")))
    student_email = user.get("email", "").lower()

    query = {
        "$or": [
            {"studentId": student_id},
            {"student_id": student_id},
            {"studentEmail": student_email},
            {"student_email": student_email}
        ]
    }
    feedbacks_cursor = db.recruiter_feedback.find(query).sort("createdAt", -1)
    feedbacks = []
    for f in feedbacks_cursor:
        serialized = _serialize(f)
        job_id = serialized.get("jobId") or serialized.get("job_id")
        if job_id and not serialized.get("jobTitle"):
            try:
                job = db.jobs.find_one({"_id": ObjectId(job_id)})
                if job:
                    serialized["jobTitle"] = job.get("title")
                    serialized["company"] = job.get("company")
            except Exception:
                pass
        feedbacks.append(serialized)

    return jsonify({
        "success": True,
        "count": len(feedbacks),
        "feedback": feedbacks
    }), 200

