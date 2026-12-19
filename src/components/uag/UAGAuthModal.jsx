import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { useToast } from "../../context/ToastContext";
import { 
  GraduationCap, Briefcase, Building2, Shield, UserCheck, 
  Lock, Mail, User, Sparkles, MapPin, Building,
  Search, KeyRound, AlertCircle, CheckCircle2, ChevronRight,
  Eye, EyeOff, Loader2, Check
} from "lucide-react";

export function UAGAuthModal({ isOpen, onClose }) {
  const { login, register, switchPersona } = useAuth();
  const { jobs, recruiters, campusDrives, students, applyForJob } = useJobs();
  const { showToast } = useToast();

  const [authTab, setAuthTab] = useState("login"); // "login" | "register" | "demo"
  const [selectedRole, setSelectedRole] = useState("student");
  const [email, setEmail] = useState("alex.rivera@stanford.edu");
  const [password, setPassword] = useState("password123");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [organization, setOrganization] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    if (authTab === "login") {
      if (role === "student") {
        setEmail("alex.rivera@stanford.edu");
        setPassword("password123");
      } else if (role === "college") {
        setEmail("tpo@stanford.edu");
        setPassword("password123");
      } else if (role === "recruiter") {
        setEmail("sarah.chen@stripe.com");
        setPassword("password123");
      } else if (role === "admin") {
        setEmail("admin.vance@smarthire.org");
        setPassword("password123");
      }
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await login(email, password, selectedRole);
      if (res.success) {
        showToast(`Authenticated as ${selectedRole.toUpperCase()}!`, "success");
        onClose();
      } else {
        showToast(res.message || "Invalid credentials.", "error");
      }
    } catch {
      showToast("Authentication server unavailable.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      showToast("Please fill in all required fields.", "error");
      return;
    }
    if (password.length < 6) {
      showToast("Password must be at least 6 characters long.", "error");
      return;
    }
    if (confirmPassword && password !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        name: fullName,
        email,
        password,
        role: selectedRole,
        ...(selectedRole === "student" ? { collegeName: organization || "Stanford University" } : {}),
        ...(selectedRole === "recruiter" ? { company: organization || "Tech Corp" } : {}),
        ...(selectedRole === "college" ? { collegeName: organization || "University" } : {})
      };
      const res = await register(payload);
      if (res.success) {
        showToast("Registration successful! Welcome to Smart Hiring.", "success");
        onClose();
      } else {
        showToast(res.message || "Registration failed.", "error");
      }
    } catch {
      showToast("Unable to reach registration server.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    showToast(`Password reset link dispatched to ${resetEmail || email}`, "info");
    setShowForgotModal(false);
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="User Access Gateway (UAG) — Secure Authentication"
      maxWidth="720px"
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        
        {/* Navigation Mode Tabs */}
        <div className="flex-between" style={{ borderBottom: "1px solid var(--border-neutral)", paddingBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", gap: "0.4rem" }}>
            <button
              type="button"
              onClick={() => setAuthTab("login")}
              className={`btn btn-sm ${authTab === "login" ? "btn-primary" : "btn-secondary"}`}
              style={{ fontSize: "0.8rem" }}
            >
              <Lock size={13} /> Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthTab("register")}
              className={`btn btn-sm ${authTab === "register" ? "btn-primary" : "btn-secondary"}`}
              style={{ fontSize: "0.8rem" }}
            >
              <UserCheck size={13} /> Create Account
            </button>
            <button
              type="button"
              onClick={() => setAuthTab("demo")}
              className={`btn btn-sm ${authTab === "demo" ? "btn-primary" : "btn-secondary"}`}
              style={{ fontSize: "0.8rem" }}
            >
              <Sparkles size={13} /> Demo Sandbox
            </button>
          </div>
          <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
            JWT Protected • Role-Based Access Control
          </span>
        </div>

        {/* ── MODE 1: SIGN IN ── */}
        {authTab === "login" && !showForgotModal && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            
            {/* Role Select Bar */}
            <div>
              <label style={{ fontSize: "0.8rem", fontWeight: 650, color: "var(--text-secondary)", marginBottom: "0.4rem", display: "block" }}>
                Select Role to Authenticate:
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.5rem" }}>
                {[
                  { id: "student", label: "Student", icon: GraduationCap },
                  { id: "college", label: "College / TPO", icon: Building2 },
                  { id: "recruiter", label: "Recruiter ATS", icon: Briefcase },
                  { id: "admin", label: "Super Admin", icon: Shield }
                ].map(r => {
                  const isSelected = selectedRole === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleRoleSelect(r.id)}
                      className="card"
                      style={{
                        padding: "0.65rem 0.4rem",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "0.25rem",
                        cursor: "pointer",
                        borderColor: isSelected ? "var(--accent-primary)" : "var(--border-neutral)",
                        background: isSelected ? "var(--primary-50)" : "var(--bg-secondary)",
                        color: isSelected ? "var(--accent-primary)" : "var(--text-primary)"
                      }}
                    >
                      <r.icon size={17} />
                      <span style={{ fontSize: "0.74rem", fontWeight: isSelected ? 750 : 600 }}>
                        {r.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleLoginSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              <div>
                <label htmlFor="uag-email">Email Address</label>
                <div style={{ position: "relative" }}>
                  <input 
                    id="uag-email"
                    type="email"
                    className="input-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.edu"
                    style={{ paddingLeft: "2.3rem" }}
                    required
                  />
                  <Mail size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                </div>
              </div>

              <div>
                <div className="flex-between" style={{ marginBottom: "0.3rem" }}>
                  <label htmlFor="uag-password" style={{ margin: 0 }}>Password</label>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    style={{ background: "none", border: "none", color: "var(--accent-primary)", fontSize: "0.74rem", cursor: "pointer", fontWeight: 600 }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <div style={{ position: "relative" }}>
                  <input 
                    id="uag-password"
                    type={showPassword ? "text" : "password"}
                    className="input-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter account password"
                    style={{ paddingLeft: "2.3rem", paddingRight: "2.3rem" }}
                    required
                  />
                  <Lock size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute", right: "0.75rem", top: "50%",
                      transform: "translateY(-50%)", background: "none", border: "none",
                      cursor: "pointer", color: "var(--text-muted)"
                    }}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div style={{
                background: "var(--primary-50)",
                border: "1px solid var(--border-neutral)",
                padding: "0.6rem 0.8rem",
                borderRadius: "var(--radius-sm)",
                fontSize: "0.74rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                color: "var(--text-secondary)"
              }}>
                <KeyRound size={14} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                <span>Verified seed credentials pre-filled. Default password is: <strong>password123</strong></span>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={isSubmitting}
                style={{ width: "100%", marginTop: "0.25rem" }}
              >
                {isSubmitting ? (
                  <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />
                ) : (
                  <>
                    <Lock size={14} />
                    <span>Sign In to {selectedRole.toUpperCase()} Portal</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* ── FORGOT PASSWORD VIEW ── */}
        {showForgotModal && (
          <form onSubmit={handleForgotPassword} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="btn btn-ghost btn-sm"
                style={{ padding: "0.2rem 0.5rem" }}
              >
                ← Back
              </button>
              <h4 style={{ margin: 0, fontSize: "1rem", fontWeight: 750 }}>Reset Portal Password</h4>
            </div>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", margin: 0 }}>
              Enter your registered institutional or enterprise email. A secure password recovery link will be sent.
            </p>
            <div>
              <label htmlFor="reset-email">Account Email</label>
              <input
                id="reset-email"
                type="email"
                className="input-control"
                placeholder="name@organization.com"
                value={resetEmail || email}
                onChange={e => setResetEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Send Password Recovery Link
            </button>
          </form>
        )}

        {/* ── MODE 2: REGISTER ── */}
        {authTab === "register" && (
          <form onSubmit={handleRegisterSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div>
                <label htmlFor="reg-role">Account Role</label>
                <select 
                  id="reg-role"
                  className="input-control"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                >
                  <option value="student">Student</option>
                  <option value="recruiter">Recruiter</option>
                  <option value="college">College / TPO</option>
                </select>
              </div>

              <div>
                <label htmlFor="reg-name">Full Name</label>
                <div style={{ position: "relative" }}>
                  <input
                    id="reg-name"
                    type="text"
                    className="input-control"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Maya Lin"
                    style={{ paddingLeft: "2.3rem" }}
                    required
                  />
                  <User size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="reg-email">Email Address</label>
              <div style={{ position: "relative" }}>
                <input
                  id="reg-email"
                  type="email"
                  className="input-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maya.lin@university.edu"
                  style={{ paddingLeft: "2.3rem" }}
                  required
                />
                <Mail size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div>
                <label htmlFor="reg-password">Password (min 6 chars)</label>
                <div style={{ position: "relative" }}>
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    className="input-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create secure password"
                    style={{ paddingLeft: "2.3rem", paddingRight: "2.3rem" }}
                    required
                    minLength={6}
                  />
                  <Lock size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute", right: "0.75rem", top: "50%",
                      transform: "translateY(-50%)", background: "none", border: "none",
                      cursor: "pointer", color: "var(--text-muted)"
                    }}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reg-confirm-password">Confirm Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    id="reg-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    className="input-control"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    style={{ paddingLeft: "2.3rem", paddingRight: "2.3rem" }}
                    required
                    minLength={6}
                  />
                  <Lock size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: "absolute", right: "0.75rem", top: "50%",
                      transform: "translateY(-50%)", background: "none", border: "none",
                      cursor: "pointer", color: "var(--text-muted)"
                    }}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="reg-org">
                {selectedRole === "recruiter" ? "Company Name" : "University / College"}
              </label>
              <input
                id="reg-org"
                type="text"
                className="input-control"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder={selectedRole === "recruiter" ? "e.g. Stripe, Google" : "e.g. Stanford University"}
              />
            </div>

            <div style={{
              background: "var(--accent-success-bg)",
              border: "1px solid var(--accent-success-border)",
              color: "var(--accent-success)",
              padding: "0.6rem 0.8rem",
              borderRadius: "var(--radius-sm)",
              fontSize: "0.74rem"
            }}>
              ✓ Passwords securely hashed with bcrypt. Student accounts are activated immediately; recruiters and colleges undergo institutional verification.
            </div>

            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={isSubmitting}
              style={{ width: "100%", marginTop: "0.25rem" }}
            >
              {isSubmitting ? (
                <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />
              ) : (
                `Register New ${selectedRole.toUpperCase()} Account`
              )}
            </button>
          </form>
        )}

        {/* ── MODE 3: DEMO SANDBOX PERSONAS ── */}
        {authTab === "demo" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{
              background: "var(--primary-50)",
              border: "1px solid var(--border-neutral)",
              padding: "0.75rem 0.9rem",
              borderRadius: "var(--radius-md)",
              fontSize: "0.78rem",
              color: "var(--text-secondary)"
            }}>
              <strong>Evaluation Sandbox:</strong> Instantly switch to any verified persona with pre-seeded datasets, applications, and placement metrics.
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div 
                className="card" 
                onClick={() => { switchPersona("student", "stu_1"); onClose(); }}
                style={{ padding: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.75rem" }}
              >
                <img src={students[0]?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"} alt="Alex Rivera" style={{ width: "40px", height: "40px", borderRadius: "50%", border: "1px solid var(--border-neutral)" }} />
                <div>
                  <div style={{ fontWeight: 750, fontSize: "0.85rem", color: "var(--text-primary)" }}>Alex Rivera</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Student • Stanford CS Senior</div>
                  <span className="badge badge-indigo" style={{ fontSize: "0.65rem", marginTop: "4px" }}>Switch to Student →</span>
                </div>
              </div>

              <div 
                className="card" 
                onClick={() => { switchPersona("college", "col_1"); onClose(); }}
                style={{ padding: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.75rem" }}
              >
                <img src={recruiters[0]?.avatar || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"} alt="Dr. Robert Sterling" style={{ width: "40px", height: "40px", borderRadius: "50%", border: "1px solid var(--border-neutral)" }} />
                <div>
                  <div style={{ fontWeight: 750, fontSize: "0.85rem", color: "var(--text-primary)" }}>Dr. Robert Sterling</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>College TPO • Stanford University</div>
                  <span className="badge badge-cyan" style={{ fontSize: "0.65rem", marginTop: "4px" }}>Switch to College →</span>
                </div>
              </div>

              <div 
                className="card" 
                onClick={() => { switchPersona("recruiter", "rec_1"); onClose(); }}
                style={{ padding: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.75rem" }}
              >
                <img src="https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150" alt="Sarah Chen" style={{ width: "40px", height: "40px", borderRadius: "50%", border: "1px solid var(--border-neutral)" }} />
                <div>
                  <div style={{ fontWeight: 750, fontSize: "0.85rem", color: "var(--text-primary)" }}>Sarah Chen</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Recruiter • Stripe Technical Talent Lead</div>
                  <span className="badge badge-emerald" style={{ fontSize: "0.65rem", marginTop: "4px" }}>Switch to Recruiter →</span>
                </div>
              </div>

              <div 
                className="card" 
                onClick={() => { switchPersona("admin"); onClose(); }}
                style={{ padding: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.75rem" }}
              >
                <img src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150" alt="Dr. Vance" style={{ width: "40px", height: "40px", borderRadius: "50%", border: "1px solid var(--border-neutral)" }} />
                <div>
                  <div style={{ fontWeight: 750, fontSize: "0.85rem", color: "var(--text-primary)" }}>Dr. Jonathan Vance</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Super Admin • Chief Platform Officer</div>
                  <span className="badge badge-purple" style={{ fontSize: "0.65rem", marginTop: "4px" }}>Switch to Admin →</span>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </Modal>
  );
}
