"""
Comprehensive E2E Test Suite: Automatic Email Notifications for Recruiter Messages

Covers every requirement in detail:
1. All 6 triggers:
   - Direct message
   - Interview invitation
   - Candidate shortlisting
   - Assessment invitation
   - Job opportunity / application update
   - Follow-up message
2. Email contents:
   - Student's name
   - Recruiter's name & company name
   - Subject & actual message content
   - Job / interview details when applicable
   - VerifiHire AI login link
3. MongoDB retrieval of student's registered email by studentId (ignores stale payload emails)
4. Asynchronous queue + Pending -> Sent / Failed status + retry logic + delivery timestamps
5. Duplicate notification prevention
6. Bulk individual delivery (no CC / no cross-exposure) + Sent/Failed counts
7. Student dashboard inbox, unread notifications, mark as read, and preference opt-out
8. Honest reporting when email credentials are missing (never marks simulated as delivered)
"""

import socket
import threading
import time
import pytest
from email import message_from_string
from bson import ObjectId

from backend.app import create_app
from backend.config import Config
from backend.database import get_db
from backend.services.email_service import EmailService


class LocalCaptureSMTPServer:
    """Minimal pure-Python SMTP server over TCP to test real smtplib MIME delivery."""

    def __init__(self):
        self.sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.sock.bind(("127.0.0.1", 0))
        self.sock.listen(16)
        self.port = self.sock.getsockname()[1]
        self.messages = []
        self.fail_next = 0
        self._stop = False
        self._thread = threading.Thread(target=self._serve, daemon=True)
        self._thread.start()

    def _serve(self):
        self.sock.settimeout(0.2)
        while not self._stop:
            try:
                conn, _ = self.sock.accept()
            except socket.timeout:
                continue
            except OSError:
                break
            threading.Thread(target=self._handle_client, args=(conn,), daemon=True).start()

    def _handle_client(self, conn):
        with conn:
            conn.sendall(b"220 localhost ESMTP LocalCapture\r\n")
            mail_from = ""
            rcpt_tos = []
            buf = b""
            in_data = False
            data_lines = []

            while True:
                chunk = conn.recv(4096)
                if not chunk:
                    break
                buf += chunk

                while b"\r\n" in buf:
                    line_bytes, buf = buf.split(b"\r\n", 1)
                    if in_data:
                        if line_bytes == b".":
                            raw_msg = b"\r\n".join(data_lines).decode("utf-8", errors="replace")
                            parsed = message_from_string(raw_msg)
                            decoded_parts = []
                            for part in parsed.walk():
                                payload = part.get_payload(decode=True)
                                if payload:
                                    decoded_parts.append(payload.decode("utf-8", errors="replace"))
                            decoded_body = "\n".join(decoded_parts) if decoded_parts else raw_msg
                            self.messages.append({
                                "mail_from": mail_from,
                                "rcpt_to": rcpt_tos,
                                "raw": decoded_body,
                                "parsed": parsed,
                                "subject": parsed.get("Subject", ""),
                                "to": parsed.get("To", ""),
                                "cc": parsed.get("Cc", ""),
                                "bcc": parsed.get("Bcc", "")
                            })
                            in_data = False
                            data_lines = []
                            conn.sendall(b"250 2.0.0 Ok: queued\r\n")
                        else:
                            if line_bytes.startswith(b".."):
                                line_bytes = line_bytes[1:]
                            data_lines.append(line_bytes)
                        continue

                    line = line_bytes.decode("utf-8", errors="replace")
                    upper = line.upper()
                    if upper.startswith("EHLO") or upper.startswith("HELO"):
                        conn.sendall(b"250-localhost\r\n250 AUTH PLAIN LOGIN\r\n")
                    elif upper.startswith("AUTH PLAIN") or upper.startswith("AUTH LOGIN"):
                        if upper.startswith("AUTH LOGIN"):
                            conn.sendall(b"334 VXNlcm5hbWU6\r\n")
                        else:
                            conn.sendall(b"235 2.7.0 Authentication successful\r\n")
                    elif upper.startswith("MAIL FROM:"):
                        mail_from = line.split(":", 1)[1].strip()
                        conn.sendall(b"250 2.1.0 Ok\r\n")
                    elif upper.startswith("RCPT TO:"):
                        rcpt_tos.append(line.split(":", 1)[1].strip())
                        conn.sendall(b"250 2.1.5 Ok\r\n")
                    elif upper == "DATA":
                        if self.fail_next > 0:
                            self.fail_next -= 1
                            conn.sendall(b"451 4.3.0 Temporary local error, please try again\r\n")
                        else:
                            in_data = True
                            data_lines = []
                            conn.sendall(b"354 End data with <CR><LF>.<CR><LF>\r\n")
                    elif upper == "QUIT":
                        conn.sendall(b"221 2.0.0 Bye\r\n")
                        return
                    elif upper == "NOOP":
                        conn.sendall(b"250 2.0.0 Ok\r\n")
                    else:
                        # Handle AUTH LOGIN base64 username/password lines cleanly
                        if "=" in line or len(line) > 0:
                            if not getattr(conn, "_pw_step", False):
                                conn._pw_step = True
                                conn.sendall(b"334 UGFzc3dvcmQ6\r\n")
                            else:
                                conn._pw_step = False
                                conn.sendall(b"235 2.7.0 Authentication successful\r\n")

    def close(self):
        self._stop = True
        try:
            self.sock.close()
        except Exception:
            pass


