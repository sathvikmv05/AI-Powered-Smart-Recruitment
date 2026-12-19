/**
 * Smart Hiring System - API Service Client
 * Connects React frontend components to Flask REST API with token handling and resilient offline fallback.
 */

const getApiBaseUrl = () => {
  const envUrl = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "").trim().replace(/\/$/, "");
  if (!envUrl) return "/api/v1";
  if (envUrl.endsWith("/api/v1")) return envUrl;
  if (envUrl.endsWith("/api")) return `${envUrl}/v1`;
  return `${envUrl}/api/v1`;
};

const API_BASE_URL = getApiBaseUrl();

const safeGetToken = () => {
  try {
    return localStorage.getItem("smarthire_token") || "";
  } catch {
    return "";
  }
};

const safeSetToken = (token) => {
  try {
    if (token) {
      localStorage.setItem("smarthire_token", token);
    } else {
      localStorage.removeItem("smarthire_token");
    }
  } catch {
    // ignore
  }
};

async function apiRequest(endpoint, options = {}) {
  const token = safeGetToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { "Authorization": `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  // If body is FormData (e.g. file upload), remove Content-Type so browser sets boundary
  if (options.body instanceof FormData) {
    delete headers["Content-Type"];
  }

  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        success: false,
        status: response.status,
        message: data.message || data.error || `Request failed with status ${response.status}`,
        data
      };
    }

    return {
      success: true,
      status: response.status,
      ...data
    };
  } catch (error) {
    console.warn(`API call to ${url} failed or offline:`, error);
    return {
      success: false,
      isNetworkError: true,
      message: "Backend server is offline or unreachable."
    };
  }
}

// ── Authentication API ─────────────────────────────────────────────────────────
export const authAPI = {
  login: async (email, password, role = null) => {
    const res = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, ...(role ? { role } : {}) })
    });
    if (res.success && res.token) {
      safeSetToken(res.token);
    }
    return res;
  },

  register: async (userData) => {
    const res = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData)
    });
    if (res.success && res.token) {
      safeSetToken(res.token);
    }
    return res;
  },

  forgotPassword: async (email) => {
    return apiRequest("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email })
    });
  },

  resendVerification: async (email) => {
    return apiRequest("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email })
    });
  },

  getCurrentUser: async () => {
    return apiRequest("/auth/me");
  },

  logout: async () => {
    const res = await apiRequest("/auth/logout", { method: "POST" });
    safeSetToken("");
    return res;
  },

  toggleMFA: async () => {
    return apiRequest("/auth/toggle-mfa", { method: "POST" });
  },

  requestPasswordReset: async (email) => {
    return apiRequest("/auth/reset-password-request", {
      method: "POST",
      body: JSON.stringify({ email })
    });
  },

  resetPassword: async (email, newPassword, token = "") => {
    return apiRequest("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, newPassword, token })
    });
  },

  verifyEmail: async (email, token = "") => {
    return apiRequest("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ email, token })
    });
  }
};

// ── Jobs API ───────────────────────────────────────────────────────────────────
export const jobsAPI = {
  getJobs: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/jobs${query ? `?${query}` : ""}`);
  },

  getJob: async (jobId) => {
    return apiRequest(`/jobs/${jobId}`);
  },

  createJob: async (jobData) => {
    return apiRequest("/jobs", {
      method: "POST",
      body: JSON.stringify(jobData)
    });
  },

  updateJob: async (jobId, jobData) => {
    return apiRequest(`/jobs/${jobId}`, {
      method: "PUT",
      body: JSON.stringify(jobData)
    });
  },

  deleteJob: async (jobId) => {
    return apiRequest(`/jobs/${jobId}`, {
      method: "DELETE"
    });
  },

  generateDescription: async (prompt, roleTitle) => {
    return apiRequest("/jobs/generate-description", {
      method: "POST",
      body: JSON.stringify({ prompt, roleTitle })
    });
  }
};

// ── Applications API ───────────────────────────────────────────────────────────
export const applicationsAPI = {
  getApplications: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/applications${query ? `?${query}` : ""}`);
  },

  applyForJob: async (jobId) => {
    return apiRequest("/applications", {
      method: "POST",
      body: JSON.stringify({ jobId })
    });
  },

  updateStatus: async (applicationId, status, note = "") => {
    return apiRequest(`/applications/${applicationId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, note })
    });
  },

  getFitScore: async (applicationId) => {
    return apiRequest(`/applications/${applicationId}/fit-score`);
  }
};

