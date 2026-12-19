import React, { createContext, useContext, useState, useEffect } from "react";
import { initialJobs, initialApplications, initialStudents, initialColleges, initialCampusDrives, initialRecruiters } from "../services/mockData";
import { calculateJobMatch } from "../services/aiEngine";
import { jobsAPI, applicationsAPI, collegesAPI, recruitersAPI } from "../services/api";
import confetti from "canvas-confetti";

const JobContext = createContext();

export function JobProvider({ children }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [applications, setApplications] = useState(initialApplications);
  const [students, setStudents] = useState(initialStudents);
  const [colleges, setColleges] = useState(initialColleges);
  const [recruiters, setRecruiters] = useState(initialRecruiters);
  const [campusDrives, setCampusDrives] = useState(initialCampusDrives);
  const [savedJobIds, setSavedJobIds] = useState(["job_1"]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSkillFilter, setSelectedSkillFilter] = useState("all");
  const [minMatchFilter, setMinMatchFilter] = useState(0);

  // Sync with live Flask + MongoDB backend on mount
  useEffect(() => {
    async function syncWithBackend() {
      try {
        const [jobsRes, appsRes] = await Promise.all([
          jobsAPI.getJobs(),
          applicationsAPI.getApplications()
        ]);
        if (jobsRes.success && Array.isArray(jobsRes.jobs) && jobsRes.jobs.length > 0) {
          setJobs(jobsRes.jobs);
        }
        if (appsRes.success && Array.isArray(appsRes.applications) && appsRes.applications.length > 0) {
          setApplications(appsRes.applications);
        }
      } catch (e) {
        console.warn("Backend sync fallback to demo datasets:", e);
      }
    }
    syncWithBackend();
  }, []);

  // Toggle bookmark / saved job
  const toggleSaveJob = (jobId) => {
    setSavedJobIds(prev => 
      prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId]
    );
  };

  // 1-Click Apply for Job
  const applyForJob = async (job, student) => {
    if (!job || !student) return { success: false, message: "Missing job or candidate profile" };

    // Check if student's eligibility is cleared by college
    if (student.eligibilityCleared === false) {
      return { success: false, message: "Your placement eligibility is currently on hold by your College Placement Cell." };
    }

    // Check if already applied
    const sid = student.id || student._id;
    const jid = job.id || job._id;
    const existing = applications.find(a => 
      ((a.jobId === jid || String(a.jobId) === String(jid)) || (job.id && a.jobId === job.id) || (job._id && a.jobId === job._id)) &&
      ((a.studentId === sid || String(a.studentId) === String(sid)) || (student.id && a.studentId === student.id) || (student._id && a.studentId === student._id) || (student.email && a.studentEmail === student.email))
    );
    if (existing) {
      return { success: false, message: "You have already applied for this position." };
    }

    // Try backend API first
    try {
      const apiRes = await applicationsAPI.applyForJob(job.id || job._id);
      if (apiRes.success && apiRes.application) {
        setApplications(prev => [apiRes.application, ...prev]);
        setJobs(prev => prev.map(j => (j.id === job.id || j._id === job.id || j.id === job._id || j._id === job._id) ? { ...j, applicantsCount: (j.applicantsCount || 0) + 1 } : j));
        
        try {
          confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        } catch {
          // ignore
        }
        return { success: true, application: apiRes.application };
      }
      if (apiRes.status === 409) {
        return { success: false, message: "You have already applied for this position." };
      }
      if (apiRes.status === 403) {
        return { success: false, message: apiRes.message || "Your placement eligibility is currently on hold." };
      }
    } catch {
      // fallback to optimistic local handling
    }

    const matchAnalysis = calculateJobMatch(student.skills, job, student.resumeScore);

    const newApp = {
      id: `app_${Date.now()}`,
      jobId: job.id || job._id,
      jobTitle: job.title,
      company: job.company,
      studentId: student.id || student._id,
      studentName: student.name,
      studentEmail: student.email,
      studentAvatar: student.avatar,
      collegeId: student.collegeId || "col_1",
      collegeName: student.collegeName || "University",
      appliedDate: new Date().toISOString().split("T")[0],
      matchScore: matchAnalysis.score,
      matchBreakdown: {
        essentialMatched: matchAnalysis.essentialMatched,
        essentialMissing: matchAnalysis.essentialMissing,
        secondaryMatched: matchAnalysis.secondaryMatched,
        secondaryMissing: matchAnalysis.secondaryMissing
      },
      status: matchAnalysis.passedThreshold ? "AI Screened" : "Applied",
      stageHistory: [
        {
          stage: "Applied",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          note: `Application submitted via ${student.collegeName || "Campus"} UAG Gateway`
        },
        ...(matchAnalysis.passedThreshold ? [{
          stage: "AI Screened",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          note: `n8n AI Screening passed with match score ${matchAnalysis.score}% (Threshold: ${job.screeningThreshold || 75}%)`
        }] : [])
      ],
      aiSummary: matchAnalysis.summary
    };

    setApplications(prev => [newApp, ...prev]);
    setJobs(prev => prev.map(j => j.id === job.id ? { ...j, applicantsCount: (j.applicantsCount || 0) + 1 } : j));

    try {
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    } catch {
      // ignore
    }

    return { success: true, application: newApp };
  };

  // Update application status (Recruiter & ATS action)
  const updateApplicationStatus = async (appId, newStatus, note = "") => {
    // Attempt backend update
    try {
      await applicationsAPI.updateStatus(appId, newStatus, note);
    } catch {
      // ignore
    }

    setApplications(prev => prev.map(app => {
      if (app.id === appId || app._id === appId) {
        const updatedHistory = [
          ...app.stageHistory,
          {
            stage: newStatus,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            note: note || `Status updated to ${newStatus}`
          }
        ];
        return {
          ...app,
          status: newStatus,
          stageHistory: updatedHistory
        };
      }
      return app;
    }));

    // If candidate offered, update student placement status
    if (newStatus === "Offered") {
      const targetApp = applications.find(a => a.id === appId || a._id === appId);
      if (targetApp) {
        setStudents(prev => prev.map(s => 
          (s.id === targetApp.studentId || s._id === targetApp.studentId) ? { ...s, placementStatus: "Placed", placedCompany: `${targetApp.company}` } : s
        ));
      }
    }
  };

  // College TPO: Toggle Student Eligibility
  const toggleStudentEligibility = async (studentId) => {
    try {
      await collegesAPI.toggleEligibility(studentId);
    } catch {
      // ignore
    }

    setStudents(prev => prev.map(s => {
      if (s.id === studentId || s._id === studentId) {
        const nextStatus = !s.eligibilityCleared;
        return {
          ...s,
          eligibilityCleared: nextStatus,
          placementStatus: nextStatus ? "Eligible" : "On Hold"
        };
      }
      return s;
    }));
  };

  // College TPO: Update Placement Status
  const updateStudentPlacementStatus = async (studentId, status, company = null) => {
    try {
      await collegesAPI.updatePlacementStatus(studentId, status, company);
    } catch {
      // ignore
    }

    setStudents(prev => prev.map(s => {
      if (s.id === studentId || s._id === studentId) {
        return {
          ...s,
          placementStatus: status,
          placedCompany: company || s.placedCompany
        };
      }
      return s;
    }));
  };

  // College TPO: Approve Recruiter Partner
  const approveRecruiterPartner = async (recruiterId, collegeId) => {
    try {
      await collegesAPI.approvePartner(recruiterId);
    } catch {
      // ignore
    }

    setRecruiters(prev => prev.map(r => {
      if (r.id === recruiterId || r._id === recruiterId) {
        const updatedPartnerships = r.collegePartnerships?.map(p => 
          p.collegeId === collegeId ? { ...p, status: "Approved", driveApproved: true } : p
        ) || [];
        return { ...r, collegePartnerships: updatedPartnerships };
      }
      return r;
    }));
  };

  // College TPO: Create / Schedule Campus Drive
  const createCampusDrive = async (driveData) => {
    let newDrive = {
      id: `drive_${Date.now()}`,
      status: "Confirmed",
      registeredCandidatesCount: 0,
      ...driveData
    };

    try {
      const res = await collegesAPI.createDrive(driveData.collegeId || "col_1", driveData);
      if (res.success && res.drive) {
        newDrive = res.drive;
      }
    } catch {
      // ignore
    }

    setCampusDrives(prev => [newDrive, ...prev]);
    return newDrive;
  };

  // Post New Job (Recruiter action)
  const createJob = async (newJobData, recruiter) => {
    let newJob = {
      id: `job_${Date.now()}`,
      recruiterId: recruiter?.id || recruiter?._id || "rec_1",
      recruiterName: recruiter?.name || "Hiring Lead",
      logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80",
      postedDate: new Date().toISOString().split("T")[0],
      status: "active",
      applicantsCount: 0,
      featured: false,
      approvedColleges: ["col_1", "col_2"],
      ...newJobData
    };

    try {
      const res = await jobsAPI.createJob(newJobData);
      if (res.success && res.job) {
        newJob = res.job;
      }
    } catch {
      // ignore
    }

    setJobs(prev => [newJob, ...prev]);
    return newJob;
  };

  // Delete Job (Admin or Recruiter)
  const deleteJob = async (jobId) => {
    try {
      await jobsAPI.deleteJob(jobId);
    } catch {
      // ignore
    }
    setJobs(prev => prev.filter(j => j.id !== jobId && j._id !== jobId));
    setApplications(prev => prev.filter(a => a.jobId !== jobId));
  };

  // Update Student Profile (skills, resume text, scores)
  const updateStudentProfile = (studentId, updatedFields) => {
    setStudents(prev => prev.map(s => (s.id === studentId || s._id === studentId) ? { ...s, ...updatedFields } : s));
  };

  return (
    <JobContext.Provider
      value={{
        jobs,
        setJobs,
        applications,
        setApplications,
        students,
        colleges,
        recruiters,
        campusDrives,
        savedJobIds,
        toggleSaveJob,
        applyForJob,
        updateApplicationStatus,
        toggleStudentEligibility,
        updateStudentPlacementStatus,
        approveRecruiterPartner,
        createCampusDrive,
        createJob,
        deleteJob,
        updateStudentProfile,
        searchTerm,
        setSearchTerm,
        selectedSkillFilter,
        setSelectedSkillFilter,
        minMatchFilter,
        setMinMatchFilter
      }}
    >
      {children}
    </JobContext.Provider>
  );
}

export function useJobs() {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error("useJobs must be used within a JobProvider");
  }
  return context;
}
