import React from "react";
import { useAuth } from "../../context/AuthContext";
import { GraduationCap, Briefcase, Building2, Shield, Home } from "lucide-react";

export function RoleSwitcherBar() {
  const { currentRole, switchPersona } = useAuth();

  return (
    <aside 
      aria-label="Evaluation Persona Switcher"
      style={{
        background: "var(--bg-subtle)",
        borderBottom: "1px solid var(--border-neutral)",
        padding: "0.4rem 1.75rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "0.6rem",
        fontSize: "0.78rem"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--text-secondary)" }}>
        <span style={{
          display: "inline-block",
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          background: "var(--accent-primary)"
        }} />
        <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>Persona Sandbox:</span>
        <span style={{ color: "var(--text-muted)" }} className="hide-on-mobile">Quick-switch user roles for live presentation</span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
        <button
          onClick={() => switchPersona("landing")}
          className={`btn btn-sm ${currentRole === "landing" ? "btn-primary" : "btn-secondary"}`}
          style={{ fontSize: "0.74rem", padding: "0.22rem 0.6rem" }}
        >
          <Home size={12} /> Home
        </button>

        <button
          onClick={() => switchPersona("student", "stu_1")}
          className={`btn btn-sm ${currentRole === "student" ? "btn-primary" : "btn-secondary"}`}
          style={{ fontSize: "0.74rem", padding: "0.22rem 0.6rem" }}
        >
          <GraduationCap size={12} /> Student
        </button>

        <button
          onClick={() => switchPersona("college", "col_1")}
          className={`btn btn-sm ${currentRole === "college" ? "btn-primary" : "btn-secondary"}`}
          style={{ fontSize: "0.74rem", padding: "0.22rem 0.6rem" }}
        >
          <Building2 size={12} /> College (TPO)
        </button>

        <button
          onClick={() => switchPersona("recruiter", "rec_1")}
          className={`btn btn-sm ${currentRole === "recruiter" ? "btn-primary" : "btn-secondary"}`}
          style={{ fontSize: "0.74rem", padding: "0.22rem 0.6rem" }}
        >
          <Briefcase size={12} /> Recruiter
        </button>

        <button
          onClick={() => switchPersona("admin")}
          className={`btn btn-sm ${currentRole === "admin" ? "btn-primary" : "btn-secondary"}`}
          style={{ fontSize: "0.74rem", padding: "0.22rem 0.6rem" }}
        >
          <Shield size={12} /> Admin
        </button>
      </div>
    </aside>
  );
}
