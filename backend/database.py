import os
import pymongo
from pymongo import MongoClient, ASCENDING, DESCENDING
from backend.config import Config

_mongo_client = None
_db = None

def get_client():
    global _mongo_client
    if _mongo_client is None:
        _mongo_client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=5000)
    return _mongo_client

def get_db():
    global _db
    if _db is None:
        client = get_client()
        _db = client[Config.DATABASE_NAME]
    return _db

def init_db():
    """Initializes indexes and ensures storage folders exist."""
    db = get_db()
    
    # Ensure upload directory exists
    os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
    
    try:
        # Users indexes
        db.users.create_index([("email", ASCENDING)], unique=True)
        db.users.create_index([("role", ASCENDING)])
        db.users.create_index([("collegeId", ASCENDING)])
        
        # Jobs indexes
        db.jobs.create_index([("recruiterId", ASCENDING)])
        db.jobs.create_index([("status", ASCENDING)])
        db.jobs.create_index([("postedDate", DESCENDING)])
        
        # Applications indexes
        db.applications.create_index([("studentId", ASCENDING), ("jobId", ASCENDING)])
        db.applications.create_index([("jobId", ASCENDING)])
        db.applications.create_index([("studentId", ASCENDING)])
        db.applications.create_index([("collegeId", ASCENDING)])
        db.applications.create_index([("status", ASCENDING)])
        
        # Campus Drives indexes
        db.campus_drives.create_index([("collegeId", ASCENDING)])
        db.campus_drives.create_index([("recruiterId", ASCENDING)])
        db.campus_drives.create_index([("driveDate", ASCENDING)])
        
        # Interviews indexes
        db.interviews.create_index([("studentId", ASCENDING)])
        db.interviews.create_index([("recruiterId", ASCENDING)])
        db.interviews.create_index([("status", ASCENDING)])
        
        # Audit logs and automation logs
        db.audit_logs.create_index([("timestamp", DESCENDING)])
        db.audit_logs.create_index([("userId", ASCENDING)])
        db.automation_logs.create_index([("timestamp", DESCENDING)])
        db.automation_logs.create_index([("workflowId", ASCENDING)])

        # Notifications indexes
        db.notifications.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
        db.notifications.create_index([("user_id", ASCENDING), ("is_read", ASCENDING)])
        db.notifications.create_index([("userId", ASCENDING), ("createdAt", DESCENDING)])
        db.notifications.create_index([("userId", ASCENDING), ("read", ASCENDING)])

        # Notification Preferences indexes
        db.notification_preferences.create_index([("user_id", ASCENDING)], unique=True)

        # Email delivery logs indexes
        db.email_logs.create_index([("created_at", DESCENDING)])
        db.email_logs.create_index([("recipient", ASCENDING)])
        db.email_logs.create_index([("status", ASCENDING)])
        db.email_logs.create_index([("idempotency_key", ASCENDING)], sparse=True)

        # Recruiter direct emails and template indexes
        db.recruiter_emails.create_index([("recruiter_id", ASCENDING), ("sent_timestamp", DESCENDING)])
        db.recruiter_emails.create_index([("recipient_student_id", ASCENDING)])
        db.recruiter_emails.create_index([("recipient_email", ASCENDING)])
        db.recruiter_emails.create_index([("delivery_status", ASCENDING)])
        db.recruiter_emails.create_index([("job_id", ASCENDING)])
        db.recruiter_emails.create_index([("batch_id", ASCENDING)], sparse=True)
        db.recruiter_emails.create_index([("idempotency_key", ASCENDING)], sparse=True)
        db.recruiter_emails.create_index([("provider_message_id", ASCENDING)], sparse=True)

        db.email_templates.create_index([("recruiter_id", ASCENDING)])
        db.email_templates.create_index([("is_system", ASCENDING)])
        db.email_templates.create_index([("slug", ASCENDING)])

        db.communication_opt_outs.create_index([("student_id", ASCENDING), ("recruiter_id", ASCENDING)])
        db.communication_opt_outs.create_index([("student_email", ASCENDING)])

        # VerifiHire AI Indexes
        # GitHub connections & project evidence
        db.github_connections.create_index([("studentId", ASCENDING)], unique=True)
        db.github_connections.create_index([("username", ASCENDING)])
        db.project_evidence.create_index([("studentId", ASCENDING), ("repoName", ASCENDING)])
        db.project_evidence.create_index([("studentId", ASCENDING)])

        # Skill profiles, readiness reports, and learning roadmaps
        db.skill_profiles.create_index([("studentId", ASCENDING)], unique=True)
        db.readiness_reports.create_index([("studentId", ASCENDING), ("targetRole", ASCENDING)])
        db.readiness_reports.create_index([("studentId", ASCENDING), ("createdAt", DESCENDING)])
        db.learning_roadmaps.create_index([("studentId", ASCENDING)], unique=True)

        # Coding assessments & results
        db.assessments.create_index([("roleTarget", ASCENDING)])
        db.assessments.create_index([("language", ASCENDING), ("difficulty", ASCENDING)])
        db.assessment_results.create_index([("studentId", ASCENDING), ("assessmentId", ASCENDING)])
        db.assessment_results.create_index([("studentId", ASCENDING), ("createdAt", DESCENDING)])

        # Mock interviews
        db.mock_interviews.create_index([("studentId", ASCENDING), ("createdAt", DESCENDING)])

        # Candidate matches and recruiter feedback
        db.candidate_matches.create_index([("studentId", ASCENDING), ("jobId", ASCENDING)], unique=True)
        db.candidate_matches.create_index([("jobId", ASCENDING), ("overallScore", DESCENDING)])
        db.recruiter_feedback.create_index([("studentId", ASCENDING), ("applicationId", ASCENDING)])
        
        print("MongoDB indexes initialized successfully.")
    except Exception as e:
        print(f"Index creation note: {e}")

    return db
