import React, { useState, useEffect, useRef } from "react";
import {
  Bell, Check, CheckCheck, Trash2, Settings, ExternalLink,
  Sparkles, Calendar, Briefcase, Award, AlertCircle, X,
  Clock, Shield, UserCheck
} from "lucide-react";

export function NotificationDropdown({
  notifications = [],
  unreadCount = 0,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onOpenSettings,
  onNavigate
}) {
  const [filter, setFilter] = useState("all"); // "all" | "unread"
  const dropdownRef = useRef(null);

  // Close on escape key and outside click
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  const filtered = notifications.filter((n) => {
    const isUnread = !(n.is_read || n.read);
    return filter === "unread" ? isUnread : true;
  });

  const getEventIcon = (type) => {
    switch (type) {
      case "shortlisted":
        return <Award size={15} color="#15803d" />;
      case "interview_scheduled":
      case "interview_rescheduled":
      case "interview_reminder":
        return <Calendar size={15} color="#0d9488" />;
      case "resume_uploaded":
      case "resume_analyzed":
        return <Sparkles size={15} color="#7e22ce" />;
      case "job_recommendation":
      case "application_confirmed":
      case "recruiter_new_applicant":
        return <Briefcase size={15} color="#0284c7" />;
      case "rejected":
        return <AlertCircle size={15} color="#dc2626" />;
      case "admin_event":
        return <Shield size={15} color="#6366f1" />;
      default:
        return <Bell size={15} color="var(--accent-primary)" />;
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "Recent";
    try {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) return timestamp;
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch {
      return timestamp;
    }
  };

  return (
    <div
      ref={dropdownRef}
      className="panel notification-dropdown"
      style={{
        position: "absolute",
        right: 0,
        top: "44px",
        width: "360px",
        maxWidth: "92vw",
        maxHeight: "520px",
        display: "flex",
        flexDirection: "column",
        background: "var(--bg-card, #ffffff)",
        border: "1px solid var(--border-neutral)",
        borderRadius: "12px",
        boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
        zIndex: 500,
        overflow: "hidden",
        animation: "slideDown 0.18s cubic-bezier(0.16, 1, 0.3, 1)"
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "0.85rem 1rem",
          borderBottom: "1px solid var(--border-neutral)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "var(--bg-subtle)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ fontWeight: 800, fontSize: "0.92rem", color: "var(--text-primary)" }}>
            Notifications
          </span>
          {unreadCount > 0 && (
            <span
              style={{
                background: "var(--accent-primary-light, #ccfbf1)",
                color: "var(--accent-primary, #0f766e)",
                fontSize: "0.7rem",
                fontWeight: 700,
                padding: "0.15rem 0.5rem",
                borderRadius: "999px"
              }}
            >
              {unreadCount} New
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          {unreadCount > 0 && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={onMarkAllRead}
              title="Mark all notifications as read"
              style={{
                fontSize: "0.75rem",
                padding: "0.25rem 0.5rem",
                color: "var(--accent-primary)",
                display: "flex",
                alignItems: "center",
                gap: "0.25rem"
              }}
            >
              <CheckCheck size={13} />
              <span>Mark all read</span>
            </button>
          )}
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close notifications"
            style={{ padding: "0.25rem", color: "var(--text-muted)" }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid var(--border-light)",
          background: "var(--bg-primary, #ffffff)",
          padding: "0 0.5rem"
        }}
      >
        <button
          onClick={() => setFilter("all")}
          style={{
            flex: 1,
            padding: "0.5rem 0.75rem",
            background: "none",
            border: "none",
            borderBottom: filter === "all" ? "2px solid var(--accent-primary)" : "2px solid transparent",
            fontWeight: filter === "all" ? 700 : 500,
            fontSize: "0.78rem",
            color: filter === "all" ? "var(--accent-primary)" : "var(--text-secondary)",
            cursor: "pointer",
            transition: "all 0.15s ease"
          }}
        >
          All ({notifications.length})
        </button>
        <button
          onClick={() => setFilter("unread")}
          style={{
            flex: 1,
            padding: "0.5rem 0.75rem",
            background: "none",
            border: "none",
            borderBottom: filter === "unread" ? "2px solid var(--accent-primary)" : "2px solid transparent",
            fontWeight: filter === "unread" ? 700 : 500,
            fontSize: "0.78rem",
            color: filter === "unread" ? "var(--accent-primary)" : "var(--text-secondary)",
            cursor: "pointer",
            transition: "all 0.15s ease"
          }}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notification Items List */}
      <div
        style={{
          overflowY: "auto",
          maxHeight: "360px",
          padding: "0.4rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.35rem"
        }}
      >
        {filtered.length === 0 ? (
          <div
            style={{
              padding: "2.5rem 1rem",
              textAlign: "center",
              color: "var(--text-muted)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "0.5rem"
            }}
          >
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "50%",
                background: "var(--bg-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <Bell size={20} color="var(--text-muted)" />
            </div>
            <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "var(--text-secondary)" }}>
              {filter === "unread" ? "No unread notifications" : "No notifications yet"}
            </div>
            <div style={{ fontSize: "0.74rem", maxWidth: "220px", lineHeight: 1.4 }}>
              When applications update or interview invites arrive, they'll appear here.
            </div>
          </div>
        ) : (
          filtered.map((n) => {
            const isUnread = !(n.is_read || n.read);
            const nId = n.id || n._id;
            return (
              <div
                key={nId}
                onClick={() => {
                  if (isUnread && onMarkRead) onMarkRead(nId);
                  if (onNavigate && n.related_id) onNavigate(n);
                }}
                style={{
                  padding: "0.65rem 0.75rem",
                  borderRadius: "8px",
                  background: isUnread ? "var(--bg-subtle, #f8fafc)" : "transparent",
                  border: isUnread ? "1px solid var(--border-neutral)" : "1px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  gap: "0.65rem",
                  position: "relative",
                  transition: "background 0.15s ease, border-color 0.15s ease"
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-subtle)")}
                onMouseLeave={(e) => {
                  if (!isUnread) e.currentTarget.style.background = "transparent";
                }}
              >
                {/* Event Icon */}
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "8px",
                    background: "var(--bg-primary, #ffffff)",
                    border: "1px solid var(--border-light)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: "2px"
                  }}
                >
                  {getEventIcon(n.type)}
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.25rem" }}>
                    <span
                      style={{
                        fontWeight: isUnread ? 700 : 600,
                        fontSize: "0.82rem",
                        color: "var(--text-primary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap"
                      }}
                    >
                      {n.title}
                    </span>
                    {isUnread && (
                      <span
                        style={{
                          width: "7px",
                          height: "7px",
                          borderRadius: "50%",
                          background: "var(--accent-primary, #0f766e)",
                          flexShrink: 0
                        }}
                      />
                    )}
                  </div>

                  <p
                    style={{
                      fontSize: "0.74rem",
                      color: "var(--text-secondary)",
                      margin: "2px 0 4px",
                      lineHeight: 1.4,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden"
                    }}
                  >
                    {n.message}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: "0.68rem",
                      color: "var(--text-muted)"
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <Clock size={11} />
                      {formatTimestamp(n.created_at || n.createdAt || n.timestamp)}
                    </span>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      {isUnread && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onMarkRead(nId);
                          }}
                          className="btn-ghost"
                          title="Mark as read"
                          style={{
                            padding: "2px 4px",
                            fontSize: "0.68rem",
                            color: "var(--accent-primary)",
                            background: "none",
                            border: "none",
                            cursor: "pointer"
                          }}
                        >
                          Mark read
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onDelete) onDelete(nId);
                        }}
                        className="btn-ghost"
                        title="Delete notification"
                        style={{
                          padding: "2px 4px",
                          color: "var(--text-muted)",
                          background: "none",
                          border: "none",
                          cursor: "pointer"
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent-danger)")}
                        onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Dropdown Footer */}
      <div
        style={{
          padding: "0.65rem 1rem",
          borderTop: "1px solid var(--border-neutral)",
          background: "var(--bg-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "0.75rem"
        }}
      >
        <button
          onClick={() => {
            onClose();
            if (onOpenSettings) onOpenSettings();
          }}
          className="btn btn-ghost btn-sm"
          style={{
            fontSize: "0.74rem",
            color: "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            gap: "0.35rem",
            padding: "0.25rem 0.5rem"
          }}
        >
          <Settings size={13} />
          <span>Email Preferences</span>
        </button>

        <span style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
          {notifications.length} stored
        </span>
      </div>
    </div>
  );
}
