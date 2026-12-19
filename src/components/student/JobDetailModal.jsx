import React from "react";
import { Modal } from "../common/Modal";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { useAutomation } from "../../context/AutomationContext";
import { calculateJobMatch } from "../../services/aiEngine";
import {
  Building2, MapPin, DollarSign, Calendar, Sparkles,
  CheckCircle, AlertCircle, ArrowRight, Bookmark, Share2, Check
} from "lucide-react";

export function JobDetailModal({ isOpen, onClose, job }) {
  const { currentUser, addNotification } = useAuth();
  const { applyForJob, applications, savedJobIds, toggleSaveJob } = useJobs();
  const { triggerWorkflow } = useAutomation();

  if (!job) return null;

  const sid = currentUser?.id || currentUser?._id;
  const isApplied = applications.some(a => {
    const jobMatch = (job.id && (a.jobId === job.id || a.jobId === String(job.id))) ||
      (job._id && (a.jobId === job._id || a.jobId === String(job._id)));
    const studentMatch = (sid && (a.studentId === sid || String(a.studentId) === String(sid))) ||
      (currentUser?.email && a.studentEmail === currentUser.email);
    return jobMatch && studentMatch;
  });
  const isSaved = savedJobIds.includes(job.id) || (job._id && savedJobIds.includes(job._id));

  const studentSkills = currentUser?.skills || [];
  const match = calculateJobMatch(studentSkills, job, currentUser?.resumeScore);

  const handleApply = async () => {
    if (!currentUser) return;
    const res = await applyForJob(job, currentUser);
    if (res.success) {
      addNotification("Application Submitted", `Your application for ${job.title} at ${job.company} was submitted. AI Match score: ${match.score}%.`);

      // Trigger n8n automated screening webhook
      triggerWorkflow("wf_1", {
        candidate: currentUser.name,
        email: currentUser.email,
        job: job.title,
        company: job.company,
        score: match.score,
        threshold: job.screeningThreshold,
        outcome: match.passedThreshold ? "AI Screened & Passed" : "Queued for Manual Review"
      });

      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Job Details & AI Match Matrix" maxWidth="800px">
      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

        {/* Header Summary */}
        <div className="flex-between" style={{ alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
          <div style={{ display: "flex", gap: "1rem" }}>
            <img
              src={job.logo}
              alt={job.company}
              style={{ width: "52px", height: "52px", borderRadius: "10px", objectFit: "cover", border: "1px solid var(--border-subtle)" }}
            />
            <div>
              <h2 style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--text-primary)" }}>{job.title}</h2>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "var(--text-secondary)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
                <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{job.company}</span>
                <span>•</span>
                <span style={{ display: "flex", alignItems: "center", gap: "0.2rem" }}><MapPin size={14} /> {job.location}</span>
                <span>•</span>
                <span style={{ display: "flex", alignItems: "center", gap: "0.2rem" }}><DollarSign size={14} /> {job.salary}</span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <button
              className={`btn btn-sm ${isSaved ? "btn-primary" : "btn-secondary"}`}
              onClick={() => toggleSaveJob(job.id)}
            >
              <Bookmark size={14} fill={isSaved ? "currentColor" : "none"} /> {isSaved ? "Saved" : "Save"}
            </button>
          </div>
        </div>

        {/* AI Match Radar Card */}
        <div
          className="panel"
          style={{
            padding: "1.25rem",
            background: "var(--bg-primary)",
            border: `1px solid ${match.fitColor}44`,
            borderRadius: "var(--radius-lg)"
          }}
        >
          <div className="flex-between" style={{ marginBottom: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Sparkles size={18} color={match.fitColor} />
              <span style={{ fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)" }}>GenAI Job Compatibility Analysis</span>
            </div>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "var(--bg-surface)",
              padding: "0.35rem 0.85rem",
              borderRadius: "999px",
              border: `1px solid ${match.fitColor}66`
            }}>
              <span style={{ fontSize: "1.1rem", fontWeight: 700, color: match.fitColor }}>{match.score}%</span>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: match.fitColor }}>{match.fitLevel}</span>
            </div>
          </div>

          <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
            {match.summary}
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1rem" }}>

            {/* Essential Skills Breakdown */}
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--accent-primary)", textTransform: "uppercase" }}>
                ✓ Essential Skills You Match ({match.essentialMatched.length}/{job.essentialSkills?.length}):
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.35rem" }}>
                {match.essentialMatched.length > 0 ? (
                  match.essentialMatched.map((s, i) => (
                    <span key={i} className="skill-tag matched">✓ {s}</span>
                  ))
                ) : (
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>None yet</span>
                )}
              </div>
            </div>

            {/* Missing Skills Warning */}
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#d97706", textTransform: "uppercase" }}>
                Skills to Boost ({match.essentialMissing.length + match.secondaryMissing.length}):
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.35rem" }}>
                {match.essentialMissing.concat(match.secondaryMissing).length > 0 ? (
                  match.essentialMissing.concat(match.secondaryMissing).map((s, i) => (
                    <span key={i} className="skill-tag missing">+ {s}</span>
                  ))
                ) : (
                  <span style={{ fontSize: "0.75rem", color: "var(--accent-primary)" }}>All core requirements matched!</span>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* Job Description */}
        <div>
          <h4 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--text-primary)" }}>About the Role</h4>
          <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
            {job.description}
          </p>
        </div>

        {/* Requirements */}
        <div>
          <h4 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--text-primary)" }}>Key Requirements</h4>
          <ul style={{ paddingLeft: "1.25rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            {job.requirements?.map((req, i) => (
              <li key={i} style={{ marginBottom: "0.4rem" }}>{req}</li>
            ))}
          </ul>
        </div>

        {/* Action Bar */}
        <div className="flex-between" style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "1rem" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
            <Sparkles size={13} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px", color: "var(--accent-primary)" }} />
            <strong>n8n Trigger:</strong> Applying automatically triggers instant AI screening & ATS sync.
          </div>

          <button
            className={`btn ${isApplied ? "btn-success" : "btn-primary"} btn-lg`}
            onClick={handleApply}
            disabled={isApplied}
          >
            {isApplied ? (
              <>
                <Check size={18} /> Already Applied
              </>
            ) : (
              <>
                <Sparkles size={18} /> 1-Click Apply with AI Profile
              </>
            )}
          </button>
        </div>

      </div>
    </Modal>
  );
}
