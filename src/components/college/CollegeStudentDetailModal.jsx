import React from "react";
import {
  X, GraduationCap, Award, MapPin, Mail, FileText, CheckCircle2,
  XCircle, Briefcase, Sparkles, Download, Check, ShieldCheck
} from "lucide-react";

export function CollegeStudentDetailModal({
  isOpen,
  onClose,
  student,
  onToggleClearance
}) {
  if (!isOpen || !student) return null;

  const isPlaced = student.placementStatus === "Placed";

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
          maxWidth: "840px",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--shadow-xl)",
          background: "var(--bg-surface)"
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: "1.5rem 2rem",
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--bg-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
            <img
              src={student.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
              alt={student.name}
              style={{
                width: "54px",
                height: "54px",
                borderRadius: "50%",
                objectFit: "cover",
                border: "2px solid var(--accent-primary)"
              }}
            />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <h3 style={{ fontSize: "1.25rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>
                  {student.name}
                </h3>
                <span
                  className={`badge ${isPlaced ? "badge-emerald" : "badge-indigo"}`}
                  style={{ fontSize: "0.72rem" }}
                >
                  {isPlaced ? `🎉 Placed: ${student.placedCompany || "Enterprise"}` : student.placementStatus || "Seeking Placement"}
                </span>
                {student.eligibilityCleared && (
                  <span className="badge badge-emerald" style={{ fontSize: "0.7rem" }}>
                    <ShieldCheck size={11} /> TPO Approved
                  </span>
                )}
              </div>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", margin: "0.2rem 0 0" }}>
                {student.degree || "B.S. Computer Science"} · GPA: <strong style={{ color: "#16a34a" }}>{student.gpa || "3.92"}</strong> · Class of {student.graduationYear || "2026"}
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

        {/* Scrollable Body */}
        <div style={{ padding: "1.75rem 2rem", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Academic Overview Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
            <div className="card" style={{ padding: "1rem" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700 }}>STUDENT EMAIL</div>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)", marginTop: "0.2rem" }}>{student.email}</div>
            </div>
            <div className="card" style={{ padding: "1rem" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700 }}>DEPARTMENT / MAJOR</div>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--accent-primary)", marginTop: "0.2rem" }}>Computer Science & Eng.</div>
            </div>
            <div className="card" style={{ padding: "1rem" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700 }}>GENAI RESUME SCORE</div>
              <div style={{ fontSize: "0.85rem", fontWeight: 800, color: "#16a34a", marginTop: "0.2rem" }}>{student.resumeScore || 94}% ATS Pass</div>
            </div>
            <div className="card" style={{ padding: "1rem" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700 }}>CAMPUS CLEARANCE</div>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: student.eligibilityCleared ? "#16a34a" : "#d97706", marginTop: "0.2rem" }}>
                {student.eligibilityCleared ? "Cleared for Drives" : "Pending Transcript Review"}
              </div>
            </div>
          </div>

          {/* Technical Skills */}
          <div>
            <h4 style={{ fontSize: "0.9rem", fontWeight: 800, marginBottom: "0.6rem", color: "var(--text-primary)" }}>
              Technical Skills & Proficiencies
            </h4>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              {(student.skills || ["React", "TypeScript", "Python", "PyTorch", "Docker", "Node.js"]).map((s, i) => (
                <span key={i} className="skill-tag matched" style={{ fontSize: "0.75rem" }}>
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Verified Projects */}
          <div>
            <h4 style={{ fontSize: "0.9rem", fontWeight: 800, marginBottom: "0.75rem", color: "var(--text-primary)" }}>
              Verified Academic & Technical Projects
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              {(student.projects || [
                {
                  name: "NeuralCanvas - Multimodal AI Studio",
                  description: "Generative AI creative assistant built with Next.js, WebGL, and Gemini API. 2,000+ GitHub stars.",
                  tech: ["Next.js", "WebGL", "Gemini API", "TypeScript"],
                  impact: "2,000+ GitHub stars, 500+ active users"
                },
                {
                  name: "Distributed High-Throughput Job Queue",
                  description: "Microservices worker pool built in Node.js, Redis, and Docker for asynchronous task processing.",
                  tech: ["Node.js", "Redis", "Docker", "PostgreSQL"],
                  impact: "Handles 10K+ tasks/min"
                }
              ]).map((p, idx) => (
                <div key={idx} className="card" style={{ padding: "1rem" }}>
                  <div className="flex-between" style={{ flexWrap: "wrap", gap: "0.4rem" }}>
                    <div style={{ fontWeight: 800, fontSize: "0.9rem", color: "var(--accent-primary)" }}>{p.name}</div>
                    {p.impact && (
                      <span className="badge badge-emerald" style={{ fontSize: "0.68rem" }}>
                        {p.impact}
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", margin: "0.3rem 0 0.5rem" }}>
                    {p.description}
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem" }}>
                    {(p.tech || []).map((t, ti) => (
                      <span key={ti} className="skill-tag" style={{ fontSize: "0.68rem" }}>{t}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Parsed Resume Text */}
          <div>
            <div className="flex-between" style={{ marginBottom: "0.5rem" }}>
              <h4 style={{ fontSize: "0.9rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>
                Verified Resume Transcript
              </h4>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => alert(`Simulating download of ${student.name}'s resume.`)}
                style={{ fontSize: "0.72rem" }}
              >
                <Download size={12} /> Download PDF
              </button>
            </div>
            <div style={{
              background: "var(--bg-primary)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-md)",
              padding: "1rem",
              fontFamily: "monospace",
              fontSize: "0.78rem",
              color: "var(--text-primary)",
              whiteSpace: "pre-wrap",
              maxHeight: "220px",
              overflowY: "auto",
              lineHeight: 1.6
            }}>
              {student.resumeText || `STUDENT RECORD: ${student.name.toUpperCase()}
Degree: ${student.degree || "B.S. Computer Science"} (GPA: ${student.gpa || "3.92"})
Skills: ${(student.skills || []).join(", ")}
Placement Eligibility: Verified Tier-1 Academic Record.`}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div
          style={{
            padding: "1rem 2rem",
            borderTop: "1px solid var(--border-subtle)",
            background: "var(--bg-primary)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1rem"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>TPO CLEARANCE ACTION:</span>
            <button
              className={`btn btn-sm ${student.eligibilityCleared ? "btn-secondary" : "btn-primary"}`}
              style={{ fontSize: "0.75rem" }}
              onClick={() => onToggleClearance && onToggleClearance(student.id)}
            >
              {student.eligibilityCleared ? <><XCircle size={13} color="#ef4444" /> Revoke Clearance</> : <><CheckCircle2 size={13} color="#16a34a" /> Approve Clearance</>}
            </button>
          </div>

          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            Close Inspection
          </button>
        </div>
      </div>
    </div>
  );
}
