import React, { useState, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { useJobs } from "../context/JobContext";
import { useToast } from "../context/ToastContext";
import { useAutomation } from "../context/AutomationContext";
import { calculateJobMatch } from "../services/aiEngine";
import { JobExplorer } from "../components/student/JobExplorer";
import { ApplicationTracker } from "../components/student/ApplicationTracker";
import { StudentProfileView } from "../components/student/StudentProfileView";
import { AIMockInterview } from "../components/student/AIMockInterview";
import { GitHubVerificationView } from "../components/student/GitHubVerificationView";
import { CareerReadinessView } from "../components/student/CareerReadinessView";
import { LearningRoadmapView } from "../components/student/LearningRoadmapView";
import { CodingAssessmentView } from "../components/student/CodingAssessmentView";
import { ResumeParserModal } from "../components/student/ResumeParserModal";
import { StudentInterviewScheduleModal } from "../components/student/StudentInterviewScheduleModal";
import { JobDetailModal } from "../components/student/JobDetailModal";
import { NotificationList } from "../components/common/NotificationList";
import { NotificationSettings } from "../components/common/NotificationSettings";
import { StudentRecruiterEmails } from "../components/student/StudentRecruiterEmails";
import { studentAPI } from "../services/api";
import { 
  Sparkles, Briefcase, FileText, Brain, 
  User, CheckCircle, Bookmark, Award, LayoutDashboard,
  Calendar, Bell, Settings, ArrowUpRight, CheckCircle2,
  Clock, MapPin, DollarSign, Video, ShieldCheck, Download,
  ExternalLink, Mail, Zap, RefreshCw, CheckCheck, Lock,
  Plus, Search, Star, AlertCircle, TrendingUp, Menu, X, ArrowRight, Check,
  Terminal, Target
} from "lucide-react";

const NAV = [
  { id: "dashboard",     label: "Workspace Overview",    icon: LayoutDashboard },
  { id: "readiness",     label: "Career Readiness AI",    icon: TrendingUp, highlight: true },
  { id: "github_verify", label: "GitHub Verification",   icon: ShieldCheck },
  { id: "roadmap",       label: "Learning Roadmap",      icon: Award },
  { id: "assessments",   label: "Coding Sandbox",        icon: Terminal },
  { id: "mock_interview",label: "AI Mock Interview",     icon: Brain },
  { id: "jobs",          label: "Recommended Roles",      icon: Briefcase },
  { id: "applications",  label: "My Applications",       icon: FileText },
  { id: "interviews",    label: "Upcoming Interviews",   icon: Calendar },
  { id: "resume",        label: "AI Resume & ATS Score",  icon: Sparkles },
  { id: "profile",       label: "Qualifications & Bio",  icon: User },
  { id: "recruiter_messages", label: "Recruiter Messages", icon: Mail },
  { id: "notifications", label: "Alerts & Notifications", icon: Bell, showBadge: true },
  { id: "settings",      label: "Security & 2FA",        icon: Settings },
];

export function StudentView() {
  const { currentUser, authMode } = useAuth();
  const { jobs, applications, applyForJob } = useJobs();
  const { showToast } = useToast();
  const { triggerWorkflow } = useAutomation();

  const initialNav = (() => {
    const hash = (window.location.hash || "").replace(/^#/, "");
    return NAV.some(n => n.id === hash) ? hash : "dashboard";
  })();
  const [activeNav, setActiveNav] = useState(initialNav);
  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false);
  const [selectedInterviewModal, setSelectedInterviewModal] = useState(null);
  const [selectedJobModal, setSelectedJobModal] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Real data from backend (for server-authenticated users)
  const [realApplications, setRealApplications] = useState(null);
  const [realInterviews, setRealInterviews] = useState(null);
  const [realNotifications, setRealNotifications] = useState(null);
  const [realRecommendations, setRealRecommendations] = useState(null);
  const [loadingData, setLoadingData] = useState(false);

  const isServerAuth = authMode === "server";

  // Load real data from backend for server-authenticated students
  React.useEffect(() => {
    if (!isServerAuth || !currentUser) return;

    const loadStudentData = async () => {
      setLoadingData(true);
      try {
        const [appsRes, ivsRes, notifsRes, recsRes] = await Promise.allSettled([
          studentAPI.getApplications(),
          studentAPI.getInterviews(),
          studentAPI.getNotifications(),
          studentAPI.getRecommendations()
        ]);

        if (appsRes.status === "fulfilled" && appsRes.value.success) {
          setRealApplications(appsRes.value.applications || []);
        }
        if (ivsRes.status === "fulfilled" && ivsRes.value.success) {
          setRealInterviews(ivsRes.value.interviews || []);
        }
        if (notifsRes.status === "fulfilled" && notifsRes.value.success) {
          setRealNotifications(notifsRes.value.notifications || []);
        }
        if (recsRes.status === "fulfilled" && recsRes.value.success) {
          setRealRecommendations(recsRes.value.recommendations || []);
        }
      } catch (err) {
        console.warn("Could not load student data from backend:", err);
      } finally {
        setLoadingData(false);
      }
    };

    loadStudentData();
  }, [isServerAuth, currentUser?.id, currentUser?._id]);

  // Use real data for server-auth, fall back to mock for demo persona, and merge context applications
  const myApplications = useMemo(() => {
    const sid = currentUser?.id || currentUser?._id;
    const contextApps = applications.filter(a => {
      const studentMatch = (sid && (a.studentId === sid || String(a.studentId) === String(sid))) ||
                           (currentUser?.email && a.studentEmail === currentUser.email);
      return studentMatch;
    });

    if (isServerAuth && realApplications !== null) {
      const map = new Map();
      realApplications.forEach(app => {
        const key = String(app.id || app._id || app.jobId);
        map.set(key, app);
      });
      contextApps.forEach(app => {
        const key = String(app.id || app._id || app.jobId);
        if (!map.has(key)) {
          map.set(key, app);
        } else {
          map.set(key, { ...map.get(key), ...app });
        }
      });
      return Array.from(map.values());
    }

    return contextApps;
  }, [isServerAuth, realApplications, applications, currentUser]);

  // Profile completion status calculated from real profile fields
  const profileCompletion = useMemo(() => {
    let score = 0;
    if (currentUser?.name) score += 15;
    if (currentUser?.email) score += 15;
    if ((currentUser?.college || currentUser?.collegeName) && currentUser?.degree) score += 20;
    if (currentUser?.cgpa || currentUser?.gpa) score += 10;
    if (currentUser?.skills?.length > 0) score += 20;
    if (currentUser?.resumeScore > 0) score += 20;
    return Math.min(score, 100);
  }, [currentUser]);

  // Scheduled interviews — real or mock
  const interviews = useMemo(() => {
    if (isServerAuth && realInterviews !== null) return realInterviews;
    // Demo mock data fallback
    return [
      {
        id: "iv_stu_1",
        jobTitle: "AI Fullstack Engineer",
        company: "Stripe",
        date: "Sep 10, 2026", time: "11:00 AM PST", timezone: "PST",
        type: "Technical Round 1 (System Architecture & Coding)",
        format: "Google Meet",
        meetingLink: "https://meet.google.com/rvk-ptxw-dfg",
        interviewer: "Sarah Chen (Lead Technical Recruiter)",
        status: "Confirmed",
        notes: "Review multi-modal RAG search pipelines, event streaming, and hands-on React components."
      },
      {
        id: "iv_stu_2",
        jobTitle: "Cloud Data Platform Engineer",
        company: "Google DeepMind",
        date: "Sep 15, 2026", time: "02:00 PM PST", timezone: "PST",
        type: "System Design & Distributed Data",
        format: "Zoom",
        meetingLink: "https://zoom.us/j/981245892",
        interviewer: "Priya Patel (Principal Infrastructure Architect)",
        status: "Scheduled",
        notes: "Review distributed message queues, partition tolerance, and vector index sharding."
      }
    ];
  }, [isServerAuth, realInterviews]);

  const [notificationsState, setNotificationsState] = useState([
    { id: "sn_1", title: "New Job Match: AI Fullstack Engineer @ Stripe", subtitle: "Your profile matches 95% of essential skills for this opening.", time: "15 min ago", read: false },
    { id: "sn_2", title: "Interview Scheduled: Stripe Technical Round 1", subtitle: "Confirmed for Sep 10 at 11:00 AM PST. Google Meet link dispatched.", time: "2h ago", read: false },
    { id: "sn_3", title: "Application Shortlisted: Figma", subtitle: "Your application for Frontend Interaction Engineer was Shortlisted!", time: "1d ago", read: false }
  ]);

  // Merge real notifications into state when available
  React.useEffect(() => {
    if (isServerAuth && realNotifications !== null) {
      setNotificationsState(realNotifications.map(n => ({
        id: n.id,
        type: n.type,
        title: n.title,
        subtitle: n.message,
        time: n.createdAt || n.created_at || "Recently",
        read: Boolean(n.read || n.is_read)
      })));
    }
  }, [isServerAuth, realNotifications]);

  const notifications = notificationsState;
  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  // Top recommended jobs — real from backend or local AI engine
  const topRecommendedJobs = useMemo(() => {
    if (isServerAuth && realRecommendations !== null) {
      return realRecommendations.slice(0, 3).map(j => ({
        ...j,
        match: j.match || {
          score: j.matchScore ?? 85,
          fitLevel: j.fitLevel ?? "Strong Match",
          recommendation: j.recommendation ?? "",
          essentialMatched: j.essentialMatched ?? [],
          essentialMissing: j.essentialMissing ?? [],
          secondaryMatched: j.secondaryMatched ?? [],
          summary: j.summary ?? ""
        }
      }));
    }
    return (jobs || []).map(j => ({
      ...j,
      match: calculateJobMatch(currentUser?.skills || [], j, currentUser?.resumeScore || 94)
    })).sort((a, b) => ((b.match?.score ?? 0) - (a.match?.score ?? 0))).slice(0, 3);
  }, [isServerAuth, realRecommendations, jobs, currentUser]);

  const handleMarkNotifRead = (id) => {
    setNotificationsState(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleMarkAllNotifsRead = () => {
    setNotificationsState(prev => prev.map(n => ({ ...n, read: true })));
    showToast("All notifications marked as read.", "info");
  };

  return (
    <div style={{ display: "flex", minHeight: "calc(100vh - 65px)", background: "var(--bg-primary)" }}>
      
      {/* ── Left Sidebar Navigation ── */}
      <aside 
        style={{
          width: "240px",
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
        }}
        className={`sidebar-nav ${mobileSidebarOpen ? "mobile-open" : ""}`}
      >
        {/* Student Dossier Pill */}
        <div style={{ padding: "0 1.25rem 1.25rem", borderBottom: "1px solid var(--border-neutral)", marginBottom: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <img
              src={currentUser?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
              alt={currentUser?.name}
              style={{ width: "38px", height: "38px", borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border-neutral)" }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 750, fontSize: "0.85rem", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {currentUser?.name || "Student"}
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--accent-success)", fontWeight: 650, display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <CheckCircle2 size={11} /> TPO Cleared
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
          {NAV.map(item => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setActiveNav(item.id); setMobileSidebarOpen(false); }}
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
                    borderRadius: "var(--radius-full)", padding: "0.05rem 0.4rem",
                    marginLeft: "auto"
                  }}>
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Profile Completion Indicator in sidebar footer */}
        <div style={{ marginTop: "auto", padding: "1.25rem", borderTop: "1px solid var(--border-neutral)" }}>
          <div className="flex-between" style={{ fontSize: "0.72rem", marginBottom: "0.35rem" }}>
            <span style={{ color: "var(--text-muted)", fontWeight: 600 }}>Profile Completeness</span>
            <span style={{ fontWeight: 750, color: "var(--accent-primary)" }}>{profileCompletion}%</span>
          </div>
          <div style={{ height: "5px", background: "var(--border-neutral)", borderRadius: "3px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${profileCompletion}%`, background: "var(--accent-primary)", borderRadius: "3px" }} />
          </div>
        </div>
      </aside>

      {/* ── Main Workspace Content ── */}
      <main style={{ flex: 1, padding: "2rem 2.25rem", overflowY: "auto", minWidth: 0 }}>
        
        {/* Mobile menu trigger */}
        <div className="mobile-nav-toggle-row" style={{ display: "none", marginBottom: "1rem" }}>
          <button
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="btn btn-secondary btn-sm"
          >
            {mobileSidebarOpen ? <X size={15} /> : <Menu size={15} />}
            <span>Workspace Navigation</span>
          </button>
        </div>

        {/* 1. DASHBOARD OVERVIEW */}
        {activeNav === "dashboard" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            
            {/* Action Required Banner (Upcoming Interview) — Only if interviews exist */}
            {interviews.length > 0 && (
              <div style={{
                background: "var(--primary-50)",
                border: "1px solid var(--border-neutral)",
                borderRadius: "var(--radius-md)",
                padding: "1.1rem 1.4rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "1rem"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <div style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-neutral)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--accent-primary)"
                  }}>
                    <Calendar size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 750, fontSize: "0.88rem", color: "var(--text-primary)" }}>
                      Upcoming: {interviews[0].round || "Technical Interview"} with {interviews[0].company || "Employer"}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)", marginTop: "1px" }}>
                      Scheduled for <strong>{interviews[0].scheduledTime || interviews[0].date || "Upcoming"}</strong>
                      {interviews[0].interviewer && <> • Evaluator: {interviews[0].interviewer}</>}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button 
                    onClick={() => setActiveNav("mock_interview")}
                    className="btn btn-secondary btn-sm"
                  >
                    <Brain size={13} /> Practice AI Mock
                  </button>
                  {interviews[0].meetingLink && (
                    <a
                      href={interviews[0].meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                      style={{ textDecoration: "none" }}
                    >
                      <Video size={13} /> Meeting Link
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Personalized Welcome Header */}
            <div className="panel" style={{ padding: "1.6rem 1.8rem" }}>
              <div className="flex-between" style={{ flexWrap: "wrap", gap: "1.25rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "1.15rem" }}>
                  <img
                    src={currentUser?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
                    alt={currentUser?.name}
                    style={{ width: "56px", height: "56px", borderRadius: "12px", objectFit: "cover", border: "1px solid var(--border-neutral)" }}
                  />
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                      <h2 style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>
                        Welcome back, {currentUser?.name?.split(" ")[0] || "Student"}
                      </h2>
                      <span className="badge badge-emerald">Verified Active Candidate</span>
                    </div>
                    <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.25rem", margin: 0 }}>
                      {currentUser?.college || currentUser?.collegeName || currentUser?.university || "Institution"} • {currentUser?.degree || "Student Profile"} {currentUser?.cgpa || currentUser?.gpa ? `(CGPA: ${currentUser.cgpa || currentUser.gpa})` : ""}
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setIsResumeModalOpen(true)}>
                    <Sparkles size={13} color="var(--accent-primary)" />
                    <span>ATS Quality: <strong>{currentUser?.resumeScore || 0}%</strong></span>
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={() => setActiveNav("jobs")}>
                    <Briefcase size={13} />
                    <span>Explore AI Matches</span>
                  </button>
                </div>
              </div>
            </div>

            {/* KPI Metrics Row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem" }}>
              {[
                { label: "Career Readiness", value: `${currentUser?.readinessScore || 82}%`, sub: currentUser?.readinessTier || "Role Benchmarked", icon: TrendingUp, nav: "readiness" },
                { label: "Verified Projects", value: currentUser?.verifiedProjectsCount || (currentUser?.githubVerified ? "2" : "1"), sub: "Codebase & AST evidence", icon: ShieldCheck, nav: "github_verify" },
                { label: "Recommended Roles", value: jobs.length, sub: "5-factor matching model", icon: Briefcase, nav: "jobs" },
                { label: "Active Applications", value: myApplications.length, sub: "In recruiter pipeline", icon: FileText, nav: "applications" },
                { label: "Upcoming Interviews", value: interviews.length, sub: "Technical & architecture", icon: Calendar, nav: "interviews" },
              ].map(kpi => (
                <div
                  key={kpi.label}
                  className="card"
                  onClick={() => setActiveNav(kpi.nav)}
                  style={{ cursor: "pointer", display: "flex", flexDirection: "column", gap: "0.4rem", padding: "1.15rem" }}
                >
                  <div className="flex-between">
                    <span style={{ fontSize: "0.78rem", fontWeight: 650, color: "var(--text-secondary)" }}>{kpi.label}</span>
                    <kpi.icon size={15} color="var(--accent-primary)" />
                  </div>
                  <div style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--text-primary)", lineHeight: 1.1 }}>
                    {kpi.value}
                  </div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{kpi.sub}</div>
                </div>
              ))}
            </div>

            {/* Real Applications Table (Structured Data, Not Generic Cards) */}
            <div className="panel" style={{ padding: "1.5rem" }}>
              <div className="flex-between" style={{ marginBottom: "1rem" }}>
                <div>
                  <h3 style={{ fontSize: "1.05rem", fontWeight: 750, color: "var(--text-primary)", margin: 0 }}>
                    Recent Application Statuses
                  </h3>
                  <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    Live recruitment tracker synchronized with employer ATS
                  </div>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => setActiveNav("applications")}>
                  Full Pipeline ({myApplications.length})
                </button>
              </div>

              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Role & Organization</th>
                      <th>Match Score</th>
                      <th>Submitted Date</th>
                      <th>Current Stage</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myApplications.slice(0, 4).map(app => (
                      <tr key={app.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{app.jobTitle}</div>
                          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{app.company}</div>
                        </td>
                        <td>
                          <span style={{ fontWeight: 800, color: "var(--accent-primary)" }}>
                            {app.matchScore || 95}%
                          </span>
                        </td>
                        <td style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                          {app.appliedDate || "Sep 04, 2026"}
                        </td>
                        <td>
                          <span className={`badge ${
                            app.status === "Shortlisted" ? "badge-emerald" :
                            app.status === "Interview" ? "badge-indigo" :
                            app.status === "Offered" ? "badge-emerald" : "badge-cyan"
                          }`}>
                            {app.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setActiveNav("applications")}
                            style={{ fontSize: "0.74rem" }}
                          >
                            Details →
                          </button>
                        </td>
                      </tr>
                    ))}
                    {myApplications.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)" }}>
                          No applications submitted yet. Browse open roles below to apply!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Split Row: Top AI Recommended Roles & Skill Match Breakdown */}
            <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "1.5rem" }} className="dashboard-split-row">
              
              {/* Top AI Recommended Roles */}
              <div className="panel" style={{ padding: "1.4rem" }}>
                <div className="flex-between" style={{ marginBottom: "1rem" }}>
                  <h3 style={{ fontSize: "1rem", fontWeight: 750, color: "var(--text-primary)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <Sparkles size={15} color="var(--accent-primary)" />
                    <span>Top Compatible Roles</span>
                  </h3>
                  <button className="btn btn-ghost btn-sm" onClick={() => setActiveNav("jobs")} style={{ fontSize: "0.74rem" }}>
                    View All ({jobs.length})
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {topRecommendedJobs.map(job => (
                    <div
                      key={job.id}
                      className="card"
                      style={{ padding: "1rem", cursor: "pointer" }}
                      onClick={() => setSelectedJobModal(job)}
                    >
                      <div className="flex-between">
                        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                          <img src={job.logo} alt={job.company} style={{ width: "38px", height: "38px", borderRadius: "6px", objectFit: "cover", border: "1px solid var(--border-neutral)" }} />
                          <div>
                            <div style={{ fontWeight: 750, fontSize: "0.88rem", color: "var(--text-primary)" }}>{job.title}</div>
                            <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{job.company} • {job.location}</div>
                          </div>
                        </div>

                        <span className="badge badge-emerald" style={{ fontSize: "0.74rem" }}>
                          {job.match?.score ?? job.matchScore ?? 85}% Fit
                        </span>
                      </div>

                      <div style={{ display: "flex", gap: "0.3rem", marginTop: "0.6rem", flexWrap: "wrap" }}>
                        {(Array.isArray(job.essentialSkills) 
                          ? job.essentialSkills 
                          : typeof job.essentialSkills === 'string' 
                            ? job.essentialSkills.split(/[\s,]+/).filter(Boolean) 
                            : []
                        ).slice(0, 3).map(sk => (
                          <span key={sk} className="skill-tag" style={{ fontSize: "0.68rem" }}>{sk}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Skill Gap & Strengths Panel */}
              <div className="panel" style={{ padding: "1.4rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                  <h3 style={{ fontSize: "1rem", fontWeight: 750, color: "var(--text-primary)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <Brain size={15} color="var(--accent-primary)" />
                    <span>Skill Alignment & Bridging</span>
                  </h3>
                  <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    Deterministic comparison against current market openings
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--accent-success)", marginBottom: "0.35rem", textTransform: "uppercase" }}>
                    Confirmed Core Strengths
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                    {(currentUser?.skills || ["React", "TypeScript", "Python", "FastAPI", "Docker", "Node.js"]).slice(0, 6).map(s => (
                      <span key={s} className="skill-tag matched" style={{ fontSize: "0.72rem" }}>
                        ✓ {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--accent-warning)", marginBottom: "0.35rem", textTransform: "uppercase" }}>
                    Recommended Next Skills
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                    {["Kubernetes", "GraphQL Sharding", "Distributed Queues"].map(s => (
                      <span key={s} className="skill-tag" style={{ fontSize: "0.72rem" }}>
                        + {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{
                  marginTop: "auto",
                  padding: "0.85rem",
                  background: "var(--bg-subtle)",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border-neutral)",
                  fontSize: "0.76rem",
                  color: "var(--text-secondary)",
                  lineHeight: 1.5
                }}>
                  <strong>AI Career Tip:</strong> Adding container orchestration (Kubernetes) to your profile will increase your match score for 2 additional enterprise openings by +8%.
                </div>
              </div>

            </div>

          </div>
        )}

        {/* 2. RECOMMENDED JOBS & EXPLORER */}
        {activeNav === "jobs" && <JobExplorer />}

        {/* 3. MY APPLICATIONS PIPELINE */}
        {activeNav === "applications" && <ApplicationTracker applications={myApplications} />}

        {/* 4. UPCOMING INTERVIEWS MANAGEMENT */}
        {activeNav === "interviews" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--text-primary)" }}>Scheduled Interview Rounds</h3>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                Confirmed rounds, technical evaluators, video conference meeting links, and prep briefs.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {interviews.map(iv => (
                <div key={iv.id} className="card" style={{ padding: "1.4rem" }}>
                  <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <h4 style={{ fontWeight: 750, fontSize: "1.05rem", color: "var(--text-primary)", margin: 0 }}>{iv.jobTitle}</h4>
                        <span className="badge badge-emerald">{iv.status}</span>
                      </div>
                      <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>
                        {iv.company} • {iv.type}
                      </div>
                      <div style={{ display: "flex", gap: "0.85rem", marginTop: "0.45rem", fontSize: "0.78rem", color: "var(--text-muted)", flexWrap: "wrap" }}>
                        <span>📅 {iv.date}</span>
                        <span>•</span>
                        <span>⏰ {iv.time}</span>
                        <span>•</span>
                        <span>👤 {iv.interviewer}</span>
                        <span>•</span>
                        <span>Format: {iv.format}</span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <a
                        href={iv.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                        style={{ textDecoration: "none" }}
                      >
                        <Video size={13} /> Join Call
                      </a>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedInterviewModal(iv)}
                      >
                        Prep Briefing
                      </button>
                    </div>
                  </div>

                  {iv.notes && (
                    <div style={{ marginTop: "0.85rem", paddingTop: "0.65rem", borderTop: "1px solid var(--border-neutral)", fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                      <strong>Preparation Focus: </strong>{iv.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. AI RESUME ANALYSIS */}
        {activeNav === "resume" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--text-primary)" }}>Resume Intelligence & ATS Optimization</h3>
                <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                  Evaluates document structure, keyword density, parseability, and role fit.
                </p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => setIsResumeModalOpen(true)}>
                <Sparkles size={13} /> Upload & Re-scan Resume
              </button>
            </div>

            {/* Score Display */}
            <div className="panel" style={{ padding: "1.5rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.5rem", alignItems: "center" }}>
                <div style={{ textAlign: "center", borderRight: "1px solid var(--border-neutral)", paddingRight: "1rem" }}>
                  <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                    ATS COMPATIBILITY SCORE
                  </div>
                  <div style={{ fontSize: "3.2rem", fontWeight: 900, color: "var(--accent-primary)", lineHeight: 1.1, margin: "0.25rem 0" }}>
                    {currentUser?.resumeScore || 94}%
                  </div>
                  <span className="badge badge-emerald">
                    Top 5% Stanford Candidate
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {[
                    { label: "Technical Keyword Coverage", val: 96 },
                    { label: "Quantified Impact Metrics",   val: 92 },
                    { label: "Formatting & Parseability",   val: 98 },
                    { label: "Role Relevance & Hierarchy",  val: 90 },
                  ].map(meter => (
                    <div key={meter.label}>
                      <div className="flex-between" style={{ fontSize: "0.76rem", marginBottom: "0.25rem" }}>
                        <span style={{ color: "var(--text-secondary)" }}>{meter.label}</span>
                        <strong style={{ color: "var(--text-primary)" }}>{meter.val}%</strong>
                      </div>
                      <div style={{ height: "5px", background: "var(--border-neutral)", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${meter.val}%`, background: "var(--accent-primary)", borderRadius: "3px" }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Resume Text Viewer */}
            <div className="panel" style={{ padding: "1.5rem" }}>
              <div className="flex-between" style={{ marginBottom: "0.85rem" }}>
                <h4 style={{ fontWeight: 750, fontSize: "0.95rem", color: "var(--text-primary)", margin: 0 }}>Extracted Resume Content (pdfplumber)</h4>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => showToast("Downloading parsed resume text.", "info")}
                >
                  <Download size={12} /> Export Text
                </button>
              </div>
              <div style={{
                background: "var(--bg-subtle)",
                border: "1px solid var(--border-neutral)",
                borderRadius: "var(--radius-sm)",
                padding: "1rem",
                fontFamily: "monospace",
                fontSize: "0.78rem",
                color: "var(--text-secondary)",
                whiteSpace: "pre-wrap",
                maxHeight: "300px",
                overflowY: "auto",
                lineHeight: 1.6
              }}>
                {currentUser?.resumeText || `ALEX RIVERA\nEmail: alex.rivera@stanford.edu | GitHub: github.com/alexrivera-ai\nEDUCATION: Stanford University - B.S. in Computer Science (GPA: 3.92)\nSKILLS: React, TypeScript, Python, PyTorch, Node.js, Next.js, Docker, PostgreSQL, Redis, FastAPI\nPROJECTS: NeuralCanvas (2k+ GitHub stars), Distributed Job Queue (10k tasks/min)`}
              </div>
            </div>
          </div>
        )}

        {/* 6. PROFILE VIEW */}
        {activeNav === "profile" && <StudentProfileView />}

        {/* 7. MOCK INTERVIEW */}
        {activeNav === "mock_interview" && <AIMockInterview />}

        {/* 8. GITHUB VERIFICATION */}
        {activeNav === "github_verify" && <GitHubVerificationView currentUser={currentUser} />}

        {/* 9. CAREER READINESS */}
        {activeNav === "readiness" && (
          <CareerReadinessView
            currentUser={currentUser}
            onNavigateToRoadmap={() => setActiveNav("roadmap")}
            onNavigateToAssessments={() => setActiveNav("assessments")}
          />
        )}

        {/* 10. LEARNING ROADMAP */}
        {activeNav === "roadmap" && (
          <LearningRoadmapView
            currentUser={currentUser}
            onNavigateToAssessments={() => setActiveNav("assessments")}
          />
        )}

        {/* 11. CODING ASSESSMENT SANDBOX */}
        {activeNav === "assessments" && <CodingAssessmentView currentUser={currentUser} />}

        {/* 12. RECRUITER DIRECT MESSAGES */}
        {activeNav === "recruiter_messages" && (
          <StudentRecruiterEmails onNavigateToSettings={() => setActiveNav("settings")} />
        )}

        {/* 13. NOTIFICATIONS */}
        {activeNav === "notifications" && (
          <NotificationList
            onNavigateToSection={(n) => {
              if (n.type?.includes("recruiter_email") || n.type?.includes("recruiter_message") || n.type?.includes("recruiter_feedback") || n.type?.includes("assessment") || n.type?.includes("follow_up") || n.type?.includes("job_opportunity")) {
                setActiveNav("recruiter_messages");
              } else if (n.type?.includes("job")) {
                setActiveNav("jobs");
              } else if (n.type?.includes("interview")) {
                setActiveNav("interviews");
              } else if (n.type?.includes("application") || n.type?.includes("shortlisted") || n.type?.includes("offer") || n.type?.includes("stage")) {
                setActiveNav("applications");
              } else if (n.type?.includes("resume")) {
                setActiveNav("resume");
              }
            }}
          />
        )}

        {/* 9. SETTINGS & NOTIFICATION PREFERENCES */}
        {activeNav === "settings" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--text-primary)" }}>Settings &amp; Email Notifications</h3>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                Manage account credentials, institutional verification, and transactional email alerts.
              </p>
            </div>

            <div className="panel" style={{ padding: "1.5rem" }}>
              <h4 style={{ fontWeight: 750, fontSize: "0.95rem", color: "var(--text-primary)", marginBottom: "1rem" }}>Student Identification</h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
                <div>
                  <label>Full Name</label>
                  <input className="input-control" defaultValue={currentUser?.name || "Alex Rivera"} readOnly />
                </div>
                <div>
                  <label>University Email</label>
                  <input className="input-control" defaultValue={currentUser?.email || "alex.rivera@stanford.edu"} readOnly />
                </div>
                <div>
                  <label>Institution</label>
                  <input className="input-control" defaultValue={currentUser?.university || "Stanford University"} readOnly />
                </div>
                <div>
                  <label>Institutional Status</label>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", height: "38px", color: "var(--accent-success)", fontWeight: 700, fontSize: "0.85rem" }}>
                    <CheckCircle2 size={16} /> Verified Academic Clearance
                  </div>
                </div>
              </div>
            </div>

            {/* Notification Preferences & Delivery Diagnostics */}
            <NotificationSettings />
          </div>
        )}

      </main>

      {/* Modals */}
      <ResumeParserModal
        isOpen={isResumeModalOpen}
        onClose={() => setIsResumeModalOpen(false)}
      />
      <StudentInterviewScheduleModal
        isOpen={!!selectedInterviewModal}
        onClose={() => setSelectedInterviewModal(null)}
        interview={selectedInterviewModal}
      />
      <JobDetailModal
        isOpen={!!selectedJobModal}
        onClose={() => setSelectedJobModal(null)}
        job={selectedJobModal}
      />

      <style>{`
        @media (max-width: 860px) {
          .sidebar-nav {
            position: fixed !important;
            left: -260px;
            top: 60px;
            bottom: 0;
            z-index: 150;
            transition: left 0.25s ease;
            box-shadow: var(--shadow-dropdown);
          }
          .sidebar-nav.mobile-open {
            left: 0 !important;
          }
          .mobile-nav-toggle-row {
            display: block !important;
          }
          .dashboard-split-row {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

    </div>
  );
}

export default StudentView;
