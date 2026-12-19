import React from "react";
import { Bell } from "lucide-react";

export function NotificationBell({ unreadCount = 0, isOpen = false, onToggle }) {
  return (
    <button
      className="btn btn-secondary btn-sm notification-bell-btn"
      onClick={onToggle}
      title={unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}` : "Notifications"}
      aria-label="Toggle notifications menu"
      aria-expanded={isOpen}
      style={{
        width: "36px",
        height: "36px",
        padding: 0,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "8px",
        cursor: "pointer",
        transition: "all 0.2s ease",
        background: isOpen ? "var(--bg-subtle)" : undefined,
        borderColor: isOpen ? "var(--accent-primary)" : undefined
      }}
    >
      <Bell
        size={16}
        color={unreadCount > 0 ? "var(--accent-primary)" : "var(--text-secondary)"}
        style={{
          transform: unreadCount > 0 && !isOpen ? "rotate(-5deg)" : "none",
          transition: "transform 0.2s ease"
        }}
      />

      {unreadCount > 0 && (
        <span
          className="notification-badge-counter"
          style={{
            position: "absolute",
            top: "-4px",
            right: "-4px",
            minWidth: "18px",
            height: "18px",
            padding: "0 4px",
            borderRadius: "999px",
            background: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
            color: "#ffffff",
            fontSize: "0.68rem",
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "2px solid var(--bg-card, #ffffff)",
            boxShadow: "0 2px 4px rgba(220, 38, 38, 0.35)",
            animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
          }}
        >
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );
}
