"""
Email Service: Transactional Email Delivery with Resend, SMTP, and Simulated Fallback.
Provides asynchronous delivery, retry mechanisms, idempotency checking,
rich responsive HTML template rendering, and comprehensive delivery logging.
"""

import os
import re
import smtplib
import time
import logging
from datetime import datetime, timezone, timedelta
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from jinja2 import Environment, FileSystemLoader, select_autoescape

from backend.config import Config
from backend.database import get_db

logger = logging.getLogger("smarthire.email_service")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO)

# Asynchronous thread pool for non-blocking email delivery
_email_executor = ThreadPoolExecutor(max_workers=4, thread_name_prefix="email_dispatcher")

# Jinja2 environment for rendering responsive HTML email templates
_templates_dir = Path(Config.TEMPLATES_DIR)
_jinja_env = None
if _templates_dir.exists():
    _jinja_env = Environment(
        loader=FileSystemLoader(str(_templates_dir)),
        autoescape=select_autoescape(["html", "xml"])
    )
else:
    logger.warning(f"Email templates directory not found at {_templates_dir}. Will use inline fallback.")

# Regular expression for email format validation
EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


def is_valid_email(email: str) -> bool:
    """Validates that an email address has a sound structure."""
    if not email or not isinstance(email, str):
        return False
    return bool(EMAIL_REGEX.match(email.strip()))


def render_email_template(template_name: str, context: dict) -> tuple[str, str]:
    """
    Renders an HTML email template with Jinja2 and generates a plain text fallback.
    Returns (html_content, text_content).
    """
    full_context = {
        "frontend_url": Config.FRONTEND_URL,
        "backend_url": Config.BACKEND_URL,
        "current_year": datetime.now(timezone.utc).year,
        **context
    }

    html_content = ""
    if _jinja_env:
        try:
            # If template_name doesn't end with .html, append it
            if not template_name.endswith(".html"):
                template_name = f"{template_name}.html"
            template = _jinja_env.get_template(template_name)
            html_content = template.render(**full_context)
        except Exception as e:
            logger.error(f"Failed to render template '{template_name}': {e}")
            html_content = _build_inline_fallback_html(full_context)
    else:
        html_content = _build_inline_fallback_html(full_context)

    # Derive plain text from context
    text_content = _html_to_plain_text(html_content, full_context)
    return html_content, text_content


def _build_inline_fallback_html(ctx: dict) -> str:
    """Generates a clean fallback HTML email if the template file is missing."""
    title = ctx.get("subject", ctx.get("title", "Smart Hiring Notification"))
    name = ctx.get("name", "User")
    message = ctx.get("message", "You have a new update regarding your Smart Hiring recruitment status.")
    url = ctx.get("dashboard_url", ctx.get("frontend_url", "http://localhost:5173"))
    return f"""<!DOCTYPE html>
<html>
<body style="font-family: sans-serif; background: #f8fafc; padding: 24px;">
  <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 32px; border-radius: 8px; border: 1px solid #e2e8f0;">
    <h2 style="color: #0f172a; margin-top: 0;">{title}</h2>
    <p>Hi {name},</p>
    <p style="color: #334155; line-height: 1.6;">{message}</p>
    <p style="margin-top: 24px;">
      <a href="{url}" style="background: #0f766e; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">
        View on Smart Hiring
      </a>
    </p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
    <p style="font-size: 12px; color: #94a3b8;">Smart Hiring System &bull; AI-Powered Recruitment Platform</p>
  </div>
</body>
</html>"""


def _html_to_plain_text(html: str, ctx: dict) -> str:
    """Creates a readable plain text version of the message."""
    greeting = f"Hi {ctx.get('name', 'User')},"
    body_text = ctx.get('message') or ctx.get('summary') or "You have an update from the Smart Hiring platform."
    cta_url = ctx.get("dashboard_url") or ctx.get("meeting_link") or ctx.get("frontend_url") or "http://localhost:5173"
    return f"{greeting}\n\n{body_text}\n\nAccess your dashboard: {cta_url}\n\nBest regards,\nSmart Hiring Platform Team"


