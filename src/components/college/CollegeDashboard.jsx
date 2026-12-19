import React from "react";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { StatCard } from "../common/StatCard";
import { 
  GraduationCap, Users, Briefcase, Award, 
  Sparkles, Calendar, TrendingUp, CheckCircle2, ArrowRight, Plus 
} from "lucide-react";

export function CollegeDashboard({ onNavigateTab, onOpenScheduleDrive }) {
  const { currentUser } = useAuth();
  const { students, campusDrives, recruiters, applications } = useJobs();

  const collegeStudents = students.filter(s => 
    currentUser ? (s.collegeId === currentUser.id || s.collegeName === currentUser.name) : true
  );

  const placedCount = collegeStudents.filter(s => s.placementStatus === "Placed").length;
  const eligibleCount = collegeStudents.filter(s => s.eligibilityCleared).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      
      {/* Top Banner */}
      <div className="panel" style={{ padding: "1.75rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1.25rem" }}>
          
          <div style={{ display: "flex", gap: "1.25rem", alignItems: "center" }}>
            <img 
              src={currentUser?.logo || "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100"} 
              alt={currentUser?.name} 
              style={{ width: "60px", height: "60px", borderRadius: "12px", objectFit: "cover", border: "1px solid var(--border-subtle)" }}
            />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <h2 style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--text-primary)" }}>{currentUser?.name || "University Placement Cell"}</h2>
                <span className="badge badge-emerald"><CheckCircle2 size={12} /> {currentUser?.accreditation || "Accredited University"}</span>
              </div>
              <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                {currentUser?.headName} • {currentUser?.headTitle || "Head of Training & Placement Cell"}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button 
              className="btn btn-primary"
              onClick={onOpenScheduleDrive}
            >
              <Plus size={16} /> Schedule Campus Drive
            </button>
          </div>

        </div>
      </div>

      {/* KPI Stats Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
        <StatCard 
          title="Placement Conversion Rate" 
          value={currentUser?.placementRate || "91.4%"} 
          subtitle={`${placedCount} students placed`} 
          icon={Award} 
          color="emerald" 
          trend="+5.2% vs last year" 
        />
        <StatCard 
          title="Total Registered Batch" 
          value={collegeStudents.length} 
          subtitle={`${eligibleCount} cleared for drives`} 
          icon={GraduationCap} 
          color="indigo" 
          trend="100% verified GPAs" 
        />
        <StatCard 
          title="Visiting Enterprise Partners" 
          value={recruiters.length} 
          subtitle="Top Tier AI & Tech Firms" 
          icon={Briefcase} 
          color="cyan" 
          trend="Stripe, OpenAI, Google" 
        />
        <StatCard 
          title="Average CTC Package" 
          value={currentUser?.averagePackage || "$152,000"} 
          subtitle={`Highest: ${currentUser?.highestPackage || "$225,000"}`} 
          icon={TrendingUp} 
          color="amber" 
          trend="Top Tier Tech" 
        />
      </div>

      {/* Active Campus Drives & Recruiter Coordination */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "1.5rem" }}>
        
        {/* On-Campus Drives Calendar */}
        <div className="panel" style={{ padding: "1.5rem" }}>
          <div className="flex-between" style={{ marginBottom: "1.25rem" }}>
            <div>
              <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--text-primary)" }}>Upcoming On-Campus Placement Drives</h3>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Coordinated with verified corporate recruiters and linked with student majors.
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigateTab("drives")}>
              View All
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {campusDrives.map(drive => (
              <div key={drive.id} className="card" style={{ padding: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <h4 style={{ fontSize: "0.98rem", fontWeight: 700, color: "var(--text-primary)" }}>{drive.title}</h4>
                    <span className="badge badge-emerald">{drive.status}</span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "0.3rem" }}>
                    <span><strong>Company:</strong> {drive.company}</span>
                    <span>•</span>
                    <span><Calendar size={12} style={{ display: "inline" }} /> {drive.driveDate}</span>
                    <span>•</span>
                    <span><strong>Min GPA:</strong> {drive.minGpaRequirement}</span>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--accent-primary)" }}>{drive.salaryOffer}</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{drive.registeredCandidatesCount} Candidates Registered</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick TPO Governance Panel */}
        <div className="panel" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--text-primary)" }}>Placement Cell Governance</h3>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              The College TPO gateway maintains strict control over student clearances, verifies official GPA transcripts, and ensures visiting companies meet compensation thresholds.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1.25rem" }}>
              <div 
                onClick={() => onNavigateTab("students")} 
                className="card flex-between" 
                style={{ padding: "0.75rem 1rem", cursor: "pointer" }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-primary)" }}>Student Eligibility Manager</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Clear or put student drive access on hold</div>
                </div>
                <ArrowRight size={16} color="var(--accent-primary)" />
              </div>

              <div 
                onClick={() => onNavigateTab("recruiters")} 
                className="card flex-between" 
                style={{ padding: "0.75rem 1rem", cursor: "pointer" }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-primary)" }}>Recruiter Partner Authorizations</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Authorize enterprise campus visits & slots</div>
                </div>
                <ArrowRight size={16} color="var(--accent-primary)" />
              </div>
            </div>
          </div>

          <div style={{
            marginTop: "1.5rem",
            background: "var(--bg-primary)",
            border: "1px solid var(--border-subtle)",
            padding: "0.85rem",
            borderRadius: "var(--radius-md)",
            fontSize: "0.78rem",
            color: "var(--text-secondary)"
          }}>
            <GraduationCap size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px", color: "var(--accent-primary)" }} />
            <strong>Tier-1 NAAC / ABET Integration:</strong> Automated audit records synced with institutional accreditation frameworks.
          </div>
        </div>

      </div>

    </div>
  );
}
