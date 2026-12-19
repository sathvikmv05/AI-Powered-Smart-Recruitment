import React, { useState, useEffect } from "react";
import {
  X, Calendar, Clock, Video, User, Briefcase, FileText,
  Send, Sparkles, CheckCircle2, Globe, Link2, AlertCircle
} from "lucide-react";

export function ScheduleInterviewModal({
  isOpen,
  onClose,
  applications = [],
  preselectedApp = null,
  onSchedule
}) {
  const [selectedAppId, setSelectedAppId] = useState("");
  const [interviewType, setInterviewType] = useState("Technical Round 1");
  const [format, setFormat] = useState("Google Meet");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("11:00 AM");
  const [timezone, setTimezone] = useState("PST");
  const [interviewer, setInterviewer] = useState("Sarah Chen (Lead Architect)");
  const [meetingLink, setMeetingLink] = useState("");
  const [prepNotes, setPrepNotes] = useState("");
  const [triggerN8n, setTriggerN8n] = useState(true);

  // Set default values when opened
  useEffect(() => {
    if (isOpen) {
      if (preselectedApp) {
        setSelectedAppId(preselectedApp.id || preselectedApp._id);
      } else if (applications.length > 0) {
        // Pick first application or first shortlisted candidate
        const first = applications.find(a => ["Shortlisted", "Interview", "Applied"].includes(a.status)) || applications[0];
        setSelectedAppId(first?.id || first?._id || "");
      }

      // Default date: 3 days in future
      const d = new Date();
      d.setDate(d.getDate() + 3);
      const iso = d.toISOString().split("T")[0];
      setDate(iso);

      // Generate random meeting code
      const randStr = Math.random().toString(36).substring(2, 5) + "-" + Math.random().toString(36).substring(2, 6) + "-" + Math.random().toString(36).substring(2, 5);
      setMeetingLink(`https://meet.google.com/${randStr}`);

      setPrepNotes("Focus on system design patterns, distributed queuing, and hands-on component modeling.");
    }
  }, [isOpen, preselectedApp, applications]);

  if (!isOpen) return null;

  const currentApp = applications.find(a => a.id === selectedAppId || a._id === selectedAppId) || preselectedApp;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedAppId && !preselectedApp) return;

    const newInterview = {
      id: `iv_${Date.now()}`,
      applicationId: currentApp?.id || currentApp?._id,
      candidateName: currentApp?.studentName || "Candidate",
      candidateEmail: currentApp?.studentEmail || "candidate@email.com",
      candidateAvatar: currentApp?.studentAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      jobTitle: currentApp?.jobTitle || "Software Engineer",
      company: currentApp?.company || "Company",
      date,
      time: `${time} ${timezone}`,
      timezone,
      interviewer,
      type: interviewType,
      format,
      meetingLink,
      status: "Confirmed",
      notes: prepNotes,
      n8nTriggered: triggerN8n
    };

    if (onSchedule) {
      onSchedule(newInterview, currentApp?.id);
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
          maxWidth: "640px",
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
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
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
              <h3 style={{ fontSize: "1.15rem", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>
                Schedule Candidate Interview
              </h3>
              <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", margin: "0.2rem 0 0" }}>
                Book calendar slots and auto-send invite + prep briefing via n8n automation.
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: "1.5rem 1.75rem", display: "flex", flexDirection: "column", gap: "1.1rem", overflowY: "auto", maxHeight: "75vh" }}>
          {/* Candidate Selection */}
          <div>
            <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>
              SELECT CANDIDATE & ROLE
            </label>
            <select
              className="input-control"
              value={selectedAppId}
              onChange={e => setSelectedAppId(e.target.value)}
              required
            >
              {applications.map(app => (
                <option key={app.id || app._id} value={app.id || app._id}>
                  {app.studentName} — {app.jobTitle} ({app.status} | Match: {app.matchScore}%)
                </option>
              ))}
            </select>
          </div>

          {/* Type & Format */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>
                INTERVIEW ROUND TYPE
              </label>
              <select
                className="input-control"
                value={interviewType}
                onChange={e => setInterviewType(e.target.value)}
              >
                <option value="Technical Round 1">Technical Round 1 (Coding)</option>
                <option value="System Design">System Design & Architecture</option>
                <option value="Portfolio Review">Portfolio & Project Deep-Dive</option>
                <option value="Hiring Manager">Hiring Manager Round</option>
                <option value="Cultural Fit & HR">HR / Cultural Alignment</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>
                INTERVIEW FORMAT
              </label>
              <select
                className="input-control"
                value={format}
                onChange={e => {
                  setFormat(e.target.value);
                  if (e.target.value === "Google Meet") {
                    setMeetingLink(`https://meet.google.com/${Math.random().toString(36).substring(2, 5)}-${Math.random().toString(36).substring(2, 6)}-${Math.random().toString(36).substring(2, 5)}`);
                  } else if (e.target.value === "Zoom") {
                    setMeetingLink(`https://zoom.us/j/${Math.floor(100000000 + Math.random() * 900000000)}?pwd=sec`);
                  } else if (e.target.value === "Microsoft Teams") {
                    setMeetingLink(`https://teams.microsoft.com/l/meetup-join/19%3ameeting`);
                  } else {
                    setMeetingLink("On-Campus Career Center, Interview Suite Room 304");
                  }
                }}
              >
                <option value="Google Meet">Google Meet (Auto-generated)</option>
                <option value="Zoom">Zoom Video Call</option>
                <option value="Microsoft Teams">Microsoft Teams</option>
                <option value="On-Campus">On-Campus In-Person Room</option>
              </select>
            </div>
          </div>

          {/* Date, Time, Timezone */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1.5fr 1fr", gap: "0.75rem" }}>
            <div>
              <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>
                DATE
              </label>
              <input
                type="date"
                className="input-control"
                value={date}
                onChange={e => setDate(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>
                TIME
              </label>
              <select
                className="input-control"
                value={time}
                onChange={e => setTime(e.target.value)}
              >
                {["09:00 AM", "10:00 AM", "11:00 AM", "01:30 PM", "02:00 PM", "03:30 PM", "04:00 PM", "05:00 PM"].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>
                TIMEZONE
              </label>
              <select
                className="input-control"
                value={timezone}
                onChange={e => setTimezone(e.target.value)}
              >
                <option value="PST">PST</option>
                <option value="EST">EST</option>
                <option value="CST">CST</option>
                <option value="IST">IST</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>

          {/* Interviewer */}
          <div>
            <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>
              ASSIGNED INTERVIEWER(S)
            </label>
            <input
              type="text"
              className="input-control"
              value={interviewer}
              onChange={e => setInterviewer(e.target.value)}
              placeholder="e.g. Sarah Chen (Lead Architect), Priya Patel"
              required
            />
          </div>

          {/* Meeting Link / Location */}
          <div>
            <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>
              MEETING LINK OR PHYSICAL LOCATION
            </label>
            <div style={{ position: "relative" }}>
              <input
                type="text"
                className="input-control"
                value={meetingLink}
                onChange={e => setMeetingLink(e.target.value)}
                style={{ paddingLeft: "2.2rem" }}
                required
              />
              <Link2 size={14} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            </div>
          </div>

          {/* Candidate Preparation Guidance */}
          <div>
            <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>
              CANDIDATE PREP NOTES (Included in dispatch email)
            </label>
            <textarea
              className="input-control"
              rows={2}
              value={prepNotes}
              onChange={e => setPrepNotes(e.target.value)}
              placeholder="Optional notes or areas for candidate to prepare..."
              style={{ resize: "vertical" }}
            />
          </div>

          {/* n8n Automation dispatch checkbox */}
          <div
            className="card"
            style={{
              padding: "0.85rem 1rem",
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
              <strong style={{ color: "var(--text-primary)" }}>Dispatch via n8n Automation Engine</strong>
              <div style={{ color: "var(--text-secondary)", fontSize: "0.74rem" }}>
                Auto-sends Google Calendar invite, email with joining link, and GenAI study briefing.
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
              <Calendar size={15} /> Confirm & Schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