// ── Resumes API ────────────────────────────────────────────────────────────────
export const resumesAPI = {
  uploadResume: async (file) => {
    const formData = new FormData();
    formData.append("resume", file);
    return apiRequest("/resumes/upload", {
      method: "POST",
      body: formData
    });
  },

  parseText: async (text) => {
    return apiRequest("/resumes/parse-text", {
      method: "POST",
      body: JSON.stringify({ text })
    });
  }
};

// ── Colleges API ───────────────────────────────────────────────────────────────
export const collegesAPI = {
  getStudents: async (collegeId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/colleges/${collegeId}/students${query ? `?${query}` : ""}`);
  },

  toggleEligibility: async (studentId) => {
    return apiRequest(`/colleges/students/${studentId}/eligibility`, {
      method: "PATCH"
    });
  },

  updatePlacementStatus: async (studentId, status, placedCompany = null) => {
    return apiRequest(`/colleges/students/${studentId}/placement-status`, {
      method: "PATCH",
      body: JSON.stringify({ status, placedCompany })
    });
  },

  getDrives: async (collegeId) => {
    return apiRequest(`/colleges/${collegeId}/drives`);
  },

  createDrive: async (collegeId, driveData) => {
    return apiRequest(`/colleges/${collegeId}/drives`, {
      method: "POST",
      body: JSON.stringify(driveData)
    });
  },

  approvePartner: async (recruiterId) => {
    return apiRequest(`/colleges/partners/${recruiterId}/approve`, {
      method: "POST"
    });
  },

  getAnalytics: async (collegeId) => {
    return apiRequest(`/colleges/${collegeId}/analytics`);
  },

  getSkillGaps: async (collegeId, department = "All") => {
    return apiRequest(`/colleges/${collegeId}/skill-gaps?department=${encodeURIComponent(department)}`);
  },

  exportPlacementReport: async (collegeId) => {
    return apiRequest(`/colleges/${collegeId}/reports/export`);
  }
};

// ── Recruiters API ─────────────────────────────────────────────────────────────
export const recruitersAPI = {
  getPipeline: async (recruiterId) => {
    return apiRequest(`/recruiters/${recruiterId}/pipeline`);
  },

  bulkScreen: async (jobId, threshold, targetStage = "Shortlisted") => {
    return apiRequest("/recruiters/bulk-screen", {
      method: "POST",
      body: JSON.stringify({ jobId, threshold, targetStage })
    });
  },

  scheduleInterview: async (interviewData) => {
    return apiRequest("/recruiters/interviews", {
      method: "POST",
      body: JSON.stringify(interviewData)
    });
  },

  getInterviews: async (recruiterId) => {
    return apiRequest(`/recruiters/${recruiterId}/interviews`);
  },

  getCandidateDossier: async (studentId, jobId = "") => {
    return apiRequest(`/recruiters/candidate/${studentId}${jobId ? `?jobId=${jobId}` : ""}`);
  },

  provideFeedback: async (feedbackData) => {
    return apiRequest("/recruiters/feedback", {
      method: "POST",
      body: JSON.stringify(feedbackData)
    });
  },

  // Email Communication Endpoints
  getEmailConfigStatus: async () => {
    return apiRequest("/recruiters/emails/config-status");
  },

  sendEmails: async (payload) => {
    return apiRequest("/recruiters/emails/send", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  getEmailBatchStatus: async (batchId) => {
    return apiRequest(`/recruiters/emails/batch/${batchId}`);
  },

  getEmailHistory: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/recruiters/emails/history${query ? `?${query}` : ""}`);
  },

  getEmailDetail: async (emailId) => {
    return apiRequest(`/recruiters/emails/${emailId}`);
  },

  retryEmail: async (emailId) => {
    return apiRequest(`/recruiters/emails/${emailId}/retry`, {
      method: "POST"
    });
  },

  sendTestEmail: async (testData) => {
    return apiRequest("/recruiters/emails/test", {
      method: "POST",
      body: JSON.stringify(testData)
    });
  },

  getEmailTemplates: async () => {
    return apiRequest("/recruiters/email-templates");
  },

  createEmailTemplate: async (templateData) => {
    return apiRequest("/recruiters/email-templates", {
      method: "POST",
      body: JSON.stringify(templateData)
    });
  },

  updateEmailTemplate: async (templateId, templateData) => {
    return apiRequest(`/recruiters/email-templates/${templateId}`, {
      method: "PUT",
      body: JSON.stringify(templateData)
    });
  },

  deleteEmailTemplate: async (templateId) => {
    return apiRequest(`/recruiters/email-templates/${templateId}`, {
      method: "DELETE"
    });
  }
};

