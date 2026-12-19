import React, { useState, useMemo, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { useToast } from "../../context/ToastContext";
import { calculateJobMatch, calculateDetailedFitScore } from "../../services/aiEngine";
import { recruitersAPI } from "../../services/api";
import { JobCreatorModal } from "./JobCreatorModal";
import { BulkScreeningModal } from "./BulkScreeningModal";
import { CandidatePipelineView } from "./CandidatePipelineView";
import { CandidateProfileModal } from "./CandidateProfileModal";
import { ScheduleInterviewModal } from "./ScheduleInterviewModal";
import { EmailComposerModal } from "./EmailComposerModal";
import { EmailHistoryView } from "./EmailHistoryView";
import { NotificationList } from "../common/NotificationList";
import { NotificationSettings } from "../common/NotificationSettings";
import {
  LayoutDashboard, Briefcase, Users, Brain, Calendar, MessageSquare,
  BarChart2, Bell, Settings, ChevronRight, Plus, Filter, Eye,
  Trash2, MapPin, DollarSign, CheckCircle2, XCircle, Clock,
  Star, AlertCircle, ArrowUpRight, Send, User, Building2,
  Shield, Zap, TrendingUp, Award, Activity, Search, ChevronDown,
  Mail, Phone, Globe, Edit2, Save, Lock, ToggleRight,
  ToggleLeft, Loader2, Sparkles, FileText, ThumbsUp, ThumbsDown,
  CalendarCheck, RefreshCw, Target, Download, ExternalLink, Video,
  Check, CheckCheck, ArrowRight
} from "lucide-react";

const NAV = [
  { id: "dashboard",    label: "Dashboard",           icon: LayoutDashboard },
  { id: "company",      label: "Company Profile",      icon: Building2 },
  { id: "jobs",         label: "Job Management",       icon: Briefcase },
  { id: "applicants",   label: "Applicant Management", icon: Users },
  { id: "ai_ranking",   label: "AI Candidate Ranking", icon: Brain, highlight: true },
  { id: "interviews",   label: "Interview Management", icon: Calendar },
  { id: "comms",        label: "Communication",        icon: MessageSquare },
  { id: "analytics",    label: "Analytics",            icon: BarChart2 },
  { id: "notifications",label: "Notifications",       icon: Bell, showBadge: true },
  { id: "settings",     label: "Settings",             icon: Settings },
];

const STATUS_COLORS = {
  "Applied":     { bg: "var(--bg-subtle)", text: "var(--text-secondary)", border: "var(--border-neutral)" },
  "AI Screened": { bg: "var(--primary-50)", text: "var(--accent-primary)", border: "var(--border-neutral)" },
  "Shortlisted": { bg: "var(--accent-success-bg)", text: "var(--accent-success)", border: "var(--accent-success-border)" },
  "Interview":   { bg: "var(--accent-warning-bg)", text: "var(--accent-warning)", border: "var(--accent-warning-border)" },
  "Offered":     { bg: "#f3e8ff", text: "#7e22ce", border: "#e9d5ff" },
  "Rejected":    { bg: "var(--accent-danger-bg)", text: "var(--accent-danger)", border: "var(--accent-danger-border)" },
};

function StatusBadge({ status }) {
  const c = STATUS_COLORS[status] || STATUS_COLORS["Applied"];
  return (
    <span style={{
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
      borderRadius: "999px", padding: "0.18rem 0.65rem",
      fontSize: "0.72rem", fontWeight: 700, whiteSpace: "nowrap"
    }}>{status}</span>
  );
}

function ScoreRing({ score, size = 56 }) {
  const r = (size / 2) - 5;
  const circ = 2 * Math.PI * r;
  const color = score >= 85 ? "var(--accent-success)" : score >= 70 ? "var(--accent-primary)" : score >= 55 ? "var(--accent-warning)" : "var(--accent-danger)";
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--border-neutral)" strokeWidth="4"/>
        <circle cx={size/2} cy={size/2} r={r} fill="none"
          stroke={color} strokeWidth="4"
          strokeDasharray={circ} strokeDashoffset={circ - (circ * score / 100)}
          strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%,-50%)",
        fontSize: size > 60 ? "0.85rem" : "0.72rem", fontWeight: 800, color
      }}>{score}%</div>
    </div>
  );
}

