import React, { useState, useMemo, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useJobs } from "../context/JobContext";
import { useToast } from "../context/ToastContext";
import { useAutomation } from "../context/AutomationContext";
import { CollegeStudentManager } from "../components/college/CollegeStudentManager";
import { CampusDriveSchedulerModal } from "../components/college/CampusDriveSchedulerModal";
import { CampusAnnouncementModal } from "../components/college/CampusAnnouncementModal";
import { CollegeStudentDetailModal } from "../components/college/CollegeStudentDetailModal";
import { NotificationSettings } from "../components/common/NotificationSettings";
import { collegesAPI } from "../services/api";
import { 
  Building2, GraduationCap, Briefcase, Calendar, 
  Layers, Plus, CheckCircle, Shield, LayoutDashboard,
  Award, TrendingUp, Users, Bell, Settings, Search,
  ArrowUpRight, MapPin, DollarSign, ExternalLink, Mail,
  Phone, Globe, Edit2, Save, Send, CheckCircle2, XCircle,
  Zap, Clock, Sparkles, Filter, CheckCheck, Lock, Star, ShieldCheck,
  Download
} from "lucide-react";

const NAV = [
  { id: "overview",       label: "Dashboard",                 icon: LayoutDashboard },
  { id: "college_profile",label: "College Profile",           icon: Building2 },
  { id: "students",       label: "Student Management",        icon: GraduationCap },
  { id: "jobs",           label: "Job Opportunities & Firms", icon: Briefcase },
  { id: "drives",         label: "Placement Drives",          icon: Calendar, highlight: true },
  { id: "applications",   label: "Placement Pipeline Stats",  icon: Layers },
  { id: "analytics",      label: "Analytics & Reports",       icon: TrendingUp },
  { id: "announcements",  label: "Announcements & Alerts",    icon: Bell, showBadge: true },
  { id: "settings",       label: "Settings & Security",       icon: Settings },
];

