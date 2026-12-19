"""
Notification & Communication REST API Routes
Provides endpoints for retrieving user notifications, unread counts,
marking notifications as read, deleting alerts, managing email preferences,
and testing transactional email delivery.
"""

from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import require_auth, log_audit_event
from backend.services.notification_service import (
    get_user_preferences, update_user_preferences, DEFAULT_PREFERENCES
)
from backend.services.email_service import EmailService

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/v1/notifications")


def serialize_doc(doc: dict) -> dict:
    if not doc:
        return {}
    clean = dict(doc)
    if "_id" in clean:
        clean["id"] = str(clean["_id"])
        del clean["_id"]
    return clean


def _user_notif_filter(user: dict) -> dict:
    """Builds a MongoDB filter matching all IDs/email belonging to the user."""
    ids = []
    if user.get("_id"):
        ids.append(str(user["_id"]))
    if user.get("id"):
        ids.append(str(user["id"]))
    ids = list(dict.fromkeys([i for i in ids if i]))
    clauses = [{"user_id": {"$in": ids}}, {"userId": {"$in": ids}}]
    if user.get("email"):
        clauses.append({"recipientEmail": user["email"].strip().lower()})
    return {"$or": clauses}


# ── GET /notifications ────────────────────────────────────────────────────────
@notifications_bp.route("", methods=["GET"])
@require_auth()
def get_user_notifications():
    """
    Returns notifications addressed to the authenticated user.
    Supports ?unread_only=true and ?limit=50 query parameters.
    """
    user = request.current_user
    limit = min(int(request.args.get("limit", 50)), 100)
    unread_only = request.args.get("unread_only", "false").lower() == "true"

    db = get_db()
    base_owner = _user_notif_filter(user)
    query = dict(base_owner)
    if unread_only:
        query = {"$and": [base_owner, {"is_read": {"$ne": True}}, {"read": {"$ne": True}}]}

    cursor = db.notifications.find(query).sort([("created_at", -1), ("timestamp", -1)]).limit(limit)
    items = []
    unread_count = 0

    for doc in cursor:
        s = serialize_doc(doc)
        # Normalize fields
        is_read = s.get("is_read") if "is_read" in s else s.get("read", False)
        s["is_read"] = is_read
        s["read"] = is_read
        s["created_at"] = s.get("created_at") or s.get("createdAt") or s.get("timestamp", "")
        if not is_read:
            unread_count += 1
        items.append(s)

    # Get total unread count across all notifications
    total_unread = db.notifications.count_documents({
        "$and": [
            base_owner,
            {"is_read": {"$ne": True}},
            {"read": {"$ne": True}}
        ]
    })

    return jsonify({
        "success": True,
        "count": len(items),
        "unread_count": total_unread,
        "notifications": items
    }), 200


# ── GET /notifications/unread-count ───────────────────────────────────────────
@notifications_bp.route("/unread-count", methods=["GET"])
@require_auth()
def get_unread_count():
    """Returns the unread notifications count for the authenticated user badge."""
    user = request.current_user
    db = get_db()

    total_unread = db.notifications.count_documents({
        "$and": [
            _user_notif_filter(user),
            {"is_read": {"$ne": True}},
            {"read": {"$ne": True}}
        ]
    })

    return jsonify({
        "success": True,
        "unread_count": total_unread
    }), 200


# ── PUT /notifications/<notification_id>/read ─────────────────────────────────
@notifications_bp.route("/<notification_id>/read", methods=["PUT", "PATCH"])
@require_auth()
def mark_notification_read(notification_id):
    """Marks a single notification as read."""
    user = request.current_user
    user_id = str(user.get("_id", user.get("id")))
    db = get_db()

    query = {}
    try:
        query["_id"] = ObjectId(notification_id)
    except Exception:
        query["id"] = notification_id

    # Ensure notification belongs to current user unless admin
    doc = db.notifications.find_one(query)
    if not doc:
        return jsonify({"error": "Not Found", "message": "Notification not found."}), 404

    owner_id = str(doc.get("user_id") or doc.get("userId") or "")
    if user.get("role") != "admin" and owner_id and owner_id != user_id and doc.get("recipientEmail") != user.get("email"):
        return jsonify({"error": "Forbidden", "message": "Access denied."}), 403

    db.notifications.update_one(
        query,
        {"$set": {"is_read": True, "read": True, "read_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")}}
    )

    return jsonify({
        "success": True,
        "message": "Notification marked as read.",
        "id": notification_id
    }), 200


