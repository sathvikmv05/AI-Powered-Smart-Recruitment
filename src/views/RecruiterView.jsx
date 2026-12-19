import React from "react";
import { useAuth } from "../context/AuthContext";
import { RecruiterDashboard } from "../components/recruiter/RecruiterDashboard";
import { Clock, AlertTriangle } from "lucide-react";

export function RecruiterView() {
  const { currentUser } = useAuth();
  const isPending = currentUser?.status === "pending" || currentUser?.isVerified === false;

  return (
    <div>
      {isPending && (
        <div style={{
          background: "var(--accent-warning-bg)",
          borderBottom: "1px solid var(--accent-warning-border)",
          padding: "0.75rem 1.75rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <Clock size={15} color="var(--accent-warning)" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: "0.82rem", color: "var(--accent-warning)", lineHeight: 1.5 }}>
              <strong>Corporate Account Pending Administrative Approval:</strong>{" "}
              Your company credentials are being verified. Candidate dossier access and job posting capabilities will be unlocked once approved.
            </span>
          </div>
          <span style={{
            padding: "0.18rem 0.65rem",
            borderRadius: "var(--radius-full)",
            background: "var(--accent-warning-border)",
            color: "var(--accent-warning)",
            fontWeight: 800,
            fontSize: "0.68rem",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            whiteSpace: "nowrap"
          }}>
            Pending Review
          </span>
        </div>
      )}
      <RecruiterDashboard />
    </div>
  );
}
