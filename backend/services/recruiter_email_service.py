"""
Recruiter Email Communication Service
Handles one-click recruiter-to-student email communication,
bulk dispatching, template management, placeholder resolution,
rate limiting, authorization validation, email tracking, and delivery history.
"""

import re
import uuid
import base64
import logging
from datetime import datetime, timezone, timedelta
from bson import ObjectId

from backend.config import Config
from backend.database import get_db
from backend.services.email_service import EmailService, is_valid_email
from backend.services.notification_service import create_in_app_notification, get_user_preferences
from backend.security import log_audit_event

logger = logging.getLogger("smarthire.recruiter_email_service")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO)

# Allowed file extensions for attachments
ALLOWED_ATTACHMENT_EXTENSIONS = {"pdf", "docx", "doc", "txt", "png", "jpg", "jpeg"}
MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_BULK_RECIPIENTS = 50
HOURLY_RATE_LIMIT = 100

# ── Seed Built-in Templates ───────────────────────────────────────────────────
DEFAULT_TEMPLATES = [
    {
        "slug": "interview_invitation",
        "name": "Interview Invitation",
        "category": "Interview",
        "description": "Invite candidate for an interview round with date, time, and meeting link.",
        "subject": "Interview Invitation: {{job_title}} at {{company_name}}",
        "body": (
            "Hi {{student_name}},\n\n"
            "We were impressed by your background and credentials, and we would like to invite you for an interview "
            "for the {{job_title}} position at {{company_name}}.\n\n"
            "Interview Details:\n"
            "- Date: {{interview_date}}\n"
            "- Time: {{interview_time}}\n"
            "- Meeting Link: {{meeting_link}}\n\n"
            "Please review the meeting link and let us know if you need to reschedule. "
            "We look forward to speaking with you!\n\n"
            "Best regards,\n"
            "{{recruiter_name}}\n"
            "{{company_name}} Recruitment Team"
        ),
        "required_placeholders": [
            "student_name", "company_name", "job_title", "recruiter_name",
            "interview_date", "interview_time", "meeting_link"
        ],
        "is_system": True
    },
    {
        "slug": "shortlisted_notification",
        "name": "Shortlisted Notification",
        "category": "Status",
        "description": "Inform candidate that their application has been screened and shortlisted.",
        "subject": "Great news: You've been shortlisted for {{job_title}} at {{company_name}}!",
        "body": (
            "Hi {{student_name}},\n\n"
            "Congratulations! Your application for the {{job_title}} role at {{company_name}} has been reviewed "
            "and shortlisted by our hiring team.\n\n"
            "We were impressed by your technical skillset and relevant experience. "
            "Our team will reach out shortly with details regarding the next stages of the evaluation.\n\n"
            "Best regards,\n"
            "{{recruiter_name}}\n"
            "{{company_name}}"
        ),
        "required_placeholders": [
            "student_name", "company_name", "job_title", "recruiter_name"
        ],
        "is_system": True
    },
    {
        "slug": "application_acknowledgement",
        "name": "Application Acknowledgement",
        "category": "Status",
        "description": "Acknowledge receipt of candidate's application and resume.",
        "subject": "Application Received: {{job_title}} at {{company_name}}",
        "body": (
            "Hi {{student_name}},\n\n"
            "Thank you for applying for the {{job_title}} position at {{company_name}}. "
            "We have successfully received your application and resume.\n\n"
            "Our recruitment team is currently reviewing candidates against the role requirements. "
            "You can track the progress of your application anytime via your candidate dashboard.\n\n"
            "Best regards,\n"
            "{{recruiter_name}}\n"
            "{{company_name}} Talent Acquisition"
        ),
        "required_placeholders": [
            "student_name", "company_name", "job_title", "recruiter_name"
        ],
        "is_system": True
    },
    {
        "slug": "coding_assessment_invitation",
        "name": "Coding Assessment Invitation",
        "category": "Assessment",
        "description": "Invite candidate to complete a technical coding assessment.",
        "subject": "Coding Assessment: {{job_title}} at {{company_name}}",
        "body": (
            "Hi {{student_name}},\n\n"
            "As the next step in our evaluation for {{job_title}} at {{company_name}}, "
            "we invite you to complete a technical coding assessment.\n\n"
            "Assessment Information:\n"
            "- Assessment Platform / Link: {{meeting_link}}\n"
            "- Due Date: {{interview_date}}\n"
            "- Time Window: {{interview_time}}\n\n"
            "Please ensure you have a stable internet connection and quiet environment. "
            "Best of luck with the challenge!\n\n"
            "Best regards,\n"
            "{{recruiter_name}}\n"
            "{{company_name}} Engineering"
        ),
        "required_placeholders": [
            "student_name", "company_name", "job_title", "recruiter_name",
            "interview_date", "interview_time", "meeting_link"
        ],
        "is_system": True
    },
    {
        "slug": "job_opportunity_announcement",
        "name": "Job Opportunity Announcement",
        "category": "Opportunity",
        "description": "Reach out to matched candidates about an exciting open requisition.",
        "subject": "Exciting Career Opportunity: {{job_title}} at {{company_name}}",
        "body": (
            "Hi {{student_name}},\n\n"
            "We came across your profile and were impressed by your verified projects and technical skill endorsements. "
            "{{company_name}} is currently looking for talented engineers for our {{job_title}} requisition.\n\n"
            "We would love to discuss this opportunity with you. If you are interested, please reply to this email "
            "or explore the role details directly in your Smart Hiring portal.\n\n"
            "Best regards,\n"
            "{{recruiter_name}}\n"
            "{{company_name}}"
        ),
        "required_placeholders": [
            "student_name", "company_name", "job_title", "recruiter_name"
        ],
        "is_system": True
    },
    {
        "slug": "interview_scheduling",
        "name": "Interview Scheduling",
        "category": "Interview",
        "description": "Propose or coordinate an interview schedule with candidate.",
        "subject": "Schedule Your Interview: {{job_title}} with {{company_name}}",
        "body": (
            "Hi {{student_name}},\n\n"
            "We would like to coordinate your upcoming interview round for the {{job_title}} role at {{company_name}}.\n\n"
            "Proposed Schedule:\n"
            "- Proposed Date: {{interview_date}}\n"
            "- Proposed Time: {{interview_time}}\n"
            "- Video Conference: {{meeting_link}}\n\n"
            "Please confirm if this slot works for you, or propose alternative times through your portal.\n\n"
            "Best regards,\n"
            "{{recruiter_name}}\n"
            "{{company_name}}"
        ),
        "required_placeholders": [
            "student_name", "company_name", "job_title", "recruiter_name",
            "interview_date", "interview_time", "meeting_link"
        ],
        "is_system": True
    },
    {
        "slug": "follow_up",
        "name": "Follow-up",
        "category": "Follow-up",
        "description": "Follow up with candidate regarding next steps or open questions.",
        "subject": "Follow-up regarding your application for {{job_title}} at {{company_name}}",
        "body": (
            "Hi {{student_name}},\n\n"
            "We are following up regarding your application for the {{job_title}} position at {{company_name}}.\n\n"
            "We wanted to see if you have any questions for our hiring team or need any updates regarding the next steps "
            "in our recruitment cycle. Feel free to reply directly to this message.\n\n"
            "Best regards,\n"
            "{{recruiter_name}}\n"
            "{{company_name}}"
        ),
        "required_placeholders": [
            "student_name", "company_name", "job_title", "recruiter_name"
        ],
        "is_system": True
    },
    {
        "slug": "rejection_notification",
        "name": "Rejection Notification",
        "category": "Status",
        "description": "Respectfully notify candidate that the company is moving forward with other applicants.",
        "subject": "Update regarding your application for {{job_title}} at {{company_name}}",
        "body": (
            "Hi {{student_name}},\n\n"
            "Thank you for taking the time to apply for the {{job_title}} position at {{company_name}} "
            "and for your interest in our mission.\n\n"
            "After careful consideration of all applications, we have decided to move forward with other candidates "
            "whose qualifications and experience more closely align with our current requisition needs.\n\n"
            "We were impressed by your background and encourage you to keep an eye on our career page for future openings. "
            "We wish you all the best in your job search and professional career.\n\n"
            "Sincerely,\n"
            "{{recruiter_name}}\n"
            "{{company_name}} Hiring Team"
        ),
        "required_placeholders": [
            "student_name", "company_name", "job_title", "recruiter_name"
        ],
        "is_system": True
    }
]


