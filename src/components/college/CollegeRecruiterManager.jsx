import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { useAutomation } from "../../context/AutomationContext";
import { 
  Briefcase, CheckCircle2, ShieldCheck, Building2, 
  MapPin, DollarSign, Plus, Check, Clock, ExternalLink 
} from "lucide-react";

export function CollegeRecruiterManager({ onOpenScheduleDrive }) {
  const { currentUser } = useAuth();
  const { recruiters, approveRecruiterPartner, campusDrives } = useJobs();
  const { triggerWorkflow } = useAutomation();

  const handleApprovePartner = (recruiter) => {
    approveRecruiterPartner(recruiter.id, currentUser?.id || "col_1");
    
    // Trigger n8n notification for recruiter approval
    triggerWorkflow("wf_3", {
      event: "Corporate Partner Authorization Approved",
      company: recruiter.company,
      college: currentUser?.name || "Stanford University",
      status: "Authorized for Campus Hiring"
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {/* Header Banner */}
      <div className="panel" style={{ padding: "1.25rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text-primary)" }}>Corporate Partnerships & Visiting Recruiters</h3>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
              Authorize corporate partners, review eligibility CTC criteria, and schedule on-campus drives.
            </p>
          </div>

          <button 
            className="btn btn-primary btn-sm"
            onClick={onOpenScheduleDrive}
          >
            <Plus size={15} /> Schedule New Campus Drive
          </button>
        </div>
      </div>

      {/* Recruiter Partners Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.25rem" }}>
        {recruiters.map(recruiter => {
          const partnership = recruiter.collegePartnerships?.find(p => p.collegeId === (currentUser?.id || "col_1"));
          const isApproved = partnership?.status === "Approved";
          const recruiterDrives = campusDrives.filter(d => d.recruiterId === recruiter.id);

          return (
            <div key={recruiter.id} className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1rem" }}>
              <div>
                
                <div className="flex-between" style={{ alignItems: "flex-start", marginBottom: "0.75rem" }}>
                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <img 
                      src={recruiter.avatar} 
                      alt={recruiter.name} 
                      style={{ width: "44px", height: "44px", borderRadius: "10px", objectFit: "cover", border: "1px solid var(--border-subtle)" }} 
                    />
                    <div>
                      <h4 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-primary)" }}>{recruiter.company}</h4>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{recruiter.name} ({recruiter.title})</div>
                    </div>
                  </div>

                  {isApproved ? (
                    <span className="badge badge-emerald"><CheckCircle2 size={12} /> Authorized</span>
                  ) : (
                    <span className="badge badge-amber"><Clock size={12} /> Pending Review</span>
                  )}
                </div>

                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.75rem" }}>
                  <strong>Hiring Team:</strong> {recruiter.hiringTeam}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", fontSize: "0.75rem" }}>
                  <span className="badge badge-emerald">{recruiter.activeJobsCount} Active Roles</span>
                  <span className="badge badge-emerald">{recruiterDrives.length} Campus Drives</span>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="flex-between" style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "0.75rem" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {recruiter.email}
                </span>

                {isApproved ? (
                  <button 
                    className="btn btn-secondary btn-sm"
                    onClick={onOpenScheduleDrive}
                    style={{ fontSize: "0.75rem" }}
                  >
                    Schedule Drive
                  </button>
                ) : (
                  <button 
                    className="btn btn-primary btn-sm"
                    onClick={() => handleApprovePartner(recruiter)}
                    style={{ fontSize: "0.75rem" }}
                  >
                    <Check size={13} /> Approve Campus Access
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
