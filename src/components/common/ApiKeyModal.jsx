import React, { useState } from "react";
import { Modal } from "./Modal";
import { useAuth } from "../../context/AuthContext";
import { Sparkles, Key, CheckCircle, ShieldAlert, Cpu } from "lucide-react";

export function ApiKeyModal({ isOpen, onClose }) {
  const { apiKey, updateApiKey } = useAuth();
  const [tempKey, setTempKey] = useState(apiKey);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updateApiKey(tempKey);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1000);
  };

  const handleUseBuiltIn = () => {
    setTempKey("");
    updateApiKey("");
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="AI Intelligence Layer Configuration">
      <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        
        {/* Status card */}
        <div style={{
          padding: "1rem",
          borderRadius: "var(--radius-md)",
          background: apiKey ? "var(--accent-success-bg)" : "var(--primary-50)",
          border: `1px solid ${apiKey ? "var(--accent-success-border)" : "var(--border-neutral)"}`,
          display: "flex",
          alignItems: "flex-start",
          gap: "0.75rem"
        }}>
          {apiKey ? <Sparkles size={18} color="var(--accent-success)" /> : <Cpu size={18} color="var(--accent-primary)" />}
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.88rem", color: apiKey ? "var(--accent-success)" : "var(--accent-primary)" }}>
              {apiKey ? "Live Google Gemini 1.5 Integration Active" : "Built-in High-Fidelity NLP Engine Active"}
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "2px", lineHeight: 1.5 }}>
              {apiKey 
                ? "Resumes and job descriptions are processed with live Google Gemini API calls."
                : "The system runs deterministic weighted matching, canonical taxonomy extraction, and simulated GenAI features without external dependencies."}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="gemini-key">
            Google Gemini API Key (Optional)
          </label>
          <div style={{ position: "relative" }}>
            <input 
              id="gemini-key"
              type="password"
              className="input-control"
              placeholder="AIzaSy..."
              value={tempKey}
              onChange={(e) => setTempKey(e.target.value)}
              style={{ paddingLeft: "2.3rem" }}
            />
            <Key size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          </div>
          <span style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginTop: "0.35rem", display: "block" }}>
            Keys are stored locally in your browser session and are never transmitted to unauthorized endpoints.
          </span>
        </div>

        {savedSuccess && (
          <div style={{ color: "var(--accent-success)", fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <CheckCircle size={15} /> AI configuration successfully saved!
          </div>
        )}

        <div className="flex-between" style={{ marginTop: "0.5rem" }}>
          <button 
            type="button" 
            className="btn btn-secondary btn-sm"
            onClick={handleUseBuiltIn}
          >
            Reset to Built-in Engine
          </button>

          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Save Configuration
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
