import React, { useState, useEffect, useRef } from "react";
import { Modal } from "../common/Modal";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { recruitersAPI } from "../../services/api";
import {
  Mail, Send, Paperclip, X, Eye, Edit3, Sparkles, Check,
  AlertCircle, Calendar, Clock, Link, CheckCircle2, ChevronRight,
  Info, Loader2, RefreshCw, FileText
} from "lucide-react";

export function EmailComposerModal({
  isOpen,
  onClose,
  recipients = [],
  availableCandidates = [],
  initialTemplateSlug = "",
  defaultJob = null,
  onEmailSent
}) {
  const { currentUser, authMode } = useAuth();
  const { showToast } = useToast();

  const [recipientList, setRecipientList] = useState([]);
  const [candidatePickId, setCandidatePickId] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [selectedTemplateSlug, setSelectedTemplateSlug] = useState("");
  const [templates, setTemplates] = useState([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [emailConfigStatus, setEmailConfigStatus] = useState(null);

  // Variables for scheduling & placeholders
  const [variables, setVariables] = useState({
    interview_date: "",
    interview_time: "",
    meeting_link: "https://meet.google.com/smarthire-interview",
    job_title: defaultJob?.title || "",
    company_name: currentUser?.company || ""
  });

  // Attachment
  const [attachment, setAttachment] = useState(null);
  const [attachmentError, setAttachmentError] = useState("");
  const fileInputRef = useRef(null);

  // Preview & Confirmation states
  const [activeTab, setActiveTab] = useState("compose"); // "compose" | "preview"
  const [previewIndex, setPreviewIndex] = useState(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);

  // Textarea reference for inserting placeholder chips at cursor
  const messageTextareaRef = useRef(null);

  // Allowed extensions for attachment
  const ALLOWED_EXTS = ["pdf", "docx", "doc", "txt", "png", "jpg", "jpeg"];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  // Initialize recipients and variables when modal opens or props change
  useEffect(() => {
    if (isOpen) {
      setRecipientList(recipients || []);
      setCandidatePickId("");
      setPreviewIndex(0);
      setActiveTab("compose");
      setShowConfirmModal(false);
      setAttachment(null);
      setAttachmentError("");

      setVariables(prev => ({
        ...prev,
        job_title: defaultJob?.title || recipients[0]?.jobTitle || prev.job_title || "Fullstack Engineer",
        company_name: currentUser?.company || recipients[0]?.company || prev.company_name || "VerifiHire AI Partner"
      }));

      // Fetch templates and email configuration status from backend
      loadTemplates(initialTemplateSlug);
      if (authMode === "server") {
        recruitersAPI.getEmailConfigStatus()
          .then(res => {
            if (res && res.success !== false) {
              setEmailConfigStatus(res);
            }
          })
          .catch(() => {});
      } else {
        setEmailConfigStatus(null);
      }
    }
  }, [isOpen, recipients, defaultJob, currentUser, initialTemplateSlug, authMode]);

  const loadTemplates = async (presetSlug = "") => {
    setIsLoadingTemplates(true);
    let loaded = getFallbackTemplates();
    try {
      const res = await recruitersAPI.getEmailTemplates();
      if (res.success && res.templates) {
        loaded = res.templates;
      }
    } catch (err) {
      // use fallback templates
    } finally {
      setTemplates(loaded);
      if (presetSlug) {
        const tpl = loaded.find(t => t.slug === presetSlug || t.id === presetSlug);
        if (tpl) {
          setSelectedTemplateSlug(tpl.slug || tpl.id);
          setSubject(tpl.subject || "");
          setMessage(tpl.body || "");
        }
      }
      setIsLoadingTemplates(false);
    }
  };

  const getFallbackTemplates = () => [
    {
      slug: "interview_invitation",
      name: "Interview Invitation",
      subject: "Interview Invitation: {{job_title}} at {{company_name}}",
      body: "Hi {{student_name}},\n\nWe were impressed by your background and credentials, and we would like to invite you for an interview for the {{job_title}} position at {{company_name}}.\n\nInterview Details:\n- Date: {{interview_date}}\n- Time: {{interview_time}}\n- Meeting Link: {{meeting_link}}\n\nPlease review the meeting link and let us know if you need to reschedule. We look forward to speaking with you!\n\nBest regards,\n{{recruiter_name}}\n{{company_name}} Recruitment Team"
    },
    {
      slug: "shortlisted_notification",
      name: "Shortlisted Notification",
      subject: "Great news: You've been shortlisted for {{job_title}} at {{company_name}}!",
      body: "Hi {{student_name}},\n\nCongratulations! Your application for the {{job_title}} role at {{company_name}} has been reviewed and shortlisted by our hiring team.\n\nWe were impressed by your technical skillset and relevant experience. Our team will reach out shortly with details regarding the next stages of the evaluation.\n\nBest regards,\n{{recruiter_name}}\n{{company_name}}"
    },
    {
      slug: "application_acknowledgement",
      name: "Application Acknowledgement",
      subject: "Application Received: {{job_title}} at {{company_name}}",
      body: "Hi {{student_name}},\n\nThank you for applying for the {{job_title}} position at {{company_name}}. We have successfully received your application and resume.\n\nOur recruitment team is currently reviewing candidates against the role requirements. You can track the progress of your application anytime via your candidate dashboard.\n\nBest regards,\n{{recruiter_name}}\n{{company_name}} Talent Acquisition"
    },
    {
      slug: "coding_assessment_invitation",
      name: "Coding Assessment Invitation",
      subject: "Coding Assessment: {{job_title}} at {{company_name}}",
      body: "Hi {{student_name}},\n\nAs the next step in our evaluation for {{job_title}} at {{company_name}}, we invite you to complete a technical coding assessment.\n\nAssessment Information:\n- Assessment Platform / Link: {{meeting_link}}\n- Due Date: {{interview_date}}\n- Time Window: {{interview_time}}\n\nPlease complete this in a quiet environment. Best of luck with the challenge!\n\nBest regards,\n{{recruiter_name}}\n{{company_name}} Engineering"
    },
    {
      slug: "job_opportunity_announcement",
      name: "Job Opportunity Announcement",
      subject: "Exciting Career Opportunity: {{job_title}} at {{company_name}}",
      body: "Hi {{student_name}},\n\nWe came across your profile and were impressed by your verified projects and technical skill endorsements. {{company_name}} is currently looking for talented engineers for our {{job_title}} requisition.\n\nWe would love to discuss this opportunity with you. If you are interested, please reply to this email or explore the role details directly in your Smart Hiring portal.\n\nBest regards,\n{{recruiter_name}}\n{{company_name}}"
    },
    {
      slug: "interview_scheduling",
      name: "Interview Scheduling",
      subject: "Schedule Your Interview: {{job_title}} with {{company_name}}",
      body: "Hi {{student_name}},\n\nWe would like to coordinate your upcoming interview round for the {{job_title}} role at {{company_name}}.\n\nProposed Schedule:\n- Proposed Date: {{interview_date}}\n- Proposed Time: {{interview_time}}\n- Video Conference: {{meeting_link}}\n\nPlease confirm if this slot works for you, or propose alternative times through your portal.\n\nBest regards,\n{{recruiter_name}}\n{{company_name}}"
    },
    {
      slug: "follow_up",
      name: "Follow-up",
      subject: "Follow-up regarding your application for {{job_title}} at {{company_name}}",
      body: "Hi {{student_name}},\n\nWe are following up regarding your application for the {{job_title}} position at {{company_name}}.\n\nWe wanted to see if you have any questions for our hiring team or need any updates regarding the next steps in our recruitment cycle. Feel free to reply directly to this message.\n\nBest regards,\n{{recruiter_name}}\n{{company_name}}"
    },
    {
      slug: "rejection_notification",
      name: "Rejection Notification",
      subject: "Update regarding your application for {{job_title}} at {{company_name}}",
      body: "Hi {{student_name}},\n\nThank you for taking the time to apply for the {{job_title}} position at {{company_name}} and for your interest in our team.\n\nAfter careful consideration of all applications, we have decided to move forward with other candidates whose qualifications and experience more closely align with our current requisition needs.\n\nWe were impressed by your background and encourage you to keep an eye on our career page for future openings. We wish you all the best in your job search and professional career.\n\nSincerely,\n{{recruiter_name}}\n{{company_name}} Hiring Team"
    }
  ];

  // Handle template selection
  const handleSelectTemplate = (e) => {
    const slug = e.target.value;
    setSelectedTemplateSlug(slug);
    if (!slug) return;

    const tpl = templates.find(t => t.slug === slug || t.id === slug);
    if (tpl) {
      setSubject(tpl.subject || "");
      setMessage(tpl.body || "");
    }
  };

  // Insert placeholder token into textarea at current cursor position
  const handleInsertPlaceholder = (token) => {
    const textarea = messageTextareaRef.current;
    if (!textarea) {
      setMessage(prev => prev + ` {{${token}}}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const placeholderText = `{{${token}}}`;
    const newText = message.substring(0, start) + placeholderText + message.substring(end);
    setMessage(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + placeholderText.length, start + placeholderText.length);
    }, 50);
  };

  // Remove recipient from current send batch
  const handleRemoveRecipient = (indexToRemove) => {
    setRecipientList(prev => prev.filter((_, idx) => idx !== indexToRemove));
    if (previewIndex >= recipientList.length - 1) {
      setPreviewIndex(Math.max(0, recipientList.length - 2));
    }
  };

  // Handle File Attachment Selection with validation
  const handleFileChange = (e) => {
    setAttachmentError("");
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop().toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      setAttachmentError(`Unsupported file format. Permitted: ${ALLOWED_EXTS.join(", ")}`);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setAttachmentError(`File size exceeds 5 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64Content = reader.result.split(",")[1];
      setAttachment({
        filename: file.name,
        content: base64Content,
        content_type: file.type || "application/octet-stream",
        size: file.size
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachment(null);
    setAttachmentError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Helper to render preview of subject and message for specific recipient
  const getRenderedForRecipient = (recipient) => {
    if (!recipient) return { renderedSubject: subject, renderedBody: message };

    const studentName = recipient.studentName || recipient.name || recipient.email?.split("@")[0] || "Candidate";
    const jobTitle = recipient.jobTitle || variables.job_title || "Fullstack Engineer";
    const company = recipient.company || variables.company_name || currentUser?.company || "VerifiHire Enterprise";
    const recruiterName = currentUser?.name || "Hiring Lead";

    const contextMap = {
      student_name: studentName,
      candidate_name: studentName,
      company_name: company,
      company: company,
      job_title: jobTitle,
      recruiter_name: recruiterName,
      interview_date: variables.interview_date || "[Pending Date]",
      interview_time: variables.interview_time || "[Pending Time]",
      meeting_link: variables.meeting_link || "https://meet.google.com/smarthire-interview"
    };

    let renderedSubject = subject;
    let renderedBody = message;

    Object.entries(contextMap).forEach(([key, val]) => {
      const reg = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "gi");
      renderedSubject = renderedSubject.replace(reg, val);
      renderedBody = renderedBody.replace(reg, val);
    });

    return { renderedSubject, renderedBody, studentName, jobTitle, company };
  };

  // Check if any required placeholder remains unfulfilled
  const validateBeforeSend = () => {
    if (recipientList.length === 0) {
      showToast("Please add at least one candidate recipient.", "warning");
      return false;
    }
    if (!subject.trim()) {
      showToast("Please provide an email subject.", "warning");
      return false;
    }
    if (!message.trim()) {
      showToast("Please provide an email message.", "warning");
      return false;
    }

    // Check for scheduling placeholders without provided values
    if (message.includes("{{interview_date}}") && !variables.interview_date) {
      showToast("Please specify the Interview Date for {{interview_date}} placeholder.", "warning");
      return false;
    }
    if (message.includes("{{interview_time}}") && !variables.interview_time) {
      showToast("Please specify the Interview Time for {{interview_time}} placeholder.", "warning");
      return false;
    }
    if (message.includes("{{meeting_link}}") && !variables.meeting_link) {
      showToast("Please specify the Meeting Link for {{meeting_link}} placeholder.", "warning");
      return false;
    }

    return true;
  };

  // Send test email to current recruiter
  const handleSendTest = async () => {
    if (!subject.trim() || !message.trim()) {
      showToast("Please provide subject and message before sending test.", "warning");
      return;
    }

    setIsSendingTest(true);
    try {
      const res = await recruitersAPI.sendTestEmail({
        subject,
        message,
        variables
      });

      if (res.success) {
        showToast(`Test email dispatched to ${currentUser?.email || "your address"}!`, "success");
      } else {
        showToast(res.message || res.error || "Failed to dispatch test email.", "warning");
      }
    } catch (err) {
      showToast("Error dispatching test email.", "error");
    } finally {
      setIsSendingTest(false);
    }
  };

  // Add candidate from dropdown picker
  const handleAddCandidate = (candidateKey) => {
    if (!candidateKey) return;
    if (candidateKey === "__ALL__") {
      const existingEmails = new Set(recipientList.map(r => (r.studentEmail || r.email || "").toLowerCase()));
      const additions = availableCandidates.filter(c => !existingEmails.has((c.studentEmail || c.email || "").toLowerCase()));
      setRecipientList(prev => [...prev, ...additions]);
      setCandidatePickId("");
      return;
    }
    const picked = availableCandidates.find(c => String(c.id || c._id || c.studentId) === candidateKey);
    if (picked) {
      const alreadyAdded = recipientList.some(
        r => (r.studentId || r.id) === (picked.studentId || picked.id) &&
             (r.studentEmail || r.email) === (picked.studentEmail || picked.email)
      );
      if (!alreadyAdded) {
        setRecipientList(prev => [...prev, picked]);
      }
    }
    setCandidatePickId("");
  };

  // Execute actual send operation
  const handleConfirmSend = async () => {
    setShowConfirmModal(false);
    setIsSending(true);

    try {
      const formattedRecipients = recipientList.map(r => ({
        studentId: r.studentId || r.id || r._id,
        email: (r.studentEmail || r.email || "").trim(),
        name: r.studentName || r.name || "Candidate",
        jobId: r.jobId || defaultJob?.id || defaultJob?._id,
        jobTitle: r.jobTitle || defaultJob?.title || variables.job_title,
        company: r.company || defaultJob?.company || variables.company_name
      })).filter(r => Boolean(r.email));

      const payload = {
        recipients: formattedRecipients,
        subject,
        message,
        templateSlug: selectedTemplateSlug || "custom",
        variables,
        attachment,
        jobId: defaultJob?.id || recipientList[0]?.jobId,
        idempotencyKey: `composer_${Date.now()}_${formattedRecipients.length}`,
        asyncSend: true
      };

      const res = await recruitersAPI.sendEmails(payload);

      if (res.success) {
        let finalRes = res;

        // If queued asynchronously, poll briefly so dashboard shows exact Sent / Failed counts
        if (res.status === "queued" && (res.batchId || res.batch_id)) {
          const bId = res.batchId || res.batch_id;
          for (let i = 0; i < 6; i++) {
            await new Promise(resolve => setTimeout(resolve, 650));
            const batchPoll = await recruitersAPI.getEmailBatchStatus(bId);
            if (batchPoll && batchPoll.success) {
              finalRes = { ...res, ...batchPoll };
              if (batchPoll.completed || batchPoll.pending === 0) break;
            }
          }
        }

        if (finalRes.email_configured === false || finalRes.status === "not_configured") {
          showToast(
            `Message saved to Student Dashboard, but external email delivery is not configured (Sent: 0, Failed/Unconfigured: ${finalRes.failed || formattedRecipients.length}).`,
            "warning"
          );
        } else if ((finalRes.failed || 0) > 0) {
          showToast(
            `Batch finished: ${finalRes.sent || 0} email(s) sent, ${finalRes.failed} failed.`,
            (finalRes.sent || 0) > 0 ? "warning" : "error"
          );
        } else if ((finalRes.pending || 0) > 0) {
          showToast(
            `Queued ${finalRes.pending} personalized email(s) for delivery (${finalRes.sent || 0} sent so far). Check Email History for final status.`,
            "info"
          );
        } else {
          showToast(
            `Email batch delivered to provider: ${finalRes.sent ?? formattedRecipients.length} sent, 0 failed!`,
            "success"
          );
        }

        if (onEmailSent) onEmailSent(finalRes);
        onClose();
      } else {
        showToast(res.message || "Failed to dispatch emails.", "error");
      }
    } catch (err) {
      showToast("An unexpected error occurred while sending emails.", "error");
    } finally {
      setIsSending(false);
    }
  };

  const currentPreviewRecipient = recipientList[previewIndex];
  const { renderedSubject, renderedBody } = getRenderedForRecipient(currentPreviewRecipient);

  const PLACEHOLDER_CHIPS = [
    { key: "student_name", label: "Student Name", desc: "Candidate's full name" },
    { key: "company_name", label: "Company", desc: "Recruiting company" },
    { key: "job_title", label: "Job Title", desc: "Role name" },
    { key: "recruiter_name", label: "Recruiter Name", desc: "Your name" },
    { key: "interview_date", label: "Interview Date", desc: "e.g. Nov 28, 2026" },
    { key: "interview_time", label: "Interview Time", desc: "e.g. 10:30 AM PST" },
    { key: "meeting_link", label: "Meeting Link", desc: "Video call URL" }
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <div style={{
            width: "32px",
            height: "32px",
            borderRadius: "8px",
            background: "rgba(15, 118, 110, 0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--accent-primary)"
          }}>
            <Mail size={16} />
          </div>
          <div>
            <div style={{ fontSize: "1.05rem", fontWeight: 800 }}>Recruiter Email Composer</div>
            <div style={{ fontSize: "0.72rem", color: "var(--text-secondary)", fontWeight: 500 }}>
              Personalized candidate communication with verified placeholders &amp; zero recipient cross-exposure
            </div>
          </div>
        </div>
      }
      maxWidth="820px"
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>

        {/* Email Delivery Config Warning if Resend/SMTP credentials missing */}
        {emailConfigStatus && emailConfigStatus.configured === false && (
          <div style={{
            padding: "0.75rem 1rem",
            borderRadius: "var(--radius-md)",
            background: "rgba(217, 119, 6, 0.1)",
            border: "1px solid rgba(217, 119, 6, 0.35)",
            display: "flex",
            alignItems: "flex-start",
            gap: "0.65rem",
            fontSize: "0.78rem",
            color: "var(--text-primary)"
          }}>
            <AlertCircle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: "2px" }} />
            <div>
              <strong>External Email Delivery Not Configured:</strong> Configure <code>RESEND_API_KEY</code> or SMTP credentials in <code>backend/.env</code> to send real emails to student inboxes. Messages sent now will still appear in the student&apos;s in-app VerifiHire dashboard, while email status will be marked <strong>Not Configured / Failed</strong>.
            </div>
          </div>
        )}
        
        {/* Top Mode Bar & Recipient Count */}
        <div className="flex-between" style={{
          padding: "0.6rem 0.85rem",
          background: "var(--bg-secondary)",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border-neutral)",
          flexWrap: "wrap",
          gap: "0.6rem"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span className="badge badge-emerald" style={{ fontSize: "0.74rem", fontWeight: 700 }}>
              {recipientList.length} Selected Recipient{recipientList.length !== 1 ? "s" : ""}
            </span>
            <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
              Individual separate emails &bull; Private &bull; Idempotent
            </span>
          </div>

          {/* Mode switch: Compose vs Preview */}
          <div style={{ display: "flex", background: "var(--bg-subtle)", padding: "2px", borderRadius: "var(--radius-sm)" }}>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === "compose" ? "btn-primary" : "btn-ghost"}`}
              style={{ fontSize: "0.75rem", height: "28px", padding: "0 0.75rem" }}
              onClick={() => setActiveTab("compose")}
            >
              <Edit3 size={12} /> Compose
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === "preview" ? "btn-primary" : "btn-ghost"}`}
              style={{ fontSize: "0.75rem", height: "28px", padding: "0 0.75rem" }}
              onClick={() => setActiveTab("preview")}
              disabled={recipientList.length === 0}
            >
              <Eye size={12} /> Live Preview
            </button>
          </div>
        </div>

        {/* ── COMPOSE TAB ── */}
        {activeTab === "compose" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            
            {/* Recipient Chips Container + Candidate Picker */}
            <div>
              <div className="flex-between" style={{ marginBottom: "0.35rem", flexWrap: "wrap", gap: "0.5rem" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)" }}>
                  RECIPIENTS ({recipientList.length}):
                </label>
                {availableCandidates && availableCandidates.length > 0 && (
                  <select
                    className="input-control"
                    value={candidatePickId}
                    onChange={e => handleAddCandidate(e.target.value)}
                    style={{ width: "auto", minWidth: "230px", fontSize: "0.74rem", padding: "0.2rem 0.55rem", height: "28px" }}
                  >
                    <option value="">+ Add candidate from applicants…</option>
                    <option value="__ALL__">Select All Applicants ({availableCandidates.length})</option>
                    {availableCandidates.map((c, idx) => (
                      <option key={c.id || c._id || idx} value={String(c.id || c._id || c.studentId)}>
                        {c.studentName || c.name} — {c.jobTitle || "Applicant"} ({c.studentEmail || c.email})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.4rem",
                maxHeight: "95px",
                overflowY: "auto",
                padding: "0.45rem",
                background: "var(--bg-surface)",
                border: "1px solid var(--border-neutral)",
                borderRadius: "var(--radius-md)"
              }}>
                {recipientList.length === 0 ? (
                  <span style={{ fontSize: "0.75rem", color: "var(--accent-danger)", padding: "0.2rem 0.4rem" }}>
                    No candidates selected. Add a candidate above or select applicants from the pipeline.
                  </span>
                ) : (
                  recipientList.map((r, idx) => (
                    <span
                      key={idx}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        background: "var(--bg-secondary)",
                        border: "1px solid var(--border-neutral)",
                        borderRadius: "999px",
                        padding: "0.15rem 0.55rem 0.15rem 0.35rem",
                        fontSize: "0.74rem",
                        color: "var(--text-primary)"
                      }}
                    >
                      <img
                        src={r.studentAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${r.studentName || r.name || idx}`}
                        alt=""
                        style={{ width: "16px", height: "16px", borderRadius: "50%" }}
                      />
                      <strong>{r.studentName || r.name}</strong>
                      <span style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>
                        ({r.studentEmail || r.email})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveRecipient(idx)}
                        style={{
                          background: "none",
                          border: "none",
                          padding: "0",
                          cursor: "pointer",
                          color: "var(--text-muted)",
                          display: "flex",
                          alignItems: "center"
                        }}
                        title="Remove recipient"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Template Selector Row */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "0.75rem", alignItems: "flex-end" }}>
              <div>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", display: "block", marginBottom: "0.35rem" }}>
                  EMAIL TEMPLATE (SELECT TO AUTO-FILL):
                </label>
                <select
                  className="input-control"
                  value={selectedTemplateSlug}
                  onChange={handleSelectTemplate}
                  style={{ fontSize: "0.82rem" }}
                  disabled={isLoadingTemplates}
                >
                  <option value="">Custom Email Content</option>
                  {templates.map(tpl => (
                    <option key={tpl.slug || tpl.id} value={tpl.slug || tpl.id}>
                      {tpl.name} {tpl.is_system ? "(Built-in)" : "(Custom)"}
                    </option>
                  ))}
                </select>
              </div>

              {selectedTemplateSlug && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => { setSelectedTemplateSlug(""); setSubject(""); setMessage(""); }}
                  style={{ height: "36px", fontSize: "0.75rem" }}
                >
                  Clear Template
                </button>
              )}
            </div>

            {/* Scheduling Variables Bar (Shown if template uses date/time/link) */}
            {(message.includes("interview_date") || message.includes("interview_time") || message.includes("meeting_link") || selectedTemplateSlug.includes("interview") || selectedTemplateSlug.includes("scheduling")) && (
              <div style={{
                padding: "0.85rem",
                background: "rgba(15, 118, 110, 0.05)",
                border: "1px dashed var(--accent-primary)",
                borderRadius: "var(--radius-md)",
                display: "flex",
                flexDirection: "column",
                gap: "0.6rem"
              }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--accent-primary)", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <Calendar size={13} /> Interview &amp; Scheduling Parameters
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.6rem" }}>
                  <div>
                    <label style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontWeight: 600, display: "block" }}>
                      Interview Date (e.g. 2026-11-28):
                    </label>
                    <input
                      type="date"
                      className="input-control"
                      value={variables.interview_date}
                      onChange={e => setVariables({ ...variables, interview_date: e.target.value })}
                      style={{ fontSize: "0.78rem", padding: "0.3rem 0.5rem" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontWeight: 600, display: "block" }}>
                      Interview Time (e.g. 10:30 AM PST):
                    </label>
                    <input
                      type="text"
                      className="input-control"
                      placeholder="10:30 AM PST"
                      value={variables.interview_time}
                      onChange={e => setVariables({ ...variables, interview_time: e.target.value })}
                      style={{ fontSize: "0.78rem", padding: "0.3rem 0.5rem" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontWeight: 600, display: "block" }}>
                      Meeting Video Link:
                    </label>
                    <input
                      type="url"
                      className="input-control"
                      placeholder="https://meet.google.com/..."
                      value={variables.meeting_link}
                      onChange={e => setVariables({ ...variables, meeting_link: e.target.value })}
                      style={{ fontSize: "0.78rem", padding: "0.3rem 0.5rem" }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Subject Input */}
            <div>
              <div className="flex-between" style={{ marginBottom: "0.35rem" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)" }}>
                  EMAIL SUBJECT:
                </label>
                <span style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                  Supports placeholders like &#123;&#123;job_title&#125;&#125;
                </span>
              </div>
              <input
                type="text"
                className="input-control"
                placeholder="e.g. Interview Invitation: {{job_title}} at {{company_name}}"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                style={{ fontSize: "0.85rem", fontWeight: 600 }}
              />
            </div>

            {/* Placeholder Insertion Helper Chips */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.35rem" }}>
                <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)" }}>
                  INSERT VERIFIED PLACEHOLDER (CLICK TO INSERT):
                </span>
                <span style={{ fontSize: "0.68rem", color: "var(--accent-primary)", display: "flex", alignItems: "center", gap: "0.2rem" }}>
                  <Sparkles size={10} /> Auto-populated from database
                </span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                {PLACEHOLDER_CHIPS.map(chip => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => handleInsertPlaceholder(chip.key)}
                    className="btn btn-secondary btn-sm"
                    style={{
                      fontSize: "0.68rem",
                      padding: "0.15rem 0.5rem",
                      background: "var(--bg-secondary)",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-neutral)"
                    }}
                    title={chip.desc}
                  >
                    + &#123;&#123;{chip.key}&#125;&#125;
                  </button>
                ))}
              </div>
            </div>

            {/* Message Body Editor */}
            <div>
              <div className="flex-between" style={{ marginBottom: "0.35rem" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)" }}>
                  EMAIL BODY (RICH PLAIN/HTML):
                </label>
                <span style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                  {message.length} characters
                </span>
              </div>
              <textarea
                ref={messageTextareaRef}
                className="input-control"
                rows={9}
                placeholder="Dear {{student_name}},&#10;&#10;We are pleased to inform you that..."
                value={message}
                onChange={e => setMessage(e.target.value)}
                style={{
                  fontSize: "0.82rem",
                  lineHeight: "1.6",
                  fontFamily: "inherit",
                  resize: "vertical"
                }}
              />
            </div>

            {/* Attachment Section */}
            <div style={{
              padding: "0.75rem 0.95rem",
              background: "var(--bg-secondary)",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-neutral)"
            }}>
              <div className="flex-between">
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Paperclip size={14} color="var(--text-muted)" />
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-primary)" }}>
                    Optional Attachment
                  </span>
                  <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                    (PDF, DOCX, TXT, Images &bull; Max 5MB)
                  </span>
                </div>

                {!attachment ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                    style={{ fontSize: "0.72rem", padding: "0.2rem 0.65rem" }}
                  >
                    + Choose File
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleRemoveAttachment}
                    style={{ fontSize: "0.72rem", color: "var(--accent-danger)" }}
                  >
                    Remove File
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                style={{ display: "none" }}
                onChange={handleFileChange}
                accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg"
              />

              {attachment && (
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  marginTop: "0.5rem",
                  padding: "0.4rem 0.6rem",
                  background: "var(--bg-surface)",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border-neutral)",
                  fontSize: "0.74rem"
                }}>
                  <FileText size={14} color="var(--accent-primary)" />
                  <span style={{ fontWeight: 600 }}>{attachment.filename}</span>
                  <span style={{ color: "var(--text-muted)" }}>
                    ({(attachment.size / 1024).toFixed(1)} KB)
                  </span>
                  <span className="badge badge-emerald" style={{ fontSize: "0.65rem", marginLeft: "auto" }}>
                    ✓ Validated
                  </span>
                </div>
              )}

              {attachmentError && (
                <div style={{ fontSize: "0.72rem", color: "var(--accent-danger)", marginTop: "0.35rem" }}>
                  ⚠️ {attachmentError}
                </div>
              )}
            </div>

          </div>
        ) : (
          /* ── PREVIEW TAB ── */
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            
            {/* Recipient preview selector */}
            {recipientList.length > 1 && (
              <div className="flex-between" style={{
                padding: "0.5rem 0.85rem",
                background: "var(--bg-secondary)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-neutral)"
              }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 600 }}>
                  Previewing Candidate {previewIndex + 1} of {recipientList.length}:
                </span>
                <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                  <select
                    className="input-control"
                    value={previewIndex}
                    onChange={e => setPreviewIndex(Number(e.target.value))}
                    style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem", height: "28px" }}
                  >
                    {recipientList.map((r, i) => (
                      <option key={i} value={i}>
                        {r.studentName || r.name} ({r.studentEmail || r.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Email Preview Shell */}
            <div style={{
              background: "#ffffff",
              color: "#1e293b",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              boxShadow: "0 4px 6px -1px rgba(0,0,0,0.06)"
            }}>
              {/* Fake Email Header */}
              <div style={{
                background: "#0f172a",
                padding: "1rem 1.4rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <div>
                  <span style={{ color: "#ffffff", fontWeight: 800, fontSize: "0.95rem" }}>Smart Hiring</span>
                  <span style={{
                    marginLeft: "0.5rem",
                    background: "#0d9488",
                    color: "#ffffff",
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    padding: "2px 6px",
                    borderRadius: "4px"
                  }}>AI PLATFORM</span>
                </div>
                <span style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                  Candidate View Preview
                </span>
              </div>

              {/* Envelope Metadata */}
              <div style={{ padding: "1rem 1.4rem", borderBottom: "1px solid #f1f5f9", background: "#f8fafc", fontSize: "0.78rem" }}>
                <div style={{ marginBottom: "0.25rem" }}>
                  <strong style={{ color: "#475569" }}>From:</strong> {currentUser?.name || "Recruiter"} &lt;{currentUser?.company || "Company"} Recruiting&gt;
                </div>
                <div style={{ marginBottom: "0.25rem" }}>
                  <strong style={{ color: "#475569" }}>To:</strong> {currentPreviewRecipient?.studentName || currentPreviewRecipient?.name || "Student"} &lt;{currentPreviewRecipient?.studentEmail || currentPreviewRecipient?.email}&gt;
                </div>
                <div>
                  <strong style={{ color: "#475569" }}>Subject:</strong> <span style={{ fontWeight: 700, color: "#0f172a" }}>{renderedSubject}</span>
                </div>
              </div>

              {/* Rendered Body */}
              <div style={{ padding: "1.75rem 1.4rem", lineHeight: "1.7", fontSize: "0.85rem", whiteSpace: "pre-wrap", color: "#334155" }}>
                {renderedBody}
              </div>

              {/* Attachment Preview Chip */}
              {attachment && (
                <div style={{ margin: "0 1.4rem 1.2rem", padding: "0.6rem 0.85rem", background: "#f1f5f9", borderRadius: "6px", display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.75rem" }}>
                  <Paperclip size={13} color="#0f766e" />
                  <strong>Attachment:</strong> {attachment.filename} ({(attachment.size / 1024).toFixed(1)} KB)
                </div>
              )}

              {/* Fake Email Footer */}
              <div style={{
                padding: "0.85rem 1.4rem",
                background: "#f8fafc",
                borderTop: "1px solid #e2e8f0",
                fontSize: "0.7rem",
                color: "#94a3b8",
                textAlign: "center"
              }}>
                Smart Hiring Platform &bull; Individual Recruiter Notification &bull; Unsubscribe / Opt-Out Available
              </div>
            </div>

          </div>
        )}

        {/* ── FOOTER ACTIONS ── */}
        <div className="flex-between" style={{
          paddingTop: "0.85rem",
          borderTop: "1px solid var(--border-neutral)",
          flexWrap: "wrap",
          gap: "0.75rem"
        }}>
          {/* Left actions: Test email & Close */}
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={isSending}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleSendTest}
              disabled={isSendingTest || isSending}
              title="Send a sample copy to your own email address"
            >
              {isSendingTest ? (
                <><Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> Sending Test…</>
              ) : (
                <><Send size={12} /> Send Test to Me</>
              )}
            </button>
          </div>

          {/* Right action: Send to candidates with confirmation */}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (validateBeforeSend()) {
                setShowConfirmModal(true);
              }
            }}
            disabled={isSending || recipientList.length === 0}
            style={{ fontWeight: 700 }}
          >
            {isSending ? (
              <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Dispatching…</>
            ) : (
              <><Send size={14} /> Send to {recipientList.length} Candidate{recipientList.length !== 1 ? "s" : ""}</>
            )}
          </button>
        </div>

      </div>

      {/* ── CONFIRMATION MODAL ── */}
      {showConfirmModal && (
        <Modal
          isOpen={showConfirmModal}
          onClose={() => setShowConfirmModal(false)}
          title="Confirm Candidate Email Dispatch"
          maxWidth="460px"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
              <div style={{
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                background: "rgba(15, 118, 110, 0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--accent-primary)",
                flexShrink: 0
              }}>
                <Send size={18} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 750, color: "var(--text-primary)" }}>
                  Ready to send {recipientList.length} individual email{recipientList.length !== 1 ? "s" : ""}?
                </h4>
                <p style={{ margin: "0.35rem 0 0", fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                  Each student will receive a personalized message with resolved tokens. <strong>Students will not see each other's email addresses.</strong>
                </p>
              </div>
            </div>

            <div className="card" style={{ padding: "0.75rem", fontSize: "0.78rem", background: "var(--bg-secondary)" }}>
              <div style={{ marginBottom: "0.3rem" }}>
                <strong>Subject:</strong> {renderedSubject}
              </div>
              <div style={{ color: "var(--text-muted)" }}>
                <strong>Recipients:</strong> {recipientList.length} student(s) selected
              </div>
              {attachment && (
                <div style={{ color: "var(--accent-primary)", marginTop: "0.3rem" }}>
                  📎 Attachment included: {attachment.filename}
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowConfirmModal(false)}
              >
                Go Back &amp; Edit
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleConfirmSend}
                disabled={isSending}
              >
                Confirm &amp; Dispatch Emails
              </button>
            </div>
          </div>
        </Modal>
      )}
    </Modal>
  );
}
