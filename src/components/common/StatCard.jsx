import React from "react";

export function StatCard({ title, value, subtitle, icon: Icon, color = "indigo", trend }) {
  const colorMap = {
    indigo: { bg: "var(--primary-50)", border: "var(--border-neutral)", text: "var(--accent-primary)" },
    emerald: { bg: "var(--accent-success-bg)", border: "var(--accent-success-border)", text: "var(--accent-success)" },
    amber: { bg: "var(--accent-warning-bg)", border: "var(--accent-warning-border)", text: "var(--accent-warning)" },
    purple: { bg: "var(--bg-subtle)", border: "var(--border-neutral)", text: "var(--accent-purple)" },
    cyan: { bg: "var(--bg-subtle)", border: "var(--border-neutral)", text: "var(--accent-cyan)" },
    rose: { bg: "var(--accent-danger-bg)", border: "var(--accent-danger-border)", text: "var(--accent-danger)" }
  };

  const themeColors = colorMap[color] || colorMap.indigo;

  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", gap: "0.5rem", padding: "1.25rem" }}>
      <div className="flex-between">
        <span style={{ fontSize: "0.8rem", fontWeight: 650, color: "var(--text-secondary)" }}>{title}</span>
        {Icon && (
          <div style={{
            width: "32px",
            height: "32px",
            borderRadius: "var(--radius-sm)",
            background: themeColors.bg,
            border: `1px solid ${themeColors.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}>
            <Icon size={16} color={themeColors.text} />
          </div>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", marginTop: "0.15rem" }}>
        <span style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--text-primary)", letterSpacing: "-0.03em", lineHeight: 1 }}>{value}</span>
        {trend && (
          <span style={{ fontSize: "0.74rem", color: trend.startsWith("+") ? "var(--accent-success)" : "var(--text-muted)", fontWeight: 650 }}>
            {trend}
          </span>
        )}
      </div>

      {subtitle && (
        <span style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginTop: "0.1rem" }}>{subtitle}</span>
      )}
    </div>
  );
}
