"""
Notification & Candidate Communication Service
Unifies in-app notification management and transactional email delivery.
Enforces user notification preferences, records delivery logs,
and maintains full backward compatibility with existing platform routes.
"""

import logging
from datetime import datetime, timezone
from bson import ObjectId
from backend.database import get_db
from backend.services.email_service import EmailService

logger = logging.getLogger("smarthire.notification_service")

# Default email notification preferences
DEFAULT_PREFERENCES = {
    "application_updates": True,            # Shortlisted, status changes, rejections
    "job_recommendations": True,            # AI personalized job match alerts
    "resume_analysis": True,                # Resume parsing and ATS scoring notifications
    "interview_reminders": True,            # Interview scheduling, date changes, 24h reminders
    "weekly_digest": False,                 # Weekly digest of relevant jobs & platform stats
    "recruiter_activity": True,             # Recruiter candidate alerts & pipeline updates
    "recruiter_direct_communication": True  # Direct recruiter messages, assessments, follow-ups
}

# Mapping of platform event types to preference categories and templates
EVENT_METADATA = {
    # Student Events
    "welcome": {
        "category": "security_mandatory", # Cannot be opted out
        "template": "welcome.html",
        "default_title": "Welcome to Smart Hiring!",
        "subject": "Welcome to Smart Hiring: AI-Powered Recruitment Platform"
    },
    "profile_completed": {
        "category": "application_updates",
        "template": "profile_completed.html",
        "default_title": "Profile Completed",
        "subject": "Your Candidate Profile is Active & Ready for Screening"
    },
    "resume_uploaded": {
        "category": "resume_analysis",
        "template": "resume_uploaded.html",
        "default_title": "Resume Received",
        "subject": "Resume Received: Queued for AI Skill Extraction"
    },
    "resume_analyzed": {
        "category": "resume_analysis",
        "template": "resume_analyzed.html",
        "default_title": "AI Resume Analysis Complete",
        "subject": "Your AI Resume Analysis & ATS Compatibility Score"
    },
    "job_recommendation": {
        "category": "job_recommendations",
        "template": "job_recommendation.html",
        "default_title": "New Job Matches Found",
        "subject": "New AI Job Recommendations Matching Your Skills"
    },
    "job_recommendations": {
        "category": "job_recommendations",
        "template": "job_recommendation.html",
        "default_title": "New Job Matches Found",
        "subject": "New AI Job Recommendations Matching Your Skills"
    },
    "application_confirmed": {
        "category": "application_updates",
        "template": "application_received.html",
        "default_title": "Application Submitted",
        "subject": "Application Received: {job_title} at {company}"
    },
    "shortlisted": {
        "category": "application_updates",
        "template": "application_status.html",
        "default_title": "Application Shortlisted!",
        "subject": "Great News! You've Been Shortlisted for {job_title}"
    },
    "rejected": {
        "category": "application_updates",
        "template": "application_status.html",
        "default_title": "Application Status Update",
        "subject": "Update on Your Application for {job_title} at {company}"
    },
    "offer_extended": {
        "category": "application_updates",
        "template": "application_status.html",
        "default_title": "Employment Offer Extended!",
        "subject": "Congratulations! Official Offer Extended for {job_title}"
    },
    "stage_updated": {
        "category": "application_updates",
        "template": "application_status.html",
        "default_title": "Application Stage Updated",
        "subject": "Status Update: {job_title} at {company}"
    },
    "interview_scheduled": {
        "category": "interview_reminders",
        "template": "interview_invitation.html",
        "default_title": "Interview Scheduled",
        "subject": "Interview Invitation: {job_title} at {company}"
    },
    "interview_rescheduled": {
        "category": "interview_reminders",
        "template": "interview_invitation.html",
        "default_title": "Interview Rescheduled",
        "subject": "Updated Interview Details: {job_title} at {company}"
    },
    "interview_reminder": {
        "category": "interview_reminders",
        "template": "interview_reminder.html",
        "default_title": "Upcoming Interview Reminder",
        "subject": "Reminder: Upcoming Interview for {job_title} at {company}"
    },

    # Recruiter Events
    "recruiter_new_applicant": {
        "category": "recruiter_activity",
        "template": "recruiter_new_application.html",
        "default_title": "New Applicant Alert",
        "subject": "New Candidate Application for {job_title}: {candidate_name}"
    },
    "recruiter_interview_confirmed": {
        "category": "recruiter_activity",
        "template": "interview_invitation.html",
        "default_title": "Interview Confirmed",
        "subject": "Interview Confirmed: {candidate_name} for {job_title}"
    },
    "recruiter_direct_email": {
        "category": "recruiter_direct_communication",
        "template": "recruiter_direct_message.html",
        "default_title": "New Message from Recruiter",
        "subject": "{subject}"
    },
    "recruiter_message": {
        "category": "recruiter_direct_communication",
        "template": "recruiter_direct_message.html",
        "default_title": "New Message from Recruiter",
        "subject": "{subject}"
    },
    "recruiter_feedback": {
        "category": "application_updates",
        "template": "recruiter_direct_message.html",
        "default_title": "New Recruiter Feedback",
        "subject": "Feedback from {company}: {job_title}"
    },
    "assessment_invitation": {
        "category": "recruiter_direct_communication",
        "template": "recruiter_direct_message.html",
        "default_title": "Coding Assessment Invitation",
        "subject": "Coding Assessment: {job_title} at {company}"
    },
    "job_opportunity": {
        "category": "recruiter_direct_communication",
        "template": "recruiter_direct_message.html",
        "default_title": "Job Opportunity Alert",
        "subject": "Career Opportunity: {job_title} at {company}"
    },
    "follow_up": {
        "category": "recruiter_direct_communication",
        "template": "recruiter_direct_message.html",
        "default_title": "Follow-up from Recruiter",
        "subject": "Follow-up regarding {job_title} at {company}"
    },

    # Admin & College Events
    "admin_event": {
        "category": "security_mandatory",
        "template": "admin_event_alert.html",
        "default_title": "Platform Event Alert",
        "subject": "Smart Hiring Alert: {event_title}"
    },
    "account_approved": {
        "category": "security_mandatory",
        "template": "welcome.html",
        "default_title": "Account Approved!",
        "subject": "Your Smart Hire AI Account Has Been Approved"
    },
    "account_rejected": {
        "category": "security_mandatory",
        "template": "admin_event_alert.html",
        "default_title": "Account Registration Update",
        "subject": "Smart Hire AI: Account Registration Review Update"
    },
    "password_reset": {
        "category": "security_mandatory",
        "template": "admin_event_alert.html",
        "default_title": "Password Reset Request",
        "subject": "Smart Hire AI: Password Reset Request"
    }
}


