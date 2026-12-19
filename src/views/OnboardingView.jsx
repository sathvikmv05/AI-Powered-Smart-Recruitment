import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { studentAPI, resumesAPI } from "../services/api";
import {
  User, GraduationCap, Code2, Link, FileText, CheckCircle2,
  ChevronRight, ChevronLeft, Plus, X, Upload, Loader2,
  Sparkles, Globe, Phone, MapPin, Calendar, Award, Briefcase,
  BookOpen, Star, Check, AlertCircle, Eye, ShieldCheck, Database,
  FolderGit2, Target, ArrowRight, Edit3
} from "lucide-react";

function LinkedInIcon({ size = 15, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function GitHubIcon({ size = 15, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
    </svg>
  );
}

export const TARGET_ROLES = [
  "Software Developer",
  "Full Stack Developer",
  "Data Analyst",
  "AI/ML Engineer",
  "Python Developer",
  "Java Developer",
  "Cybersecurity Analyst"
];

// ── 7-Step configuration ────────────────────────────────────────────────────────
const STEPS = [
  { id: 1, label: "Personal Profile",    icon: User,          color: "#6366f1", sub: "Contact & Identity" },
  { id: 2, label: "Academic Info",       icon: GraduationCap, color: "#8b5cf6", sub: "College & GPA" },
  { id: 3, label: "Professional Focus",  icon: Briefcase,     color: "#06b6d4", sub: "Goal, Role & Social" },
  { id: 4, label: "Skill Taxonomy",      icon: Code2,         color: "#10b981", sub: "Languages & Tools" },
  { id: 5, label: "Resume Analysis",     icon: FileText,      color: "#f59e0b", sub: "PDF & ATS Parser" },
  { id: 6, label: "Project Evidence",    icon: FolderGit2,    color: "#ec4899", sub: "Work & Contribution" },
  { id: 7, label: "Review & Confirm",    icon: CheckCircle2,  color: "#22c55e", sub: "Verify & Launch" },
];

// ── Tag input helper ───────────────────────────────────────────────────────────
function TagInput({ label, placeholder, tags = [], onChange, color = "#6366f1" }) {
  const [input, setInput] = useState("");

  const addTag = () => {
    const trimmed = input.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
    }
    setInput("");
  };

  const removeTag = (tag) => onChange(tags.filter(t => t !== tag));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
      <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-secondary)" }}>{label}</label>
      <div style={{
        display: "flex", flexWrap: "wrap", gap: "0.4rem",
        padding: "0.6rem 0.75rem",
        background: "var(--bg-primary)", border: "1px solid var(--border-neutral)",
        borderRadius: "var(--radius-md)", minHeight: "46px"
      }}>
        {tags.map(tag => (
          <span key={tag} style={{
            display: "flex", alignItems: "center", gap: "0.3rem",
            background: `${color}18`, color, border: `1px solid ${color}40`,
            borderRadius: "20px", padding: "0.2rem 0.65rem", fontSize: "0.78rem", fontWeight: 600
          }}>
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              style={{ background: "none", border: "none", cursor: "pointer", color, lineHeight: 1, padding: 0 }}
            >
              <X size={11} />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(); } }}
          placeholder={tags.length === 0 ? placeholder : "Add more..."}
          style={{
            border: "none", outline: "none", background: "transparent",
            fontSize: "0.82rem", color: "var(--text-primary)", flex: 1, minWidth: "120px"
          }}
        />
      </div>
      <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>Press Enter or comma to add</span>
    </div>
  );
}

// ── Input field helper ─────────────────────────────────────────────────────────
function Field({ label, icon: Icon, type = "text", value, onChange, placeholder, required, hint }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
      <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-secondary)", display: "flex", gap: "0.3rem", alignItems: "center" }}>
        {required && <span style={{ color: "var(--accent-danger)" }}>*</span>}
        {label}
      </label>
      <div style={{ position: "relative" }}>
        {Icon && <Icon size={15} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />}
        <input
          type={type}
          value={value || ""}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            width: "100%", padding: `0.7rem ${Icon ? "2.5rem" : "0.85rem"} 0.7rem ${Icon ? "2.5rem" : "0.85rem"}`,
            borderRadius: "var(--radius-md)", border: "1px solid var(--border-neutral)",
            background: "var(--bg-primary)", color: "var(--text-primary)",
            fontSize: "0.9rem", outline: "none", boxSizing: "border-box"
          }}
        />
      </div>
      {hint && <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{hint}</span>}
    </div>
  );
}

