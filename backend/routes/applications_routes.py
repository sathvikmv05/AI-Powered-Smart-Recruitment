"""
Applications Management Routes
Handles student applications, 60/25/15 AI matching, ATS pipeline transitions, and scorecards.
"""

import re
from datetime import datetime
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import require_auth, log_audit_event
from backend.services.ai_matching_service import calculate_job_match, calculate_detailed_fit_score
from backend.services.notification_service import dispatch_candidate_notification, notify_user

applications_bp = Blueprint("applications", __name__, url_prefix="/api/v1/applications")

def serialize_doc(doc: dict) -> dict:
    if not doc:
        return {}
    clean = dict(doc)
    if "_id" in clean:
        clean["id"] = str(clean["_id"])
        del clean["_id"]
    return clean

def safe_resume_score(value):
    """Safely convert resume score into a number between 0 and 100."""
    try:
        score = float(value or 0)

        if not score == score:  # Reject NaN
            return 0

        return max(0, min(100, int(score)))

    except (TypeError, ValueError, OverflowError):
        return 0
    
@applications_bp.route("", methods=["GET"])
@require_auth()
def get_applications():
    user = request.current_user
    role = user.get("role")
    user_id = str(user.get("_id", user.get("id")))
    
    job_id = request.args.get("jobId")
    student_id = request.args.get("studentId")
    college_id = request.args.get("collegeId")
    status = request.args.get("status")
    
    query = {}
    if status and status != "all":
        query["status"] = status
    if job_id:
        query["jobId"] = job_id
        
    # Role-based scoping
    if role == "student":
        stu_ids = [user_id]
        if user.get("id"):
            stu_ids.append(str(user.get("id")))
        if user.get("_id"):
            stu_ids.append(str(user.get("_id")))
        query["$or"] = [
            {"studentId": {"$in": stu_ids}},
            {"studentEmail": user.get("email")}
        ]
    elif role == "college":
        col_id = college_id or user.get("collegeId", "col_1")
        query["collegeId"] = col_id
    elif role == "recruiter":
        # Return applications for jobs posted by this recruiter or matching recruiter's company
        db = get_db()
        rec_ids = [user_id]
        if user.get("id"):
            rec_ids.append(str(user.get("id")))
        if user.get("_id"):
            rec_ids.append(str(user.get("_id")))

        job_or = [{"recruiterId": {"$in": rec_ids}}]
        if user.get("company"):
            job_or.append({"company": {"$regex": f"^{re.escape(user['company'])}$", "$options": "i"}})

        recruiter_jobs = list(db.jobs.find({"$or": job_or}, {"_id": 1, "id": 1}))
        allowed_job_ids = [str(j["_id"]) for j in recruiter_jobs] + [j.get("id") for j in recruiter_jobs if j.get("id")]

        if not job_id:
            app_or = [{"jobId": {"$in": allowed_job_ids}}]
            if user.get("company"):
                app_or.append({"company": {"$regex": f"^{re.escape(user['company'])}$", "$options": "i"}})
            query["$or"] = app_or
    # Admin can view all
    
    db = get_db()
    apps_cursor = db.applications.find(query).sort("appliedDate", -1)
    apps_list = [serialize_doc(a) for a in apps_cursor]
    
    return jsonify({
        "success": True,
        "count": len(apps_list),
        "applications": apps_list
    }), 200

@applications_bp.route("/<app_id>", methods=["GET"])
@require_auth()
def get_application(app_id):
    db = get_db()
    app = None
    try:
        app = db.applications.find_one({"_id": ObjectId(app_id)})
    except Exception:
        app = db.applications.find_one({"id": app_id})
        
    if not app:
        return jsonify({"error": "Not Found", "message": "Application record not found."}), 404
        
    return jsonify({"success": True, "application": serialize_doc(app)}), 200

