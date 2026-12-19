import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { useAutomation } from "../../context/AutomationContext";
import { Sparkles, Calendar, Building2, MapPin, DollarSign, CheckCircle, Users } from "lucide-react";

export function CampusDriveSchedulerModal({ isOpen, onClose }) {
  const { currentUser, addNotification } = useAuth();
  const { recruiters, jobs, createCampusDrive } = useJobs();
  const { triggerWorkflow } = useAutomation();

  const [selectedRecruiterId, setSelectedRecruiterId] = useState(recruiters[0]?.id || "rec_1");
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || "job_1");
  const [title, setTitle] = useState("Fall 2026 Campus Placement & AI Hack Drive");
  const [driveDate, setDriveDate] = useState("2026-10-05");
  const [minGpaRequirement, setMinGpaRequirement] = useState(3.5);
  const [venue, setVenue] = useState("Main Campus Auditorium & Virtual n8n Gateway");
  const [salaryOffer, setSalaryOffer] = useState("$150,000 - $185,000 + Equity");
  const [eligibleDepts, setEligibleDepts] = useState(["Computer Science", "Electrical Engineering", "Data Science"]);

  const activeRecruiter = recruiters.find(r => r.id === selectedRecruiterId) || recruiters[0];
  const activeJob = jobs.find(j => j.id === selectedJobId) || jobs[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newDrive = createCampusDrive({
      collegeId: currentUser?.id || "col_1",
      collegeName: currentUser?.name || "Stanford University",
      recruiterId: activeRecruiter.id,
      recruiterName: activeRecruiter.name,
      company: activeRecruiter.company,
      title,
      jobId: activeJob?.id || "job_1",
      driveDate,
      minGpaRequirement: Number(minGpaRequirement),
      eligibleDepartments: eligibleDepts,
      salaryOffer,
      venue
    });

    addNotification("Campus Drive Scheduled", `Scheduled ${title} with ${activeRecruiter.company} for ${driveDate}.`);

    // Trigger n8n Automated Campus Drive Broadcast
    await triggerWorkflow("wf_3", {
      driveId: newDrive.id,
      driveTitle: title,
      company: activeRecruiter.company,
      college: currentUser?.name || "Stanford University",
      date: driveDate,
      minGpa: minGpaRequirement,
      departments: eligibleDepts,
      status: "Broadcast Alert Dispatched to Eligible Students"
    });

    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Schedule On-Campus Recruitment Drive" maxWidth="750px">
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        
        {/* Drive Title */}
        <div>
          <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>
            Drive Title & Theme
          </label>
          <input
            type="text"
            className="input-control"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        {/* Recruiter & Job Link */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>
              Partner Recruiter & Company
            </label>
            <select
              className="input-control"
              value={selectedRecruiterId}
              onChange={(e) => setSelectedRecruiterId(e.target.value)}
            >
              {recruiters.map(r => (
                <option key={r.id} value={r.id}>{r.company} - {r.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>
              Linked Job Role
            </label>
            <select
              className="input-control"
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
            >
              {jobs.map(j => (
                <option key={j.id} value={j.id}>{j.title} ({j.company})</option>
              ))}
            </select>
          </div>
        </div>

        {/* Date, GPA & Venue */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>
              Drive Date
            </label>
            <input
              type="date"
              className="input-control"
              value={driveDate}
              onChange={(e) => setDriveDate(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>
              Minimum GPA Cutoff
            </label>
            <input
              type="number"
              step="0.1"
              min="2.0"
              max="4.0"
              className="input-control"
              value={minGpaRequirement}
              onChange={(e) => setMinGpaRequirement(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>
              Expected Package CTC
            </label>
            <input
              type="text"
              className="input-control"
              value={salaryOffer}
              onChange={(e) => setSalaryOffer(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>
            Campus Venue / Online Assessment Link
          </label>
          <input
            type="text"
            className="input-control"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            required
          />
        </div>

        <div style={{ background: "var(--accent-subtle)", border: "1px solid var(--border-subtle)", borderLeft: "3px solid var(--accent-primary)", padding: "0.85rem 1rem", borderRadius: "var(--radius-md)", fontSize: "0.78rem", color: "var(--text-secondary)" }}>
          <strong>Automated n8n Trigger:</strong> Publishing this campus drive will automatically broadcast interactive calendar invites to all eligible students matching the $\ge$ {minGpaRequirement} GPA requirement.
        </div>

        <div className="flex-between" style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "1rem" }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            <CheckCircle size={16} /> Confirm & Broadcast Campus Drive
          </button>
        </div>

      </form>
    </Modal>
  );
}
