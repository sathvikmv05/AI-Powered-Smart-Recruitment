import React, { useState, useEffect } from "react";
import { assessmentsAPI } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  Code, Terminal, CheckCircle2, AlertCircle, Play, Send,
  RefreshCw, History, ShieldAlert, Award, FileCode, Check,
  ChevronRight, Clock, HelpCircle, Layers
} from "lucide-react";

export function CodingAssessmentView({ currentUser }) {
  const { showToast } = useToast();

  const [problems, setProblems] = useState([]);
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [language, setLanguage] = useState("python");
  const [sourceCode, setSourceCode] = useState("");
  const [loading, setLoading] = useState(true);

  // Execution states
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);

  // History
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState("editor"); // "editor" | "history"

  useEffect(() => {
    loadProblems();
    loadHistory();
  }, []);

  const loadProblems = async () => {
    setLoading(true);
    try {
      const res = await assessmentsAPI.getProblems();
      if (res.success && res.problems && res.problems.length > 0) {
        setProblems(res.problems);
        selectProblem(res.problems[0], "python");
      }
    } catch (err) {
      console.warn("Could not load problems:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const res = await assessmentsAPI.getResults();
      if (res.success && res.results) {
        setHistory(res.results);
      }
    } catch (err) {
      console.warn("Could not load history:", err);
    }
  };

  const selectProblem = (prob, lang = language) => {
    setSelectedProblem(prob);
    setRunResult(null);
    setSubmitResult(null);
    const starter = prob?.starterTemplates?.[lang] || "# Write your solution here\n";
    setSourceCode(starter);
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (selectedProblem) {
      const starter = selectedProblem.starterTemplates?.[newLang] || "";
      setSourceCode(starter);
    }
  };

  const handleRunCode = async () => {
    if (!selectedProblem) return;
    setRunning(true);
    setRunResult(null);
    try {
      const res = await assessmentsAPI.runCode(selectedProblem.id, language, sourceCode);
      if (res.success && res.runResult) {
        setRunResult(res.runResult);
        if (res.runResult.allPassed) {
          showToast("All public test cases passed!", "success");
        } else {
          showToast("Some test cases failed. Inspect outputs below.", "info");
        }
      } else {
        showToast(res.error || "Execution failed.", "error");
      }
    } catch (err) {
      showToast("Sandbox execution error.", "error");
    } finally {
      setRunning(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!selectedProblem) return;
    setSubmitting(true);
    setSubmitResult(null);
    try {
      const res = await assessmentsAPI.submitSolution(selectedProblem.id, language, sourceCode);
      if (res.success && res.submission) {
        setSubmitResult(res.submission);
        if (res.submission.score >= 70) {
          showToast(`Assessment Passed! ${res.submission.score}% verified.`, "success");
        } else {
          showToast(`Score: ${res.submission.score}%. Minimum 70% required to pass.`, "info");
        }
        await loadHistory();
      } else {
        showToast(res.error || "Submission failed.", "error");
      }
    } catch (err) {
      showToast("Error evaluating submission in sandbox.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-600" />
        <p className="text-sm font-medium text-slate-600">Initializing isolated coding sandbox...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-2 border border-indigo-500/30">
              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
              Isolated Subprocess Sandbox
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              Practical Coding Assessments
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl">
              Solve real-world algorithmic challenges in an isolated sandbox environment. Passing scores (&gt;= 70%) directly verify technical competencies in your recruiter candidate dossier.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-white/10 p-1.5 rounded-xl border border-white/10 shrink-0">
            <button
              onClick={() => setActiveTab("editor")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === "editor" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-300 hover:text-white"
              }`}
            >
              Coding Editor
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === "history" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-300 hover:text-white"
              }`}
            >
              Assessment History ({history.length})
            </button>
          </div>
        </div>
      </div>

      {activeTab === "history" ? (
        /* History View */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Your Submission History</h2>
              <p className="text-xs text-slate-500">Verified benchmark assessments evaluated in the sandbox</p>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Terminal className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-sm font-medium text-slate-700">No submissions recorded yet</p>
              <p className="text-xs text-slate-500">Complete an assessment to establish verified proof of coding skill.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.map((h, i) => (
                <div key={h.id || i} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{h.problemTitle}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-700">
                        {h.language}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {h.category} • Evaluated on {h.date?.split(" ")[0]}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                      h.score >= 70 ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}>
                      {h.score >= 70 ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                      {h.score}% Passed ({h.passedCount}/{h.totalCount})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Code Editor Grid */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Problem List & Spec (4 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Problem Selector Dropdown */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Select Assessment Problem
              </label>
              <select
                value={selectedProblem?.id || ""}
                onChange={(e) => {
                  const prob = problems.find(p => p.id === e.target.value);
                  if (prob) selectProblem(prob, language);
                }}
                className="w-full p-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {problems.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.difficulty}] {p.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Problem Description Panel */}
            {selectedProblem && (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    selectedProblem.difficulty === "Easy" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                    selectedProblem.difficulty === "Medium" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                    "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}>
                    {selectedProblem.difficulty}
                  </span>
                  <span className="text-slate-400 font-medium">
                    {selectedProblem.category}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-900">{selectedProblem.title}</h2>
                  <p className="text-slate-600 mt-2 whitespace-pre-wrap leading-relaxed text-xs">
                    {selectedProblem.description}
                  </p>
                </div>

                {/* Example Public Test Cases */}
                {selectedProblem.testCases && selectedProblem.testCases.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <span className="font-bold text-slate-700 block">Sample Test Case:</span>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] space-y-1">
                      <div><strong className="text-slate-600">Input:</strong> {selectedProblem.testCases[0].input.replace("\n", " | ")}</div>
                      <div><strong className="text-slate-600">Expected:</strong> {selectedProblem.testCases[0].expectedOutput}</div>
                    </div>
                  </div>
                )}

                {/* Sandbox Security Guarantee */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2 text-[11px] text-slate-500">
                  <ShieldAlert className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>
                    Solutions execute in an isolated temporary container with a 4.0s timeout limit. No arbitrary file system access allowed.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Code Editor & Execution Results (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Editor Toolbar */}
            <div className="bg-slate-900 rounded-2xl p-4 shadow-sm text-white space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Sandbox Code Editor</span>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="px-2.5 py-1 text-xs bg-slate-800 text-white border border-slate-700 rounded-lg outline-none"
                  >
                    <option value="python">Python 3 (Isolated)</option>
                    <option value="javascript">JavaScript (Node.js)</option>
                  </select>
                  <button
                    onClick={() => selectProblem(selectedProblem, language)}
                    className="px-2 py-1 text-xs text-slate-400 hover:text-white rounded transition"
                    title="Reset starter template"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Code Textarea */}
              <textarea
                value={sourceCode}
                onChange={(e) => setSourceCode(e.target.value)}
                rows={14}
                spellCheck={false}
                className="w-full p-3 font-mono text-xs bg-slate-950 text-indigo-100 rounded-xl border border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-400 leading-relaxed resize-y"
              />

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-400 font-mono">
                  {sourceCode.split("\n").length} lines • {language}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRunCode}
                    disabled={running || submitting}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition disabled:opacity-50"
                  >
                    {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                    Run Public Tests
                  </button>
                  <button
                    onClick={handleFinalSubmit}
                    disabled={running || submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition disabled:opacity-50"
                  >
                    {submitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Submit & Evaluate
                  </button>
                </div>
              </div>
            </div>

            {/* Execution / Evaluation Results Display */}
            {(runResult || submitResult) && (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Terminal className="w-4 h-4 text-indigo-600" />
                    <span>
                      {submitResult ? "Final Evaluation Report" : "Dry-Run Test Results"}
                    </span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    (submitResult?.score >= 70 || runResult?.allPassed)
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}>
                    {submitResult ? `${submitResult.score}% Benchmark Met` : (runResult?.allPassed ? "All Passed" : "Needs Review")}
                  </span>
                </div>

                {/* Test case rows */}
                <div className="space-y-2">
                  {(submitResult?.testCaseResults || runResult?.testCaseResults || []).map((tc, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                        tc.passed ? "bg-emerald-50/40 border-emerald-200 text-emerald-950" : "bg-rose-50/40 border-rose-200 text-rose-950"
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 font-semibold">
                          {tc.passed ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
                          <span>Test Case #{tc.testCaseNumber} {tc.isHidden ? "(Hidden Verification)" : "(Sample)"}</span>
                        </div>
                        {!tc.isHidden && tc.input && (
                          <div className="font-mono text-[11px] text-slate-600">
                            Input: {tc.input} | Expected: {tc.expectedOutput} | Actual: {tc.actualOutput}
                          </div>
                        )}
                        {tc.error && (
                          <div className="font-mono text-[11px] text-rose-600 mt-1">
                            Error: {tc.error}
                          </div>
                        )}
                      </div>

                      <div className="font-mono text-[10px] text-slate-400">
                        {tc.executionTimeMs} ms
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