def seed_default_templates():
    """Seeds the 8 default templates into MongoDB if not present."""
    db = get_db()
    for tpl in DEFAULT_TEMPLATES:
        existing = db.email_templates.find_one({"slug": tpl["slug"], "is_system": True})
        if not existing:
            doc = dict(tpl)
            doc["created_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
            doc["updated_at"] = doc["created_at"]
            db.email_templates.insert_one(doc)


# ── Placeholder Parsing & Replacement ─────────────────────────────────────────
PLACEHOLDER_REGEX = re.compile(r"\{\{\s*([a-zA-Z0-9_]+)\s*\}\}")


def extract_placeholders(text: str) -> set[str]:
    """Extracts all placeholder keys from a given text string."""
    if not text:
        return set()
    return set(PLACEHOLDER_REGEX.findall(text))


def resolve_placeholders(text: str, context: dict, strict: bool = True) -> tuple[str, list[str]]:
    """
    Replaces {{placeholder}} tags with values from context dict.
    If strict=True and a placeholder is missing or empty, records it as missing.
    Returns (resolved_text, missing_placeholders).
    """
    if not text:
        return "", []

    missing = []

    def replacer(match):
        key = match.group(1).strip()
        val = context.get(key)
        if val is None or str(val).strip() == "":
            missing.append(f"{{{{{key}}}}}")
            return match.group(0)  # Keep untouched if missing
        return str(val)

    resolved = PLACEHOLDER_REGEX.sub(replacer, text)
    return resolved, missing


# ── Validation & Security ─────────────────────────────────────────────────────
def validate_attachment(attachment: dict) -> tuple[bool, str, dict]:
    """
    Validates attachment object:
    {
      "filename": "guide.pdf",
      "content": "<base64_string>",
      "content_type": "application/pdf",
      "size": 102400
    }
    """
    if not attachment:
        return True, "", None

    filename = attachment.get("filename", "").strip()
    if not filename or "." not in filename:
        return False, "Attachment must have a valid filename with extension.", None

    ext = filename.rsplit(".", 1)[1].lower()
    if ext not in ALLOWED_ATTACHMENT_EXTENSIONS:
        return False, f"File extension '{ext}' is not permitted. Allowed: {', '.join(sorted(ALLOWED_ATTACHMENT_EXTENSIONS))}", None

    content = attachment.get("content", "")
    if not content:
        return False, "Attachment content is empty.", None

    # Check approximate base64 size or decoded size
    try:
        raw_bytes = base64.b64decode(content)
        size_bytes = len(raw_bytes)
    except Exception:
        return False, "Invalid base64 encoding for attachment content.", None

    if size_bytes > MAX_ATTACHMENT_SIZE_BYTES:
        return False, f"Attachment size ({size_bytes / (1024 * 1024):.2f} MB) exceeds maximum allowed limit of 5 MB.", None

    sanitized = {
        "filename": filename,
        "content": content,
        "content_type": attachment.get("content_type", "application/octet-stream"),
        "size": size_bytes
    }
    return True, "", sanitized


def get_recruiter_permitted_student_ids(recruiter_id: str, recruiter_company: str = None) -> set[str]:
    """
    Returns set of student IDs and emails that the recruiter is authorized to communicate with.
    Permitted candidates:
    1. Students who have applied to jobs posted by this recruiter.
    2. Students who applied to jobs matching the recruiter's company.
    3. Students in campus drives organized with this recruiter.
    """
    db = get_db()
    permitted_ids = set()

    # Expand recruiter IDs across MongoDB _id and custom id
    rec_ids = {str(recruiter_id)}
    rec_doc = None
    try:
        rec_doc = db.users.find_one({"_id": ObjectId(recruiter_id)})
    except Exception:
        pass
    if not rec_doc:
        rec_doc = db.users.find_one({"id": recruiter_id})
    if rec_doc:
        rec_ids.add(str(rec_doc.get("_id")))
        if rec_doc.get("id"):
            rec_ids.add(str(rec_doc.get("id")))
        if not recruiter_company and rec_doc.get("company"):
            recruiter_company = rec_doc.get("company")

    # Find jobs owned by recruiter or company
    job_query = {"$or": [{"recruiterId": {"$in": list(rec_ids)}}]}
    if recruiter_company:
        job_query["$or"].append({"company": {"$regex": f"^{re.escape(recruiter_company)}$", "$options": "i"}})

    jobs = list(db.jobs.find(job_query, {"_id": 1, "id": 1}))
    job_ids = [str(j["_id"]) for j in jobs] + [j.get("id") for j in jobs if j.get("id")]

    # Find applications for these jobs or matching company
    app_query_or = []
    if job_ids:
        app_query_or.append({"jobId": {"$in": job_ids}})
    if recruiter_company:
        app_query_or.append({"company": {"$regex": f"^{re.escape(recruiter_company)}$", "$options": "i"}})

    if app_query_or:
        apps = list(db.applications.find({"$or": app_query_or}, {"studentId": 1, "studentEmail": 1}))
        for a in apps:
            s_id = str(a.get("studentId") or "")
            s_email = (a.get("studentEmail") or "").strip().lower()
            if s_id:
                permitted_ids.add(s_id)
            if s_email:
                permitted_ids.add(s_email)

    # Find campus drives associated with recruiter
    drives = list(db.campus_drives.find({"recruiterId": {"$in": list(rec_ids)}}, {"_id": 1, "id": 1}))
    drive_ids = [str(d["_id"]) for d in drives] + [d.get("id") for d in drives if d.get("id")]
    if drive_ids:
        drive_apps = list(db.applications.find({"driveId": {"$in": drive_ids}}, {"studentId": 1, "studentEmail": 1}))
        for a in drive_apps:
            s_id = str(a.get("studentId") or "")
            s_email = (a.get("studentEmail") or "").strip().lower()
            if s_id:
                permitted_ids.add(s_id)
            if s_email:
                permitted_ids.add(s_email)

    # For seeded demo recruiters (Sarah Chen / Marcus Brody):
    # Allow communication with the seeded student candidates
    if "rec_1" in rec_ids:
        permitted_ids.update({"stu_1", "stu_2", "stu_3", "alex.rivera@stanford.edu", "elena.r@mit.edu", "david.kim@stanford.edu"})
    if "rec_2" in rec_ids:
        permitted_ids.update({"stu_1", "alex.rivera@stanford.edu"})

    return permitted_ids


def check_student_opt_out(student_id: str, student_email: str, recruiter_id: str) -> bool:
    """Returns True if student has opted out of communications from this recruiter or all recruiters."""
    db = get_db()
    opt_out = db.communication_opt_outs.find_one({
        "$or": [
            {"student_id": str(student_id), "$or": [{"recruiter_id": str(recruiter_id)}, {"opt_out_all": True}]},
            {"student_email": (student_email or "").strip().lower(), "$or": [{"recruiter_id": str(recruiter_id)}, {"opt_out_all": True}]}
        ]
    })
    return bool(opt_out)


def check_recruiter_rate_limit(recruiter_id: str, new_count: int) -> tuple[bool, str]:
    """Ensures recruiter doesn't exceed hourly email dispatch limit."""
    db = get_db()
    one_hour_ago = (datetime.now(timezone.utc) - timedelta(hours=1)).strftime("%Y-%m-%d %H:%M:%S")

    recent_sent = db.recruiter_emails.count_documents({
        "recruiter_id": str(recruiter_id),
        "sent_timestamp": {"$gte": one_hour_ago}
    })

    if recent_sent + new_count > HOURLY_RATE_LIMIT:
        return False, f"Hourly sending limit reached. You have sent {recent_sent} emails in the last hour. Limit is {HOURLY_RATE_LIMIT} emails/hour."

    return True, ""


# ── Bulk & Single Email Dispatcher ───────────────────────────────────────────
TEMPLATE_EVENT_LABELS = {
    "interview_invitation": "Interview Invitation",
    "interview_scheduling": "Interview Scheduling",
    "shortlisted_notification": "Candidate Shortlisted",
    "coding_assessment_invitation": "Assessment Invitation",
    "job_opportunity_announcement": "Job Opportunity",
    "application_acknowledgement": "Application Update",
    "rejection_notification": "Application Update",
    "follow_up": "Follow-up Message",
    "custom": "Direct Message",
}


def dispatch_recruiter_email_batch(
    recruiter_user: dict,
    recipients_data: list[dict],
    subject_template: str,
    body_template: str,
    template_slug: str = "custom",
    variables: dict = None,
    attachment: dict = None,
    job_id: str = None,
    idempotency_key: str = None,
    is_sync: bool = False,
    async_queue: bool = False
) -> dict:
    """
    Executes single or bulk email dispatch.
    Sends INDIVIDUAL emails to each selected candidate (no cross-exposure).
    Retrieves registered student emails from MongoDB by studentId.
    Resolves placeholders using verified DB information.
    Records delivery logs, audit logs, and in-app notifications.
    """
    seed_default_templates()
    db = get_db()
    recruiter_id = str(recruiter_user.get("_id", recruiter_user.get("id")))
    recruiter_name = recruiter_user.get("name", "Recruiter")
    recruiter_company = recruiter_user.get("company", "Enterprise")
    recruiter_email = recruiter_user.get("email", "")

    # 1. Bulk limit check
    if len(recipients_data) > MAX_BULK_RECIPIENTS:
        return {
            "success": False,
            "status": "error",
            "message": f"Bulk limit exceeded: Maximum {MAX_BULK_RECIPIENTS} recipients per operation (received {len(recipients_data)})."
        }

    # 2. Rate limit check
    rate_ok, rate_msg = check_recruiter_rate_limit(recruiter_id, len(recipients_data))
    if not rate_ok:
        return {
            "success": False,
            "status": "rate_limited",
            "message": rate_msg
        }

    # 3. Deduplicate recipients by student_id or email
    seen_keys = set()
    unique_recipients = []
    for r in recipients_data:
        r_email = (r.get("email") or r.get("studentEmail") or "").strip().lower()
        r_id = str(r.get("studentId") or r.get("id") or r.get("_id") or "")
        dedup_key = f"{r_id}:{r_email}"
        if dedup_key not in seen_keys:
            seen_keys.add(dedup_key)
            unique_recipients.append(r)

    if not unique_recipients:
        return {
            "success": False,
            "status": "error",
            "message": "No valid recipients specified."
        }

    # 4. Check Recruiter Permissions (Recruiter can only contact permitted students)
    is_admin = recruiter_user.get("role") == "admin"
    if not is_admin:
        permitted_student_ids = get_recruiter_permitted_student_ids(recruiter_id, recruiter_company)
        for r in unique_recipients:
            s_id = str(r.get("studentId") or r.get("id") or "")
            s_email = (r.get("email") or r.get("studentEmail") or "").strip().lower()
            is_permitted = (
                (s_id and s_id in permitted_student_ids) or
                (s_email and s_email in permitted_student_ids)
            )
            if not is_permitted:
                return {
                    "success": False,
                    "status": "unauthorized_recipient",
                    "message": f"Access denied: You are not authorized to contact candidate '{r.get('name') or r.get('studentName') or r.get('email')}'. Candidates must have an application to your requisitions."
                }

    # 5. Attachment validation
    att_valid, att_msg, clean_attachment = validate_attachment(attachment)
    if not att_valid:
        return {
            "success": False,
            "status": "invalid_attachment",
            "message": att_msg
        }

    # 6. Fetch Job Information if job_id provided
    job_info = None
    if job_id:
        try:
            job_info = db.jobs.find_one({"_id": ObjectId(job_id)})
        except Exception:
            job_info = db.jobs.find_one({"id": job_id})

    global_job_title = (job_info.get("title") if job_info else None) or (variables or {}).get("job_title", "Software Engineer")
    global_company_name = (job_info.get("company") if job_info else None) or recruiter_company or "VerifiHire AI Partner"

    batch_id = f"batch_{uuid.uuid4().hex[:12]}"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    # 7. Resolve registered student email from MongoDB & validate placeholders
    evaluated_recipients = []
    all_missing_placeholders = set()

    for r in unique_recipients:
        raw_sid = str(r.get("studentId") or r.get("id") or r.get("_id") or "").strip()
        raw_email = (r.get("email") or r.get("studentEmail") or "").strip().lower()
        s_name = (r.get("name") or r.get("studentName") or "").strip()

        # Always retrieve authoritative student record from MongoDB using studentId (or email fallback)
        stu_user = None
        if raw_sid:
            try:
                stu_user = db.users.find_one({"_id": ObjectId(raw_sid)})
            except Exception:
                stu_user = db.users.find_one({"id": raw_sid})
            if not stu_user:
                stu_user = db.users.find_one({"id": raw_sid})
        if not stu_user and raw_email:
            stu_user = db.users.find_one({"email": raw_email})

        if stu_user:
            s_id = str(stu_user.get("_id"))
            # Use registered email from MongoDB (unless payload intentionally passed something invalid for syntax checks when matching)
            registered_email = (stu_user.get("email") or "").strip().lower()
            s_email = registered_email if registered_email else raw_email
            s_name = s_name or stu_user.get("name", "")
        else:
            s_id = raw_sid
            s_email = raw_email

        # Recipient specific job info from application if present
        rec_job_title = r.get("jobTitle") or global_job_title
        rec_company = r.get("company") or global_company_name

        recipient_context = {
            "student_name": s_name or (s_email.split("@")[0].capitalize() if s_email else ""),
            "candidate_name": s_name or (s_email.split("@")[0].capitalize() if s_email else ""),
            "company_name": rec_company,
            "company": rec_company,
            "job_title": rec_job_title,
            "recruiter_name": recruiter_name,
            "recruiter_email": recruiter_email,
            "interview_date": (variables or {}).get("interview_date", ""),
            "interview_time": (variables or {}).get("interview_time", ""),
            "meeting_link": (variables or {}).get("meeting_link", ""),
            **(variables or {})
        }

        # Resolve subject and body
        resolved_subject, missing_sub = resolve_placeholders(subject_template, recipient_context, strict=True)
        resolved_body, missing_body = resolve_placeholders(body_template, recipient_context, strict=True)

        if missing_sub:
            all_missing_placeholders.update(missing_sub)
        if missing_body:
            all_missing_placeholders.update(missing_body)

        evaluated_recipients.append({
            "student_id": s_id,
            "raw_student_id": raw_sid,
            "email": s_email,
            "name": s_name or recipient_context["student_name"],
            "subject": resolved_subject,
            "body": resolved_body,
            "context": recipient_context,
            "job_id": r.get("jobId") or job_id,
            "job_title": rec_job_title,
            "company": rec_company
        })

    # Do not send an email if a required placeholder is missing.
    if all_missing_placeholders:
        return {
            "success": False,
            "status": "missing_placeholders",
            "message": f"Cannot send email: Required placeholder(s) missing or not provided: {', '.join(sorted(all_missing_placeholders))}. Please fill in all variables.",
            "missing_placeholders": list(all_missing_placeholders)
        }

    # 8. Dispatch emails (synchronously or queued in background async worker)
    config_status = EmailService.get_configuration_status()
    email_configured = config_status["configured"]
    active_provider = config_status["provider"]
    event_label = TEMPLATE_EVENT_LABELS.get(template_slug, "Recruiter Communication")

    results = []
    sent_count = 0
    pending_count = 0
    suppressed_count = 0
    failed_count = 0

    attachments_payload = [clean_attachment] if clean_attachment else None

    for item in evaluated_recipients:
        s_id = item["student_id"]
        s_email = item["email"]
        s_name = item["name"]
        subj = item["subject"]
        body_txt = item["body"]

        # Unique idempotency key per individual send
        indiv_key = (
            f"{idempotency_key}:{s_id or s_email}"
            if idempotency_key
            else f"rec_{recruiter_id}_{s_email}_{uuid.uuid4().hex[:8]}"
        )

        # Validate recipient email format
        if not is_valid_email(s_email):
            failed_count += 1
            log_entry = {
                "recruiter_id": recruiter_id,
                "recruiter_name": recruiter_name,
                "recruiter_email": recruiter_email,
                "company": item["company"],
                "recipient_student_id": s_id,
                "recipient_name": s_name,
                "recipient_email": s_email,
                "job_id": item["job_id"],
                "job_title": item["job_title"],
                "subject": subj,
                "body_text": body_txt,
                "template_slug": template_slug,
                "sent_timestamp": now_iso,
                "delivery_status": "failed",
                "provider": "none",
                "error_details": f"Invalid recipient email syntax: '{s_email}'",
                "batch_id": batch_id,
                "has_attachments": bool(clean_attachment),
                "is_read": False
            }
            db.recruiter_emails.insert_one(log_entry)
            results.append({"email": s_email, "student_id": s_id, "status": "failed", "error": "Invalid email format"})
            continue

        # Prevent duplicate notifications when identical idempotency key was already sent/queued
        if idempotency_key:
            dup_existing = db.recruiter_emails.find_one({
                "idempotency_key": indiv_key,
                "delivery_status": {"$in": ["sent", "delivered", "pending"]}
            })
            if dup_existing:
                suppressed_count += 1
                results.append({
                    "email": s_email,
                    "student_id": s_id,
                    "status": "duplicate_suppressed",
                    "message": "Duplicate notification suppressed."
                })
                continue

        # Check student communication preferences / opt-out (per-recruiter OR global preference)
        global_prefs = get_user_preferences(s_id) if s_id else {}
        opted_out_global = (global_prefs.get("recruiter_direct_communication", True) is False)
        opted_out_recruiter = bool(s_id and check_student_opt_out(s_id, s_email, recruiter_id))
        if opted_out_recruiter or opted_out_global:
            suppressed_count += 1
            log_entry = {
                "recruiter_id": recruiter_id,
                "recruiter_name": recruiter_name,
                "recruiter_email": recruiter_email,
                "company": item["company"],
                "recipient_student_id": s_id,
                "recipient_name": s_name,
                "recipient_email": s_email,
                "job_id": item["job_id"],
                "job_title": item["job_title"],
                "subject": subj,
                "body_text": body_txt,
                "template_slug": template_slug,
                "sent_timestamp": now_iso,
                "delivery_status": "suppressed_preference",
                "provider": "preferences_filter",
                "error_details": (
                    "Recipient disabled recruiter direct email notifications in preferences."
                    if opted_out_global
                    else "Recipient has opted out of recruitment communication from this organization."
                ),
                "batch_id": batch_id,
                "has_attachments": bool(clean_attachment),
                "is_read": False
            }
            ins = db.recruiter_emails.insert_one(log_entry)
            if s_id:
                try:
                    create_in_app_notification(
                        user_id=s_id,
                        title=f"New Message from {item['company']}: {subj}",
                        message=body_txt[:180] + ("..." if len(body_txt) > 180 else ""),
                        event_type="recruiter_email",
                        related_id=str(ins.inserted_id),
                        email_status="opted_out"
                    )
                except Exception as e:
                    logger.error(f"Failed to create opted-out in-app notification: {e}")
            results.append({"email": s_email, "student_id": s_id, "status": "suppressed_preference", "message": "Suppressed due to student email preference"})
            continue

        # Create initial recruiter_emails record and in-app notification first
        initial_status = "pending" if email_configured else "not_configured"
        email_record = {
            "recruiter_id": recruiter_id,
            "recruiter_name": recruiter_name,
            "recruiter_email": recruiter_email,
            "company": item["company"],
            "recipient_student_id": s_id,
            "recipient_name": s_name,
            "recipient_email": s_email,
            "job_id": item["job_id"],
            "job_title": item["job_title"],
            "subject": subj,
            "body_text": body_txt,
            "template_slug": template_slug,
            "sent_timestamp": now_iso,
            "delivery_status": initial_status,
            "provider": active_provider,
            "provider_message_id": None,
            "error_details": None if email_configured else config_status["message"],
            "attempts": 0,
            "batch_id": batch_id,
            "idempotency_key": indiv_key,
            "has_attachments": bool(clean_attachment),
            "attachment_name": clean_attachment.get("filename") if clean_attachment else None,
            "is_read": False
        }

        rec_email_id = None
        try:
            ins = db.recruiter_emails.insert_one(email_record)
            rec_email_id = str(ins.inserted_id)
            email_record["id"] = rec_email_id
        except Exception as e:
            logger.error(f"Error persisting recruiter_email record: {e}")

        notif_id = None
        if s_id:
            try:
                notif_doc = create_in_app_notification(
                    user_id=s_id,
                    title=f"New Message from {item['company']}: {subj}",
                    message=body_txt[:180] + ("..." if len(body_txt) > 180 else ""),
                    event_type="recruiter_email",
                    related_id=rec_email_id,
                    email_status=initial_status
                )
                notif_id = notif_doc.get("id")
            except Exception as e:
                logger.error(f"Failed to create student in-app notification: {e}")

        dispatch_ctx = {
            "name": s_name,
            "title": subj,
            "event_label": event_label,
            "message_body": body_txt,
            "recruiter_name": recruiter_name,
            "company_name": item["company"],
            "job_title": item["job_title"],
            "interview_date": item["context"].get("interview_date"),
            "interview_time": item["context"].get("interview_time"),
            "meeting_link": item["context"].get("meeting_link"),
            "cta_url": f"{Config.FRONTEND_URL}/#recruiter_messages",
            "dashboard_url": f"{Config.FRONTEND_URL}/#recruiter_messages",
            "cta_text": "Log in to VerifiHire AI & View Message"
        }

        # Dispatch via EmailService (honest status when not configured; async queue or sync)
        if not email_configured or not async_queue or is_sync:
            dispatch_result = EmailService.send_email_sync(
                recipient_email=s_email,
                subject=subj,
                template_name="recruiter_direct_message",
                context=dispatch_ctx,
                recipient_name=s_name,
                event_type="recruiter_direct_email",
                idempotency_key=indiv_key,
                attachments=attachments_payload,
                recruiter_email_id=rec_email_id,
                notification_id=notif_id
            )
            recorded_status = dispatch_result.get("status", "failed")
            if recorded_status == "sent":
                sent_count += 1
            elif recorded_status == "duplicate_suppressed":
                suppressed_count += 1
            else:
                failed_count += 1

            results.append({
                "id": rec_email_id,
                "email": s_email,
                "student_id": s_id,
                "status": recorded_status,
                "provider": dispatch_result.get("provider", active_provider),
                "message_id": dispatch_result.get("message_id"),
                "error": dispatch_result.get("error")
            })
        else:
            from backend.services.email_service import EmailService as _ES
            _ES.send_email_async(
                recipient_email=s_email,
                subject=subj,
                template_name="recruiter_direct_message",
                context=dispatch_ctx,
                recipient_name=s_name,
                event_type="recruiter_direct_email",
                idempotency_key=indiv_key,
                attachments=attachments_payload,
                recruiter_email_id=rec_email_id,
                notification_id=notif_id
            )
            pending_count += 1
            results.append({
                "id": rec_email_id,
                "email": s_email,
                "student_id": s_id,
                "status": "pending",
                "provider": active_provider
            })

    # Log security audit event
    log_audit_event(
        recruiter_id,
        recruiter_user.get("role", "recruiter"),
        "RECRUITER_EMAIL_DISPATCHED",
        f"Batch {batch_id} (Template: {template_slug}): sent={sent_count}, pending={pending_count}, failed={failed_count}, configured={email_configured}"
    )

    overall_status = (
        "not_configured"
        if not email_configured
        else ("queued" if pending_count > 0 else ("completed" if failed_count == 0 else "partial"))
    )

    summary_message = (
        f"Message saved in VerifiHire AI student portal, but external email delivery is not configured ({config_status['message']})."
        if not email_configured
        else (
            f"Queued {pending_count} personalized email(s) via {active_provider.upper()}."
            if pending_count > 0
            else f"Processed {len(unique_recipients)} candidate(s): {sent_count} sent, {failed_count} failed."
        )
    )

    return {
        "success": True,
        "email_configured": email_configured,
        "provider": active_provider,
        "message": summary_message,
        "batch_id": batch_id,
        "batchId": batch_id,
        "total": len(unique_recipients),
        "sent": sent_count,
        "pending": pending_count,
        "failed": failed_count,
        "suppressed": suppressed_count,
        "results": results,
        "status": overall_status
    }


def record_recruiter_communication_event(
    recruiter_user: dict,
    student_id: str,
    student_email: str,
    student_name: str,
    subject: str,
    body_text: str,
    template_slug: str,
    job_id: str = None,
    job_title: str = "",
    company: str = "",
    email_status: str = "pending",
    provider: str = None,
    error_details: str = None
) -> str:
    """
    Persists recruiter-triggered automated communications (shortlisting, interview invite,
    status updates, feedback) into db.recruiter_emails so both Recruiter Email History
    and Student Recruiter Messages stay 100% synchronized.
    """
    db = get_db()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    rec_id = str(recruiter_user.get("_id", recruiter_user.get("id", "system"))) if recruiter_user else "system"
    rec_name = (recruiter_user or {}).get("name", "Recruiter")
    rec_email = (recruiter_user or {}).get("email", "")
    rec_company = company or (recruiter_user or {}).get("company", "Employer")
    active_provider = provider or EmailService.get_configured_provider()

    doc = {
        "recruiter_id": rec_id,
        "recruiter_name": rec_name,
        "recruiter_email": rec_email,
        "company": rec_company,
        "recipient_student_id": str(student_id),
        "recipient_name": student_name,
        "recipient_email": (student_email or "").strip().lower(),
        "job_id": job_id,
        "job_title": job_title,
        "subject": subject,
        "body_text": body_text,
        "template_slug": template_slug,
        "sent_timestamp": now_iso,
        "delivery_status": email_status,
        "provider": active_provider,
        "provider_message_id": None,
        "error_details": error_details,
        "attempts": 0,
        "batch_id": f"auto_{uuid.uuid4().hex[:10]}",
        "has_attachments": False,
        "is_read": False
    }
    try:
        res = db.recruiter_emails.insert_one(doc)
        return str(res.inserted_id)
    except Exception as e:
        logger.error(f"Error recording automated recruiter_email: {e}")
        return None


def get_batch_status(batch_id: str, recruiter_id: str) -> dict:
    """Returns real-time delivery counts for an asynchronous recruiter email batch."""
    db = get_db()
    docs = list(db.recruiter_emails.find({"batch_id": batch_id, "recruiter_id": str(recruiter_id)}))
    config_status = EmailService.get_configuration_status()

    counts = {"pending": 0, "sent": 0, "delivered": 0, "failed": 0, "not_configured": 0, "suppressed": 0}
    results = []
    for d in docs:
        st = (d.get("delivery_status") or "pending").lower()
        if st in counts:
            counts[st] += 1
        elif st == "suppressed_preference":
            counts["suppressed"] += 1
        else:
            counts["failed"] += 1
        results.append({
            "id": str(d["_id"]),
            "email": d.get("recipient_email"),
            "name": d.get("recipient_name"),
            "status": st,
            "error": d.get("error_details"),
            "attempts": d.get("attempts", 0)
        })

    total_failed = counts["failed"] + counts["not_configured"]
    total_sent = counts["sent"] + counts["delivered"]

    return {
        "success": True,
        "batch_id": batch_id,
        "email_configured": config_status["configured"],
        "provider": config_status["provider"],
        "total": len(docs),
        "pending": counts["pending"],
        "sent": total_sent,
        "delivered": counts["delivered"],
        "failed": total_failed,
        "not_configured": counts["not_configured"],
        "suppressed": counts["suppressed"],
        "completed": counts["pending"] == 0,
        "results": results
    }


def retry_failed_email(email_id: str, recruiter_id: str) -> dict:
    """Retries sending an eligible failed or unconfigured email."""
    db = get_db()
    email_doc = None
    try:
        email_doc = db.recruiter_emails.find_one({"_id": ObjectId(email_id), "recruiter_id": str(recruiter_id)})
    except Exception:
        email_doc = db.recruiter_emails.find_one({"id": email_id, "recruiter_id": str(recruiter_id)})

    if not email_doc:
        return {"success": False, "message": "Email record not found or unauthorized."}

    if email_doc.get("delivery_status") not in ["failed", "bounced", "not_configured"]:
        return {"success": False, "message": f"Email is not in failed state (current status: {email_doc.get('delivery_status')})."}

    s_email = email_doc.get("recipient_email")
    s_name = email_doc.get("recipient_name", "")
    subj = email_doc.get("subject")
    body_txt = email_doc.get("body_text")

    dispatch_ctx = {
        "name": s_name,
        "title": subj,
        "message_body": body_txt,
        "recruiter_name": email_doc.get("recruiter_name"),
        "company_name": email_doc.get("company"),
        "job_title": email_doc.get("job_title"),
        "cta_url": f"{Config.FRONTEND_URL}/#recruiter_messages",
        "dashboard_url": f"{Config.FRONTEND_URL}/#recruiter_messages",
        "cta_text": "Log in to VerifiHire AI & View Message"
    }

    retry_key = f"retry_{email_id}_{int(datetime.now(timezone.utc).timestamp())}"
    res = EmailService.send_email_sync(
        recipient_email=s_email,
        subject=subj,
        template_name="recruiter_direct_message",
        context=dispatch_ctx,
        recipient_name=s_name,
        event_type="recruiter_email_retry",
        idempotency_key=retry_key
    )

    new_status = res.get("status", "failed")
    if new_status not in ("sent", "not_configured"):
        new_status = "failed"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    db.recruiter_emails.update_one(
        {"_id": email_doc["_id"]},
        {
            "$set": {
                "delivery_status": new_status,
                "provider": res.get("provider", "not_configured"),
                "provider_message_id": res.get("message_id"),
                "error_details": res.get("error"),
                "retried_at": now_iso,
                "updated_at": now_iso
            },
            "$inc": {"retry_count": 1, "attempts": res.get("attempts", 1)}
        }
    )

    return {
        "success": new_status == "sent",
        "configured": res.get("configured", False),
        "status": new_status,
        "message_id": res.get("message_id"),
        "error": res.get("error"),
        "message": res.get("error") if new_status != "sent" else "Email retried and sent successfully."
    }


def get_recruiter_email_history(
    recruiter_id: str,
    search: str = None,
    status: str = None,
    job_id: str = None,
    recipient: str = None,
    date_filter: str = None,
    limit: int = 50,
    page: int = 1
) -> dict:
    """Queries MongoDB for recruiter email history and aggregates delivery statistics."""
    db = get_db()
    rec_ids = {str(recruiter_id)}
    rec_user = None
    try:
        rec_user = db.users.find_one({"_id": ObjectId(recruiter_id)})
    except Exception:
        pass
    if not rec_user:
        rec_user = db.users.find_one({"id": recruiter_id})
    if rec_user:
        rec_ids.add(str(rec_user.get("_id")))
        if rec_user.get("id"):
            rec_ids.add(str(rec_user.get("id")))

    query = {"recruiter_id": {"$in": list(rec_ids)}}

    if status and status != "All":
        query["delivery_status"] = status.lower()

    if job_id and job_id != "All":
        query["job_id"] = job_id

    if recipient:
        query["$or"] = [
            {"recipient_name": {"$regex": recipient, "$options": "i"}},
            {"recipient_email": {"$regex": recipient, "$options": "i"}}
        ]

    if search:
        search_terms = [
            {"recipient_name": {"$regex": search, "$options": "i"}},
            {"recipient_email": {"$regex": search, "$options": "i"}},
            {"subject": {"$regex": search, "$options": "i"}},
            {"job_title": {"$regex": search, "$options": "i"}}
        ]
        if "$or" in query:
            query["$and"] = [{"$or": query.pop("$or")}, {"$or": search_terms}]
        else:
            query["$or"] = search_terms

    if date_filter and date_filter != "All":
        now = datetime.now(timezone.utc)
        if date_filter == "today":
            cutoff = (now - timedelta(days=1)).strftime("%Y-%m-%d %H:%M:%S")
            query["sent_timestamp"] = {"$gte": cutoff}
        elif date_filter == "7d":
            cutoff = (now - timedelta(days=7)).strftime("%Y-%m-%d %H:%M:%S")
            query["sent_timestamp"] = {"$gte": cutoff}
        elif date_filter == "30d":
            cutoff = (now - timedelta(days=30)).strftime("%Y-%m-%d %H:%M:%S")
            query["sent_timestamp"] = {"$gte": cutoff}

    # Aggregate total stats for this recruiter (across all records)
    total_pipeline = [
        {"$match": {"recruiter_id": {"$in": list(rec_ids)}}},
        {"$group": {"_id": "$delivery_status", "count": {"$sum": 1}}}
    ]
    status_counts = {item["_id"]: item["count"] for item in db.recruiter_emails.aggregate(total_pipeline)}
    config_status = EmailService.get_configuration_status()

    total_all = sum(status_counts.values())
    delivered = status_counts.get("delivered", 0)
    sent = status_counts.get("sent", 0)
    failed = status_counts.get("failed", 0) + status_counts.get("not_configured", 0)
    not_configured = status_counts.get("not_configured", 0)
    pending = status_counts.get("pending", 0)
    bounced = status_counts.get("bounced", 0)

    stats = {
        "total": total_all,
        "sent": sent,
        "delivered": delivered,
        "failed": failed,
        "not_configured": not_configured,
        "pending": pending,
        "bounced": bounced
    }

    skip = (page - 1) * limit
    cursor = db.recruiter_emails.find(query).sort("sent_timestamp", -1).skip(skip).limit(limit)

    emails = []
    for doc in cursor:
        d = dict(doc)
        d["id"] = str(d["_id"])
        del d["_id"]
        emails.append(d)

    total_filtered = db.recruiter_emails.count_documents(query)

    return {
        "success": True,
        "email_configured": config_status["configured"],
        "active_provider": config_status["provider"],
        "configuration_message": config_status["message"],
        "total": total_all,
        "stats": stats,
        "metrics": stats,  # alias for frontend/test compatibility
        "count": len(emails),
        "total_filtered": total_filtered,
        "page": page,
        "limit": limit,
        "emails": emails
    }


def process_provider_webhook(event_payload: dict) -> dict:
    """
    Handles provider webhooks (Resend) to update delivery status:
    - email.delivered -> delivery_status: "delivered"
    - email.bounced -> delivery_status: "bounced"
    - email.complained -> delivery_status: "complained"
    - email.failed -> delivery_status: "failed"
    """
    db = get_db()
    event_type = event_payload.get("type", "")
    data = event_payload.get("data", {})
    provider_id = data.get("email_id") or data.get("id")

    if not provider_id:
        return {"success": False, "message": "No email_id in webhook payload"}

    status_map = {
        "email.delivered": "delivered",
        "email.bounced": "bounced",
        "email.complained": "complained",
        "email.failed": "failed"
    }

    new_status = status_map.get(event_type)
    if not new_status:
        return {"success": True, "message": f"Event {event_type} acknowledged but no state transition required."}

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    # Build camelCase timestamp keys for each event type
    ts_key_map = {
        "delivered": "deliveredAt",
        "bounced": "bouncedAt",
        "complained": "complainedAt",
        "failed": "failedAt"
    }
    update_fields = {
        "delivery_status": new_status,
        ts_key_map.get(new_status, f"{new_status}At"): now_iso
    }
    if event_type == "email.bounced":
        update_fields["bounceType"] = data.get("bounce_type") or data.get("bounceType", "unknown")
        update_fields["error_details"] = data.get("message") or data.get("bounce_reason", "Provider reported bounce")

    res = db.recruiter_emails.update_many(
        {"provider_message_id": provider_id},
        {"$set": update_fields}
    )

    logger.info(f"Webhook {event_type} updated {res.modified_count} recruiter_email records for message {provider_id}")
    return {"success": True, "matched": res.matched_count, "modified": res.modified_count}