@applications_bp.route("", methods=["POST"])
@applications_bp.route("/apply", methods=["POST"])
@require_auth(allowed_roles=["student", "admin"])
def apply_for_job():
    data = request.get_json() or {}
    user = request.current_user
    db = get_db()
    
    job_id = data.get("jobId") or data.get("job_id")
    if not job_id:
        return jsonify({"error": "Bad Request", "message": "jobId is required."}), 400
        
    # Look up target job
    job = None
    try:
        job = db.jobs.find_one({"_id": ObjectId(job_id)})
    except Exception:
        job = db.jobs.find_one({"id": job_id})
        
    if not job:
        return jsonify({"error": "Not Found", "message": "Job listing not found."}), 404
        
    student_id = str(user.get("_id", user.get("id")))
    
    # Check College TPO Clearance
    if user.get("eligibilityCleared") is False:
        return jsonify({
            "error": "Forbidden",
            "message": "Your placement eligibility is currently on hold by your College Placement Cell."
        }), 403
        
    # Check if already applied
    job_ids = [job_id, str(job.get("_id", "")), str(job.get("id", ""))]
    job_ids = [jid for jid in job_ids if jid]
    stu_ids = [student_id, str(user.get("id", "")), str(user.get("_id", ""))]
    stu_ids = [sid for sid in stu_ids if sid]

    conflict_query = {
        "$and": [
            {"jobId": {"$in": job_ids}},
            {"$or": [
                {"studentId": {"$in": stu_ids}},
                {"studentEmail": user.get("email")}
            ]}
        ]
    }
    existing = db.applications.find_one(conflict_query)
    if existing:
        return jsonify({
            "error": "Conflict",
            "message": "You have already submitted an application for this position."
        }), 409
        
    # AI Compatibility Engine calculation
    student_skills = user.get("skills", [])
    resume_score = safe_resume_score(user.get("resumeScore", 0))
    match_result = calculate_job_match(student_skills, job, resume_score)
    
    now_time = datetime.utcnow().strftime("%Y-%m-%d %I:%M %p")
    today_date = datetime.utcnow().strftime("%Y-%m-%d")
    
    status = "AI Screened" if match_result["passedThreshold"] else "Applied"
    
    stage_history = [
        {
            "stage": "Applied",
            "timestamp": now_time,
            "note": f"Application submitted via {user.get('collegeName', 'Campus')} UAG Gateway"
        }
    ]
    if match_result["passedThreshold"]:
        stage_history.append({
            "stage": "AI Screened",
            "timestamp": now_time,
            "note": f"Automated AI Screening passed with match score {match_result['score']}% (Threshold: {job.get('screeningThreshold', 70)}%)"
        })
        
    new_app = {
        "jobId": str(job.get("_id", job.get("id"))),
        "jobTitle": job.get("title"),
        "company": job.get("company"),
        "studentId": student_id,
        "studentName": user.get("name"),
        "studentEmail": user.get("email"),
        "studentAvatar": user.get("avatar"),
        "collegeId": user.get("collegeId", "col_1"),
        "collegeName": user.get("collegeName", "University"),
        "appliedDate": today_date,
        "matchScore": match_result["score"],
        "matchBreakdown": {
            "essentialMatched": match_result["essentialMatched"],
            "essentialMissing": match_result["essentialMissing"],
            "secondaryMatched": match_result["secondaryMatched"],
            "secondaryMissing": match_result["secondaryMissing"],
            "weightsApplied": match_result["weightsApplied"]
        },
        "status": status,
        "stageHistory": stage_history,
        "aiSummary": match_result["summary"]
    }
    
    res = db.applications.insert_one(new_app)
    new_app["id"] = str(res.inserted_id)
    
    # Increment job applicant count
    db.jobs.update_one({"_id": job["_id"]}, {"$inc": {"applicantsCount": 1}})
    
    # ── Notification Triggers: Candidate Confirmation & Recruiter Alert ──────
    try:
        # 1. Send confirmation to applying student
        notify_user(
            user_id=student_id,
            event_type="application_confirmed",
            recipient_email=user.get("email"),
            recipient_name=user.get("name"),
            context={
                "name": user.get("name"),
                "job_title": job.get("title"),
                "company": job.get("company"),
                "applied_date": today_date,
                "status": status,
                "match_score": match_result["score"],
                "title": f"Application Confirmed: {job.get('title')}",
                "message": f"Your application for {job.get('title')} at {job.get('company')} has been submitted successfully."
            },
            related_id=new_app["id"]
        )

        # 2. Alert the Recruiter who posted the job
        recruiter_id = job.get("recruiterId")
        if recruiter_id:
            recruiter_user = None
            try:
                recruiter_user = db.users.find_one({"_id": ObjectId(recruiter_id)})
            except Exception:
                recruiter_user = db.users.find_one({"id": recruiter_id})
                
            if recruiter_user:
                notify_user(
                    user_id=str(recruiter_user["_id"]),
                    event_type="recruiter_new_applicant",
                    recipient_email=recruiter_user.get("email"),
                    recipient_name=recruiter_user.get("name", "Recruiter"),
                    context={
                        "candidate_name": user.get("name"),
                        "candidate_email": user.get("email"),
                        "job_title": job.get("title"),
                        "company": job.get("company"),
                        "college_name": user.get("collegeName", "University"),
                        "match_score": match_result["score"],
                        "passed_threshold": match_result["passedThreshold"],
                        "recruiter_name": recruiter_user.get("name", "Hiring Lead"),
                        "title": f"New Applicant: {user.get('name')} ({match_result['score']}% Match)",
                        "message": f"{user.get('name')} submitted an application for {job.get('title')} with {match_result['score']}% AI compatibility score."
                    },
                    related_id=new_app["id"]
                )
    except Exception as notif_err:
        print(f"Application notification dispatch warning: {notif_err}")
    
    log_audit_event(student_id, "student", "APPLICATION_SUBMITTED", f"Applied to job {job.get('title')}")
    
    return jsonify({
        "success": True,
        "message": "Application submitted successfully.",
        "application": serialize_doc(new_app)
    }), 201

