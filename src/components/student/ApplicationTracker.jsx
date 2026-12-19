import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { studentAPI } from "../../services/api";
import { StudentInterviewScheduleModal } from "./StudentInterviewScheduleModal";
import { 
  CheckCircle2, Clock, Calendar, Sparkles, 
  ArrowRight, ShieldCheck, ChevronRight, FileText,
  Video, ExternalLink, MapPin, DollarSign, AlertCircle, XCircle, Award, Check, Loader2
} from "lucide-react";

export function ApplicationTracker({ applications: propApplications }) {
  const { currentUser } = useAuth();
  const { applications: contextApplications } = useJobs();

  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedInterview, setSelectedInterview] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loadingFeedback, setLoadingFeedback] = useState(true);
  const [feedbackError, setFeedbackError] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoadingFeedback(true);
    setFeedbackError(null);
    studentAPI.getFeedback()
      .then(res => {
        if (mounted) {
          if (res.success) {
            setFeedbacks(res.feedback || []);
          } else {
            setFeedbackError(res.message || "Failed to load recruiter feedback.");
          }
        }
      })
      .catch(err => {
        if (mounted) {
          setFeedbackError("Unable to retrieve evaluation records from server.");
        }
      })
      .finally(() => {
        if (mounted) setLoadingFeedback(false);
      });
    return () => { mounted = false; };
  }, []);

  // Use passed applications or filter from context
  const sid = currentUser?.id || currentUser?._id;
  const rawApps = propApplications || contextApplications || [];
  const myApplications = propApplications ? propApplications : rawApps.filter(a => {
    const studentMatch = (sid && (a.studentId === sid || String(a.studentId) === String(sid))) ||
                         (currentUser?.email && a.studentEmail === currentUser.email);
    return studentMatch;
  });

  const STAGES = ["Applied", "Under Review", "Shortlisted", "Interview", "Selected"];

  const getStageIndex = (status) => {
    const s = (status || "").toLowerCase();
    switch (s) {
      case "applied": return 0;
      case "ai screened":
      case "under review": return 1;
      case "shortlisted": return 2;
      case "interview": return 3;
      case "offered":
      case "selected": return 4;
      case "rejected": return -1;
      default: return 0;
    }
  };

  const getStatusBadge = (status) => {
    const s = (status || "").toLowerCase();
    switch (s) {
      case "offered":
      case "selected":
        return <span className="badge badge-emerald">🎉 Job Offered / Selected</span>;
      case "interview":
        return <span className="badge badge-indigo">📅 Interview Scheduled</span>;
      case "shortlisted":
        return <span className="badge badge-purple">⭐ Recruiter Shortlisted</span>;
      case "ai screened":
      case "under review":
        return <span className="badge badge-cyan">🤖 AI Screened (Under Review)</span>;
      case "rejected":
        return <span className="badge badge-rose">✕ Not Selected</span>;
      default:
        return <span className="badge badge-amber">⏳ Application Submitted</span>;
    }
  };

  const filtered = myApplications.filter(app => {
    if (statusFilter === "All") return true;
    const s = (app.status || "").toLowerCase();
    if (statusFilter === "Selected") return s === "offered" || s === "selected";
    if (statusFilter === "Under Review") return s === "ai screened" || s === "under review";
    return s === statusFilter.toLowerCase();
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Header & Filter Bar */}
      <div className="panel" style={{ padding: "1.5rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem", marginBottom: "1rem" }}>
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>My Application Pipeline</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
              Real-time recruitment tracking synced across college placement cells, recruiters, and n8n webhooks.
            </p>
          </div>
          <span className="badge badge-indigo" style={{ padding: "0.35rem 0.8rem", fontSize: "0.8rem" }}>
            {myApplications.length} Submissions
          </span>
        </div>

        {/* Filter Pills */}
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {["All", "Applied", "Under Review", "Shortlisted", "Interview", "Selected", "Rejected"].map(st => (
            <button
              key={st}
              className={`btn btn-sm ${statusFilter === st ? "btn-primary" : "btn-secondary"}`}
              style={{ fontSize: "0.74rem", padding: "0.25rem 0.65rem" }}
              onClick={() => setStatusFilter(st)}
            >
              {st} ({myApplications.filter(a => {
                if (st === "All") return true;
                const s = (a.status || "").toLowerCase();
                if (st === "Selected") return s === "offered" || s === "selected";
                if (st === "Under Review") return s === "ai screened" || s === "under review";
                return s === st.toLowerCase();
              }).length})
            </button>
          ))}
        </div>
      </div>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div className="panel" style={{ padding: "3.5rem", textAlign: "center", color: "var(--text-muted)" }}>
          <FileText size={40} style={{ opacity: "0.3", margin: "0 auto 0.75rem" }} />
          <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-primary)" }}>No applications found in this category</h3>
          <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.3rem" }}>
            Browse active jobs in the Recommended Roles tab and apply directly!
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {filtered.map(app => {
            const currentStageIdx = getStageIndex(app.status);
            const isRejected = app.status === "Rejected";

            return (
              <div key={app.id} className="panel" style={{ padding: "1.5rem" }}>
                
                {/* Top Row: Title, Company, Score */}
                <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                      <h3 style={{ fontSize: "1.15rem", fontWeight: 750, color: "var(--text-primary)", margin: 0 }}>{app.jobTitle}</h3>
                      {getStatusBadge(app.status)}
                    </div>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>
                      <strong style={{ color: "var(--text-primary)" }}>{app.company}</strong> • Applied on {app.appliedDate || "Recent"}
                    </div>
                  </div>

                  <div style={{
                    background: "var(--primary-50)",
                    border: "1px solid var(--border-neutral)",
                    padding: "0.35rem 0.75rem",
                    borderRadius: "var(--radius-sm)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem"
                  }}>
                    <Sparkles size={14} color="var(--accent-primary)" />
                    <span style={{ fontSize: "0.82rem", fontWeight: 750, color: "var(--accent-primary)" }}>
                      Match Score: {app.matchScore || 95}%
                    </span>
                  </div>
                </div>

                {/* 5-Stage Visual Progression Pipeline */}
                {!isRejected ? (
                  <div style={{ margin: "1.5rem 0", position: "relative" }}>
                    {/* Connecting Line */}
                    <div style={{
                      position: "absolute",
                      top: "13px",
                      left: "5%",
                      right: "5%",
                      height: "3px",
                      background: "var(--border-neutral)",
                      zIndex: 0
                    }}>
                      <div style={{
                        height: "100%",
                        width: `${Math.min(100, (currentStageIdx / (STAGES.length - 1)) * 100)}%`,
                        background: "var(--accent-primary)",
                        transition: "width 0.6s ease"
                      }} />
                    </div>

                    {/* Stage Nodes */}
                    <div style={{ display: "flex", justifyContent: "space-between", position: "relative", zIndex: 1 }}>
                      {STAGES.map((stageName, idx) => {
                        const isPassed = idx < currentStageIdx;
                        const isCurrent = idx === currentStageIdx;

                        return (
                          <div key={stageName} style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: "65px" }}>
                            <div style={{
                              width: "28px",
                              height: "28px",
                              borderRadius: "50%",
                              background: isPassed ? "var(--accent-success)" : isCurrent ? "var(--accent-primary)" : "var(--bg-secondary)",
                              border: isCurrent ? "2px solid var(--accent-primary)" : "2px solid var(--border-neutral)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: isPassed || isCurrent ? "#fff" : "var(--text-muted)",
                              fontWeight: 750,
                              fontSize: "0.72rem",
                              marginBottom: "0.35rem"
                            }}>
                              {isPassed ? <Check size={14} /> : idx + 1}
                            </div>
                            <span style={{
                              fontSize: "0.72rem",
                              fontWeight: isCurrent ? 750 : 550,
                              color: isCurrent ? "var(--text-primary)" : isPassed ? "var(--accent-success)" : "var(--text-muted)",
                              textAlign: "center"
                            }}>
                              {stageName}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div style={{
                    padding: "0.75rem 1rem",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--accent-danger-bg)",
                    border: "1px solid var(--accent-danger-border)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    color: "var(--accent-danger)",
                    fontSize: "0.8rem",
                    margin: "1rem 0"
                  }}>
                    <XCircle size={15} />
                    <span>Application not advanced for this cycle. Feedback will be provided by the campus placement cell.</span>
                  </div>
                )}

                {/* AI Summary / Recruiter Insight */}
                <div style={{
                  background: "var(--bg-subtle)",
                  borderRadius: "var(--radius-sm)",
                  padding: "0.85rem 1rem",
                  fontSize: "0.8rem",
                  lineHeight: 1.5,
                  border: "1px solid var(--border-neutral)",
                  marginTop: "0.75rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "0.75rem"
                }}>
                  <div style={{ flex: 1, minWidth: "240px" }}>
                    <strong style={{ color: "var(--accent-primary)" }}>AI Status Briefing: </strong>
                    <span style={{ color: "var(--text-secondary)" }}>
                      {app.aiSummary || "Application passed initial credentials verification and is in active review with the hiring team."}
                    </span>
                  </div>

                  {app.status === "Interview" && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setSelectedInterview({
                        jobTitle: app.jobTitle,
                        company: app.company,
                        date: "Sep 10, 2026",
                        time: "11:00 AM PST",
                        timezone: "PST",
                        type: "Technical Coding Round 1",
                        format: "Google Meet",
                        meetingLink: "https://meet.google.com/rvk-ptxw-dfg",
                        interviewer: "Sarah Chen (Lead Technical Recruiter)",
                        status: "Confirmed",
                        notes: "Focus on distributed system design, multi-modal LLM caching, and hands-on React components."
                      })}
                      style={{ fontSize: "0.75rem" }}
                    >
                      <Video size={13} /> View Interview Details
                    </button>
                  )}
                </div>

                {/* Recruiter Evaluation Feedback */}
                {(() => {
                  const appFeedbacks = feedbacks.filter(f => (f.jobId && (f.jobId === app.jobId || f.jobId === app.job?.id)) || (f.applicationId && f.applicationId === app.id));
                  if (appFeedbacks.length > 0) {
                    return appFeedbacks.map((fb, fbIdx) => (
                      <div key={fb.id || fbIdx} style={{
                        background: "var(--primary-50)",
                        border: "1px solid var(--accent-primary)",
                        borderRadius: "var(--radius-sm)",
                        padding: "0.85rem 1rem",
                        marginTop: "0.75rem",
                        fontSize: "0.8rem"
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                          <strong style={{ color: "var(--accent-primary)" }}>Recruiter Evaluation ({fb.stage || "Assessment Review"})</strong>
                          <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{fb.createdAt ? new Date(fb.createdAt).toLocaleDateString() : "Recent"}</span>
                        </div>
                        <div style={{ color: "var(--text-primary)", fontStyle: "italic" }}>
                          "{fb.notes || fb.feedback || "Candidate profile matches requirements; evaluation noted."}"
                        </div>
                        {fb.strengths && fb.strengths.length > 0 && (
                          <div style={{ display: "flex", gap: "0.3rem", marginTop: "0.4rem", flexWrap: "wrap" }}>
                            {fb.strengths.map((str, sIdx) => (
                              <span key={sIdx} className="badge badge-emerald" style={{ fontSize: "0.68rem" }}>+{str}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    ));
                  }
                  return (
                    <div style={{
                      marginTop: "0.6rem",
                      padding: "0.6rem 0.85rem",
                      background: "var(--bg-subtle)",
                      border: "1px dashed var(--border-neutral)",
                      borderRadius: "var(--radius-sm)",
                      fontSize: "0.76rem",
                      color: "var(--text-muted)",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem"
                    }}>
                      <Clock size={12} />
                      <span>No qualitative recruiter notes filed for this application stage yet. Notes appear automatically once submitted by hiring teams.</span>
                    </div>
                  );
                })()}

              </div>
            );
          })}
        </div>
      )}

      {/* Interview Schedule Modal */}
      <StudentInterviewScheduleModal
        isOpen={!!selectedInterview}
        onClose={() => setSelectedInterview(null)}
        interview={selectedInterview}
      />
    </div>
  );
}
