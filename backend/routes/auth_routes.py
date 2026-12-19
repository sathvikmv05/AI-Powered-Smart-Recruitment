"""
Authentication Routes
Endpoints for user registration, login, profile inspection, password reset, and MFA.
"""

from datetime import datetime, timedelta, timezone
import hmac
import secrets
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import (
    hash_password, check_password, create_access_token,
    revoke_access_token, require_auth, log_audit_event
)
from backend.services.notification_service import notify_user

auth_bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")

def serialize_user(user: dict) -> dict:
    """Removes sensitive password hash and formats ObjectId for client."""
    if not user:
        return {}
    clean = dict(user)
    if "_id" in clean:
        clean["id"] = str(clean["_id"])
        del clean["_id"]
    clean.pop("password", None)
    clean.pop("mfaSecret", None)
    clean.pop("resetToken", None)
    clean.pop("resetTokenExpires", None)
    clean.pop("emailVerificationToken", None)
    return clean

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    role = data.get("role", "student").strip().lower()
    name = data.get("name", "").strip()
    
    if not email or not password or not name:
        return jsonify({"error": "Bad Request", "message": "Email, password, and name are required."}), 400
        
    if len(password) < 6:
        return jsonify({"error": "Bad Request", "message": "Password must be at least 6 characters long."}), 400

    # Public admin registration is strictly prohibited
    if role == "admin":
        return jsonify({
            "error": "Forbidden",
            "message": "Public registration is not permitted for administrative accounts. Admin accounts must be created through secure system provisioning."
        }), 403
        
    valid_roles = ["student", "recruiter", "college"]
    if role not in valid_roles:
        return jsonify({"error": "Bad Request", "message": f"Role must be one of {valid_roles}."}), 400
        
    db = get_db()
    existing = db.users.find_one({"email": email})
    if existing:
        return jsonify({"error": "Conflict", "message": "An account with this email address already exists."}), 409
        
    hashed = hash_password(password)
    now = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

    # Role-specific fields and verification status
    if role == "student":
        is_verified = True
        account_status = "active"
        success_message = "Student account created successfully. Welcome to Smart Hire AI!"
    elif role == "recruiter":
        company = (data.get("company") or data.get("companyName") or "Enterprise Hiring").strip()
        designation = data.get("designation") or "Talent Acquisition Lead"
        website = data.get("website", "").strip()
        is_verified = False
        account_status = "pending"
        success_message = "Recruiter registration submitted. Your account is pending administrative verification."
    elif role == "college":
        college_name = (data.get("collegeName") or data.get("college") or data.get("institutionName") or "University").strip()
        university = data.get("universityAffiliation", "").strip()
        department = data.get("department") or "Placement Cell"
        is_verified = False
        account_status = "pending"
        success_message = "Institutional placement registration submitted. Your account is pending administrative verification."
    
    user_doc = {
        "email": email,
        "name": name,
        "password": hashed,
        "role": role,
        "createdAt": now,
        "isVerified": is_verified,
        "status": account_status,
        "isSuspended": False,
        "mfaEnabled": False,
        "emailVerified": True if role == "student" else False,
        "emailVerificationToken": secrets.token_urlsafe(32) if role != "student" else None,
        "avatar": data.get("avatar") or f"https://api.dicebear.com/7.x/avataaars/svg?seed={name}",
        # Onboarding state — students must complete the onboarding wizard before accessing dashboard
        "onboarding_completed": False if role == "student" else True,
        "profile_complete": False,
        # Role-specific details
        "college": data.get("college") or data.get("collegeName") or None,
        "collegeId": data.get("collegeId") or None,
        "collegeName": data.get("collegeName") or data.get("college") or None,
        "department": data.get("department") or None,
        "graduationYear": data.get("graduationYear") or None,
        "company": data.get("company") if role == "recruiter" else None,
        "designation": data.get("designation") if role == "recruiter" else None,
        "website": data.get("website") if role == "recruiter" else None,
        "universityAffiliation": data.get("universityAffiliation") if role == "college" else None,
        "phone": data.get("phone") or None,
        "skills": data.get("skills") if isinstance(data.get("skills"), list) else [],
        "resumeScore": int(data.get("resumeScore", 0)),
        "eligibilityCleared": True if role == "student" else None,
        "placementStatus": "In Process" if role == "student" else None
    }
    
    result = db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    user_doc["id"] = user_id
    
    token = create_access_token(user_id, role, email)
    log_audit_event(user_id, role, "USER_REGISTERED", f"User {email} registered as {role} (status: {account_status})")
    
    # ── Notification Triggers: Welcome Email & Admin Alert ───────────────────────
    try:
        # 1. Welcome Notification to Newly Registered User
        notify_user(
            user_id=user_id,
            event_type="welcome",
            recipient_email=email,
            recipient_name=name,
            context={
                "name": name,
                "role": role,
                "title": f"Welcome to Smart Hire AI ({role.capitalize()})",
                "message": success_message
            },
            force_email=True
        )

        # 2. Alert platform administrators about the new registration
        admin_users = list(db.users.find({"role": "admin"}))
        for adm in admin_users:
            adm_id = str(adm.get("_id", adm.get("id")))
            notify_user(
                user_id=adm_id,
                event_type="admin_event",
                recipient_email=adm.get("email"),
                recipient_name=adm.get("name", "Administrator"),
                context={
                    "event_title": f"New {role.capitalize()} Registration: {name}",
                    "event_type": "USER_REGISTRATION",
                    "message": f"User {name} ({email}) has registered with role '{role}' (Verification: {account_status}).",
                    "actor": name,
                    "target": email,
                    "timestamp": now
                }
            )
    except Exception as notif_err:
        print(f"Registration notification trigger warning: {notif_err}")

    return jsonify({
        "success": True,
        "message": success_message,
        "token": token,
        "isVerified": is_verified,
        "status": account_status,
        "user": serialize_user(user_doc)
    }), 201

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    requested_role = data.get("role", "").strip().lower()
    
    if not email or not password:
        return jsonify({"error": "Bad Request", "message": "Email and password are required."}), 400
        
    db = get_db()
    user = db.users.find_one({"email": email})
    if not user:
        return jsonify({"error": "Unauthorized", "message": "Invalid email or password."}), 401
        
    if not check_password(password, user.get("password", "")):
        return jsonify({"error": "Unauthorized", "message": "Invalid email or password."}), 401
        
    if user.get("isSuspended", False):
        return jsonify({"error": "Forbidden", "message": "Your account has been suspended. Please contact platform administrators."}), 403

    # Derive role strictly from verified database record
    db_role = user.get("role", "student")

    # If user logged in through a role-specific portal, verify role matches database
    if requested_role and requested_role != db_role:
        return jsonify({
            "error": "Forbidden",
            "message": f"This account is registered as a '{db_role.capitalize()}', not a '{requested_role.capitalize()}'. Please use the {db_role.capitalize()} Portal to sign in.",
            "actualRole": db_role
        }), 403
        
    user_id = str(user["_id"])
    token = create_access_token(user_id, db_role, email)
    
    log_audit_event(user_id, db_role, "USER_LOGIN", f"User {email} logged in ({db_role})")

    status = user.get("status")
    if not status:
        status = "active" if user.get("isVerified", True) else "pending"

    return jsonify({
        "success": True,
        "message": "Authenticated successfully.",
        "token": token,
        "role": db_role,
        "isVerified": user.get("isVerified", True),
        "status": status,
        "user": serialize_user(user)
    }), 200

