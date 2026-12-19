import React, { createContext, useContext, useState, useEffect } from "react";
import { initialN8nWorkflows, initialAutomationLogs } from "../services/mockData";
import { webhooksAPI } from "../services/api";

const AutomationContext = createContext();

export function AutomationProvider({ children }) {
  const [workflows, setWorkflows] = useState(initialN8nWorkflows);
  const [logs, setLogs] = useState(initialAutomationLogs);
  const [activeWorkflowId, setActiveWorkflowId] = useState(null);
  const [activeNodeIndex, setActiveNodeIndex] = useState(-1);
  const [isSimulating, setIsSimulating] = useState(false);

  // Sync logs from MongoDB backend
  useEffect(() => {
    async function loadLogs() {
      try {
        const res = await webhooksAPI.getLogs(20);
        if (res.success && Array.isArray(res.logs) && res.logs.length > 0) {
          setLogs(res.logs);
        }
      } catch (e) {
        console.warn("Failed to load automation logs from backend:", e);
      }
    }
    loadLogs();
  }, []);

  // Trigger an n8n automation run with animated node-by-node execution
  const triggerWorkflow = async (workflowId, payload = {}) => {
    const wf = workflows.find(w => w.id === workflowId);
    if (!wf) return;

    setIsSimulating(true);
    setActiveWorkflowId(workflowId);

    // Step through each node with visual delay for interactive demonstration
    for (let i = 0; i < wf.nodes.length; i++) {
      setActiveNodeIndex(i);
      await new Promise(resolve => setTimeout(resolve, 550));
    }

    let serverLog = null;
    try {
      const res = await webhooksAPI.triggerWorkflow(workflowId, payload);
      if (res.success && res.log) {
        serverLog = res.log;
      }
    } catch (e) {
      console.warn("Error sending webhook to server:", e);
    }

    const newLog = serverLog || {
      id: `log_${Date.now()}`,
      workflowId: wf.id,
      workflowName: wf.name,
      timestamp: new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString(),
      status: "SUCCESS",
      executionTimeMs: Math.floor(Math.random() * 250) + 300,
      mode: "local_simulation",
      payload: payload && Object.keys(payload).length > 0 ? payload : {
        event: "Manual Test Trigger",
        status: "Completed successfully",
        nodesExecuted: wf.nodes.length
      }
    };

    setLogs(prev => [newLog, ...prev]);

    // Update execution counter
    setWorkflows(prev => prev.map(w => w.id === workflowId ? { ...w, executionsCount: w.executionsCount + 1 } : w));

    setIsSimulating(false);
    setActiveWorkflowId(null);
    setActiveNodeIndex(-1);

    return newLog;
  };

  const toggleWorkflowStatus = (workflowId) => {
    setWorkflows(prev => prev.map(w => 
      w.id === workflowId ? { ...w, status: w.status === "active" ? "paused" : "active" } : w
    ));
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <AutomationContext.Provider
      value={{
        workflows,
        logs,
        activeWorkflowId,
        activeNodeIndex,
        isSimulating,
        triggerWorkflow,
        toggleWorkflowStatus,
        clearLogs
      }}
    >
      {children}
    </AutomationContext.Provider>
  );
}

export function useAutomation() {
  const context = useContext(AutomationContext);
  if (!context) {
    throw new Error("useAutomation must be used within an AutomationProvider");
  }
  return context;
}
