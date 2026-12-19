"""
Super Admin Management Routes
Platform monitoring, user moderation, AI scoring weight configuration, and audit logs.
"""

from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db, get_client
from backend.security import require_auth, log_audit_event
from backend.services.ai_matching_service import validate_scoring_weights

admin_bp = Blueprint("admin", __name__, url_prefix="/api/v1/admin")

def serialize_doc(doc: dict) -> dict:
    if not doc:
        return {}
    clean = dict(doc)
    if "_id" in clean:
        clean["id"] = str(clean["_id"])
        del clean["_id"]
    clean.pop("password", None)
    clean.pop("mfaSecret", None)
    return clean

@admin_bp.route("/stats", methods=["GET"])
@require_auth(allowed_roles=["admin"])
def get_admin_stats():
    db = get_db()
    
    total_students = db.users.count_documents({"role": "student"})
    total_colleges = db.users.count_documents({"role": "college"})
    total_recruiters = db.users.count_documents({"role": "recruiter"})
    total_jobs = db.jobs.count_documents({})
    total_applications = db.applications.count_documents({})
    total_interviews = db.interviews.count_documents({})
    
    return jsonify({
        "success": True,
        "stats": {
            "studentsCount": total_students,
            "collegesCount": total_colleges,
            "recruitersCount": total_recruiters,
            "jobsCount": total_jobs,
            "applicationsCount": total_applications,
            "interviewsCount": total_interviews,
            "systemStatus": "OPERATIONAL",
            "aiScoringEngine": "HEALTHY",
            "automationPipelines": "ACTIVE"
        }
    }), 200

@admin_bp.route("/users", methods=["GET"])
@require_auth(allowed_roles=["admin"])
def get_all_users():
    db = get_db()
    role = request.args.get("role")
    query = {}
    if role and role != "all":
        query["role"] = role
        
    users_cursor = db.users.find(query).sort("createdAt", -1)
    users = [serialize_doc(u) for u in users_cursor]
    return jsonify({"success": True, "count": len(users), "users": users}), 200

@admin_bp.route("/users/<user_id>/status", methods=["PATCH"])
@require_auth(allowed_roles=["admin"])
def toggle_user_status(user_id):
    data = request.get_json() or {}
    db = get_db()
    
    target_user = None
    try:
        target_user = db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        target_user = db.users.find_one({"id": user_id})
        
    if not target_user:
        return jsonify({"error": "Not Found", "message": "Target user not found."}), 404
        
    updates = {}
    if "isSuspended" in data:
        updates["isSuspended"] = bool(data["isSuspended"])
    if "isVerified" in data:
        updates["isVerified"] = bool(data["isVerified"])
    if "status" in data:
        updates["status"] = str(data["status"]).lower()
        if updates["status"] == "active":
            updates["isVerified"] = True
            updates["isSuspended"] = False
        elif updates["status"] == "rejected":
            updates["isVerified"] = False
            updates["isSuspended"] = True
        
    if not updates:
        return jsonify({"error": "Bad Request", "message": "No valid status fields provided."}), 400
        
    db.users.update_one({"_id": target_user["_id"]}, {"$set": updates})
    
    admin_user = request.current_user
    log_audit_event(
        str(admin_user.get("_id")),
        "admin",
        "USER_STATUS_UPDATED",
        f"Updated status of user {target_user.get('email')}: {updates}"
    )
    
    updated = db.users.find_one({"_id": target_user["_id"]})
    return jsonify({
        "success": True,
        "message": "User account status updated successfully.",
        "user": serialize_doc(updated)
    }), 200