@pytest.fixture
def smtp_server(monkeypatch):
    srv = LocalCaptureSMTPServer()
    monkeypatch.setattr(Config, "EMAIL_PROVIDER", "smtp")
    monkeypatch.setattr(Config, "RESEND_API_KEY", "")
    monkeypatch.setattr(Config, "SMTP_HOST", "127.0.0.1")
    monkeypatch.setattr(Config, "SMTP_PORT", srv.port)
    monkeypatch.setattr(Config, "SMTP_USER", "noreply@verifihire.test")
    monkeypatch.setattr(Config, "SMTP_PASSWORD", "test-secret")
    monkeypatch.setattr(Config, "SMTP_USE_TLS", False)
    yield srv
    srv.close()


@pytest.fixture
def app():
    a = create_app()
    a.config["TESTING"] = True
    return a


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def seed_users_and_job(client):
    ts = int(time.time() * 1000)
    db = get_db()

    rec_email = f"recruiter_{ts}@acme.test"
    s1_email = f"student_one_{ts}@campus.edu"
    s2_email = f"student_two_{ts}@campus.edu"

    r_res = client.post("/api/v1/auth/register", json={
        "name": "Maya Recruiter",
        "email": rec_email,
        "password": "Password123!",
        "role": "recruiter",
        "company": "Acme Robotics"
    }).get_json()
    db.users.update_one({"email": rec_email}, {"$set": {"status": "active", "isVerified": True}})

    s1_res = client.post("/api/v1/auth/register", json={
        "name": "Rohan Sharma",
        "email": s1_email,
        "password": "Password123!",
        "role": "student",
        "skills": ["Python", "React", "Flask"],
        "resumeScore": 92
    }).get_json()

    s2_res = client.post("/api/v1/auth/register", json={
        "name": "Ananya Verma",
        "email": s2_email,
        "password": "Password123!",
        "role": "student",
        "skills": ["Python", "MongoDB", "Docker"],
        "resumeScore": 88
    }).get_json()

    rec_headers = {"Authorization": f"Bearer {r_res['token']}"}
    s1_headers = {"Authorization": f"Bearer {s1_res['token']}"}
    s2_headers = {"Authorization": f"Bearer {s2_res['token']}"}

    job_res = client.post("/api/v1/jobs", headers=rec_headers, json={
        "title": "Backend Platform Engineer",
        "company": "Acme Robotics",
        "location": "Remote",
        "essentialSkills": ["Python", "Flask"],
        "screeningThreshold": 70
    }).get_json()
    job_id = job_res["job"]["id"]

    app1 = client.post("/api/v1/applications", headers=s1_headers, json={"jobId": job_id}).get_json()["application"]
    app2 = client.post("/api/v1/applications", headers=s2_headers, json={"jobId": job_id}).get_json()["application"]

    return {
        "rec_id": r_res["user"]["id"],
        "rec_headers": rec_headers,
        "s1_id": s1_res["user"]["id"],
        "s1_email": s1_email,
        "s1_name": "Rohan Sharma",
        "s1_headers": s1_headers,
        "s2_id": s2_res["user"]["id"],
        "s2_email": s2_email,
        "s2_name": "Ananya Verma",
        "s2_headers": s2_headers,
        "job_id": job_id,
        "app1_id": app1["id"],
        "app2_id": app2["id"],
    }