// ── STEP 1: Personal Profile ──────────────────────────────────────────────────
function StepPersonal({ data, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="onboarding-grid">
        <Field label="Full Legal Name" icon={User} value={data.name} onChange={v => onChange("name", v)} placeholder="e.g. Alex Rivera" required />
        <Field label="Contact Phone Number" icon={Phone} type="tel" value={data.phone} onChange={v => onChange("phone", v)} placeholder="+1 (555) 012-3456" />
        <Field label="Current Location (City, Country)" icon={MapPin} value={data.location} onChange={v => onChange("location", v)} placeholder="e.g. San Francisco, CA" required />
        <Field label="Date of Birth" icon={Calendar} type="date" value={data.dateOfBirth} onChange={v => onChange("dateOfBirth", v)} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-secondary)" }}>Candidate Bio / Executive Summary</label>
        <textarea
          value={data.bio || ""}
          onChange={e => onChange("bio", e.target.value)}
          placeholder="Brief summary of your academic path, engineering interests, and key strengths..."
          rows={3}
          style={{
            padding: "0.75rem", borderRadius: "var(--radius-md)", border: "1px solid var(--border-neutral)",
            background: "var(--bg-primary)", color: "var(--text-primary)", fontSize: "0.88rem",
            resize: "vertical", outline: "none", fontFamily: "inherit"
          }}
        />
      </div>
      <Field label="Avatar / Headshot URL (optional)" icon={User} value={data.avatar} onChange={v => onChange("avatar", v)} placeholder="https://..." hint="Leave blank to use an auto-generated high-resolution avatar." />
    </div>
  );
}

// ── STEP 2: Academic Info ─────────────────────────────────────────────────────
function StepAcademic({ data, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="onboarding-grid">
        <Field label="College / University" required icon={GraduationCap} value={data.college} onChange={v => onChange("college", v)} placeholder="e.g. Stanford University" />
        <Field label="Department / Major" required icon={BookOpen} value={data.department} onChange={v => onChange("department", v)} placeholder="e.g. Computer Science & AI" />
        <Field label="Degree Program" required icon={Award} value={data.degree} onChange={v => onChange("degree", v)} placeholder="e.g. B.Tech / B.S. in Computer Science" />
        <Field label="Graduation Year" required icon={Calendar} type="number" value={data.graduationYear} onChange={v => onChange("graduationYear", v)} placeholder="e.g. 2026" />
        <Field label="Current Semester" icon={BookOpen} value={data.currentSemester} onChange={v => onChange("currentSemester", v)} placeholder="e.g. 7th Semester" />
        <Field label="Cumulative GPA / CGPA" icon={Star} type="number" step="0.01" value={data.cgpa} onChange={v => onChange("cgpa", v)} placeholder="e.g. 3.85" hint="Scale of 4.0 or 10.0" />
      </div>
      <TagInput
        label="Honors, Scholarships & Academic Achievements (optional)"
        placeholder="Add achievements (e.g. Dean's Honor Roll, ACM ICPC Finalist)..."
        tags={data.achievements || []}
        onChange={v => onChange("achievements", v)}
        color="#8b5cf6"
      />
    </div>
  );
}

