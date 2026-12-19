import React, { useState } from "react";
import { useJobs } from "../../context/JobContext";
import { useToast } from "../../context/ToastContext";
import { 
  ShieldCheck, AlertTriangle, Trash2, Eye, MapPin, 
  DollarSign, CheckCircle2, XCircle, Search, Filter,
  Building2, Sparkles, Tag
} from "lucide-react";

export function JobModerationView() {
  const { jobs, deleteJob } = useJobs();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all"); // "all" | "verified" | "flagged"
  const [flaggedJobIds, setFlaggedJobIds] = useState([]);

  const toggleFlagJob = (jobId) => {
    if (flaggedJobIds.includes(jobId)) {
      setFlaggedJobIds(prev => prev.filter(id => id !== jobId));
      showToast("Listing unflagged and restored to compliance status.", "success");
    } else {
      setFlaggedJobIds(prev => [...prev, jobId]);
      showToast("Listing flagged for compliance inspection.", "info");
    }
  };

  const handleDelete = (job) => {
    if (window.confirm(`Are you sure you want to remove ${job.title} at ${job.company}?`)) {
      deleteJob(job.id);
      showToast(`Job listing "${job.title}" removed from platform.`, "success");
    }
  };

  const filteredJobs = jobs.filter(job => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = 
      job.title.toLowerCase().includes(term) ||
      job.company.toLowerCase().includes(term) ||
      (job.location || "").toLowerCase().includes(term);

    const isFlagged = flaggedJobIds.includes(job.id);
    const matchesStatus = 
      filterStatus === "all" ||
      (filterStatus === "verified" && !isFlagged) ||
      (filterStatus === "flagged" && isFlagged);

    return matchesSearch && matchesStatus;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {/* Header & Filter Controls */}
      <div className="panel" style={{ padding: "1.25rem 1.5rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>
              Job Postings Moderation & Content Integrity
            </h3>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
              Verify compensation transparency, audit screening thresholds, and remove non-compliant requisitions.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", minWidth: "240px" }}>
              <input
                type="text"
                className="input-control"
                placeholder="Search job title, company..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                style={{ paddingLeft: "2.3rem", fontSize: "0.82rem" }}
              />
              <Search size={14} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            </div>

            <div style={{ display: "flex", gap: "0.35rem" }}>
              <button
                className={`btn btn-sm ${filterStatus === "all" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setFilterStatus("all")}
                style={{ fontSize: "0.75rem" }}
              >
                All ({jobs.length})
              </button>
              <button
                className={`btn btn-sm ${filterStatus === "verified" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setFilterStatus("verified")}
                style={{ fontSize: "0.75rem" }}
              >
                Audited & Active
              </button>
              <button
                className={`btn btn-sm ${filterStatus === "flagged" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setFilterStatus("flagged")}
                style={{ fontSize: "0.75rem", color: flaggedJobIds.length > 0 ? "#ef4444" : undefined }}
              >
                Flagged ({flaggedJobIds.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Job Moderation List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {filteredJobs.map(job => {
          const isFlagged = flaggedJobIds.includes(job.id);

          return (
            <div 
              key={job.id} 
              className="card"
              style={{
                padding: "1.25rem 1.5rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
                borderColor: isFlagged ? "rgba(239, 68, 68, 0.4)" : "var(--border-subtle)"
              }}
            >
              <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                <img 
                  src={job.logo || "https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=120&auto=format&fit=crop&q=80"} 
                  alt={job.company} 
                  style={{ width: "46px", height: "46px", borderRadius: "var(--radius-md)", objectFit: "cover", border: "1px solid var(--border-subtle)" }} 
                />
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <h4 style={{ fontSize: "1.05rem", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>{job.title}</h4>
                    <span 
                      className={`badge ${isFlagged ? "badge-rose" : "badge-emerald"}`}
                      style={{ fontSize: "0.68rem" }}
                    >
                      {isFlagged ? "⚠ Flagged for Audit" : "✓ Verified & Audited"}
                    </span>
                    <span className="badge badge-indigo" style={{ fontSize: "0.68rem" }}>
                      Threshold: {job.screeningThreshold || 75}%
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "0.85rem", fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.25rem", flexWrap: "wrap" }}>
                    <span><strong style={{ color: "var(--text-primary)" }}>{job.company}</strong></span>
                    <span>•</span>
                    <span><MapPin size={12} style={{ display: "inline" }} /> {job.location}</span>
                    <span>•</span>
                    <span><DollarSign size={12} style={{ display: "inline" }} /> {job.salary}</span>
                    <span>•</span>
                    <span>Type: {job.type || "Full-time"}</span>
                  </div>
                </div>
              </div>

              {/* Admin Actions */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => toggleFlagJob(job.id)}
                  style={{ fontSize: "0.72rem", color: isFlagged ? "#16a34a" : "#d97706" }}
                >
                  <AlertTriangle size={13} /> {isFlagged ? "Resolve Flag" : "Flag Listing"}
                </button>

                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleDelete(job)}
                  style={{ color: "#ef4444", fontSize: "0.72rem" }}
                  title="Remove Listing"
                >
                  <Trash2 size={13} /> Remove Listing
                </button>
              </div>
            </div>
          );
        })}

        {filteredJobs.length === 0 && (
          <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>
            <ShieldCheck size={40} style={{ opacity: 0.25, margin: "0 auto 0.75rem" }} />
            <p style={{ margin: 0 }}>No job postings match the filter.</p>
          </div>
        )}
      </div>

    </div>
  );
}
