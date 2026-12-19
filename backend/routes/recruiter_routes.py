"""
Recruiter & ATS Management Routes
Pipeline funnel analytics, bulk screening, and interview scheduling.
"""

import re
import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.config import Config
from backend.database import get_db
from backend.security import require_auth, log_audit_event
from backend.services.notification_service import dispatch_candidate_notification, notify_user
from backend.services.recruiter_email_service import (
    seed_default_templates,
    dispatch_recruiter_email_batch,
    get_recruiter_email_history,
    get_batch_status,
    record_recruiter_communication_event,
    retry_failed_email,
    process_provider_webhook
)
from backend.services.email_service import EmailService, _email_executor

recruiter_bp = Blueprint("recruiters", __name__, url_prefix="/api/v1/recruiters")

def serialize_doc(doc: dict) -> dict:
    if not doc:
        return {}
    clean = dict(doc)
    if "_id" in clean:
        clean["id"] = str(clean["_id"])
        del clean["_id"]
    return clean

@recruiter_bp.route("/<recruiter_id>/pipeline", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "admin"])
def get_recruiter_pipeline(recruiter_id):
    db = get_db()
    user = getattr(request, "current_user", {}) or {}
    rec_ids = [str(recruiter_id)]
    if user.get("id"):
        rec_ids.append(str(user.get("id")))
    if user.get("_id"):
        rec_ids.append(str(user.get("_id")))
    
    job_query = [{"recruiterId": {"$in": rec_ids}}]
    if user.get("company"):
        job_query.append({"company": user.get("company")})
    
    # Find all jobs by this recruiter or matching company
    jobs = list(db.jobs.find({"$or": job_query}))
    job_ids = [str(j["_id"]) for j in jobs] + [j.get("id") for j in jobs if j.get("id")]
    
    app_query = [{"jobId": {"$in": job_ids}}]
    if user.get("company"):
        app_query.append({"company": user.get("company")})
    apps = list(db.applications.find({"$or": app_query}))
    
    stages = {
        "Applied": [],
        "AI Screened": [],
        "Shortlisted": [],
        "Interview": [],
        "Offered": [],
        "Rejected": []
    }
    
    for a in apps:
        stage = a.get("status", "Applied")
        if stage in stages:
            stages[stage].append(serialize_doc(a))
        else:
            stages["Applied"].append(serialize_doc(a))
            
    funnel = {
        "totalApplications": len(apps),
        "aiScreenedCount": len(stages["AI Screened"]) + len(stages["Shortlisted"]) + len(stages["Interview"]) + len(stages["Offered"]),
        "shortlistedCount": len(stages["Shortlisted"]) + len(stages["Interview"]) + len(stages["Offered"]),
        "interviewCount": len(stages["Interview"]) + len(stages["Offered"]),
        "offeredCount": len(stages["Offered"]),
        "conversionRate": f"{(len(stages['Offered']) / len(apps) * 100):.1f}%" if apps else "0.0%"
    }
    
    return jsonify({
        "success": True,
        "funnel": funnel,
        "pipelineStages": stages,
        "jobs": [serialize_doc(j) for j in jobs]
    }), 200

