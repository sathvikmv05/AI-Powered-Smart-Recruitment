"""
Security, Password Hashing, JWT Authentication & Role-Based Authorization
"""

import bcrypt
import hashlib
import uuid
import jwt
from datetime import datetime, timedelta, timezone
from functools import wraps
from flask import request, jsonify
from bson import ObjectId
from backend.config import Config
from backend.database import get_db

def hash_password(password: str) -> str:
    """Hashes a plaintext password securely using bcrypt."""
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def check_password(password: str, hashed_password: str) -> bool:
    """Verifies a plaintext password against a stored bcrypt hash."""
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False

def create_access_token(user_id: str, role: str, email: str, additional_claims: dict = None) -> str:
    """Generates a signed JWT access token with expiration."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "role": role,
        "email": email,
        "jti": uuid.uuid4().hex,
        "iat": now,
        "exp": now + timedelta(hours=Config.JWT_EXPIRATION_HOURS)
    }
    if additional_claims:
        payload.update(additional_claims)
        
    return jwt.encode(payload, Config.JWT_SECRET_KEY, algorithm="HS256")

def decode_access_token(token: str) -> dict:
    """Decodes and validates a JWT access token."""
    try:
        decoded = jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=["HS256"])
        return decoded
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

def _token_revocation_key(token: str, decoded: dict = None) -> str:
    """Derives a deterministic revocation key (prefers JTI, falls back to SHA-256 hash)."""
    if decoded and decoded.get("jti"):
        return str(decoded["jti"])
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def revoke_access_token(token: str, decoded: dict = None) -> bool:
    """Persists a JWT revocation entry in MongoDB so logged-out tokens are rejected."""
    if not token:
        return False
    if decoded is None:
        decoded = decode_access_token(token) or {}
    key = _token_revocation_key(token, decoded)
    try:
        db = get_db()
        db.revoked_tokens.update_one(
            {"jti": key},
            {
                "$set": {
                    "jti": key,
                    "sub": decoded.get("sub"),
                    "revokedAt": datetime.now(timezone.utc).isoformat(),
                    "exp": decoded.get("exp"),
                }
            },
            upsert=True,
        )
        return True
    except Exception as e:
        print(f"Token revocation error: {e}")
        return False


def is_token_revoked(token: str, decoded: dict = None) -> bool:
    """Checks whether a JWT access token has been explicitly revoked."""
    if not token:
        return True
    try:
        db = get_db()
        key = _token_revocation_key(token, decoded)
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        existing = db.revoked_tokens.find_one({"jti": {"$in": [key, token_hash]}})
        return existing is not None
    except Exception as e:
        print(f"Token revocation lookup error: {e}")
        return False


def require_auth(allowed_roles: list = None):
    """
    Decorator for endpoints requiring valid JWT token and optional role check.
    Injects `request.current_user` into Flask request context.
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth_header = request.headers.get("Authorization", "")
            if not auth_header.startswith("Bearer "):
                return jsonify({"error": "Unauthorized", "message": "Missing or invalid Bearer token"}), 401
                
            token = auth_header.split(" ")[1].strip()
            decoded = decode_access_token(token)
            if not decoded:
                return jsonify({"error": "Unauthorized", "message": "Token has expired or is invalid"}), 401

            if is_token_revoked(token, decoded):
                return jsonify({"error": "Unauthorized", "message": "Token has been revoked. Please log in again."}), 401
                
            user_id = decoded.get("sub")
            role = decoded.get("role")
            
            # Role authorization check
            if allowed_roles and role not in allowed_roles:
                return jsonify({
                    "error": "Forbidden", 
                    "message": f"Access restricted. Required roles: {allowed_roles}. Your role: {role}"
                }), 403
                
            # Verify user exists and is not suspended
            db = get_db()
            user = None
            try:
                user = db.users.find_one({"_id": ObjectId(user_id)})
            except Exception:
                user = db.users.find_one({"id": user_id})
                
            if not user:
                # Also check by email fallback
                user = db.users.find_one({"email": decoded.get("email")})
                
            if not user:
                return jsonify({"error": "Unauthorized", "message": "User account not found"}), 401
                
            if user.get("isSuspended", False):
                return jsonify({"error": "Forbidden", "message": "Account suspended by Administrator"}), 403
                
            request.current_user = user
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def log_audit_event(user_id: str, user_role: str, action: str, target: str, details: dict = None):
    """Logs security and administrative actions without sensitive credentials."""
    try:
        db = get_db()
        db.audit_logs.insert_one({
            "userId": str(user_id),
            "userRole": user_role,
            "action": action,
            "target": target,
            "details": details or {},
            "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S"),
            "ipAddress": request.remote_addr if request else "internal"
        })
    except Exception as e:
        print(f"Audit log recording error: {e}")