@applications_bp.route("/<app_id>/status", methods=["PATCH", "PUT"])
@require_auth(allowed_roles=["recruiter", "college", "admin"])
def update_application_status(app_id):
    data = request.get_json() or {}
    new_status = data.get("status")
    note = data.get("note", "")
    
    valid_stages = ["Applied", "AI Screened", "Shortlisted", "Interview", "Offered", "Rejected"]
    if new_status not in valid_stages:
        return jsonify({"error": "Bad Request", "message": f"Status must be one of {valid_stages}"}), 400
        
    db = get_db()
    app = None
    try:
        app = db.applications.find_one({"_id": ObjectId(app_id)})
    except Exception:
        app = db.applications.find_one({"id": app_id})
        
    if not app:
        return jsonify({"error": "Not Found", "message": "Application not found."}), 404
        
    now_time = datetime.utcnow().strftime("%Y-%m-%d %I:%M %p")
    updated_history = list(app.get("stageHistory", []))
    updated_history.append({
        "stage": new_status,
        "timestamp": now_time,
        "note": note or f"Status transitioned to {new_status}"
    })
    
    db.applications.update_one(
        {"_id": app["_id"]},
        {"$set": {"status": new_status, "stageHistory": updated_history}}
    )
    
    # ── Notification Triggers: Status Update Dispatch ────────────────────────
    user = request.current_user
    recruiter_name_val = user.get("name", "Hiring Team")
    notif_res = None
    try:
        from backend.services.email_service import EmailService
        from backend.services.recruiter_email_service import record_recruiter_communication_event

        student_id_val = str(app.get("studentId"))
        student_email_val = app.get("studentEmail")
        student_name_val = app.get("studentName", "Candidate")
        job_title_val = app.get("jobTitle", "Position")
        company_val = app.get("company", "Company")

        # Retrieve student's registered email from MongoDB
        stu_user = None
        try:
            stu_user = db.users.find_one({"_id": ObjectId(student_id_val)}) if ObjectId.is_valid(student_id_val) else db.users.find_one({"id": student_id_val})
        except Exception:
            pass
        if stu_user:
            student_id_val = str(stu_user["_id"])
            student_email_val = stu_user.get("email") or student_email_val
            student_name_val = stu_user.get("name") or student_name_val

        initial_email_status = "pending" if EmailService.is_configured() else "not_configured"

        if new_status == "Offered":
            # Update student placement status
            db.users.update_one(
                {"_id": ObjectId(student_id_val)} if ObjectId.is_valid(student_id_val) else {"id": student_id_val},
                {"$set": {"placementStatus": "Placed", "placedCompany": company_val}}
            )
            offer_msg = f"Congratulations {student_name_val}! {company_val} has officially extended an employment offer for {job_title_val}."
            if note:
                offer_msg += f"\n\nNote from {recruiter_name_val}: {note}"
            rec_email_id = record_recruiter_communication_event(
                recruiter_user=user,
                student_id=student_id_val,
                student_email=student_email_val,
                student_name=student_name_val,
                subject=f"Offer Extended: {job_title_val} at {company_val}!",
                body_text=offer_msg,
                template_slug="application_acknowledgement",
                job_id=app.get("jobId"),
                job_title=job_title_val,
                company=company_val,
                email_status=initial_email_status
            )
            notif_res = notify_user(
                user_id=student_id_val,
                event_type="offer_extended",
                recipient_email=student_email_val,
                recipient_name=student_name_val,
                context={
                    "name": student_name_val,
                    "recruiter_name": recruiter_name_val,
                    "job_title": job_title_val,
                    "company": company_val,
                    "status": "Offered",
                    "note": note,
                    "title": f"Offer Extended: {job_title_val} at {company_val}!",
                    "message": offer_msg
                },
                related_id=str(app["_id"]),
                recruiter_email_id=rec_email_id
            )

            # Also notify College Placement Cell TPO
            college_id_val = app.get("collegeId")
            if college_id_val:
                college_user = db.users.find_one({"$or": [{"collegeId": college_id_val}, {"role": "college"}]})
                if college_user:
                    notify_user(
                        user_id=str(college_user["_id"]),
                        event_type="admin_event",
                        recipient_email=college_user.get("email"),
                        recipient_name=college_user.get("name", "Placement Cell"),
                        context={
                            "event_title": f"Student Placed: {student_name_val} @ {company_val}",
                            "event_type": "PLACEMENT_OFFER_EXTENDED",
                            "message": f"Student {student_name_val} has received an official offer of employment from {company_val} for {job_title_val}.",
                            "actor": company_val,
                            "target": student_name_val,
                            "timestamp": now_time
                        },
                        related_id=str(app["_id"])
                    )

        elif new_status == "Shortlisted":
            shortlist_msg = f"Great news {student_name_val}! Your profile has been shortlisted by {recruiter_name_val} at {company_val} for {job_title_val}."
            if note:
                shortlist_msg += f"\n\nRecruiter Note: {note}"
            rec_email_id = record_recruiter_communication_event(
                recruiter_user=user,
                student_id=student_id_val,
                student_email=student_email_val,
                student_name=student_name_val,
                subject=f"Great news: You've been shortlisted for {job_title_val} at {company_val}!",
                body_text=shortlist_msg,
                template_slug="shortlisted_notification",
                job_id=app.get("jobId"),
                job_title=job_title_val,
                company=company_val,
                email_status=initial_email_status
            )
            notif_res = notify_user(
                user_id=student_id_val,
                event_type="shortlisted",
                recipient_email=student_email_val,
                recipient_name=student_name_val,
                context={
                    "name": student_name_val,
                    "recruiter_name": recruiter_name_val,
                    "job_title": job_title_val,
                    "company": company_val,
                    "status": "Shortlisted",
                    "note": note,
                    "title": f"Shortlisted for {job_title_val}!",
                    "message": shortlist_msg
                },
                related_id=str(app["_id"]),
                recruiter_email_id=rec_email_id
            )

        elif new_status == "Rejected":
            rej_msg = f"Thank you for your interest in {job_title_val} at {company_val}. The team has decided to proceed with other candidates at this time."
            if note:
                rej_msg += f"\n\nFeedback: {note}"
            rec_email_id = record_recruiter_communication_event(
                recruiter_user=user,
                student_id=student_id_val,
                student_email=student_email_val,
                student_name=student_name_val,
                subject=f"Application Update: {job_title_val} at {company_val}",
                body_text=rej_msg,
                template_slug="rejection_notification",
                job_id=app.get("jobId"),
                job_title=job_title_val,
                company=company_val,
                email_status=initial_email_status
            )
            notif_res = notify_user(
                user_id=student_id_val,
                event_type="rejected",
                recipient_email=student_email_val,
                recipient_name=student_name_val,
                context={
                    "name": student_name_val,
                    "recruiter_name": recruiter_name_val,
                    "job_title": job_title_val,
                    "company": company_val,
                    "status": "Rejected",
                    "note": note,
                    "title": f"Application Update: {job_title_val}",
                    "message": rej_msg
                },
                related_id=str(app["_id"]),
                recruiter_email_id=rec_email_id
            )

        else:
            # Generic stage transition update (e.g. "AI Screened", "Interview")
            stage_msg = f"Your application for {job_title_val} at {company_val} transitioned to stage: {new_status}."
            if note:
                stage_msg += f"\n\nNote: {note}"
            rec_email_id = record_recruiter_communication_event(
                recruiter_user=user,
                student_id=student_id_val,
                student_email=student_email_val,
                student_name=student_name_val,
                subject=f"Application Update ({new_status}): {job_title_val} at {company_val}",
                body_text=stage_msg,
                template_slug="application_acknowledgement",
                job_id=app.get("jobId"),
                job_title=job_title_val,
                company=company_val,
                email_status=initial_email_status
            )
            notif_res = notify_user(
                user_id=student_id_val,
                event_type="stage_updated",
                recipient_email=student_email_val,
                recipient_name=student_name_val,
                context={
                    "name": student_name_val,
                    "recruiter_name": recruiter_name_val,
                    "job_title": job_title_val,
                    "company": company_val,
                    "status": new_status,
                    "note": note,
                    "title": f"Application Moved to {new_status}",
                    "message": stage_msg
                },
                related_id=str(app["_id"]),
                recruiter_email_id=rec_email_id
            )
    except Exception as notif_err:
        print(f"Status update notification trigger warning: {notif_err}")
        
    log_audit_event(str(user.get("_id")), user.get("role"), "APPLICATION_STATUS_UPDATED", f"App {app_id} status updated to {new_status}")
    
    updated_app = db.applications.find_one({"_id": app["_id"]})
    return jsonify({
        "success": True,
        "message": f"Application status updated to {new_status}.",
        "email_configured": notif_res.get("email_configured") if notif_res else None,
        "email_status": notif_res.get("email_status") if notif_res else None,
        "application": serialize_doc(updated_app)
    }), 200

@applications_bp.route("/<app_id>/fit-score", methods=["GET"])
@require_auth()
def get_application_fit_score(app_id):
    db = get_db()
    app = None
    try:
        app = db.applications.find_one({"_id": ObjectId(app_id)})
    except Exception:
        app = db.applications.find_one({"id": app_id})
        
    if not app:
        return jsonify({"error": "Not Found", "message": "Application not found."}), 404
        
    # Get student & job
    student = None
    try:
        student = db.users.find_one({"_id": ObjectId(app["studentId"])})
    except Exception:
        student = db.users.find_one({"id": app["studentId"]})
        
    job = None
    try:
        job = db.jobs.find_one({"_id": ObjectId(app["jobId"])})
    except Exception:
        job = db.jobs.find_one({"id": app["jobId"]})
        
    if not student or not job:
        return jsonify({"error": "Bad Request", "message": "Associated student or job profile missing."}), 400
        
    scorecard = calculate_detailed_fit_score(student, job)
    return jsonify({"success": True, "scorecard": scorecard}), 200