@auth_bp.route("/me", methods=["GET"])
@require_auth()
def get_current_user():
    return jsonify({
        "success": True,
        "user": serialize_user(request.current_user)
    }), 200

@auth_bp.route("/logout", methods=["POST"])
@require_auth()
def logout():
    user = request.current_user
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1].strip()
        revoke_access_token(token)
    log_audit_event(str(user.get("_id", "")), user.get("role", ""), "USER_LOGOUT", "User logged out and token revoked")
    return jsonify({"success": True, "message": "Logged out successfully."}), 200

@auth_bp.route("/forgot-password", methods=["POST"])
@auth_bp.route("/reset-password-request", methods=["POST"])
def request_password_reset():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    if not email:
        return jsonify({"error": "Bad Request", "message": "Email address is required."}), 400
        
    db = get_db()
    user = db.users.find_one({"email": email})
    reset_token = None
    if user:
        reset_token = secrets.token_urlsafe(32)
        expires_at = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
        db.users.update_one(
            {"_id": user["_id"]},
            {"$set": {"resetToken": reset_token, "resetTokenExpires": expires_at}}
        )
        try:
            notify_user(
                user_id=str(user["_id"]),
                event_type="password_reset",
                recipient_email=email,
                recipient_name=user.get("name", "User"),
                context={
                    "name": user.get("name", "User"),
                    "title": "Smart Hire AI Password Reset Request",
                    "message": "We received a password reset request for your account. If this was you, please follow the link to reset your password.",
                    "resetLink": f"http://localhost:5173/reset-password?token={reset_token}&email={email}"
                },
                force_email=True
            )
        except Exception as e:
            print(f"Password reset email warning: {e}")

    response_payload = {
        "success": True,
        "message": "If an account with this email exists, a password reset instruction has been dispatched."
    }
    if reset_token:
        response_payload["resetToken"] = reset_token
    return jsonify(response_payload), 200

