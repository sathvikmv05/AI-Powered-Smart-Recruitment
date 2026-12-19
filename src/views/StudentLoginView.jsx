import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useJobs } from "../context/JobContext";
import { useToast } from "../context/ToastContext";
import { calculateJobMatch } from "../services/aiEngine";
import { authAPI } from "../services/api";
import {
  GraduationCap, Mail, Lock, ArrowRight, Sparkles, Brain,
  MapPin, DollarSign, CheckCircle2, Search, Filter,
  ChevronLeft, Briefcase, Building2, Calendar, TrendingUp,
  Star, AlertCircle, Loader2, FileText, ArrowUpRight, Clock,
  Zap, Users, Award, Eye, EyeOff, Check, User
} from "lucide-react";

// ── Circular match score ring (Natural Deep Forest Teal / Emerald) ────────────
function MatchRing({ score }) {
  const r = 26, circ = 2 * Math.PI * r;
  const color =
    score >= 80 ? "var(--accent-success)"
    : score >= 60 ? "var(--accent-primary)"
    : score >= 40 ? "var(--accent-warning)"
    : "var(--accent-danger)";
  return (
    <div style={{ position: "relative", width: "64px", height: "64px", flexShrink: 0 }}>
      <svg width="64" height="64">
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--border-neutral)" strokeWidth="4" />
        <circle
          cx="32" cy="32" r={r} fill="none"
          stroke={color} strokeWidth="4"
          strokeDasharray={circ}
          strokeDashoffset={circ - (circ * score) / 100}
          strokeLinecap="round"
          transform="rotate(-90 32 32)"
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%,-50%)",
        fontSize: "0.82rem", fontWeight: 800, color
      }}>{score}%</div>
    </div>
  );
}

