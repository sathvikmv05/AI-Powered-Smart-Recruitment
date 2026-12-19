import React, { useState } from "react";
import { useAutomation } from "../../context/AutomationContext";
import { 
  Play, CheckCircle, Activity, Cpu, Sparkles, Filter, 
  Bell, Mail, Calendar, Clock, RefreshCw, Layers, Terminal, ChevronRight,
  Download, ShieldCheck, Webhook, Code
} from "lucide-react";

export function N8nWorkflowView() {
  const { 
    workflows, logs, activeWorkflowId, activeNodeIndex, 
    isSimulating, triggerWorkflow, toggleWorkflowStatus, clearLogs 
  } = useAutomation();

  const [selectedWorkflowId, setSelectedWorkflowId] = useState(workflows[0]?.id || "wf_1");
  const [selectedLog, setSelectedLog] = useState(null);
  const [showConfig, setShowConfig] = useState(false);

  const activeWf = workflows.find(w => w.id === selectedWorkflowId) || workflows[0];

  const getNodeIcon = (type) => {
    switch (type) {
      case "trigger": return <Activity size={18} color="#818cf8" />;
      case "ai": return <Sparkles size={18} color="#ec4899" />;
      case "compute": return <Cpu size={18} color="#38bdf8" />;
      case "filter": return <Filter size={18} color="#fbbf24" />;
      case "notification": return <Bell size={18} color="#34d399" />;
      default: return <CheckCircle size={18} color="#a78bfa" />;
    }
  };

  const handleTestRun = () => {
    triggerWorkflow(activeWf.id, {
      testRunner: "Administrator Console",
      triggerType: "Manual Interactive Test",
      sampleCandidate: "Alex Rivera",
      jobMatched: "AI Fullstack Engineer @ Stripe",
      evaluatedScore: 95
    });
  };

  const handleDownloadWorkflowJson = () => {
    const element = document.createElement("a");
    const file = new Blob([JSON.stringify(activeWf, null, 2)], { type: "application/json" });
    element.href = URL.createObjectURL(file);
    element.download = `${activeWf.name.toLowerCase().replace(/[^a-z0-9]/g, "_")}.json`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {/* Header & Controls */}
      <div className="panel" style={{ padding: "1.5rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Layers size={22} color="var(--accent-primary)" />
              <h2 style={{ fontSize: "1.35rem", fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>n8n Automation Pipeline & Webhook Engine</h2>
            </div>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
              Visual workflow orchestrator automating candidate resume screening, threshold filtering, and recruiter notifications.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowConfig(!showConfig)}
              style={{ fontSize: "0.78rem" }}
            >
              <Webhook size={14} color="var(--accent-primary)" /> Webhook API Specs
            </button>

            <button
              className="btn btn-secondary btn-sm"
              onClick={handleDownloadWorkflowJson}
              title="Download n8n production JSON template"
              style={{ fontSize: "0.78rem" }}
            >
              <Download size={14} color="#16a34a" /> Export Workflow JSON
            </button>

            <select
              className="input-control"
              value={selectedWorkflowId}
              onChange={(e) => setSelectedWorkflowId(e.target.value)}
              style={{ width: "auto", minWidth: "220px", fontSize: "0.85rem", padding: "0.45rem 0.65rem" }}
            >
              {workflows.map(w => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>

            <button
              className="btn btn-primary"
              onClick={handleTestRun}
              disabled={isSimulating}
              style={{ minWidth: "150px" }}
            >
              {isSimulating ? (
                <>
                  <RefreshCw size={15} className="pulse-glow" /> Executing Flow...
                </>
              ) : (
                <>
                  <Play size={15} fill="currentColor" /> Trigger Test Run
                </>
              )}
            </button>
          </div>
        </div>

        {/* Webhook API Specifications collapsible panel */}
        {showConfig && (
          <div style={{ marginTop: "1.25rem", padding: "1rem", background: "var(--bg-primary)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-subtle)", fontSize: "0.78rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontWeight: 700, color: "var(--accent-primary)", marginBottom: "0.4rem" }}>
              <ShieldCheck size={16} /> Genuine n8n Inbound Webhook Specification
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", color: "var(--text-secondary)" }}>
              <div>
                <strong>Callback Endpoint:</strong> <code style={{ color: "#16a34a" }}>POST /api/v1/webhooks/n8n/callback</code><br />
                <strong>Auth Header:</strong> <code style={{ color: "var(--accent-primary)" }}>X-N8N-Webhook-Secret: n8n_secret_token_smarthire_2026</code><br />
                <strong>Idempotency:</strong> Safe retry supported via <code style={{ color: "#d97706" }}>idempotencyKey</code>
              </div>
              <div>
                <strong>Payload Schema:</strong>
                <pre style={{ margin: "4px 0 0", color: "var(--accent-primary)", fontSize: "0.72rem" }}>
                  {`{ "applicationId": "app_1", "status": "Shortlisted", "score": 95, "idempotencyKey": "evt_uuid" }`}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Workflow Node Diagram */}
      <div className="panel" style={{ padding: "2rem 1.5rem", overflowX: "auto" }}>
        <div className="flex-between" style={{ marginBottom: "1.5rem" }}>
          <div>
            <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Trigger Event:
            </span>
            <code style={{ marginLeft: "0.5rem", background: "var(--bg-primary)", padding: "0.25rem 0.55rem", borderRadius: "var(--radius-sm)", fontSize: "0.8rem", color: "var(--accent-primary)", border: "1px solid var(--border-subtle)" }}>
              {activeWf.trigger}
            </code>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span className="badge badge-indigo">{activeWf.nodes.length} Nodes</span>
            <span className="badge badge-emerald">{activeWf.executionsCount} Total Executions</span>
          </div>
        </div>

        {/* Nodes Grid / Flow */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          padding: "1rem 0",
          minWidth: "700px"
        }}>
          {activeWf.nodes.map((node, index) => {
            const isCurrentlyRunning = activeWorkflowId === activeWf.id && activeNodeIndex === index;
            const hasPassed = activeWorkflowId === activeWf.id && activeNodeIndex > index;

            return (
              <React.Fragment key={node.id}>
                {/* Single Node Card */}
                <div 
                  className={`card ${isCurrentlyRunning ? "node-active" : ""}`}
                  style={{
                    flex: "1 1 180px",
                    minWidth: "180px",
                    padding: "1.1rem",
                    border: isCurrentlyRunning 
                      ? "2px solid var(--accent-primary)" 
                      : (hasPassed ? "1px solid #16a34a" : "1px solid var(--border-subtle)"),
                    background: isCurrentlyRunning 
                      ? "rgba(15, 118, 110, 0.08)" 
                      : (hasPassed ? "rgba(22, 163, 74, 0.05)" : "var(--bg-surface)"),
                    transition: "all 0.3s ease"
                  }}
                >
                  <div className="flex-between" style={{ marginBottom: "0.5rem" }}>
                    <div style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "var(--radius-sm)",
                      background: "var(--bg-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid var(--border-subtle)"
                    }}>
                      {getNodeIcon(node.type)}
                    </div>
                    <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)" }}>
                      Step {index + 1}
                    </span>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: "0.85rem", marginBottom: "0.25rem", color: "var(--text-primary)" }}>
                    {node.label}
                  </div>
                  <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", lineHeight: 1.4 }}>
                    {node.desc}
                  </div>

                  {isCurrentlyRunning && (
                    <div style={{ marginTop: "0.5rem", fontSize: "0.7rem", color: "var(--accent-primary)", fontWeight: 700 }}>
                      ⚡ Processing node...
                    </div>
                  )}
                </div>

                {/* Connector Arrow */}
                {index < activeWf.nodes.length - 1 && (
                  <div style={{ color: hasPassed || isCurrentlyRunning ? "var(--accent-primary)" : "var(--border-subtle)" }}>
                    <ChevronRight size={20} />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Live Automation Logs & Webhook Inspector */}
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "1.5rem" }}>
        
        {/* Execution Log Table */}
        <div className="panel" style={{ padding: "1.5rem" }}>
          <div className="flex-between" style={{ marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Terminal size={18} color="var(--accent-primary)" />
              <h3 style={{ fontSize: "1.05rem", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>Real-Time Execution Logs</h3>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={clearLogs} style={{ fontSize: "0.72rem" }}>
              Clear Logs
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxHeight: "300px", overflowY: "auto" }}>
            {logs.map(log => {
              const isLive = log.mode === "live_n8n" || log.mode === "n8n_inbound_webhook";
              return (
                <div
                  key={log.id || log._id}
                  onClick={() => setSelectedLog(log)}
                  className="card"
                  style={{
                    padding: "0.75rem",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderColor: (selectedLog?.id === log.id || selectedLog?._id === log._id) ? "var(--accent-primary)" : "var(--border-subtle)"
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.82rem", color: "var(--text-primary)" }}>{log.workflowName}</span>
                      <span className={`badge ${isLive ? "badge-cyan" : "badge-indigo"}`} style={{ fontSize: "0.62rem" }}>
                        {isLive ? "Live n8n Webhook" : "Simulation Run"}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>
                      {log.timestamp} • {log.executionTimeMs}ms
                    </div>
                  </div>
                  <span className="badge badge-emerald">{log.status}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* JSON Payload Inspector */}
        <div className="panel" style={{ padding: "1.5rem" }}>
          <div className="flex-between" style={{ marginBottom: "0.75rem" }}>
            <h3 style={{ fontSize: "1.05rem", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>Webhook Payload Inspector</h3>
            <span className="badge badge-indigo">
              {selectedLog?.mode === "live_n8n" ? "Live n8n Event" : "JSON Schema"}
            </span>
          </div>

          <pre style={{
            background: "var(--bg-primary)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-md)",
            padding: "1rem",
            fontSize: "0.75rem",
            color: "var(--accent-primary)",
            fontFamily: "monospace",
            maxHeight: "280px",
            overflowY: "auto",
            lineHeight: 1.4
          }}>
            {JSON.stringify(selectedLog ? selectedLog.payload : (logs[0]?.payload || { status: "Awaiting execution..." }), null, 2)}
          </pre>
        </div>

      </div>

    </div>
  );
}
