import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authAPI } from "../services/api";
import {
  GraduationCap, Briefcase, Building2, Shield,
  Mail, Lock, User, Building, Globe, Phone,
  ArrowRight, ArrowLeft, CheckCircle2, AlertCircle,
  Eye, EyeOff, Loader2, Sparkles, KeyRound,
  ShieldCheck, Check, HelpCircle, Send, RefreshCw
} from "lucide-react";

export function RolePortalAuthView({ initialRole = null, onNavigateBack }) {
  const { login, register, switchPersona } = useAuth();
  const { showToast } = useToast();

  // If initialRole is provided (e.g. 'student', 'recruiter', 'college', 'admin'), jump directly into that portal.
  // Otherwise, display the 4-portal selection grid.
  const [selectedRole, setSelectedRole] = useState(
    initialRole === "studentLogin" ? "student" : initialRole
  );
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetTokenInput, setResetTokenInput] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetStep, setResetStep] = useState("request"); // "request" | "confirm" | "done"

  // Form Fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Role-Specific Registration Fields
  // Student
  const [collegeName, setCollegeName] = useState("");
  const [department, setDepartment] = useState("");
  const [graduationYear, setGraduationYear] = useState("2026");

  // Recruiter
  const [company, setCompany] = useState("");
  const [designation, setDesignation] = useState("");
  const [website, setWebsite] = useState("");

  // College
  const [universityAffiliation, setUniversityAffiliation] = useState("");
  const [phone, setPhone] = useState("");

  // UI State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successNotice, setSuccessNotice] = useState(null);
  const [resendingVerification, setResendingVerification] = useState(false);

  // Quick fill helper for presentation and evaluation
  const handleQuickFillDemo = (role) => {
    if (role === "student") {
      setEmail("alex.rivera@stanford.edu");
      setPassword("password123");
    } else if (role === "recruiter") {
      setEmail("sarah.chen@stripe.com");
      setPassword("password123");
    } else if (role === "college") {
      setEmail("tpo@stanford.edu");
      setPassword("password123");
    } else if (role === "admin") {
      setEmail("admin.vance@smarthire.org");
      setPassword("password123");
    }
  };

  const handleSelectPortal = (role, defaultTab = "login") => {
    setSelectedRole(role);
    setAuthMode(role === "admin" ? "login" : defaultTab);
    setErrorMessage("");
    setSuccessNotice(null);
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setFullName("");
  };

  const validateEmail = (val) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!email.trim() || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }
    if (!validateEmail(email.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await login(email.trim(), password, selectedRole);

      if (res.success) {
        showToast(`Welcome back! Authenticated as ${res.user?.role?.toUpperCase()}.`, "success");
        // Navigation will be automatically driven by AuthContext currentRole update
      } else {
        setErrorMessage(res.message || "Invalid credentials. Please verify your email and password.");
      }
    } catch {
      setErrorMessage("Authentication server is currently unavailable. Please verify connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessNotice(null);

    if (selectedRole === "admin") {
      setErrorMessage("Public administrative registration is prohibited. Admin credentials must be provisioned securely.");
      return;
    }

    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMessage("Please complete all required fields.");
      return;
    }

    if (!validateEmail(email.trim())) {
      setErrorMessage("Please provide a valid email address.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please re-enter identical passwords.");
      return;
    }

    // Role-specific validation
    if (selectedRole === "recruiter") {
      if (!company.trim()) {
        setErrorMessage("Company name is required for recruiter registration.");
        return;
      }
      if (!designation.trim()) {
        setErrorMessage("Official designation/title is required.");
        return;
      }
    }

    if (selectedRole === "college") {
      if (!collegeName.trim()) {
        setErrorMessage("Institution name is required for college placement registration.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: fullName.trim(),
        email: email.trim(),
        password,
        role: selectedRole,
        ...(selectedRole === "student" ? {
          collegeName: collegeName.trim() || "University",
          department: department.trim() || "Computer Science",
          graduationYear: graduationYear || "2026"
        } : {}),
        ...(selectedRole === "recruiter" ? {
          company: company.trim(),
          designation: designation.trim(),
          website: website.trim()
        } : {}),
        ...(selectedRole === "college" ? {
          collegeName: collegeName.trim(),
          universityAffiliation: universityAffiliation.trim(),
          department: department.trim() || "Placement & Career Cell",
          phone: phone.trim()
        } : {})
      };

      const res = await register(payload);

      if (res.success) {
        if (selectedRole === "student") {
          showToast("Student account created successfully! Proceeding to onboarding.", "success");
        } else {
          // Recruiter / College Pending Approval Notice
          setSuccessNotice({
            role: selectedRole,
            email: email.trim(),
            message: res.message || "Registration submitted! Your account is pending administrative verification."
          });
          showToast("Account registration submitted for administrator approval.", "info");
        }
      } else {
        setErrorMessage(res.message || "Registration could not be completed.");
      }
    } catch {
      setErrorMessage("Registration service encountered an error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!resetEmail || !validateEmail(resetEmail)) {
      showToast("Please enter a valid email address.", "error");
      return;
    }
    try {
      const res = await authAPI.forgotPassword(resetEmail);
      if (res.success) {
        if (res.resetToken) setResetTokenInput(res.resetToken);
        setResetStep("confirm");
        showToast("Password reset instructions dispatched.", "success");
      } else {
        showToast(res.message || "Unable to send reset request.", "error");
      }
    } catch {
      showToast("Unable to send reset request. Please try again later.", "error");
    }
  };

  const handleConfirmPasswordReset = async (e) => {
    e.preventDefault();
    if (!resetTokenInput.trim() || resetNewPassword.length < 6) {
      showToast("Enter the reset token and a new password (min 6 characters).", "error");
      return;
    }
    try {
      const res = await authAPI.resetPassword(resetEmail, resetNewPassword, resetTokenInput.trim());
      if (res.success) {
        setResetStep("done");
        showToast("Password reset successfully. You may now log in.", "success");
      } else {
        showToast(res.message || "Invalid or expired reset token.", "error");
      }
    } catch {
      showToast("Unable to complete password reset.", "error");
    }
  };

  const handleResendVerification = async () => {
    const target = email || successNotice?.email;
    if (!target) return;
    setResendingVerification(true);
    try {
      await authAPI.resendVerification(target);
      showToast("Verification email resent. Please check your inbox.", "success");
    } catch {
      showToast("Verification dispatch failed.", "error");
    } finally {
      setResendingVerification(false);
    }
  };

  // Portal Specifications
  const portals = [
    {
      id: "student",
      title: "Student Career Workspace",
      roleBadge: "STUDENT PORTAL",
      badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
      icon: GraduationCap,
      color: "#4f46e5",
      accentBg: "from-indigo-500/10 to-indigo-600/5",
      borderColor: "hover:border-indigo-400",
      description: "Analyze resumes, link GitHub repositories, evaluate career readiness across 7 roles, and access explainable job matches.",
      features: [
        "Automated ATS resume extraction & correction",
        "Deterministic GitHub AST project verification",
        "Personalized skill gap learning roadmaps",
        "Algorithmic coding sandbox & AI mock interviews"
      ],
      signInText: "Sign In as Student",
      registerText: "Create Student Account",
      canRegister: true
    },
    {
      id: "recruiter",
      title: "Enterprise Recruiter ATS",
      roleBadge: "RECRUITER ATS",
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
      icon: Briefcase,
      color: "#059669",
      accentBg: "from-emerald-500/10 to-emerald-600/5",
      borderColor: "hover:border-emerald-400",
      description: "Post job requisitions, evaluate candidate source code analysis dossiers, review 5-pillar explainable match scores, and track pipeline.",
      features: [
        "5-Pillar explainable candidate matching",
        "Verified GitHub repository code inspection",
        "Recruiter qualitative feedback loop",
        "Interview scheduling & pipeline management"
      ],
      signInText: "Sign In as Recruiter",
      registerText: "Register Company Account",
      canRegister: true,
      pendingNotice: "Recruiter accounts require corporate verification prior to job posting."
    },
    {
      id: "college",
      title: "College Placement Cell (TPO)",
      roleBadge: "PLACEMENT CELL",
      badgeClass: "bg-cyan-100 text-cyan-800 border-cyan-200",
      icon: Building2,
      color: "#0891b2",
      accentBg: "from-cyan-500/10 to-cyan-600/5",
      borderColor: "hover:border-cyan-400",
      description: "Manage student eligibility clearance, analyze department skill gap heatmaps, and coordinate campus recruitment drives.",
      features: [
        "Department-level career readiness analytics",
        "Institutional skill gap heatmaps",
        "Student clearance & placement status tracking",
        "On-campus recruitment drive coordination"
      ],
      signInText: "Sign In as Placement Officer",
      registerText: "Register Institutional Account",
      canRegister: true,
      pendingNotice: "Institutional accounts require verification prior to accessing student records."
    },
    {
      id: "admin",
      title: "Platform Administration Console",
      roleBadge: "ADMINISTRATOR",
      badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
      icon: Shield,
      color: "#7c3aed",
      accentBg: "from-purple-500/10 to-purple-600/5",
      borderColor: "hover:border-purple-400",
      description: "Govern platform stakeholders, approve corporate recruiters and colleges, inspect security audit logs, and configure AI weights.",
      features: [
        "Recruiter & college verification workflows",
        "Role-based access control (RBAC) governance",
        "Immutable security & administrative audit trails",
        "AI scoring engine weights controller"
      ],
      signInText: "Sign In to Admin Console",
      registerText: null,
      canRegister: false,
      restrictedNotice: "Administrative accounts cannot be registered publicly."
    }
  ];

  const currentPortalConfig = portals.find(p => p.id === selectedRole);

  // ─────────────────────────────────────────────────────────────────────────────
  // VIEW 1: Portal Hub (4 Role Cards Selection Grid)
  // ─────────────────────────────────────────────────────────────────────────────
  if (!selectedRole) {
    return (
      <div className="min-h-[85vh] py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col justify-center">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 border border-indigo-200/80 text-indigo-700 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Role-Based Multi-Portal Gateway</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Choose Your Platform Portal
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Select your dedicated environment. Smart Hire AI enforces strict cryptographic role-based access control to ensure secure, evidence-based recruitment.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <div
                key={portal.id}
                className={`group relative bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden p-6 ${portal.borderColor}`}
              >
                {/* Background ambient accent */}
                <div className={`absolute inset-0 bg-gradient-to-b ${portal.accentBg} opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none`} />

                <div className="relative space-y-5">
                  {/* Top Bar: Icon & Badge */}
                  <div className="flex items-center justify-between">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md transition-transform group-hover:scale-105"
                      style={{ backgroundColor: portal.color }}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className={`text-[10px] font-bold tracking-wider px-2.5 py-1 rounded-md border ${portal.badgeClass}`}>
                      {portal.roleBadge}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-2">
                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-indigo-950 transition-colors">
                      {portal.title}
                    </h2>
                    <p className="text-xs text-slate-500 leading-relaxed min-h-[48px]">
                      {portal.description}
                    </p>
                  </div>

                  {/* Bullet features */}
                  <ul className="space-y-2 pt-2 border-t border-slate-100">
                    {portal.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-[11px] text-slate-600">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bottom Action Buttons */}
                <div className="relative pt-6 mt-6 border-t border-slate-100 space-y-2">
                  <button
                    onClick={() => handleSelectPortal(portal.id, "login")}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-white shadow-sm transition hover:opacity-95 active:scale-[0.98]"
                    style={{ backgroundColor: portal.color }}
                  >
                    <span>{portal.signInText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {portal.canRegister ? (
                    <button
                      onClick={() => handleSelectPortal(portal.id, "register")}
                      className="w-full inline-flex items-center justify-center py-2 px-4 rounded-xl text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition"
                    >
                      {portal.registerText}
                    </button>
                  ) : (
                    <div className="text-center py-1.5 text-[10px] font-medium text-slate-400">
                      Restricted Enterprise Access
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Back Link */}
        {onNavigateBack && (
          <div className="text-center mt-12">
            <button
              onClick={onNavigateBack}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Platform Landing</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // VIEW 2: Dedicated Role Authentication (Sign In & Registration)
  // ─────────────────────────────────────────────────────────────────────────────
  const PortalIcon = currentPortalConfig.icon;

  return (
    <div className="min-h-[85vh] py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto flex flex-col justify-center">
      {/* Return to Portal Switcher */}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => setSelectedRole(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Switch Portal</span>
        </button>

        {/* Quick Role Switcher Pill */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
          {portals.map(p => (
            <button
              key={p.id}
              onClick={() => handleSelectPortal(p.id, "login")}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                selectedRole === p.id
                  ? "bg-white text-slate-900 shadow-xs font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {p.id.charAt(0).toUpperCase() + p.id.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Main Auth Container */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        {/* Top Role Header */}
        <div
          className="p-6 sm:p-8 text-white relative overflow-hidden"
          style={{ backgroundColor: currentPortalConfig.color }}
        >
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/20 shadow-inner">
                <PortalIcon className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[11px] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-md bg-white/25 text-white">
                  {currentPortalConfig.roleBadge}
                </span>
                <h2 className="text-2xl font-bold mt-1 text-white">
                  {currentPortalConfig.title}
                </h2>
                <p className="text-xs text-white/80 mt-0.5">
                  {authMode === "login"
                    ? "Authenticate with your verified credentials to enter your workspace."
                    : "Create a verified institutional account to access the platform."}
                </p>
              </div>
            </div>

            {/* Presentation Quick-Fill Demo Button */}
            <button
              type="button"
              onClick={() => handleQuickFillDemo(selectedRole)}
              className="self-start sm:self-center px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold backdrop-blur-sm border border-white/20 transition flex items-center gap-1.5"
              title="Fill demo credentials for rapid testing"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Fill Demo Credentials</span>
            </button>
          </div>
        </div>

        {/* Tab Switcher (Sign In vs Register) */}
        {currentPortalConfig.canRegister && (
          <div className="flex border-b border-slate-200 bg-slate-50/70">
            <button
              onClick={() => { setAuthMode("login"); setErrorMessage(""); setSuccessNotice(null); }}
              className={`flex-1 py-3.5 text-xs font-bold transition text-center border-b-2 ${
                authMode === "login"
                  ? "border-indigo-600 text-indigo-700 bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Sign In to Account
            </button>
            <button
              onClick={() => { setAuthMode("register"); setErrorMessage(""); setSuccessNotice(null); }}
              className={`flex-1 py-3.5 text-xs font-bold transition text-center border-b-2 ${
                authMode === "register"
                  ? "border-indigo-600 text-indigo-700 bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Register New {selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Success Notice / Approval Pending Banner */}
          {successNotice && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-emerald-900">
                    Registration Submitted Successfully!
                  </h4>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    {successNotice.message}
                  </p>
                  <p className="text-[11px] text-emerald-600">
                    Target account: <span className="font-mono font-bold">{successNotice.email}</span>
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between">
                <button
                  onClick={handleResendVerification}
                  disabled={resendingVerification}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resendingVerification ? "animate-spin" : ""}`} />
                  <span>Resend Verification Email</span>
                </button>
                <button
                  onClick={() => { setAuthMode("login"); setSuccessNotice(null); }}
                  className="text-xs font-bold text-emerald-700 underline"
                >
                  Return to Sign In
                </button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* ── MODE: SIGN IN FORM ── */}
          {authMode === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-5 max-w-lg mx-auto">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Account Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      selectedRole === "student" ? "student@university.edu" :
                      selectedRole === "recruiter" ? "recruiter@company.com" :
                      selectedRole === "college" ? "tpo@institution.edu" :
                      "admin@smarthire.org"
                    }
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => { setShowForgotModal(true); setResetSubmitted(false); }}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter account password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white shadow-md transition hover:opacity-95 active:scale-[0.99] flex items-center justify-center gap-2"
                style={{ backgroundColor: currentPortalConfig.color }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to {currentPortalConfig.roleBadge}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Portal Info Footer */}
              <div className="pt-4 text-center">
                <p className="text-xs text-slate-500">
                  Derives role verification from verified JWT tokens.
                  {currentPortalConfig.canRegister && (
                    <>
                      {" "}Don't have an account?{" "}
                      <button
                        type="button"
                        onClick={() => { setAuthMode("register"); setErrorMessage(""); }}
                        className="font-bold text-indigo-600 hover:underline"
                      >
                        Register Here
                      </button>
                    </>
                  )}
                </p>
              </div>
            </form>
          )}

          {/* ── MODE: REGISTRATION FORM ── */}
          {authMode === "register" && currentPortalConfig.canRegister && (
            <form onSubmit={handleRegisterSubmit} className="space-y-5 max-w-xl mx-auto">
              {/* Role specific notice */}
              {selectedRole !== "student" && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <span className="font-bold">Administrative Verification Required:</span>{" "}
                    {currentPortalConfig.pendingNotice}
                  </div>
                </div>
              )}

              {/* Full Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {selectedRole === "college" ? "Placement Officer Name" : "Full Name"}{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={selectedRole === "student" ? "Alex Rivera" : "Dr. Jane Doe"}
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {selectedRole === "recruiter" ? "Official Corporate Email" :
                     selectedRole === "college" ? "Official Institutional Email" :
                     "Email Address"}{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={
                        selectedRole === "recruiter" ? "hiring@company.com" :
                        selectedRole === "college" ? "tpo@university.edu" :
                        "alex.rivera@stanford.edu"
                      }
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                    />
                  </div>
                </div>
              </div>

              {/* Password & Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Password (min. 6 characters) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create secure password"
                      className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Confirm Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* ROLE-SPECIFIC EXTRA FIELDS */}
              {/* Student Fields */}
              {selectedRole === "student" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">College / University</label>
                    <input
                      type="text"
                      value={collegeName}
                      onChange={(e) => setCollegeName(e.target.value)}
                      placeholder="Stanford University"
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Department</label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Computer Science"
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Graduation Year</label>
                    <select
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <option value="2025">2025</option>
                      <option value="2026">2026</option>
                      <option value="2027">2027</option>
                      <option value="2028">2028</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Recruiter Fields */}
              {selectedRole === "recruiter" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Company Name <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Building className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Stripe, Google, etc."
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Designation <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="Lead Tech Recruiter"
                      className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Company Website</label>
                    <div className="relative">
                      <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="url"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        placeholder="https://company.com"
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* College Fields */}
              {selectedRole === "college" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Institution Name <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={collegeName}
                        onChange={(e) => setCollegeName(e.target.value)}
                        placeholder="Stanford University"
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">University Affiliation</label>
                    <input
                      type="text"
                      value={universityAffiliation}
                      onChange={(e) => setUniversityAffiliation(e.target.value)}
                      placeholder="State University Board"
                      className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Contact Phone</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (555) 019-2834"
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white shadow-md transition hover:opacity-95 active:scale-[0.99] flex items-center justify-center gap-2"
                style={{ backgroundColor: currentPortalConfig.color }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Registering Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create {currentPortalConfig.roleBadge} Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Reset Account Password</h3>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {resetStep === "done" ? (
              <div className="space-y-3 py-3 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900">Password Reset Complete</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Password updated for <span className="font-semibold text-slate-800">{resetEmail}</span>. You may now sign in.
                </p>
                <button
                  onClick={() => { setShowForgotModal(false); setResetStep("request"); setResetTokenInput(""); setResetNewPassword(""); }}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  Close Window
                </button>
              </div>
            ) : resetStep === "confirm" ? (
              <form onSubmit={handleConfirmPasswordReset} className="space-y-4">
                <p className="text-xs text-slate-500">
                  Enter the reset token and choose a new password for <span className="font-semibold text-slate-800">{resetEmail}</span>.
                </p>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Reset Token</label>
                  <input
                    type="text"
                    required
                    value={resetTokenInput}
                    onChange={(e) => setResetTokenInput(e.target.value)}
                    placeholder="Paste reset token"
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setShowForgotModal(false); setResetStep("request"); }}
                    className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
                  >
                    Reset Password
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <p className="text-xs text-slate-500">
                  Enter your registered account email. We will dispatch instructions to securely reset your credentials.
                </p>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Email Address</label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="your.email@organization.edu"
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
                  >
                    Send Instructions
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