class EmailService:
    """
    Robust Email Service supporting:
    1. Resend API (Preferred)
    2. SMTP via smtplib (Alternative)
    3. Explicit Not-Configured reporting when credentials are missing (never fakes delivery)
    """

    @staticmethod
    def get_configured_provider() -> str:
        """Determines which provider should be used based on config and env vars."""
        explicit = (Config.EMAIL_PROVIDER or "auto").strip().lower()
        has_resend = bool(Config.RESEND_API_KEY and Config.RESEND_API_KEY.strip())
        has_smtp = bool(
            Config.SMTP_HOST and Config.SMTP_HOST.strip()
            and Config.SMTP_USER and Config.SMTP_USER.strip()
            and Config.SMTP_PASSWORD and Config.SMTP_PASSWORD.strip()
        )

        if explicit == "resend":
            return "resend" if has_resend else "not_configured"
        if explicit == "smtp":
            return "smtp" if has_smtp else "not_configured"
        if has_resend:
            return "resend"
        if has_smtp:
            return "smtp"
        return "not_configured"

    @classmethod
    def is_configured(cls, provider_override: str = None, smtp_override: dict = None) -> bool:
        """Returns True only when a real email transport has valid credentials configured."""
        if provider_override == "smtp" and smtp_override:
            return bool(smtp_override.get("host") and smtp_override.get("user") and smtp_override.get("password"))
        if provider_override == "resend":
            return bool(Config.RESEND_API_KEY and Config.RESEND_API_KEY.strip())
        return cls.get_configured_provider() in ("resend", "smtp")

    @classmethod
    def get_configuration_status(cls) -> dict:
        """Returns safe provider configuration diagnostics (never exposes secrets)."""
        provider = cls.get_configured_provider()
        configured = provider in ("resend", "smtp")
        return {
            "configured": configured,
            "provider": provider,
            "from_email": Config.MAIL_FROM_EMAIL,
            "from_name": Config.EMAIL_FROM_NAME,
            "message": (
                f"Email delivery active via {provider.upper()}."
                if configured
                else "Email delivery is not configured. Set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASSWORD in backend/.env."
            )
        }

    def __init__(self, provider=None, smtp_host=None, smtp_port=None, smtp_user=None, smtp_password=None):
        self.provider = provider
        self.smtp_host = smtp_host
        self.smtp_port = smtp_port
        self.smtp_user = smtp_user
        self.smtp_password = smtp_password

    @classmethod
    def send_email_sync(
        cls,
        recipient_email: str,
        subject: str,
        template_name: str,
        context: dict,
        recipient_name: str = "",
        event_type: str = "general_notification",
        idempotency_key: str = None,
        provider_override: str = None,
        smtp_override: dict = None,
        attachments: list = None,
        recruiter_email_id: str = None,
        notification_id: str = None
    ) -> dict:
        """
        Synchronous email dispatch with deduplication, provider routing,
        retry logic, and delivery log persistence.
        """
        from bson import ObjectId

        db = get_db()
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

        # Validate recipient
        recipient_email = (recipient_email or "").strip().lower()
        if not is_valid_email(recipient_email):
            logger.warning(f"Aborting email dispatch: invalid recipient address '{recipient_email}'")
            err_msg = f"Invalid recipient email address: {recipient_email}"
            try:
                log_res = db.email_logs.insert_one({
                    "recipient": recipient_email,
                    "recipient_name": recipient_name,
                    "subject": subject,
                    "template": template_name,
                    "event_type": event_type,
                    "provider": "none",
                    "status": "failed",
                    "attempts": 0,
                    "error": err_msg,
                    "created_at": now_iso,
                    "updated_at": now_iso
                })
                log_id = str(log_res.inserted_id)
            except Exception:
                log_id = None
            cls._sync_linked_records(db, recruiter_email_id, notification_id, "failed", None, err_msg, 0, now_iso)
            return {
                "success": False,
                "configured": cls.is_configured(provider_override, smtp_override),
                "status": "failed",
                "error": err_msg,
                "provider": "none",
                "attempts": 0,
                "log_id": log_id
            }

        # 1. Idempotency / Deduplication Check (Prevent duplicate emails if request was already sent/delivered)
        if idempotency_key:
            try:
                recent_cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).strftime("%Y-%m-%d %H:%M:%S")
                existing = db.email_logs.find_one({
                    "idempotency_key": idempotency_key,
                    "status": {"$in": ["sent", "delivered"]},
                    "created_at": {"$gte": recent_cutoff}
                })
                if existing:
                    logger.info(f"Duplicate email prevented by idempotency key: {idempotency_key}")
                    return {
                        "success": True,
                        "configured": cls.is_configured(provider_override, smtp_override),
                        "status": "duplicate_suppressed",
                        "provider": existing.get("provider", "unknown"),
                        "message": "Duplicate email suppressed by 24h idempotency rule.",
                        "log_id": str(existing.get("_id", ""))
                    }
            except Exception as e:
                logger.error(f"Error checking idempotency: {e}")

        # 2. Render Template
        context_merged = {
            "name": recipient_name or recipient_email.split("@")[0].capitalize(),
            "subject": subject,
            "dashboard_url": (context or {}).get("dashboard_url") or (context or {}).get("cta_url") or f"{Config.FRONTEND_URL}/#recruiter_messages",
            **context
        }
        
        # If template is custom or recruiter direct message, route appropriately
        target_template = template_name
        if target_template in ["custom", "recruiter_email", "recruiter_direct_message"]:
            target_template = "recruiter_direct_message.html"
            
        if context_merged.get("custom_html"):
            html_body = context_merged["custom_html"]
            text_body = _html_to_plain_text(html_body, context_merged)
        else:
            html_body, text_body = render_email_template(target_template, context_merged)

        provider = provider_override or cls.get_configured_provider()
        configured = cls.is_configured(provider_override=provider, smtp_override=smtp_override)
        if not configured and provider not in ("resend", "smtp"):
            provider = "not_configured"

        delivery_status = "pending"
        error_message = None
        provider_message_id = None
        max_attempts = 3
        attempt = 0

        # Create initial pending delivery log
        log_doc = {
            "recipient": recipient_email,
            "recipient_name": recipient_name,
            "subject": subject,
            "template": template_name,
            "event_type": event_type,
            "provider": provider,
            "status": "pending",
            "attempts": 0,
            "created_at": now_iso,
            "idempotency_key": idempotency_key,
            "has_attachments": bool(attachments),
            "attachments_count": len(attachments) if attachments else 0,
            "html_preview": html_body[:500] if html_body else ""
        }
        try:
            log_res = db.email_logs.insert_one(log_doc)
            log_id = log_res.inserted_id
        except Exception as e:
            logger.error(f"Failed to create email_log document: {e}")
            log_id = None

        # 3. Check credential configuration before attempting live dispatch
        if not configured:
            delivery_status = "not_configured"
            error_message = (
                "Email delivery is not configured. Please set RESEND_API_KEY or "
                "SMTP_HOST/SMTP_USER/SMTP_PASSWORD in backend/.env."
            )
            logger.warning(f"[EMAIL NOT CONFIGURED] Skipping live send to {recipient_email} | Subject: '{subject}'")
        else:
            # 4. Live Delivery Execution with Retry
            for attempt_idx in range(1, max_attempts + 1):
                attempt = attempt_idx
                try:
                    if provider == "resend":
                        provider_message_id = cls._dispatch_via_resend(
                            recipient_email=recipient_email,
                            recipient_name=recipient_name,
                            subject=subject,
                            html_content=html_body,
                            text_content=text_body,
                            attachments=attachments
                        )
                        delivery_status = "sent"
                        break

                    elif provider == "smtp":
                        provider_message_id = cls._dispatch_via_smtp(
                            recipient_email=recipient_email,
                            subject=subject,
                            html_content=html_body,
                            text_content=text_body,
                            smtp_override=smtp_override,
                            attachments=attachments
                        )
                        delivery_status = "sent"
                        break

                except Exception as exc:
                    error_message = str(exc)
                    logger.warning(f"Delivery attempt {attempt}/{max_attempts} failed ({provider}): {exc}")
                    if attempt_idx < max_attempts:
                        # Exponential backoff: 1s, 2s
                        time.sleep(attempt_idx * 1.0)
                    else:
                        logger.error(f"Live email dispatch failed after {max_attempts} attempts for {recipient_email}: {error_message}")
                        delivery_status = "failed"
                        break

        updated_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

        # 5. Update Delivery Log in Database
        if log_id:
            try:
                log_updates = {
                    "status": delivery_status,
                    "attempts": attempt,
                    "provider_message_id": provider_message_id,
                    "error": error_message,
                    "updated_at": updated_iso
                }
                if delivery_status == "sent":
                    log_updates["sent_at"] = updated_iso
                elif delivery_status == "failed":
                    log_updates["failed_at"] = updated_iso
                db.email_logs.update_one({"_id": log_id}, {"$set": log_updates})
            except Exception as e:
                logger.error(f"Failed to update email_logs document: {e}")

        # Sync any linked recruiter_emails & notifications documents
        cls._sync_linked_records(
            db,
            recruiter_email_id,
            notification_id,
            delivery_status,
            provider_message_id,
            error_message,
            attempt,
            updated_iso,
            provider=provider
        )

        return {
            "success": delivery_status == "sent",
            "configured": configured,
            "status": delivery_status,
            "provider": provider,
            "message_id": provider_message_id,
            "error": error_message,
            "attempts": attempt,
            "log_id": str(log_id) if log_id else None
        }

    @staticmethod
    def _sync_linked_records(
        db,
        recruiter_email_id: str,
        notification_id: str,
        delivery_status: str,
        provider_message_id: str,
        error_message: str,
        attempts: int,
        timestamp: str,
        provider: str = None
    ):
        """Updates linked recruiter_emails and notifications documents after async/sync delivery."""
        from bson import ObjectId

        if recruiter_email_id:
            try:
                rec_query = {"_id": ObjectId(recruiter_email_id)} if ObjectId.is_valid(str(recruiter_email_id)) else {"id": str(recruiter_email_id)}
                updates = {
                    "delivery_status": delivery_status,
                    "provider_message_id": provider_message_id,
                    "error_details": error_message,
                    "attempts": attempts,
                    "updated_at": timestamp
                }
                if provider:
                    updates["provider"] = provider
                if delivery_status == "sent":
                    updates["sent_at"] = timestamp
                elif delivery_status in ("failed", "not_configured"):
                    updates["failed_at"] = timestamp
                db.recruiter_emails.update_one(rec_query, {"$set": updates})
            except Exception as e:
                logger.error(f"Failed to sync recruiter_emails status: {e}")

        if notification_id:
            try:
                notif_query = {"_id": ObjectId(notification_id)} if ObjectId.is_valid(str(notification_id)) else {"id": str(notification_id)}
                db.notifications.update_one(
                    notif_query,
                    {"$set": {"email_status": delivery_status, "email_updated_at": timestamp}}
                )
            except Exception as e:
                logger.error(f"Failed to sync notification email_status: {e}")

    @classmethod
    def send_email_async(
        cls,
        recipient_email: str,
        subject: str,
        template_name: str,
        context: dict,
        recipient_name: str = "",
        event_type: str = "general_notification",
        idempotency_key: str = None,
        attachments: list = None,
        recruiter_email_id: str = None,
        notification_id: str = None
    ):
        """
        Submits email dispatch to background worker pool.
        Returns immediately to caller without blocking web thread.
        """
        return _email_executor.submit(
            cls.send_email_sync,
            recipient_email,
            subject,
            template_name,
            context,
            recipient_name,
            event_type,
            idempotency_key,
            None,
            None,
            attachments,
            recruiter_email_id,
            notification_id
        )

    def send_email(
        self,
        recipient: str,
        subject: str,
        template_name: str = "welcome.html",
        context: dict = None,
        recipient_name: str = "",
        event_type: str = "general_notification",
        idempotency_key: str = None,
        async_send: bool = True,
        html_content: str = None,
        attachments: list = None
    ):
        """Unified method supporting sync/async dispatch, instance overrides, attachments, and direct HTML or templates."""
        provider = getattr(self, "provider", None) if not isinstance(self, type) else None
        smtp_override = None
        if hasattr(self, "smtp_host") and self.smtp_host:
            smtp_override = {
                "host": self.smtp_host,
                "port": getattr(self, "smtp_port", 587) or 587,
                "user": getattr(self, "smtp_user", None),
                "password": getattr(self, "smtp_password", None)
            }

        ctx = dict(context or {})
        if html_content:
            ctx["custom_html"] = html_content

        if async_send:
            return EmailService.send_email_async(
                recipient_email=recipient,
                subject=subject,
                template_name=template_name,
                context=ctx,
                recipient_name=recipient_name,
                event_type=event_type,
                idempotency_key=idempotency_key,
                attachments=attachments
            )
        else:
            return EmailService.send_email_sync(
                recipient_email=recipient,
                subject=subject,
                template_name=template_name,
                context=ctx,
                recipient_name=recipient_name,
                event_type=event_type,
                idempotency_key=idempotency_key,
                provider_override=provider,
                smtp_override=smtp_override,
                attachments=attachments
            )

    # ── Providers Implementation ──────────────────────────────────────────────

    @staticmethod
    def _dispatch_via_resend(
        recipient_email: str,
        recipient_name: str,
        subject: str,
        html_content: str,
        text_content: str,
        attachments: list = None
    ) -> str:
        """Dispatches an email via Resend's official SDK or REST API."""
        import resend
        resend.api_key = Config.RESEND_API_KEY.strip()

        from_header = f"{Config.EMAIL_FROM_NAME} <{Config.MAIL_FROM_EMAIL}>"
        to_header = [f"{recipient_name} <{recipient_email}>"] if recipient_name else [recipient_email]

        params = {
            "from": from_header,
            "to": to_header,
            "subject": subject,
            "html": html_content,
            "text": text_content,
        }
        if attachments:
            formatted_attachments = []
            for att in attachments:
                formatted_attachments.append({
                    "filename": att.get("filename", "attachment"),
                    "content": att.get("content", "")
                })
            params["attachments"] = formatted_attachments

        response = resend.Emails.send(params)
        logger.info(f"Resend dispatch successful for {recipient_email}: {response}")
        # Resend returns dict like {'id': '49a3999c-0ce1-4ea6-ab68-afcd6dc2e794'}
        if isinstance(response, dict):
            return response.get("id") or str(response)
        elif hasattr(response, "id"):
            return getattr(response, "id")
        return str(response)

    @staticmethod
    def _dispatch_via_smtp(
        recipient_email: str,
        subject: str,
        html_content: str,
        text_content: str,
        smtp_override: dict = None,
        attachments: list = None
    ) -> str:
        """Dispatches an email via traditional SMTP with STARTTLS or SSL."""
        import base64
        from email.mime.application import MIMEApplication

        msg = MIMEMultipart("mixed")
        msg["From"] = f"{Config.EMAIL_FROM_NAME} <{Config.MAIL_FROM_EMAIL}>"
        msg["To"] = recipient_email
        msg["Subject"] = subject

        body_part = MIMEMultipart("alternative")
        body_part.attach(MIMEText(text_content, "plain", "utf-8"))
        body_part.attach(MIMEText(html_content, "html", "utf-8"))
        msg.attach(body_part)

        if attachments:
            for att in attachments:
                raw = att.get("content", "")
                if isinstance(raw, str):
                    try:
                        content_bytes = base64.b64decode(raw)
                    except Exception:
                        content_bytes = raw.encode("utf-8")
                elif isinstance(raw, bytes):
                    content_bytes = raw
                else:
                    content_bytes = b""
                part = MIMEApplication(content_bytes, Name=att.get("filename", "attachment"))
                part["Content-Disposition"] = f'attachment; filename="{att.get("filename", "attachment")}"'
                msg.attach(part)

        host = (smtp_override.get("host") if smtp_override else None) or Config.SMTP_HOST
        port = int((smtp_override.get("port") if smtp_override else None) or Config.SMTP_PORT)
        user = (smtp_override.get("user") if smtp_override else None) or Config.SMTP_USER
        password = (smtp_override.get("password") if smtp_override else None) or Config.SMTP_PASSWORD

        timeout = 10
        if port == 465:
            # SSL
            with smtplib.SMTP_SSL(host, port, timeout=timeout) as server:
                server.login(user, password)
                server.send_message(msg)
        else:
            # STARTTLS
            with smtplib.SMTP(host, port, timeout=timeout) as server:
                if Config.SMTP_USE_TLS:
                    server.starttls()
                server.login(user, password)
                server.send_message(msg)

        logger.info(f"SMTP dispatch successful to {recipient_email}")
        return f"smtp_{int(time.time())}"

    @classmethod
    def send_test_email(cls, target_email: str, recipient_name: str = "Platform Admin") -> dict:
        """Sends a verification test email to validate Resend/SMTP connectivity."""
        subject = "Verification Test: Smart Hiring Email System"
        context = {
            "name": recipient_name,
            "title": "Email Delivery Verification",
            "message": (
                "This is a test notification confirming that transactional email delivery "
                "is correctly configured and active on your Smart Hiring platform."
            ),
            "dashboard_url": Config.FRONTEND_URL
        }
        return cls.send_email_sync(
            recipient_email=target_email,
            subject=subject,
            template_name="welcome.html",
            context=context,
            recipient_name=recipient_name,
            event_type="test_email",
            idempotency_key=None
        )