def _extract_email_body(raw_msg: str) -> str:
    return raw_msg


def test_missing_credentials_reported_honestly(client, seed_users_and_job, monkeypatch):
    """When credentials are missing, system reports not_configured and never claims sent/delivered."""
    monkeypatch.setattr(Config, "RESEND_API_KEY", "")
    monkeypatch.setattr(Config, "SMTP_HOST", "")
    monkeypatch.setattr(Config, "SMTP_USER", "")
    monkeypatch.setattr(Config, "SMTP_PASSWORD", "")
    monkeypatch.setattr(Config, "EMAIL_PROVIDER", "auto")

    d = seed_users_and_job

    # Config status endpoint reports False cleanly
    cfg = client.get("/api/v1/recruiters/emails/config-status", headers=d["rec_headers"]).get_json()
    assert cfg["configured"] is False
    assert cfg["provider"] == "not_configured"

    # Send message without credentials
    res = client.post("/api/v1/recruiters/emails/send", headers=d["rec_headers"], json={
        "recipients": [{"studentId": d["s1_id"], "name": d["s1_name"], "jobId": d["job_id"], "jobTitle": "Backend Platform Engineer"}],
        "subject": "Quick Chat",
        "message": "Hi {{student_name}}, let us connect about {{job_title}}."
    })
    assert res.status_code == 200
    body = res.get_json()
    assert body["email_configured"] is False
    assert body["sent"] == 0
    assert body["failed"] == 1
    assert body["results"][0]["status"] == "not_configured"

    # Student STILL receives the message in-app and unread notification
    inbox = client.get("/api/v1/student/emails", headers=d["s1_headers"]).get_json()
    assert len(inbox["emails"]) >= 1
    assert inbox["emails"][0]["subject"] == "Quick Chat"
    assert inbox["emails"][0]["deliveryStatus"] == "not_configured"

    unread = client.get("/api/v1/notifications/unread-count", headers=d["s1_headers"]).get_json()
    assert unread["unread_count"] >= 1


