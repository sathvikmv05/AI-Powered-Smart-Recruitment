import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useJobs } from "../context/JobContext";
import { 
  GraduationCap, Briefcase, Building2, Shield, 
  ArrowRight, Sparkles, CheckCircle2, Star, 
  FileText, Brain, ChevronRight, Layers,
  Calendar, Check, UserCheck, Search, Filter,
  ArrowUpRight, Clock, Target, Cpu, ShieldCheck
} from "lucide-react";

export function LandingView({ onOpenUAGModal, onNavigate }) {
  const { switchPersona } = useAuth();
  const { jobs = [], students = [] } = useJobs();

  // Pick a real sample job and student from the system for authentic preview
  const sampleJob = jobs[0] || {
    title: "AI Fullstack Engineer",
    company: "Stripe",
    location: "San Francisco, CA (Hybrid)",
    salary: "$145,000 - $185,000",
    essentialSkills: ["React", "TypeScript", "Python", "Node.js", "FastAPI"],
    secondarySkills: ["Docker", "GraphQL", "PyTorch"],
    type: "Full-time"
  };

  const sampleStudent = students[0] || {
    name: "Alex Rivera",
    university: "Stanford University",
    degree: "B.S. Computer Science",
    gpa: "3.92",
    placementStatus: "In Process"
  };

  const portals = [
    {
      role: "studentLogin",
      icon: GraduationCap,
      label: "Student Career Workspace",
      subtitle: "Discover Roles & Track Applications",
      description: "Upload your resume, see transparent skill-match breakdowns against active postings, apply in one click, and track your interview pipeline.",
      features: [
        "Explainable 60/25/15 match analysis",
        "Direct 1-click verified application",
        "Automated status tracking timeline",
        "Integrated mock interview preparation"
      ],
      action: "Enter as Student"
    },
    {
      role: "recruiter",
      icon: Briefcase,
      label: "Recruiter ATS & Pipeline",
      subtitle: "Screen Candidates & Post Openings",
      description: "Create role listings, review AI-screened candidate dossiers, set threshold filters, move applicants through stages, and schedule interviews.",
      features: [
        "Automated bulk candidate screening",
        "Visual 5-stage recruitment Kanban",
        "Deterministic skill deficiency analysis",
        "Campus drive participation requests"
      ],
      action: "Enter as Recruiter"
    },
    {
      role: "college",
      icon: Building2,
      label: "College Placement Cell (TPO)",
      subtitle: "Authorize Students & Coordinate Drives",
      description: "Verify institutional student eligibility, approve visiting corporate recruiters, schedule on-campus drives, and analyze department placement rates.",
      features: [
        "One-click GPA clearance control",
        "Corporate recruiter onboarding",
        "Multi-company campus drive manager",
        "Institutional placement reporting"
      ],
      action: "Enter as College TPO"
    },
    {
      role: "admin",
      icon: Shield,
      label: "Super Admin Console",
      subtitle: "Platform Governance & Automation",
      description: "Manage users across all roles, monitor automated n8n webhook execution logs, moderate company job postings, and configure AI scoring weights.",
      features: [
        "Configurable 60/25/15 weight controller",
        "Live n8n webhook workflow audit",
        "Role-based access control (RBAC)",
        "Immutable security audit trail"
      ],
      action: "Enter as Administrator"
    }
  ];

  const handlePortalClick = (role) => {
    if (role === "studentLogin") {
      onNavigate({ page: "portals", selectedRole: "student" });
    } else if (role === "recruiter") {
      onNavigate({ page: "portals", selectedRole: "recruiter" });
    } else if (role === "college") {
      onNavigate({ page: "portals", selectedRole: "college" });
    } else if (role === "admin") {
      onNavigate({ page: "portals", selectedRole: "admin" });
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "5rem", paddingBottom: "4rem" }}>

      {/* ── 1. HERO SECTION ── */}
      <section style={{
        paddingTop: "3rem",
        paddingBottom: "1.5rem"
      }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "1.08fr 0.92fr",
          gap: "3rem",
          alignItems: "center"
        }} className="hero-grid">

          {/* Left Column: Editorial Headline & Actions */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            
            {/* Restrained pill badge */}
            <div style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.3rem 0.85rem",
              borderRadius: "var(--radius-full)",
              background: "var(--primary-50)",
              border: "1px solid var(--border-neutral)",
              width: "fit-content"
            }}>
              <span style={{
                width: "7px",
                height: "7px",
                borderRadius: "50%",
                background: "var(--accent-primary)"
              }} />
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--accent-primary)" }}>
                Interconnected Campus & Enterprise Hiring
              </span>
            </div>

            <h1 style={{
              fontSize: "clamp(2.4rem, 4.5vw, 3.4rem)",
              fontWeight: 800,
              lineHeight: 1.15,
              color: "var(--text-primary)",
              letterSpacing: "-0.03em"
            }}>
              Better connections.<br />
              <span style={{ color: "var(--accent-primary)" }}>Better careers.</span>
            </h1>

            <p style={{
              fontSize: "1.08rem",
              color: "var(--text-secondary)",
              lineHeight: 1.65,
              maxWidth: "540px"
            }}>
              Bring students, recruiters, and placement teams together in one platform built to make hiring clearer, faster, and more accessible.
            </p>

            {/* Clear calls to action */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
              <button 
                onClick={() => onNavigate("studentLogin")}
                className="btn btn-primary btn-lg"
              >
                <span>Explore opportunities</span>
                <ArrowRight size={16} />
              </button>
              
              <button 
                onClick={() => onNavigate({ page: "portals", selectedRole: "recruiter" })}
                className="btn btn-secondary btn-lg"
              >
                <Briefcase size={16} color="var(--accent-primary)" />
                <span>Hire talent</span>
              </button>
            </div>

            {/* Key trust indicators */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "1.75rem",
              paddingTop: "1.25rem",
              borderTop: "1px solid var(--border-neutral)",
              marginTop: "0.5rem",
              flexWrap: "wrap"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                <CheckCircle2 size={15} color="var(--accent-success)" />
                <span>Verified Student Eligibility</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                <CheckCircle2 size={15} color="var(--accent-success)" />
                <span>60/25/15 Explainable AI</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                <CheckCircle2 size={15} color="var(--accent-success)" />
                <span>Direct n8n Pipelines</span>
              </div>
            </div>

          </div>

          {/* Right Column: Genuine Application UI Preview */}
          <div style={{ position: "relative" }}>
            
            {/* Main Application Preview Container */}
            <div className="panel" style={{
              padding: "1.5rem",
              background: "var(--bg-card)",
              border: "1px solid var(--border-neutral)",
              borderRadius: "var(--radius-lg)",
              boxShadow: "var(--shadow-card)",
              display: "flex",
              flexDirection: "column",
              gap: "1.25rem"
            }}>
              
              {/* Preview Header: Role & Verification status */}
              <div className="flex-between" style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "0.85rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <div style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "8px",
                    background: "var(--primary-50)",
                    border: "1px solid var(--border-neutral)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--accent-primary)",
                    fontWeight: 700,
                    fontSize: "0.85rem"
                  }}>
                    ST
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>{sampleJob.company}</div>
                    <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{sampleJob.location}</div>
                  </div>
                </div>

                <span className="badge badge-emerald">
                  <Check size={11} /> Verified Active Opening
                </span>
              </div>

              {/* Job Title & Compensation */}
              <div>
                <h3 style={{ fontSize: "1.2rem", fontWeight: 750, color: "var(--text-primary)" }}>
                  {sampleJob.title}
                </h3>
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.35rem", fontSize: "0.82rem", color: "var(--text-secondary)", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 600 }}>{sampleJob.salary}</span>
                  <span>•</span>
                  <span>{sampleJob.type}</span>
                  <span>•</span>
                  <span>Tier-1 Partner</span>
                </div>
              </div>

              {/* Genuine AI Match Analysis Breakdown (60 / 25 / 15) */}
              <div style={{
                background: "var(--bg-subtle)",
                borderRadius: "var(--radius-md)",
                padding: "1rem",
                border: "1px solid var(--border-neutral)",
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem"
              }}>
                <div className="flex-between">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Cpu size={14} color="var(--accent-primary)" />
                    <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-primary)" }}>
                      AI Match Analysis • Alex Rivera
                    </span>
                  </div>
                  <span style={{
                    fontSize: "0.88rem",
                    fontWeight: 800,
                    color: "var(--accent-success)"
                  }}>
                    95% Compatible
                  </span>
                </div>

                {/* Score weights visual bars */}
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  <div>
                    <div className="flex-between" style={{ fontSize: "0.72rem", marginBottom: "0.2rem" }}>
                      <span style={{ color: "var(--text-secondary)" }}>Essential Skills (60% weight)</span>
                      <span style={{ fontWeight: 700, color: "var(--accent-primary)" }}>100% (5/5 Matched)</span>
                    </div>
                    <div style={{ height: "5px", background: "var(--border-neutral)", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{ width: "100%", height: "100%", background: "var(--accent-primary)", borderRadius: "3px" }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex-between" style={{ fontSize: "0.72rem", marginBottom: "0.2rem" }}>
                      <span style={{ color: "var(--text-secondary)" }}>Secondary Skills (25% weight)</span>
                      <span style={{ fontWeight: 700, color: "var(--accent-primary)" }}>90% (Docker, GraphQL)</span>
                    </div>
                    <div style={{ height: "5px", background: "var(--border-neutral)", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{ width: "90%", height: "100%", background: "var(--accent-primary)", borderRadius: "3px" }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex-between" style={{ fontSize: "0.72rem", marginBottom: "0.2rem" }}>
                      <span style={{ color: "var(--text-secondary)" }}>Resume Baseline Quality (15% weight)</span>
                      <span style={{ fontWeight: 700, color: "var(--accent-primary)" }}>94% ATS Validated</span>
                    </div>
                    <div style={{ height: "5px", background: "var(--border-neutral)", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{ width: "94%", height: "100%", background: "var(--accent-primary)", borderRadius: "3px" }} />
                    </div>
                  </div>
                </div>

                {/* Matched skills tags */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.2rem" }}>
                  {sampleJob.essentialSkills.map(skill => (
                    <span key={skill} className="skill-tag matched" style={{ fontSize: "0.72rem" }}>
                      ✓ {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Candidate Clearance & Apply Bar */}
              <div className="flex-between" style={{ paddingTop: "0.4rem", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                  <GraduationCap size={15} color="var(--accent-primary)" />
                  <span>Stanford Placement Clearance: <strong>Approved</strong></span>
                </div>

                <button 
                  onClick={() => onNavigate("studentLogin")}
                  className="btn btn-primary btn-sm"
                  style={{ fontSize: "0.78rem" }}
                >
                  <span>1-Click Apply</span>
                  <ArrowRight size={13} />
                </button>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* ── 2. FOUR ROLE PORTALS ── */}
      <section>
        <div style={{ marginBottom: "2rem" }}>
          <div style={{ fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--accent-primary)", marginBottom: "0.4rem" }}>
            Unified Ecosystem
          </div>
          <h2 style={{ fontSize: "1.8rem", fontWeight: 800 }}>Tailored Portals for Every Stakeholder</h2>
          <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)", marginTop: "0.3rem" }}>
            Four interconnected interfaces with tailored workflows, permission levels, and data visibility.
          </p>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "1.5rem"
        }}>
          {portals.map((portal) => (
            <div
              key={portal.role}
              onClick={() => handlePortalClick(portal.role)}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "1.15rem",
                padding: "1.65rem",
                cursor: "pointer"
              }}
            >
              {/* Icon & Label */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <div style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "var(--radius-md)",
                  background: "var(--primary-50)",
                  border: "1px solid var(--border-neutral)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--accent-primary)"
                }}>
                  <portal.icon size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: "1.08rem", fontWeight: 750, color: "var(--text-primary)" }}>
                    {portal.label}
                  </h3>
                  <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", fontWeight: 550 }}>
                    {portal.subtitle}
                  </div>
                </div>
              </div>

              {/* Description */}
              <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                {portal.description}
              </p>

              {/* Feature Checklist */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                {portal.features.map((f, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    <CheckCircle2 size={13} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                    <span>{f}</span>
                  </div>
                ))}
              </div>

              {/* Action Button */}
              <div style={{
                marginTop: "auto",
                paddingTop: "1rem",
                borderTop: "1px solid var(--border-light)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "0.82rem",
                fontWeight: 700,
                color: "var(--accent-primary)"
              }}>
                <span>{portal.action}</span>
                <ChevronRight size={15} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 3. HOW THE PLATFORM WORKS ── */}
      <section id="how-it-works" className="panel" style={{ padding: "3rem 2.5rem" }}>
        <div style={{ textAlign: "center", maxWidth: "640px", margin: "0 auto 2.5rem" }}>
          <div style={{ fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--accent-primary)", marginBottom: "0.4rem" }}>
            Clear & Accountable
          </div>
          <h2 style={{ fontSize: "1.85rem", fontWeight: 800 }}>How the Platform Works</h2>
          <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)", marginTop: "0.4rem" }}>
            An integrated hiring pipeline connecting campus placement verification, explainable AI scoring, and automated recruiter screening.
          </p>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "1.75rem"
        }}>
          {[
            {
              step: "01",
              title: "Institutional Clearance",
              role: "College / TPO",
              desc: "The college placement cell verifies academic standing, sets drive eligibility, and approves corporate recruiters before students can apply."
            },
            {
              step: "02",
              title: "Transparent AI Matching",
              role: "AI Engine",
              desc: "The system parses resumes with pdfplumber and applies the 60/25/15 weighted model to calculate exact skill alignment against job criteria."
            },
            {
              step: "03",
              title: "1-Click Application",
              role: "Student",
              desc: "Students submit verified applications directly. n8n automation triggers instant status synchronization and recruiter notification."
            },
            {
              step: "04",
              title: "Structured Screening",
              role: "Recruiter ATS",
              desc: "Hiring teams filter candidates with deterministic match thresholds, review radar scorecards, and advance qualified talent to interviews."
            }
          ].map((item) => (
            <div key={item.step} style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              padding: "1.25rem",
              background: "var(--bg-subtle)",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-neutral)"
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "1.5rem", fontWeight: 850, color: "var(--accent-primary)", letterSpacing: "-0.02em" }}>
                  {item.step}
                </span>
                <span className="badge badge-indigo" style={{ fontSize: "0.68rem" }}>
                  {item.role}
                </span>
              </div>
              <h4 style={{ fontSize: "1rem", fontWeight: 750, color: "var(--text-primary)" }}>{item.title}</h4>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 4. PERSONA HIGHLIGHTS ── */}
      <section style={{ display: "flex", flexDirection: "column", gap: "3.5rem" }}>
        
        {/* For Students */}
        <div id="for-students" style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "3rem",
          alignItems: "center"
        }} className="hero-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <span className="badge badge-indigo" style={{ width: "fit-content" }}>Student Career Workspace</span>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 800 }}>
              Never wonder why you didn't get an interview.
            </h2>
            <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)", lineHeight: 1.65 }}>
              Traditional job portals hide evaluation criteria behind opaque algorithms. Smart Hiring provides clear, explainable feedback on every job match, highlighting your strongest qualifications and exact skill gaps to bridge.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
                <CheckCircle2 size={16} color="var(--accent-primary)" style={{ marginTop: "2px", flexShrink: 0 }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                  <strong>ATS Resume Extraction:</strong> Backend pdfplumber securely parses your technical background into canonical skills.
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
                <CheckCircle2 size={16} color="var(--accent-primary)" style={{ marginTop: "2px", flexShrink: 0 }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                  <strong>AI Mock Interview Coach:</strong> Practice role-specific technical questions tailored directly to the job description.
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
                <CheckCircle2 size={16} color="var(--accent-primary)" style={{ marginTop: "2px", flexShrink: 0 }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                  <strong>Real-Time Tracker:</strong> Follow your application across 5 verified stages from AI Screening to Final Offer.
                </span>
              </div>
            </div>
            <div>
              <button 
                onClick={() => onNavigate("studentLogin")}
                className="btn btn-secondary btn-sm"
              >
                <span>Discover matched opportunities</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="panel" style={{ padding: "1.5rem" }}>
            <div className="flex-between" style={{ marginBottom: "1rem", borderBottom: "1px solid var(--border-light)", paddingBottom: "0.75rem" }}>
              <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>Recent Application Status</span>
              <span className="badge badge-emerald">5-Stage Pipeline</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {[
                { company: "Stripe", role: "AI Fullstack Engineer", status: "Shortlisted", date: "Sep 04", match: 95 },
                { company: "Google DeepMind", role: "Cloud Data Platform Engineer", status: "Interview", date: "Sep 02", match: 91 },
                { company: "Figma", role: "Frontend Interaction Engineer", status: "AI Screened", date: "Aug 29", match: 88 }
              ].map(app => (
                <div key={app.company} style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.75rem 1rem",
                  background: "var(--bg-subtle)",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-neutral)"
                }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "var(--text-primary)" }}>{app.role}</div>
                    <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{app.company} • Submitted {app.date}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--accent-primary)" }}>{app.match}%</span>
                    <span className="badge badge-indigo">{app.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* For Recruiters */}
        <div id="for-recruiters" style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "3rem",
          alignItems: "center"
        }} className="hero-grid">
          
          <div className="panel" style={{ padding: "1.5rem", order: 1 }}>
            <div className="flex-between" style={{ marginBottom: "1rem", borderBottom: "1px solid var(--border-light)", paddingBottom: "0.75rem" }}>
              <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>Recruiter Screening Console</span>
              <span className="badge badge-indigo">1-Click Bulk Screening</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {[
                { name: "Alex Rivera", univ: "Stanford Univ", score: 95, status: "Shortlisted", skills: "React, TS, Python, FastAPI" },
                { name: "Elena Rostova", univ: "MIT", score: 91, status: "Interview", skills: "Go, Kubernetes, Distributed Data" },
                { name: "Marcus Chen", univ: "UC Berkeley", score: 87, status: "AI Screened", skills: "PyTorch, CUDA, Python, C++" }
              ].map(cand => (
                <div key={cand.name} style={{
                  padding: "0.85rem",
                  background: "var(--bg-subtle)",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-neutral)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-primary)" }}>{cand.name}</div>
                    <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{cand.univ} • {cand.skills}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "var(--accent-success)" }}>{cand.score}%</span>
                    <span className="badge badge-emerald">{cand.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", order: 2 }}>
            <span className="badge badge-emerald" style={{ width: "fit-content" }}>Recruiter ATS & Pipeline</span>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 800 }}>
              Recruit with precision, not guesswork.
            </h2>
            <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)", lineHeight: 1.65 }}>
              Review pre-screened campus cohorts with verified GPA clearance. Create job requirements in seconds with GenAI assistance, run bulk compatibility screening against custom score thresholds, and schedule structured interviews.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
                <CheckCircle2 size={16} color="var(--accent-primary)" style={{ marginTop: "2px", flexShrink: 0 }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                  <strong>Deterministic Scoring:</strong> Clear separation between essential requirements (60%) and secondary preferences (25%).
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
                <CheckCircle2 size={16} color="var(--accent-primary)" style={{ marginTop: "2px", flexShrink: 0 }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                  <strong>Kanban Pipeline:</strong> Visual drag-and-drop applicant management from Applied to Offered.
                </span>
              </div>
            </div>
            <div>
              <button 
                onClick={() => switchPersona("recruiter", "rec_1")}
                className="btn btn-secondary btn-sm"
              >
                <span>Launch Recruiter Workspace</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

        </div>

        {/* For Placement Cells */}
        <div id="for-colleges" style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "3rem",
          alignItems: "center"
        }} className="hero-grid">
          
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <span className="badge badge-cyan" style={{ width: "fit-content" }}>College Placement Cell (TPO)</span>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 800 }}>
              Institutional placement governance and drive control.
            </h2>
            <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)", lineHeight: 1.65 }}>
              Enable Training & Placement Officers (TPO) to maintain full oversight of corporate recruiters, approve campus drive schedules, enforce student eligibility thresholds, and monitor departmental placement outcomes.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
                <CheckCircle2 size={16} color="var(--accent-primary)" style={{ marginTop: "2px", flexShrink: 0 }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                  <strong>Student Clearance Control:</strong> Grant or hold placement eligibility based on GPA and disciplinary status.
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
                <CheckCircle2 size={16} color="var(--accent-primary)" style={{ marginTop: "2px", flexShrink: 0 }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                  <strong>Corporate Drive Scheduling:</strong> Host on-campus and virtual hiring drives with verified recruiters.
                </span>
              </div>
            </div>
            <div>
              <button 
                onClick={() => switchPersona("college", "col_1")}
                className="btn btn-secondary btn-sm"
              >
                <span>Open Placement Cell Portal</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="panel" style={{ padding: "1.5rem" }}>
            <div className="flex-between" style={{ marginBottom: "1rem", borderBottom: "1px solid var(--border-light)", paddingBottom: "0.75rem" }}>
              <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>Stanford University • Placement Metrics</span>
              <span className="badge badge-cyan">Tier-1 Institutional Portal</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div style={{ padding: "1rem", background: "var(--bg-subtle)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-neutral)" }}>
                <div style={{ fontSize: "1.75rem", fontWeight: 850, color: "var(--accent-primary)" }}>92.4%</div>
                <div style={{ fontSize: "0.76rem", fontWeight: 650, color: "var(--text-secondary)", marginTop: "0.2rem" }}>Placement Clearance Rate</div>
              </div>
              <div style={{ padding: "1rem", background: "var(--bg-subtle)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-neutral)" }}>
                <div style={{ fontSize: "1.75rem", fontWeight: 850, color: "var(--accent-primary)" }}>120+</div>
                <div style={{ fontSize: "0.76rem", fontWeight: 650, color: "var(--text-secondary)", marginTop: "0.2rem" }}>Authorized Corporate Partners</div>
              </div>
              <div style={{ padding: "1rem", background: "var(--bg-subtle)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-neutral)" }}>
                <div style={{ fontSize: "1.75rem", fontWeight: 850, color: "var(--accent-primary)" }}>18</div>
                <div style={{ fontSize: "0.76rem", fontWeight: 650, color: "var(--text-secondary)", marginTop: "0.2rem" }}>Upcoming Campus Drives</div>
              </div>
              <div style={{ padding: "1rem", background: "var(--bg-subtle)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-neutral)" }}>
                <div style={{ fontSize: "1.75rem", fontWeight: 850, color: "var(--accent-primary)" }}>$158k</div>
                <div style={{ fontSize: "0.76rem", fontWeight: 650, color: "var(--text-secondary)", marginTop: "0.2rem" }}>Average Engineering Package</div>
              </div>
            </div>
          </div>

        </div>

      </section>

      {/* ── 5. EXPLAINABLE AI SCORING MODEL ── */}
      <section id="ai-scoring" className="panel" style={{ padding: "3rem 2.5rem" }}>
        <div style={{ maxWidth: "720px", margin: "0 auto", textAlign: "center", marginBottom: "2.5rem" }}>
          <div style={{ fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--accent-primary)", marginBottom: "0.4rem" }}>
            Transparent AI Architecture
          </div>
          <h2 style={{ fontSize: "1.85rem", fontWeight: 800 }}>
            Explainable AI Resume Intelligence
          </h2>
          <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)", marginTop: "0.4rem" }}>
            Our matching algorithm is strictly deterministic and mathematically transparent. No black-box rejection — every point scored maps directly to verified skills and document quality.
          </p>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "1.5rem"
        }}>
          <div style={{
            padding: "1.5rem",
            background: "var(--bg-subtle)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-neutral)",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem"
          }}>
            <div style={{ fontSize: "2rem", fontWeight: 850, color: "var(--accent-primary)" }}>60%</div>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 750, color: "var(--text-primary)" }}>Essential Skills Match</h4>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
              Core non-negotiable technologies specified by the recruiter. Normalized against canonical variants (e.g. <code>k8s</code> → <code>Kubernetes</code>, <code>reactjs</code> → <code>React</code>).
            </p>
          </div>

          <div style={{
            padding: "1.5rem",
            background: "var(--bg-subtle)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-neutral)",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem"
          }}>
            <div style={{ fontSize: "2rem", fontWeight: 850, color: "var(--accent-primary)" }}>25%</div>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 750, color: "var(--text-primary)" }}>Secondary Skills Fit</h4>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
              Nice-to-have domain expertise, complementary frameworks, and tooling proficiency that accelerate onboarding without blocking qualified applicants.
            </p>
          </div>

          <div style={{
            padding: "1.5rem",
            background: "var(--bg-subtle)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-neutral)",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem"
          }}>
            <div style={{ fontSize: "2rem", fontWeight: 850, color: "var(--accent-primary)" }}>15%</div>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 750, color: "var(--text-primary)" }}>Resume Baseline Quality</h4>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
              Quantifies document clarity, contact completeness, education verification, and work history structure parsed directly from the applicant's PDF.
            </p>
          </div>
        </div>
      </section>

      {/* ── 6. CLOSING CALL TO ACTION ── */}
      <section style={{
        background: "var(--primary-50)",
        border: "1px solid var(--border-neutral)",
        borderRadius: "var(--radius-lg)",
        padding: "3.5rem 2rem",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1.25rem"
      }}>
        <h2 style={{ fontSize: "2.2rem", fontWeight: 800, color: "var(--text-primary)", letterSpacing: "-0.025em" }}>
          Ready to experience modern campus recruitment?
        </h2>
        <p style={{ fontSize: "1rem", color: "var(--text-secondary)", maxWidth: "560px", lineHeight: 1.6 }}>
          Join students, enterprise recruiters, and university placement teams on a single platform built for clarity, speed, and real placement outcomes.
        </p>
        <div style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap", justifyContent: "center", marginTop: "0.5rem" }}>
          <button 
            onClick={() => onNavigate("studentLogin")}
            className="btn btn-primary btn-lg"
          >
            <span>Start as Student</span>
            <ArrowRight size={16} />
          </button>
          <button 
            onClick={onOpenUAGModal}
            className="btn btn-secondary btn-lg"
          >
            <UserCheck size={16} />
            <span>Sign in to your Portal</span>
          </button>
        </div>
      </section>

      <style>{`
        @media (max-width: 900px) {
          .hero-grid {
            grid-template-columns: 1fr !important;
            gap: 2rem !important;
          }
        }
      `}</style>

    </div>
  );
}