// ── Job card with AI match ────────────────────────────────────────────────────
function JobCard({ job, student, onApply, appliedJobIds }) {
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const applied = appliedJobIds.includes(job.id);

  useEffect(() => {
    if (student) {
      setLoading(true);
      const timer = setTimeout(() => {
        const result = calculateJobMatch(student.skills || [], job, 85);
        setMatch(result);
        setLoading(false);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [student, job.id]);

  const matchColor =
    !match ? "var(--accent-primary)"
    : match.score >= 80 ? "var(--accent-success)"
    : match.score >= 60 ? "var(--accent-primary)"
    : match.score >= 40 ? "var(--accent-warning)"
    : "var(--accent-danger)";

  const matchLabel =
    !match ? "Calculating…"
    : match.score >= 80 ? "High Match"
    : match.score >= 60 ? "Solid Match"
    : match.score >= 40 ? "Partial Match"
    : "Low Match";

  return (
    <div
      className="card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0",
        padding: "0",
        overflow: "hidden"
      }}
    >
      {/* Top band for high match */}
      {match && match.score >= 80 && (
        <div style={{
          background: "var(--primary-50)",
          borderBottom: "1px solid var(--border-neutral)",
          padding: "0.35rem 1.25rem",
          fontSize: "0.72rem",
          fontWeight: 700,
          color: "var(--accent-primary)",
          display: "flex",
          alignItems: "center",
          gap: "0.4rem"
        }}>
          <Star size={12} fill="var(--accent-primary)" color="var(--accent-primary)" />
          Recommended for your skill profile
        </div>
      )}

      <div style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1rem" }}>

        {/* Header Row */}
        <div style={{ display: "flex", gap: "0.85rem", alignItems: "flex-start" }}>
          <img
            src={job.logo}
            alt={job.company}
            style={{ width: "44px", height: "44px", borderRadius: "8px", objectFit: "cover", flexShrink: 0, border: "1px solid var(--border-neutral)" }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h4 style={{ fontSize: "0.98rem", fontWeight: 750, color: "var(--text-primary)", marginBottom: "0.2rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {job.title}
            </h4>
            <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", fontWeight: 600 }}>{job.company}</div>
            <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.35rem", flexWrap: "wrap", fontSize: "0.75rem", color: "var(--text-muted)" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <MapPin size={11} /> {job.location}
              </span>
              <span>•</span>
              <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <DollarSign size={11} /> {job.salary}
              </span>
            </div>
          </div>

          {/* Match Ring */}
          {loading ? (
            <div style={{ width: "64px", height: "64px", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Loader2 size={20} color="var(--text-muted)" style={{ animation: "spin 1s linear infinite" }} />
            </div>
          ) : match ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.2rem" }}>
              <MatchRing score={match.score} />
              <span style={{ fontSize: "0.66rem", fontWeight: 700, color: matchColor, textAlign: "center" }}>
                {matchLabel}
              </span>
            </div>
          ) : null}
        </div>

        {/* Essential Skills */}
        <div>
          <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Key Technologies
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
            {job.essentialSkills.slice(0, 4).map(s => {
              const isMatched = student?.skills?.some(
                sk => sk.toLowerCase().replace(/[^a-z0-9]/g, "") === s.toLowerCase().replace(/[^a-z0-9]/g, "")
              );
              return (
                <span
                  key={s}
                  className={`skill-tag ${isMatched ? "matched" : ""}`}
                >
                  {isMatched && "✓ "}{s}
                </span>
              );
            })}
            {job.essentialSkills.length > 4 && (
              <span style={{ fontSize: "0.74rem", color: "var(--text-muted)", alignSelf: "center", paddingLeft: "0.25rem" }}>
                +{job.essentialSkills.length - 4} more
              </span>
            )}
          </div>
        </div>

        {/* Expand Breakdown Toggle */}
        {match && (
          <div>
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: "0.76rem", color: "var(--accent-primary)",
                fontWeight: 650, display: "flex", alignItems: "center", gap: "0.3rem", padding: "0"
              }}
            >
              {expanded ? "Hide Explainable Breakdown" : "View 60/25/15 AI Match Breakdown"}
            </button>

            {expanded && (
              <div style={{
                marginTop: "0.75rem",
                background: "var(--bg-subtle)",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-neutral)",
                padding: "0.85rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.6rem",
                fontSize: "0.78rem"
              }}>
                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                  {[
                    { label: "Essential Skills (60%)", value: Math.round((match.essentialMatched?.length || 0) / Math.max(1, (match.essentialMatched?.length || 0) + (match.essentialMissing?.length || 0)) * 100) },
                    { label: "Secondary Skills (25%)", value: Math.round((match.secondaryMatched?.length || 0) / Math.max(1, (match.secondaryMatched?.length || 0) + (match.secondaryMissing?.length || 0)) * 100) },
                    { label: "Overall Score", value: match.score },
                  ].map(bar => (
                    <div key={bar.label} style={{ flex: 1, minWidth: "90px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem", fontSize: "0.7rem" }}>
                        <span style={{ color: "var(--text-muted)" }}>{bar.label}</span>
                        <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>{bar.value}%</span>
                      </div>
                      <div style={{ height: "4px", background: "var(--border-neutral)", borderRadius: "2px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${bar.value}%`, background: "var(--accent-primary)" }} />
                      </div>
                    </div>
                  ))}
                </div>

                {match.essentialMissing?.length > 0 && (
                  <div>
                    <span style={{ fontWeight: 650, color: "var(--accent-danger)", fontSize: "0.72rem" }}>Missing to bridge: </span>
                    <span style={{ color: "var(--text-secondary)", fontSize: "0.72rem" }}>
                      {match.essentialMissing.join(", ")}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer: Apply / Applied */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid var(--border-light)",
          paddingTop: "0.85rem",
          gap: "0.5rem",
          flexWrap: "wrap"
        }}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <span className="badge badge-indigo" style={{ fontSize: "0.68rem" }}>{job.type}</span>
            <span className="badge badge-indigo" style={{ fontSize: "0.68rem" }}>{job.experienceLevel}</span>
          </div>

          {applied ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "var(--accent-success)", fontSize: "0.78rem", fontWeight: 700 }}>
              <CheckCircle2 size={14} />
              Applied
            </div>
          ) : student ? (
            <button
              onClick={() => onApply(job)}
              className="btn btn-primary btn-sm"
              style={{ fontSize: "0.76rem" }}
            >
              <Sparkles size={12} /> Apply Now
            </button>
          ) : (
            <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
              Sign in on the left to apply
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── MAIN STUDENT LOGIN VIEW ───────────────────────────────────────────────────
export function StudentLoginView({ onNavigateBack }) {
  const { switchPersona, login, register, currentUser } = useAuth();
  const { jobs, students, recruiters, campusDrives, applyForJob, applications } = useJobs();
  const { showToast } = useToast();

  const [authTab, setAuthTab] = useState("login"); // "login" | "register"
  const [email, setEmail] = useState("alex.rivera@stanford.edu");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loggedInStudent, setLoggedInStudent] = useState(null);

  // Registration state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regRole, setRegRole] = useState("student"); // "student" | "recruiter"
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regCollege, setRegCollege] = useState("");
  const [regDepartment, setRegDepartment] = useState("");
  const [regGraduationYear, setRegGraduationYear] = useState("2026");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [activeTab, setActiveTab] = useState("jobs");

  // Forgot password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetTokenInput, setResetTokenInput] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetStep, setResetStep] = useState("request"); // "request" | "confirm" | "done"
  const [resetSubmitting, setResetSubmitting] = useState(false);

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!resetEmail || !resetEmail.includes("@")) {
      showToast("Please enter a valid email address.", "error");
      return;
    }
    setResetSubmitting(true);
    try {
      const res = await authAPI.forgotPassword(resetEmail);
      if (res.success) {
        if (res.resetToken) {
          setResetTokenInput(res.resetToken);
        }
        setResetStep("confirm");
        showToast("Reset token generated. Enter your new password to complete reset.", "success");
      } else {
        showToast(res.message || "Unable to send reset request.", "error");
      }
    } catch {
      showToast("Unable to send reset request.", "error");
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleConfirmPasswordReset = async (e) => {
    e.preventDefault();
    if (!resetTokenInput.trim() || resetNewPassword.length < 6) {
      showToast("Enter the reset token and a new password (min 6 characters).", "error");
      return;
    }
    setResetSubmitting(true);
    try {
      const res = await authAPI.resetPassword(resetEmail, resetNewPassword, resetTokenInput.trim());
      if (res.success) {
        setResetStep("done");
        showToast("Password reset successfully! You may now log in.", "success");
      } else {
        showToast(res.message || "Invalid or expired reset token.", "error");
      }
    } catch {
      showToast("Unable to complete password reset.", "error");
    } finally {
      setResetSubmitting(false);
    }
  };

  // Keep student in sync if logged in
  useEffect(() => {
    if (currentUser) {
      setLoggedInStudent(currentUser);
    } else if (students && students.length > 0 && !loggedInStudent) {
      setLoggedInStudent(students[0]);
    }
  }, [students, loggedInStudent, currentUser]);

  const appliedJobIds = applications
    .filter(a => a.studentId === loggedInStudent?.id)
    .map(a => a.jobId);

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (!email) {
      showToast("Please enter your email.", "error");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await login(email, password, "student");
      if (res.success) {
        if (res.isOfflineMode) {
          // Offline demo mode — use the demo user from mockData
          const found = students.find(s => s.email.toLowerCase() === email.toLowerCase()) || students[0];
          setLoggedInStudent(found);
          switchPersona("student", found.id);
          showToast(`Signed in as ${found.name} (Demo Mode)`, "success");
        } else {
          // Server authenticated — res.user is the real DB user
          const serverUser = res.user;
          setLoggedInStudent(serverUser);
          showToast(`Welcome back, ${serverUser.name}!`, "success");
          // onboarding redirect is handled by App.jsx via currentUser.onboarding_completed
        }
      } else {
        showToast(res.message || "Invalid email or password.", "error");
      }
    } catch {
      showToast("Login failed. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      showToast("Please fill in all required fields.", "error");
      return;
    }
    if (regPassword.length < 6) {
      showToast("Password must be at least 6 characters long.", "error");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        role: regRole,
        college: regCollege.trim() || undefined,
        department: regDepartment.trim() || undefined,
        graduationYear: regGraduationYear ? parseInt(regGraduationYear) : undefined
      };
      const res = await register(payload);
      if (res.success) {
        showToast("Registration successful! Welcome to Smart Hiring.", "success");
        // App.jsx will automatically route based on role and onboarding_completed
      } else {
        showToast(res.message || "Registration failed.", "error");
      }
    } catch {
      showToast("Unable to reach registration server.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickLogin = (student) => {
    setLoggedInStudent(student);
    setEmail(student.email);
    setPassword("password123");
    switchPersona("student", student.id);
    showToast(`Switched active profile to ${student.name}`, "success");
  };

  const handleApply = (job) => {
    if (!loggedInStudent) return;
    const result = applyForJob(job, loggedInStudent);
    if (result.success) {
      showToast(`Application submitted for ${job.title} at ${job.company}`, "success");
    } else {
      showToast(result.message || "Already applied!", "info");
    }
  };

  const handleEnterPortal = () => {
    if (loggedInStudent) {
      switchPersona("student", loggedInStudent.id);
    } else {
      switchPersona("student", "stu_1");
    }
  };

  const filteredJobs = jobs.filter(j => {
    const matchSearch =
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.company.toLowerCase().includes(search.toLowerCase()) ||
      j.essentialSkills.some(s => s.toLowerCase().includes(search.toLowerCase()));
    const matchType =
      filterType === "all" ||
      j.type.toLowerCase().includes(filterType.toLowerCase());
    return matchSearch && matchType;
  });

  const sortedJobs = loggedInStudent
    ? [...filteredJobs].sort((a, b) => {
        const sa = calculateJobMatch(loggedInStudent.skills || [], a).score;
        const sb = calculateJobMatch(loggedInStudent.skills || [], b).score;
        return sb - sa;
      })
    : filteredJobs;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>

      {/* ── SPLIT LAYOUT: Login Left + Jobs Right ── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "360px 1fr",
        minHeight: "100vh"
      }} className="student-login-split">

        {/* ══ LEFT: Authentication & Profile Selector ══ */}
        <aside style={{
          background: "var(--bg-secondary)",
          borderRight: "1px solid var(--border-neutral)",
          padding: "2rem 1.75rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem"
        }}>
          {/* Back button */}
          <button
            onClick={onNavigateBack}
            className="btn btn-ghost btn-sm"
            style={{ width: "fit-content", padding: "0.25rem 0.5rem", color: "var(--text-muted)" }}
          >
            <ChevronLeft size={15} />
            <span>Back to Home</span>
          </button>

          {/* Heading */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
              <div style={{
                width: "32px",
                height: "32px",
                borderRadius: "6px",
                background: "var(--primary-50)",
                border: "1px solid var(--border-neutral)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--accent-primary)"
              }}>
                <GraduationCap size={18} />
              </div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--text-primary)" }}>
                Student Workspace
              </h2>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Sign in to unlock live 60/25/15 skill-match analysis tailored to your verified resume.
            </p>
          </div>

          {/* Auth Mode Toggle (Sign In vs Register) */}
          <div style={{
            display: "flex",
            background: "var(--bg-primary)",
            border: "1px solid var(--border-neutral)",
            borderRadius: "var(--radius-md)",
            padding: "3px",
            gap: "3px"
          }}>
            <button
              type="button"
              onClick={() => setAuthTab("login")}
              style={{
                flex: 1,
                padding: "0.45rem",
                borderRadius: "calc(var(--radius-md) - 3px)",
                border: "none",
                background: authTab === "login" ? "var(--accent-primary)" : "transparent",
                color: authTab === "login" ? "#fff" : "var(--text-secondary)",
                fontSize: "0.82rem",
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthTab("register")}
              style={{
                flex: 1,
                padding: "0.45rem",
                borderRadius: "calc(var(--radius-md) - 3px)",
                border: "none",
                background: authTab === "register" ? "var(--accent-primary)" : "transparent",
                color: authTab === "register" ? "#fff" : "var(--text-secondary)",
                fontSize: "0.82rem",
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              Create Account
            </button>
          </div>

          {/* ══ TAB 1: SIGN IN ══ */}
          {authTab === "login" && (
            <>
              {/* Logged in status banner */}
              {loggedInStudent && (
                <div style={{
                  background: "var(--primary-50)",
                  border: "1px solid var(--border-neutral)",
                  borderRadius: "var(--radius-md)",
                  padding: "0.85rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem"
                }}>
                  <img
                    src={loggedInStudent.avatar}
                    alt={loggedInStudent.name}
                    style={{ width: "38px", height: "38px", borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border-neutral)" }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <span style={{ fontSize: "0.84rem", fontWeight: 750, color: "var(--text-primary)" }}>
                        {loggedInStudent.name}
                      </span>
                      <CheckCircle2 size={12} color="var(--accent-success)" />
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "1px" }}>
                      {loggedInStudent.university || loggedInStudent.college || loggedInStudent.collegeName || "Verified Student"} • GPA {loggedInStudent.gpa || loggedInStudent.cgpa || "—"}
                    </div>
                  </div>
                  <button
                    onClick={handleEnterPortal}
                    className="btn btn-primary btn-sm"
                    style={{ fontSize: "0.72rem", padding: "0.3rem 0.6rem" }}
                  >
                    Dashboard <ArrowRight size={11} />
                  </button>
                </div>
              )}

              {/* Quick Profile Switcher */}
              <div>
                <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  Demo Student Personas
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  {students.map(s => (
                    <div
                      key={s.id}
                      onClick={() => handleQuickLogin(s)}
                      className="card"
                      style={{
                        padding: "0.65rem 0.75rem",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.65rem",
                        background: loggedInStudent?.id === s.id ? "var(--primary-50)" : "var(--bg-secondary)",
                        borderColor: loggedInStudent?.id === s.id ? "var(--accent-primary)" : "var(--border-neutral)"
                      }}
                    >
                      <img src={s.avatar} alt={s.name} style={{ width: "28px", height: "28px", borderRadius: "50%", objectFit: "cover" }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: "0.8rem", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {s.name}
                        </div>
                        <div style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>{s.degree} • GPA {s.gpa}</div>
                      </div>
                      {loggedInStudent?.id === s.id && <Check size={14} color="var(--accent-primary)" />}
                    </div>
                  ))}
                </div>
              </div>

              {/* Email / Password Form with Visibility Toggle */}
              <div style={{ borderTop: "1px solid var(--border-neutral)", paddingTop: "1rem" }}>
                <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.65rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  Sign in with credentials
                </div>
                <form onSubmit={handleEmailLogin} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <div>
                    <label htmlFor="student-email">Institutional / Work Email</label>
                    <div style={{ position: "relative" }}>
                      <input
                        id="student-email"
                        type="email"
                        className="input-control"
                        placeholder="alex.rivera@stanford.edu"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        style={{ paddingLeft: "2.2rem" }}
                        required
                      />
                      <Mail size={14} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="student-password">Password</label>
                    <div style={{ position: "relative" }}>
                      <input
                        id="student-password"
                        type={showPassword ? "text" : "password"}
                        className="input-control"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        style={{ paddingLeft: "2.2rem", paddingRight: "2.2rem" }}
                        required
                      />
                      <Lock size={14} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: "absolute", right: "0.65rem", top: "50%",
                          transform: "translateY(-50%)", background: "none", border: "none",
                          cursor: "pointer", color: "var(--text-muted)"
                        }}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.25rem" }}>
                      <button
                        type="button"
                        onClick={() => { setResetEmail(email); setShowForgotModal(true); setResetDone(false); }}
                        style={{ background: "none", border: "none", color: "var(--accent-primary)", fontSize: "0.78rem", cursor: "pointer", fontWeight: 600, padding: 0 }}
                      >
                        Forgot password?
                      </button>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{ width: "100%", marginTop: "0.25rem" }}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} />
                    ) : (
                      <>
                        <GraduationCap size={15} />
                        <span>Sign in to Account</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </>
          )}

          {/* ══ TAB 2: REGISTER (NEW ACCOUNT) ══ */}
          {authTab === "register" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Create New Account
              </div>

              {/* Account Type Selector: Student / Recruiter */}
              <div>
                <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
                  Account Type
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  <button
                    type="button"
                    onClick={() => setRegRole("student")}
                    style={{
                      padding: "0.6rem 0.5rem",
                      borderRadius: "var(--radius-md)",
                      border: `1.5px solid ${regRole === "student" ? "var(--accent-primary)" : "var(--border-neutral)"}`,
                      background: regRole === "student" ? "var(--primary-50)" : "var(--bg-primary)",
                      color: regRole === "student" ? "var(--accent-primary)" : "var(--text-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.4rem",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      cursor: "pointer"
                    }}
                  >
                    <GraduationCap size={15} /> Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegRole("recruiter")}
                    style={{
                      padding: "0.6rem 0.5rem",
                      borderRadius: "var(--radius-md)",
                      border: `1.5px solid ${regRole === "recruiter" ? "var(--accent-primary)" : "var(--border-neutral)"}`,
                      background: regRole === "recruiter" ? "var(--primary-50)" : "var(--bg-primary)",
                      color: regRole === "recruiter" ? "var(--accent-primary)" : "var(--text-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.4rem",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      cursor: "pointer"
                    }}
                  >
                    <Briefcase size={15} /> Recruiter
                  </button>
                </div>
              </div>

              <form onSubmit={handleRegister} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {/* Full Name */}
                <div>
                  <label htmlFor="reg-name">Full Name</label>
                  <div style={{ position: "relative" }}>
                    <input
                      id="reg-name"
                      type="text"
                      className="input-control"
                      placeholder="e.g. Maya Lin"
                      value={regName}
                      onChange={e => setRegName(e.target.value)}
                      style={{ paddingLeft: "2.2rem" }}
                      required
                    />
                    <User size={14} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="reg-email">Email Address</label>
                  <div style={{ position: "relative" }}>
                    <input
                      id="reg-email"
                      type="email"
                      className="input-control"
                      placeholder={regRole === "student" ? "maya.lin@stanford.edu" : "maya.lin@company.com"}
                      value={regEmail}
                      onChange={e => setRegEmail(e.target.value)}
                      style={{ paddingLeft: "2.2rem" }}
                      required
                    />
                    <Mail size={14} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  </div>
                </div>

                {/* College, Department & Graduation Year (Student Only) */}
                {regRole === "student" && (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                      <div>
                        <label htmlFor="reg-college">College / University</label>
                        <input
                          id="reg-college"
                          type="text"
                          className="input-control"
                          placeholder="e.g. Stanford University"
                          value={regCollege}
                          onChange={e => setRegCollege(e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-dept">Department</label>
                        <input
                          id="reg-dept"
                          type="text"
                          className="input-control"
                          placeholder="e.g. Computer Science"
                          value={regDepartment}
                          onChange={e => setRegDepartment(e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="reg-grad-year">Graduation Year</label>
                      <input
                        id="reg-grad-year"
                        type="number"
                        className="input-control"
                        placeholder="2026"
                        value={regGraduationYear}
                        onChange={e => setRegGraduationYear(e.target.value)}
                      />
                    </div>
                  </>
                )}

                {/* Password */}
                <div>
                  <label htmlFor="reg-password">Password (min 6 characters)</label>
                  <div style={{ position: "relative" }}>
                    <input
                      id="reg-password"
                      type={showRegPassword ? "text" : "password"}
                      className="input-control"
                      value={regPassword}
                      onChange={e => setRegPassword(e.target.value)}
                      style={{ paddingLeft: "2.2rem", paddingRight: "2.2rem" }}
                      required
                      minLength={6}
                    />
                    <Lock size={14} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      style={{
                        position: "absolute", right: "0.65rem", top: "50%",
                        transform: "translateY(-50%)", background: "none", border: "none",
                        cursor: "pointer", color: "var(--text-muted)"
                      }}
                      aria-label={showRegPassword ? "Hide password" : "Show password"}
                    >
                      {showRegPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="reg-confirm-password">Confirm Password</label>
                  <div style={{ position: "relative" }}>
                    <input
                      id="reg-confirm-password"
                      type={showRegConfirmPassword ? "text" : "password"}
                      className="input-control"
                      value={regConfirmPassword}
                      onChange={e => setRegConfirmPassword(e.target.value)}
                      style={{ paddingLeft: "2.2rem", paddingRight: "2.2rem" }}
                      required
                      minLength={6}
                    />
                    <Lock size={14} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                      style={{
                        position: "absolute", right: "0.65rem", top: "50%",
                        transform: "translateY(-50%)", background: "none", border: "none",
                        cursor: "pointer", color: "var(--text-muted)"
                      }}
                      aria-label={showRegConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showRegConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ width: "100%", marginTop: "0.25rem" }}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} />
                  ) : (
                    <>
                      <Sparkles size={15} />
                      <span>Create {regRole === "student" ? "Student" : "Recruiter"} Account</span>
                    </>
                  )}
                </button>
              </form>

              <div style={{
                background: "var(--primary-50)",
                border: "1px solid var(--border-neutral)",
                padding: "0.6rem 0.75rem",
                borderRadius: "var(--radius-sm)",
                fontSize: "0.72rem",
                color: "var(--text-secondary)",
                lineHeight: 1.4
              }}>
                {regRole === "student" ? (
                  <span>New students are automatically redirected to the 6-step Onboarding Wizard upon registration to configure their personal profile and AI resume.</span>
                ) : (
                  <span>Recruiters gain immediate access to applicant tracking, AI job matching, and ATS candidate screening.</span>
                )}
              </div>
            </div>
          )}

          {/* Quick stats footer */}
          <div style={{ marginTop: "auto", borderTop: "1px solid var(--border-neutral)", paddingTop: "1rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
            {[
              { icon: Briefcase, label: "Open Positions", value: jobs.length },
              { icon: Building2, label: "Partner Recruiters", value: recruiters.length },
              { icon: Calendar, label: "Campus Drives", value: campusDrives.length },
            ].map(item => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.78rem" }}>
                <span style={{ color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <item.icon size={12} /> {item.label}
                </span>
                <span style={{ fontWeight: 750, color: "var(--text-primary)" }}>{item.value}</span>
              </div>
            ))}
          </div>

        </aside>

        {/* ══ RIGHT: Jobs, Recruiters & Drives Discovery ══ */}
        <main style={{ padding: "2.25rem 2.5rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Header */}
          <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h2 style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)" }}>
                {loggedInStudent ? (
                  <>Opportunities for {loggedInStudent.name.split(" ")[0]}</>
                ) : (
                  <>Explore Campus & Enterprise Roles</>
                )}
              </h2>
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>
                {loggedInStudent
                  ? `AI match rankings calculated against your ${loggedInStudent.skills?.length || 0} skills.`
                  : "Sign in with a demo persona to view explainable compatibility scoring."}
              </p>
            </div>

            {loggedInStudent && (
              <button
                onClick={handleEnterPortal}
                className="btn btn-secondary btn-sm"
              >
                <span>Open Full Student Dashboard</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          {/* Tab Selector */}
          <div style={{ display: "flex", gap: "0.5rem", borderBottom: "1px solid var(--border-neutral)", paddingBottom: "0.65rem" }}>
            {[
              { id: "jobs", label: `Active Openings (${jobs.length})`, icon: Briefcase },
              { id: "recruiters", label: `Partner Firms (${recruiters.length})`, icon: Building2 },
              { id: "drives", label: `Campus Drives (${campusDrives.length})`, icon: Calendar },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`btn btn-sm ${activeTab === tab.id ? "btn-primary" : "btn-secondary"}`}
                style={{ fontSize: "0.78rem" }}
              >
                <tab.icon size={13} /> {tab.label}
              </button>
            ))}
          </div>

          {/* Tab: Jobs */}
          {activeTab === "jobs" && (
            <>
              {/* Search & Filter Bar */}
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ position: "relative", flex: 1, minWidth: "220px" }}>
                  <input
                    type="text"
                    className="input-control"
                    placeholder="Search by job title, firm, or technical skill…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{ paddingLeft: "2.2rem" }}
                  />
                  <Search size={14} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                </div>

                <div style={{ display: "flex", gap: "0.35rem" }}>
                  {["all", "Full-time", "Internship"].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFilterType(t === "all" ? "all" : t)}
                      className={`btn btn-sm ${filterType === (t === "all" ? "all" : t) ? "btn-primary" : "btn-secondary"}`}
                      style={{ fontSize: "0.74rem" }}
                    >
                      {t === "all" ? "All Types" : t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Jobs Grid */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "1.25rem"
              }}>
                {sortedJobs.map(job => (
                  <JobCard
                    key={job.id}
                    job={job}
                    student={loggedInStudent}
                    onApply={handleApply}
                    appliedJobIds={appliedJobIds}
                  />
                ))}
                {sortedJobs.length === 0 && (
                  <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>
                    <Search size={32} style={{ marginBottom: "0.75rem", opacity: 0.3 }} />
                    <p style={{ fontSize: "0.9rem" }}>No job postings match your search filters.</p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Tab: Recruiters */}
          {activeTab === "recruiters" && (
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "1.25rem"
            }}>
              {recruiters.map(rec => (
                <div key={rec.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <img src={rec.avatar} alt={rec.name} style={{ width: "44px", height: "44px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border-neutral)" }} />
                    <div>
                      <div style={{ fontWeight: 750, fontSize: "0.95rem", color: "var(--text-primary)" }}>{rec.company}</div>
                      <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>{rec.name} • {rec.title}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span className="badge badge-emerald">{rec.activeJobsCount} Active Roles</span>
                    <span className="badge badge-indigo">Tier-1 Corporate</span>
                  </div>
                  <button
                    onClick={() => { setActiveTab("jobs"); setSearch(rec.company); }}
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: "auto", width: "100%" }}
                  >
                    <Briefcase size={13} /> View {rec.company} Jobs
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Tab: Campus Drives */}
          {activeTab === "drives" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {campusDrives.map(drive => (
                <div key={drive.id} className="card" style={{ padding: "1.25rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                    <div>
                      <h4 style={{ fontWeight: 750, fontSize: "1rem", color: "var(--text-primary)", marginBottom: "0.25rem" }}>{drive.title}</h4>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                        {drive.company} • 📅 {drive.driveDate} • 📍 {drive.venue}
                      </div>
                      <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                        <span className="badge badge-emerald">{drive.status}</span>
                        <span className="badge badge-indigo">Min GPA: {drive.minGpaRequirement}</span>
                        <span className="badge badge-indigo">{drive.registeredCandidatesCount} Registered</span>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 800, color: "var(--accent-primary)", fontSize: "1rem" }}>{drive.salaryOffer}</div>
                      <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>Annual Compensation</div>
                      <button
                        onClick={() => {
                          if (!loggedInStudent) { handleQuickLogin(students[0]); }
                          showToast(`Registered for ${drive.company} Campus Drive!`, "success");
                        }}
                        className="btn btn-primary btn-sm"
                        style={{ marginTop: "0.5rem" }}
                      >
                        <Zap size={12} /> Register
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

        </main>
      </div>

      {showForgotModal && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9999,
          display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem"
        }}>
          <div className="card" style={{ maxWidth: "420px", width: "100%", padding: "1.75rem", background: "var(--bg-secondary)", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 800, marginBottom: "0.4rem", color: "var(--text-primary)" }}>Reset Your Password</h3>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "1.25rem", lineHeight: 1.5 }}>
              Enter your registered student email address and we'll dispatch password recovery instructions.
            </p>
            {resetStep === "done" ? (
              <div style={{ textAlign: "center", padding: "1rem 0" }}>
                <CheckCircle2 size={40} color="var(--accent-success)" style={{ margin: "0 auto 0.5rem" }} />
                <p style={{ fontSize: "0.9rem", fontWeight: 750, color: "var(--text-primary)" }}>Password Reset Complete!</p>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>You can now sign in with your new password.</p>
                <button className="btn btn-primary btn-sm" style={{ marginTop: "1rem" }} onClick={() => { setShowForgotModal(false); setResetStep("request"); setResetTokenInput(""); setResetNewPassword(""); }}>Close</button>
              </div>
            ) : resetStep === "confirm" ? (
              <form onSubmit={handleConfirmPasswordReset} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                <div>
                  <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-secondary)", display: "block", marginBottom: "0.3rem" }}>Reset Token</label>
                  <input
                    type="text"
                    className="input-control"
                    value={resetTokenInput}
                    onChange={e => setResetTokenInput(e.target.value)}
                    placeholder="Paste reset token"
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-secondary)", display: "block", marginBottom: "0.3rem" }}>New Password</label>
                  <input
                    type="password"
                    className="input-control"
                    value={resetNewPassword}
                    onChange={e => setResetNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                    minLength={6}
                  />
                </div>
                <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end", marginTop: "0.5rem" }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setShowForgotModal(false); setResetStep("request"); }}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={resetSubmitting}>
                    {resetSubmitting ? "Resetting..." : "Confirm Password Reset"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleForgotPassword} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                <div>
                  <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-secondary)", display: "block", marginBottom: "0.3rem" }}>Email Address</label>
                  <input
                    type="email"
                    className="input-control"
                    value={resetEmail}
                    onChange={e => setResetEmail(e.target.value)}
                    placeholder="e.g. maya.lin@stanford.edu"
                    required
                  />
                </div>
                <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end", marginTop: "0.5rem" }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForgotModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={resetSubmitting}>
                    {resetSubmitting ? "Dispatching..." : "Send Instructions"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .student-login-split {
            grid-template-columns: 1fr !important;
          }
          .student-login-split aside {
            border-right: none !important;
            border-bottom: 1px solid var(--border-neutral) !important;
          }
        }
      `}</style>
    </div>
  );
}
