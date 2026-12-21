import React, { useState, useRef } from "react";
import { Modal } from "../common/Modal";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { resumesAPI, studentAPI } from "../../services/api";
import { parseResumeWithAI } from "../../services/aiEngine";
import { Sparkles, FileText, CheckCircle, UploadCloud, AlertCircle, ArrowRight, Upload } from "lucide-react";

export function ResumeParserModal({ isOpen, onClose }) {
  const { currentUser, setCurrentUser, authMode, apiKey } = useAuth();
  const { updateStudentProfile } = useJobs();

  const [inputMode, setInputMode] = useState("file"); // "file" | "text"
  const [selectedFile, setSelectedFile] = useState(null);
  const [resumeText, setResumeText] = useState(currentUser?.resumeText || "");
  const [isParsing, setIsParsing] = useState(false);
  const [parsedResult, setParsedResult] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setUploadError("File exceeds 10MB limit. Please upload a smaller resume.");
        return;
      }
      setSelectedFile(file);
      setUploadError("");
    }
  };

  const handleUploadAndParse = async () => {
    if (!selectedFile && !resumeText.trim()) return;
    setIsParsing(true);
    setUploadError("");

    if (inputMode === "file" && selectedFile) {
      try {
        const res = await resumesAPI.uploadResume(selectedFile);
        if (res.success && res.analysis) {
          setParsedResult(res.analysis);
          setIsParsing(false);
          return;
        }
      } catch (e) {
        console.warn("Backend file upload fallback:", e);
      }
    }

    // Prefer the backend parser so text and file uploads use identical logic.
    try {
      const textToParse = resumeText.trim();
      if (!textToParse) {
        setUploadError("Enter resume text before parsing.");
        return;
      }

      const response = await resumesAPI.parseText(textToParse);
      if (response?.analysis) {
        setParsedResult(response.analysis);
        return;
      }

      throw new Error("Backend parser returned no analysis.");
    } catch (err) {
      try {
        const result = await parseResumeWithAI(resumeText.trim(), apiKey);
        setParsedResult(result);
      } catch (fallbackError) {
        setUploadError("Failed to parse resume text. Please verify formatting.");
        console.error(fallbackError);
      }
    } finally {
      setIsParsing(false);
    }
  };

  const handleApplyToProfile = async () => {
    if (!parsedResult || !currentUser) return;

    const updatedData = {
      skills: parsedResult.extractedSkills || [],
      resumeScore: parsedResult.resumeScore || 0,
      headline: parsedResult.headline || currentUser.headline,
      strengths: parsedResult.strengths || [],
      suggestedImprovements: parsedResult.suggestedImprovements || [],
      resumeText: resumeText || (selectedFile ? `Uploaded File: ${selectedFile.name}` : "")
    };

    updateStudentProfile(currentUser.id, updatedData);
    setCurrentUser(prev => prev ? { ...prev, ...updatedData } : prev);

    if (authMode === "server") {
      try {
        await studentAPI.updateProfile(updatedData);
      } catch (err) {
        console.warn("Could not save parsed resume to server:", err);
      }
    }

    onClose();
  };

  const loadSampleResume = () => {
    setInputMode("text");
    setResumeText(`ALEX RIVERA
Email: alex.rivera@stanford.edu | GitHub: github.com/alexrivera-ai

EDUCATION:
Stanford University - B.S. in Computer Science (GPA: 3.92 / 4.0) | 2026

TECHNICAL SKILLS:
- Languages: Python, TypeScript, JavaScript, SQL, C++
- Frameworks: React, Next.js, Node.js, FastAPI, PyTorch, TailwindCSS, GraphQL
- Cloud & Infrastructure: Docker, AWS, PostgreSQL, Redis, n8n

EXPERIENCE:
Software Engineering Intern | Synthetix AI (2025)
- Architected a multi-modal RAG search pipeline using Python, FastAPI, and Qdrant vector database.
- Built dynamic React frontends with WebSocket streams for 12,000+ active users.`);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="GenAI Resume Scanner & Skill Extractor" maxWidth="750px">
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        
        {/* Toggle Mode: File Upload vs Text Paste */}
        <div className="flex-between">
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              type="button"
              onClick={() => setInputMode("file")}
              className={`btn btn-sm ${inputMode === "file" ? "btn-primary" : "btn-secondary"}`}
              style={{ fontSize: "0.8rem" }}
            >
              <UploadCloud size={14} /> Upload PDF / TXT
            </button>
            <button
              type="button"
              onClick={() => setInputMode("text")}
              className={`btn btn-sm ${inputMode === "text" ? "btn-primary" : "btn-secondary"}`}
              style={{ fontSize: "0.8rem" }}
            >
              <FileText size={14} /> Paste Resume Text
            </button>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadSampleResume} style={{ fontSize: "0.78rem" }}>
            Load Sample
          </button>
        </div>

        {uploadError && (
          <div style={{ padding: "0.6rem 0.8rem", background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", borderRadius: "8px", color: "#f87171", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <AlertCircle size={15} /> {uploadError}
          </div>
        )}

        {inputMode === "file" ? (
          <div 
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: "2px dashed var(--border-subtle)",
              borderRadius: "var(--radius-lg)",
              padding: "2rem 1.5rem",
              textAlign: "center",
              cursor: "pointer",
              background: "var(--bg-primary)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "0.6rem"
            }}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept=".pdf,.txt,.docx" 
              style={{ display: "none" }} 
            />
            <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "var(--accent-subtle)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Upload size={22} color="var(--accent-primary)" />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.95rem", color: "var(--text-primary)" }}>
                {selectedFile ? selectedFile.name : "Click to browse or drop your resume here"}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>
                Supports PDF, TXT, or DOCX up to 10MB • Securely parsed with python pdfplumber
              </div>
            </div>
            {selectedFile && (
              <span className="badge badge-emerald" style={{ fontSize: "0.75rem", marginTop: "4px" }}>
                ✓ Ready for AI Extraction ({(selectedFile.size / 1024).toFixed(1)} KB)
              </span>
            )}
          </div>
        ) : (
          <div>
            <textarea
              className="input-control"
              rows={8}
              placeholder="Paste raw resume text, education, skills, and work history here..."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              style={{ fontFamily: "monospace", fontSize: "0.8rem", lineHeight: "1.4" }}
            />
          </div>
        )}

        <div className="flex-between">
          <button 
            type="button" 
            className="btn btn-primary"
            onClick={handleUploadAndParse}
            disabled={isParsing || (inputMode === "file" && !selectedFile) || (inputMode === "text" && !resumeText.trim())}
          >
            {isParsing ? (
              <>
                <Sparkles size={16} className="pulse-glow" />
                Extracting & Analyzing with AI...
              </>
            ) : (
              <>
                <Sparkles size={16} /> Run Resume Parsing & ATS Scoring
              </>
            )}
          </button>
        </div>

        {/* Results Card */}
        {parsedResult && (
          <div className="panel" style={{ padding: "1.25rem", marginTop: "0.5rem", border: "1px solid var(--border-subtle)", background: "var(--bg-primary)" }}>
            <div className="flex-between" style={{ marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <CheckCircle size={20} color="var(--accent-primary)" />
                <span style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--text-primary)" }}>AI Extraction Complete</span>
              </div>
              <span className="badge badge-emerald" style={{ fontSize: "0.85rem", padding: "0.35rem 0.75rem" }}>
                ATS Quality Score: {parsedResult.resumeScore} / 100
              </span>
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>
                Extracted Skills ({parsedResult.extractedSkills.length}):
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.5rem" }}>
                {parsedResult.extractedSkills.map((skill, i) => (
                  <span key={i} className="skill-tag matched">
                    ✓ {skill}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.25rem" }}>
              <div>
                <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--accent-primary)" }}>✨ Key Identified Strengths</span>
                <ul style={{ paddingLeft: "1.2rem", fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "0.3rem" }}>
                  {parsedResult.strengths?.map((str, i) => (
                    <li key={i} style={{ marginBottom: "0.25rem" }}>{str}</li>
                  ))}
                </ul>
              </div>

              <div>
                <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#d97706" }}>💡 AI Optimization Tips</span>
                <ul style={{ paddingLeft: "1.2rem", fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "0.3rem" }}>
                  {parsedResult.suggestedImprovements?.map((imp, i) => (
                    <li key={i} style={{ marginBottom: "0.25rem" }}>{imp}</li>
                  ))}
                </ul>
              </div>
            </div>

            <button 
              className="btn btn-primary" 
              onClick={handleApplyToProfile}
              style={{ width: "100%" }}
            >
              <CheckCircle size={16} /> Apply Extracted Skills to Candidate Profile
            </button>
          </div>
        )}

      </div>
    </Modal>
  );
}
