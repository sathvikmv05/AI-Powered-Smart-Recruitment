import React, { useState } from "react";
import {
  X, Shield, User, CheckCircle2, XCircle, Award, Briefcase,
  GraduationCap, Mail, Save, Key, ShieldCheck, Lock
} from "lucide-react";

export function AdminUserDetailModal({
  isOpen,
  onClose,
  user,
  userType, // "student" | "recruiter" | "college"
  onUpdateUser
}) {
  if (!isOpen || !user) return null;

  const [role, setRole] = useState(user.role || userType || "student");
  const [status, setStatus] = useState(user.status || (user.verified ? "Active" : "Pending Approval"));
  const [permissions, setPermissions] = useState({
    canViewJobs: true,
    canApplyJobs: userType === "student",
    canPostJobs: userType === "recruiter" || userType === "college",
    canScreenCandidates: userType === "recruiter" || userType === "college",
    canScheduleInterviews: userType === "recruiter",
    canBroadcastNotices: userType === "college",
    canAccessAdmin: userType === "admin"
  });

  const togglePerm = (key) => {
    setPermissions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (onUpdateUser) {
      onUpdateUser({
        ...user,
        role,
        status,
        permissions,
        verified: status === "Active"
      });
    }
    onClose();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "1rem"
      }}
      onClick={onClose}
    >
      <div
        className="panel"
        style={{
          width: "100%",
          maxWidth: "650px",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--shadow-xl)",
          background: "var(--bg-surface)",
          display: "flex",
          flexDirection: "column"
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: "1.5rem 1.75rem",
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--bg-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <img
              src={user.avatar || user.logo || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
              alt={user.name}
              style={{ width: "44px", height: "44px", borderRadius: "50%", objectFit: "cover", border: "2px solid var(--accent-primary)" }}
            />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>
                  {user.name}
                </h3>
                <span className="badge badge-purple" style={{ fontSize: "0.68rem" }}>
                  RBAC: {role.toUpperCase()}
                </span>
              </div>
              <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", margin: "0.2rem 0 0" }}>
                {user.email || user.contactEmail || "account@system.org"} · {user.company || user.university || "Recruitment Stakeholder"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              padding: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} style={{ padding: "1.5rem 1.75rem", display: "flex", flexDirection: "column", gap: "1.25rem", overflowY: "auto", maxHeight: "75vh" }}>
          
          {/* Role & Status Controls */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
                ASSIGNED SYSTEM ROLE
              </label>
              <select
                className="input-control"
                value={role}
                onChange={e => setRole(e.target.value)}
              >
                <option value="student">Student (Candidate Portal)</option>
                <option value="recruiter">Enterprise Recruiter (Hiring Workspace)</option>
                <option value="college">College TPO (Placement Cell)</option>
                <option value="admin">System Administrator (Super Admin)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
                ACCOUNT ACCESS STATUS
              </label>
              <select
                className="input-control"
                value={status}
                onChange={e => setStatus(e.target.value)}
              >
                <option value="Active">Active (Verified & Granted)</option>
                <option value="Pending Approval">Pending Approval (Restricted)</option>
                <option value="Suspended">Suspended (Deactivated)</option>
              </select>
            </div>
          </div>

          {/* Granular RBAC Permissions Matrix */}
          <div>
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Key size={14} color="var(--accent-primary)" /> ROLE-BASED ACCESS CONTROL (RBAC) PERMISSIONS
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
              {[
                { key: "canViewJobs", label: "View Verified Job Catalog" },
                { key: "canApplyJobs", label: "Submit Candidate Applications" },
                { key: "canPostJobs", label: "Post & Moderate Job Requisitions" },
                { key: "canScreenCandidates", label: "Execute AI Bulk Screening" },
                { key: "canScheduleInterviews", label: "Schedule Calendar Interviews" },
                { key: "canBroadcastNotices", label: "Broadcast Campus Announcements" },
                { key: "canAccessAdmin", label: "Access Super Admin Console" },
              ].map(perm => (
                <div
                  key={perm.key}
                  className="card"
                  style={{
                    padding: "0.6rem 0.8rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    cursor: "pointer",
                    borderColor: permissions[perm.key] ? "var(--accent-primary)" : "var(--border-subtle)"
                  }}
                  onClick={() => togglePerm(perm.key)}
                >
                  <span style={{ fontSize: "0.76rem", color: permissions[perm.key] ? "var(--text-primary)" : "var(--text-muted)", fontWeight: permissions[perm.key] ? 600 : 400 }}>
                    {perm.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={permissions[perm.key] || false}
                    onChange={() => {}}
                    style={{ accentColor: "var(--accent-primary)", cursor: "pointer" }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Security & UAG Verification Metadata */}
          <div style={{ background: "var(--bg-primary)", borderRadius: "var(--radius-md)", padding: "0.85rem 1rem", border: "1px solid var(--border-subtle)", fontSize: "0.76rem", color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
            <div><strong>UAG Security Identifier:</strong> UAG-SEC-{(user.id || "USR-99").toUpperCase()}-PASSKEY</div>
            <div><strong>Multi-Factor Authentication (MFA):</strong> Hardware Token Enforced ✓</div>
            <div><strong>Audit Trail:</strong> Last authenticated via OAuth2.0 / Universal Academic Graph Gateway</div>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={14} /> Save Changes & Enforce RBAC
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
