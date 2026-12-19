import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { notificationsAPI } from "../../services/api";
import {
  Bell, Check, CheckCheck, Trash2, Search, Filter,
  Briefcase, Calendar, Sparkles, Award, AlertCircle,
  RefreshCw, Clock, ExternalLink, Shield, ArrowUpRight
} from "lucide-react";

export function NotificationList({ onNavigateToSection }) {
  const { authMode } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all"); // "all" | "unread" | "application" | "interview" | "resume"

  const fetchNotifications = async () => {
    setIsLoading(true);
    try {
      if (authMode === "server") {
        const res = await notificationsAPI.getNotifications();
        if (res.success) {
          setNotifications(res.notifications || []);
          setUnreadCount(res.unread_count || 0);
        }
      } else {
        // Demo initial fallback
        setNotifications([
          {
            id: "demo_1",
            type: "shortlisted",
            title: "Application Shortlisted!",
            message: "Stripe has shortlisted your application for AI Fullstack Engineer.",
            created_at: "10 mins ago",
            is_read: false
          },
          {
            id: "demo_2",
            type: "interview_scheduled",
            title: "Interview Scheduled: Stripe",
            message: "Technical architecture deep dive scheduled with Sarah Chen on Nov 15.",
            created_at: "1 hour ago",
            is_read: false
          },
          {
            id: "demo_3",
            type: "resume_analyzed",
            title: "AI Resume ATS Score: 94/100",
            message: "Skill extraction completed. React, Python, and MongoDB competencies verified.",
            created_at: "2 hours ago",
            is_read: true
          }
        ]);
        setUnreadCount(2);
      }
    } catch (err) {
      console.warn("Failed to load notifications:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [authMode]);

  const handleMarkRead = async (id) => {
    try {
      if (authMode === "server") {
        await notificationsAPI.markAsRead(id);
      }
      setNotifications((prev) =>
        prev.map((n) => (n.id === id || n._id === id ? { ...n, is_read: true, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      showToast("Notification marked as read.", "info");
    } catch (err) {
      showToast("Failed to mark notification as read.", "error");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      if (authMode === "server") {
        await notificationsAPI.markAllAsRead();
      }
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true, read: true })));
      setUnreadCount(0);
      showToast("All notifications marked as read.", "success");
    } catch (err) {
      showToast("Failed to mark all as read.", "error");
    }
  };

  const handleDelete = async (id) => {
    try {
      if (authMode === "server") {
        await notificationsAPI.deleteNotification(id);
      }
      setNotifications((prev) => prev.filter((n) => n.id !== id && n._id !== id));
      showToast("Notification deleted.", "info");
    } catch (err) {
      showToast("Failed to delete notification.", "error");
    }
  };

  // Filtered list
  const filtered = notifications.filter((n) => {
    const isUnread = !(n.is_read || n.read);
    if (filterType === "unread" && !isUnread) return false;
    if (filterType === "recruiter" && !n.type?.includes("recruiter") && !n.type?.includes("assessment") && !n.type?.includes("follow_up") && !n.type?.includes("job_opportunity")) return false;
    if (filterType === "application" && !n.type?.includes("application") && !n.type?.includes("shortlisted") && !n.type?.includes("offer") && !n.type?.includes("stage")) return false;
    if (filterType === "interview" && !n.type?.includes("interview")) return false;
    if (filterType === "resume" && !n.type?.includes("resume")) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const titleMatch = (n.title || "").toLowerCase().includes(q);
      const msgMatch = (n.message || "").toLowerCase().includes(q);
      return titleMatch || msgMatch;
    }
    return true;
  });

  const getEventBadge = (type) => {
    switch (type) {
      case "recruiter_email":
      case "recruiter_message":
        return <span className="badge badge-info">Recruiter Message</span>;
      case "recruiter_feedback":
        return <span className="badge badge-purple">Recruiter Feedback</span>;
      case "assessment_invitation":
        return <span className="badge badge-indigo">Assessment Invite</span>;
      case "job_opportunity":
        return <span className="badge badge-cyan">Job Opportunity</span>;
      case "follow_up":
        return <span className="badge badge-info">Follow-up</span>;
      case "shortlisted":
        return <span className="badge badge-success">Shortlisted</span>;
      case "offer_extended":
        return <span className="badge badge-purple">Offer Extended</span>;
      case "interview_scheduled":
      case "interview_rescheduled":
      case "interview_reminder":
        return <span className="badge badge-warning">Interview</span>;
      case "resume_uploaded":
      case "resume_analyzed":
        return <span className="badge badge-indigo">AI Resume</span>;
      case "job_recommendation":
        return <span className="badge badge-cyan">Job Match</span>;
      case "rejected":
        return <span className="badge badge-danger">Update</span>;
      default:
        return <span className="badge badge-info">{type || "Notice"}</span>;
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Header & Controls Bar */}
      <div
        className="card"
        style={{
          padding: "1.25rem 1.5rem",
          background: "var(--bg-card)",
          border: "1px solid var(--border-neutral)",
          borderRadius: "12px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "var(--accent-primary-light, #ccfbf1)",
              color: "var(--accent-primary, #0f766e)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <Bell size={20} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 800, color: "var(--text-primary)" }}>
                Notification Center
              </h3>
              {unreadCount > 0 && (
                <span className="badge badge-danger">{unreadCount} Unread</span>
              )}
            </div>
            <p style={{ margin: 0, fontSize: "0.78rem", color: "var(--text-muted)" }}>
              Real-time recruitment timeline, AI matches, and interview schedules.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          {unreadCount > 0 && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={handleMarkAllRead}
              style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
            >
              <CheckCheck size={14} />
              <span>Mark all read</span>
            </button>
          )}
          <button
            className="btn btn-secondary btn-sm"
            onClick={fetchNotifications}
            disabled={isLoading}
            title="Refresh notifications"
            style={{ padding: "0.45rem" }}
          >
            <RefreshCw size={14} className={isLoading ? "spin" : ""} />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 240px" }}>
          <Search
            size={15}
            color="var(--text-muted)"
            style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alerts by title or message..."
            className="input"
            style={{
              width: "100%",
              paddingLeft: "32px",
              paddingRight: "10px",
              paddingTop: "0.5rem",
              paddingBottom: "0.5rem",
              fontSize: "0.85rem",
              borderRadius: "8px",
              border: "1px solid var(--border-neutral)",
              background: "var(--bg-card)"
            }}
          />
        </div>

        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          {["all", "unread", "recruiter", "application", "interview", "resume"].map((f) => (
            <button
              key={f}
              onClick={() => setFilterType(f)}
              className={`btn btn-sm ${filterType === f ? "btn-primary" : "btn-secondary"}`}
              style={{
                fontSize: "0.78rem",
                textTransform: "capitalize",
                padding: "0.4rem 0.75rem"
              }}
            >
              {f === "all" ? "All" : f}
            </button>
          ))}
        </div>
      </div>

      {/* Notification Items List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {isLoading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
            <RefreshCw size={24} className="spin" style={{ margin: "0 auto 0.5rem" }} />
            <div>Loading notifications...</div>
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="card"
            style={{
              padding: "3rem 1.5rem",
              textAlign: "center",
              background: "var(--bg-card)",
              border: "1px solid var(--border-neutral)",
              borderRadius: "12px",
              color: "var(--text-muted)"
            }}
          >
            <Bell size={32} color="var(--text-muted)" style={{ margin: "0 auto 0.75rem" }} />
            <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-secondary)" }}>
              No notifications found
            </div>
            <div style={{ fontSize: "0.82rem", marginTop: "4px" }}>
              {searchQuery ? "No alerts match your search query." : "You have caught up with all recruitment notifications."}
            </div>
          </div>
        ) : (
          filtered.map((n) => {
            const isUnread = !(n.is_read || n.read);
            const nId = n.id || n._id;
            return (
              <div
                key={nId}
                className="card"
                style={{
                  padding: "1.1rem 1.25rem",
                  background: isUnread ? "var(--bg-card)" : "var(--bg-card)",
                  border: isUnread ? "1.5px solid var(--accent-primary)" : "1px solid var(--border-neutral)",
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: "1rem",
                  transition: "transform 0.15s ease, box-shadow 0.15s ease"
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem", flexWrap: "wrap" }}>
                    {getEventBadge(n.type)}
                    <span style={{ fontWeight: 700, fontSize: "0.92rem", color: "var(--text-primary)" }}>
                      {n.title}
                    </span>
                    {onNavigateToSection && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => onNavigateToSection(n)}
                      title="Open related section"
                      style={{ padding: "0.35rem 0.55rem", fontSize: "0.74rem", color: "var(--accent-primary)" }}
                    >
                      <ArrowUpRight size={13} /> Open
                    </button>
                  )}
                  {isUnread && (
                      <span
                        style={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          background: "var(--accent-primary)",
                          display: "inline-block"
                        }}
                      />
                    )}
                  </div>

                  <p style={{ margin: "0 0 0.5rem", fontSize: "0.84rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                    {n.message}
                  </p>

                  <div style={{ display: "flex", alignItems: "center", gap: "1rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <Clock size={12} />
                      {n.created_at || n.createdAt || n.timestamp || "Recent"}
                    </span>
                    {n.email_status && (
                      <span style={{ textTransform: "capitalize" }}>
                        Email: {n.email_status}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Action Icons */}
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexShrink: 0 }}>
                  {onNavigateToSection && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => onNavigateToSection(n)}
                      title="Open related section"
                      style={{ padding: "0.35rem 0.55rem", fontSize: "0.74rem", color: "var(--accent-primary)" }}
                    >
                      <ArrowUpRight size={13} /> Open
                    </button>
                  )}
                  {isUnread && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleMarkRead(nId)}
                      title="Mark as read"
                      style={{ padding: "0.35rem 0.6rem", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.25rem" }}
                    >
                      <Check size={13} />
                      <span>Mark read</span>
                    </button>
                  )}
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDelete(nId)}
                    title="Delete notification"
                    style={{ padding: "0.35rem", color: "var(--text-muted)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent-danger)")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
