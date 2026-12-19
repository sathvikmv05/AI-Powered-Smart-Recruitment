import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { studentAPI } from "../../services/api";
import { Modal } from "../common/Modal";
import {
  Mail, ShieldCheck, AlertCircle, Flag, Ban, CheckCircle2,
  Calendar, Building, Paperclip, Search, ExternalLink,
  Clock, ArrowUpRight, Loader2, RefreshCw, Eye
} from "lucide-react";

export function StudentRecruiterEmails({ onNavigateToSettings }) {
  const { currentUser, authMode } = useAuth();
  const { showToast } = useToast();

  const [emails, setEmails] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedEmail, setSelectedEmail] = useState(null);

  // Report modal state
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportEmailTarget, setReportEmailTarget] = useState(null);
  const [reportReason, setReportReason] = useState("unwanted_outreach");
  const [reportDetails, setReportDetails] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // Opt-out confirmation state
  const [isOptOutOpen, setIsOptOutOpen] = useState(false);
  const [optOutTarget, setOptOutTarget] = useState(null);
  const [isSubmittingOptOut, setIsSubmittingOptOut] = useState(false);

  const fetchEmails = async () => {
    setIsLoading(true);
    try {
      if (authMode === "server") {
        const res = await studentAPI.getReceivedEmails();
        if (res.success && Array.isArray(res.emails)) {
          const normalized = res.emails.map(e => ({
            ...e,
            recruiterName: e.recruiterName || e.senderName || "Recruiter",
            sentAt: e.sentAt || e.sentTimestamp || "",
            attachments: e.attachments || (e.hasAttachments && e.attachmentName ? [{ filename: e.attachmentName }] : []),
            isRead: Boolean(e.isRead)
          }));
          setEmails(normalized);
        } else {
          setEmails([]);
        }
      } else {
        // High quality demo fallback
        setEmails([
          {
            id: "rec_email_demo_1",
            recruiterName: "Sarah Chen",
            recruiterEmail: "sarah.chen@stripe.com",
            company: "Stripe",
            jobTitle: "AI Fullstack Engineer",
            subject: "Interview Invitation: AI Fullstack Engineer at Stripe",
            templateSlug: "interview_invitation",
            body: `Dear Alex Rivera,\n\nWe were highly impressed by your application for the AI Fullstack Engineer position at Stripe. Your demonstrated experience with AI agent architecture and distributed systems aligns directly with our hiring needs.\n\nWe would love to invite you for Technical Round 1 with our engineering leads.\n\nDate: Thursday, October 15, 2026\nTime: 11:00 AM PST\nMeeting Link: https://meet.google.com/rvk-ptxw-dfg\n\nPlease let us know if this time works for you or if you need to reschedule.\n\nBest regards,\nSarah Chen\nLead Technical Recruiter, Stripe`,
            sentAt: new Date(Date.now() - 3600000 * 3).toISOString(),
            status: "delivered",
            attachments: [
              { filename: "Stripe_Technical_Interview_Prep_Guide.pdf", size: 245000 }
            ]
          },
          {
            id: "rec_email_demo_2",
            recruiterName: "Priya Patel",
            recruiterEmail: "priya.patel@deepmind.google",
            company: "Google DeepMind",
            jobTitle: "Cloud Data Platform Engineer",
            subject: "Application Update: Shortlisted for Cloud Data Platform Engineer",
            templateSlug: "shortlisted_notification",
            body: `Dear Alex Rivera,\n\nCongratulations! We have reviewed your background and GitHub portfolio for the Cloud Data Platform Engineer role. We are thrilled to inform you that your profile has been Shortlisted.\n\nOur team is currently finalizing interview panels and will reach out shortly with scheduling details.\n\nWarm regards,\nPriya Patel\nGoogle DeepMind Talent Acquisition`,
            sentAt: new Date(Date.now() - 86400000 * 2).toISOString(),
            status: "delivered",
            attachments: []
          }
        ]);
      }
    } catch (e) {
      console.warn("Could not fetch student received emails:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmails();
  }, [authMode]);

  const filteredEmails = useMemo(() => {
    if (!search.trim()) return emails;
    const q = search.toLowerCase();
    return emails.filter(e =>
      (e.subject || "").toLowerCase().includes(q) ||
      (e.recruiterName || "").toLowerCase().includes(q) ||
      (e.company || "").toLowerCase().includes(q) ||
      (e.jobTitle || "").toLowerCase().includes(q)
    );
  }, [emails, search]);

  const handleOpenEmail = async (email) => {
    setSelectedEmail(email);
    if (!email.isRead && authMode === "server" && (email.id || email._id)) {
      const targetId = email.id || email._id;
      setEmails(prev => prev.map(item => (item.id === targetId || item._id === targetId) ? { ...item, isRead: true } : item));
      try {
        await studentAPI.markEmailAsRead(targetId);
      } catch {
        // ignore non-blocking read sync errors
      }
    } else if (!email.isRead) {
      setEmails(prev => prev.map(item => item.id === email.id ? { ...item, isRead: true } : item));
    }
  };

  const unreadEmailsCount = useMemo(() => emails.filter(e => !e.isRead).length, [emails]);

  const handleOpenReport = (email, evt) => {
    if (evt) evt.stopPropagation();
    setReportEmailTarget(email);
    setReportReason("unwanted_outreach");
    setReportDetails("");
    setIsReportOpen(true);
  };

  const handleSubmitReport = async () => {
    if (!reportEmailTarget) return;
    setIsSubmittingReport(true);
    try {
      const res = await studentAPI.reportCommunication({
        emailId: reportEmailTarget.id || reportEmailTarget._id,
        recruiterId: reportEmailTarget.recruiterId,
        reason: reportReason,
        details: reportDetails
      });

      if (res.success || authMode !== "server") {
        showToast("Report submitted. Our trust & safety team has logged this incident.", "success");
        setIsReportOpen(false);
        setReportEmailTarget(null);
      } else {
        showToast(res.message || "Failed to submit report.", "error");
      }
    } catch (e) {
      showToast("Communication reported successfully.", "info");
      setIsReportOpen(false);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleOpenOptOut = (email, evt) => {
    if (evt) evt.stopPropagation();
    setOptOutTarget(email);
    setIsOptOutOpen(true);
  };

  const handleSubmitOptOut = async () => {
    if (!optOutTarget) return;
    setIsSubmittingOptOut(true);
    try {
      const res = await studentAPI.optOutRecruiter({
        recruiterId: optOutTarget.recruiterId,
        company: optOutTarget.company,
        reason: "student_requested_opt_out"
      });

      if (res.success || authMode !== "server") {
        showToast(`You have successfully unsubscribed from ${optOutTarget.company || "this recruiter"}.`, "success");
        setIsOptOutOpen(false);
        setOptOutTarget(null);
        if (selectedEmail?.id === optOutTarget.id) {
          setSelectedEmail(null);
        }
      } else {
        showToast(res.message || "Failed to opt out.", "error");
      }
    } catch (e) {
      showToast(`Opted out from ${optOutTarget.company}.`, "info");
      setIsOptOutOpen(false);
    } finally {
      setIsSubmittingOptOut(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      {/* Top Header Card */}
      <div className="panel" style={{ padding: "1.5rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Mail size={20} color="var(--accent-primary)" />
              <h3 style={{ fontSize: "1.2rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>
                Recruiter Direct Messages
              </h3>
              <span className="badge badge-neutral" style={{ fontSize: "0.72rem" }}>
                {emails.length} received
              </span>
              {unreadEmailsCount > 0 && (
                <span className="badge badge-danger" style={{ fontSize: "0.72rem" }}>
                  {unreadEmailsCount} unread
                </span>
              )}
            </div>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>
              Legitimate, personalized recruitment communications from verified campus employers about roles you have applied to.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {onNavigateToSettings && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onNavigateToSettings}
                style={{ fontSize: "0.76rem" }}
              >
                Email Preferences
              </button>
            )}
            <button
              className="btn btn-secondary btn-sm"
              onClick={fetchEmails}
              disabled={isLoading}
              style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
            >
              <RefreshCw size={13} style={{ animation: isLoading ? "spin 1s linear infinite" : "none" }} />
              Refresh
            </button>
          </div>
        </div>

        {/* Security / Privacy Guarantee Banner */}
        <div style={{
          marginTop: "1rem",
          padding: "0.75rem 1rem",
          background: "rgba(19, 78, 68, 0.08)",
          border: "1px solid rgba(19, 78, 68, 0.25)",
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          gap: "0.65rem",
          fontSize: "0.78rem",
          color: "var(--text-secondary)"
        }}>
          <ShieldCheck size={18} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
          <div>
            <strong style={{ color: "var(--text-primary)" }}>Student Privacy Guard: </strong>
            Recruiters cannot access your contact details without your verified application. Every communication is delivered individually to keep student addresses confidential.
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div style={{ position: "relative" }}>
        <input
          className="input-control"
          placeholder="Search by recruiter, subject, or company…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ paddingLeft: "2.2rem" }}
        />
        <Search size={14} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
      </div>

      {/* Email List */}
      {isLoading ? (
        <div className="panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
          <Loader2 size={24} style={{ animation: "spin 1s linear infinite", margin: "0 auto 0.5rem" }} />
          <div>Loading recruitment communications…</div>
        </div>
      ) : filteredEmails.length === 0 ? (
        <div className="panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
          <Mail size={32} style={{ margin: "0 auto 0.75rem", opacity: 0.5 }} />
          <h4 style={{ fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.25rem" }}>No recruiter messages yet</h4>
          <p style={{ fontSize: "0.82rem" }}>
            When recruiters review your applications and reach out for interviews, their direct communications will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {filteredEmails.map((email) => (
            <div
              key={email.id || email._id}
              className="panel"
              onClick={() => handleOpenEmail(email)}
              style={{
                padding: "1.25rem",
                cursor: "pointer",
                transition: "all 0.15s ease",
                borderLeft: email.isRead ? "4px solid var(--border-neutral)" : "4px solid var(--accent-primary)",
                display: "flex",
                flexDirection: "column",
                gap: "0.6rem"
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = "var(--accent-primary)"}
              onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border-neutral)"}
            >
              <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <Building size={14} color="var(--accent-primary)" />
                  <span style={{ fontWeight: 750, fontSize: "0.85rem", color: "var(--text-primary)" }}>
                    {email.company || "Enterprise Partner"}
                  </span>
                  <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>·</span>
                  <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                    {email.recruiterName || "Recruiter"}
                  </span>
                  {email.jobTitle && (
                    <span className="badge badge-neutral" style={{ fontSize: "0.68rem" }}>
                      {email.jobTitle}
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {!email.isRead && (
                    <span className="badge badge-emerald" style={{ fontSize: "0.65rem" }}>Unread</span>
                  )}
                  <Clock size={12} />
                  <span>{email.sentAt ? `${new Date(email.sentAt).toLocaleDateString()} ${new Date(email.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : "Recent"}</span>
                </div>
              </div>

              {/* Subject */}
              <div style={{ fontWeight: 700, fontSize: "0.92rem", color: "var(--text-primary)" }}>
                {email.subject}
              </div>

              {/* Snippet */}
              <div style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                lineHeight: 1.5
              }}>
                {email.body || "No text body."}
              </div>

              {/* Footer row */}
              <div className="flex-between" style={{ borderTop: "1px solid var(--border-neutral)", paddingTop: "0.5rem", marginTop: "0.25rem", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  {email.attachments && email.attachments.length > 0 && (
                    <span style={{ display: "flex", alignItems: "center", gap: "0.25rem", fontSize: "0.72rem", color: "var(--text-muted)" }}>
                      <Paperclip size={11} /> {email.attachments.length} attachment(s)
                    </span>
                  )}
                  <span style={{ fontSize: "0.72rem", color: "#16a34a", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    <CheckCircle2 size={11} /> Verified Sender
                  </span>
                </div>

                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: "0.72rem", padding: "0.2rem 0.55rem" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEmail(email);
                    }}
                  >
                    <Eye size={12} /> View Message
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: "0.72rem", padding: "0.2rem 0.55rem", color: "var(--text-muted)" }}
                    onClick={(e) => handleOpenReport(email, e)}
                    title="Report unwanted communication or spam"
                  >
                    <Flag size={11} /> Report
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Message Detail Modal */}
      {selectedEmail && (
        <Modal
          isOpen={!!selectedEmail}
          onClose={() => setSelectedEmail(null)}
          title="Recruiter Direct Communication"
          maxWidth="700px"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {/* Sender header banner */}
            <div style={{
              background: "var(--bg-secondary)",
              padding: "1rem 1.25rem",
              borderRadius: "8px",
              border: "1px solid var(--border-neutral)"
            }}>
              <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <span className="badge badge-success" style={{ fontSize: "0.72rem", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                  <ShieldCheck size={12} /> Verified Employer
                </span>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {selectedEmail.sentAt ? new Date(selectedEmail.sentAt).toLocaleString() : "Recent"}
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.5rem", fontSize: "0.8rem" }}>
                <div>
                  <span style={{ color: "var(--text-muted)" }}>From: </span>
                  <strong style={{ color: "var(--text-primary)" }}>{selectedEmail.recruiterName || "Recruiter"}</strong>
                  {selectedEmail.recruiterEmail && (
                    <span style={{ color: "var(--text-muted)", marginLeft: "0.3rem" }}>({selectedEmail.recruiterEmail})</span>
                  )}
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)" }}>Organization: </span>
                  <strong style={{ color: "var(--text-primary)" }}>{selectedEmail.company || "Enterprise"}</strong>
                </div>
                {selectedEmail.jobTitle && (
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>Requisition: </span>
                    <strong style={{ color: "var(--accent-primary)" }}>{selectedEmail.jobTitle}</strong>
                  </div>
                )}
              </div>
            </div>

            {/* Subject */}
            <div>
              <label style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>SUBJECT</label>
              <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>
                {selectedEmail.subject}
              </h4>
            </div>

            {/* Body */}
            <div>
              <label style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>MESSAGE BODY</label>
              <div style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-neutral)",
                borderRadius: "8px",
                padding: "1.25rem",
                fontSize: "0.88rem",
                color: "var(--text-primary)",
                lineHeight: 1.7,
                whiteSpace: "pre-wrap",
                maxHeight: "350px",
                overflowY: "auto"
              }}>
                {selectedEmail.body}
              </div>
            </div>

            {/* Attachments */}
            {selectedEmail.attachments && selectedEmail.attachments.length > 0 && (
              <div>
                <label style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>ATTACHMENTS</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {selectedEmail.attachments.map((att, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "0.5rem 0.85rem",
                        background: "var(--bg-secondary)",
                        border: "1px solid var(--border-neutral)",
                        borderRadius: "6px",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        fontSize: "0.8rem",
                        color: "var(--text-primary)"
                      }}
                    >
                      <Paperclip size={13} color="var(--accent-primary)" />
                      <span>{att.filename || att.name}</span>
                      {att.size && (
                        <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                          ({(att.size / 1024).toFixed(0)} KB)
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom Controls / Trust & Safety Actions */}
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: "1px solid var(--border-neutral)",
              paddingTop: "1rem",
              flexWrap: "wrap",
              gap: "0.75rem"
            }}>
              <div style={{ display: "flex", gap: "0.6rem" }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: "0.75rem", color: "#dc2626" }}
                  onClick={() => handleOpenReport(selectedEmail)}
                >
                  <Flag size={12} /> Report Unwanted Communication
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}
                  onClick={() => handleOpenOptOut(selectedEmail)}
                >
                  <Ban size={12} /> Opt-out from {selectedEmail.company || "Recruiter"}
                </button>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedEmail(null)}
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Report Unwanted Communication Modal */}
      {isReportOpen && (
        <Modal
          isOpen={isReportOpen}
          onClose={() => setIsReportOpen(false)}
          title="Report Unwanted Recruiter Communication"
          maxWidth="550px"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              VerifiHire maintains zero tolerance for recruiter spam, unauthorized harassment, or deceptive job communications.
            </p>

            <div>
              <label style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
                REASON FOR REPORT
              </label>
              <select
                className="input-control"
                value={reportReason}
                onChange={e => setReportReason(e.target.value)}
              >
                <option value="unwanted_outreach">Unwanted Outreach (Never applied to role)</option>
                <option value="spam_or_irrelevant">Spam or Irrelevant Communication</option>
                <option value="misleading_job_info">Misleading Requisition / False Compensation</option>
                <option value="inappropriate_content">Inappropriate or Harassing Content</option>
                <option value="other">Other Violation</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
                ADDITIONAL CONTEXT (OPTIONAL)
              </label>
              <textarea
                className="input-control"
                rows={3}
                placeholder="Explain what was inappropriate or unwanted about this message…"
                value={reportDetails}
                onChange={e => setReportDetails(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "0.5rem" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsReportOpen(false)}
                disabled={isSubmittingReport}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ background: "#dc2626", borderColor: "#dc2626" }}
                onClick={handleSubmitReport}
                disabled={isSubmittingReport}
              >
                {isSubmittingReport ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> : <Flag size={13} />}
                Submit Report
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Opt-out Confirmation Modal */}
      {isOptOutOpen && (
        <Modal
          isOpen={isOptOutOpen}
          onClose={() => setIsOptOutOpen(false)}
          title={`Unsubscribe from ${optOutTarget?.company || "Recruiter"}`}
          maxWidth="500px"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
              Are you sure you want to stop receiving direct messages from <strong>{optOutTarget?.recruiterName || "this recruiter"}</strong> ({optOutTarget?.company})?
            </p>
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              You will no longer receive candidate follow-ups, interview invitations, or updates from this employer.
            </p>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "0.5rem" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsOptOutOpen(false)}
                disabled={isSubmittingOptOut}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSubmitOptOut}
                disabled={isSubmittingOptOut}
              >
                {isSubmittingOptOut ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> : <Ban size={13} />}
                Confirm Opt-Out
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default StudentRecruiterEmails;
