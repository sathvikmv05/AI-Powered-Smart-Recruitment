import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { notificationsAPI } from "../../services/api";
import { NotificationBell } from "./NotificationBell";
import { NotificationDropdown } from "./NotificationDropdown";
import { 
  Sun, Moon, Key, Bell, Shield, 
  GraduationCap, Briefcase, Building2, UserCheck, 
  ChevronDown, Check, LogOut, BookOpen, Menu, X,
  ArrowRight, Layers, Sparkles
} from "lucide-react";

export function Navbar({ onOpenApiKeyModal, onOpenUAGModal, onOpenDemoGuide, onOpenPortals }) {
  const { 
    currentRole, currentUser, switchPersona, 
    theme, toggleTheme, notifications, markNotificationsRead, logout, toggleMFA, authMode 
  } = useAuth();
  
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Real-time backend notifications state
  const [liveNotifs, setLiveNotifs] = useState([]);
  const [liveUnreadCount, setLiveUnreadCount] = useState(0);

  const fetchLiveNotifs = async () => {
    if (!currentUser || authMode !== "server") return;
    try {
      const res = await notificationsAPI.getNotifications({ limit: 20 });
      if (res.success) {
        setLiveNotifs(res.notifications || []);
        setLiveUnreadCount(res.unread_count || 0);
      }
    } catch (e) {
      console.warn("Failed to fetch live notifications in navbar:", e);
    }
  };

  useEffect(() => {
    fetchLiveNotifs();
  }, [currentUser, authMode]);

  // Use live data if server authenticated, otherwise use context notifications
  const isServer = authMode === "server";
  const displayNotifs = isServer ? liveNotifs : notifications;
  const displayUnreadCount = isServer ? liveUnreadCount : notifications.filter(n => !n.read).length;

  const handleMarkRead = async (id) => {
    if (isServer) {
      await notificationsAPI.markAsRead(id);
      fetchLiveNotifs();
    } else {
      markNotificationsRead();
    }
  };

  const handleMarkAllRead = async () => {
    if (isServer) {
      await notificationsAPI.markAllAsRead();
      fetchLiveNotifs();
    } else {
      markNotificationsRead();
    }
  };

  const handleDeleteNotif = async (id) => {
    if (isServer) {
      await notificationsAPI.deleteNotification(id);
      fetchLiveNotifs();
    }
  };

  const getRoleBadge = () => {
    switch (currentRole) {
      case "student":
        return <span className="badge badge-indigo"><GraduationCap size={12} /> Student Workspace</span>;
      case "college":
        return <span className="badge badge-cyan"><Building2 size={12} /> Placement Cell (TPO)</span>;
      case "recruiter":
        return <span className="badge badge-emerald"><Briefcase size={12} /> Recruiter ATS</span>;
      case "admin":
        return <span className="badge badge-purple"><Shield size={12} /> Admin Console</span>;
      default:
        return null;
    }
  };

  const handleNavClick = (sectionId) => {
    setMobileMenuOpen(false);
    if (currentRole !== "landing") {
      switchPersona("landing");
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header style={{
      position: "sticky",
      top: 0,
      zIndex: 200,
      background: "var(--bg-glass)",
      backdropFilter: "blur(12px)",
      WebkitBackdropFilter: "blur(12px)",
      borderBottom: "1px solid var(--border-neutral)",
      transition: "background 0.2s ease, border-color 0.2s ease"
    }}>
      <div className="app-container" style={{ padding: "0.75rem 1.75rem" }}>
        <div className="flex-between">
          
          {/* Brand Logo & Tag */}
          <div 
            style={{ display: "flex", alignItems: "center", gap: "0.85rem", cursor: "pointer" }}
            onClick={() => switchPersona("landing")}
          >
            {/* Geometric brand mark */}
            <div className="brand-mark">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <span style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-primary)", letterSpacing: "-0.025em", fontFamily: "var(--font-heading)" }}>
                  Smart Hire
                </span>
                <span style={{
                  fontSize: "0.68rem",
                  fontWeight: 800,
                  background: "var(--accent-primary)",
                  color: "#fff",
                  padding: "0.1rem 0.45rem",
                  borderRadius: "var(--radius-sm)",
                  letterSpacing: "0.04em",
                  textTransform: "uppercase"
                }}>AI</span>
                {getRoleBadge()}
              </div>
              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", display: "block", marginTop: "-1px" }}>
                Candidate Verification & Smart Recruitment
              </span>
            </div>
          </div>

          {/* Center Navigation Links (When on landing / general) */}
          {currentRole === "landing" && (
            <nav style={{
              display: "flex",
              alignItems: "center",
              gap: "1.5rem",
              fontSize: "0.85rem",
              fontWeight: 600,
              color: "var(--text-secondary)"
            }} className="desktop-nav-links">
              <button 
                onClick={() => handleNavClick("how-it-works")} 
                className="btn-ghost" 
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.85rem", padding: "0.4rem 0.6rem" }}
              >
                How It Works
              </button>
              <button 
                onClick={() => handleNavClick("for-students")} 
                className="btn-ghost" 
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.85rem", padding: "0.4rem 0.6rem" }}
              >
                For Students
              </button>
              <button 
                onClick={() => handleNavClick("for-recruiters")} 
                className="btn-ghost" 
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.85rem", padding: "0.4rem 0.6rem" }}
              >
                For Recruiters
              </button>
              <button 
                onClick={() => handleNavClick("for-colleges")} 
                className="btn-ghost" 
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.85rem", padding: "0.4rem 0.6rem" }}
              >
                For Placement Cells
              </button>
              <button 
                onClick={() => handleNavClick("ai-scoring")} 
                className="btn-ghost" 
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.85rem", padding: "0.4rem 0.6rem" }}
              >
                AI Model
              </button>
            </nav>
          )}

          {/* Right Action Icons & Controls */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            
            {/* Demo Guide Walkthrough */}
            <button 
              className="btn btn-secondary btn-sm"
              onClick={onOpenDemoGuide}
              title="Open Evaluation & Walkthrough Guide"
              style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
            >
              <BookOpen size={13} color="var(--accent-primary)" />
              <span className="hide-on-mobile" style={{ fontSize: "0.78rem" }}>Demo Guide</span>
            </button>

            {/* AI Config */}
            <button 
              className="btn btn-secondary btn-sm"
              onClick={onOpenApiKeyModal}
              title="Gemini AI Configuration & Key Status"
              style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
            >
              <Key size={13} color="var(--accent-primary)" />
              <span className="hide-on-mobile" style={{ fontSize: "0.78rem" }}>AI Setup</span>
            </button>

            {/* Theme Toggle */}
            <button 
              className="btn btn-secondary btn-sm" 
              onClick={toggleTheme} 
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
              style={{ width: "34px", height: "34px", padding: 0 }}
              aria-label="Toggle visual theme"
            >
              {theme === "dark" ? <Sun size={15} color="#d97706" /> : <Moon size={15} color="var(--accent-primary)" />}
            </button>

            {/* Notifications Dropdown */}
            <div style={{ position: "relative" }}>
              <NotificationBell
                unreadCount={displayUnreadCount}
                isOpen={showNotifs}
                onToggle={() => setShowNotifs(!showNotifs)}
              />

              {showNotifs && (
                <NotificationDropdown
                  notifications={displayNotifs}
                  unreadCount={displayUnreadCount}
                  onClose={() => setShowNotifs(false)}
                  onMarkRead={handleMarkRead}
                  onMarkAllRead={handleMarkAllRead}
                  onDelete={handleDeleteNotif}
                  onOpenSettings={() => {
                    if (currentRole === "student") {
                      // Navigate to settings in student dashboard
                      const el = document.getElementById("student-nav-settings");
                      if (el) el.click();
                    } else if (currentRole === "recruiter") {
                      const el = document.getElementById("recruiter-nav-settings");
                      if (el) el.click();
                    }
                  }}
                />
              )}
            </div>

            {/* User Profile / Login Button */}
            {currentUser ? (
              <div style={{ position: "relative" }}>
                <button 
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="btn btn-secondary btn-sm"
                  style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.3rem 0.65rem" }}
                >
                  <img 
                    src={currentUser.avatar || currentUser.logo || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50"} 
                    alt={currentUser.name} 
                    style={{ width: "22px", height: "22px", borderRadius: "50%", objectFit: "cover" }} 
                  />
                  <span style={{ fontWeight: 600, fontSize: "0.82rem", maxWidth: "120px", textOverflow: "ellipsis", overflow: "hidden" }}>
                    {currentUser.headName ? currentUser.headName.split(" ")[1] || currentUser.headName : currentUser.name.split(" ")[0]}
                  </span>
                  <ChevronDown size={13} color="var(--text-muted)" />
                </button>

                {showProfileMenu && (
                  <div 
                    className="panel"
                    style={{
                      position: "absolute",
                      right: 0,
                      top: "42px",
                      width: "240px",
                      padding: "0.75rem",
                      zIndex: 300,
                      boxShadow: "var(--shadow-dropdown)"
                    }}
                  >
                    <div style={{ paddingBottom: "0.5rem", borderBottom: "1px solid var(--border-neutral)", marginBottom: "0.5rem" }}>
                      <div style={{ fontWeight: 700, fontSize: "0.84rem", color: "var(--text-primary)" }}>{currentUser.name}</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{currentUser.email}</div>
                      <div style={{ marginTop: "0.4rem" }}>
                        <span className={`badge ${currentUser.mfaEnabled ? "badge-emerald" : "badge-amber"}`}>
                          2FA: {currentUser.mfaEnabled ? "Protected" : "Standard"}
                        </span>
                      </div>
                    </div>
                    <button 
                      className="btn btn-ghost btn-sm" 
                      onClick={async () => {
                        if (typeof toggleMFA === "function") {
                          await toggleMFA();
                        }
                      }}
                      style={{ width: "100%", justifyContent: "flex-start", fontSize: "0.76rem", marginBottom: "0.25rem" }}
                    >
                      <Shield size={13} color="var(--accent-primary)" /> {currentUser.mfaEnabled ? "Disable 2FA / MFA" : "Enable 2FA / MFA"}
                    </button>
                    <button 
                      className="btn btn-ghost btn-sm" 
                      onClick={() => { setShowProfileMenu(false); logout(); }}
                      style={{ width: "100%", justifyContent: "flex-start", color: "var(--accent-danger)", fontSize: "0.76rem" }}
                    >
                      <LogOut size={13} /> Sign Out / Switch User
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <button 
                  className="btn btn-secondary btn-sm" 
                  onClick={onOpenPortals || onOpenUAGModal}
                  style={{ fontSize: "0.8rem", padding: "0.4rem 0.8rem" }}
                >
                  <UserCheck size={14} />
                  <span>Sign In</span>
                </button>
                <button 
                  className="btn btn-primary btn-sm" 
                  onClick={onOpenPortals || onOpenUAGModal}
                  style={{ fontSize: "0.8rem", padding: "0.4rem 0.9rem" }}
                >
                  <span>Get Started</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            )}

            {/* Mobile Menu Toggle Button */}
            {currentRole === "landing" && (
              <button
                className="btn btn-secondary btn-sm mobile-menu-btn"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                style={{ width: "34px", height: "34px", padding: 0 }}
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
              </button>
            )}

          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && currentRole === "landing" && (
          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
            padding: "1rem 0 0.5rem",
            borderTop: "1px solid var(--border-neutral)",
            marginTop: "0.75rem"
          }}>
            <button 
              onClick={() => handleNavClick("how-it-works")} 
              className="btn btn-ghost btn-sm"
              style={{ justifyContent: "flex-start" }}
            >
              How It Works
            </button>
            <button 
              onClick={() => handleNavClick("for-students")} 
              className="btn btn-ghost btn-sm"
              style={{ justifyContent: "flex-start" }}
            >
              For Students
            </button>
            <button 
              onClick={() => handleNavClick("for-recruiters")} 
              className="btn btn-ghost btn-sm"
              style={{ justifyContent: "flex-start" }}
            >
              For Recruiters
            </button>
            <button 
              onClick={() => handleNavClick("for-colleges")} 
              className="btn btn-ghost btn-sm"
              style={{ justifyContent: "flex-start" }}
            >
              For Placement Cells
            </button>
            <button 
              onClick={() => handleNavClick("ai-scoring")} 
              className="btn btn-ghost btn-sm"
              style={{ justifyContent: "flex-start" }}
            >
              AI Scoring Model
            </button>
          </div>
        )}
      </div>

      <style>{`
        @media (max-width: 860px) {
          .desktop-nav-links { display: none !important; }
          .mobile-menu-btn { display: inline-flex !important; }
        }
        @media (min-width: 861px) {
          .mobile-menu-btn { display: none !important; }
        }
        @media (max-width: 640px) {
          .hide-on-mobile { display: none !important; }
        }
      `}</style>
    </header>
  );
}