# ── PUT /notifications/read-all ───────────────────────────────────────────────
@notifications_bp.route("/read-all", methods=["PUT", "POST"])
@require_auth()
def mark_all_notifications_read():
    """Marks all notifications for the authenticated user as read."""
    user = request.current_user
    user_id = str(user.get("_id", user.get("id")))
    db = get_db()

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    res = db.notifications.update_many(
        {
            "$and": [
                _user_notif_filter(user),
                {"$or": [{"is_read": {"$ne": True}}, {"read": {"$ne": True}}]}
            ]
        },
        {"$set": {"is_read": True, "read": True, "read_at": now_iso}}
    )

    return jsonify({
        "success": True,
        "message": "All notifications marked as read.",
        "modified_count": res.modified_count
    }), 200


# ── DELETE /notifications/<notification_id> ───────────────────────────────────
@notifications_bp.route("/<notification_id>", methods=["DELETE"])
@require_auth()
def delete_notification(notification_id):
    """Deletes a notification record."""
    user = request.current_user
    user_id = str(user.get("_id", user.get("id")))
    db = get_db()

    query = {}
    try:
        query["_id"] = ObjectId(notification_id)
    except Exception:
        query["id"] = notification_id

    doc = db.notifications.find_one(query)
    if not doc:
        return jsonify({"error": "Not Found", "message": "Notification not found."}), 404

    owner_id = str(doc.get("user_id") or doc.get("userId") or "")
    if user.get("role") != "admin" and owner_id and owner_id != user_id and doc.get("recipientEmail") != user.get("email"):
        return jsonify({"error": "Forbidden", "message": "Access denied."}), 403

    db.notifications.delete_one(query)

    return jsonify({
        "success": True,
        "message": "Notification deleted successfully.",
        "id": notification_id
    }), 200


# ── GET /notifications/preferences ────────────────────────────────────────────
@notifications_bp.route("/preferences", methods=["GET"])
@require_auth()
def get_preferences_endpoint():
    """Retrieves the authenticated user's email notification preferences."""
    user = request.current_user
    user_id = str(user.get("_id", user.get("id")))
    prefs = get_user_preferences(user_id)

    return jsonify({
        "success": True,
        "preferences": prefs,
        "locked_preferences": {
            "security_alerts": True,
            "account_verification": True
        }
    }), 200


# ── PUT /notifications/preferences ────────────────────────────────────────────
@notifications_bp.route("/preferences", methods=["PUT"])
@require_auth()
def update_preferences_endpoint():
    """Updates the authenticated user's email notification preferences."""
    user = request.current_user
    user_id = str(user.get("_id", user.get("id")))
    data = request.get_json() or {}

    updates = data.get("preferences", data)
    updated = update_user_preferences(user_id, updates)

    log_audit_event(
        user_id,
        user.get("role", "user"),
        "NOTIFICATION_PREFERENCES_UPDATED",
        f"Updated notification preferences"
    )

    return jsonify({
        "success": True,
        "message": "Notification preferences updated successfully.",
        "preferences": updated
    }), 200


# ── GET /notifications/config-status ──────────────────────────────────────────
@notifications_bp.route("/config-status", methods=["GET"])
@require_auth()
def get_email_config_status():
    """Returns safe email transport configuration status without exposing secrets."""
    return jsonify({"success": True, **EmailService.get_configuration_status()}), 200


# ── POST /notifications/test-email ────────────────────────────────────────────
@notifications_bp.route("/test-email", methods=["POST"])
@require_auth()
def send_test_email_endpoint():
    """
    Sends a live test email to verify Resend or SMTP configuration.
    Allowed for any authenticated user sending to their own email, or admins sending to any email.
    """
    user = request.current_user
    data = request.get_json() or {}
    target_email = data.get("email", user.get("email", "")).strip().lower()

    # Only admins can send test emails to arbitrary addresses
    if user.get("role") != "admin" and target_email != user.get("email", "").lower():
        return jsonify({
            "error": "Forbidden",
            "message": "Non-admin users can only send test emails to their own registered email."
        }), 403

    recipient_name = data.get("name") or user.get("name", "User")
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


# ── GET /notifications/logs ───────────────────────────────────────────────────
@notifications_bp.route("/logs", methods=["GET"])
@require_auth(allowed_roles=["admin"])
def get_email_delivery_logs():
    """Admin-only: Returns recent email delivery logs and delivery statistics."""
    db = get_db()
    limit = min(int(request.args.get("limit", 50)), 100)

    cursor = db.email_logs.find().sort("created_at", -1).limit(limit)
    logs = [serialize_doc(l) for l in cursor]

    total_logs = db.email_logs.count_documents({})
    sent_count = db.email_logs.count_documents({"status": "sent"})
    not_configured_count = db.email_logs.count_documents({"status": "not_configured"})
    failed_count = db.email_logs.count_documents({"status": "failed"}) + not_configured_count

    return jsonify({
        "success": True,
        "stats": {
            "total": total_logs,
            "sent": sent_count,
            "not_configured": not_configured_count,
            "failed": failed_count,
            "email_configured": EmailService.is_configured(),
            "active_provider": EmailService.get_configured_provider()
        },
        "logs": logs
    }), 200