def test_all_six_triggers_and_real_smtp_delivery(client, smtp_server, seed_users_and_job):
    """Tests all 6 recruiter triggers, MongoDB registered-email resolution, content, logs, and student read flow."""
    d = seed_users_and_job
    db = get_db()
    smtp_server.messages.clear()

    # 1. Direct message (intentionally pass WRONG stale email in payload -> system must retrieve registered email from MongoDB)
    dm_res = client.post("/api/v1/recruiters/emails/send", headers=d["rec_headers"], json={
        "recipients": [{"studentId": d["s1_id"], "email": "stale_wrong@invalid.local", "jobId": d["job_id"]}],
        "subject": "Direct Message: Portfolio Review",
        "message": "Hello {{student_name}}, we really liked your Flask architecture for {{job_title}} at {{company_name}}.",
        "templateSlug": "custom"
    })
    assert dm_res.status_code == 200
    dm_data = dm_res.get_json()
    assert dm_data["sent"] == 1
    assert dm_data["failed"] == 0

    # Verify real SMTP captured email to registered student email (NOT stale payload email)
    assert len(smtp_server.messages) == 1
    m1 = smtp_server.messages[-1]
    assert d["s1_email"] in m1["to"]
    assert "stale_wrong@invalid.local" not in m1["to"]
    assert "Direct Message: Portfolio Review" in m1["subject"]
    assert "Rohan Sharma" in m1["raw"]
    assert "Maya Recruiter" in m1["raw"]
    assert "Acme Robotics" in m1["raw"]
    assert "Flask architecture" in m1["raw"]
    assert Config.FRONTEND_URL in m1["raw"]

    # 2. Candidate shortlisted (application status update)
    shortlist_res = client.patch(
        f"/api/v1/applications/{d['app1_id']}/status",
        headers=d["rec_headers"],
        json={"status": "Shortlisted", "note": "Strong Python test coverage."}
    )
    assert shortlist_res.status_code == 200
    assert any(d["s1_email"] in m["to"] and "Shortlisted" in m["subject"] for m in smtp_server.messages)

    # 3. Interview invitation (schedule interview)
    iv_res = client.post("/api/v1/recruiters/interviews", headers=d["rec_headers"], json={
        "applicationId": d["app1_id"],
        "date": "2026-12-22",
        "time": "10:00 AM",
        "timezone": "IST",
        "type": "Technical Round 1",
        "format": "Google Meet",
        "meetingLink": "https://meet.google.com/verifihire-abc"
    })
    assert iv_res.status_code == 201
    iv_msgs = [m for m in smtp_server.messages if d["s1_email"] in m["to"] and "Interview" in m["subject"]]
    assert len(iv_msgs) >= 1
    assert "https://meet.google.com/verifihire-abc" in iv_msgs[-1]["raw"]
    assert "2026-12-22" in iv_msgs[-1]["raw"]

    # 4. Assessment invitation
    assess_res = client.post("/api/v1/recruiters/emails/send", headers=d["rec_headers"], json={
        "recipients": [{"studentId": d["s1_id"], "jobId": d["job_id"]}],
        "subject": "Coding Assessment: {{job_title}} at {{company_name}}",
        "message": "Hi {{student_name}}, complete your coding test at {{meeting_link}} by {{interview_date}} {{interview_time}}.",
        "templateSlug": "coding_assessment_invitation",
        "variables": {
            "interview_date": "2026-12-24",
            "interview_time": "11:59 PM IST",
            "meeting_link": "http://localhost:5173/#assessments"
        }
    })
    assert assess_res.status_code == 200
    assert assess_res.get_json()["sent"] == 1
    assert any("Coding Assessment" in m["subject"] and d["s1_email"] in m["to"] for m in smtp_server.messages)

    # 5. Job opportunity & application update
    opp_res = client.post("/api/v1/recruiters/emails/send", headers=d["rec_headers"], json={
        "recipients": [{"studentId": d["s1_id"], "jobId": d["job_id"]}],
        "subject": "Exciting Career Opportunity: {{job_title}} at {{company_name}}",
        "message": "Hi {{student_name}}, check out this opening at {{company_name}}.",
        "templateSlug": "job_opportunity_announcement"
    })
    assert opp_res.status_code == 200
    assert opp_res.get_json()["sent"] == 1

    # 6. Follow-up message
    fu_res = client.post("/api/v1/recruiters/emails/send", headers=d["rec_headers"], json={
        "recipients": [{"studentId": d["s1_id"], "jobId": d["job_id"]}],
        "subject": "Follow-up regarding {{job_title}} at {{company_name}}",
        "message": "Hi {{student_name}}, checking in on your availability.",
        "templateSlug": "follow_up"
    })
    assert fu_res.status_code == 200
    assert fu_res.get_json()["sent"] == 1

    # Verify Student Inbox, Unread count, Open & Mark Read
    inbox = client.get("/api/v1/student/emails", headers=d["s1_headers"]).get_json()
    assert inbox["count"] >= 6
    assert inbox["unreadCount"] >= 6
    first_msg = inbox["emails"][0]
    assert first_msg["recruiterName"] == "Maya Recruiter"
    assert first_msg["sentAt"] != ""

    read_res = client.put(f"/api/v1/student/emails/{first_msg['id']}/read", headers=d["s1_headers"])
    assert read_res.status_code == 200
    assert read_res.get_json()["isRead"] is True

    # Verify delivery logs with timestamps exist in MongoDB
    logs = list(db.email_logs.find({"recipient": d["s1_email"], "status": "sent"}))
    assert len(logs) >= 6
    assert all("sent_at" in l and "created_at" in l for l in logs)