@recruiter_bp.route("/bulk-screen", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def bulk_screen_candidates():
    data = request.get_json() or {}
    job_id = data.get("jobId")
    threshold = int(data.get("threshold", 75))
    target_stage = data.get("targetStage", "Shortlisted")
    
    if not job_id:
        return jsonify({"error": "Bad Request", "message": "jobId is required."}), 400
        
    db = get_db()
    # Find candidates for this job who are in "Applied" or "AI Screened"
    candidates = list(db.applications.find({
        "jobId": job_id,
        "status": {"$in": ["Applied", "AI Screened"]},
        "matchScore": {"$gte": threshold}
    }))
    
    updated_count = 0
    now_time = datetime.utcnow().strftime("%Y-%m-%d %I:%M %p")
    
    for cand in candidates:
        updated_history = list(cand.get("stageHistory", []))
        updated_history.append({
            "stage": target_stage,
            "timestamp": now_time,
            "note": f"Promoted via 1-Click Bulk Screening (Match Score: {cand.get('matchScore')}%, Threshold: {threshold}%)"
        })
        
        db.applications.update_one(
            {"_id": cand["_id"]},
            {"$set": {"status": target_stage, "stageHistory": updated_history}}
        )
        updated_count += 1
        
        # Dispatch shortlisted notification
        if target_stage == "Shortlisted":
            stu_id = str(cand.get("studentId"))
            stu_email = cand.get("studentEmail")
            stu_name = cand.get("studentName")
            stu_user = None
            try:
                stu_user = db.users.find_one({"_id": ObjectId(stu_id)}) if ObjectId.is_valid(stu_id) else db.users.find_one({"id": stu_id})
            except Exception:
                pass
            if stu_user:
                stu_id = str(stu_user["_id"])
                stu_email = stu_user.get("email") or stu_email
                stu_name = stu_user.get("name") or stu_name

            rec_user = request.current_user
            shortlist_msg = f"Congratulations {stu_name}! Your profile was shortlisted for {cand.get('jobTitle')} at {cand.get('company')} through automated screening (Match Score: {cand.get('matchScore')}%)."
            rec_email_id = record_recruiter_communication_event(
                recruiter_user=rec_user,
                student_id=stu_id,
                student_email=stu_email,
                student_name=stu_name,
                subject=f"Shortlisted for {cand.get('jobTitle')} at {cand.get('company')}!",
                body_text=shortlist_msg,
                template_slug="shortlisted_notification",
                job_id=cand.get("jobId"),
                job_title=cand.get("jobTitle", ""),
                company=cand.get("company", ""),
                email_status="pending" if EmailService.is_configured() else "not_configured"
            )
            notify_user(
                user_id=stu_id,
                event_type="shortlisted",
                recipient_email=stu_email,
                recipient_name=stu_name,
                context={
                    "name": stu_name,
                    "recruiter_name": rec_user.get("name", "Hiring Team"),
                    "job_title": cand.get("jobTitle"),
                    "company": cand.get("company"),
                    "status": "Shortlisted",
                    "title": f"Shortlisted for {cand.get('jobTitle')}!",
                    "message": shortlist_msg
                },
                related_id=str(cand["_id"]),
                recruiter_email_id=rec_email_id
            )
            
    user = request.current_user
    log_audit_event(
        str(user.get("_id")),
        user.get("role"),
        "BULK_SCREENING_EXECUTED",
        f"Promoted {updated_count} candidates for job {job_id} to {target_stage}"
    )
    
    return jsonify({
        "success": True,
        "message": f"Bulk screening processed. {updated_count} candidate(s) promoted to {target_stage}.",
        "promotedCount": updated_count
    }), 200

@recruiter_bp.route("/interviews", methods=["POST"])
@recruiter_bp.route("/schedule-interview", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def schedule_interview():
    data = request.get_json() or {}
    user = request.current_user
    
    application_id = data.get("applicationId") or data.get("application_id")
    date = data.get("date")
    time = data.get("time")
    
    if not application_id or not date or not time:
        return jsonify({"error": "Bad Request", "message": "applicationId, date, and time are required."}), 400
        
    db = get_db()
    app = None
    try:
        app = db.applications.find_one({"_id": ObjectId(application_id)})
    except Exception:
        app = db.applications.find_one({"id": application_id})
        
    if not app:
        return jsonify({"error": "Not Found", "message": "Application record not found."}), 404
        
    interview_doc = {
        "applicationId": application_id,
        "candidateName": app.get("studentName"),
        "candidateEmail": app.get("studentEmail"),
        "candidateAvatar": app.get("studentAvatar"),
        "jobTitle": app.get("jobTitle"),
        "company": app.get("company"),
        "date": date,
        "time": time,
        "timezone": data.get("timezone", "PST"),
        "interviewer": user.get("name", "Hiring Lead"),
        "recruiterId": str(user.get("_id", user.get("id"))),
        "studentId": app.get("studentId"),
        "type": data.get("type", "Technical"),
        "format": data.get("format", "Video Call"),
        "meetingLink": data.get("meetingLink") or "https://meet.google.com/smarthire-interview",
        "status": "Scheduled",
        "notes": data.get("notes", "Technical deep dive & system architecture review"),
        "scheduledAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    }
    
    res = db.interviews.insert_one(interview_doc)
    interview_doc["id"] = str(res.inserted_id)
    
    # Update application stage to "Interview"
    now_time = datetime.utcnow().strftime("%Y-%m-%d %I:%M %p")
    updated_history = list(app.get("stageHistory", []))
    updated_history.append({
        "stage": "Interview",
        "timestamp": now_time,
        "note": f"Interview scheduled for {date} at {time} with {user.get('name')}"
    })
    db.applications.update_one(
        {"_id": app["_id"]},
        {"$set": {"status": "Interview", "stageHistory": updated_history}}
    )
    
    # ── Notification Triggers: Candidate Invitation & Recruiter Confirmation ─
    cand_notif_res = None
    try:
        # Resolve registered student email from MongoDB
        stu_id = str(app.get("studentId"))
        stu_email = app.get("studentEmail")
        stu_name = app.get("studentName")
        stu_user = None
        try:
            stu_user = db.users.find_one({"_id": ObjectId(stu_id)}) if ObjectId.is_valid(stu_id) else db.users.find_one({"id": stu_id})
        except Exception:
            pass
        if stu_user:
            stu_id = str(stu_user["_id"])
            stu_email = stu_user.get("email") or stu_email
            stu_name = stu_user.get("name") or stu_name

        iv_msg = (
            f"Your interview for {app.get('jobTitle')} at {app.get('company')} with {user.get('name')} "
            f"is confirmed for {date} at {time} ({data.get('timezone', 'PST')}).\n"
            f"Round: {data.get('type', 'Technical Round')} ({data.get('format', 'Video Call')})\n"
            f"Meeting Link: {interview_doc['meetingLink']}"
        )
        if data.get("notes"):
            iv_msg += f"\nNotes: {data.get('notes')}"

        rec_email_id = record_recruiter_communication_event(
            recruiter_user=user,
            student_id=stu_id,
            student_email=stu_email,
            student_name=stu_name,
            subject=f"Interview Invitation: {app.get('jobTitle')} at {app.get('company')}",
            body_text=iv_msg,
            template_slug="interview_invitation",
            job_id=app.get("jobId"),
            job_title=app.get("jobTitle", ""),
            company=app.get("company", ""),
            email_status="pending" if EmailService.is_configured() else "not_configured"
        )

        # 1. Send Interview Invitation to Candidate
        cand_notif_res = notify_user(
            user_id=stu_id,
            event_type="interview_scheduled",
            recipient_email=stu_email,
            recipient_name=stu_name,
            context={
                "name": stu_name,
                "recruiter_name": user.get("name", "Hiring Lead"),
                "job_title": app.get("jobTitle"),
                "company": app.get("company"),
                "date": date,
                "time": time,
                "timezone": data.get("timezone", "PST"),
                "interviewer": user.get("name", "Hiring Lead"),
                "meeting_link": interview_doc["meetingLink"],
                "round": data.get("type", "Technical Round"),
                "format": data.get("format", "Video Call"),
                "notes": data.get("notes", ""),
                "title": f"Interview Scheduled: {app.get('jobTitle')}",
                "message": iv_msg
            },
            related_id=interview_doc["id"],
            recruiter_email_id=rec_email_id
        )

        # 2. Send Confirmation to Recruiter
        notify_user(
            user_id=str(user.get("_id", user.get("id"))),
            event_type="recruiter_interview_confirmed",
            recipient_email=user.get("email"),
            recipient_name=user.get("name", "Recruiter"),
            context={
                "candidate_name": stu_name,
                "candidate_email": stu_email,
                "job_title": app.get("jobTitle"),
                "company": app.get("company"),
                "date": date,
                "time": time,
                "timezone": data.get("timezone", "PST"),
                "meeting_link": interview_doc["meetingLink"],
                "title": f"Interview Booked: {stu_name}",
                "message": f"Interview with {stu_name} for {app.get('jobTitle')} has been scheduled for {date} at {time}."
            },
            related_id=interview_doc["id"]
        )
    except Exception as notif_err:
        print(f"Interview notification dispatch warning: {notif_err}")
    
    log_audit_event(str(user.get("_id")), user.get("role"), "INTERVIEW_SCHEDULED", f"Interview scheduled with {app.get('studentName')}")
    
    return jsonify({
        "success": True,
        "message": "Interview scheduled and candidate invitation processed.",
        "email_configured": EmailService.is_configured(),
        "email_status": cand_notif_res.get("email_status") if cand_notif_res else "unknown",
        "interview": serialize_doc(interview_doc)
    }), 201

@recruiter_bp.route("/<recruiter_id>/interviews", methods=["GET"])
@require_auth()
def get_interviews(recruiter_id):
    db = get_db()
    interviews_cursor = db.interviews.find({"recruiterId": recruiter_id}).sort("date", 1)
    interviews = [serialize_doc(i) for i in interviews_cursor]
    return jsonify({"success": True, "count": len(interviews), "interviews": interviews}), 200

@recruiter_bp.route("/candidate/<student_id>", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "college", "admin"])
def get_candidate_dossier(student_id):
    """
    Returns full verified dossier for candidate:
    - Profile & Bio
    - Verified GitHub project evidence
    - Coding assessment scores & badges
    - AI mock interview performance
    - Career readiness score
    """
    user = request.current_user
    if user.get("role") == "recruiter" and (user.get("status") == "pending" or user.get("isVerified") is False):
        return jsonify({
            "error": "Forbidden",
            "message": "Your recruiter account is pending administrative verification. Candidate evidence access is restricted until approved."
        }), 403

    db = get_db()
    student = None
    try:
        student = db.users.find_one({"_id": ObjectId(student_id)})
    except Exception:
        student = db.users.find_one({"id": student_id})

    if not student:
        return jsonify({"success": False, "error": "Candidate not found"}), 404

    # 1. Fetch GitHub evidence
    evidences = list(db.project_evidence.find({"studentId": student_id}).sort("updatedAt", -1))
    clean_evidences = []
    for ev in evidences:
        clean_evidences.append({
            "repoName": ev.get("repoName"),
            "owner": ev.get("owner"),
            "candidateNotes": ev.get("candidateNotes"),
            "report": ev.get("report")
        })

    # 2. Fetch assessments
    assessments = list(db.assessment_results.find({"studentId": student_id}).sort("createdAt", -1).limit(10))
    clean_assessments = [serialize_doc(a) for a in assessments]

    # 3. Fetch mock interviews
    interviews = list(db.mock_interviews.find({"studentId": student_id, "status": "Completed"}).sort("completedAt", -1).limit(5))
    clean_interviews = []
    for iv in interviews:
        rep = iv.get("report") or iv
        clean_interviews.append({
            "category": rep.get("category"),
            "targetRole": rep.get("targetRole"),
            "overallScore": rep.get("overallScore"),
            "strengths": rep.get("strengths", []),
            "improvements": rep.get("improvements", [])
        })

    # 4. If jobId provided in query param, calculate 5-pillar explainable match!
    job_id = request.args.get("jobId")
    explainable_match = None
    if job_id:
        from backend.services.ai_matching_service import calculate_detailed_fit_score
        job = None
        try:
            job = db.jobs.find_one({"_id": ObjectId(job_id)})
        except Exception:
            job = db.jobs.find_one({"id": job_id})
        if job:
            explainable_match = calculate_detailed_fit_score(student, job)

    return jsonify({
        "success": True,
        "candidate": {
            "id": str(student.get("_id", student.get("id"))),
            "name": student.get("name"),
            "email": student.get("email"),
            "college": student.get("college") or student.get("university"),
            "department": student.get("department"),
            "graduationYear": student.get("graduationYear"),
            "degree": student.get("degree"),
            "skills": student.get("skills", []),
            "verifiedSkills": student.get("verifiedSkills", []),
            "githubVerified": student.get("githubVerified", False),
            "verifiedProjectsCount": len(clean_evidences),
            "readinessScore": student.get("readinessScore", 80),
            "readinessTier": student.get("readinessTier", "Developing"),
            "assessmentBadges": student.get("assessmentBadges", []),
            "githubEvidence": clean_evidences,
            "assessmentHistory": clean_assessments,
            "mockInterviewHistory": clean_interviews,
            "explainableMatch": explainable_match
        }
    }), 200

@recruiter_bp.route("/feedback", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def provide_feedback():
    """Allows recruiter to record qualitative candidate feedback after review or interview."""
    user = request.current_user
    db = get_db()
    data = request.get_json(silent=True) or {}

    application_id = data.get("applicationId")
    student_id = data.get("studentId")
    feedback_text = data.get("feedback", "").strip()
    strengths = data.get("strengths", [])
    recommendations = data.get("recommendations", [])

    if not feedback_text:
        return jsonify({"success": False, "error": "Feedback text is required"}), 400

    now_iso = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    feedback_doc = {
        "recruiterId": str(user.get("_id", user.get("id"))),
        "recruiterName": user.get("name", "Recruiter"),
        "company": user.get("company", "Employer"),
        "studentId": student_id,
        "applicationId": application_id,
        "feedback": feedback_text,
        "strengths": strengths,
        "recommendations": recommendations,
        "createdAt": now_iso
    }

    db.recruiter_feedback.insert_one(feedback_doc)

    # Dispatch notification to student
    if student_id:
        try:
            student = None
            try:
                student = db.users.find_one({"_id": ObjectId(student_id)})
            except Exception:
                student = db.users.find_one({"id": student_id})
            if student:
                canonical_stu_id = str(student["_id"])
                fb_subject = f"Recruiter Feedback from {user.get('company', 'Employer')}"
                rec_email_id = record_recruiter_communication_event(
                    recruiter_user=user,
                    student_id=canonical_stu_id,
                    student_email=student.get("email"),
                    student_name=student.get("name", "Student"),
                    subject=fb_subject,
                    body_text=feedback_text,
                    template_slug="follow_up",
                    company=user.get("company", "Employer"),
                    email_status="pending" if EmailService.is_configured() else "not_configured"
                )
                notify_user(
                    user_id=canonical_stu_id,
                    event_type="recruiter_feedback",
                    recipient_email=student.get("email"),
                    recipient_name=student.get("name", "Student"),
                    context={
                        "name": student.get("name", "Student"),
                        "recruiter_name": user.get("name", "Recruiter"),
                        "company_name": user.get("company", "Employer"),
                        "company": user.get("company", "Employer"),
                        "job_title": data.get("jobTitle", "Application Evaluation"),
                        "subject": fb_subject,
                        "message_body": feedback_text,
                        "feedback": feedback_text[:200],
                        "title": f"New Recruiter Feedback from {user.get('company', 'Employer')}",
                        "message": f"{user.get('name')} from {user.get('company', 'Employer')} shared feedback: {feedback_text[:200]}"
                    },
                    related_id=str(feedback_doc.get("_id", "")),
                    recruiter_email_id=rec_email_id
                )
        except Exception as e:
            print(f"Feedback notification error: {e}")

    return jsonify({
        "success": True,
        "email_configured": EmailService.is_configured(),
        "message": "Recruiter feedback saved and candidate notified."
    }), 201


# ── RECRUITER EMAIL COMMUNICATION SYSTEM ──────────────────────────────────────
from flask import current_app

# Compatibility blueprint for root /recruiter/... endpoints
recruiter_compat_bp = Blueprint("recruiter_compat", __name__, url_prefix="/recruiter")


def _handle_send_emails():
    """Unified handler for sending emails from recruiter to candidates."""
    user = request.current_user
    data = request.get_json() or {}

    recipients = data.get("recipients") or []
    subject = (data.get("subject") or "").strip()
    message = (data.get("message") or data.get("body") or "").strip()
    template_slug = data.get("templateSlug") or data.get("template_id") or "custom"
    variables = data.get("variables") or data.get("context") or {}
    attachment = data.get("attachment")
    job_id = data.get("jobId") or data.get("job_id")
    idempotency_key = data.get("idempotencyKey") or data.get("idempotency_key")
    async_send = data.get("asyncSend", True)

    if not recipients or not isinstance(recipients, list):
        return jsonify({"error": "Bad Request", "message": "At least one recipient is required."}), 400

    if not subject:
        return jsonify({"error": "Bad Request", "message": "Email subject is required."}), 400

    if not message:
        return jsonify({"error": "Bad Request", "message": "Email message body is required."}), 400

    # Determine if synchronous execution is needed (e.g. in test suites or explicitly requested)
    is_testing = False
    try:
        is_testing = current_app.config.get("TESTING", False)
    except Exception:
        pass

    run_sync = is_testing or (not async_send)
    result = dispatch_recruiter_email_batch(
        recruiter_user=user,
        recipients_data=recipients,
        subject_template=subject,
        body_template=message,
        template_slug=template_slug,
        variables=variables,
        attachment=attachment,
        job_id=job_id,
        idempotency_key=idempotency_key,
        is_sync=run_sync,
        async_queue=not run_sync
    )

    if not result.get("success"):
        err_status = result.get("status")
        status_code = (
            403 if err_status == "unauthorized_recipient"
            else (429 if err_status == "rate_limited" else 400)
        )
        return jsonify(result), status_code

    # 202 Accepted when queued asynchronously in live worker pool; 200 when completed synchronously or unconfigured
    status_code = 202 if result.get("pending", 0) > 0 else 200
    return jsonify(result), status_code


def _handle_get_history():
    """Unified handler for fetching recruiter email history."""
    user = request.current_user
    recruiter_id = str(user.get("_id", user.get("id")))

    search = request.args.get("search")
    status = request.args.get("status")
    job_id = request.args.get("jobId") or request.args.get("job_id")
    recipient = request.args.get("recipient")
    date_filter = request.args.get("date") or request.args.get("dateRange")
    page = int(request.args.get("page", 1))
    limit = int(request.args.get("limit", 50))

    history = get_recruiter_email_history(
        recruiter_id=recruiter_id,
        search=search,
        status=status,
        job_id=job_id,
        recipient=recipient,
        date_filter=date_filter,
        limit=limit,
        page=page
    )
    return jsonify(history), 200


def _handle_get_email_detail(email_id):
    """Unified handler for fetching a single email's detail."""
    user = request.current_user
    recruiter_id = str(user.get("_id", user.get("id")))
    is_admin = user.get("role") == "admin"
    db = get_db()

    query = {}
    try:
        query["_id"] = ObjectId(email_id)
    except Exception:
        query["id"] = email_id

    doc = db.recruiter_emails.find_one(query)
    if not doc:
        return jsonify({"error": "Not Found", "message": "Email record not found."}), 404

    if not is_admin and str(doc.get("recruiter_id")) != recruiter_id:
        return jsonify({"error": "Forbidden", "message": "Access denied to this email record."}), 403

    return jsonify({"success": True, "email": serialize_doc(doc)}), 200


def _handle_get_templates():
    """Unified handler for getting email templates."""
    seed_default_templates()
    user = request.current_user
    recruiter_id = str(user.get("_id", user.get("id"))) if user else None
    db = get_db()

    query = {"$or": [{"is_system": True}]}
    if recruiter_id:
        query["$or"].append({"recruiter_id": recruiter_id})

    templates = list(db.email_templates.find(query).sort("name", 1))
    return jsonify({
        "success": True,
        "count": len(templates),
        "templates": [serialize_doc(t) for t in templates]
    }), 200


def _handle_create_template():
    """Unified handler for creating a new custom email template."""
    user = request.current_user
    recruiter_id = str(user.get("_id", user.get("id")))
    data = request.get_json() or {}

    name = (data.get("name") or "").strip()
    subject = (data.get("subject") or "").strip()
    body = (data.get("body") or "").strip()
    category = data.get("category", "Custom")

    if not name or not subject or not body:
        return jsonify({"error": "Bad Request", "message": "Name, subject, and body are required."}), 400

    slug = re.sub(r"[^a-z0-9_]+", "_", name.lower()).strip("_")
    db = get_db()
    now_iso = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

    doc = {
        "slug": f"{slug}_{uuid.uuid4().hex[:6]}",
        "name": name,
        "category": category,
        "description": data.get("description", f"Custom template by {user.get('name')}"),
        "subject": subject,
        "body": body,
        "required_placeholders": data.get("required_placeholders", []),
        "is_system": False,
        "recruiter_id": recruiter_id,
        "created_at": now_iso,
        "updated_at": now_iso
    }

    res = db.email_templates.insert_one(doc)
    doc["id"] = str(res.inserted_id)

    log_audit_event(recruiter_id, user.get("role", "recruiter"), "EMAIL_TEMPLATE_CREATED", f"Created template '{name}'")

    return jsonify({"success": True, "template": serialize_doc(doc)}), 201


def _handle_update_template(template_id):
    """Unified handler for updating an email template."""
    user = request.current_user
    recruiter_id = str(user.get("_id", user.get("id")))
    is_admin = user.get("role") == "admin"
    db = get_db()

    query = {}
    try:
        query["_id"] = ObjectId(template_id)
    except Exception:
        query["id"] = template_id

    existing = db.email_templates.find_one(query)
    if not existing:
        return jsonify({"error": "Not Found", "message": "Template not found."}), 404

    # Recruiter can update their own custom templates, or admins can update any
    if not is_admin and existing.get("is_system", False) and str(existing.get("recruiter_id")) != recruiter_id:
        return jsonify({"error": "Forbidden", "message": "System default templates cannot be directly modified. Create a custom template instead."}), 403

    data = request.get_json() or {}
    updates = {"updated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")}
    if "name" in data:
        updates["name"] = data["name"].strip()
    if "subject" in data:
        updates["subject"] = data["subject"].strip()
    if "body" in data:
        updates["body"] = data["body"].strip()
    if "category" in data:
        updates["category"] = data["category"]

    db.email_templates.update_one(query, {"$set": updates})
    updated = db.email_templates.find_one(query)

    log_audit_event(recruiter_id, user.get("role", "recruiter"), "EMAIL_TEMPLATE_UPDATED", f"Updated template {template_id}")

    return jsonify({"success": True, "template": serialize_doc(updated)}), 200


# ── Blueprint Route Bindings for /api/v1/recruiters/emails/... ───────────────
@recruiter_bp.route("/emails/config-status", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "admin"])
def get_email_config_status_v1():
    return jsonify({"success": True, **EmailService.get_configuration_status()}), 200


@recruiter_bp.route("/emails/send", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def send_emails_v1():
    return _handle_send_emails()


@recruiter_bp.route("/emails/history", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "admin"])
def get_emails_history_v1():
    return _handle_get_history()


@recruiter_bp.route("/emails/batch/<batch_id>", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "admin"])
def get_email_batch_status_v1(batch_id):
    user = request.current_user
    recruiter_id = str(user.get("_id", user.get("id")))
    return jsonify(get_batch_status(batch_id, recruiter_id)), 200