// ── Admin API ──────────────────────────────────────────────────────────────────
export const adminAPI = {
  getStats: async () => {
    return apiRequest("/admin/stats");
  },

  getUsers: async (role = "all") => {
    return apiRequest(`/admin/users?role=${role}`);
  },

  toggleUserStatus: async (userId, updates) => {
    return apiRequest(`/admin/users/${userId}/status`, {
      method: "PATCH",
      body: JSON.stringify(updates)
    });
  },

  approveUser: async (userId) => {
    return apiRequest(`/admin/users/${userId}/approve`, {
      method: "POST"
    });
  },

  rejectUser: async (userId, reason) => {
    return apiRequest(`/admin/users/${userId}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason })
    });
  },

  getScoringWeights: async () => {
    return apiRequest("/admin/scoring-weights");
  },

  updateScoringWeights: async (weights) => {
    return apiRequest("/admin/scoring-weights", {
      method: "PUT",
      body: JSON.stringify(weights)
    });
  },

  getAuditLogs: async (limit = 50) => {
    return apiRequest(`/admin/audit-logs?limit=${limit}`);
  },

  getHealth: async () => {
    return apiRequest("/admin/health");
  }
};

// ── Webhooks & Automation API ──────────────────────────────────────────────────
export const webhooksAPI = {
  triggerWorkflow: async (workflowId, payload = {}) => {
    return apiRequest("/webhooks/n8n/trigger", {
      method: "POST",
      body: JSON.stringify({ workflowId, payload })
    });
  },

  getLogs: async (limit = 20) => {
    return apiRequest(`/webhooks/n8n/logs?limit=${limit}`);
  }
};

// ── Student Profile & Onboarding API ───────────────────────────────────────────
export const studentAPI = {
  // Get authenticated student's own profile (never accepts external user ID)
  getProfile: async () => {
    return apiRequest("/student/profile");
  },

  // Update authenticated student's own profile
  updateProfile: async (profileData) => {
    return apiRequest("/student/profile", {
      method: "PUT",
      body: JSON.stringify(profileData)
    });
  },

  // Check if the authenticated student has completed onboarding
  getOnboardingStatus: async () => {
    return apiRequest("/student/onboarding/status");
  },

  // Save complete multi-step onboarding data
  completeOnboarding: async (onboardingData) => {
    return apiRequest("/student/onboarding", {
      method: "POST",
      body: JSON.stringify(onboardingData)
    });
  },

  // Get AI-powered personalized job recommendations based on student's actual skill profile
  getRecommendations: async () => {
    return apiRequest("/student/recommendations");
  },

  // Get authenticated student's own applications
  getApplications: async () => {
    return apiRequest("/student/applications");
  },

  // Get authenticated student's own interview schedule
  getInterviews: async () => {
    return apiRequest("/student/interviews");
  },

  // Get authenticated student's own notifications
  getNotifications: async () => {
    return apiRequest("/notifications");
  },

  // Recruiter communication history & reporting
  getReceivedEmails: async () => {
    return apiRequest("/student/emails");
  },

  markEmailAsRead: async (emailId) => {
    return apiRequest(`/student/emails/${emailId}/read`, {
      method: "PUT"
    });
  },

  optOutRecruiter: async (payload) => {
    return apiRequest("/student/communication/opt-out", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  reportCommunication: async (payload) => {
    return apiRequest("/student/communication/report", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  getFeedback: async () => {
    return apiRequest("/student/feedback");
  }
};

// ── Notifications & Email API ────────────────────────────────────────────────
export const notificationsAPI = {
  // Get notifications for authenticated user
  getNotifications: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/notifications${query ? `?${query}` : ""}`);
  },

  // Get unread notification count
  getUnreadCount: async () => {
    return apiRequest("/notifications/unread-count");
  },

  // Mark single notification as read
  markAsRead: async (notificationId) => {
    return apiRequest(`/notifications/${notificationId}/read`, {
      method: "PUT"
    });
  },

  // Mark all notifications as read
  markAllAsRead: async () => {
    return apiRequest("/notifications/read-all", {
      method: "PUT"
    });
  },

  // Delete notification
  deleteNotification: async (notificationId) => {
    return apiRequest(`/notifications/${notificationId}`, {
      method: "DELETE"
    });
  },

  // Get user's email notification preferences
  getPreferences: async () => {
    return apiRequest("/notifications/preferences");
  },

  // Update user's email notification preferences
  updatePreferences: async (preferences) => {
    return apiRequest("/notifications/preferences", {
      method: "PUT",
      body: JSON.stringify({ preferences })
    });
  },

  // Get email configuration status
  getConfigStatus: async () => {
    return apiRequest("/notifications/config-status");
  },

  // Dispatch a test verification email (Resend / SMTP)
  sendTestEmail: async (email, name = "") => {
    return apiRequest("/notifications/test-email", {
      method: "POST",
      body: JSON.stringify({ email, name })
    });
  },

  // Get email delivery logs (admin only)
  getEmailLogs: async (limit = 50) => {
    return apiRequest(`/notifications/logs?limit=${limit}`);
  }
};

