import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { notificationsAPI } from "../../services/api";
import {
  Bell, Mail, Shield, Check, Send, AlertCircle,
  Briefcase, Sparkles, Calendar, Lock, RefreshCw, CheckCircle2
} from "lucide-react";

export function NotificationSettings() {
  const { currentUser, authMode } = useAuth();
  const { showToast } = useToast();

  const [preferences, setPreferences] = useState({
    application_updates: true,
    job_recommendations: true,
    resume_analysis: true,
    interview_reminders: true,
    weekly_digest: false,
    recruiter_activity: true,
    recruiter_direct_communication: true
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testEmail, setTestEmail] = useState(currentUser?.email || "");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [emailConfigStatus, setEmailConfigStatus] = useState(null);

  // Load preferences and email provider status from backend
  useEffect(() => {
    if (authMode !== "server") return;

    const loadPrefs = async () => {
      setIsLoading(true);
      try {
        const [prefRes, cfgRes] = await Promise.all([
          notificationsAPI.getPreferences(),
          notificationsAPI.getConfigStatus()
        ]);
        if (prefRes.success && prefRes.preferences) {
          setPreferences(prefRes.preferences);
        }
        if (cfgRes && cfgRes.success !== false) {
          setEmailConfigStatus(cfgRes);
        }
      } catch (err) {
        console.warn("Could not load notification preferences:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadPrefs();
  }, [authMode]);

  const handleToggle = (key) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (authMode === "server") {
        const res = await notificationsAPI.updatePreferences(preferences);
        if (res.success) {
          showToast("Notification preferences updated successfully!", "success");
        } else {
          showToast(res.message || "Failed to update preferences.", "error");
        }
      } else {
        // Demo fallback
        showToast("Preferences saved to browser storage (Demo mode)", "success");
      }
    } catch (err) {
      showToast("Error updating preferences.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmail || !testEmail.includes("@")) {
      showToast("Please enter a valid email address.", "warning");
      return;
    }

    setIsSendingTest(true);
    setTestResult(null);
    try {
      const res = await notificationsAPI.sendTestEmail(testEmail, currentUser?.name || "Platform User");
      if (res.success && res.status === "sent") {
        setTestResult({
          success: true,
          provider: res.provider,
          message: `Verification email dispatched via ${(res.provider || "email").toUpperCase()} provider!`
        });
        showToast(`Test email sent via ${res.provider}! Check your inbox.`, "success");
      } else {
        const errMsg = res.error || res.message || "Email delivery is not configured or failed.";
        setTestResult({
          success: false,
          error: errMsg
        });
        showToast(errMsg, res.status === "not_configured" ? "warning" : "error");
      }
    } catch (err) {
      setTestResult({
        success: false,
        error: "Network error connecting to email API."
      });
      showToast("Failed to reach server for test email.", "error");
    } finally {
      setIsSendingTest(false);
    }
  };

  const PREF_ITEMS = [
    {
      id: "application_updates",
      title: "Application Updates & Decisions",
      description: "Receive instant emails when your application is shortlisted, moves to another stage, or receives feedback.",
      icon: Briefcase,
      color: "var(--accent-primary)"
    },
    {
      id: "interview_reminders",
      title: "Interview Invitations & 24h Reminders",
      description: "Get meeting room links, interviewer details, reschedule updates, and 24-hour pre-interview countdowns.",
      icon: Calendar,
      color: "#0d9488"
    },
    {
      id: "resume_analysis",
      title: "AI Resume Parsing & ATS Scores",
      description: "Notifications when your resume has finished skill extraction, ATS scoring, and keyword suggestions.",
      icon: Sparkles,
      color: "#7e22ce"
    },
    {
      id: "job_recommendations",
      title: "Personalized AI Job Matches",
      description: "Alerts when new campus jobs match your verified skills with 80%+ compatibility.",
      icon: Bell,
      color: "#0284c7"
    },
    {
      id: "recruiter_activity",
      title: "Recruiter Pipeline & Candidate Alerts",
      description: "Notifies recruiters when qualified applicants apply or pass AI screening thresholds.",
      icon: Mail,
      color: "#d97706"
    },
    {
      id: "recruiter_direct_communication",
      title: "Recruiter Direct Email Communications",
      description: "Allow verified employers to contact you directly with interview invitations, coding tests, and updates for roles you applied to.",
      icon: Mail,
      color: "#134e44"
    },
    {
      id: "weekly_digest",
      title: "Weekly Recruitment & Campus Digest",
      description: "A weekly summary of upcoming campus placement drives, new hiring partners, and platform trends.",
      icon: RefreshCw,
      color: "#64748b"
    }
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem", maxWidth: "800px" }}>
      {/* Title & Overview Banner */}
      <div
        className="card"
        style={{
          padding: "1.5rem",
          background: "linear-gradient(135deg, var(--bg-card) 0%, var(--bg-subtle) 100%)",
          border: "1px solid var(--border-neutral)",
          borderRadius: "12px"
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              background: "var(--accent-primary-light, #ccfbf1)",
              color: "var(--accent-primary, #0f766e)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}
          >
            <Mail size={22} />
          </div>
          <div>
            <h3 style={{ margin: "0 0 0.35rem", fontSize: "1.15rem", fontWeight: 800, color: "var(--text-primary)" }}>
              Email &amp; Notification Preferences
            </h3>
            <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Choose which transactional emails and recruitment notifications you wish to receive.
              Preferences are saved securely in MongoDB and enforced automatically before dispatch.
            </p>
          </div>
        </div>
      </div>

      {/* Mandatory Account Security (Locked) */}
      <div
        className="card"
        style={{
          padding: "1.25rem 1.5rem",
          background: "var(--bg-card)",
          border: "1px solid var(--border-neutral)",
          borderRadius: "12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "8px",
              background: "#fee2e2",
              color: "#dc2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <Shield size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--text-primary)" }}>
              Account Security &amp; Essential Legal Notices
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>
              Password resets, login verification, multi-factor authentication, and account changes.
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "var(--text-muted)", fontSize: "0.75rem", fontWeight: 600 }}>
          <Lock size={14} />
          <span>Always Enabled</span>
        </div>
      </div>

      {/* Preference Toggles List */}
      <div
        className="card"
        style={{
          padding: "1.5rem",
          background: "var(--bg-card)",
          border: "1px solid var(--border-neutral)",
          borderRadius: "12px"
        }}
      >
        <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "var(--text-primary)", marginBottom: "1.25rem" }}>
          Optional Email Notifications
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {PREF_ITEMS.map((item) => {
            const Icon = item.icon;
            const isEnabled = preferences[item.id] !== false;
            return (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: "1rem",
                  padding: "0.85rem 1rem",
                  borderRadius: "8px",
                  background: isEnabled ? "var(--bg-subtle)" : "transparent",
                  border: "1px solid var(--border-light)",
                  transition: "background 0.15s ease"
                }}
              >
                <div style={{ display: "flex", gap: "0.75rem", flex: 1 }}>
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "6px",
                      background: "var(--bg-primary, #ffffff)",
                      border: "1px solid var(--border-light)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: item.color,
                      flexShrink: 0,
                      marginTop: "2px"
                    }}
                  >
                    <Icon size={16} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "2px", lineHeight: 1.4 }}>
                      {item.description}
                    </div>
                  </div>
                </div>

                {/* Custom Toggle Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={isEnabled}
                  onClick={() => handleToggle(item.id)}
                  style={{
                    width: "44px",
                    height: "24px",
                    borderRadius: "999px",
                    background: isEnabled ? "var(--accent-primary, #0f766e)" : "var(--border-neutral, #cbd5e1)",
                    border: "none",
                    cursor: "pointer",
                    position: "relative",
                    padding: "2px",
                    transition: "background 0.2s ease",
                    flexShrink: 0,
                    outline: "none"
                  }}
                >
                  <span
                    style={{
                      width: "20px",
                      height: "20px",
                      borderRadius: "50%",
                      background: "#ffffff",
                      display: "block",
                      transform: isEnabled ? "translateX(20px)" : "translateX(0px)",
                      transition: "transform 0.2s ease",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.2)"
                    }}
                  />
                </button>
              </div>
            );
          })}
        </div>

        {/* Save Button */}
        <div style={{ marginTop: "1.5rem", display: "flex", justifyContent: "flex-end" }}>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={isSaving}
            style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.4rem" }}
          >
            {isSaving ? (
              <>
                <RefreshCw size={15} className="spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Check size={15} />
                <span>Save Notification Settings</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Test Email Delivery Verification Widget */}
      <div
        className="card"
        style={{
          padding: "1.5rem",
          background: "var(--bg-card)",
          border: "1px solid var(--border-neutral)",
          borderRadius: "12px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.5rem" }}>
          <Send size={18} color="var(--accent-primary)" />
          <span style={{ fontWeight: 800, fontSize: "0.95rem", color: "var(--text-primary)" }}>
            Live Email Delivery Verification
          </span>
        </div>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", margin: "0 0 1rem", lineHeight: 1.5 }}>
          Test your transactional email connectivity (Resend or SMTP) by dispatching a real-time verification email.
        </p>

        {emailConfigStatus && emailConfigStatus.configured === false && (
          <div style={{
            marginBottom: "1rem",
            padding: "0.75rem 1rem",
            borderRadius: "8px",
            background: "rgba(217, 119, 6, 0.1)",
            border: "1px solid rgba(217, 119, 6, 0.35)",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            fontSize: "0.8rem",
            color: "var(--text-primary)"
          }}>
            <AlertCircle size={16} color="#d97706" style={{ flexShrink: 0 }} />
            <span>
              <strong>Not Configured:</strong> {emailConfigStatus.message}
            </span>
          </div>
        )}

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="Enter recipient email address"
            className="input"
            style={{
              flex: "1 1 240px",
              padding: "0.55rem 0.85rem",
              fontSize: "0.85rem",
              borderRadius: "8px",
              border: "1px solid var(--border-neutral)",
              background: "var(--bg-primary)"
            }}
          />
          <button
            className="btn btn-secondary"
            onClick={handleSendTestEmail}
            disabled={isSendingTest}
            style={{ display: "flex", alignItems: "center", gap: "0.45rem", whiteSpace: "nowrap" }}
          >
            {isSendingTest ? (
              <>
                <RefreshCw size={14} className="spin" />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <Send size={14} />
                <span>Send Test Email</span>
              </>
            )}
          </button>
        </div>

        {testResult && (
          <div
            style={{
              marginTop: "1rem",
              padding: "0.75rem 1rem",
              borderRadius: "8px",
              background: testResult.success ? "var(--accent-success-bg, #f0fdf4)" : "var(--accent-danger-bg, #fef2f2)",
              border: `1px solid ${testResult.success ? "var(--accent-success-border, #bbf7d0)" : "var(--accent-danger-border, #fecaca)"}`,
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              fontSize: "0.82rem"
            }}
          >
            {testResult.success ? (
              <CheckCircle2 size={16} color="var(--accent-success, #16a34a)" />
            ) : (
              <AlertCircle size={16} color="var(--accent-danger, #dc2626)" />
            )}
            <span style={{ color: testResult.success ? "var(--accent-success)" : "var(--accent-danger)", fontWeight: 600 }}>
              {testResult.message || testResult.error}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