@admin_bp.route("/users/<user_id>/approve", methods=["POST"])
@require_auth(allowed_roles=["admin"])
def approve_user(user_id):
    """Admin workflow: Approve pending recruiter or college registration."""
    from backend.services.notification_service import notify_user
    db = get_db()
    
    target_user = None
    try:
        target_user = db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        target_user = db.users.find_one({"id": user_id})
        
    if not target_user:
        return jsonify({"error": "Not Found", "message": "User account not found."}), 404
        
    updates = {
        "isVerified": True,
        "status": "active",
        "isSuspended": False,
        "approvedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    }
    db.users.update_one({"_id": target_user["_id"]}, {"$set": updates})
    
    admin_user = request.current_user
    log_audit_event(
        str(admin_user.get("_id")),
        "admin",
        "USER_APPROVED",
        f"Approved {target_user.get('role')} registration for {target_user.get('email')}"
    )
    
    # Send approval notification and transactional email
    try:
        notify_user(
            user_id=str(target_user["_id"]),
            event_type="account_approved",
            recipient_email=target_user.get("email"),
            recipient_name=target_user.get("name"),
            context={
                "name": target_user.get("name"),
                "role": target_user.get("role"),
                "title": "Smart Hire AI Account Approved!",
                "message": f"Your {target_user.get('role').capitalize()} account has been officially verified and activated by platform administration. You now have full access."
            },
            force_email=True
        )
    except Exception as e:
        print(f"Approval notification warning: {e}")
        
    updated = db.users.find_one({"_id": target_user["_id"]})
    return jsonify({
        "success": True,
        "message": f"{target_user.get('role').capitalize()} account approved successfully.",
        "user": serialize_doc(updated)
    }), 200

@admin_bp.route("/users/<user_id>/reject", methods=["POST"])
@require_auth(allowed_roles=["admin"])
def reject_user(user_id):
    """Admin workflow: Reject pending recruiter or college registration."""
    from backend.services.notification_service import notify_user
    data = request.get_json() or {}
    reason = data.get("reason", "Account registration criteria could not be verified.")
    db = get_db()
    
    target_user = None
    try:
        target_user = db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        target_user = db.users.find_one({"id": user_id})
        
    if not target_user:
        return jsonify({"error": "Not Found", "message": "User account not found."}), 404
        
    updates = {
        "isVerified": False,
        "status": "rejected",
        "isSuspended": True,
        "rejectionReason": reason,
        "rejectedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    }
    db.users.update_one({"_id": target_user["_id"]}, {"$set": updates})
    
    admin_user = request.current_user
    log_audit_event(
        str(admin_user.get("_id")),
        "admin",
        "USER_REJECTED",
        f"Rejected {target_user.get('role')} registration for {target_user.get('email')}: {reason}"
    )
    
    # Send rejection notification
    try:
        notify_user(
            user_id=str(target_user["_id"]),
            event_type="account_rejected",
            recipient_email=target_user.get("email"),
            recipient_name=target_user.get("name"),
            context={
                "name": target_user.get("name"),
                "event_title": "Registration Status Update",
                "message": f"Your registration request for Smart Hire AI could not be approved at this time: {reason}"
            },
            force_email=True
        )
    except Exception as e:
        print(f"Rejection notification warning: {e}")
        
    updated = db.users.find_one({"_id": target_user["_id"]})
    return jsonify({
        "success": True,
        "message": f"{target_user.get('role').capitalize()} account registration rejected.",
        "user": serialize_doc(updated)
    }), 200

@admin_bp.route("/scoring-weights", methods=["GET"])
@require_auth(allowed_roles=["admin"])
def get_scoring_weights():
    db = get_db()
    config_doc = db.system_config.find_one({"type": "scoring_weights"})
    weights = config_doc.get("weights") if config_doc else {
        "essential": 0.60,
        "secondary": 0.25,
        "baseline": 0.15
    }
    return jsonify({"success": True, "weights": weights}), 200

@admin_bp.route("/scoring-weights", methods=["PUT"])
@require_auth(allowed_roles=["admin"])
def update_scoring_weights():
    data = request.get_json() or {}
    try:
        validated = validate_scoring_weights(data)
    except ValueError as e:
        return jsonify({"error": "Bad Request", "message": str(e)}), 400
        
    db = get_db()
    db.system_config.update_one(
        {"type": "scoring_weights"},
        {"$set": {"weights": validated, "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")}},
        upsert=True
    )
    
    admin_user = request.current_user
    log_audit_event(
        str(admin_user.get("_id")),
        "admin",
        "SCORING_WEIGHTS_UPDATED",
        f"AI weights updated: {validated}"
    )
    
    return jsonify({
        "success": True,
        "message": "AI scoring weights updated and validated successfully.",
        "weights": validated
    }), 200

@admin_bp.route("/audit-logs", methods=["GET"])
@require_auth(allowed_roles=["admin"])
def get_audit_logs():
    db = get_db()
    limit = int(request.args.get("limit", 50))
    logs_cursor = db.audit_logs.find().sort("timestamp", -1).limit(limit)
    logs = [serialize_doc(l) for l in logs_cursor]
    return jsonify({"success": True, "count": len(logs), "logs": logs}), 200

@admin_bp.route("/health", methods=["GET"])
def get_system_health():
    db_status = "HEALTHY"
    try:
        client = get_client()
        client.admin.command("ping")
    except Exception as e:
        db_status = f"UNHEALTHY: {str(e)}"
        
    return jsonify({
        "status": "OPERATIONAL" if "HEALTHY" in db_status else "DEGRADED",
        "service": "Smart Hiring AI Platform API",
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S"),
        "database": db_status,
        "components": {
            "aiScoringEngine": "HEALTHY",
            "resumeParser": "HEALTHY",
            "n8nWebhookGateway": "HEALTHY"
        }
    }), 200

@admin_bp.route("/notifications/test-email", methods=["POST"])
@require_auth(allowed_roles=["admin"])
def admin_send_test_email():
    """Admin endpoint to dispatch test email and verify delivery."""
    from backend.services.email_service import EmailService
    data = request.get_json() or {}
    user = request.current_user
    target_email = data.get("email", user.get("email", "")).strip().lower()
    recipient_name = data.get("name") or user.get("name", "Platform Admin")

    result = EmailService.send_test_email(target_email, recipient_name)
    is_ok = result.get("success", False)
    status_val = result.get("status", "failed")
    return jsonify({
        "success": is_ok,
        "configured": result.get("configured", False),
        "status": status_val,
        "provider": result.get("provider"),
        "message_id": result.get("message_id"),
        "error": result.get("error"),
        "recipient": target_email,
        "message": (
            f"Test email dispatched via {result.get('provider', '').upper()} provider."
            if is_ok
            else (result.get("error") or f"Test email delivery status: {status_val}.")
        )
    }), 200