def get_user_preferences(user_id: str) -> dict:
    """Retrieves user notification preferences or returns defaults."""
    db = get_db()
    try:
        pref = db.notification_preferences.find_one({"user_id": str(user_id)})
        if pref and "preferences" in pref:
            merged = dict(DEFAULT_PREFERENCES)
            merged.update(pref["preferences"])
            return merged
    except Exception as e:
        logger.error(f"Error fetching preferences for user {user_id}: {e}")
    return dict(DEFAULT_PREFERENCES)


def update_user_preferences(user_id: str, updates: dict) -> dict:
    """Updates user notification preferences in MongoDB."""
    db = get_db()
    current = get_user_preferences(user_id)
    # Whitelist valid preference keys
    for k, v in updates.items():
        if k in DEFAULT_PREFERENCES:
            current[k] = bool(v)

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    db.notification_preferences.update_one(
        {"user_id": str(user_id)},
        {"$set": {"user_id": str(user_id), "preferences": current, "updated_at": now_iso}},
        upsert=True
    )
    return current


def create_in_app_notification(
    user_id: str,
    title: str,
    message: str,
    event_type: str = "general",
    related_id: str = None,
    email_status: str = "sent"
) -> dict:
    """
    Saves an in-app notification in MongoDB matching both new schema and legacy schema.
    """
    db = get_db()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    notif_doc = {
        # Standard Schema
        "user_id": str(user_id),
        "type": event_type,
        "title": title,
        "message": message,
        "related_id": str(related_id) if related_id else None,
        "is_read": False,
        "created_at": now_iso,
        "email_status": email_status,

        # Backward compatibility with existing UI components
        "userId": str(user_id),
        "read": False,
        "createdAt": now_iso,
        "timestamp": now_iso
    }

    try:
        res = db.notifications.insert_one(notif_doc)
        notif_doc["id"] = str(res.inserted_id)
        if "_id" in notif_doc:
            notif_doc["_id"] = str(notif_doc["_id"])
        return notif_doc
    except Exception as e:
        logger.error(f"Failed to create in-app notification document: {e}")
        return notif_doc


