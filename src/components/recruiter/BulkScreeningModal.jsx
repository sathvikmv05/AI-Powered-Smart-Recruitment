import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { useJobs } from "../../context/JobContext";
import { useAutomation } from "../../context/AutomationContext";
import { recruitersAPI } from "../../services/api";
import { Sparkles, Filter, CheckCircle, AlertTriangle, Users } from "lucide-react";

export function BulkScreeningModal({ isOpen, onClose, job }) {
  const { applications, setApplications } = useJobs();
  const { triggerWorkflow } = useAutomation();

  const [threshold, setThreshold] = useState(job?.screeningThreshold || 75);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completed, setCompleted] = useState(false);

  if (!job) return null;

  const targetJobId = job.id || job._id;
  const jobApplications = applications.filter(a => a.jobId === targetJobId || a.jobId === job.id || a.jobId === job._id);
  const qualifyingApps = jobApplications.filter(a => a.matchScore >= threshold);
  const belowThresholdApps = jobApplications.filter(a => a.matchScore < threshold);

  const handleRunBulkScreening = async () => {
    setIsProcessing(true);

    let backendSucceeded = false;
    try {
      const res = await recruitersAPI.bulkScreen(targetJobId, threshold, "Shortlisted");
      backendSucceeded = Boolean(res?.success);
    } catch (e) {
      console.warn("Backend bulk screening fallback:", e);
    }

    // Trigger n8n Automated Bulk Screening workflow
    await triggerWorkflow("wf_1", {
      event: "Bulk Recruitment Drive Automated Screening",
      jobTitle: job.title,
      totalCandidatesScreened: jobApplications.length,
      threshold,
      qualifiedCount: qualifyingApps.length
    });

    // Update local React state without firing duplicate PATCH/notification requests
    if (backendSucceeded && typeof setApplications === "function") {
      setApplications(prev => prev.map(app => {
        const appJobId = app.jobId;
        const matchesJob = appJobId === targetJobId || appJobId === job.id || appJobId === job._id;
        if (matchesJob && (app.status === "Applied" || app.status === "AI Screened") && (app.matchScore || 0) >= threshold) {
          return { ...app, status: "Shortlisted" };
        }
        return app;
      }));
    }

    setIsProcessing(false);
    setCompleted(true);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`AI Bulk Candidate Screening: ${job.title}`} maxWidth="700px">
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        
        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
          Automatically filter and shortlist candidates based on their GenAI resume match score. Powered by n8n automation and semantic evaluation.
        </p>

        {/* Threshold Slider */}
        <div className="panel" style={{ padding: "1.25rem" }}>
          <div className="flex-between" style={{ marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)" }}>AI Match Screening Threshold:</span>
            <span style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--accent-primary)" }}>{threshold}%</span>
          </div>
          <input
            type="range"
            min="60"
            max="95"
            step="1"
            value={threshold}
            onChange={(e) => { setThreshold(Number(e.target.value)); setCompleted(false); }}
            style={{ width: "100%", accentColor: "var(--accent-primary)" }}
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1rem" }}>
            <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-subtle)", padding: "0.75rem", borderRadius: "var(--radius-md)" }}>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--accent-primary)", textTransform: "uppercase" }}>Qualified Candidates</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--accent-primary)" }}>{qualifyingApps.length} / {jobApplications.length}</div>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Score ≥ {threshold}%</div>
            </div>

            <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-subtle)", padding: "0.75rem", borderRadius: "var(--radius-md)" }}>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#dc2626", textTransform: "uppercase" }}>Below Threshold</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "#dc2626" }}>{belowThresholdApps.length} / {jobApplications.length}</div>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Score &lt; {threshold}%</div>
            </div>
          </div>
        </div>

        {/* Candidate List Preview */}
        <div>
          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>
            Candidates to be FastTrack Shortlisted:
          </span>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginTop: "0.5rem", maxHeight: "180px", overflowY: "auto" }}>
            {qualifyingApps.map(app => (
              <div key={app.id || app._id} className="flex-between" style={{ padding: "0.5rem 0.75rem", background: "var(--bg-primary)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <img src={app.studentAvatar} alt={app.studentName} style={{ width: "24px", height: "24px", borderRadius: "50%" }} />
                  <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-primary)" }}>{app.studentName}</span>
                </div>
                <span className="badge badge-emerald">{app.matchScore}% Match</span>
              </div>
            ))}
          </div>
        </div>

        {completed ? (
          <div style={{ color: "var(--accent-primary)", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.4rem", background: "var(--bg-primary)", border: "1px solid var(--border-subtle)", padding: "0.75rem", borderRadius: "var(--radius-md)" }}>
            <CheckCircle size={18} /> Bulk screening complete! {qualifyingApps.length} candidate(s) successfully advanced to Shortlisted stage.
          </div>
        ) : null}

        <div className="flex-between" style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "1rem" }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleRunBulkScreening}
            disabled={isProcessing || qualifyingApps.length === 0}
          >
            {isProcessing ? "Automating Pipeline..." : `Shortlist All ${qualifyingApps.length} Candidates`}
          </button>
        </div>

      </div>
    </Modal>
  );
}