@recruiter_bp.route("/emails/<email_id>", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "admin"])
def get_email_detail_v1(email_id):
    return _handle_get_email_detail(email_id)


@recruiter_bp.route("/emails/<email_id>/retry", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def retry_failed_email_route(email_id):
    user = request.current_user
    recruiter_id = str(user.get("_id", user.get("id")))
    res = retry_failed_email(email_id, recruiter_id)
    status_code = 200 if res.get("success") else 400
    return jsonify(res), status_code


@recruiter_bp.route("/emails/test", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def send_test_recruiter_email():
    """Sends a test copy of the email message to the recruiter's registered email."""
    user = request.current_user
    data = request.get_json() or {}
    subject = (data.get("subject") or "Test: Recruitment Communication").strip()
    message = (data.get("message") or data.get("body") or "This is a preview test of your recruitment email template.").strip()
    variables = data.get("variables") or {}

    recruiter_email = user.get("email")
    recruiter_name = user.get("name", "Recruiter")
    company_name = user.get("company", "VerifiHire Enterprise")

    # Replace placeholders with test values
    test_context = {
        "student_name": "Alex Sample",
        "candidate_name": "Alex Sample",
        "company_name": company_name,
        "job_title": variables.get("job_title", "Senior Fullstack Engineer"),
        "recruiter_name": recruiter_name,
        "interview_date": variables.get("interview_date", "Friday, Nov 28, 2026"),
        "interview_time": variables.get("interview_time", "10:30 AM PST"),
        "meeting_link": variables.get("meeting_link", "https://meet.google.com/test-sample-call"),
        **variables
    }

    test_subj = subject
    test_body = message
    for k, v in test_context.items():
        test_subj = test_subj.replace(f"{{{{{k}}}}}", str(v))
        test_body = test_body.replace(f"{{{{{k}}}}}", str(v))

    disp_res = EmailService.send_email_sync(
        recipient_email=recruiter_email,
        subject=f"[TEST] {test_subj}",
        template_name="recruiter_direct_message",
        context={
            "name": recruiter_name,
            "message_body": test_body,
            "recruiter_name": recruiter_name,
            "company_name": company_name,
            "interview_date": test_context.get("interview_date"),
            "interview_time": test_context.get("interview_time"),
            "meeting_link": test_context.get("meeting_link"),
            "cta_url": f"{Config.FRONTEND_URL}/#dashboard",
            "cta_text": "Open Recruiter Portal"
        },
        recipient_name=recruiter_name,
        event_type="test_email",
        idempotency_key=None
    )

    is_ok = disp_res.get("success", False)
    status_val = disp_res.get("status", "failed")
    return jsonify({
        "success": is_ok,
        "configured": disp_res.get("configured", False),
        "status": status_val,
        "provider": disp_res.get("provider", "not_configured"),
        "error": disp_res.get("error"),
        "message": (
            f"Test email dispatched to {recruiter_email} via {disp_res.get('provider', '').upper()}."
            if is_ok
            else (disp_res.get("error") or f"Test email delivery {status_val}.")
        ),
        "details": disp_res
    }), 200


@recruiter_bp.route("/email-templates", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "admin"])
def get_templates_v1():
    return _handle_get_templates()


@recruiter_bp.route("/email-templates", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def create_template_v1():
    return _handle_create_template()


@recruiter_bp.route("/email-templates/<template_id>", methods=["PUT", "PATCH"])
@require_auth(allowed_roles=["recruiter", "admin"])
def update_template_v1(template_id):
    return _handle_update_template(template_id)


@recruiter_bp.route("/email-templates/<template_id>", methods=["DELETE"])
@require_auth(allowed_roles=["recruiter", "admin"])
def delete_template_v1(template_id):
    user = request.current_user
    recruiter_id = str(user.get("_id", user.get("id")))
    is_admin = user.get("role") == "admin"
    db = get_db()

    query = {}
    try:
        query["_id"] = ObjectId(template_id)
    except Exception:
        query["id"] = template_id

    tpl = db.email_templates.find_one(query)
    if not tpl:
        return jsonify({"error": "Not Found", "message": "Template not found."}), 404

    if tpl.get("is_system", False) and not is_admin:
        return jsonify({"error": "Forbidden", "message": "System default templates cannot be deleted."}), 403

    if not is_admin and str(tpl.get("recruiter_id")) != recruiter_id:
        return jsonify({"error": "Forbidden", "message": "Access denied to delete this template."}), 403

    db.email_templates.delete_one(query)
    return jsonify({"success": True, "message": "Template deleted successfully."}), 200


@recruiter_bp.route("/emails/webhook", methods=["POST"])
def email_webhook_handler():
    """Receives email delivery webhooks from Resend/providers."""
    payload = request.get_json() or {}
    res = process_provider_webhook(payload)
    return jsonify({"status": "processed", **res}), 200


# ── Compatibility Blueprint Routes for /recruiter/... ────────────────────────
@recruiter_compat_bp.route("/emails/send", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def send_emails_compat():
    return _handle_send_emails()


@recruiter_compat_bp.route("/emails/history", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "admin"])
def get_emails_history_compat():
    return _handle_get_history()


@recruiter_compat_bp.route("/emails/<email_id>", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "admin"])
def get_email_detail_compat(email_id):
    return _handle_get_email_detail(email_id)


@recruiter_compat_bp.route("/email-templates", methods=["GET"])
@require_auth(allowed_roles=["recruiter", "admin"])
def get_templates_compat():
    return _handle_get_templates()


@recruiter_compat_bp.route("/email-templates", methods=["POST"])
@require_auth(allowed_roles=["recruiter", "admin"])
def create_template_compat():
    return _handle_create_template()


@recruiter_compat_bp.route("/email-templates/<template_id>", methods=["PUT", "PATCH"])
@require_auth(allowed_roles=["recruiter", "admin"])
def update_template_compat(template_id):
    return _handle_update_template(template_id)


@recruiter_compat_bp.route("/email-templates/<template_id>", methods=["DELETE"])
@require_auth(allowed_roles=["recruiter", "admin"])
def delete_template_compat(template_id):
    return delete_template_v1(template_id)


@recruiter_compat_bp.route("/emails/webhook", methods=["POST"])
def email_webhook_compat():
    """Receives email delivery webhooks from Resend/providers (compat route)."""
    payload = request.get_json() or {}
    res = process_provider_webhook(payload)
    return jsonify({"status": "processed", **res}), 200


