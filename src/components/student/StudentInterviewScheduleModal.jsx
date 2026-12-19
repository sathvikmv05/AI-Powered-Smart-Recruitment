import React from "react";
import {
  X, Calendar, Clock, Video, User, Briefcase, Sparkles,
  ExternalLink, CheckCircle2, Shield, BookOpen, AlertCircle
} from "lucide-react";

export function StudentInterviewScheduleModal({
  isOpen,
  onClose,
  interview
}) {
  if (!isOpen || !interview) return null;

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
          border: "1px solid var(--border-subtle)",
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
            padding: "1.25rem 1.5rem",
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
                borderRadius: "var(--radius-md)",
                background: "var(--accent-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--border-subtle)"
              }}
            >
              <Calendar size={20} color="var(--accent-primary)" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>
                  {interview.type || "Technical Interview"}
                </h3>
                <span className="badge badge-emerald" style={{ fontSize: "0.7rem" }}>
                  {interview.status || "Confirmed"}
                </span>
              </div>
              <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", margin: "0.2rem 0 0" }}>
                {interview.jobTitle} · <strong style={{ color: "var(--text-primary)" }}>{interview.company}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "1px solid var(--border-subtle)",
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "var(--text-muted)",
              transition: "all 0.2s"
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Content Body */}
        <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem", overflowY: "auto", maxHeight: "75vh" }}>
          
          {/* Schedule Highlights */}
          <div className="card" style={{ padding: "1.25rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>DATE & TIME</div>
              <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)", marginTop: "0.2rem" }}>
                {interview.date}
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--accent-primary)", marginTop: "0.15rem", fontWeight: 600 }}>
                {interview.time} ({interview.timezone || "PST"})
              </div>
            </div>

            <div>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>INTERVIEW FORMAT</div>
              <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)", marginTop: "0.2rem" }}>
                {interview.format || "Google Meet Video Call"}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--accent-primary)", marginTop: "0.15rem" }}>
                ✓ Calendar Invite Dispatched via n8n
              </div>
            </div>
          </div>

          {/* Interviewer Info */}
          <div className="card" style={{ padding: "1.25rem", display: "flex", alignItems: "center", gap: "1rem" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                background: "var(--accent-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--border-subtle)",
                flexShrink: 0
              }}
            >
              <User size={18} color="var(--accent-primary)" />
            </div>
            <div>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700 }}>EVALUATOR / INTERVIEWER</div>
              <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)" }}>
                {interview.interviewer || "Technical Hiring Team"}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                Lead Engineering Recruiter & Technical Panel · {interview.company}
              </div>
            </div>
          </div>

          {/* Meeting Link Banner */}
          {interview.meetingLink && (
            <div
              className="card"
              style={{
                padding: "1rem 1.25rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
                background: "var(--bg-primary)"
              }}
            >
              <div>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--accent-primary)" }}>SECURE MEETING LINK</div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-primary)", wordBreak: "break-all", marginTop: "0.2rem" }}>
                  {interview.meetingLink}
                </div>
              </div>

              <a
                href={interview.meetingLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
                style={{ textDecoration: "none", whiteSpace: "nowrap" }}
              >
                <Video size={13} /> Join Call
              </a>
            </div>
          )}

          {/* GenAI Prep Briefing */}
          <div
            className="card"
            style={{
              padding: "1.25rem",
              background: "var(--bg-primary)",
              display: "flex",
              flexDirection: "column",
              gap: "0.6rem"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--accent-primary)", fontWeight: 700, fontSize: "0.85rem" }}>
              <Sparkles size={15} /> GenAI Interview Preparation Guide
            </div>
            <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
              {interview.notes || "Prepare for questions on distributed systems, event streams, microservice architecture, and hands-on React/Python design patterns."}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.4rem" }}>
              <span className="badge badge-emerald" style={{ fontSize: "0.68rem" }}>System Architecture</span>
              <span className="badge badge-emerald" style={{ fontSize: "0.68rem" }}>Data Structures</span>
              <span className="badge badge-emerald" style={{ fontSize: "0.68rem" }}>Live Problem Solving</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "1rem 1.5rem",
            borderTop: "1px solid var(--border-subtle)",
            background: "var(--bg-primary)",
            display: "flex",
            justifyContent: "flex-end",
            gap: "0.75rem"
          }}
        >
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
          {interview.meetingLink && (
            <a
              href={interview.meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
              style={{ textDecoration: "none" }}
            >
              <Video size={13} /> Launch Video Call
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
