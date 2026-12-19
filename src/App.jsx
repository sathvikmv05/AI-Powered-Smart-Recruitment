import React, { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { JobProvider } from "./context/JobContext";
import { AutomationProvider } from "./context/AutomationContext";
import { ToastProvider } from "./context/ToastContext";
import { Navbar } from "./components/common/Navbar";
import { RoleSwitcherBar } from "./components/common/RoleSwitcherBar";

import { ApiKeyModal } from "./components/common/ApiKeyModal";
import { UAGAuthModal } from "./components/uag/UAGAuthModal";
import { DemoGuideModal } from "./components/common/DemoGuideModal";
import { LandingView } from "./views/LandingView";
import { StudentLoginView } from "./views/StudentLoginView";
import { RolePortalAuthView } from "./views/RolePortalAuthView";
import { StudentView } from "./views/StudentView";
import { OnboardingView } from "./views/OnboardingView";
import { CollegeView } from "./views/CollegeView";
import { RecruiterView } from "./views/RecruiterView";
import { AdminView } from "./views/AdminView";

function MainContent() {
  const { currentRole, currentUser, authMode } = useAuth();
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isUAGModalOpen, setIsUAGModalOpen] = useState(false);
  const [isDemoGuideOpen, setIsDemoGuideOpen] = useState(false);
  // Internal nav state for pages that sit "between" landing and a role dashboard
  const [innerPage, setInnerPage] = useState(null); // null | "portals" | "studentLogin" | { page: "portals", selectedRole }

  // Reset innerPage whenever the main role changes
  const handleNavigate = (page) => setInnerPage(page);
  const handleNavigateBack = () => setInnerPage(null);

  // If user switches to a real role via persona switcher, clear innerPage
  React.useEffect(() => {
    if (currentRole !== "landing") setInnerPage(null);
  }, [currentRole]);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>

      {/* Presentation Persona Sandbox Bar */}
      <RoleSwitcherBar />

      {/* Main Navbar */}
      <Navbar
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onOpenUAGModal={() => setInnerPage("portals")}
        onOpenPortals={() => setInnerPage("portals")}
        onOpenDemoGuide={() => setIsDemoGuideOpen(true)}
      />

      {/* Main Viewport */}
      <main className="app-container" style={{ flex: 1, width: "100%" }}>
        {/* ── Landing (home) ── */}
        {currentRole === "landing" && !innerPage && (
          <LandingView
            onOpenUAGModal={() => setInnerPage("portals")}
            onNavigate={handleNavigate}
          />
        )}

        {/* ── Multi-Role Selection & Authentication Portal ── */}
        {currentRole === "landing" && (innerPage === "portals" || (typeof innerPage === "object" && innerPage?.page === "portals")) && (
          <RolePortalAuthView
            initialRole={typeof innerPage === "object" ? innerPage.selectedRole : null}
            onNavigateBack={handleNavigateBack}
          />
        )}

        {/* ── Student Login + Job Discovery Page ── */}
        {currentRole === "landing" && innerPage === "studentLogin" && (
          <StudentLoginView onNavigateBack={handleNavigateBack} />
        )}

        {/* ── Authenticated Role Dashboards ── */}
        {currentRole === "student" && (() => {
          // Demo persona users skip onboarding (they already have full profiles)
          const isDemoPersona = authMode === "demo_persona";
          const needsOnboarding = !isDemoPersona && currentUser?.onboarding_completed === false;
          return needsOnboarding ? <OnboardingView /> : <StudentView />;
        })()}
        {currentRole === "college"   && <CollegeView />}
        {currentRole === "recruiter" && <RecruiterView />}
        {currentRole === "admin"     && <AdminView />}
      </main>

      {/* Professional SaaS Product Footer */}
      <footer style={{
        marginTop: "auto",
        borderTop: "1px solid var(--border-neutral)",
        background: "var(--bg-secondary)",
        padding: "3rem 1.5rem 2rem",
        fontSize: "0.85rem",
        color: "var(--text-secondary)"
      }}>
        <div className="app-container" style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "2rem"
          }}>
            {/* Column 1: Brand */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "6px",
                  background: "var(--accent-primary)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: "0.85rem"
                }}>
                  SH
                </div>
                <span style={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--text-primary)" }}>Smart Hiring</span>
              </div>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.6, maxWidth: "280px" }}>
                AI-powered recruitment and placement platform connecting students, college placement cells, enterprise recruiters, and administrators.
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.78rem", color: "var(--accent-success)" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--accent-success)", display: "inline-block" }}></span>
                <span>System Operational • REST API & AI Engine Active</span>
              </div>
            </div>

            {/* Column 2: Portals */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-primary)", marginBottom: "0.25rem" }}>Four Role Portals</div>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Student Career Workspace</span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>College & Placement Cell (TPO)</span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Recruiter ATS & Pipeline</span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Super Administrator Console</span>
            </div>

            {/* Column 3: Platform Architecture */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-primary)", marginBottom: "0.25rem" }}>Core Technology</div>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>60/25/15 AI Explainable Scoring</span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>n8n Webhook Recruitment Automation</span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>pdfplumber Resume Extraction</span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>JWT & RBAC Security Layer</span>
            </div>

            {/* Column 4: Access & Support */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-primary)", marginBottom: "0.25rem" }}>Verification & Governance</div>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Institutional GPA Clearance</span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Visiting Recruiter Verification</span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Campus Drive Coordination</span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Immutable Audit Trail Logging</span>
            </div>
          </div>

          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1rem",
            paddingTop: "1.5rem",
            borderTop: "1px solid var(--border-neutral)",
            fontSize: "0.78rem",
            color: "var(--text-muted)"
          }}>
            <span>© 2026 Smart Hiring System. Production-Grade Recruitment Platform.</span>
            <div style={{ display: "flex", gap: "1.5rem" }}>
              <span>Privacy & Data Protection</span>
              <span>Explainable AI Principles</span>
              <span>Terms of Placement</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
      />
      <UAGAuthModal
        isOpen={isUAGModalOpen}
        onClose={() => setIsUAGModalOpen(false)}
      />
      <DemoGuideModal
        isOpen={isDemoGuideOpen}
        onClose={() => setIsDemoGuideOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <JobProvider>
        <AutomationProvider>
          <ToastProvider>
            <MainContent />
          </ToastProvider>
        </AutomationProvider>
      </JobProvider>
    </AuthProvider>
  );
}