// ── STEP 3: Professional Profile & Career Goals ────────────────────────────────
function StepProfessional({ data, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      {/* Target Job Role Selection */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-secondary)" }}>
          Target Job Role <span style={{ color: "var(--accent-danger)" }}>*</span>
        </label>
        <select
          value={data.targetRole || TARGET_ROLES[0]}
          onChange={e => onChange("targetRole", e.target.value)}
          className="input-control"
          style={{ fontWeight: 650, fontSize: "0.9rem" }}
        >
          {TARGET_ROLES.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
        <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
          Your skill gap analysis, personalized learning roadmap, and mock interviews will calibrate to this role.
        </span>
      </div>

      {/* Career Objective */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-secondary)" }}>Career Objective Statement</label>
        <textarea
          value={data.careerObjective || ""}
          onChange={e => onChange("careerObjective", e.target.value)}
          placeholder="e.g. Seeking a high-impact engineering role focusing on distributed backend systems and ML pipelines..."
          rows={3}
          style={{
            padding: "0.75rem", borderRadius: "var(--radius-md)", border: "1px solid var(--border-neutral)",
            background: "var(--bg-primary)", color: "var(--text-primary)", fontSize: "0.88rem",
            resize: "vertical", outline: "none", fontFamily: "inherit"
          }}
        />
      </div>

      {/* Social & Verification URLs */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <Field
          label="LinkedIn Profile URL"
          icon={LinkedInIcon}
          value={data.linkedin}
          onChange={v => onChange("linkedin", v)}
          placeholder="https://linkedin.com/in/your-profile"
        />
        <Field
          label="GitHub Profile URL (Required for Project Evidence Verification)"
          icon={GitHubIcon}
          value={data.github}
          onChange={v => onChange("github", v)}
          placeholder="https://github.com/your-username"
          hint="Smart Hire AI will inspect your public repositories to verify skill evidence."
        />
        <Field
          label="Personal Portfolio / Website URL (optional)"
          icon={Globe}
          value={data.portfolio}
          onChange={v => onChange("portfolio", v)}
          placeholder="https://yourportfolio.dev"
        />
      </div>
    </div>
  );
}

// ── STEP 4: Skills Taxonomy ───────────────────────────────────────────────────
function StepSkills({ data, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <TagInput
        label="Core Technical Skills (Overall) *"
        placeholder="e.g. Python, React, PostgreSQL, Docker..."
        tags={data.skills || []}
        onChange={v => onChange("skills", v)}
        color="#6366f1"
      />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="onboarding-grid">
        <TagInput
          label="Programming Languages"
          placeholder="e.g. Python, TypeScript, Java, C++..."
          tags={data.programmingLanguages || []}
          onChange={v => onChange("programmingLanguages", v)}
          color="#06b6d4"
        />
        <TagInput
          label="Frameworks & Web Stacks"
          placeholder="e.g. React, Node.js, FastAPI, Spring Boot..."
          tags={data.frameworks || []}
          onChange={v => onChange("frameworks", v)}
          color="#8b5cf6"
        />
        <TagInput
          label="Databases & Storage"
          placeholder="e.g. PostgreSQL, MongoDB, Redis, MySQL..."
          tags={data.databases || []}
          onChange={v => onChange("databases", v)}
          color="#10b981"
        />
        <TagInput
          label="Developer Tools & Cloud"
          placeholder="e.g. Git, Docker, Kubernetes, AWS, Linux..."
          tags={data.tools || []}
          onChange={v => onChange("tools", v)}
          color="#f59e0b"
        />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="onboarding-grid">
        <TagInput
          label="Soft Skills & Working Style"
          placeholder="e.g. Problem Solving, Team Collaboration, Technical Writing..."
          tags={data.softSkills || []}
          onChange={v => onChange("softSkills", v)}
          color="#ec4899"
        />
        <TagInput
          label="Certifications & Badges (optional)"
          placeholder="e.g. AWS Certified Cloud Practitioner, Meta Frontend..."
          tags={data.certifications || []}
          onChange={v => onChange("certifications", v)}
          color="#14b8a6"
        />
      </div>
    </div>
  );
}

// ── STEP 5: Resume Upload & Extraction Preview ────────────────────────────────
function StepResume({ data, onChange }) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadResult, setUploadResult] = useState(data.uploadResult || null);
  const { showToast } = useToast();

  const handleFile = useCallback(async (file) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.endsWith(".txt") && !file.name.endsWith(".docx")) {
      setUploadError("Only PDF, DOCX, and TXT files are accepted.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("File exceeds 10MB limit.");
      return;
    }

    setUploadError("");
    setUploading(true);

    const res = await resumesAPI.uploadResume(file);
    setUploading(false);

    if (res.success) {
      setUploadResult(res);
      onChange("filename", file.name);
      onChange("resumeId", res.resumeId);
      onChange("uploadResult", res);
      showToast("Resume parsed and ATS compatibility score generated!", "success");
    } else {
      setUploadError(res.message || "Upload failed. Please try again.");
    }
  }, [onChange, showToast]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${dragging ? "#6366f1" : "var(--border-neutral)"}`,
          borderRadius: "var(--radius-lg)", padding: "2.75rem 2rem",
          textAlign: "center", background: dragging ? "var(--primary-50)" : "var(--bg-subtle)",
          transition: "all 0.2s ease", cursor: "pointer"
        }}
        onClick={() => document.getElementById("resume-upload-input").click()}
      >
        {uploading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
            <Loader2 size={36} color="#6366f1" style={{ animation: "spin 1s linear infinite" }} />
            <span style={{ color: "var(--text-secondary)", fontWeight: 700 }}>Parsing and analyzing resume text…</span>
          </div>
        ) : uploadResult ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
            <CheckCircle2 size={42} color="#10b981" />
            <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>{data.filename}</div>
            <div style={{ fontSize: "0.85rem", color: "#10b981", fontWeight: 700 }}>
              ATS Baseline Score: {uploadResult.analysis?.resumeScore || 85}%
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={e => { e.stopPropagation(); setUploadResult(null); onChange("filename", null); onChange("resumeId", null); }}
            >
              Replace Resume
            </button>
          </div>
        ) : (
          <>
            <Upload size={36} color="var(--text-muted)" style={{ marginBottom: "0.75rem" }} />
            <div style={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--text-primary)", marginBottom: "0.3rem" }}>
              Upload your Resume / CV
            </div>
            <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "0.85rem" }}>
              Drag & drop or click to browse files
            </div>
            <span className="badge badge-indigo">PDF, DOCX, TXT • Max 10MB</span>
          </>
        )}
        <input
          id="resume-upload-input" type="file" accept=".pdf,.txt,.docx"
          style={{ display: "none" }}
          onChange={e => handleFile(e.target.files[0])}
        />
      </div>

      {uploadError && (
        <div style={{ padding: "0.75rem 1rem", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "var(--radius-md)", color: "var(--accent-danger)", fontSize: "0.82rem", display: "flex", gap: "0.5rem" }}>
          <AlertCircle size={15} style={{ flexShrink: 0, marginTop: "1px" }} /> {uploadError}
        </div>
      )}

      {/* Extracted Details Confirmation */}
      {uploadResult?.analysis && (
        <div className="panel" style={{ padding: "1.25rem", background: "var(--bg-subtle)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 800, fontSize: "0.92rem", color: "var(--text-primary)" }}>
              <Sparkles size={16} color="#6366f1" /> Verified Resume Extraction Preview
            </div>
            <span className="badge badge-emerald">Parsed via pdfplumber</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "1rem" }}>
            <div>
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Estimated Experience</span>
              <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{uploadResult.analysis.experienceYears || 0} Year(s)</div>
            </div>
            <div>
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Education Recognized</span>
              <div style={{ fontWeight: 700, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {uploadResult.analysis.education || "Undergraduate Degree"}
              </div>
            </div>
          </div>

          <div>
            <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", display: "block", marginBottom: "0.4rem" }}>
              Skills Discovered from Resume
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              {(uploadResult.analysis.extractedSkills || []).map(skill => (
                <span key={skill} className="badge badge-indigo" style={{ fontSize: "0.72rem" }}>{skill}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── STEP 6: Project Information & Evidence ─────────────────────────────────────
function StepProjects({ projects = [], onChange }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({
    name: "",
    description: "",
    technologies: [],
    projectUrl: "",
    contribution: "",
    outcome: ""
  });

  const handleAddProject = () => {
    if (!draft.name.trim()) return;
    onChange([...projects, { ...draft }]);
    setDraft({
      name: "",
      description: "",
      technologies: [],
      projectUrl: "",
      contribution: "",
      outcome: ""
    });
    setAdding(false);
  };

  const handleRemoveProject = (index) => {
    onChange(projects.filter((_, i) => i !== index));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h4 style={{ margin: 0, fontWeight: 800, fontSize: "1rem", color: "var(--text-primary)" }}>
            Engineered Projects &amp; Evidence
          </h4>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            Document projects you personally built or contributed to. Recruiters look for specific contributions and measurable outcomes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="btn btn-secondary btn-sm"
          style={{ whiteSpace: "nowrap" }}
        >
          <Plus size={14} /> Add Project
        </button>
      </div>

      {/* Project Cards List */}
      {projects.length === 0 && !adding && (
        <div style={{
          padding: "2.5rem 1.5rem", textAlign: "center", border: "1px dashed var(--border-neutral)",
          borderRadius: "var(--radius-lg)", background: "var(--bg-subtle)"
        }}>
          <FolderGit2 size={36} color="var(--text-muted)" style={{ marginBottom: "0.5rem" }} />
          <div style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "0.95rem" }}>No projects added yet</div>
          <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", maxWidth: "380px", margin: "0.3rem auto 1rem" }}>
            Add at least one engineering project with its repository link and your specific contribution for evidence verification.
          </p>
          <button type="button" onClick={() => setAdding(true)} className="btn btn-primary btn-sm">
            <Plus size={14} /> Add First Project
          </button>
        </div>
      )}

      {projects.map((proj, idx) => (
        <div key={idx} className="panel" style={{ padding: "1.25rem", position: "relative" }}>
          <button
            type="button"
            onClick={() => handleRemoveProject(idx)}
            style={{
              position: "absolute", top: "1rem", right: "1rem",
              background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)"
            }}
          >
            <X size={16} />
          </button>
          <div style={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <FolderGit2 size={16} color="var(--accent-primary)" /> {proj.name}
          </div>
          {proj.projectUrl && (
            <a
              href={proj.projectUrl.startsWith("http") ? proj.projectUrl : `https://${proj.projectUrl}`}
              target="_blank" rel="noopener noreferrer"
              style={{ fontSize: "0.78rem", color: "var(--accent-primary)", display: "inline-flex", alignItems: "center", gap: "0.3rem", marginTop: "0.2rem" }}
            >
              <GitHubIcon size={12} /> {proj.projectUrl}
            </a>
          )}
          <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", margin: "0.5rem 0" }}>
            {proj.description}
          </p>
          {proj.technologies?.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", margin: "0.5rem 0" }}>
              {proj.technologies.map(t => (
                <span key={t} className="badge badge-indigo" style={{ fontSize: "0.7rem" }}>{t}</span>
              ))}
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginTop: "0.75rem", paddingTop: "0.75rem", borderTop: "1px solid var(--border-neutral)", fontSize: "0.8rem" }}>
            <div>
              <span style={{ fontWeight: 700, color: "var(--text-muted)", fontSize: "0.72rem", textTransform: "uppercase" }}>My Contribution:</span>
              <div style={{ color: "var(--text-primary)", marginTop: "2px" }}>{proj.contribution || "Sole author / core logic implementation"}</div>
            </div>
            <div>
              <span style={{ fontWeight: 700, color: "var(--text-muted)", fontSize: "0.72rem", textTransform: "uppercase" }}>Measurable Outcome:</span>
              <div style={{ color: "var(--text-primary)", marginTop: "2px" }}>{proj.outcome || "Deployed production release"}</div>
            </div>
          </div>
        </div>
      ))}

      {/* Adding New Project Drawer */}
      {adding && (
        <div className="panel" style={{ padding: "1.5rem", border: "1.5px solid var(--accent-primary)", background: "var(--bg-subtle)", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "var(--text-primary)" }}>
            New Project Details
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <Field label="Project Name *" value={draft.name} onChange={v => setDraft(d => ({ ...d, name: v }))} placeholder="e.g. Real-Time Chat Engine" required />
            <Field label="Project Repository / Live URL" value={draft.projectUrl} onChange={v => setDraft(d => ({ ...d, projectUrl: v }))} placeholder="https://github.com/alex/chat-engine" />
          </div>
          <Field label="Project Overview / Description" value={draft.description} onChange={v => setDraft(d => ({ ...d, description: v }))} placeholder="Explain what the project solves and its core architecture..." />
          <TagInput label="Technologies Used" placeholder="e.g. React, WebSocket, Node.js, Redis..." tags={draft.technologies} onChange={v => setDraft(d => ({ ...d, technologies: v }))} color="#6366f1" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <Field label="Your Personal Contribution" value={draft.contribution} onChange={v => setDraft(d => ({ ...d, contribution: v }))} placeholder="e.g. Built WebSocket server & Redis pub-sub layer" />
            <Field label="Measurable Outcome / Impact" value={draft.outcome} onChange={v => setDraft(d => ({ ...d, outcome: v }))} placeholder="e.g. Tested at 5,000 concurrent socket connections" />
          </div>
          <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.25rem" }}>
            <button type="button" onClick={handleAddProject} className="btn btn-primary btn-sm">
              <Check size={14} /> Save Project
            </button>
            <button type="button" onClick={() => setAdding(false)} className="btn btn-secondary btn-sm">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── STEP 7: Review & Final Confirmation ───────────────────────────────────────
function StepReview({ allData, onJumpStep }) {
  const { personal, academic, professional, skills, resume, projects } = allData;

  const Section = ({ title, icon: Icon, step, children }) => (
    <div className="panel" style={{ padding: "1.25rem", marginBottom: "0.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontWeight: 800, fontSize: "0.95rem", color: "var(--text-primary)" }}>
          <Icon size={16} color="var(--accent-primary)" /> {title}
        </div>
        <button
          type="button"
          onClick={() => onJumpStep(step)}
          className="btn btn-ghost btn-sm"
          style={{ fontSize: "0.74rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
        >
          <Edit3 size={12} /> Edit
        </button>
      </div>
      {children}
    </div>
  );

  const Row = ({ label, value }) => value ? (
    <div style={{ display: "flex", gap: "0.5rem", fontSize: "0.84rem", marginBottom: "0.4rem" }}>
      <span style={{ color: "var(--text-muted)", minWidth: "150px", fontWeight: 600 }}>{label}:</span>
      <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>{value}</span>
    </div>
  ) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{
        padding: "1rem 1.25rem", background: "var(--primary-50)", borderRadius: "var(--radius-md)",
        border: "1px solid var(--border-neutral)", display: "flex", alignItems: "center", gap: "0.75rem"
      }}>
        <ShieldCheck size={24} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: 800, fontSize: "0.92rem", color: "var(--text-primary)" }}>
            Ready to Activate Your Smart Hire Profile
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            Review your information below. Once confirmed, your target role readiness analysis and GitHub verification will automatically initialize.
          </div>
        </div>
      </div>

      <Section title="Personal Profile" icon={User} step={1}>
        <Row label="Full Name" value={personal.name} />
        <Row label="Contact Phone" value={personal.phone} />
        <Row label="Location" value={personal.location} />
        <Row label="Bio Summary" value={personal.bio} />
      </Section>

      <Section title="Academic Information" icon={GraduationCap} step={2}>
        <Row label="College" value={academic.college} />
        <Row label="Department" value={academic.department} />
        <Row label="Degree" value={academic.degree} />
        <Row label="Graduation Year" value={academic.graduationYear} />
        <Row label="CGPA" value={academic.cgpa} />
      </Section>

      <Section title="Professional Target & Links" icon={Briefcase} step={3}>
        <Row label="Target Role" value={professional.targetRole} />
        <Row label="Career Objective" value={professional.careerObjective} />
        <Row label="LinkedIn Profile" value={professional.linkedin} />
        <Row label="GitHub Profile" value={professional.github} />
        <Row label="Portfolio URL" value={professional.portfolio} />
      </Section>

      <Section title="Technical Skill Taxonomy" icon={Code2} step={4}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.5rem" }}>
          {(skills.skills || []).map(s => <span key={s} className="badge badge-indigo" style={{ fontSize: "0.72rem" }}>{s}</span>)}
        </div>
        <Row label="Databases" value={(skills.databases || []).join(", ")} />
        <Row label="DevOps & Tools" value={(skills.tools || []).join(", ")} />
      </Section>

      <Section title="Resume Document" icon={FileText} step={5}>
        <Row label="File" value={resume.filename || "No resume uploaded yet (optional)"} />
        {resume.uploadResult?.analysis && (
          <Row label="ATS Compatibility Score" value={`${resume.uploadResult.analysis.resumeScore}%`} />
        )}
      </Section>

      <Section title="Engineering Projects" icon={FolderGit2} step={6}>
        <Row label="Projects Recorded" value={`${(projects || []).length} project(s)`} />
        {(projects || []).map((p, i) => (
          <div key={i} style={{ fontSize: "0.8rem", padding: "0.4rem 0.6rem", background: "var(--bg-primary)", borderRadius: "4px", marginTop: "0.3rem" }}>
            <strong>{p.name}</strong> • {p.technologies?.join(", ")}
          </div>
        ))}
      </Section>
    </div>
  );
}

// ── MAIN ONBOARDING VIEW COMPONENT ────────────────────────────────────────────
export function OnboardingView() {
  const { currentUser, setCurrentUser, setCurrentRole } = useAuth();
  const { showToast } = useToast();

  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const draftKey = `smarthire_onboarding_draft_${currentUser?.id || currentUser?._id || "student"}`;

  // Step 1: Personal
  const [personal, setPersonal] = useState(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) return JSON.parse(saved).personal || {};
    } catch {}
    return {
      name: currentUser?.name || "",
      phone: currentUser?.phone || "",
      location: currentUser?.location || "",
      dateOfBirth: currentUser?.dateOfBirth || "",
      bio: currentUser?.bio || "",
      avatar: currentUser?.avatar || ""
    };
  });

  // Step 2: Academic
  const [academic, setAcademic] = useState(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) return JSON.parse(saved).academic || {};
    } catch {}
    return {
      college: currentUser?.college || currentUser?.collegeName || "",
      department: currentUser?.department || "",
      degree: currentUser?.degree || "",
      graduationYear: currentUser?.graduationYear || "2026",
      currentSemester: currentUser?.currentSemester || "",
      cgpa: currentUser?.cgpa || currentUser?.gpa || "",
      achievements: []
    };
  });

  // Step 3: Professional
  const [professional, setProfessional] = useState(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) return JSON.parse(saved).professional || {};
    } catch {}
    return {
      targetRole: currentUser?.targetRole || currentUser?.preferredJobRole || TARGET_ROLES[0],
      careerObjective: currentUser?.careerObjective || "",
      linkedin: currentUser?.linkedin || "",
      github: currentUser?.github || "",
      portfolio: currentUser?.portfolio || ""
    };
  });

  // Step 4: Skills
  const [skills, setSkills] = useState(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) return JSON.parse(saved).skills || {};
    } catch {}
    return {
      skills: currentUser?.skills || [],
      programmingLanguages: currentUser?.programmingLanguages || [],
      frameworks: currentUser?.frameworks || [],
      databases: currentUser?.databases || [],
      tools: currentUser?.tools || [],
      softSkills: currentUser?.softSkills || [],
      certifications: currentUser?.certifications || []
    };
  });

  // Step 5: Resume
  const [resume, setResume] = useState({ filename: null, resumeId: null, uploadResult: null });

  // Step 6: Projects
  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) return JSON.parse(saved).projects || [];
    } catch {}
    return currentUser?.projects || [];
  });

  // Auto-persist draft to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify({
        personal, academic, professional, skills, projects
      }));
    } catch {}
  }, [personal, academic, professional, skills, projects, draftKey]);

  const updatePersonal = (k, v) => setPersonal(p => ({ ...p, [k]: v }));
  const updateAcademic = (k, v) => setAcademic(a => ({ ...a, [k]: v }));
  const updateProfessional = (k, v) => setProfessional(p => ({ ...p, [k]: v }));
  const updateSkills = (k, v) => setSkills(s => ({ ...s, [k]: v }));
  const updateResume = (k, v) => setResume(r => ({ ...r, [k]: v }));

  const allData = { personal, academic, professional, skills, resume, projects };

  const canProceed = () => {
    if (currentStep === 1) return !!personal.name?.trim() && !!personal.location?.trim();
    if (currentStep === 2) return !!academic.college?.trim() && !!academic.degree?.trim();
    if (currentStep === 3) return !!professional.targetRole;
    if (currentStep === 4) return (skills.skills || []).length > 0;
    return true;
  };

  const handleNext = () => {
    if (!canProceed()) {
      showToast("Please fill in the required fields before continuing.", "error");
      return;
    }
    setCurrentStep(s => Math.min(s + 1, 7));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    setCurrentStep(s => Math.max(s - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        personal,
        academic,
        professional: {
          ...skills,
          targetRole: professional.targetRole,
          careerObjective: professional.careerObjective,
          preferredJobRole: professional.targetRole,
          databases: skills.databases || [],
          projects
        },
        links: {
          linkedin: professional.linkedin,
          github: professional.github,
          portfolio: professional.portfolio
        },
        projects
      };

      const res = await studentAPI.completeOnboarding(payload);
      if (res.success) {
        try { localStorage.removeItem(draftKey); } catch {}
        setCurrentUser(res.profile);
        setCurrentRole("student");
        showToast("Profile configured successfully! Welcome to Smart Hire AI. 🎉", "success");
      } else {
        showToast(res.message || "Failed to finalize onboarding.", "error");
      }
    } catch (err) {
      showToast("Could not save profile. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)", padding: "2.5rem 1rem" }}>
      <div style={{ maxWidth: "780px", margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: "0.5rem",
            background: "var(--primary-50)", border: "1px solid var(--border-neutral)",
            borderRadius: "24px", padding: "0.35rem 1rem", marginBottom: "0.75rem"
          }}>
            <Sparkles size={14} color="var(--accent-primary)" />
            <span style={{ fontSize: "0.76rem", fontWeight: 800, color: "var(--accent-primary)", letterSpacing: "0.04em" }}>
              SMART HIRE AI ONBOARDING WIZARD
            </span>
          </div>
          <h1 style={{ fontSize: "1.85rem", fontWeight: 900, color: "var(--text-primary)", margin: "0 0 0.4rem" }}>
            Candidate Career Readiness Setup
          </h1>
          <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", maxWidth: "520px", margin: "0 auto" }}>
            Step {currentStep} of 7 • Configure your credentials, target role, and projects for evidence-based verification.
          </p>
        </div>

        {/* Step Navigation Pill Indicator */}
        <div style={{
          display: "flex", gap: "0.35rem", overflowX: "auto", paddingBottom: "0.75rem",
          marginBottom: "1.75rem"
        }}>
          {STEPS.map(step => {
            const isActive = currentStep === step.id;
            const isDone = currentStep > step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => isDone && setCurrentStep(step.id)}
                style={{
                  flex: 1, minWidth: "95px", padding: "0.6rem 0.4rem",
                  borderRadius: "var(--radius-md)", border: "1px solid",
                  borderColor: isActive ? step.color : isDone ? "var(--border-neutral)" : "var(--border-light)",
                  background: isActive ? `${step.color}15` : isDone ? "var(--bg-secondary)" : "var(--bg-primary)",
                  cursor: isDone ? "pointer" : "default", textAlign: "left",
                  display: "flex", flexDirection: "column", gap: "2px",
                  transition: "all 0.15s ease"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <step.icon size={13} color={isActive || isDone ? step.color : "var(--text-muted)"} />
                  {isDone && <Check size={11} color="#10b981" />}
                </div>
                <div style={{ fontSize: "0.75rem", fontWeight: 800, color: isActive ? "var(--text-primary)" : "var(--text-secondary)", marginTop: "3px" }}>
                  {step.id}. {step.label}
                </div>
                <div style={{ fontSize: "0.64rem", color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {step.sub}
                </div>
              </button>
            );
          })}
        </div>

        {/* Step Card Content */}
        <div className="card" style={{ padding: "2rem", marginBottom: "1.5rem" }}>
          {currentStep === 1 && <StepPersonal data={personal} onChange={updatePersonal} />}
          {currentStep === 2 && <StepAcademic data={academic} onChange={updateAcademic} />}
          {currentStep === 3 && <StepProfessional data={professional} onChange={updateProfessional} />}
          {currentStep === 4 && <StepSkills data={skills} onChange={updateSkills} />}
          {currentStep === 5 && <StepResume data={resume} onChange={updateResume} />}
          {currentStep === 6 && <StepProjects projects={projects} onChange={setProjects} />}
          {currentStep === 7 && <StepReview allData={allData} onJumpStep={stepId => setCurrentStep(stepId)} />}
        </div>

        {/* Action Controls */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button
            type="button"
            onClick={handleBack}
            disabled={currentStep === 1 || submitting}
            className="btn btn-secondary"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <ChevronLeft size={16} /> Back
          </button>

          {currentStep < 7 ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn btn-primary"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            >
              Continue <ChevronRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="btn btn-primary"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.75rem 1.75rem", fontSize: "0.95rem" }}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />
                  <span>Finalizing Profile…</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>Confirm &amp; Launch Dashboard</span>
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}

export default OnboardingView;
