import React, { useState } from "react";
import {
  X, Bell, Send, Sparkles, Building2, Users, AlertCircle, CheckCircle2
} from "lucide-react";

export function CampusAnnouncementModal({
  isOpen,
  onClose,
  onPublish
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("Placement Drive Alert");
  const [targetDept, setTargetDept] = useState("All Departments");
  const [message, setMessage] = useState("");
  const [triggerN8n, setTriggerN8n] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    const newAnnouncement = {
      id: `ann_${Date.now()}`,
      title: title.trim(),
      type,
      targetDept,
      message: message.trim(),
      timestamp: "Just now",
      n8nTriggered: triggerN8n
    };

    if (onPublish) {
      onPublish(newAnnouncement);
    }
    onClose();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "1rem"
      }}
      onClick={onClose}
    >
      <div
        className="panel"
        style={{
          width: "100%",
          maxWidth: "600px",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--shadow-xl)",
          background: "var(--bg-surface)",
          display: "flex",
          flexDirection: "column"
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: "1.5rem 1.75rem",
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--bg-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "var(--radius-sm)",
                background: "var(--accent-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--border-subtle)"
              }}
            >
              <Bell size={20} color="var(--accent-primary)" />
            </div>
            <div>
              <h3 style={{ fontSize: "1.15rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>
                Broadcast Campus Announcement
              </h3>
              <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", margin: "0.2rem 0 0" }}>
                Dispatch real-time recruitment notices directly to student dashboards & email via n8n.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              padding: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: "1.5rem 1.75rem", display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <div>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
              ANNOUNCEMENT TITLE / SUBJECT
            </label>
            <input
              className="input-control"
              placeholder="e.g. Stripe Fall 2026 On-Campus Drive Registration Open"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
                ANNOUNCEMENT CATEGORY
              </label>
              <select
                className="input-control"
                value={type}
                onChange={e => setType(e.target.value)}
              >
                <option value="Placement Drive Alert">Placement Drive Alert</option>
                <option value="Shortlist Result">Shortlist Results Notice</option>
                <option value="Resume Verification">Resume Verification Reminder</option>
                <option value="Policy & Guidelines">TPO Recruitment Policy</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
                TARGET AUDIENCE / BRANCH
              </label>
              <select
                className="input-control"
                value={targetDept}
                onChange={e => setTargetDept(e.target.value)}
              >
                <option value="All Departments">All Departments (Campus-wide)</option>
                <option value="Computer Science">Computer Science & Engineering</option>
                <option value="Data Science & AI">Data Science & AI</option>
                <option value="Electrical Engineering">Electrical & Electronics</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
              MESSAGE CONTENT
            </label>
            <textarea
              className="input-control"
              placeholder="Write the full announcement briefing for students..."
              rows={4}
              value={message}
              onChange={e => setMessage(e.target.value)}
              required
              style={{ resize: "vertical" }}
            />
          </div>

          {/* n8n toggle */}
          <div
            style={{
              padding: "0.85rem 1rem",
              borderRadius: "var(--radius-md)",
              background: "var(--bg-primary)",
              border: "1px solid var(--border-subtle)",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              cursor: "pointer"
            }}
            onClick={() => setTriggerN8n(!triggerN8n)}
          >
            <input
              type="checkbox"
              checked={triggerN8n}
              onChange={e => setTriggerN8n(e.target.checked)}
              style={{ width: "16px", height: "16px", accentColor: "var(--accent-primary)", cursor: "pointer" }}
            />
            <div style={{ flex: 1, fontSize: "0.8rem" }}>
              <strong style={{ color: "var(--text-primary)" }}>Broadcast via n8n Automation Engine</strong>
              <div style={{ color: "var(--text-secondary)", fontSize: "0.74rem" }}>
                Auto-dispatches push notification and email digest to eligible students in the target branch.
              </div>
            </div>
            <Sparkles size={16} color="var(--accent-primary)" />
          </div>

          {/* Actions */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Send size={14} /> Publish & Broadcast
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
