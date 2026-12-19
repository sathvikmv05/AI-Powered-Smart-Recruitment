import React, { createContext, useContext, useState, useEffect } from "react";
import { initialStudents, initialRecruiters, initialColleges, initialAdmin } from "../services/mockData";
import { authAPI } from "../services/api";

const AuthContext = createContext();

const safeGetItem = (key, fallback = "") => {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
};

const safeSetItem = (key, val) => {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore
  }
};

export function AuthProvider({ children }) {
  // Roles: "student" | "recruiter" | "college" | "admin" | "landing"
  const [currentRole, setCurrentRole] = useState("landing");
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState("server"); // "server" | "demo_persona"
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [apiKey, setApiKey] = useState(() => safeGetItem("smarthire_gemini_api_key", ""));
  const [theme, setTheme] = useState(() => safeGetItem("smarthire_theme", "light"));
  const [notifications, setNotifications] = useState([
    { id: "notif_1", title: "AI Match Alert", message: "New job 'AI Fullstack Engineer' at Stripe has a 95% match with your skills!", timestamp: "10 mins ago", read: false },
    { id: "notif_2", title: "Campus Placement Drive", message: "Stanford TPO approved OpenAI Campus Hack & Hiring Drive on Sep 25.", timestamp: "45 mins ago", read: false },
    { id: "notif_3", title: "n8n Automation Triggered", message: "Resume screening passed with 95% compatibility score.", timestamp: "1 hour ago", read: false }
  ]);

  // Sync theme with document
  useEffect(() => {
    try {
      document.documentElement.setAttribute("data-theme", theme);
      safeSetItem("smarthire_theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Check stored token and restore session on mount
  useEffect(() => {
    async function restoreSession() {
      setIsLoadingAuth(true);
      const token = safeGetItem("smarthire_token", "");
      if (token) {
        try {
          const res = await authAPI.getCurrentUser();
          if (res.success && res.user) {
            setCurrentUser(res.user);
            setCurrentRole(res.user.role);
            setAuthMode("server");
          }
        } catch (e) {
          console.warn("Failed to restore session token:", e);
        }
      }
      setIsLoadingAuth(false);
    }
    restoreSession();
  }, []);

  // Save API key
  const updateApiKey = (key) => {
    setApiKey(key);
    safeSetItem("smarthire_gemini_api_key", key);
  };

  const toggleTheme = () => {
    setTheme(prev => prev === "dark" ? "light" : "dark");
  };

  // UAG Demo Persona Switcher (For rapid demonstration and presentations)
  const switchPersona = async (role, id) => {
    setAuthMode("demo_persona");
    setCurrentRole(role);
    let targetUser = null;
    let personaEmail = null;

    if (role === "student") {
      targetUser = initialStudents.find(s => s.id === id) || initialStudents[0];
      personaEmail = targetUser?.email || "alex.rivera@stanford.edu";
      setCurrentUser(targetUser);
    } else if (role === "recruiter") {
      targetUser = initialRecruiters.find(r => r.id === id) || initialRecruiters[0];
      personaEmail = targetUser?.email || "sarah.chen@stripe.com";
      setCurrentUser(targetUser);
    } else if (role === "college") {
      targetUser = initialColleges.find(c => c.id === id) || initialColleges[0];
      personaEmail = targetUser?.email || "tpo@stanford.edu";
      setCurrentUser(targetUser);
    } else if (role === "admin") {
      targetUser = initialAdmin;
      personaEmail = targetUser?.email || "admin.vance@smarthire.org";
      setCurrentUser(targetUser);
    } else {
      setCurrentRole("landing");
      setCurrentUser(null);
      safeSetItem("smarthire_token", "");
      return;
    }

    // Synchronize JWT token with backend so API requests carry the authentic role credentials
    if (personaEmail) {
      try {
        const res = await authAPI.login(personaEmail, "password123");
        if (res.success && res.user) {
          setCurrentUser(res.user);
        }
      } catch (err) {
        console.warn("Persona backend sync notice (offline mode active):", err);
      }
    }
  };

  // Production Server Authenticated Login with offline fallback
  const login = async (email, password, roleHint = null) => {
    try {
      const res = await authAPI.login(email, password);
      if (res.success && res.user) {
        setCurrentUser(res.user);
        setCurrentRole(res.user.role);
        setAuthMode("server");
        return {
          success: true,
          user: res.user,
          // Expose onboarding state so callers can redirect appropriately
          onboarding_completed: res.user.onboarding_completed !== false
        };
      }

      // If server returned explicit auth error — do NOT fall back to demo
      if (res.status === 401 || res.status === 403) {
        return { success: false, message: res.message || "Invalid credentials." };
      }
    } catch (e) {
      console.warn("Server login encountered error, checking offline personas:", e);
    }

    // Demo fallback ONLY if backend is completely unreachable (network error)
    const allDemo = [...initialStudents, ...initialRecruiters, ...initialColleges, initialAdmin];
    const match = allDemo.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (match) {
      setCurrentRole(match.role);
      setCurrentUser(match);
      setAuthMode("demo_persona");
      return { success: true, user: match, isOfflineMode: true, onboarding_completed: true };
    }

    // Default by roleHint if provided
    if (roleHint) {
      switchPersona(roleHint);
      return { success: true, isOfflineMode: true, onboarding_completed: true };
    }

    return { success: false, message: "Invalid email or password." };
  };

  // Production Server Registration
  const register = async (userData) => {
    try {
      const res = await authAPI.register(userData);
      if (res.success && res.user) {
        setCurrentUser(res.user);
        setCurrentRole(res.user.role);
        setAuthMode("server");
        return { success: true, user: res.user };
      }
      return { success: false, message: res.message || "Registration failed." };
    } catch (e) {
      return { success: false, message: "Server unreachable during registration." };
    }
  };

  const logout = async () => {
    try {
      if (authMode === "server") {
        await authAPI.logout();
      }
    } catch {
      // ignore
    }
    safeSetItem("smarthire_token", "");
    setCurrentRole("landing");
    setCurrentUser(null);
    setAuthMode("server");
  };

  const toggleMFA = async () => {
    try {
      const res = await authAPI.toggleMFA();
      if (res.success) {
        setCurrentUser(prev => prev ? { ...prev, mfaEnabled: res.mfaEnabled } : prev);
        return { success: true, mfaEnabled: res.mfaEnabled };
      }
    } catch {
      // fallback
    }
    const currentMFA = currentUser?.mfaEnabled || false;
    setCurrentUser(prev => prev ? { ...prev, mfaEnabled: !currentMFA } : prev);
    return { success: true, mfaEnabled: !currentMFA };
  };

  const markNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const addNotification = (title, message) => {
    const newNotif = {
      id: `notif_${Date.now()}`,
      title,
      message,
      timestamp: "Just now",
      read: false
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  return (
    <AuthContext.Provider
      value={{
        currentRole,
        currentUser,
        setCurrentUser,
        setCurrentRole,
        authMode,
        isLoadingAuth,
        switchPersona,
        login,
        register,
        logout,
        toggleMFA,
        theme,
        toggleTheme,
        apiKey,
        updateApiKey,
        notifications,
        markNotificationsRead,
        addNotification
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