def notify_user(
    user_id: str,
    event_type: str,
    recipient_email: str,
    recipient_name: str,
    context: dict = None,
    related_id: str = None,
    force_email: bool = False,
    title: str = None,
    message: str = None,
    template_name: str = None,
    template_context: dict = None,
    recruiter_email_id: str = None
) -> dict:
    """
    Core notification dispatcher:
    1. Resolves user's registered email from MongoDB via user_id when available.
    2. Checks user notification preferences before sending email.
    3. Dispatches transactional email (Resend / SMTP) asynchronously (or reports not_configured).
    4. Persists in-app notification in MongoDB alongside delivery status.
    """
    from backend.config import Config

    context = dict(context or {})
    if template_context:
        context.update(template_context)
    if title:
        context["title"] = title
    if message:
        context["message"] = message

    # Resolve registered email and name from MongoDB by user_id
    db = get_db()
    resolved_user_id = str(user_id) if user_id else None
    if resolved_user_id:
        try:
            u_doc = db.users.find_one({"_id": ObjectId(resolved_user_id)}) if ObjectId.is_valid(resolved_user_id) else db.users.find_one({"id": resolved_user_id})
            if u_doc:
                resolved_user_id = str(u_doc["_id"])
                if u_doc.get("email"):
                    recipient_email = u_doc["email"]
                if not recipient_name and u_doc.get("name"):
                    recipient_name = u_doc["name"]
        except Exception as e:
            logger.debug(f"Could not lookup user {resolved_user_id}: {e}")

    meta = EVENT_METADATA.get(event_type, {
        "category": "application_updates",
        "template": "application_status.html",
        "default_title": "Recruitment Notification",
        "subject": "Update from VerifiHire AI"
    })

    category = meta.get("category", "application_updates")
    effective_template = template_name or meta.get("template", "application_status.html")
    default_title = meta.get("default_title", "Recruitment Notification")

    # Ensure dashboard_url / VerifiHire link is always present
    if not context.get("dashboard_url"):
        if event_type in ("recruiter_direct_email", "recruiter_message", "recruiter_feedback", "assessment_invitation", "job_opportunity", "follow_up"):
            context["dashboard_url"] = f"{Config.FRONTEND_URL}/#recruiter_messages"
        elif "interview" in event_type:
            context["dashboard_url"] = f"{Config.FRONTEND_URL}/#interviews"
        else:
            context["dashboard_url"] = f"{Config.FRONTEND_URL}/#applications"

    # Format subject and title
    subject_raw = context.get("subject") or meta.get("subject", "VerifiHire AI Notification")
    title = context.get("title") or default_title
    message = context.get("message") or context.get("note") or f"You have a new update regarding {context.get('job_title', 'your application')}."

    try:
        subject = subject_raw.format(**context)
    except Exception:
        subject = subject_raw

    # Check preferences
    prefs = get_user_preferences(resolved_user_id) if resolved_user_id else DEFAULT_PREFERENCES
    email_allowed = force_email or (category == "security_mandatory") or prefs.get(category, True)

    email_status = "pending"
    email_result = {"status": "pending", "configured": EmailService.is_configured()}

    # Idempotency key to prevent accidental duplicate emails
    idempotency_key = f"{resolved_user_id}:{event_type}:{related_id}" if (resolved_user_id and related_id) else None

    is_testing = False
    try:
        from flask import current_app
        if current_app and current_app.config.get("TESTING", False):
            is_testing = True
    except Exception:
        pass

    in_app_doc = None

    if email_allowed and recipient_email:
        try:
            email_ctx = {**context, "title": title, "message": message, "subject": subject}

            if is_testing or not EmailService.is_configured():
                email_result = EmailService.send_email_sync(
                    recipient_email=recipient_email,
                    subject=subject,
                    template_name=effective_template,
                    context=email_ctx,
                    recipient_name=recipient_name,
                    event_type=event_type,
                    idempotency_key=idempotency_key,
                    recruiter_email_id=recruiter_email_id
                )
                email_status = email_result.get("status", "failed")
            else:
                # Create in-app notification first in 'pending' state so async worker updates it upon completion
                if resolved_user_id:
                    in_app_doc = create_in_app_notification(
                        user_id=resolved_user_id,
                        title=title,
                        message=message,
                        event_type=event_type,
                        related_id=related_id,
                        email_status="pending"
                    )
                EmailService.send_email_async(
                    recipient_email=recipient_email,
                    subject=subject,
                    template_name=effective_template,
                    context=email_ctx,
                    recipient_name=recipient_name,
                    event_type=event_type,
                    idempotency_key=idempotency_key,
                    recruiter_email_id=recruiter_email_id,
                    notification_id=in_app_doc.get("id") if in_app_doc else None
                )
                email_status = "pending"
                email_result = {
                    "status": "pending",
                    "configured": True,
                    "provider": EmailService.get_configured_provider()
                }
        except Exception as e:
            logger.error(f"Error dispatching email to {recipient_email}: {e}")
            email_status = "failed"
            email_result = {"status": "failed", "error": str(e), "configured": EmailService.is_configured()}
    else:
        email_status = "opted_out" if not email_allowed else "no_email_provided"
        email_result = {"status": email_status, "configured": EmailService.is_configured()}
        if email_status == "opted_out" and recipient_email:
            try:
                db.email_logs.insert_one({
                    "recipient": recipient_email,
                    "recipient_name": recipient_name,
                    "subject": subject,
                    "template": effective_template,
                    "event_type": event_type,
                    "provider": "preferences_filter",
                    "status": "opted_out",
                    "attempts": 0,
                    "created_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S"),
                    "note": f"Recipient disabled '{category}' in notification preferences."
                })
            except Exception as e:
                logger.warning(f"Failed to record opted_out email_log: {e}")

    # Save In-App Notification (if not already created before async submission)
    if resolved_user_id and in_app_doc is None:
        in_app_doc = create_in_app_notification(
            user_id=resolved_user_id,
            title=title,
            message=message,
            event_type=event_type,
            related_id=related_id,
            email_status=email_status
        )

    return {
        "success": True,
        "email_status": email_status,
        "email_configured": EmailService.is_configured(),
        "email_result": email_result,
        "in_app_created": in_app_doc is not None,
        "in_app_id": in_app_doc.get("id") if in_app_doc else None,
        "notification": in_app_doc,
        "event_type": event_type,
        "recipient": recipient_email
    }


# ── Backward Compatible Dispatcher ───────────────────────────────────────────

def dispatch_candidate_notification(
    event_type: str,
    recipient_email: str,
    recipient_name: str,
    context: dict
) -> dict:
    """
    Maintains full 100% backward compatibility with existing route calls.
    Looks up student/user by email to populate in-app notifications and preferences.
    """
    db = get_db()
    user = None
    user_id = None
    try:
        user = db.users.find_one({"email": recipient_email.strip().lower()})
        if user:
            user_id = str(user.get("_id", user.get("id")))
    except Exception:
        pass

    res = notify_user(
        user_id=user_id,
        event_type=event_type,
        recipient_email=recipient_email,
        recipient_name=recipient_name,
        context=context,
        related_id=context.get("application_id") or context.get("job_id")
    )

    return {
        "success": True,
        "deliveryMode": res.get("email_status"),
        "emailDelivered": res.get("email_status") in ["sent", "simulated"],
        "subject": context.get("job_title", "Smart Hiring Platform"),
        "recipient": recipient_email
    }