export function CollegeView() {
  const { currentUser } = useAuth();
  const { jobs, students, campusDrives, recruiters, applications, toggleStudentEligibility } = useJobs();
  const { showToast } = useToast();
  const { triggerWorkflow } = useAutomation();

  const [activeNav, setActiveNav] = useState("overview");
  const [isScheduleDriveOpen, setIsScheduleDriveOpen] = useState(false);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [selectedStudentDossier, setSelectedStudentDossier] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [liveAnalytics, setLiveAnalytics] = useState(null);

  useEffect(() => {
    let mounted = true;
    const colId = currentUser?.collegeId || currentUser?.id || "col_1";
    collegesAPI.getAnalytics(colId).then(res => {
      if (mounted && res.success && res.analytics) {
        setLiveAnalytics(res.analytics);
      }
    }).catch(() => {});
    return () => { mounted = false; };
  }, [currentUser]);

  const handleExportReport = async (format = "json") => {
    setIsExporting(true);
    try {
      const colId = currentUser?.collegeId || currentUser?.id || "col_1";
      if (format === "csv") {
        const token = localStorage.getItem("smarthire_token");
        const res = await fetch(`/api/v1/colleges/${colId}/reports/export?format=csv`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `Placement_Report_${colId}_${new Date().toISOString().slice(0, 10)}.csv`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          showToast("Official placement report (CSV) exported successfully.", "success");
        } else {
          showToast("Unable to generate CSV report.", "error");
        }
      } else {
        const res = await collegesAPI.exportPlacementReport(colId);
        if (res.success && res.report) {
          const jsonStr = JSON.stringify(res.report, null, 2);
          const blob = new Blob([jsonStr], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          const colSafeName = (res.report.collegeName || "campus").replace(/[^a-zA-Z0-9]/g, "_");
          a.download = `Placement_Report_${colSafeName}_${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          showToast("Official placement report (JSON) exported successfully.", "success");
        } else {
          showToast("Unable to generate placement report.", "error");
        }
      }
    } catch {
      showToast("Report generation failed.", "error");
    } finally {
      setIsExporting(false);
    }
  };

  // College Profile State
  const [editingProfile, setEditingProfile] = useState(false);
  const [collegeProfile, setCollegeProfile] = useState({
    name: currentUser?.name || "Stanford University",
    location: "Stanford, CA · Silicon Valley Campus",
    accreditation: "Tier-1 Global Accredited Institution",
    departments: "Computer Science, AI & Robotics, Data Science, Electrical Engineering, Software Systems",
    tpoName: currentUser?.headName || "Dr. Robert Sterling",
    tpoTitle: currentUser?.headTitle || "Dean of Training & Corporate Placement Cell",
    email: "tpo@stanford.edu",
    phone: "+1 (650) 723-2300",
    website: "https://placements.stanford.edu",
    description: "Stanford University's Career Development & Corporate Placement Cell connects leading global technology enterprises with world-class engineering, machine learning, and computer science talent. Our placement cell oversees recruitment drives, curriculum alignment, and student career acceleration."
  });

  const updateProfileField = (k, v) => setCollegeProfile(prev => ({ ...prev, [k]: v }));

  // Announcements State
  const [announcements, setAnnouncements] = useState([
    {
      id: "ann_1",
      title: "Stripe Fall 2026 On-Campus Drive Registration Open",
      type: "Placement Drive Alert",
      targetDept: "Computer Science & Data Science",
      message: "Stripe will visit campus for AI Fullstack and Infrastructure roles ($185k CTC). Min GPA requirement: 3.5. Register your profile before Sep 08.",
      timestamp: "2 hours ago",
      read: false
    },
    {
      id: "ann_2",
      title: "Google DeepMind Systems Engineering Shortlist Released",
      type: "Shortlist Result",
      targetDept: "All Departments",
      message: "The first round shortlist for Google DeepMind Cloud & Distributed Data roles has been dispatched. Check your student portal.",
      timestamp: "1 day ago",
      read: false
    },
    {
      id: "ann_3",
      title: "Mandatory Resume & Portfolio Verification Notice",
      type: "Resume Verification",
      targetDept: "All Departments",
      message: "All graduating Class of 2026 students must verify their UAG academic transcripts and uploaded resume before campus drive clearances are finalized.",
      timestamp: "3 days ago",
      read: true
    }
  ]);

  const unreadCount = useMemo(() => announcements.filter(a => !a.read).length, [announcements]);

  // Students belonging to this college
  const collegeStudents = useMemo(() => {
    return students.filter(s => 
      currentUser ? (s.collegeId === currentUser.id || s.collegeName === currentUser.name) : true
    );
  }, [students, currentUser]);

  const placedStudents = useMemo(() => collegeStudents.filter(s => s.placementStatus === "Placed"), [collegeStudents]);
  const eligibleStudents = useMemo(() => collegeStudents.filter(s => s.eligibilityCleared), [collegeStudents]);
  const placementRate = collegeStudents.length > 0 ? Math.round((placedStudents.length / collegeStudents.length) * 100) : 91;

  // Handlers
  const handlePublishAnnouncement = (newAnn) => {
    setAnnouncements(prev => [newAnn, ...prev]);
    showToast(`Announcement "${newAnn.title}" published & broadcast via n8n! 📢`, "success");
    triggerWorkflow("wf_3", {
      drive: newAnn.title,
      college: collegeProfile.name,
      eligibleCount: eligibleStudents.length,
      status: "Broadcast Dispatched"
    });
  };

  const handleMarkAnnRead = (id) => {
    setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, read: true } : a));
  };

  const handleMarkAllAnnRead = () => {
    setAnnouncements(prev => prev.map(a => ({ ...a, read: true })));
    showToast("All campus announcements marked as read.", "info");
  };

  return (
    <div style={{ display: "flex", gap: "0", minHeight: "calc(100vh - 60px)", background: "var(--bg-primary)" }}>
      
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
        {/* College TPO Identity Box */}
        <div style={{ padding: "0 1.25rem 1.25rem", borderBottom: "1px solid var(--border-neutral)", marginBottom: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <img
              src={currentUser?.logo || "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100"}
              alt={currentUser?.name}
              style={{ width: "38px", height: "38px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border-neutral)" }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 750, fontSize: "0.85rem", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {collegeProfile.name}
              </div>
              <div style={{ fontSize: "0.72rem", color: "var(--accent-primary)", fontWeight: 650 }}>
                ✓ Placement Cell (TPO)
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
                }}>Live</span>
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
      <main style={{ flex: 1, padding: "2rem 2.25rem", overflowY: "auto", minWidth: 0 }}>
        
        {/* 1. OVERVIEW DASHBOARD */}
        {activeNav === "overview" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            
            {/* Pending Institutional Review Notice */}
            {(currentUser?.status === "pending" || currentUser?.isVerified === false) && (
              <div style={{
                padding: "0.85rem 1.25rem",
                borderRadius: "var(--radius-md)",
                background: "rgba(245, 158, 11, 0.1)",
                border: "1px solid rgba(245, 158, 11, 0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                fontSize: "0.82rem",
                color: "#b45309"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <Clock size={16} color="#d97706" />
                  <span>
                    <strong>Institutional Verification Pending:</strong> Your placement cell registration is under administrative verification. Student placement records and institutional analytics will be unlocked upon approval.
                  </span>
                </div>
                <span style={{
                  padding: "0.2rem 0.6rem",
                  borderRadius: "999px",
                  background: "#fef3c7",
                  color: "#92400e",
                  fontWeight: 700,
                  fontSize: "0.72rem",
                  textTransform: "uppercase"
                }}>
                  Pending Approval
                </span>
              </div>
            )}

            {/* Top Banner */}
            <div className="panel" style={{
              padding: "1.6rem 2rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1.25rem"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
                <img
                  src={currentUser?.logo || "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100"}
                  alt={collegeProfile.name}
                  style={{ width: "56px", height: "56px", borderRadius: "12px", objectFit: "cover", border: "1px solid var(--border-neutral)" }}
                />
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <h2 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>
                      {collegeProfile.name}
                    </h2>
                    <span className="badge badge-cyan"><CheckCircle2 size={12} /> Accredited TPO</span>
                  </div>
                  <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.25rem", margin: 0 }}>
                    {collegeProfile.tpoName} · {collegeProfile.tpoTitle} · {collegeProfile.location}
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setIsAnnouncementModalOpen(true)}>
                  <Bell size={14} /> Broadcast Notice
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => setIsScheduleDriveOpen(true)}>
                  <Plus size={14} /> Schedule Campus Drive
                </button>
              </div>
            </div>

            {/* Quick Actions Hub */}
            <div className="panel" style={{ padding: "1.1rem 1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Zap size={16} color="var(--accent-primary)" />
                  <span style={{ fontSize: "0.82rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-muted)" }}>
                    Placement Officer Quick Actions:
                  </span>
                </div>
                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setIsScheduleDriveOpen(true)} style={{ fontSize: "0.75rem" }}>
                    <Calendar size={12} /> Schedule Campus Drive
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setActiveNav("students")} style={{ fontSize: "0.75rem" }}>
                    <GraduationCap size={12} /> Verify Clearances ({eligibleStudents.length})
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setActiveNav("jobs")} style={{ fontSize: "0.75rem" }}>
                    <Briefcase size={12} /> Review Corporate Roles
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setIsAnnouncementModalOpen(true)} style={{ fontSize: "0.75rem", color: "var(--accent-primary)" }}>
                    <Send size={12} /> Broadcast to Students
                  </button>
                </div>
              </div>
            </div>

            {/* KPI Cards Row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem" }}>
              {[
                {
                  label: "Placement Rate",
                  value: liveAnalytics ? liveAnalytics.placementRate : `${placementRate}%`,
                  sub: `${liveAnalytics ? liveAnalytics.placedStudents : placedStudents.length} of ${liveAnalytics ? liveAnalytics.totalStudents : collegeStudents.length} placed`,
                  icon: Award,
                  color: "#16a34a",
                  nav: "students"
                },
                {
                  label: "Registered Students",
                  value: liveAnalytics ? liveAnalytics.totalStudents : collegeStudents.length,
                  sub: `${liveAnalytics ? liveAnalytics.eligibleStudents : eligibleStudents.length} drive cleared`,
                  icon: GraduationCap,
                  color: "#134e44",
                  nav: "students"
                },
                {
                  label: "Recruiting Partners",
                  value: liveAnalytics?.partnerCompaniesCount || recruiters.length,
                  sub: "Partner enterprises",
                  icon: Briefcase,
                  color: "#0f766e",
                  nav: "jobs"
                },
                {
                  label: "On-Campus Drives",
                  value: campusDrives.length,
                  sub: "Active schedules",
                  icon: Calendar,
                  color: "#d97706",
                  nav: "drives"
                },
                {
                  label: "Average CTC Offer",
                  value: liveAnalytics?.averagePackage || "$0",
                  sub: `Highest: ${liveAnalytics?.highestPackage || "$0"}`,
                  icon: TrendingUp,
                  color: "#2563eb",
                  nav: "analytics"
                },
              ].map(kpi => (
                <div
                  key={kpi.label}
                  className="panel"
                  style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.5rem", cursor: "pointer", transition: "all 0.15s ease" }}
                  onClick={() => setActiveNav(kpi.nav)}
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

            {/* Two Column Layout: Upcoming Drives & Placement Velocity */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "1.5rem" }}>
              
              {/* Upcoming Drives Spotlight */}
              <div className="panel" style={{ padding: "1.5rem" }}>
                <div className="flex-between" style={{ marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "1.05rem", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Calendar size={16} color="var(--accent-primary)" /> Confirmed Campus Recruitment Drives
                  </h3>
                  <button className="btn btn-secondary btn-sm" onClick={() => setActiveNav("drives")} style={{ fontSize: "0.72rem" }}>
                    All Drives ({campusDrives.length})
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                  {campusDrives.map(d => (
                    <div key={d.id} className="card" style={{ padding: "1rem" }}>
                      <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <h4 style={{ fontWeight: 800, fontSize: "0.95rem", margin: 0, color: "var(--text-primary)" }}>{d.title}</h4>
                            <span className="badge badge-emerald" style={{ fontSize: "0.65rem" }}>{d.status}</span>
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                            🏢 {d.company} · 📍 {d.venue} · 📅 <strong>{d.driveDate}</strong>
                          </div>
                          <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                            Min GPA: <strong>{d.minGpaRequirement}</strong> · {d.eligibleDepartments?.join(", ")}
                          </div>
                        </div>

                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontWeight: 800, color: "#16a34a", fontSize: "0.95rem" }}>{d.salaryOffer}</div>
                          <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{d.registeredCandidatesCount} Enrolled</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Placement Conversion & Highlights */}
              <div className="panel" style={{ padding: "1.5rem" }}>
                <div className="flex-between" style={{ marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "1.05rem", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <TrendingUp size={16} color="var(--accent-primary)" /> Institution Placement Conversion Summary
                  </h3>
                  <button className="btn btn-secondary btn-sm" onClick={() => setActiveNav("analytics")} style={{ fontSize: "0.72rem" }}>
                    Deep Analytics
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <div>
                    <div className="flex-between" style={{ fontSize: "0.82rem", marginBottom: "0.35rem" }}>
                      <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>Computer Science & AI Batch</span>
                      <strong style={{ color: "#16a34a" }}>96% Placed</strong>
                    </div>
                    <div style={{ height: "7px", background: "var(--bg-secondary)", borderRadius: "999px" }}>
                      <div style={{ height: "100%", width: "96%", background: "#16a34a", borderRadius: "999px" }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex-between" style={{ fontSize: "0.82rem", marginBottom: "0.35rem" }}>
                      <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>Data Science & Analytics</span>
                      <strong style={{ color: "var(--accent-primary)" }}>89% Placed</strong>
                    </div>
                    <div style={{ height: "7px", background: "var(--bg-secondary)", borderRadius: "999px" }}>
                      <div style={{ height: "100%", width: "89%", background: "var(--accent-primary)", borderRadius: "999px" }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex-between" style={{ fontSize: "0.82rem", marginBottom: "0.35rem" }}>
                      <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>Electrical & Software Systems</span>
                      <strong style={{ color: "#0f766e" }}>84% Placed</strong>
                    </div>
                    <div style={{ height: "7px", background: "var(--bg-secondary)", borderRadius: "999px" }}>
                      <div style={{ height: "100%", width: "84%", background: "#0f766e", borderRadius: "999px" }} />
                    </div>
                  </div>

                  <div style={{ background: "var(--accent-subtle)", borderRadius: "8px", padding: "0.85rem", borderLeft: "3px solid var(--accent-primary)", marginTop: "0.5rem" }}>
                    <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--accent-primary)" }}>Top Recruiting Corporate Partners</div>
                    <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", margin: "0.2rem 0 0" }}>
                      Stripe, Google DeepMind, OpenAI, and Figma are leading hiring rounds for the 2026 graduating class.
                    </p>
                  </div>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* 2. COLLEGE PROFILE */}
        {activeNav === "college_profile" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            <div className="panel" style={{ padding: "2rem" }}>
              <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
                <div>
                  <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--text-primary)" }}>College Profile & Institutional Details</h3>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                    Manage institutional data, accredited departments, placement officer credentials, and corporate presentation.
                  </p>
                </div>
                <button
                  className={`btn ${editingProfile ? "btn-primary" : "btn-secondary"} btn-sm`}
                  onClick={() => {
                    if (editingProfile) {
                      showToast("College institutional profile saved successfully!", "success");
                    }
                    setEditingProfile(!editingProfile);
                  }}
                >
                  {editingProfile ? <><Save size={14}/> Save Changes</> : <><Edit2 size={14}/> Edit Profile</>}
                </button>
              </div>

              {/* Logo & Headline */}
              <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", marginBottom: "1.75rem", flexWrap: "wrap" }}>
                <img
                  src={currentUser?.logo || "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100"}
                  alt={collegeProfile.name}
                  style={{ width: "72px", height: "72px", borderRadius: "var(--radius-lg)", objectFit: "cover", border: "2px solid var(--accent-primary)" }}
                />
                <div style={{ flex: 1 }}>
                  {editingProfile ? (
                    <input
                      className="input-control"
                      value={collegeProfile.name}
                      onChange={e => updateProfileField("name", e.target.value)}
                      style={{ fontSize: "1.3rem", fontWeight: 800, marginBottom: "0.4rem" }}
                    />
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                      <h2 style={{ fontSize: "1.5rem", fontWeight: 900, margin: 0, color: "var(--text-primary)" }}>{collegeProfile.name}</h2>
                      <span className="badge badge-emerald"><CheckCircle2 size={12} /> Verified Placement Cell</span>
                    </div>
                  )}
                  {editingProfile ? (
                    <input
                      className="input-control"
                      value={collegeProfile.accreditation}
                      onChange={e => updateProfileField("accreditation", e.target.value)}
                      style={{ fontSize: "0.85rem", marginTop: "4px" }}
                    />
                  ) : (
                    <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                      {collegeProfile.accreditation} · {collegeProfile.location}
                    </p>
                  )}
                </div>
              </div>

              {/* Form Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.25rem" }}>
                {[
                  { label: "Campus Location", key: "location", icon: MapPin },
                  { label: "Head TPO / Placement Officer", key: "tpoName", icon: Users },
                  { label: "Officer Designation", key: "tpoTitle", icon: Award },
                  { label: "Official Contact Email", key: "email", icon: Mail },
                  { label: "Placement Cell Phone", key: "phone", icon: Phone },
                  { label: "Official Placement Portal", key: "website", icon: Globe },
                ].map(f => (
                  <div key={f.key}>
                    <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "0.3rem", marginBottom: "0.35rem" }}>
                      <f.icon size={13} color="var(--accent-primary)" /> {f.label}
                    </label>
                    {editingProfile ? (
                      <input
                        className="input-control"
                        value={collegeProfile[f.key]}
                        onChange={e => updateProfileField(f.key, e.target.value)}
                      />
                    ) : (
                      <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "var(--text-primary)" }}>
                        {collegeProfile[f.key]}
                      </div>
                    )}
                  </div>
                ))}

                <div style={{ gridColumn: "1/-1" }}>
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.35rem", display: "block" }}>
                    Accredited Academic Departments
                  </label>
                  {editingProfile ? (
                    <input
                      className="input-control"
                      value={collegeProfile.departments}
                      onChange={e => updateProfileField("departments", e.target.value)}
                    />
                  ) : (
                    <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "#16a34a" }}>
                      {collegeProfile.departments}
                    </div>
                  )}
                </div>

                <div style={{ gridColumn: "1/-1" }}>
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.35rem", display: "block" }}>
                    Institution & Placement Cell Overview
                  </label>
                  {editingProfile ? (
                    <textarea
                      className="input-control"
                      value={collegeProfile.description}
                      onChange={e => updateProfileField("description", e.target.value)}
                      rows={4}
                      style={{ resize: "vertical" }}
                    />
                  ) : (
                    <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", lineHeight: 1.7, margin: 0 }}>
                      {collegeProfile.description}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. STUDENT MANAGEMENT */}
        {activeNav === "students" && (
          <CollegeStudentManager />
        )}

        {/* 4. JOB OPPORTUNITIES & PARTICIPATING FIRMS */}
        {activeNav === "jobs" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            <div>
              <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--text-primary)" }}>Corporate Job Opportunities & Visiting Partners</h3>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                Active requisitions open to institution students, offered salary packages, and participating enterprises.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "1.25rem" }}>
              {jobs.map(job => (
                <div key={job.id} className="card" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <div className="flex-between" style={{ alignItems: "flex-start", gap: "0.75rem" }}>
                    <div style={{ display: "flex", gap: "0.85rem", alignItems: "center" }}>
                      <img src={job.logo} alt={job.company} style={{ width: "44px", height: "44px", borderRadius: "var(--radius-md)", objectFit: "cover", border: "1px solid var(--border-subtle)" }} />
                      <div>
                        <h4 style={{ fontWeight: 800, fontSize: "1.05rem", margin: 0, color: "var(--text-primary)" }}>{job.title}</h4>
                        <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                          <strong style={{ color: "var(--text-primary)" }}>{job.company}</strong> · {job.location}
                        </div>
                      </div>
                    </div>
                    <span className="badge badge-emerald" style={{ fontSize: "0.75rem" }}>{job.salary}</span>
                  </div>

                  <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    <span>Experience: {job.experienceLevel}</span>
                    <span>•</span>
                    <span>Deadline: {job.deadline}</span>
                  </div>

                  <div>
                    <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.35rem" }}>REQUIRED SKILLS:</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                      {job.essentialSkills?.slice(0, 4).map((s, i) => (
                        <span key={i} className="skill-tag" style={{ fontSize: "0.7rem" }}>{s}</span>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border-subtle)", paddingTop: "0.75rem", marginTop: "auto" }}>
                    <span style={{ fontSize: "0.78rem", color: "#16a34a", fontWeight: 700 }}>
                      ✓ Campus Approved Role
                    </span>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setIsScheduleDriveOpen(true)}
                      style={{ fontSize: "0.72rem" }}
                    >
                      <Calendar size={12} /> Schedule Drive
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. PLACEMENT MANAGEMENT (DRIVES) */}
        {activeNav === "drives" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--text-primary)" }}>Campus Recruitment Drives Management</h3>
                <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                  Schedule campus drives, set GPA and branch eligibility criteria, and trigger automated n8n registration broadcasts.
                </p>
              </div>
              <button className="btn btn-primary" onClick={() => setIsScheduleDriveOpen(true)}>
                <Plus size={15} /> Schedule New Campus Drive
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {campusDrives.map(drive => (
                <div key={drive.id} className="panel" style={{ padding: "1.5rem 1.75rem" }}>
                  <div className="flex-between" style={{ alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <h4 style={{ fontSize: "1.15rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>{drive.title}</h4>
                        <span className="badge badge-emerald">{drive.status}</span>
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.3rem" }}>
                        <strong>Company:</strong> {drive.company} · <strong>Recruiter Contact:</strong> {drive.recruiterName}
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                        <span>📅 Drive Date: <strong>{drive.driveDate}</strong></span>
                        <span>📍 Venue: {drive.venue}</span>
                        <span>🎓 Minimum GPA Cutoff: <strong style={{ color: "#16a34a" }}>{drive.minGpaRequirement}</strong></span>
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "#16a34a", letterSpacing: "-0.02em" }}>{drive.salaryOffer}</div>
                      <span className="badge badge-indigo" style={{ marginTop: "0.3rem" }}>
                        {drive.registeredCandidatesCount} Candidates Registered
                      </span>
                    </div>
                  </div>

                  <div style={{ marginTop: "1rem", borderTop: "1px solid var(--border-subtle)", paddingTop: "0.85rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                        Target Branches:
                      </span>
                      {drive.eligibleDepartments?.map((dept, i) => (
                        <span key={i} className="skill-tag" style={{ fontSize: "0.72rem" }}>{dept}</span>
                      ))}
                    </div>

                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        showToast(`n8n re-broadcast dispatched for ${drive.title} to eligible candidates!`, "success");
                        triggerWorkflow("wf_3", {
                          drive: drive.title,
                          college: collegeProfile.name,
                          eligibleCount: drive.registeredCandidatesCount,
                          status: "Broadcast Dispatched"
                        });
                      }}
                      style={{ fontSize: "0.72rem" }}
                    >
                      <Send size={12} /> Trigger n8n Reminder
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. APPLICATIONS & PLACEMENT PIPELINE STATS */}
        {activeNav === "applications" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            <div>
              <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--text-primary)" }}>Student Applications & Placement Progression</h3>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                Track student progress through Applied, AI Screened, Shortlisted, Interview, and Offered stages across all enterprise partners.
              </p>
            </div>

            {/* Stage Summary Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem" }}>
              {[
                { stage: "Applied",     count: applications.length, color: "#2563eb" },
                { stage: "AI Screened", count: applications.filter(a => a.status === "AI Screened").length, color: "var(--accent-primary)" },
                { stage: "Shortlisted", count: applications.filter(a => ["Shortlisted", "Interview", "Offered"].includes(a.status)).length, color: "#6366f1" },
                { stage: "Interview",   count: applications.filter(a => ["Interview", "Offered"].includes(a.status)).length, color: "#d97706" },
                { stage: "Placed/Offer",count: applications.filter(a => a.status === "Offered").length, color: "#16a34a" },
              ].map(s => (
                <div key={s.stage} className="card" style={{ padding: "1.25rem", textAlign: "center" }}>
                  <div style={{ fontSize: "1.85rem", fontWeight: 800, color: s.color, letterSpacing: "-0.03em" }}>{s.count}</div>
                  <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-secondary)", marginTop: "0.25rem" }}>{s.stage}</div>
                </div>
              ))}
            </div>

            {/* Applications Detailed List */}
            <div className="panel" style={{ padding: "1.5rem" }}>
              <h4 style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "1rem", color: "var(--text-primary)" }}>Active Student Submissions</h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                {applications.map(app => (
                  <div key={app.id} className="card" style={{ padding: "1rem" }}>
                    <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
                      <div style={{ display: "flex", gap: "0.85rem", alignItems: "center" }}>
                        <img src={app.studentAvatar} alt={app.studentName} style={{ width: "36px", height: "36px", borderRadius: "50%", objectFit: "cover" }} />
                        <div>
                          <div style={{ fontWeight: 800, fontSize: "0.92rem", color: "var(--text-primary)" }}>{app.studentName}</div>
                          <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>{app.jobTitle} · <strong style={{ color: "var(--text-primary)" }}>{app.company}</strong></div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <span className="badge badge-emerald" style={{ fontSize: "0.72rem" }}>{app.matchScore}% Match</span>
                        <span className="badge badge-indigo" style={{ fontSize: "0.72rem" }}>{app.status}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 7. ANALYTICS & REPORTS (PURE SVG CHARTS) */}
        {activeNav === "analytics" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--text-primary)" }}>Department-wise & Batch-wise Placement Analytics</h3>
                <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                  Institutional recruitment statistics, salary package metrics, and department conversion rates.
                </p>
              </div>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  onClick={() => handleExportReport("json")}
                  disabled={isExporting}
                  className="btn btn-secondary btn-sm"
                  style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}
                >
                  <Download size={14} />
                  <span>JSON Report</span>
                </button>
                <button
                  onClick={() => handleExportReport("csv")}
                  disabled={isExporting}
                  className="btn btn-primary btn-sm"
                  style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}
                >
                  <Download size={14} />
                  <span>{isExporting ? "Exporting..." : "Export CSV Report"}</span>
                </button>
              </div>
            </div>

            {/* Top Metrics */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
              <div className="card" style={{ padding: "1.5rem" }}>
                <div style={{ fontSize: "2rem", fontWeight: 800, color: "#16a34a", letterSpacing: "-0.03em" }}>
                  {liveAnalytics ? liveAnalytics.placementRate : `${placementRate}%`}
                </div>
                <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)", marginTop: "0.25rem" }}>Overall Campus Placement Rate</div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                  {liveAnalytics ? `${liveAnalytics.placedStudents} of ${liveAnalytics.totalStudents} students placed` : "Graduating Cohort"}
                </div>
              </div>

              <div className="card" style={{ padding: "1.5rem" }}>
                <div style={{ fontSize: "2rem", fontWeight: 800, color: "var(--accent-primary)", letterSpacing: "-0.03em" }}>
                  {liveAnalytics?.averagePackage || "$0"}
                </div>
                <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)", marginTop: "0.25rem" }}>Average Annual CTC</div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>Across corporate offers</div>
              </div>

              <div className="card" style={{ padding: "1.5rem" }}>
                <div style={{ fontSize: "2rem", fontWeight: 800, color: "#d97706", letterSpacing: "-0.03em" }}>
                  {liveAnalytics?.highestPackage || "$0"}
                </div>
                <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)", marginTop: "0.25rem" }}>Highest CTC Package</div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>Verified institutional peak</div>
              </div>
            </div>

            {/* Department-wise Placement Bar Chart (Live DB Aggregation) */}
            <div className="panel" style={{ padding: "1.75rem" }}>
              <h4 style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "1.25rem", color: "var(--text-primary)" }}>
                Department-wise Placement Percentage
              </h4>

              {(liveAnalytics?.departmentBreakdown || []).length === 0 ? (
                <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: 0 }}>
                  No enrolled department student records found yet for this institution.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  {(liveAnalytics?.departmentBreakdown || []).map((d, idx) => {
                    const pct = parseFloat(String(d.rate || "0").replace("%", "")) || 0;
                    const palette = ["#16a34a", "var(--accent-primary)", "#2563eb", "#d97706"];
                    const barColor = palette[idx % palette.length];
                    return (
                      <div key={d.department || idx}>
                        <div className="flex-between" style={{ fontSize: "0.82rem", marginBottom: "0.35rem" }}>
                          <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>{d.department}</span>
                          <strong style={{ color: barColor }}>{d.rate} ({d.placed}/{d.total} students)</strong>
                        </div>
                        <div style={{ height: "8px", background: "var(--border-subtle)", borderRadius: "999px", overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${pct}%`, background: barColor, borderRadius: "999px", transition: "width 1s ease" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live Institutional Career Readiness Distribution */}
            <div className="panel" style={{ padding: "1.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                <TrendingUp size={18} color="var(--accent-primary)" />
                <h4 style={{ fontWeight: 800, fontSize: "1.05rem", margin: 0, color: "var(--text-primary)" }}>
                  Institutional Career Readiness Distribution
                </h4>
              </div>
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>
                Candidate readiness aggregated from MongoDB student readiness evaluations, GitHub verification, and coding assessments.
              </p>

              {(() => {
                const rd = liveAnalytics?.readinessDistribution || { advanced: 0, intermediate: 0, developing: 0 };
                const totalRd = Math.max(1, (rd.advanced || 0) + (rd.intermediate || 0) + (rd.developing || 0));
                const advPct = liveAnalytics?.totalStudents > 0 ? Math.round((rd.advanced / totalRd) * 100) : 0;
                const intPct = liveAnalytics?.totalStudents > 0 ? Math.round((rd.intermediate / totalRd) * 100) : 0;
                const devPct = liveAnalytics?.totalStudents > 0 ? Math.round((rd.developing / totalRd) * 100) : 0;
                return (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
                    <div className="card" style={{ padding: "1.2rem", borderLeft: "4px solid #16a34a" }}>
                      <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Advanced (Ready)</div>
                      <div style={{ fontSize: "1.75rem", fontWeight: 900, color: "#16a34a", marginTop: "0.25rem" }}>{rd.advanced} Students ({advPct}%)</div>
                      <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>&gt;= 85% Readiness Score</div>
                    </div>

                    <div className="card" style={{ padding: "1.2rem", borderLeft: "4px solid var(--accent-primary)" }}>
                      <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Intermediate (Eligible)</div>
                      <div style={{ fontSize: "1.75rem", fontWeight: 900, color: "var(--accent-primary)", marginTop: "0.25rem" }}>{rd.intermediate} Students ({intPct}%)</div>
                      <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>70% - 84% Readiness Score</div>
                    </div>

                    <div className="card" style={{ padding: "1.2rem", borderLeft: "4px solid #d97706" }}>
                      <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Developing (Prep Needed)</div>
                      <div style={{ fontSize: "1.75rem", fontWeight: 900, color: "#d97706", marginTop: "0.25rem" }}>{rd.developing} Students ({devPct}%)</div>
                      <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>&lt; 70% (Enrolled in Learning Roadmaps)</div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Smart Hire AI: Institutional Skill Gap Heatmap & Training Interventions */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "1.5rem" }}>
              {/* Skill Gap Heatmap */}
              <div className="panel" style={{ padding: "1.75rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                  <Award size={18} color="var(--accent-primary)" />
                  <h4 style={{ fontWeight: 800, fontSize: "1.05rem", margin: 0, color: "var(--text-primary)" }}>
                    Department Skill Gap Heatmap
                  </h4>
                </div>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
                  Identified curriculum gaps computed from live student placement &amp; verification records.
                </p>

                {(liveAnalytics?.commonMissingSkills || []).length === 0 ? (
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: 0 }}>
                    No missing skill gap alerts — enroll students to generate cohort analytics.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                    {(liveAnalytics?.commonMissingSkills || []).map(item => {
                      const barColor = item.priority === "High" ? "#ef4444" : item.priority === "Medium" ? "#f59e0b" : "#10b981";
                      return (
                        <div key={item.skill}>
                          <div className="flex-between" style={{ fontSize: "0.78rem", marginBottom: "0.25rem" }}>
                            <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>{item.skill}</span>
                            <span style={{ color: barColor, fontWeight: 800 }}>{item.gapPercentage}% Gap ({item.priority})</span>
                          </div>
                          <div style={{ height: "6px", background: "var(--border-subtle)", borderRadius: "999px", overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${item.gapPercentage}%`, background: barColor, borderRadius: "999px" }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Actionable Training Recommendations */}
              <div className="panel" style={{ padding: "1.75rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                  <Sparkles size={18} color="var(--accent-primary)" />
                  <h4 style={{ fontWeight: 800, fontSize: "1.05rem", margin: 0, color: "var(--text-primary)" }}>
                    AI Curriculum &amp; Training Recommendations
                  </h4>
                </div>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
                  Institutional interventions recommended to maximize upcoming placement drive clearances.
                </p>

                {(liveAnalytics?.trainingRecommendations || []).length === 0 ? (
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: 0 }}>
                    Training recommendations will populate once cohort data is available.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                    {(liveAnalytics?.trainingRecommendations || []).map((rec, rIdx) => (
                      <div key={rIdx} className="card" style={{ padding: "0.85rem 1rem", background: "var(--bg-subtle)" }}>
                        <div style={{ fontWeight: 750, fontSize: "0.85rem", color: "var(--text-primary)" }}>
                          {typeof rec === "string" ? rec : rec.title}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 8. ANNOUNCEMENTS & CAMPUS BROADCASTS */}
        {activeNav === "announcements" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--text-primary)" }}>Campus Announcements & Broadcast Dispatcher</h3>
                <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                  Communicate critical recruitment drives, shortlists, and policy guidelines to student dashboards and email.
                </p>
              </div>
              <div style={{ display: "flex", gap: "0.6rem" }}>
                <button className="btn btn-secondary btn-sm" onClick={handleMarkAllAnnRead}>
                  <CheckCheck size={14} /> Mark All Read
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => setIsAnnouncementModalOpen(true)}>
                  <Plus size={14} /> Compose New Broadcast
                </button>
              </div>
            </div>

            <div className="panel" style={{ padding: "1.5rem" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {announcements.map((ann, idx) => (
                  <div
                    key={ann.id}
                    className="card"
                    style={{
                      padding: "1.25rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.6rem",
                      opacity: ann.read ? 0.75 : 1,
                      borderLeft: !ann.read ? "3px solid var(--accent-primary)" : undefined
                    }}
                  >
                    <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <span className="badge badge-cyan" style={{ fontSize: "0.68rem" }}>{ann.type}</span>
                        <h4 style={{ fontWeight: 800, fontSize: "0.95rem", margin: 0, color: "var(--text-primary)" }}>{ann.title}</h4>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{ann.timestamp}</span>
                        {!ann.read && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleMarkAnnRead(ann.id)}
                            style={{ fontSize: "0.68rem", padding: "0.15rem 0.5rem" }}
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ fontSize: "0.78rem", color: "var(--accent-primary)", fontWeight: 600 }}>
                      Audience: {ann.targetDept}
                    </div>

                    <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", margin: 0, lineHeight: 1.6 }}>
                      {ann.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 9. SETTINGS & SECURITY */}
        {activeNav === "settings" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            <div>
              <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--text-primary)" }}>Placement Cell Security & Configuration</h3>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                Manage officer authentication, multi-factor security, transcript verification permissions, and n8n webhooks.
              </p>
            </div>

            {/* Officer Info Card */}
            <div className="panel" style={{ padding: "1.75rem" }}>
              <h4 style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "1.25rem", color: "var(--text-primary)" }}>Authorized Representative</h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
                <div>
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>OFFICER NAME</label>
                  <input className="input-control" defaultValue={collegeProfile.tpoName} readOnly />
                </div>
                <div>
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>OFFICIAL TPO EMAIL</label>
                  <input className="input-control" defaultValue={collegeProfile.email} readOnly />
                </div>
                <div>
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>CAMPUS CODE</label>
                  <input className="input-control" defaultValue="STANFORD-UAG-01" readOnly />
                </div>
                <div>
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>SECURITY PERMISSION</label>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", height: "42px", color: "#16a34a", fontWeight: 700, fontSize: "0.85rem" }}>
                    <ShieldCheck size={16} /> Placement Officer Clearance Authority
                  </div>
                </div>
              </div>
            </div>

            {/* Security Toggles */}
            <div className="panel" style={{ padding: "1.75rem" }}>
              <h4 style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "1rem", color: "var(--text-primary)" }}>Institution Security & Verification</h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.75rem", paddingBottom: "0.75rem", borderBottom: "1px solid var(--border-subtle)" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>Multi-Factor Authentication (MFA / Hardware Token)</div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)", marginTop: "0.15rem" }}>
                      Enforce two-factor authentication for placement officers signing off on corporate drives.
                    </div>
                  </div>
                  <span className="badge badge-emerald">Enforced</span>
                </div>

                <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>Transcript Blockchain Integrity</div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)", marginTop: "0.15rem" }}>
                      Cryptographic signature verification on student GPA transcripts via Universal Academic Graph (UAG).
                    </div>
                  </div>
                  <span className="badge badge-cyan">Active</span>
                </div>
              </div>
            </div>

            {/* n8n Automation Engine */}
            <div className="panel" style={{ padding: "1.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
                <Zap size={18} color="#d97706" />
                <h4 style={{ fontWeight: 800, fontSize: "1.05rem", margin: 0, color: "var(--text-primary)" }}>n8n Campus Placement Event Listener</h4>
                <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#16a34a", background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.25)", borderRadius: "999px", padding: "0.1rem 0.5rem" }}>
                  ● CONNECTED
                </span>
              </div>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.6, margin: 0 }}>
                Automated webhook endpoint is active on event: <code>college.drive_approved</code>. When a new campus drive is scheduled or an announcement published, eligible students receive instant notifications and registration forms.
              </p>
            </div>

            {/* Notification & Delivery Settings */}
            <NotificationSettings />

          </div>
        )}

      </main>

      {/* Campus Drive Scheduler Modal */}
      <CampusDriveSchedulerModal
        isOpen={isScheduleDriveOpen}
        onClose={() => setIsScheduleDriveOpen(false)}
      />

      {/* Campus Announcement Modal */}
      <CampusAnnouncementModal
        isOpen={isAnnouncementModalOpen}
        onClose={() => setIsAnnouncementModalOpen(false)}
        onPublish={handlePublishAnnouncement}
      />

      {/* Student Dossier Modal */}
      <CollegeStudentDetailModal
        isOpen={!!selectedStudentDossier}
        onClose={() => setSelectedStudentDossier(null)}
        student={selectedStudentDossier}
        onToggleClearance={(id) => {
          toggleStudentEligibility(id);
          setSelectedStudentDossier(prev => prev ? ({ ...prev, eligibilityCleared: !prev.eligibilityCleared }) : null);
        }}
      />

    </div>
  );
}

export default CollegeView;
