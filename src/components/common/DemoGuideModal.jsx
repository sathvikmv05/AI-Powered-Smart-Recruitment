import React from "react";
import { Modal } from "./Modal";
import { 
  Sparkles, GraduationCap, Building2, Briefcase, 
  Shield, CheckCircle, ArrowRight, Layers, Play 
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export function DemoGuideModal({ isOpen, onClose }) {
  const { switchPersona } = useAuth();

  const handleJumpTo = (role, id) => {
    switchPersona(role, id);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Evaluation & Walkthrough Guide" maxWidth="760px">
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        
        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.55 }}>
          Recommended walkthrough order to evaluate the interconnected workflows of the <strong>Smart Hiring System</strong> across its four roles:
        </p>

        {/* Step Cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          
          {/* Step 1 */}
          <div className="card" style={{ padding: "1rem 1.25rem", borderLeft: "3px solid var(--accent-primary)" }}>
            <div className="flex-between">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span className="badge badge-indigo">Stage 1</span>
                <h4 style={{ fontSize: "0.92rem", fontWeight: 750, color: "var(--text-primary)" }}>Product Overview & Architecture</h4>
              </div>
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => handleJumpTo("landing")}
              >
                Go to Home
              </button>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.35rem", lineHeight: 1.5 }}>
              Review the landing page. Notice the genuine application preview showing live 60/25/15 explainable AI scores and the four dedicated role gateways.
            </p>
          </div>

          {/* Step 2 */}
          <div className="card" style={{ padding: "1rem 1.25rem", borderLeft: "3px solid var(--accent-cyan)" }}>
            <div className="flex-between">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span className="badge badge-cyan">Stage 2</span>
                <h4 style={{ fontSize: "0.92rem", fontWeight: 750, color: "var(--text-primary)" }}>College Placement Cell (TPO) Governance</h4>
              </div>
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => handleJumpTo("college", "col_1")}
              >
                Launch TPO Portal
              </button>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.35rem", lineHeight: 1.5 }}>
              Examine the student management table, toggle institutional placement clearance, authorize corporate recruiters (Stripe, OpenAI), and review campus placement drives.
            </p>
          </div>

          {/* Step 3 */}
          <div className="card" style={{ padding: "1rem 1.25rem", borderLeft: "3px solid var(--accent-success)" }}>
            <div className="flex-between">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span className="badge badge-emerald">Stage 3</span>
                <h4 style={{ fontSize: "0.92rem", fontWeight: 750, color: "var(--text-primary)" }}>Recruiter ATS & Pipeline Screening</h4>
              </div>
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => handleJumpTo("recruiter", "rec_1")}
              >
                Launch Recruiter ATS
              </button>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.35rem", lineHeight: 1.5 }}>
              Inspect candidate radar charts, execute 1-click bulk screening above score thresholds, drag applicants across the Kanban pipeline, and schedule structured interviews.
            </p>
          </div>

          {/* Step 4 */}
          <div className="card" style={{ padding: "1rem 1.25rem", borderLeft: "3px solid var(--accent-primary)" }}>
            <div className="flex-between">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span className="badge badge-indigo">Stage 4</span>
                <h4 style={{ fontSize: "0.92rem", fontWeight: 750, color: "var(--text-primary)" }}>Student Career Workspace & AI Matching</h4>
              </div>
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => handleJumpTo("student", "stu_1")}
              >
                Launch Student Portal
              </button>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.35rem", lineHeight: 1.5 }}>
              Evaluate Alex Rivera's profile, check ATS resume analysis, review job match rankings, 1-click apply to active roles, and start an interactive AI mock interview.
            </p>
          </div>

          {/* Step 5 */}
          <div className="card" style={{ padding: "1rem 1.25rem", borderLeft: "3px solid var(--accent-purple)" }}>
            <div className="flex-between">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span className="badge badge-purple">Stage 5</span>
                <h4 style={{ fontSize: "0.92rem", fontWeight: 750, color: "var(--text-primary)" }}>Super Admin Governance & n8n Engine</h4>
              </div>
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => handleJumpTo("admin")}
              >
                Launch Admin Console
              </button>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.35rem", lineHeight: 1.5 }}>
              Review user management with RBAC, adjust AI scoring weights (60/25/15), view live n8n webhook automation logs, and inspect immutable security audit trails.
            </p>
          </div>

        </div>

      </div>
    </Modal>
  );
}
