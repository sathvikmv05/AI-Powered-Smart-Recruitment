import React, { useState, useEffect, useMemo } from "react";
import { Modal } from "../common/Modal";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { recruitersAPI } from "../../services/api";
import {
  Mail, Send, Search, Filter, RefreshCw, CheckCircle2,
  XCircle, Clock, AlertCircle, Eye, RotateCw, Plus, Edit2,
  Trash2, FileText, Check, Sparkles, Calendar, Paperclip,
  TrendingUp, Users, ChevronRight, Loader2
} from "lucide-react";

export function EmailHistoryView({ onOpenComposer, activeJob = null }) {
  const { currentUser, authMode } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState("history"); // "history" | "templates"
  const [emails, setEmails] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    delivered: 0,
    failed: 0,
    pending: 0,
    bounced: 0
  });
  const [isLoading, setIsLoading] = useState(false);
  const [emailConfig, setEmailConfig] = useState({ configured: true, provider: "auto", message: "" });

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");
  const [jobFilter, setJobFilter] = useState(activeJob?.id || "All");

  // Selected email for detail view modal
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [retryingId, setRetryingId] = useState(null);

  // Template management
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateForPreview, setSelectedTemplateForPreview] = useState(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [templateFormData, setTemplateFormData] = useState({
    name: "",
    category: "General",
    subject: "",
    body: ""
  });

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== "All") params.status = statusFilter;
      if (dateFilter !== "All") params.date = dateFilter;
      if (jobFilter !== "All") params.jobId = jobFilter;

      const res = await recruitersAPI.getEmailHistory(params);
      if (res.success) {
        setEmails(res.emails || []);
        if (res.stats) setStats(res.stats);
        if (typeof res.email_configured === "boolean") {
          setEmailConfig({
            configured: res.email_configured,
            provider: res.active_provider || "not_configured",
            message: res.configuration_message || ""
          });
        }
      } else if (authMode !== "server") {
        // Fallback demo emails only in demo persona mode
        setupDemoFallback();
      } else {
        setEmails([]);
      }
    } catch (err) {
      if (authMode !== "server") {
        setupDemoFallback();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const setupDemoFallback = () => {
    const demo = [
      {
        id: "demo_em_1",
        recipient_name: "Alex Rivera",
        recipient_email: "alex.rivera@berkeley.edu",
        job_title: "AI Fullstack Engineer",
        company: currentUser?.company || "Stripe",
        subject: "Interview Invitation: AI Fullstack Engineer at Stripe",
        body_text: "Hi Alex,\n\nWe were impressed by your background and credentials, and we would like to invite you for an interview round.",
        template_slug: "interview_invitation",
        sent_timestamp: "2026-11-23 10:15:00",
        delivery_status: "delivered",
        provider: "resend",
        provider_message_id: "res_msg_9841284"
      },
      {
        id: "demo_em_2",
        recipient_name: "Elena Rostova",
        recipient_email: "elena.rostova@stanford.edu",
        job_title: "Cloud Data Platform Engineer",
        company: currentUser?.company || "Stripe",
        subject: "Great news: You've been shortlisted for Cloud Data Platform Engineer!",
        body_text: "Hi Elena,\n\nCongratulations! Your application has been reviewed and shortlisted by our hiring team.",
        template_slug: "shortlisted_notification",
        sent_timestamp: "2026-11-23 09:30:00",
        delivery_status: "sent",
        provider: "simulated",
        provider_message_id: "sim_179337482"
      },
      {
        id: "demo_em_3",
        recipient_name: "Marcus Vance",
        recipient_email: "marcus.vance@invalid-mail.org",
        job_title: "AI Fullstack Engineer",
        company: currentUser?.company || "Stripe",
        subject: "Coding Assessment: AI Fullstack Engineer",
        body_text: "Hi Marcus,\n\nPlease find your technical coding assessment link.",
        template_slug: "coding_assessment_invitation",
        sent_timestamp: "2026-11-22 16:45:00",
        delivery_status: "failed",
        provider: "simulated",
        error_details: "Invalid recipient mailbox syntax or bounce rejection."
      }
    ];
    setEmails(demo);
    setStats({
      total: 3,
      sent: 2,
      delivered: 1,
      failed: 1,
      pending: 0,
      bounced: 0
    });
  };

  const loadTemplates = async () => {
    try {
      const res = await recruitersAPI.getEmailTemplates();
      if (res.success && res.templates) {
        setTemplates(res.templates);
      }
    } catch (err) {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
    loadTemplates();
  }, [search, statusFilter, dateFilter, jobFilter]);

  // Handle retry eligible failed email
  const handleRetryEmail = async (emailId) => {
    setRetryingId(emailId);
    try {
      const res = await recruitersAPI.retryEmail(emailId);
      if (res.success) {
        showToast("Email re-dispatched successfully!", "success");
        loadHistory();
      } else {
        showToast(res.message || "Failed to retry email dispatch.", "error");
      }
    } catch (err) {
      showToast("Error executing email retry.", "error");
    } finally {
      setRetryingId(null);
    }
  };

  // Template CRUD actions
  const handleOpenCreateTemplate = () => {
    setEditingTemplate(null);
    setTemplateFormData({
      name: "",
      category: "Custom",
      subject: "",
      body: ""
    });
    setIsTemplateModalOpen(true);
  };

  const handleOpenEditTemplate = (tpl) => {
    setEditingTemplate(tpl);
    setTemplateFormData({
      name: tpl.name || "",
      category: tpl.category || "Custom",
      subject: tpl.subject || "",
      body: tpl.body || ""
    });
    setIsTemplateModalOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!templateFormData.name.trim() || !templateFormData.subject.trim() || !templateFormData.body.trim()) {
      showToast("Template name, subject, and body are required.", "warning");
      return;
    }

    try {
      if (editingTemplate) {
        const res = await recruitersAPI.updateEmailTemplate(editingTemplate.id, templateFormData);
        if (res.success) {
          showToast("Template updated successfully!", "success");
          setIsTemplateModalOpen(false);
          loadTemplates();
        } else {
          showToast(res.message || "Failed to update template.", "error");
        }
      } else {
        const res = await recruitersAPI.createEmailTemplate(templateFormData);
        if (res.success) {
          showToast("Custom template created successfully!", "success");
          setIsTemplateModalOpen(false);
          loadTemplates();
        } else {
          showToast(res.message || "Failed to create template.", "error");
        }
      }
    } catch (err) {
      showToast("Error saving email template.", "error");
    }
  };

  const handleDeleteTemplate = async (templateId) => {
    if (!window.confirm("Are you sure you want to delete this custom template?")) return;
    try {
      const res = await recruitersAPI.deleteEmailTemplate(templateId);
      if (res.success) {
        showToast("Template deleted.", "info");
        loadTemplates();
      } else {
        showToast(res.message || "Cannot delete template.", "error");
      }
    } catch (err) {
      showToast("Error deleting template.", "error");
    }
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case "delivered":
        return <span className="badge badge-emerald" style={{ fontSize: "0.72rem" }}>✓ Delivered</span>;
      case "sent":
        return <span className="badge badge-cyan" style={{ fontSize: "0.72rem" }}>Sent (Provider Accepted)</span>;
      case "simulated":
        return <span className="badge badge-warning" style={{ fontSize: "0.72rem" }}>Simulated (Not Delivered)</span>;
      case "not_configured":
        return <span className="badge badge-danger" style={{ fontSize: "0.72rem" }}>⚠ Not Configured</span>;
      case "pending":
        return <span className="badge badge-warning" style={{ fontSize: "0.72rem" }}>Pending</span>;
      case "failed":
        return <span className="badge badge-danger" style={{ fontSize: "0.72rem" }}>✕ Failed</span>;
      case "bounced":
        return <span className="badge badge-danger" style={{ fontSize: "0.72rem" }}>Bounced</span>;
      case "suppressed_preference":
        return <span className="badge badge-neutral" style={{ fontSize: "0.72rem" }}>Opt-out Suppressed</span>;
      default:
        return <span className="badge badge-neutral" style={{ fontSize: "0.72rem" }}>{status}</span>;
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {/* Header & Main Actions */}
      <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ fontSize: "1.45rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>
            Candidate Email Communication Center
          </h2>
          <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.25rem", margin: 0 }}>
            Unified transactional email dispatch, audit tracking, verified placeholders, and delivery metrics.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          {/* Tab Selector */}
          <div style={{ display: "flex", background: "var(--bg-secondary)", padding: "3px", borderRadius: "var(--radius-md)", border: "1px solid var(--border-neutral)" }}>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === "history" ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setActiveTab("history")}
              style={{ height: "32px", fontSize: "0.78rem" }}
            >
              <Clock size={13} /> Email History
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === "templates" ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setActiveTab("templates")}
              style={{ height: "32px", fontSize: "0.78rem" }}
            >
              <FileText size={13} /> Email Templates ({templates.length || 8})
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onOpenComposer && onOpenComposer([])}
            style={{ height: "36px", fontWeight: 700 }}
          >
            <Plus size={14} /> Compose New Email
          </button>
        </div>
      </div>

      {/* Provider Configuration Warning Banner */}
      {authMode === "server" && emailConfig.configured === false && (
        <div style={{
          padding: "0.85rem 1.1rem",
          borderRadius: "var(--radius-md)",
          background: "rgba(220, 38, 38, 0.08)",
          border: "1px solid rgba(220, 38, 38, 0.3)",
          display: "flex",
          alignItems: "flex-start",
          gap: "0.75rem",
          fontSize: "0.82rem",
          color: "var(--text-primary)"
        }}>
          <AlertCircle size={18} color="#dc2626" style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong>External Email Delivery Not Configured:</strong> {emailConfig.message || "Set RESEND_API_KEY or SMTP credentials in backend/.env."} Messages sent to candidates are saved to their Student Dashboard in-app inbox, while email delivery is recorded as <strong>Not Configured / Failed</strong> until credentials are added.
          </div>
        </div>
      )}

      {/* Metric Cards (Requirement 6) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem" }}>
        {[
          { label: "Total Sent", value: stats.sent + stats.delivered, icon: Send, color: "var(--accent-primary)", sub: "Provider accepted" },
          { label: "Delivered", value: stats.delivered, icon: CheckCircle2, color: "#16a34a", sub: "Webhook confirmed" },
          { label: "Pending", value: stats.pending, icon: Clock, color: "#d97706", sub: "In dispatch queue" },
          { label: "Failed", value: stats.failed, icon: XCircle, color: "#dc2626", sub: "Eligible for retry" },
          { label: "Bounced", value: stats.bounced, icon: AlertCircle, color: "#6b7280", sub: "Rejected by recipient" },
        ].map((m, idx) => (
          <div key={idx} className="panel" style={{ padding: "1.15rem 1.25rem" }}>
            <div className="flex-between">
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>
                {m.label}
              </span>
              <m.icon size={16} color={m.color} />
            </div>
            <div style={{ fontSize: "1.85rem", fontWeight: 900, color: m.color, marginTop: "0.35rem" }}>
              {m.value}
            </div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
              {m.sub}
            </div>
          </div>
        ))}
      </div>

      {/* ── TAB 1: EMAIL HISTORY ── */}
      {activeTab === "history" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
          
          {/* Filter Bar */}
          <div className="panel" style={{ padding: "1rem 1.25rem" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem", alignItems: "center" }}>
              
              {/* Search */}
              <div style={{ position: "relative", flex: 2, minWidth: "220px" }}>
                <input
                  type="text"
                  className="input-control"
                  placeholder="Search by student name, email, or subject…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ paddingLeft: "2.2rem", height: "36px", fontSize: "0.82rem" }}
                />
                <Search size={14} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              </div>

              {/* Status Filter */}
              <div style={{ flex: 1, minWidth: "140px" }}>
                <select
                  className="input-control"
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  style={{ height: "36px", fontSize: "0.8rem" }}
                >
                  <option value="All">All Delivery Statuses</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Sent">Sent</option>
                  <option value="Pending">Pending</option>
                  <option value="Failed">Failed</option>
                  <option value="not_configured">Not Configured</option>
                  <option value="Bounced">Bounced</option>
                  <option value="suppressed_preference">Opt-out Suppressed</option>
                </select>
              </div>

              {/* Date Filter */}
              <div style={{ flex: 1, minWidth: "130px" }}>
                <select
                  className="input-control"
                  value={dateFilter}
                  onChange={e => setDateFilter(e.target.value)}
                  style={{ height: "36px", fontSize: "0.8rem" }}
                >
                  <option value="All">All Time</option>
                  <option value="today">Today (24h)</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                </select>
              </div>

              {/* Refresh button */}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={loadHistory}
                disabled={isLoading}
                style={{ height: "36px", padding: "0 0.85rem" }}
                title="Refresh log"
              >
                <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} /> Refresh
              </button>
            </div>
          </div>

          {/* Email History Table */}
          <div className="table-container panel" style={{ overflow: "hidden", borderRadius: "var(--radius-lg)" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Recipient Candidate</th>
                  <th>Requisition</th>
                  <th>Subject &amp; Message Preview</th>
                  <th>Template</th>
                  <th>Delivery Status</th>
                  <th>Timestamp</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>
                      <Loader2 size={30} style={{ animation: "spin 1s linear infinite", margin: "0 auto 0.5rem" }} />
                      Loading email communication history…
                    </td>
                  </tr>
                ) : emails.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>
                      <Mail size={32} style={{ margin: "0 auto 0.5rem", opacity: 0.4 }} />
                      <div>No emails found matching the selected filter criteria.</div>
                    </td>
                  </tr>
                ) : (
                  emails.map(em => (
                    <tr key={em.id || em._id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${em.recipient_name || em.recipient_email}`}
                            alt=""
                            style={{ width: "32px", height: "32px", borderRadius: "50%", border: "1px solid var(--border-neutral)" }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "0.85rem" }}>
                              {em.recipient_name || "Candidate"}
                            </div>
                            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                              {em.recipient_email}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 600, fontSize: "0.82rem" }}>
                          {em.job_title || "Engineering Role"}
                        </div>
                        <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                          {em.company}
                        </div>
                      </td>

                      <td style={{ maxWidth: "260px" }}>
                        <div style={{ fontWeight: 700, fontSize: "0.82rem", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {em.subject}
                        </div>
                        <div style={{ fontSize: "0.72rem", color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {em.body_text}
                        </div>
                      </td>

                      <td>
                        <span className="badge badge-neutral" style={{ fontSize: "0.68rem" }}>
                          {em.template_slug || "Custom"}
                        </span>
                        {em.has_attachments && (
                          <span style={{ fontSize: "0.68rem", color: "var(--accent-primary)", marginLeft: "4px" }}>
                            📎
                          </span>
                        )}
                      </td>

                      <td>
                        {getStatusBadge(em.delivery_status)}
                        {em.provider && (
                          <div style={{ fontSize: "0.66rem", color: "var(--text-muted)", marginTop: "2px" }}>
                            via {em.provider.toUpperCase()}
                          </div>
                        )}
                      </td>

                      <td style={{ fontSize: "0.75rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                        {em.sent_timestamp}
                      </td>

                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "0.4rem" }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: "0.72rem", padding: "0.2rem 0.6rem" }}
                            onClick={() => setSelectedEmail(em)}
                          >
                            <Eye size={12} /> View
                          </button>

                          {["failed", "bounced", "not_configured"].includes((em.delivery_status || "").toLowerCase()) && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              style={{ fontSize: "0.72rem", padding: "0.2rem 0.6rem" }}
                              onClick={() => handleRetryEmail(em.id)}
                              disabled={retryingId === em.id}
                            >
                              {retryingId === em.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <RotateCw size={12} />
                              )} Retry
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* ── TAB 2: EMAIL TEMPLATES ── */}
      {activeTab === "templates" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
          
          <div className="flex-between">
            <div>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, margin: 0 }}>
                Reusable Recruitment Email Templates
              </h3>
              <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.2rem", margin: 0 }}>
                Pre-configured templates for 8 recruitment milestones with database placeholder substitution.
              </p>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleOpenCreateTemplate}
            >
              <Plus size={13} /> Create Custom Template
            </button>
          </div>

          {/* Templates Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.2rem" }}>
            {templates.map(tpl => (
              <div
                key={tpl.slug || tpl.id}
                className="card"
                style={{
                  padding: "1.25rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.85rem",
                  borderTop: tpl.is_system ? "3px solid var(--accent-primary)" : "3px solid #16a34a"
                }}
              >
                <div className="flex-between">
                  <span className="badge badge-neutral" style={{ fontSize: "0.68rem" }}>
                    {tpl.category || "General"}
                  </span>
                  <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600 }}>
                    {tpl.is_system ? "System Built-in" : "Custom"}
                  </span>
                </div>

                <div>
                  <h4 style={{ margin: "0 0 0.35rem", fontSize: "0.95rem", fontWeight: 800, color: "var(--text-primary)" }}>
                    {tpl.name}
                  </h4>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontWeight: 600, marginBottom: "0.4rem" }}>
                    Subject: {tpl.subject}
                  </div>
                  <p style={{
                    fontSize: "0.75rem",
                    color: "var(--text-muted)",
                    lineHeight: 1.5,
                    display: "-webkit-box",
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                    margin: 0
                  }}>
                    {tpl.body}
                  </p>
                </div>

                <div style={{ display: "flex", gap: "0.4rem", marginTop: "auto", paddingTop: "0.65rem", borderTop: "1px solid var(--border-neutral)" }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1, fontSize: "0.72rem" }}
                    onClick={() => setSelectedTemplateForPreview(tpl)}
                  >
                    <Eye size={12} /> Preview
                  </button>

                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1, fontSize: "0.72rem" }}
                    onClick={() => onOpenComposer && onOpenComposer([])}
                  >
                    <Send size={12} /> Use in Composer
                  </button>

                  {!tpl.is_system && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleOpenEditTemplate(tpl)}
                      title="Edit template"
                    >
                      <Edit2 size={12} />
                    </button>
                  )}
                  {!tpl.is_system && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDeleteTemplate(tpl.id)}
                      title="Delete template"
                      style={{ color: "var(--accent-danger)" }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* ── EMAIL DETAIL MODAL ── */}
      {selectedEmail && (
        <Modal
          isOpen={!!selectedEmail}
          onClose={() => setSelectedEmail(null)}
          title="Email Message Details & Delivery Telemetry"
          maxWidth="680px"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            
            {/* Metadata Bar */}
            <div className="panel" style={{ padding: "0.85rem 1rem", background: "var(--bg-secondary)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem", fontSize: "0.78rem" }}>
                <div>
                  <span style={{ color: "var(--text-muted)" }}>Recipient:</span>
                  <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{selectedEmail.recipient_name}</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>{selectedEmail.recipient_email}</div>
                </div>

                <div>
                  <span style={{ color: "var(--text-muted)" }}>Delivery Status:</span>
                  <div style={{ marginTop: "2px" }}>{getStatusBadge(selectedEmail.delivery_status)}</div>
                </div>

                <div>
                  <span style={{ color: "var(--text-muted)" }}>Dispatched Via:</span>
                  <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                    {selectedEmail.provider ? selectedEmail.provider.toUpperCase() : "Simulated"}
                  </div>
                  <div style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                    ID: {selectedEmail.provider_message_id || "N/A"}
                  </div>
                </div>

                <div>
                  <span style={{ color: "var(--text-muted)" }}>Sent Timestamp:</span>
                  <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{selectedEmail.sent_timestamp}</div>
                </div>
              </div>

              {selectedEmail.error_details && (
                <div style={{ marginTop: "0.75rem", padding: "0.5rem 0.75rem", background: "#fee2e2", borderRadius: "6px", color: "#b91c1c", fontSize: "0.75rem" }}>
                  <strong>Error Telemetry:</strong> {selectedEmail.error_details}
                </div>
              )}
            </div>

            {/* Subject */}
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)" }}>SUBJECT:</span>
              <div className="card" style={{ padding: "0.75rem", fontWeight: 700, fontSize: "0.88rem", marginTop: "0.25rem", color: "var(--text-primary)" }}>
                {selectedEmail.subject}
              </div>
            </div>

            {/* Body */}
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)" }}>FULL MESSAGE CONTENT:</span>
              <div className="card" style={{ padding: "1rem", whiteSpace: "pre-wrap", fontSize: "0.82rem", lineHeight: 1.6, marginTop: "0.25rem", color: "var(--text-secondary)" }}>
                {selectedEmail.body_text}
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
              {(selectedEmail.delivery_status === "failed" || selectedEmail.delivery_status === "bounced") && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    handleRetryEmail(selectedEmail.id);
                    setSelectedEmail(null);
                  }}
                >
                  <RotateCw size={12} /> Retry Dispatch Now
                </button>
              )}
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

      {/* ── TEMPLATE PREVIEW MODAL ── */}
      {selectedTemplateForPreview && (
        <Modal
          isOpen={!!selectedTemplateForPreview}
          onClose={() => setSelectedTemplateForPreview(null)}
          title={`Template: ${selectedTemplateForPreview.name}`}
          maxWidth="620px"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              <strong>Category:</strong> {selectedTemplateForPreview.category} &bull; {selectedTemplateForPreview.description}
            </div>

            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)" }}>Subject Template:</span>
              <div className="card" style={{ padding: "0.65rem", fontWeight: 700, fontSize: "0.85rem", marginTop: "0.25rem" }}>
                {selectedTemplateForPreview.subject}
              </div>
            </div>

            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)" }}>Body Template (with Placeholders):</span>
              <div className="card" style={{ padding: "0.85rem", whiteSpace: "pre-wrap", fontSize: "0.82rem", lineHeight: 1.6, marginTop: "0.25rem", color: "var(--text-secondary)" }}>
                {selectedTemplateForPreview.body}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedTemplateForPreview(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setSelectedTemplateForPreview(null);
                  if (onOpenComposer) onOpenComposer([]);
                }}
              >
                <Send size={12} /> Open in Composer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── CREATE / EDIT TEMPLATE MODAL ── */}
      {isTemplateModalOpen && (
        <Modal
          isOpen={isTemplateModalOpen}
          onClose={() => setIsTemplateModalOpen(false)}
          title={editingTemplate ? "Edit Custom Email Template" : "Create New Custom Email Template"}
          maxWidth="640px"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "0.75rem" }}>
              <div>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>
                  TEMPLATE NAME:
                </label>
                <input
                  type="text"
                  className="input-control"
                  placeholder="e.g. Executive Interview Briefing"
                  value={templateFormData.name}
                  onChange={e => setTemplateFormData({ ...templateFormData, name: e.target.value })}
                />
              </div>

              <div>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>
                  CATEGORY:
                </label>
                <select
                  className="input-control"
                  value={templateFormData.category}
                  onChange={e => setTemplateFormData({ ...templateFormData, category: e.target.value })}
                >
                  <option value="Interview">Interview</option>
                  <option value="Status">Status</option>
                  <option value="Assessment">Assessment</option>
                  <option value="Opportunity">Opportunity</option>
                  <option value="Follow-up">Follow-up</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>
                SUBJECT LINE:
              </label>
              <input
                type="text"
                className="input-control"
                placeholder="e.g. Next Steps: {{job_title}} at {{company_name}}"
                value={templateFormData.subject}
                onChange={e => setTemplateFormData({ ...templateFormData, subject: e.target.value })}
              />
            </div>

            <div>
              <div className="flex-between" style={{ marginBottom: "0.25rem" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)" }}>
                  TEMPLATE BODY:
                </label>
                <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                  Use &#123;&#123;student_name&#125;&#125;, &#123;&#123;company_name&#125;&#125;, etc.
                </span>
              </div>
              <textarea
                className="input-control"
                rows={8}
                placeholder="Hi {{student_name}},&#10;&#10;We wanted to reach out regarding {{job_title}}..."
                value={templateFormData.body}
                onChange={e => setTemplateFormData({ ...templateFormData, body: e.target.value })}
                style={{ fontSize: "0.82rem", lineHeight: 1.6 }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsTemplateModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSaveTemplate}
              >
                Save Template
              </button>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
}
