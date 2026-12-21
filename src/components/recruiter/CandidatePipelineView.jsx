import React, { useState, useMemo } from "react";
import { useJobs } from "../../context/JobContext";
import { useAutomation } from "../../context/AutomationContext";
import { applicationsAPI } from "../../services/api";
import { Modal } from "../common/Modal";
import { EmailComposerModal } from "./EmailComposerModal";
import { 
  Users, Sparkles, CheckCircle, ChevronRight, Eye, 
  Calendar, Check, X, MessageSquare, ArrowRight, Star,
  Clock, Award, ShieldCheck, Filter, ArrowUpRight, Mail
} from "lucide-react";

export function CandidatePipelineView({ activeJob, onBack }) {
  const { applications, updateApplicationStatus } = useJobs();
  const { triggerWorkflow } = useAutomation();

  const [selectedApp, setSelectedApp] = useState(null);
  const [fitScorecard, setFitScorecard] = useState(null);
  const [scoreLoading, setScoreLoading] = useState(false);
  const [scoreError, setScoreError] = useState("");
  const [viewMode, setViewMode] = useState("kanban"); // "kanban" | "table"
  const [filterQuery, setFilterQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);

  const STAGES = [
    { key: "Applied", label: "Applied", color: "var(--text-secondary)", badge: "badge-neutral" },
    { key: "AI Screened", label: "AI Screened", color: "#0891b2", badge: "badge-cyan" },
    { key: "Shortlisted", label: "Shortlisted", color: "#4f46e5", badge: "badge-indigo" },
    { key: "Interview", label: "Interview", color: "#059669", badge: "badge-emerald" },
    { key: "Offered", label: "Offered", color: "#16a34a", badge: "badge-emerald" },
    { key: "Rejected", label: "Archived", color: "#e11d48", badge: "badge-danger" }
  ];

  const rawApps = applications.filter(a => activeJob ? a.jobId === activeJob.id : true);
  const jobApps = rawApps.filter(a => {
    if (!filterQuery.trim()) return true;
    const q = filterQuery.toLowerCase();
    return (
      a.studentName?.toLowerCase().includes(q) ||
      a.jobTitle?.toLowerCase().includes(q) ||
      a.studentEmail?.toLowerCase().includes(q)
    );
  });
const handleViewScorecard = async (app) => {
  setSelectedApp(app);
  setFitScorecard(null);
  setScoreError("");
  setScoreLoading(true);

  try {
    const applicationId = app.id || app._id;

    if (!applicationId) {
      throw new Error("Application ID is missing.");
    }

    const response = await applicationsAPI.getFitScore(applicationId);

    if (!response?.success || !response?.scorecard) {
      throw new Error(response?.message || "Unable to retrieve ATS score.");
    }

    setFitScorecard(response.scorecard);
  } catch (error) {
    console.error("ATS score fetch failed:", error);
    setScoreError(error.message || "Failed to load ATS score.");
  } finally {
    setScoreLoading(false);
  }
};
  const handleStageChange = async (appId, newStage) => {
    const app = applications.find(a => a.id === appId);
    updateApplicationStatus(appId, newStage);

    // If moved to Interview, trigger n8n Auto-Scheduler workflow
    if (newStage === "Interview") {
      triggerWorkflow("wf_2", {
        candidateName: app?.studentName,
        candidateEmail: app?.studentEmail,
        jobTitle: app?.jobTitle,
        company: app?.company,
        interviewType: "Round 1 Technical Screening",
        scheduledTime: "Auto-synced via Recruiter Calendar"
      });
    }

    if (selectedApp?.id === appId) {
      setSelectedApp(prev => ({ ...prev, status: newStage }));
    }
  };

  const getAppKey = (a) => String(a?.id || a?._id || "");

  const isAllSelected = jobApps.length > 0 && jobApps.every(a => selectedIds.has(getAppKey(a)));
  const isSomeSelected = selectedIds.size > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(jobApps.map(getAppKey)));
    }
  };

  const toggleSelectCandidate = (appKey, e) => {
    if (e) e.stopPropagation();
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(appKey)) {
        next.delete(appKey);
      } else {
        next.add(appKey);
      }
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const selectedCandidatesList = useMemo(() => {
    return applications.filter(a => selectedIds.has(getAppKey(a)));
  }, [applications, selectedIds]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {/* Header Bar */}
      <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {onBack && (
              <button className="btn btn-secondary btn-sm" onClick={onBack}>
                ← Back to Jobs
              </button>
            )}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <h2 style={{ fontSize: "1.45rem", fontWeight: 800, margin: 0 }}>
                  {activeJob ? activeJob.title : "Candidate Pipeline"}
                </h2>
                {activeJob && (
                  <span className="badge badge-neutral" style={{ fontSize: "0.75rem" }}>
                    {activeJob.department || "Engineering"}
                  </span>
                )}
              </div>
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.25rem", margin: 0 }}>
                {jobApps.length} Candidates tracked • Ranked by 5-Pillar Explainable GenAI Match
              </p>
            </div>
          </div>
        </div>

        {/* View Switcher & Search */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <input
            type="text"
            className="input-control"
            placeholder="Search candidates..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            style={{ width: "200px", padding: "0.4rem 0.75rem", fontSize: "0.8rem", height: "36px" }}
          />

          <div style={{ display: "flex", background: "var(--bg-subtle)", padding: "3px", borderRadius: "var(--radius-md)", border: "1px solid var(--border-neutral)" }}>
            <button
              className={`btn btn-sm ${viewMode === "kanban" ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setViewMode("kanban")}
              style={{ height: "30px", padding: "0 0.85rem", fontSize: "0.78rem" }}
            >
              Kanban
            </button>
            <button
              className={`btn btn-sm ${viewMode === "table" ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setViewMode("table")}
              style={{ height: "30px", padding: "0 0.85rem", fontSize: "0.78rem" }}
            >
              Table View
            </button>
          </div>
        </div>
      </div>

      {/* ── Selection Action Bar (Requirement 1) ── */}
      <div className="panel" style={{
        padding: "0.75rem 1.15rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "0.75rem",
        background: selectedIds.size > 0 ? "rgba(15, 118, 110, 0.08)" : "var(--bg-secondary)",
        border: selectedIds.size > 0 ? "1px solid var(--accent-primary)" : "1px solid var(--border-neutral)",
        borderRadius: "var(--radius-md)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flexWrap: "wrap" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={isAllSelected}
              ref={el => { if (el) el.indeterminate = isSomeSelected; }}
              onChange={toggleSelectAll}
              style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "var(--accent-primary)" }}
            />
            <span>Select All ({jobApps.length})</span>
          </label>

          <span className={selectedIds.size > 0 ? "badge badge-emerald" : "badge badge-neutral"} style={{ fontSize: "0.74rem" }}>
            {selectedIds.size} student{selectedIds.size !== 1 ? "s" : ""} selected
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          {selectedIds.size > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={clearSelection}
              style={{ fontSize: "0.75rem" }}
            >
              Clear selection
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={selectedIds.size === 0}
            onClick={() => setIsEmailModalOpen(true)}
            style={{ fontWeight: 700 }}
          >
            <Mail size={14} /> Send Email ({selectedIds.size})
          </button>
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === "kanban" ? (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: "1.1rem",
          alignItems: "flex-start"
        }}>
          {STAGES.map(stage => {
            const stageApps = jobApps.filter(a => a.status === stage.key);

            return (
              <div 
                key={stage.key} 
                className="panel"
                style={{ 
                  padding: "0.9rem", 
                  minHeight: "500px",
                  display: "flex",
                  flexDirection: "column",
                  background: "var(--bg-secondary)",
                  borderRadius: "var(--radius-lg)",
                  boxShadow: "var(--shadow-subtle)"
                }}
              >
                {/* Column Header */}
                <div className="flex-between" style={{ 
                  marginBottom: "0.85rem", 
                  paddingBottom: "0.6rem", 
                  borderBottom: "1px solid var(--border-neutral)" 
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <div style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      backgroundColor: stage.color
                    }} />
                    <span style={{ fontWeight: 700, fontSize: "0.84rem", color: "var(--text-primary)" }}>
                      {stage.label}
                    </span>
                  </div>
                  <span className="badge badge-neutral" style={{ fontSize: "0.7rem", fontWeight: 700, minWidth: "22px", textAlign: "center" }}>
                    {stageApps.length}
                  </span>
                </div>

                {/* Candidate Cards in this Stage */}
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", flex: 1 }}>
                  {stageApps.length === 0 ? (
                    <div style={{
                      padding: "2rem 1rem",
                      textAlign: "center",
                      color: "var(--text-muted)",
                      fontSize: "0.78rem",
                      border: "1px dashed var(--border-neutral)",
                      borderRadius: "var(--radius-md)",
                      margin: "auto 0"
                    }}>
                      No candidates in this stage
                    </div>
                  ) : (
                    stageApps.map(app => (
                      <div 
                        key={app.id} 
                        className="card card-interactive"
                        style={{ 
                          padding: "0.95rem", 
                          borderRadius: "var(--radius-md)",
                          borderLeft: app.matchScore >= 85 
                            ? "3px solid #16a34a" 
                            : (app.matchScore >= 70 ? "3px solid var(--accent-primary)" : "3px solid #d97706"),
                          boxShadow: "var(--shadow-subtle)"
                        }}
                        onClick={() => handleViewScorecard(app)}
                      >
                        <div className="flex-between" style={{ marginBottom: "0.45rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <input
                              type="checkbox"
                              checked={selectedIds.has(getAppKey(app))}
                              onChange={(e) => toggleSelectCandidate(getAppKey(app), e)}
                              onClick={(e) => e.stopPropagation()}
                              style={{ cursor: "pointer", width: "15px", height: "15px", accentColor: "var(--accent-primary)", flexShrink: 0 }}
                              title="Select candidate for email communication"
                            />
                            <img 
                              src={app.studentAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${app.studentName}`} 
                              alt={app.studentName} 
                              style={{ width: "26px", height: "26px", borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border-neutral)" }} 
                            />
                            <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-primary)" }}>
                              {app.studentName}
                            </span>
                          </div>
                          
                          <span style={{
                            fontSize: "0.74rem",
                            fontWeight: 800,
                            padding: "0.15rem 0.45rem",
                            borderRadius: "var(--radius-full)",
                            backgroundColor: app.matchScore >= 85 ? "var(--accent-success-bg)" : "var(--accent-primary-subtle)",
                            color: app.matchScore >= 85 ? "var(--accent-success)" : "var(--accent-primary)",
                            display: "flex",
                            alignItems: "center",
                            gap: "0.2rem"
                          }}>
                            <Sparkles size={10} /> {app.matchScore}%
                          </span>
                        </div>

                        <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginBottom: "0.55rem" }}>
                          {app.jobTitle}
                        </div>

                        {/* Matched skill chips */}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem", marginBottom: "0.65rem" }}>
                          {app.matchBreakdown?.essentialMatched?.slice(0, 3).map((s, i) => (
                            <span 
                              key={i} 
                              className="skill-tag" 
                              style={{ 
                                fontSize: "0.66rem", 
                                padding: "0.15rem 0.45rem",
                                borderRadius: "var(--radius-sm)"
                              }}
                            >
                              {s}
                            </span>
                          ))}
                        </div>

                        {/* Quick Move stage selector */}
                        <div 
                          className="flex-between" 
                          style={{ 
                            borderTop: "1px solid var(--border-neutral)", 
                            paddingTop: "0.45rem", 
                            marginTop: "0.3rem" 
                          }}
                        >
                          <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600 }}>Move to:</span>
                          <select
                            className="input-control"
                            value={app.status}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => handleStageChange(app.id, e.target.value)}
                            style={{ 
                              width: "auto", 
                              fontSize: "0.7rem", 
                              padding: "0.2rem 0.5rem", 
                              height: "26px",
                              borderRadius: "var(--radius-sm)"
                            }}
                          >
                            {STAGES.map(s => (
                              <option key={s.key} value={s.key}>{s.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="table-container panel" style={{ overflow: "hidden", borderRadius: "var(--radius-lg)" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: "42px", textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={el => { if (el) el.indeterminate = isSomeSelected; }}
                    onChange={toggleSelectAll}
                    style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "var(--accent-primary)" }}
                    title="Select All"
                  />
                </th>
                <th>Candidate</th>
                <th>Requisition</th>
                <th>Match Score</th>
                <th>Matched Skills</th>
                <th>Current Stage</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobApps.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "2.5rem", color: "var(--text-muted)" }}>
                    No candidates match the filter criteria.
                  </td>
                </tr>
              ) : (
                jobApps.map(app => (
                  <tr key={app.id}>
                    <td style={{ width: "42px", textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(app.id)}
                        onChange={(e) => toggleSelectCandidate(app.id, e)}
                        style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "var(--accent-primary)" }}
                        title="Select candidate"
                      />
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                        <img 
                          src={app.studentAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${app.studentName}`} 
                          alt={app.studentName} 
                          style={{ width: "34px", height: "34px", borderRadius: "50%", border: "1px solid var(--border-neutral)" }} 
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{app.studentName}</div>
                          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{app.studentEmail}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>{app.jobTitle}</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{app.appliedDate || "Applied 2d ago"}</div>
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                        <span className={`badge ${app.matchScore >= 85 ? "badge-emerald" : "badge-neutral"}`} style={{ fontSize: "0.78rem" }}>
                          <Sparkles size={11} /> {app.matchScore}%
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem", maxWidth: "260px" }}>
                        {app.matchBreakdown?.essentialMatched?.slice(0, 3).map((s, i) => (
                          <span key={i} className="skill-tag" style={{ fontSize: "0.68rem" }}>{s}</span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <select
                        className="input-control"
                        value={app.status}
                        onChange={(e) => handleStageChange(app.id, e.target.value)}
                        style={{ fontSize: "0.78rem", padding: "0.3rem 0.55rem", height: "32px", width: "auto" }}
                      >
                        {STAGES.map(s => (
                          <option key={s.key} value={s.key}>{s.label}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleViewScorecard(app)}>
                        <Eye size={13} /> View Scorecard
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Candidate Scorecard Modal */}
      {selectedApp && (
        <Modal 
          isOpen={!!selectedApp} 
          onClose={() => setSelectedApp(null)} 
          title={`Candidate Dossier: ${selectedApp.studentName}`} 
          maxWidth="760px"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1.35rem" }}>
            {scoreLoading && (
            <p style={{ color: "var(--text-secondary)" }}>
             Loading ATS score from backend...
              </p>
                )}

             {scoreError && (
               <p style={{ color: "#dc2626" }}>
              Unable to load ATS score: {scoreError}
              </p>
             )}
            
            {/* Header profile summary */}
            <div className="flex-between" style={{ 
              paddingBottom: "1rem", 
              borderBottom: "1px solid var(--border-neutral)" 
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                <img 
                  src={selectedApp.studentAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedApp.studentName}`} 
                  alt={selectedApp.studentName} 
                  style={{ width: "52px", height: "52px", borderRadius: "12px", border: "1px solid var(--border-neutral)", objectFit: "cover" }} 
                />
                <div>
                  <h3 style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>
                    {selectedApp.studentName}
                  </h3>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                    {selectedApp.studentEmail} • Applied for <strong style={{ color: "var(--text-primary)" }}>{selectedApp.jobTitle}</strong>
                  </div>
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{
                    fontSize: "1.75rem",
                    fontWeight: 900,
                    color: (fitScorecard?.overallScore ?? 0) >= 85
                       ? "#16a34a"
                      : "var(--accent-primary)"
                      }}>
                    {scoreLoading
                        ? "..."
                       : fitScorecard?.overallScore != null
                     ? `${fitScorecard.overallScore}%`
                         : "N/A"}
                </div>

                <span className="badge badge-neutral">
                <Sparkles size={11} /> ATS Match Score (60/25/15)
                </span>
              </div>
            </div>

            {/* Pipeline Stage Tracker */}
            <div style={{
              display: "grid",
              gridTemplateColumns: `repeat(${STAGES.length}, 1fr)`,
              gap: "4px",
              padding: "0.75rem",
              background: "var(--bg-subtle)",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-neutral)"
            }}>
              {STAGES.map((s, idx) => {
                const isCurrent = selectedApp.status === s.key;
                const isPast = STAGES.findIndex(x => x.key === selectedApp.status) > idx;

                return (
                  <button
                    key={s.key}
                    onClick={() => handleStageChange(selectedApp.id, s.key)}
                    style={{
                      padding: "0.45rem 0.25rem",
                      borderRadius: "var(--radius-sm)",
                      border: "none",
                      backgroundColor: isCurrent ? "var(--accent-primary)" : (isPast ? "rgba(22, 163, 74, 0.15)" : "transparent"),
                      color: isCurrent ? "#ffffff" : (isPast ? "#16a34a" : "var(--text-muted)"),
                      fontWeight: isCurrent ? 800 : 600,
                      fontSize: "0.72rem",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      textAlign: "center"
                    }}
                  >
                    {isPast && <Check size={11} style={{ display: "inline", marginRight: "2px" }} />}
                    {s.label}
                  </button>
                );
              })}
            </div>

            {/* AI Fit Evaluation Panel */}
            <div className="panel" style={{ 
              padding: "1.1rem", 
              background: "var(--accent-primary-subtle)", 
              borderLeft: "4px solid var(--accent-primary)",
              borderRadius: "var(--radius-md)"
            }}>
              <div style={{ 
                fontWeight: 700, 
                fontSize: "0.86rem", 
                color: "var(--accent-primary)", 
                marginBottom: "0.4rem", 
                display: "flex", 
                alignItems: "center", 
                gap: "0.4rem" 
              }}>
                <Sparkles size={15} /> GenAI Candidate Fit Evaluation:
              </div>
              <p style={{ fontSize: "0.85rem", color: "var(--text-primary)", lineHeight: 1.6, margin: 0 }}>
                {selectedApp.aiSummary || "No AI evaluation summary is available for this application."}
              </p>
            </div>

            {/* Skills match breakdown */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
              <div className="card" style={{ padding: "1rem" }}>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#16a34a", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                  ✓ Matched Competencies:
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.5rem" }}>
                  {selectedApp.matchBreakdown?.essentialMatched?.length > 0 ? (
                    selectedApp.matchBreakdown.essentialMatched.map((s, i) => (
                      <span 
                        key={i} 
                        className="skill-tag" 
                        style={{ color: "#16a34a", background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.2)" }}
                      >
                        ✓ {s}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>No explicit matched skills tagged.</span>
                  )}
                </div>
              </div>

              <div className="card" style={{ padding: "1rem" }}>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#dc2626", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                  ⚠ Recommended Growth Areas:
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.5rem" }}>
                  {selectedApp.matchBreakdown?.essentialMissing?.length > 0 ? (
                    selectedApp.matchBreakdown.essentialMissing.map((s, i) => (
                      <span 
                        key={i} 
                        className="skill-tag" 
                        style={{ color: "#dc2626", background: "rgba(220,38,38,0.08)", borderColor: "rgba(220,38,38,0.2)" }}
                      >
                        ⚠ {s}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: "0.82rem", color: "#16a34a", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <CheckCircle size={14} /> Full requirements coverage verified!
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Modal Actions */}
            <div className="flex-between" style={{ 
              borderTop: "1px solid var(--border-neutral)", 
              paddingTop: "1.1rem",
              marginTop: "0.5rem"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)" }}>Move Stage:</span>
                <select
                  className="input-control"
                  value={selectedApp.status}
                  onChange={(e) => handleStageChange(selectedApp.id, e.target.value)}
                  style={{ width: "auto", fontSize: "0.82rem", padding: "0.35rem 0.75rem", height: "34px" }}
                >
                  {STAGES.map(s => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", gap: "0.6rem" }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSelectedApp(null)}
                >
                  Close
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => handleStageChange(selectedApp.id, "Interview")}
                >
                  <Calendar size={14} /> Schedule Interview (n8n Webhook)
                </button>
              </div>
            </div>

          </div>
        </Modal>
      )}

      {/* Email Composer Modal */}
      {isEmailModalOpen && (
        <EmailComposerModal
          isOpen={isEmailModalOpen}
          onClose={() => setIsEmailModalOpen(false)}
          recipients={selectedCandidatesList}
          defaultJob={activeJob}
          onEmailSent={() => {
            clearSelection();
          }}
        />
      )}

    </div>
  );
}