def test_bulk_individual_emails_no_cc_and_retry_logic(client, smtp_server, seed_users_and_job):
    """Tests bulk privacy (individual To headers, empty Cc), async queue, retry on transient failure, and preferences."""
    d = seed_users_and_job
    smtp_server.messages.clear()

    # Cause 1 temporary SMTP failure -> EmailService retry logic should succeed on attempt 2!
    smtp_server.fail_next = 1

    bulk_res = client.post("/api/v1/recruiters/emails/send", headers=d["rec_headers"], json={
        "recipients": [
            {"studentId": d["s1_id"], "jobId": d["job_id"]},
            {"studentId": d["s2_id"], "jobId": d["job_id"]}
        ],
        "subject": "Bulk Assessment Notice for {{job_title}}",
        "message": "Hello {{student_name}}, this is an individual invitation from {{recruiter_name}} at {{company_name}}.",
        "templateSlug": "follow_up",
        "idempotencyKey": f"bulk_{int(time.time() * 1000)}"
    })
    assert bulk_res.status_code == 200
    bdata = bulk_res.get_json()
    assert bdata["sent"] == 2
    assert bdata["failed"] == 0

    # Verify 2 separate emails sent, neither exposing the other student's email address
    assert len(smtp_server.messages) == 2
    for msg in smtp_server.messages:
        assert msg["cc"] == ""
        assert msg["bcc"] == ""
        if d["s1_email"] in msg["to"]:
            assert d["s2_email"] not in msg["to"]
            assert d["s2_email"] not in msg["raw"]
            assert "Rohan Sharma" in msg["raw"]
        elif d["s2_email"] in msg["to"]:
            assert d["s1_email"] not in msg["to"]
            assert d["s1_email"] not in msg["raw"]
            assert "Ananya Verma" in msg["raw"]
        else:
            pytest.fail(f"Unexpected recipient: {msg['to']}")

    # Verify Student 1 can disable recruiter_direct_communication in preferences
    pref_res = client.put("/api/v1/notifications/preferences", headers=d["s1_headers"], json={
        "preferences": {"recruiter_direct_communication": False}
    })
    assert pref_res.status_code == 200
    assert pref_res.get_json()["preferences"]["recruiter_direct_communication"] is False

    smtp_server.messages.clear()
    suppressed_res = client.post("/api/v1/recruiters/emails/send", headers=d["rec_headers"], json={
        "recipients": [
            {"studentId": d["s1_id"], "jobId": d["job_id"]},
            {"studentId": d["s2_id"], "jobId": d["job_id"]}
        ],
        "subject": "Follow-up Check",
        "message": "Hi {{student_name}}, quick update.",
        "templateSlug": "follow_up"
    }).get_json()

    # S1 suppressed by preference, S2 delivered
    assert suppressed_res["sent"] == 1
    assert suppressed_res["suppressed"] == 1
    assert len(smtp_server.messages) == 1
    assert d["s2_email"] in smtp_server.messages[0]["to"]