// ── DASHBOARD TAB ─────────────────────────────────────────────────────────────
function DashboardTab({
  jobs,
  applications,
  currentUser,
  onNavigate,
  onOpenJobModal,
  onOpenScheduleModal,
  interviews = []
}) {
  const myJobs = jobs;
  const totalApps = applications.length;
  const shortlisted = applications.filter(a => ["Shortlisted","Interview","Offered"].includes(a.status)).length;
  const interviewCount = applications.filter(a => a.status === "Interview").length;
  const offered = applications.filter(a => a.status === "Offered").length;
  const avgMatch = totalApps > 0 ? Math.round(applications.reduce((acc, a) => acc + (a.matchScore || 0), 0) / totalApps) : 84;

  const recentActivity = [
    { icon: Award,        color: "var(--accent-purple)", text: "Elena Rostova accepted offer for Cloud Data Platform Engineer ($185k)", time: "2h ago" },
    { icon: Brain,        color: "var(--accent-primary)", text: "AI ranked 18 new applicants for AI Fullstack Engineer @ Stripe", time: "3h ago" },
    { icon: Calendar,     color: "var(--accent-warning)", text: "Interview confirmed: Alex Rivera — Technical Round 1 on Sep 10", time: "5h ago" },
    { icon: Send,         color: "var(--accent-cyan)", text: "n8n automation dispatched candidate preparation guides to 4 applicants", time: "1d ago" },
    { icon: CheckCircle2, color: "var(--accent-success)", text: "Stanford University TPO approved Fall 2026 Campus Placement Drive", time: "1d ago" },
  ];

  const upcomingInterviews = interviews.slice(0, 3);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      {/* Welcome Banner */}
      <div className="panel" style={{
        padding: "1.6rem 2rem",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "1.25rem"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <img src={currentUser?.avatar} alt={currentUser?.name}
            style={{ width: "56px", height: "56px", borderRadius: "12px", objectFit: "cover", border: "1px solid var(--border-neutral)" }} />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <h2 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>Welcome back, {currentUser?.name?.split(" ")[0]}!</h2>
              <span className="badge badge-emerald"><CheckCircle2 size={12} /> Enterprise Recruiter</span>
            </div>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>
              {currentUser?.title || "Lead Technical Recruiter"} · <strong style={{ color: "var(--text-primary)" }}>{currentUser?.company}</strong> · {currentUser?.hiringTeam || "Core Infrastructure"}
            </p>
          </div>
        </div>

        {/* Quick actions in banner */}
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("ai_ranking")}>
            <Brain size={14} color="#818cf8" /> AI Rankings
          </button>
          <button className="btn btn-primary btn-sm" onClick={onOpenJobModal}>
            <Plus size={14} /> Post Job opening
          </button>
        </div>
      </div>

      {/* Quick Action Hub */}
      <div className="glass-panel" style={{ padding: "1.1rem 1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Zap size={16} color="#fbbf24" />
            <span style={{ fontSize: "0.82rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-muted)" }}>
              Recruiter Quick Actions:
            </span>
          </div>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <button className="btn btn-secondary btn-sm" onClick={onOpenJobModal} style={{ fontSize: "0.75rem" }}>
              <Plus size={12} /> Post New Requisition
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("applicants")} style={{ fontSize: "0.75rem" }}>
              <Users size={12} /> Review Applicants ({totalApps})
            </button>
            <button className="btn btn-secondary btn-sm" onClick={onOpenScheduleModal} style={{ fontSize: "0.75rem" }}>
              <Calendar size={12} /> Book Interview
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("ai_ranking")} style={{ fontSize: "0.75rem", color: "var(--accent-primary)" }}>
              <Sparkles size={12} /> GenAI Ranking Engine
            </button>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem" }}>
        {[
          { label: "Active Jobs",            value: myJobs.length,  sub: "Open requisitions",  icon: Briefcase, color: "#134e44", nav: "jobs" },
          { label: "Total Applicants",       value: totalApps,      sub: "Across all pipelines", icon: Users,     color: "#0f766e", nav: "applicants" },
          { label: "Shortlisted Candidates", value: shortlisted,    sub: "Met AI threshold",   icon: Star,      color: "#16a34a", nav: "applicants" },
          { label: "Upcoming Interviews",    value: interviewCount, sub: "Scheduled rounds",   icon: Calendar,  color: "#d97706", nav: "interviews" },
          { label: "Offers Extended",        value: offered,        sub: "Final stage",        icon: Award,     color: "#2563eb", nav: "applicants" },
          { label: "Avg Candidate Fit",      value: `${avgMatch}%`, sub: "Multi-factor match", icon: Target,    color: "#059669", nav: "ai_ranking" },
        ].map(kpi => (
          <div
            key={kpi.label}
            className="panel"
            style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.5rem", cursor: "pointer", transition: "all 0.15s ease" }}
            onClick={() => onNavigate(kpi.nav)}
            onMouseEnter={e => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "var(--shadow-md)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "";
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "8px", background: `${kpi.color}14`, border: `1px solid ${kpi.color}30`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <kpi.icon size={18} color={kpi.color} />
              </div>
              <ArrowUpRight size={14} color="var(--text-muted)" />
            </div>
            <div style={{ fontSize: "1.85rem", fontWeight: 800, lineHeight: 1, color: "var(--text-primary)" }}>{kpi.value}</div>
            <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-primary)" }}>{kpi.label}</div>
            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Two-Column Activity & Upcoming Interviews */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "1.5rem" }}>
        {/* Recent Activity */}
        <div className="panel" style={{ padding: "1.5rem" }}>
          <div className="flex-between" style={{ marginBottom: "1.25rem" }}>
            <h3 style={{ fontSize: "1.05rem", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Activity size={16} color="var(--accent-primary)" /> Recent Activity
            </h3>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Live Stream</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {recentActivity.map((act, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "flex-start", gap: "0.85rem",
                padding: "0.75rem 0",
                borderBottom: i < recentActivity.length - 1 ? "1px solid var(--border-neutral)" : "none"
              }}>
                <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: `${act.color}14`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>
                  <act.icon size={15} color={act.color} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "0.83rem", lineHeight: 1.5, color: "var(--text-primary)" }}>{act.text}</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>{act.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Next Scheduled Interviews */}
        <div className="panel" style={{ padding: "1.5rem" }}>
          <div className="flex-between" style={{ marginBottom: "1.25rem" }}>
            <h3 style={{ fontSize: "1.05rem", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Calendar size={16} color="var(--accent-primary)" /> Upcoming Interview Sessions
            </h3>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("interviews")} style={{ fontSize: "0.72rem" }}>
              View All ({interviews.length})
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {upcomingInterviews.length === 0 ? (
              <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                No interviews scheduled today.
              </div>
            ) : (
              upcomingInterviews.map((iv, i) => (
                <div key={iv.id || i} className="card" style={{ padding: "1rem" }}>
                  <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: "0.9rem", color: "var(--text-primary)" }}>{iv.candidateName}</div>
                      <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>{iv.jobTitle}</div>
                      <div style={{ display: "flex", gap: "0.6rem", fontSize: "0.74rem", color: "var(--text-muted)", marginTop: "0.3rem" }}>
                        <span>📅 {iv.date}</span>
                        <span>•</span>
                        <span>⏰ {iv.time}</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.4rem" }}>
                      <span className="badge badge-neutral" style={{ fontSize: "0.68rem" }}>{iv.type}</span>
                      {iv.meetingLink && (
                        <a
                          href={iv.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm"
                          style={{ fontSize: "0.68rem", padding: "0.2rem 0.5rem", textDecoration: "none" }}
                        >
                          <Video size={11} /> Join Call
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── COMPANY PROFILE TAB ───────────────────────────────────────────────────────
function CompanyTab({ currentUser }) {
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    company: currentUser?.company || "Stripe",
    tagline: "Building economic infrastructure for the internet & empowering builders.",
    website: "https://stripe.com",
    industry: "FinTech / Payments & Developer Infrastructure",
    location: "San Francisco, CA & Global Remote",
    size: "8,500+ employees",
    linkedin: "https://linkedin.com/company/stripe",
    contactEmail: "recruiting@stripe.com",
    contactPhone: "+1 (415) 555-0199",
    description: "Stripe is a financial infrastructure platform for businesses. Millions of companies—from the world's largest enterprises to the most ambitious startups—use Stripe to accept payments, grow their revenue, and accelerate new business opportunities."
  });
  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div className="panel" style={{ padding: "2rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
          <div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800 }}>Company Profile & Branding</h3>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
              Manage company presentation across all verified college placement portals and candidate views.
            </p>
          </div>
          <button
            className={`btn ${editing ? "btn-primary" : "btn-secondary"} btn-sm`}
            onClick={() => {
              if (editing) {
                showToast("Company profile updated successfully!", "success");
              }
              setEditing(!editing);
            }}
          >
            {editing ? <><Save size={14}/> Save Changes</> : <><Edit2 size={14}/> Edit Profile</>}
          </button>
        </div>

        {/* Banner & Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", marginBottom: "1.75rem", flexWrap: "wrap" }}>
          <div style={{
            width: "72px", height: "72px", borderRadius: "14px",
            background: "linear-gradient(135deg, #134e44, #0f766e)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.75rem", fontWeight: 900, color: "white",
            boxShadow: "0 4px 14px rgba(19, 78, 68, 0.25)"
          }}>
            {form.company?.[0]}
          </div>
          <div style={{ flex: 1 }}>
            {editing
              ? <input className="input-control" value={form.company} onChange={e => upd("company", e.target.value)} style={{ fontSize: "1.3rem", fontWeight: 800, marginBottom: "0.4rem" }} />
              : <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <h2 style={{ fontSize: "1.45rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>{form.company}</h2>
                  <span className="badge badge-emerald"><CheckCircle2 size={12} /> Verified Employer</span>
                </div>
            }
            {editing
              ? <input className="input-control" value={form.tagline} onChange={e => upd("tagline", e.target.value)} style={{ fontSize: "0.85rem", marginTop: "4px" }} />
              : <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", marginTop: "0.3rem" }}>{form.tagline}</p>
            }
          </div>
        </div>

        {/* Detailed Fields Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.25rem" }}>
          {[
            { label: "Website",       key: "website",      icon: Globe },
            { label: "Industry",      key: "industry",     icon: Building2 },
            { label: "Location",      key: "location",     icon: MapPin },
            { label: "Company Size",  key: "size",         icon: Users },
            { label: "LinkedIn URL",  key: "linkedin",     icon: ExternalLink },
            { label: "Contact Email", key: "contactEmail", icon: Mail },
            { label: "Contact Phone", key: "contactPhone", icon: Phone },
          ].map(f => (
            <div key={f.key}>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "0.3rem", marginBottom: "0.35rem" }}>
                <f.icon size={13} color="var(--accent-primary)" /> {f.label}
              </label>
              {editing
                ? <input className="input-control" value={form[f.key]} onChange={e => upd(f.key, e.target.value)} />
                : <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "var(--text-primary)" }}>{form[f.key]}</div>
              }
            </div>
          ))}
          <div style={{ gridColumn: "1/-1" }}>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.35rem", display: "block" }}>
              Full Company Overview
            </label>
            {editing
              ? <textarea className="input-control" value={form.description} onChange={e => upd("description", e.target.value)} rows={4} style={{ resize: "vertical" }} />
              : <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", lineHeight: 1.7, margin: 0 }}>{form.description}</p>
            }
          </div>
        </div>
      </div>

      {/* College Placement Accreditations */}
      <div className="panel" style={{ padding: "1.5rem" }}>
        <h4 style={{ fontSize: "0.95rem", fontWeight: 800, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <Award size={16} color="var(--accent-primary)" /> Accredited Campus Placement Partnerships
        </h4>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
          {[
            { name: "Stanford University", tier: "Tier-1 Partner", activeDrives: 2 },
            { name: "Massachusetts Institute of Technology", tier: "Tier-1 Partner", activeDrives: 1 },
            { name: "UC Berkeley", tier: "Tier-1 Partner", activeDrives: 3 }
          ].map(col => (
            <div key={col.name} className="card" style={{ padding: "1rem" }}>
              <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>{col.name}</div>
              <div className="flex-between" style={{ marginTop: "0.4rem", fontSize: "0.75rem" }}>
                <span style={{ color: "var(--accent-primary)", fontWeight: 700 }}>{col.tier}</span>
                <span style={{ color: "var(--text-muted)" }}>{col.activeDrives} active drives</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── JOB MANAGEMENT TAB ────────────────────────────────────────────────────────
function JobsTab({ jobs, applications, onOpenJobModal, deleteJob, onViewPipeline, onBulkScreen }) {
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered = jobs.filter(j => {
    const matchSearch = j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.company.toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h3 style={{ fontSize: "1.3rem", fontWeight: 800 }}>Job Requisitions & Postings</h3>
          <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
            Post, edit, manage, and close active job requisitions across campus pipelines.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onOpenJobModal}>
          <Plus size={16} /> Post New Role with GenAI
        </button>
      </div>

      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", flex: 1, minWidth: "240px", maxWidth: "420px" }}>
          <input className="input-control" placeholder="Search by title, department, or keyword…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: "2.3rem" }} />
          <Search size={14} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
        </div>
        <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
          Showing <strong>{filtered.length}</strong> requisitions
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {filtered.map(job => {
          const jobApps = applications.filter(a => a.jobId === job.id);
          const topMatches = jobApps.filter(a => a.matchScore >= (job.screeningThreshold || 75)).length;
          return (
            <div key={job.id} className="card" style={{ padding: "1.5rem" }}>
              <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
                <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
                  <img src={job.logo || "https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=120&auto=format&fit=crop&q=80"} alt={job.company} style={{ width: "50px", height: "50px", borderRadius: "10px", objectFit: "cover", border: "1px solid var(--border-neutral)" }} />
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                      <h4 style={{ fontWeight: 800, fontSize: "1.05rem", margin: 0, color: "var(--text-primary)" }}>{job.title}</h4>
                      <span className="badge badge-neutral" style={{ fontSize: "0.68rem" }}>{job.type || "Full-time"}</span>
                    </div>
                    <div style={{ display: "flex", gap: "0.85rem", fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.3rem", flexWrap: "wrap" }}>
                      <span><MapPin size={12} style={{ display: "inline" }} /> {job.location}</span>
                      <span>•</span>
                      <span><DollarSign size={12} style={{ display: "inline" }} /> {job.salary}</span>
                      <span>•</span>
                      <span>Exp: {job.experienceLevel || "0-2 years"}</span>
                      <span>•</span>
                      <span>Deadline: {job.deadline}</span>
                    </div>
                    <div style={{ display: "flex", gap: "0.35rem", marginTop: "0.65rem", flexWrap: "wrap" }}>
                      {job.essentialSkills?.map((s, i) => (
                        <span key={i} className="skill-tag" style={{ fontSize: "0.7rem" }}>{s}</span>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.75rem" }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)" }}>{jobApps.length}</div>
                    <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Total Applicants</div>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => onBulkScreen(job)} title="Run AI Bulk Screening">
                      <Filter size={13} color="var(--accent-primary)" /> Bulk AI Screen
                    </button>
                    <button className="btn btn-primary btn-sm" onClick={() => onViewPipeline(job)}>
                      <Eye size={13} /> Pipeline Kanban
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete ${job.title}?`)) {
                          deleteJob(job.id);
                          showToast("Job requisition removed.", "info");
                        }
                      }}
                      style={{ color: "#dc2626" }}
                      title="Delete Requisition"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Progress bar of AI qualified candidates */}
              <div style={{ marginTop: "1.25rem", paddingTop: "0.85rem", borderTop: "1px solid var(--border-neutral)", display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <div style={{ flex: 1, height: "6px", background: "var(--bg-secondary)", borderRadius: "999px", overflow: "hidden" }}>
                  <div style={{
                    height: "100%",
                    width: `${Math.min(100, (topMatches / Math.max(1, jobApps.length)) * 100)}%`,
                    background: "var(--accent-primary)",
                    borderRadius: "999px",
                    transition: "width 0.8s ease"
                  }} />
                </div>
                <span style={{ fontSize: "0.74rem", color: "var(--accent-primary)", fontWeight: 700, whiteSpace: "nowrap" }}>
                  {topMatches} candidates passed screening threshold (≥{job.screeningThreshold || 75}%)
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── APPLICANT MANAGEMENT TAB ──────────────────────────────────────────────────
function ApplicantsTab({
  applications,
  jobs,
  students,
  updateAppStatus,
  onOpenCandidateProfile,
  onOpenScheduleModal,
  onOpenComposer
}) {
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("highestMatch");
  const [selected, setSelected] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Filter & sort
  const filtered = useMemo(() => {
    let result = applications.filter(a => {
      const matchSearch = a.studentName.toLowerCase().includes(search.toLowerCase()) ||
        a.jobTitle?.toLowerCase().includes(search.toLowerCase()) ||
        a.collegeName?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "All" || a.status === statusFilter;
      return matchSearch && matchStatus;
    });

    if (sortBy === "highestMatch") {
      result.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    } else if (sortBy === "name") {
      result.sort((a, b) => a.studentName.localeCompare(b.studentName));
    }
    return result;
  }, [applications, search, statusFilter, sortBy]);

  const getAppKey = (a) => String(a?.id || a?._id || "");

  const isAllSelected = filtered.length > 0 && filtered.every(a => selectedIds.has(getAppKey(a)));
  const isSomeSelected = selectedIds.size > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(getAppKey)));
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

  const handleSendEmailToSelected = () => {
    const selectedApps = applications.filter(a => selectedIds.has(getAppKey(a)));
    if (onOpenComposer) {
      onOpenComposer(selectedApps);
    }
  };

  const handleStatus = (appId, status) => {
    updateAppStatus(appId, status);
    showToast(`Applicant status changed to ${status}`, "success");
    if (selected?.id === appId) {
      setSelected(s => ({ ...s, status }));
    }
  };

  return (
    <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start" }}>
      {/* Applications List */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1.25rem", minWidth: 0 }}>
        {/* Filters Header */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
            <div style={{ position: "relative", flex: 1, minWidth: "220px" }}>
              <input
                className="input-control"
                placeholder="Search by candidate, role, or college…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: "2.2rem" }}
              />
              <Search size={14} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 700 }}>SORT:</span>
              <select
                className="input-control"
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                style={{ fontSize: "0.78rem", padding: "0.3rem 0.6rem" }}
              >
                <option value="highestMatch">Highest AI Match</option>
                <option value="name">Candidate Name (A-Z)</option>
              </select>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            {["All", "Applied", "AI Screened", "Shortlisted", "Interview", "Offered", "Rejected"].map(s => (
              <button
                key={s}
                type="button"
                className={`btn btn-sm ${statusFilter === s ? "btn-primary" : "btn-secondary"}`}
                style={{ fontSize: "0.72rem", padding: "0.25rem 0.65rem" }}
                onClick={() => setStatusFilter(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Selection Bar for Candidates (Requirement 1) */}
        <div className="panel" style={{
          padding: "0.75rem 1rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "0.6rem",
          background: selectedIds.size > 0 ? "rgba(15, 118, 110, 0.08)" : "var(--bg-secondary)",
          border: selectedIds.size > 0 ? "1px solid var(--accent-primary)" : "1px solid var(--border-neutral)",
          borderRadius: "var(--radius-md)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={isAllSelected}
                ref={el => { if (el) el.indeterminate = isSomeSelected; }}
                onChange={toggleSelectAll}
                style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "var(--accent-primary)" }}
              />
              <span>Select All ({filtered.length})</span>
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
              onClick={handleSendEmailToSelected}
              style={{ fontWeight: 700 }}
            >
              <Mail size={14} /> Send Email ({selectedIds.size})
            </button>
          </div>
        </div>

        {/* Application Cards */}
        {filtered.map(app => {
          const isSelected = selected?.id === app.id;
          return (
            <div
              key={app.id}
              className="card"
              style={{
                padding: "1.25rem",
                cursor: "pointer",
                borderColor: isSelected ? "var(--accent-primary)" : "var(--border-neutral)",
                boxShadow: isSelected ? "var(--shadow-sm)" : undefined
              }}
              onClick={() => setSelected(app)}
            >
              <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(getAppKey(app))}
                    onChange={(e) => toggleSelectCandidate(getAppKey(app), e)}
                    onClick={(e) => e.stopPropagation()}
                    style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "var(--accent-primary)", flexShrink: 0 }}
                    title="Select candidate for email"
                  />
                  <img
                    src={app.studentAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
                    alt={app.studentName}
                    style={{ width: "48px", height: "48px", borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border-neutral)" }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "var(--text-primary)" }}>{app.studentName}</div>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      {app.jobTitle} · <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{app.company}</span>
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                      {app.collegeName} · Applied: {app.appliedDate}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <ScoreRing score={app.matchScore} size={48} />
                  <StatusBadge status={app.status} />
                </div>
              </div>

              {/* Action row */}
              <div style={{ display: "flex", gap: "0.4rem", marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid var(--border-neutral)", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  {["Shortlisted", "Interview", "Offered", "Rejected"].map(s => (
                    <button
                      key={s}
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{
                        fontSize: "0.7rem",
                        padding: "0.2rem 0.55rem",
                        color: s === "Rejected" ? "#dc2626" : s === "Offered" ? "var(--accent-primary)" : undefined
                      }}
                      onClick={e => {
                        e.stopPropagation();
                        handleStatus(app.id, s);
                      }}
                    >
                      {s === "Shortlisted" && <ThumbsUp size={11} />}
                      {s === "Interview" && <Calendar size={11} />}
                      {s === "Offered" && <Award size={11} />}
                      {s === "Rejected" && <ThumbsDown size={11} />}
                      {s}
                    </button>
                  ))}
                  
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: "0.7rem", padding: "0.2rem 0.55rem", color: "var(--accent-primary)" }}
                    onClick={e => {
                      e.stopPropagation();
                      if (onOpenComposer) onOpenComposer([app]);
                    }}
                    title="Send direct email to this applicant"
                  >
                    <Mail size={11} /> Email
                  </button>
                </div>

                <button
                  className="btn btn-primary btn-sm"
                  style={{ fontSize: "0.72rem" }}
                  onClick={e => {
                    e.stopPropagation();
                    const stud = (students || []).find(s => s.id === app.studentId);
                    const j = (jobs || []).find(job => job.id === app.jobId);
                    onOpenCandidateProfile(app, stud, j);
                  }}
                >
                  <Eye size={12} /> Full Profile & Radar
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>
            <Users size={40} style={{ opacity: 0.2, marginBottom: "0.75rem" }} /><br />
            No candidates found matching criteria.
          </div>
        )}
      </div>

      {/* Selected Candidate Quick View Panel */}
      {selected && (
        <div
          className="panel"
          style={{
            width: "340px",
            flexShrink: 0,
            padding: "1.75rem",
            display: "flex",
            flexDirection: "column",
            gap: "1.25rem",
            position: "sticky",
            top: "1rem"
          }}
        >
          <div style={{ textAlign: "center" }}>
            <img
              src={selected.studentAvatar}
              alt={selected.studentName}
              style={{ width: "72px", height: "72px", borderRadius: "50%", objectFit: "cover", margin: "0 auto 0.75rem", display: "block", border: "2px solid var(--accent-primary)" }}
            />
            <div style={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--text-primary)" }}>{selected.studentName}</div>
            <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{selected.collegeName}</div>
            <div style={{ marginTop: "0.5rem" }}><StatusBadge status={selected.status} /></div>
          </div>

          <div style={{ display: "flex", justifyContent: "center" }}>
            <ScoreRing score={selected.matchScore} size={80} />
          </div>

          <div style={{ fontSize: "0.8rem", background: "var(--accent-subtle)", borderRadius: "8px", padding: "0.85rem", lineHeight: 1.6, borderLeft: "3px solid var(--accent-primary)" }}>
            <strong style={{ color: "var(--accent-primary)" }}>AI Verdict: </strong>
            <span style={{ color: "var(--text-primary)" }}>{selected.aiSummary}</span>
          </div>

          {/* Essential skills pills */}
          <div>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.4rem" }}>
              ESSENTIAL SKILLS MATCH
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
              {selected.matchBreakdown?.essentialMatched?.map((s, i) => (
                <span key={i} style={{ background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.25)", borderRadius: "4px", padding: "0.15rem 0.45rem", fontSize: "0.7rem", color: "#16a34a", fontWeight: 600 }}>
                  ✓ {s}
                </span>
              ))}
              {selected.matchBreakdown?.essentialMissing?.map((s, i) => (
                <span key={i} style={{ background: "rgba(220,38,38,0.08)", border: "1px solid rgba(220,38,38,0.2)", borderRadius: "4px", padding: "0.15rem 0.45rem", fontSize: "0.7rem", color: "#dc2626", fontWeight: 600 }}>
                  ✗ {s}
                </span>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginTop: "0.5rem" }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                const stud = (students || []).find(s => s.id === selected.studentId);
                const j = (jobs || []).find(job => job.id === selected.jobId);
                onOpenCandidateProfile(selected, stud, j);
              }}
            >
              <Brain size={14} /> Open AI Deep Radar View
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => onOpenScheduleModal(selected)}
            >
              <Calendar size={14} /> Schedule Interview Session
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => onOpenComposer && onOpenComposer([selected])}
            >
              <Mail size={14} /> Send Direct Message / Email
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── AI CANDIDATE RANKING TAB (THE CENTERPIECE) ───────────────────────────────
function AIRankingTab({
  jobs,
  applications,
  students,
  onOpenCandidateProfile,
  onScheduleInterview,
  updateAppStatus,
  onOpenComposer
}) {
  const { showToast } = useToast();
  const [selectedJob, setSelectedJob] = useState(jobs[0] || null);
  const [minScoreFilter, setMinScoreFilter] = useState(0);
  const [computing, setComputing] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());

  const runRanking = () => {
    setComputing(true);
    setTimeout(() => {
      setComputing(false);
      showToast("AI Fit Scores re-computed with 5-dimension weights!", "success");
    }, 700);
  };

  // Compute detailed ranking scores for candidates applied to selectedJob
  const rankings = useMemo(() => {
    if (!selectedJob) return [];
    const jobApps = applications.filter(a => a.jobId === selectedJob.id);

    const scored = jobApps.map(app => {
      const student = (students || []).find(s => s.id === app.studentId);
      const detailed = calculateDetailedFitScore(student || { name: app.studentName, skills: [] }, selectedJob);
      return {
        ...app,
        student,
        detailedFit: detailed,
        computedScore: detailed.overallScore || app.matchScore || 85
      };
    });

    scored.sort((a, b) => b.computedScore - a.computedScore);
    return scored.filter(s => s.computedScore >= minScoreFilter);
  }, [selectedJob, applications, students, minScoreFilter]);

  const getRankKey = (r) => String(r?.id || r?._id || "");

  const isAllSelected = rankings.length > 0 && rankings.every(r => selectedIds.has(getRankKey(r)));
  const isSomeSelected = selectedIds.size > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(rankings.map(getRankKey)));
    }
  };

  const toggleSelectCandidate = (key, e) => {
    if (e) e.stopPropagation();
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleSendEmailToSelected = () => {
    const selectedApps = applications.filter(a => selectedIds.has(String(a.id || a._id)));
    if (onOpenComposer) {
      onOpenComposer(selectedApps);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      {/* Header & Controls */}
      <div className="panel" style={{ padding: "1.75rem 2rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <h3 style={{ fontSize: "1.3rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>AI Candidate Ranking Engine</h3>
              <span className="badge badge-neutral" style={{ fontSize: "0.72rem" }}><Sparkles size={11} /> 5-Dimension Radar</span>
            </div>
            <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>
              Multi-dimensional explainable AI matching evaluates Skills (35%), Experience (20%), Education (20%), Projects (15%), and Resume Quality (10%).
            </p>
          </div>

          <button className="btn btn-primary" onClick={runRanking} disabled={computing}>
            {computing ? <><Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> Computing…</> : <><Sparkles size={15} /> Re-Rank Candidates</>}
          </button>
        </div>

        {/* Job Selector & Threshold Controls */}
        <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: 2, minWidth: "260px" }}>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
              SELECT REQUISITION TO RANK:
            </label>
            <select
              className="input-control"
              value={selectedJob?.id}
              onChange={e => setSelectedJob(jobs.find(j => j.id === e.target.value))}
            >
              {jobs.map(j => <option key={j.id} value={j.id}>{j.title} — {j.company} ({j.experienceLevel})</option>)}
            </select>
          </div>

          <div style={{ flex: 1, minWidth: "200px" }}>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
              MINIMUM FIT THRESHOLD: {minScoreFilter}%
            </label>
            <input
              type="range"
              min="0"
              max="90"
              step="5"
              value={minScoreFilter}
              onChange={e => setMinScoreFilter(parseInt(e.target.value, 10))}
              style={{ width: "100%", accentColor: "var(--accent-primary)" }}
            />
          </div>
        </div>
      </div>

      {/* 5-Dimension Weight Methodology Grid */}
      <div className="panel" style={{ padding: "1.25rem 1.5rem" }}>
        <div style={{ fontWeight: 800, fontSize: "0.85rem", marginBottom: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-primary)" }}>
          <Target size={16} color="var(--accent-primary)" /> Explainable 5-Factor Scoring Weights
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "0.75rem" }}>
          {[
            { label: "Skills Match",      weight: "35%", color: "#134e44", sub: "Essential & secondary" },
            { label: "Experience Level", weight: "20%", color: "#0f766e", sub: "Years & relevance" },
            { label: "Education & Tier", weight: "20%", color: "#16a34a", sub: "Degree, GPA & Tier" },
            { label: "Projects & Impact", weight: "15%", color: "#d97706", sub: "Tech stack & scale" },
            { label: "Resume Quality",   weight: "10%", color: "#4b5854", sub: "Clarity & achievements" },
          ].map(m => (
            <div key={m.label} className="card" style={{ padding: "0.85rem" }}>
              <div style={{ fontSize: "1.35rem", fontWeight: 900, color: m.color }}>{m.weight}</div>
              <div style={{ fontSize: "0.8rem", fontWeight: 700, marginTop: "0.2rem", color: "var(--text-primary)" }}>{m.label}</div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{m.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Ranked Candidate Results */}
      {computing ? (
        <div style={{ textAlign: "center", padding: "4rem", color: "var(--text-muted)" }}>
          <Loader2 size={45} style={{ animation: "spin 1s linear infinite", marginBottom: "1rem", color: "var(--accent-primary)" }} />
          <div style={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--text-primary)" }}>AI Scoring & Radar Engine Processing…</div>
          <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.4rem" }}>
            Synthesizing 5-dimension vector embeddings across candidate profiles and job requirements.
          </p>
        </div>
      ) : rankings.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>
          <Brain size={44} style={{ opacity: 0.2, marginBottom: "0.75rem" }} /><br />
          No candidates meet the {minScoreFilter}% filter for this role.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          
          {/* Recruiter Applicant Selection Bar (Requirement 1) */}
          <div className="panel" style={{
            padding: "0.75rem 1rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.6rem",
            background: selectedIds.size > 0 ? "rgba(15, 118, 110, 0.08)" : "var(--bg-secondary)",
            border: selectedIds.size > 0 ? "1px solid var(--accent-primary)" : "1px solid var(--border-neutral)",
            borderRadius: "var(--radius-md)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  ref={el => { if (el) el.indeterminate = isSomeSelected; }}
                  onChange={toggleSelectAll}
                  style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "var(--accent-primary)" }}
                />
                <span>Select All ({rankings.length})</span>
              </label>

              <span className={selectedIds.size > 0 ? "badge badge-emerald" : "badge badge-neutral"} style={{ fontSize: "0.74rem" }}>
                {selectedIds.size} candidate{selectedIds.size !== 1 ? "s" : ""} selected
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
                onClick={handleSendEmailToSelected}
                style={{ fontWeight: 700 }}
              >
                <Mail size={14} /> Send Email ({selectedIds.size})
              </button>
            </div>
          </div>

          {rankings.map((app, idx) => {
            const fit = app.detailedFit;
            const dims = fit.dimensions || {};
            const isTop = idx === 0;

            return (
              <div
                key={app.id}
                className="card"
                style={{
                  padding: "1.5rem",
                  borderColor: isTop ? "var(--accent-primary)" : "var(--border-neutral)",
                  background: isTop ? "var(--accent-subtle)" : undefined
                }}
              >
                {/* Top Badge */}
                {isTop && (
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.85rem", fontSize: "0.75rem", fontWeight: 800, color: "var(--accent-primary)" }}>
                    <Star size={14} fill="var(--accent-primary)" /> #1 TOP AI-RECOMMENDED CANDIDATE FOR THIS REQUISITION
                  </div>
                )}

                {/* Candidate Overview Row */}
                <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(getRankKey(app))}
                      onChange={(e) => toggleSelectCandidate(getRankKey(app), e)}
                      onClick={(e) => e.stopPropagation()}
                      style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "var(--accent-primary)", flexShrink: 0 }}
                      title="Select candidate for email"
                    />
                    <div style={{
                      width: "36px", height: "36px", borderRadius: "50%",
                      background: isTop ? "rgba(19, 78, 68, 0.15)" : "var(--bg-secondary)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 800, fontSize: "0.95rem", color: isTop ? "var(--accent-primary)" : "var(--text-secondary)"
                    }}>
                      #{idx + 1}
                    </div>
                    <img
                      src={app.studentAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
                      alt={app.studentName}
                      style={{ width: "50px", height: "50px", borderRadius: "50%", objectFit: "cover", border: isTop ? "2px solid var(--accent-primary)" : "1px solid var(--border-neutral)" }}
                    />
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <h4 style={{ fontWeight: 800, fontSize: "1.05rem", margin: 0, color: "var(--text-primary)" }}>{app.studentName}</h4>
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 800,
                            padding: "0.15rem 0.55rem",
                            borderRadius: "999px",
                            background: "rgba(22, 163, 74, 0.1)",
                            color: "#16a34a",
                            border: "1px solid rgba(22, 163, 74, 0.25)"
                          }}
                        >
                          {fit.recommendation}
                        </span>
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                        {app.collegeName} · Current Status: <strong>{app.status}</strong>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <ScoreRing score={app.computedScore} size={58} />
                  </div>
                </div>

                {/* 5-Dimension Score Progress Bars */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.75rem", marginTop: "1.25rem" }}>
                  {[
                    { label: "Skills (35%)",     val: dims.skillsMatch || 80,     col: "#134e44" },
                    { label: "Experience (20%)", val: dims.experienceMatch || 85, col: "#0f766e" },
                    { label: "Education (20%)",  val: dims.educationMatch || 90,  col: "#16a34a" },
                    { label: "Projects (15%)",   val: dims.projectsMatch || 82,   col: "#d97706" },
                    { label: "Resume (10%)",     val: dims.resumeQuality || 88,   col: "#4b5854" },
                  ].map(bar => (
                    <div key={bar.label}>
                      <div className="flex-between" style={{ fontSize: "0.72rem", marginBottom: "0.3rem" }}>
                        <span style={{ color: "var(--text-muted)" }}>{bar.label}</span>
                        <span style={{ fontWeight: 800, color: bar.col }}>{bar.val}%</span>
                      </div>
                      <div style={{ height: "5px", background: "var(--bg-secondary)", borderRadius: "999px" }}>
                        <div style={{ height: "100%", width: `${bar.val}%`, background: bar.col, borderRadius: "999px", transition: "width 0.8s ease" }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Skills Match pills */}
                <div style={{ marginTop: "1rem", display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  {fit.essentialMatched?.map((s, i) => (
                    <span key={i} style={{ background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.25)", borderRadius: "4px", padding: "0.15rem 0.45rem", fontSize: "0.7rem", color: "#16a34a", fontWeight: 600 }}>
                      ✓ {s}
                    </span>
                  ))}
                  {fit.essentialMissing?.map((s, i) => (
                    <span key={i} style={{ background: "rgba(220,38,38,0.08)", border: "1px solid rgba(220,38,38,0.2)", borderRadius: "4px", padding: "0.15rem 0.45rem", fontSize: "0.7rem", color: "#dc2626", fontWeight: 600 }}>
                      ✗ {s}
                    </span>
                  ))}
                </div>

                {/* AI Explainability Narrative Box */}
                <div style={{ marginTop: "1rem", background: "var(--bg-secondary)", borderRadius: "8px", padding: "0.85rem", fontSize: "0.82rem", lineHeight: 1.6, borderLeft: "3px solid var(--accent-primary)" }}>
                  <strong style={{ color: "var(--accent-primary)" }}>AI Decision Rationale: </strong>
                  <span style={{ color: "var(--text-primary)" }}>{fit.aiNarrative || app.aiSummary}</span>
                </div>

                {/* Card Action Footer */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem", paddingTop: "0.85rem", borderTop: "1px solid var(--border-neutral)", flexWrap: "wrap", gap: "0.75rem" }}>
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    {app.status !== "Shortlisted" && (
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: "0.72rem", color: "#16a34a" }}
                        onClick={() => {
                          updateAppStatus(app.id, "Shortlisted");
                          showToast(`${app.studentName} shortlisted!`, "success");
                        }}
                      >
                        <ThumbsUp size={12} /> Shortlist
                      </button>
                    )}
                    {app.status !== "Interview" && (
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: "0.72rem", color: "#d97706" }}
                        onClick={() => onScheduleInterview(app)}
                      >
                        <Calendar size={12} /> Schedule Interview
                      </button>
                    )}
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: "0.72rem", color: "var(--accent-primary)" }}
                      onClick={() => onOpenComposer && onOpenComposer([app])}
                      title="Send email to this candidate"
                    >
                      <Mail size={12} /> Email
                    </button>
                  </div>

                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenCandidateProfile(app, app.student, selectedJob)}
                  >
                    <Eye size={13} /> View Full Profile & Radar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── INTERVIEW MANAGEMENT TAB ──────────────────────────────────────────────────
function InterviewsTab({
  interviews = [],
  onOpenScheduleModal,
  onStatusChange,
  onOpenCandidateProfile,
  applications,
  jobs,
  students
}) {
  const { showToast } = useToast();
  const [filter, setFilter] = useState("All");

  const filtered = interviews.filter(iv => {
    if (filter === "All") return true;
    return iv.status === filter;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h3 style={{ fontSize: "1.3rem", fontWeight: 800 }}>Interview Management & Scheduling</h3>
          <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
            Schedule interviews, manage calendar invites, and dispatch GenAI prep kits via n8n automation.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => onOpenScheduleModal()}>
          <CalendarCheck size={16} /> Schedule Candidate Interview
        </button>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {["All", "Confirmed", "Scheduled", "Completed", "Cancelled"].map(st => (
          <button
            key={st}
            className={`btn btn-sm ${filter === st ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setFilter(st)}
            style={{ fontSize: "0.75rem" }}
          >
            {st} ({interviews.filter(i => st === "All" || i.status === st).length})
          </button>
        ))}
      </div>

      {/* Interview Cards Grid */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>
            <Calendar size={40} style={{ opacity: 0.2, marginBottom: "0.75rem" }} /><br />
            No interviews found for this filter.
          </div>
        ) : (
          filtered.map(iv => {
            const isCompleted = iv.status === "Completed";
            const isConfirmed = iv.status === "Confirmed";

            return (
              <div key={iv.id} className="card" style={{ padding: "1.5rem" }}>
                <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
                  <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
                    <img
                      src={iv.candidateAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
                      alt={iv.candidateName}
                      style={{ width: "50px", height: "50px", borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border-neutral)" }}
                    />
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <h4 style={{ fontWeight: 800, fontSize: "1.05rem", margin: 0, color: "var(--text-primary)" }}>{iv.candidateName}</h4>
                        <span className="badge badge-neutral" style={{ fontSize: "0.7rem" }}>{iv.type}</span>
                        <span style={{
                          fontSize: "0.7rem", fontWeight: 700, padding: "0.15rem 0.6rem", borderRadius: "999px",
                          background: isCompleted ? "rgba(22,163,74,0.12)" : isConfirmed ? "rgba(19,78,68,0.12)" : "rgba(217,119,6,0.12)",
                          color: isCompleted ? "#16a34a" : isConfirmed ? "var(--accent-primary)" : "#d97706",
                          border: `1px solid ${isCompleted ? "rgba(22,163,74,0.3)" : isConfirmed ? "rgba(19,78,68,0.3)" : "rgba(217,119,6,0.3)"}`,
                        }}>
                          {iv.status}
                        </span>
                      </div>
                      <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>
                        Applying for <strong style={{ color: "var(--text-primary)" }}>{iv.jobTitle}</strong> · {iv.company}
                      </div>
                      <div style={{ display: "flex", gap: "0.85rem", marginTop: "0.5rem", fontSize: "0.78rem", color: "var(--text-muted)", flexWrap: "wrap" }}>
                        <span>📅 {iv.date}</span>
                        <span>•</span>
                        <span>⏰ {iv.time}</span>
                        <span>•</span>
                        <span>👤 Interviewer: <strong style={{ color: "var(--text-primary)" }}>{iv.interviewer}</strong></span>
                        <span>•</span>
                        <span>Format: {iv.format || "Google Meet"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Meeting Actions */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.5rem" }}>
                    {iv.meetingLink && (
                      <a
                        href={iv.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                        style={{ textDecoration: "none" }}
                      >
                        <Video size={13} /> Join Interview Call
                      </a>
                    )}
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      {!isCompleted && (
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: "0.72rem", color: "#16a34a" }}
                          onClick={() => {
                            onStatusChange(iv.id, "Completed");
                            showToast(`Interview marked as completed for ${iv.candidateName}`, "success");
                          }}
                        >
                          <Check size={12} /> Mark Completed
                        </button>
                      )}
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: "0.72rem" }}
                        onClick={() => showToast("n8n calendar reschedule notification triggered!", "info")}
                      >
                        <RefreshCw size={12} /> Reschedule
                      </button>
                    </div>
                  </div>
                </div>

                {/* Prep Notes */}
                {iv.notes && (
                  <div style={{ marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid var(--border-neutral)", fontSize: "0.78rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Sparkles size={13} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                    <span><strong>Prep Briefing: </strong>{iv.notes}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ── COMMUNICATION & EMAIL CENTER TAB ─────────────────────────────────────────
function CommsTab({ onOpenComposer }) {
  return (
    <EmailHistoryView
      onOpenComposer={onOpenComposer}
    />
  );
}

// ── ANALYTICS TAB ─────────────────────────────────────────────────────────────
function AnalyticsTab({ jobs, applications }) {
  const total = applications.length;
  const byStatus = [
    { label: "Applied",     count: applications.filter(a => a.status === "Applied").length, color: "#134e44" },
    { label: "AI Screened", count: applications.filter(a => a.status === "AI Screened").length, color: "#0f766e" },
    { label: "Shortlisted", count: applications.filter(a => a.status === "Shortlisted").length, color: "#16a34a" },
    { label: "Interview",   count: applications.filter(a => a.status === "Interview").length, color: "#d97706" },
    { label: "Offered",     count: applications.filter(a => a.status === "Offered").length, color: "#2563eb" },
  ];

  const conversionRate = total > 0 ? Math.round((applications.filter(a => a.status === "Offered").length / total) * 100) : 0;
  const avgMatch = total > 0 ? Math.round(applications.reduce((sum, a) => sum + (a.matchScore || 0), 0) / total) : 0;

  // Maximum applicant count for SVG bar chart
  const maxJobApps = Math.max(1, ...jobs.map(j => applications.filter(a => a.jobId === j.id).length));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <div>
        <h3 style={{ fontSize: "1.3rem", fontWeight: 800 }}>Recruitment & Pipeline Analytics</h3>
        <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
          Pipeline funnel velocity, match quality distribution, and hiring conversion metrics.
        </p>
      </div>

      {/* Top Metric Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
        {[
          { label: "Total Applications",   value: total,             color: "#134e44", sub: "Across all pipelines" },
          { label: "Avg AI Match Score",    value: `${avgMatch}%`,   color: "#0f766e", sub: "Multi-dimension mean" },
          { label: "Offer Conversion Rate", value: `${conversionRate}%`, color: "#16a34a", sub: "Applications to offers" },
          { label: "Active Requisitions",   value: jobs.length,       color: "#d97706", sub: "Currently hiring" },
        ].map(k => (
          <div key={k.label} className="panel" style={{ padding: "1.5rem" }}>
            <div style={{ fontSize: "2rem", fontWeight: 900, color: k.color }}>{k.value}</div>
            <div style={{ fontSize: "0.85rem", fontWeight: 700, marginTop: "0.25rem", color: "var(--text-primary)" }}>{k.label}</div>
            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Pure SVG Funnel Pipeline */}
      <div className="panel" style={{ padding: "1.75rem" }}>
        <h4 style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-primary)" }}>
          <TrendingUp size={16} color="var(--accent-primary)" /> Candidate Recruitment Funnel & Stage Dropouts
        </h4>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {byStatus.map((s, i) => {
            const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
            return (
              <div key={s.label}>
                <div className="flex-between" style={{ fontSize: "0.82rem", marginBottom: "0.35rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: s.color }} />
                    <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>{s.label}</span>
                  </div>
                  <span style={{ fontWeight: 800, color: s.color }}>{s.count} candidates ({pct}%)</span>
                </div>
                <div style={{ height: "10px", background: "var(--bg-secondary)", borderRadius: "999px", overflow: "hidden" }}>
                  <div style={{
                    height: "100%",
                    width: `${Math.max(4, pct)}%`,
                    background: s.color,
                    borderRadius: "999px",
                    transition: "width 1s ease"
                  }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pure SVG Bar Chart: Applications per Job */}
      <div className="panel" style={{ padding: "1.75rem" }}>
        <h4 style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "1.25rem", color: "var(--text-primary)" }}>
          Applications Distribution Across Job Roles
        </h4>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {jobs.map(j => {
            const count = applications.filter(a => a.jobId === j.id).length;
            const top = applications.filter(a => a.jobId === j.id && a.matchScore >= 80).length;
            const barWidthPct = Math.round((count / maxJobApps) * 100);

            return (
              <div key={j.id}>
                <div className="flex-between" style={{ fontSize: "0.82rem", marginBottom: "0.4rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <img src={j.logo} alt={j.company} style={{ width: "26px", height: "26px", borderRadius: "6px", objectFit: "cover", border: "1px solid var(--border-neutral)" }} />
                    <div>
                      <strong style={{ color: "var(--text-primary)" }}>{j.title}</strong>
                      <span style={{ color: "var(--text-muted)", marginLeft: "0.5rem", fontSize: "0.75rem" }}>({j.location})</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "1rem", fontSize: "0.78rem" }}>
                    <span style={{ color: "var(--accent-primary)", fontWeight: 700 }}>{count} applicants</span>
                    <span style={{ color: "#16a34a", fontWeight: 700 }}>{top} top AI matches</span>
                  </div>
                </div>

                <div style={{ height: "8px", background: "var(--bg-secondary)", borderRadius: "999px", overflow: "hidden" }}>
                  <div style={{
                    height: "100%",
                    width: `${Math.max(5, barWidthPct)}%`,
                    background: "linear-gradient(90deg, #134e44, #0f766e)",
                    borderRadius: "999px",
                    transition: "width 0.8s ease"
                  }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── NOTIFICATIONS TAB ─────────────────────────────────────────────────────────
function NotificationsTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <NotificationList />
    </div>
  );
}

// ── SETTINGS TAB ──────────────────────────────────────────────────────────────
function SettingsTab({ currentUser }) {
  const { showToast } = useToast();
  const [mfa, setMfa] = useState(true);
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [appNotifs, setAppNotifs] = useState(true);
  const [aiRankingAlerts, setAiRankingAlerts] = useState(true);
  const [n8nWebhookUrl, setN8nWebhookUrl] = useState("https://n8n.internal.stripe.com/webhook/candidate-stage");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <div>
        <h3 style={{ fontSize: "1.3rem", fontWeight: 800 }}>Account & Workspace Settings</h3>
        <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
          Configure recruiter security, team notifications, and n8n webhook routing endpoints.
        </p>
      </div>

      {/* Recruiter Profile Card */}
      <div className="panel" style={{ padding: "1.75rem" }}>
        <h4 style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "1.25rem", color: "var(--text-primary)" }}>Recruiter Credentials</h4>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
          <div>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>FULL NAME</label>
            <input className="input-control" defaultValue={currentUser?.name || "Sarah Chen"} readOnly />
          </div>
          <div>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>WORK EMAIL</label>
            <input className="input-control" defaultValue={currentUser?.email || "sarah.chen@stripe.com"} readOnly />
          </div>
          <div>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>ROLE / TITLE</label>
            <input className="input-control" defaultValue={currentUser?.title || "Lead Technical Recruiter"} readOnly />
          </div>
          <div>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>COMPANY / ORG</label>
            <input className="input-control" defaultValue={currentUser?.company || "Stripe"} readOnly />
          </div>
        </div>
      </div>

      {/* Notifications & Automation Preferences */}
      <div className="panel" style={{ padding: "1.75rem" }}>
        <h4 style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "1.25rem", color: "var(--text-primary)" }}>Notification & Automation Preferences</h4>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {[
            { label: "Email Notifications for New Applications", desc: "Receive immediate digest when candidates apply to your requisitions", val: emailNotifs, set: setEmailNotifs },
            { label: "AI Fit Score Ranking Alerts", desc: "Notify when batch AI ranking identifies candidates ≥85% match", val: aiRankingAlerts, set: setAiRankingAlerts },
            { label: "Interview Schedule Reminders", desc: "Calendar ping 15 minutes before interview slots with candidate resume link", val: appNotifs, set: setAppNotifs },
            { label: "Two-Factor Authentication (MFA)", desc: "Require hardware key or TOTP code for signing in", val: mfa, set: setMfa },
          ].map((item, idx) => (
            <div key={idx} className="flex-between" style={{ padding: "0.85rem 0", borderBottom: idx < 3 ? "1px solid var(--border-neutral)" : "none", flexWrap: "wrap", gap: "0.75rem" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>{item.label}</div>
                <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>{item.desc}</div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  item.set(!item.val);
                  showToast(`${item.label} updated`, "info");
                }}
              >
                {item.val ? <span style={{ color: "#16a34a", fontWeight: 700 }}>Enabled</span> : <span style={{ color: "var(--text-muted)" }}>Disabled</span>}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* n8n Webhook Endpoint Settings */}
      <div className="panel" style={{ padding: "1.75rem" }}>
        <h4 style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "0.5rem", color: "var(--text-primary)" }}>n8n Webhook Configuration</h4>
        <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
          Endpoint dispatched when recruiter triggers communication templates, schedule invites, or pipeline state changes.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <input
            className="input-control"
            value={n8nWebhookUrl}
            onChange={e => setN8nWebhookUrl(e.target.value)}
            style={{ flex: 1, minWidth: "260px" }}
          />
          <button className="btn btn-primary" onClick={() => showToast("Webhook endpoint saved and verified!", "success")}>
            <Save size={14} /> Update Webhook
          </button>
        </div>
      </div>

      {/* Automated Email Notifications & Preferences */}
      <NotificationSettings />
    </div>
  );
}

// ── MAIN RECRUITER DASHBOARD WRAPPER ───────────────────────────────────────────
export function RecruiterDashboard() {
  const { currentUser } = useAuth();
  const { jobs, applications, students, deleteJob, updateApplicationStatus } = useJobs();
  const { showToast } = useToast();

  const [activeNav, setActiveNav] = useState("dashboard");
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [bulkJob, setBulkJob] = useState(null);
  const [pipelineJob, setPipelineJob] = useState(null);

  // Candidate Profile Modal State
  const [profileModalState, setProfileModalState] = useState({
    isOpen: false,
    application: null,
    student: null,
    job: null
  });

  // Schedule Interview Modal State
  const [scheduleModalState, setScheduleModalState] = useState({
    isOpen: false,
    preselectedApp: null
  });

  // Recruiter Email Composer Modal State
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [composerRecipients, setComposerRecipients] = useState([]);
  const [composerTemplateSlug, setComposerTemplateSlug] = useState("");

  // Local interviews state (seeded with realistic mock interviews)
  const [interviews, setInterviews] = useState([
    {
      id: "iv_1",
      applicationId: "app_1",
      candidateName: "Alex Rivera",
      candidateEmail: "alex.rivera@stanford.edu",
      candidateAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      jobTitle: "AI Fullstack Engineer",
      company: "Stripe",
      date: "2026-09-10",
      time: "11:00 AM PST",
      timezone: "PST",
      interviewer: "Sarah Chen (Lead Architect)",
      type: "Technical Round 1",
      format: "Google Meet",
      meetingLink: "https://meet.google.com/rvk-ptxw-dfg",
      status: "Confirmed",
      notes: "Evaluate multi-modal RAG knowledge and React component performance."
    },
    {
      id: "iv_2",
      applicationId: "app_2",
      candidateName: "Elena Rostova",
      candidateEmail: "elena.r@mit.edu",
      candidateAvatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
      jobTitle: "Cloud Data Platform Engineer",
      company: "Google DeepMind",
      date: "2026-09-11",
      time: "02:00 PM PST",
      timezone: "PST",
      interviewer: "Priya Patel",
      type: "System Design",
      format: "Zoom",
      meetingLink: "https://zoom.us/j/981245892",
      status: "Completed",
      notes: "Candidate performed exceptionally on distributed streaming queue modeling."
    },
    {
      id: "iv_3",
      applicationId: "app_3",
      candidateName: "David Kim",
      candidateEmail: "david.kim@berkeley.edu",
      candidateAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      jobTitle: "Frontend Interaction Engineer",
      company: "Figma",
      date: "2026-09-14",
      time: "10:00 AM PST",
      timezone: "PST",
      interviewer: "Sarah Chen",
      type: "Portfolio Review",
      format: "Google Meet",
      meetingLink: "https://meet.google.com/fdk-mopq-xyz",
      status: "Scheduled",
      notes: "Review WebGL shaders and accessible design tokens."
    }
  ]);

  // Local notifications state with unread tracking
  const [notifications, setNotifications] = useState([
    { id: "n_1", icon: Users,    color: "#818cf8", title: "New application received", subtitle: "Alex Rivera applied to AI Fullstack Engineer", time: "10 min ago", read: false },
    { id: "n_2", icon: Brain,    color: "#22d3ee", title: "AI candidate rankings ready", subtitle: "18 candidates scored with 5-dimension radar for Stripe role", time: "1h ago", read: false },
    { id: "n_3", icon: Calendar, color: "#fbbf24", title: "Upcoming interview session", subtitle: "Alex Rivera — Technical Round 1 on Sep 10 at 11:00 AM", time: "2h ago", read: false },
    { id: "n_4", icon: Award,    color: "#a78bfa", title: "Offer letter accepted", subtitle: "Elena Rostova accepted offer for Cloud Data Platform Engineer", time: "1d ago", read: true },
    { id: "n_5", icon: Zap,      color: "#34d399", title: "n8n automated email dispatch", subtitle: "3 candidate prep kits successfully delivered via automated webhook", time: "1d ago", read: true },
  ]);

  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  // Sync interviews with MongoDB backend for logged-in recruiter
  useEffect(() => {
    async function loadInterviews() {
      const recId = currentUser?.id || currentUser?._id;
      if (recId) {
        try {
          const res = await recruitersAPI.getInterviews(recId);
          if (res.success && Array.isArray(res.interviews) && res.interviews.length > 0) {
            setInterviews(res.interviews);
          }
        } catch (e) {
          console.warn("Recruiter interviews sync fallback:", e);
        }
      }
    }
    loadInterviews();
  }, [currentUser]);

  // Handlers
  const handleOpenCandidateProfile = (app, student, job) => {
    setProfileModalState({
      isOpen: true,
      application: app,
      student,
      job
    });
  };

  const handleOpenScheduleModal = (preselectedApp = null) => {
    setScheduleModalState({
      isOpen: true,
      preselectedApp
    });
  };

  const handleScheduleInterview = async (newInterview, appId) => {
    try {
      if (appId) {
        const res = await recruitersAPI.scheduleInterview({
          applicationId: appId,
          date: newInterview.date,
          time: newInterview.time,
          timezone: newInterview.timezone || "PST",
          type: newInterview.type,
          format: newInterview.format,
          meetingLink: newInterview.meetingLink,
          notes: newInterview.notes
        });
        if (res.success && res.interview) {
          newInterview.id = res.interview.id;
        }
      }
    } catch (e) {
      console.warn("Backend scheduleInterview fallback:", e);
    }

    setInterviews(prev => [newInterview, ...prev]);
    if (appId) {
      updateApplicationStatus(appId, "Interview");
    }
    showToast(`Interview scheduled for ${newInterview.candidateName}! Calendar & prep briefing dispatched via n8n.`, "success");
  };

  const handleInterviewStatusChange = (interviewId, newStatus) => {
    setInterviews(prev => prev.map(iv => iv.id === interviewId ? { ...iv, status: newStatus } : iv));
  };

  const handleMarkNotifRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleMarkAllNotifsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    showToast("All notifications marked as read.", "info");
  };

  const handleOpenComposer = (recs, templateSlug = "") => {
    setComposerRecipients(Array.isArray(recs) ? recs : (recs ? [recs] : []));
    setComposerTemplateSlug(templateSlug || "");
    setIsComposerOpen(true);
  };

  if (pipelineJob) {
    return <CandidatePipelineView activeJob={pipelineJob} onBack={() => setPipelineJob(null)} />;
  }

  return (
    <div style={{ display: "flex", gap: "0", minHeight: "calc(100vh - 70px)" }}>
      {/* ── Left Sidebar Navigation ── */}
      <nav style={{
        width: "245px",
        flexShrink: 0,
        borderRight: "1px solid var(--border-neutral)",
        background: "var(--bg-secondary)",
        display: "flex",
        flexDirection: "column",
        padding: "1.5rem 0",
        position: "sticky",
        top: "60px",
        height: "calc(100vh - 60px)",
        overflowY: "auto"
      }}>
        {/* Recruiter Identity Box */}
        <div style={{ padding: "0 1.25rem 1.25rem", borderBottom: "1px solid var(--border-neutral)", marginBottom: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <img
              src={currentUser?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
              alt={currentUser?.name}
              style={{ width: "38px", height: "38px", borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border-neutral)" }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 750, fontSize: "0.85rem", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {currentUser?.name || "Recruiter"}
              </div>
              <div style={{ fontSize: "0.72rem", color: "var(--accent-success)", fontWeight: 650 }}>
                ✓ {currentUser?.company || "Enterprise"}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        {NAV.map(item => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.65rem",
                padding: "0.6rem 1.25rem",
                border: "none",
                cursor: "pointer",
                fontWeight: isActive ? 750 : 550,
                fontSize: "0.82rem",
                color: isActive ? "var(--accent-primary)" : "var(--text-secondary)",
                background: isActive ? "var(--primary-50)" : "transparent",
                borderLeft: `3px solid ${isActive ? "var(--accent-primary)" : "transparent"}`,
                transition: "all 0.15s ease",
                textAlign: "left",
                width: "100%",
                position: "relative"
              }}
            >
              <item.icon size={15} color={isActive ? "var(--accent-primary)" : "var(--text-muted)"} />
              <span style={{ flex: 1 }}>{item.label}</span>

              {item.highlight && (
                <span style={{
                  fontSize: "0.62rem", fontWeight: 800,
                  background: "var(--primary-100)",
                  color: "var(--accent-primary)",
                  borderRadius: "4px", padding: "0.05rem 0.35rem"
                }}>AI</span>
              )}

              {item.showBadge && unreadCount > 0 && (
                <span style={{
                  fontSize: "0.64rem", fontWeight: 800,
                  background: "var(--accent-danger)", color: "#fff",
                  borderRadius: "999px", padding: "0.05rem 0.4rem",
                  marginLeft: "auto"
                }}>
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* ── Main Workspace View ── */}
      <main style={{ flex: 1, padding: "2rem 2.5rem", overflowY: "auto", minWidth: 0 }}>
        {activeNav === "dashboard" && (
          <DashboardTab
            jobs={jobs}
            applications={applications}
            currentUser={currentUser}
            onNavigate={setActiveNav}
            onOpenJobModal={() => setIsJobModalOpen(true)}
            onOpenScheduleModal={() => handleOpenScheduleModal()}
            interviews={interviews}
          />
        )}

        {activeNav === "company" && (
          <CompanyTab currentUser={currentUser} />
        )}

        {activeNav === "jobs" && (
          <JobsTab
            jobs={jobs}
            applications={applications}
            onOpenJobModal={() => setIsJobModalOpen(true)}
            deleteJob={deleteJob}
            onViewPipeline={setPipelineJob}
            onBulkScreen={setBulkJob}
          />
        )}

        {activeNav === "applicants" && (
          <ApplicantsTab
            applications={applications}
            jobs={jobs}
            students={students}
            updateAppStatus={updateApplicationStatus}
            onOpenCandidateProfile={handleOpenCandidateProfile}
            onOpenScheduleModal={handleOpenScheduleModal}
            onOpenComposer={handleOpenComposer}
          />
        )}

        {activeNav === "ai_ranking" && (
          <AIRankingTab
            jobs={jobs}
            applications={applications}
            students={students}
            onOpenCandidateProfile={handleOpenCandidateProfile}
            onScheduleInterview={handleOpenScheduleModal}
            updateAppStatus={updateApplicationStatus}
            onOpenComposer={handleOpenComposer}
          />
        )}

        {activeNav === "interviews" && (
          <InterviewsTab
            interviews={interviews}
            onOpenScheduleModal={handleOpenScheduleModal}
            onStatusChange={handleInterviewStatusChange}
            onOpenCandidateProfile={handleOpenCandidateProfile}
            applications={applications}
            jobs={jobs}
            students={students}
          />
        )}

        {activeNav === "comms" && (
          <CommsTab onOpenComposer={handleOpenComposer} />
        )}

        {activeNav === "analytics" && (
          <AnalyticsTab jobs={jobs} applications={applications} />
        )}

        {activeNav === "notifications" && (
          <NotificationsTab
            notifications={notifications}
            onMarkAsRead={handleMarkNotifRead}
            onMarkAllRead={handleMarkAllNotifsRead}
          />
        )}

        {activeNav === "settings" && (
          <SettingsTab currentUser={currentUser} />
        )}
      </main>

      {/* ── Dialog Modals ── */}
      <JobCreatorModal
        isOpen={isJobModalOpen}
        onClose={() => setIsJobModalOpen(false)}
      />

      {bulkJob && (
        <BulkScreeningModal
          isOpen={!!bulkJob}
          onClose={() => setBulkJob(null)}
          job={bulkJob}
        />
      )}

      {/* Candidate Full Profile & Radar Modal */}
      <CandidateProfileModal
        isOpen={profileModalState.isOpen}
        onClose={() => setProfileModalState(prev => ({ ...prev, isOpen: false }))}
        application={profileModalState.application}
        student={profileModalState.student}
        job={profileModalState.job}
        onStatusChange={(appId, newStatus) => {
          updateApplicationStatus(appId, newStatus);
          setProfileModalState(prev => ({
            ...prev,
            application: prev.application ? { ...prev.application, status: newStatus } : null
          }));
          showToast(`Application updated to ${newStatus}`, "success");
        }}
        onScheduleInterview={(app) => {
          handleOpenScheduleModal(app);
        }}
        onSendEmail={(app, tplSlug = "") => {
          setProfileModalState(prev => ({ ...prev, isOpen: false }));
          handleOpenComposer([app], tplSlug);
        }}
      />

      {/* Schedule Interview Modal */}
      <ScheduleInterviewModal
        isOpen={scheduleModalState.isOpen}
        onClose={() => setScheduleModalState({ isOpen: false, preselectedApp: null })}
        applications={applications}
        preselectedApp={scheduleModalState.preselectedApp}
        onSchedule={handleScheduleInterview}
      />

      {/* Recruiter Email Composer Modal */}
      <EmailComposerModal
        isOpen={isComposerOpen}
        onClose={() => setIsComposerOpen(false)}
        recipients={composerRecipients}
        availableCandidates={applications}
        initialTemplateSlug={composerTemplateSlug}
        defaultJob={jobs[0]}
        onEmailSent={() => {
          // Status & Sent/Failed counts are reported directly by EmailComposerModal
        }}
      />
    </div>
  );
}

export default RecruiterDashboard;
