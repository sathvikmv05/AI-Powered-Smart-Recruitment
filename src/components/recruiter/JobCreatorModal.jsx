import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { generateJobDescriptionWithAI } from "../../services/aiEngine";
import { Sparkles, Plus, X, Building2, MapPin, DollarSign, CheckCircle } from "lucide-react";

export function JobCreatorModal({ isOpen, onClose }) {
  const { currentUser, apiKey } = useAuth();
  const { createJob } = useJobs();

  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // Form fields
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState(currentUser?.company || "Tech Innovators");
  const [location, setLocation] = useState("San Francisco, CA / Remote");
  const [salary, setSalary] = useState("$140,000 - $175,000");
  const [experienceLevel, setExperienceLevel] = useState("Early Career (0-2 Yrs)");
  const [description, setDescription] = useState("");
  const [essentialSkills, setEssentialSkills] = useState(["React", "TypeScript", "Python"]);
  const [secondarySkills, setSecondarySkills] = useState(["Docker", "PostgreSQL", "FastAPI"]);
  const [screeningThreshold, setScreeningThreshold] = useState(75);
  const [skillInput, setSkillInput] = useState("");

  const handleGenerateWithAI = async () => {
    if (!aiPrompt.trim()) return;
    setIsGenerating(true);
    try {
      const generated = await generateJobDescriptionWithAI(aiPrompt, title, apiKey);
      if (generated) {
        if (generated.title) setTitle(generated.title);
        if (generated.description) setDescription(generated.description);
        if (generated.salary) setSalary(generated.salary);
        if (generated.essentialSkills) setEssentialSkills(generated.essentialSkills);
        if (generated.secondarySkills) setSecondarySkills(generated.secondarySkills);
        if (generated.screeningThreshold) setScreeningThreshold(generated.screeningThreshold);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddSkill = (type) => {
    if (!skillInput.trim()) return;
    if (type === "essential") {
      setEssentialSkills(prev => [...new Set([...prev, skillInput.trim()])]);
    } else {
      setSecondarySkills(prev => [...new Set([...prev, skillInput.trim()])]);
    }
    setSkillInput("");
  };

  const handleRemoveSkill = (type, skill) => {
    if (type === "essential") {
      setEssentialSkills(prev => prev.filter(s => s !== skill));
    } else {
      setSecondarySkills(prev => prev.filter(s => s !== skill));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    createJob({
      title,
      company,
      location,
      salary,
      experienceLevel,
      description,
      essentialSkills,
      secondarySkills,
      screeningThreshold: Number(screeningThreshold),
      requirements: [
        `Hands-on proficiency in ${essentialSkills.slice(0, 3).join(', ')}`,
        `Familiarity with cloud microservices & scalable design`,
        `Strong collaboration and communication abilities`
      ]
    }, currentUser);

    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Job Posting with GenAI" maxWidth="750px">
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        
        {/* AI Prompt Bar */}
        <div style={{
          background: "linear-gradient(135deg, rgba(99, 102, 241, 0.12) 0%, rgba(139, 92, 246, 0.12) 100%)",
          padding: "1rem",
          borderRadius: "12px",
          border: "1px solid rgba(99, 102, 241, 0.3)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.5rem" }}>
            <Sparkles size={16} color="#818cf8" />
            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#818cf8" }}>GenAI Job Description Assistant:</span>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              type="text"
              className="input-control"
              placeholder="e.g. Need a Senior React & Python Engineer with RAG, vector DBs and cloud experience..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              style={{ fontSize: "0.85rem" }}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleGenerateWithAI}
              disabled={isGenerating || !aiPrompt.trim()}
              style={{ minWidth: "120px" }}
            >
              {isGenerating ? "Generating..." : "Generate ✨"}
            </button>
          </div>
        </div>

        {/* Job Details Form */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "1rem" }}>
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>Role Title</label>
              <input
                type="text"
                className="input-control"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. AI Systems Engineer"
                required
              />
            </div>
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>Company Name</label>
              <input
                type="text"
                className="input-control"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>Location</label>
              <input
                type="text"
                className="input-control"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>Salary Range</label>
              <input
                type="text"
                className="input-control"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>Min AI Match Threshold</label>
              <input
                type="number"
                min="50"
                max="95"
                className="input-control"
                value={screeningThreshold}
                onChange={(e) => setScreeningThreshold(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem", display: "block" }}>Job Description</label>
            <textarea
              className="input-control"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe team mission, expectations, and culture..."
              required
            />
          </div>

          {/* Essential Skills */}
          <div>
            <div className="flex-between" style={{ marginBottom: "0.4rem" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Essential Skills (Weighted 60% in AI Matching)</label>
              <div style={{ display: "flex", gap: "0.4rem" }}>
                <input
                  type="text"
                  className="input-control"
                  placeholder="New skill..."
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  style={{ width: "130px", padding: "0.3rem 0.5rem", fontSize: "0.75rem" }}
                />
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleAddSkill("essential")}>
                  + Add
                </button>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              {essentialSkills.map((s, i) => (
                <span key={i} className="skill-tag matched" style={{ fontSize: "0.75rem" }}>
                  {s}
                  <button type="button" onClick={() => handleRemoveSkill("essential", s)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer" }}>
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex-between" style={{ borderTop: "1px solid var(--border-glass)", paddingTop: "1rem", marginTop: "0.5rem" }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <CheckCircle size={16} /> Publish Job Opening
            </button>
          </div>
        </form>

      </div>
    </Modal>
  );
}