// ── GitHub Project Verification API ──────────────────────────────────────────
export const githubAPI = {
  connect: async (username, token = "") => {
    return apiRequest("/github/connect", {
      method: "POST",
      body: JSON.stringify({ username, token })
    });
  },

  getConnection: async (studentId = "") => {
    return apiRequest(`/github/connection${studentId ? `?studentId=${studentId}` : ""}`);
  },

  getRepositories: async (username = "") => {
    return apiRequest(`/github/repositories${username ? `?username=${username}` : ""}`);
  },

  analyzeRepository: async (repoName, owner = "", candidateNotes = "") => {
    return apiRequest("/github/analyze", {
      method: "POST",
      body: JSON.stringify({ repoName, owner, candidateNotes })
    });
  },

  getEvidence: async (studentId = "") => {
    return apiRequest(`/github/evidence${studentId ? `?studentId=${studentId}` : ""}`);
  },

  deleteEvidence: async (evidenceId) => {
    return apiRequest(`/github/evidence/${evidenceId}`, {
      method: "DELETE"
    });
  }
};

// ── Career Readiness & Learning Roadmap API ──────────────────────────────────
export const readinessAPI = {
  getRoles: async () => {
    return apiRequest("/readiness/roles");
  },

  getReadiness: async (studentId = "") => {
    return apiRequest(`/readiness${studentId ? `?studentId=${studentId}` : ""}`);
  },

  evaluate: async (targetRole = "") => {
    return apiRequest("/readiness/evaluate", {
      method: "POST",
      body: JSON.stringify({ targetRole })
    });
  },

  getHistory: async (studentId = "") => {
    return apiRequest(`/readiness/history${studentId ? `?studentId=${studentId}` : ""}`);
  }
};

export const roadmapAPI = {
  getRoadmap: async (studentId = "") => {
    return apiRequest(`/roadmap${studentId ? `?studentId=${studentId}` : ""}`);
  },

  generate: async (targetRole = "") => {
    return apiRequest("/roadmap/generate", {
      method: "POST",
      body: JSON.stringify({ targetRole })
    });
  },

  updateProgress: async (moduleId, completed = true) => {
    return apiRequest("/roadmap/progress", {
      method: "PUT",
      body: JSON.stringify({ moduleId, completed })
    });
  }
};

// ── Coding & Practical Assessment Sandbox API ────────────────────────────────
export const assessmentsAPI = {
  getProblems: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiRequest(`/assessments/problems${q ? `?${q}` : ""}`);
  },

  getProblem: async (problemId) => {
    return apiRequest(`/assessments/problems/${problemId}`);
  },

  runCode: async (problemId, language, sourceCode) => {
    return apiRequest("/assessments/run", {
      method: "POST",
      body: JSON.stringify({ problemId, language, sourceCode })
    });
  },

  submitSolution: async (problemId, language, sourceCode) => {
    return apiRequest("/assessments/submit", {
      method: "POST",
      body: JSON.stringify({ problemId, language, sourceCode })
    });
  },

  getResults: async (studentId = "") => {
    return apiRequest(`/assessments/results${studentId ? `?studentId=${studentId}` : ""}`);
  }
};

// ── AI Mock Interview Simulator API ──────────────────────────────────────────
export const interviewsAPI = {
  getCategories: async () => {
    return apiRequest("/interviews/categories");
  },

  startInterview: async (category, targetRole = "") => {
    return apiRequest("/interviews/start", {
      method: "POST",
      body: JSON.stringify({ category, targetRole })
    });
  },

  submitAnswer: async (sessionId, question, answer, category = "", targetRole = "") => {
    return apiRequest("/interviews/answer", {
      method: "POST",
      body: JSON.stringify({ sessionId, question, answer, category, targetRole })
    });
  },

  completeInterview: async (sessionId, category, targetRole, answers) => {
    return apiRequest("/interviews/complete", {
      method: "POST",
      body: JSON.stringify({ sessionId, category, targetRole, answers })
    });
  },

  getHistory: async (studentId = "") => {
    return apiRequest(`/interviews/history${studentId ? `?studentId=${studentId}` : ""}`);
  }
};