@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    token = data.get("token") or data.get("resetToken")
    new_password = data.get("newPassword") or data.get("password")
    
    if not email or not new_password:
        return jsonify({"error": "Bad Request", "message": "Email and new password are required."}), 400
    if len(new_password) < 6:
        return jsonify({"error": "Bad Request", "message": "Password must be at least 6 characters."}), 400
        
    db = get_db()
    user = db.users.find_one({"email": email})
    if not user:
        return jsonify({"error": "Not Found", "message": "User not found."}), 404
        
    # Require a valid, non-expired password reset token matching the stored token
    expected_token = user.get("resetToken")
    if not token or not expected_token or not hmac.compare_digest(str(token), str(expected_token)):
        return jsonify({"error": "Unauthorized", "message": "Invalid or expired password reset token."}), 400
    expires_str = user.get("resetTokenExpires")
    if expires_str:
        try:
            expires_at = datetime.fromisoformat(expires_str)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if datetime.now(timezone.utc) > expires_at:
                return jsonify({"error": "Unauthorized", "message": "Password reset token has expired. Please request a new one."}), 400
        except Exception:
            pass
        
    hashed = hash_password(new_password)
    # Expire and invalidate token immediately upon successful reset
    db.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "password": hashed,
                "resetToken": None,
                "resetTokenExpires": None,
                "updatedAt": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    log_audit_event(str(user["_id"]), user.get("role", "student"), "PASSWORD_RESET", f"Password reset for {email}")
    
    return jsonify({"success": True, "message": "Password reset successfully. You may now log in."}), 200

@auth_bp.route("/verify-email", methods=["POST"])
def verify_email():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    token = data.get("token") or data.get("verificationToken")
    if not email:
        return jsonify({"error": "Bad Request", "message": "Email address is required."}), 400
        
    db = get_db()
    user = db.users.find_one({"email": email})
    if not user:
        return jsonify({"error": "Not Found", "message": "User not found."}), 404
        
    expected_token = user.get("emailVerificationToken")
    if not token or not expected_token or not hmac.compare_digest(str(token), str(expected_token)):
        return jsonify({"error": "Unauthorized", "message": "Invalid or missing email verification token."}), 400

    db.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "emailVerified": True,
                "emailVerificationToken": None,
                "updatedAt": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    log_audit_event(str(user["_id"]), user.get("role", "student"), "EMAIL_VERIFIED", f"Email verified for {email}")
    return jsonify({"success": True, "message": "Email verified successfully."}), 200

@auth_bp.route("/resend-verification", methods=["POST"])
def resend_verification():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    if not email:
        return jsonify({"error": "Bad Request", "message": "Email is required."}), 400

    db = get_db()
    user = db.users.find_one({"email": email})
    token = secrets.token_urlsafe(32)
    if user:
        db.users.update_one({"_id": user["_id"]}, {"$set": {"emailVerificationToken": token}})
        try:
            notify_user(
                user_id=str(user["_id"]),
                event_type="welcome",
                recipient_email=email,
                recipient_name=user.get("name", "User"),
                context={
                    "name": user.get("name", "User"),
                    "title": "Smart Hire AI Account Verification",
                    "message": "Please confirm your email address to complete your registration.",
                    "verificationLink": f"http://localhost:5173/verify-email?token={token}&email={email}"
                },
                force_email=True
            )
        except Exception as e:
            print(f"Verification email warning: {e}")

    return jsonify({
        "success": True,
        "message": "Verification email has been dispatched. Please check your inbox.",
        "verificationToken": token if user else None
    }), 200

@auth_bp.route("/toggle-mfa", methods=["POST"])
@require_auth()
def toggle_mfa():
    user = request.current_user
    db = get_db()
    current_status = user.get("mfaEnabled", False)
    new_status = not current_status
    
    db.users.update_one({"_id": user["_id"]}, {"$set": {"mfaEnabled": new_status}})
    log_audit_event(str(user["_id"]), user.get("role", ""), "MFA_TOGGLED", f"MFA toggled to {new_status}")
    
    return jsonify({
        "success": True,
        "mfaEnabled": new_status,
        "message": f"Multi-Factor Authentication has been {'enabled' if new_status else 'disabled'}."
    }), 200
