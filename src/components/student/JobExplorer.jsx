import React, { useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { useToast } from "../../context/ToastContext";
import { useAutomation } from "../../context/AutomationContext";
import { calculateJobMatch } from "../../services/aiEngine";
import { JobDetailModal } from "./JobDetailModal";
import { 
  Search, Filter, Sparkles, MapPin, DollarSign, 
  Briefcase, CheckCircle, ChevronRight, Bookmark,
  Award, Building2, Calendar, Star, ChevronDown, CheckCircle2
} from "lucide-react";

export function JobExplorer() {
  const { currentUser, addNotification } = useAuth();
  const { 
    jobs, applications, savedJobIds, toggleSaveJob, applyForJob
  } = useJobs();
  const { triggerWorkflow } = useAutomation();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState("all");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState("all");
  const [selectedLocationFilter, setSelectedLocationFilter] = useState("all");
  const [selectedSkillFilter, setSelectedSkillFilter] = useState("all");
  const [minMatchFilter, setMinMatchFilter] = useState(0);

  const [selectedJob, setSelectedJob] = useState(null);

  // Extract unique locations and employment types
  const locations = useMemo(() => ["all", ...new Set(jobs.map(j => j.location).filter(Boolean))], [jobs]);
  const employmentTypes = useMemo(() => ["all", "Full-time", "Internship", "Contract"], []);
  
  // Extract all unique skills across jobs for filter pills
  const allSkills = useMemo(() => Array.from(new Set(jobs.flatMap(j => [...(j.essentialSkills || []), ...(j.secondarySkills || [])]))).slice(0, 10), [jobs]);

  const appliedJobIds = useMemo(() => {
    const sid = currentUser?.id || currentUser?._id;
    return applications
      .filter(a => {
        const studentMatch = (sid && (a.studentId === sid || String(a.studentId) === String(sid))) ||
                             (currentUser?.email && a.studentEmail === currentUser.email);
        return studentMatch;
      })
      .map(a => String(a.jobId));
  }, [applications, currentUser]);

  // Filter & score jobs
  const scoredAndFilteredJobs = useMemo(() => {
    return jobs.map(job => {
      const match = calculateJobMatch(currentUser?.skills || [], job, currentUser?.resumeScore || 85);
      return { ...job, calculatedMatch: match };
    }).filter(job => {
      // Search match
      const term = searchTerm.toLowerCase();
      const matchesSearch = 
        job.title.toLowerCase().includes(term) ||
        job.company.toLowerCase().includes(term) ||
        job.description?.toLowerCase().includes(term) ||
        (job.essentialSkills || []).some(s => s.toLowerCase().includes(term));
      
      // Location filter
      const matchesLocation = selectedLocationFilter === "all" || job.location === selectedLocationFilter;

      // Type filter
      const matchesType = selectedTypeFilter === "all" || (job.type || "").toLowerCase().includes(selectedTypeFilter.toLowerCase());

      // Skill filter
      const matchesSkill = selectedSkillFilter === "all" || 
        [...(job.essentialSkills || []), ...(job.secondarySkills || [])].some(s => s.toLowerCase() === selectedSkillFilter.toLowerCase());

      // Min match score filter
      const matchesScore = job.calculatedMatch.score >= minMatchFilter;

      return matchesSearch && matchesLocation && matchesType && matchesSkill && matchesScore;
    }).sort((a, b) => b.calculatedMatch.score - a.calculatedMatch.score);
  }, [jobs, currentUser, searchTerm, selectedLocationFilter, selectedTypeFilter, selectedSkillFilter, minMatchFilter]);

  const handleApply = async (job, e) => {
    if (e) e.stopPropagation();
    if (!currentUser) return;

    const res = await applyForJob(job, currentUser);
    if (res.success) {
      showToast(`Applied for ${job.title} at ${job.company}! ✓`, "success");
      if (addNotification) {
        addNotification("Application Submitted", `Your application for ${job.title} at ${job.company} was submitted. AI Match score: ${job.calculatedMatch?.score || 85}%.`);
      }
      // n8n trigger
      triggerWorkflow("wf_1", {
        candidate: currentUser.name,
        email: currentUser.email,
        job: job.title,
        company: job.company,
        score: job.calculatedMatch?.score || 85,
        threshold: job.screeningThreshold || 75,
        outcome: job.calculatedMatch?.passedThreshold ? "AI Screened & Passed" : "Queued for Manual Review"
      });
    } else {
      showToast(res.message || "Already applied to this job!", "info");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {/* Search & Multi-Filter Controls Bar */}
      <div className="panel" style={{ padding: "1.5rem" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          
          {/* Top Row: Search & Min Match */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ position: "relative" }}>
              <input 
                type="text"
                className="input-control"
                placeholder="Search by role title, company, skills, or keywords (e.g. React, Python, Stripe, AI)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: "2.5rem" }}
              />
              <Search size={18} style={{ position: "absolute", left: "0.9rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            </div>

            {/* Min Match % Slider */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: "220px", background: "var(--bg-primary)", padding: "0.45rem 0.85rem", borderRadius: "var(--radius-md)", border: "1px solid var(--border-subtle)" }}>
              <Sparkles size={16} color="var(--accent-primary)" />
              <div style={{ flex: 1 }}>
                <div className="flex-between" style={{ fontSize: "0.72rem", marginBottom: "2px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Min AI Match:</span>
                  <strong style={{ color: "#16a34a" }}>{minMatchFilter}%+</strong>
                </div>
                <input 
                  type="range"
                  min="0"
                  max="90"
                  step="5"
                  value={minMatchFilter}
                  onChange={(e) => setMinMatchFilter(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "var(--accent-primary)", cursor: "pointer" }}
                />
              </div>
            </div>
          </div>

          {/* Second Row: Dropdown Filters */}
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700 }}>
              <Filter size={14} /> FILTERS:
            </div>

            {/* Employment Type */}
            <select 
              className="input-control"
              value={selectedTypeFilter}
              onChange={e => setSelectedTypeFilter(e.target.value)}
              style={{ padding: "0.35rem 0.75rem", fontSize: "0.78rem", width: "auto" }}
            >
              <option value="all">All Employment Types</option>
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
            </select>

            {/* Location */}
            <select 
              className="input-control"
              value={selectedLocationFilter}
              onChange={e => setSelectedLocationFilter(e.target.value)}
              style={{ padding: "0.35rem 0.75rem", fontSize: "0.78rem", width: "auto" }}
            >
              <option value="all">All Locations</option>
              {locations.filter(l => l !== "all").map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>

            {/* Reset Filters */}
            {(searchTerm || selectedTypeFilter !== "all" || selectedLocationFilter !== "all" || selectedSkillFilter !== "all" || minMatchFilter > 0) && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedTypeFilter("all");
                  setSelectedLocationFilter("all");
                  setSelectedSkillFilter("all");
                  setMinMatchFilter(0);
                }}
                style={{ fontSize: "0.72rem", padding: "0.3rem 0.6rem" }}
              >
                Reset Filters
              </button>
            )}

            <div style={{ marginLeft: "auto", fontSize: "0.78rem", color: "var(--text-muted)" }}>
              Found <strong>{scoredAndFilteredJobs.length}</strong> matching roles
            </div>
          </div>

          {/* Quick Skill Filter Pills */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap", paddingTop: "0.75rem", borderTop: "1px solid var(--border-subtle)" }}>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Quick Skills:</span>
            <button
              onClick={() => setSelectedSkillFilter("all")}
              className={`btn btn-sm ${selectedSkillFilter === "all" ? "btn-primary" : "btn-secondary"}`}
              style={{ fontSize: "0.72rem", padding: "0.2rem 0.55rem" }}
            >
              All Skills
            </button>
            {allSkills.map((skill, i) => (
              <button
                key={i}
                onClick={() => setSelectedSkillFilter(skill)}
                className={`btn btn-sm ${selectedSkillFilter === skill ? "btn-primary" : "btn-secondary"}`}
                style={{ fontSize: "0.72rem", padding: "0.2rem 0.55rem" }}
              >
                {skill}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Recommended Jobs Feed */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: "1.25rem" }}>
        {scoredAndFilteredJobs.map(job => {
          const match = job.calculatedMatch;
          const isApplied = appliedJobIds.includes(String(job.id)) || (job._id && appliedJobIds.includes(String(job._id)));
          const isSaved = savedJobIds.includes(job.id);
          const isTopMatch = match.score >= 85;

          return (
            <div 
              key={job.id} 
              className="card" 
              style={{
                padding: "1.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
                cursor: "pointer",
                borderColor: isTopMatch ? "rgba(22,163,74,0.35)" : "var(--border-subtle)",
                position: "relative"
              }}
              onClick={() => setSelectedJob(job)}
            >
              {/* Top Banner Pill */}
              {isTopMatch && (
                <div style={{
                  display: "flex", alignItems: "center", gap: "0.35rem",
                  fontSize: "0.7rem", fontWeight: 800, color: "#16a34a",
                  background: "rgba(22, 163, 74, 0.08)",
                  padding: "0.25rem 0.6rem", borderRadius: "var(--radius-sm)", width: "fit-content"
                }}>
                  <Star size={11} fill="#16a34a" /> TOP AI RECOMMENDATION
                </div>
              )}

              {/* Header Info */}
              <div className="flex-between" style={{ alignItems: "flex-start", gap: "1rem" }}>
                <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                  <img 
                    src={job.logo || "https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=120&auto=format&fit=crop&q=80"} 
                    alt={job.company} 
                    style={{ width: "46px", height: "46px", borderRadius: "var(--radius-md)", objectFit: "cover", border: "1px solid var(--border-subtle)" }}
                  />
                  <div>
                    <h4 style={{ fontWeight: 800, fontSize: "1.05rem", margin: 0, color: "var(--text-primary)" }}>{job.title}</h4>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                      <strong style={{ color: "var(--text-primary)" }}>{job.company}</strong>
                    </div>
                  </div>
                </div>

                {/* Circular Score Badge */}
                <div style={{
                  width: "48px", height: "48px", borderRadius: "50%",
                  background: `${match.fitColor}15`,
                  border: `2px solid ${match.fitColor}`,
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                  flexShrink: 0
                }}>
                  <span style={{ fontSize: "0.82rem", fontWeight: 900, color: match.fitColor, lineHeight: 1 }}>{match.score}%</span>
                  <span style={{ fontSize: "0.55rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Match</span>
                </div>
              </div>

              {/* Meta details */}
              <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.78rem", color: "var(--text-muted)", flexWrap: "wrap" }}>
                <span><MapPin size={12} style={{ display: "inline" }} /> {job.location}</span>
                <span>•</span>
                <span><DollarSign size={12} style={{ display: "inline" }} /> {job.salary}</span>
                <span>•</span>
                <span><Briefcase size={12} style={{ display: "inline" }} /> {job.type || "Full-time"}</span>
              </div>

              {/* Skills Tags */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                {job.essentialSkills?.slice(0, 4).map((s, i) => {
                  const hasSkill = (currentUser?.skills || []).some(sk => sk.toLowerCase() === s.toLowerCase());
                  return (
                    <span 
                      key={i} 
                      className={`skill-tag ${hasSkill ? "matched" : ""}`}
                      style={{ fontSize: "0.7rem", padding: "0.15rem 0.45rem" }}
                    >
                      {hasSkill ? "✓ " : ""}{s}
                    </span>
                  );
                })}
                {job.essentialSkills?.length > 4 && (
                  <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", alignSelf: "center" }}>
                    +{job.essentialSkills.length - 4} more
                  </span>
                )}
              </div>

              {/* AI Explainability Snippet ("Why this job is suitable") */}
              <div style={{
                background: "var(--bg-primary)",
                borderRadius: "var(--radius-md)",
                padding: "0.65rem 0.75rem",
                fontSize: "0.76rem",
                lineHeight: 1.5,
                color: "var(--text-secondary)",
                borderLeft: `3px solid ${match.fitColor}`,
                borderTop: "1px solid var(--border-subtle)",
                borderRight: "1px solid var(--border-subtle)",
                borderBottom: "1px solid var(--border-subtle)"
              }}>
                <strong style={{ color: match.fitColor }}>Why this role fits: </strong>
                {match.summary || "Strong alignment with your core technical competencies and background."}
              </div>

              {/* Card Footer: 1-Click Apply & Save */}
              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: "1px solid var(--border-subtle)",
                paddingTop: "0.75rem",
                marginTop: "auto"
              }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSaveJob(job.id);
                  }}
                  style={{ fontSize: "0.72rem" }}
                >
                  <Bookmark size={13} fill={isSaved ? "currentColor" : "none"} /> {isSaved ? "Saved" : "Save"}
                </button>

                {isApplied ? (
                  <span style={{ color: "#16a34a", fontSize: "0.78rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.3rem" }}>
                    <CheckCircle2 size={14} /> Applied ✓
                  </span>
                ) : (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={(e) => handleApply(job, e)}
                    style={{ fontSize: "0.75rem" }}
                  >
                    <Sparkles size={13} /> 1-Click Apply
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {scoredAndFilteredJobs.length === 0 && (
          <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "4rem", color: "var(--text-muted)" }}>
            <Briefcase size={40} style={{ opacity: 0.2, marginBottom: "0.75rem" }} /><br />
            No jobs match the current filters. Try relaxing search or lowering the minimum match threshold.
          </div>
        )}
      </div>

      {/* Detailed Modal view on click */}
      <JobDetailModal
        isOpen={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        job={selectedJob}
      />

    </div>
  );
}
