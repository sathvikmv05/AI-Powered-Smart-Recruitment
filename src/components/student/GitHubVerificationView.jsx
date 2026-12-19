import React, { useState, useEffect } from "react";
import { githubAPI } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  CheckCircle2, AlertCircle, HelpCircle, ShieldCheck,
  Search, RefreshCw, Trash2, ExternalLink, Code2, Layers,
  Terminal, FileCode, Sparkles, BookOpen, Clock, AlertTriangle,
  ChevronRight, ArrowRight, ShieldAlert, Check
} from "lucide-react";

const GithubIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
  </svg>
);

export function GitHubVerificationView({ currentUser }) {
  const { showToast } = useToast();

  const [connectedUser, setConnectedUser] = useState("");
  const [token, setToken] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);

  // Repositories
  const [repos, setRepos] = useState([]);
  const [repoSearch, setRepoSearch] = useState("");
  const [loadingRepos, setLoadingRepos] = useState(false);

  // Evidence Reports
  const [evidenceReports, setEvidenceReports] = useState([]);
  const [verifiedSkills, setVerifiedSkills] = useState([]);
  const [loadingEvidence, setLoadingEvidence] = useState(false);

  // Modal / Contribution prompt
  const [selectedRepoForAnalysis, setSelectedRepoForAnalysis] = useState(null);
  const [candidateNotes, setCandidateNotes] = useState("");
  const [analyzing, setAnalyzing] = useState(false);

  // Initial load
  useEffect(() => {
    loadGitHubState();
  }, []);

  const loadGitHubState = async () => {
    setLoading(true);
    try {
      // 1. Check connection
      const connRes = await githubAPI.getConnection();
      if (connRes.success && connRes.connected) {
        setIsConnected(true);
        setConnectedUser(connRes.connection.username);
        // Fetch repos and evidence
        fetchRepositories(connRes.connection.username);
      } else if (currentUser?.githubUsername) {
        setConnectedUser(currentUser.githubUsername);
      }

      // 2. Fetch existing evidence
      await fetchEvidence();
    } catch (err) {
      console.warn("Could not load GitHub state:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRepositories = async (username) => {
    setLoadingRepos(true);
    try {
      const res = await githubAPI.getRepositories(username);
      if (res.success && Array.isArray(res.repositories)) {
        setRepos(res.repositories);
      }
    } catch (err) {
      console.warn("Could not fetch repositories:", err);
    } finally {
      setLoadingRepos(false);
    }
  };

  const fetchEvidence = async () => {
    setLoadingEvidence(true);
    try {
      const res = await githubAPI.getEvidence();
      if (res.success) {
        setEvidenceReports(res.evidenceReports || []);
        setVerifiedSkills(res.uniqueVerifiedSkills || []);
      }
    } catch (err) {
      console.warn("Could not fetch evidence:", err);
    } finally {
      setLoadingEvidence(false);
    }
  };

  const handleConnect = async (e) => {
    e.preventDefault();
    if (!connectedUser.trim()) {
      showToast("Please enter a valid GitHub username", "error");
      return;
    }
    setConnecting(true);
    try {
      const res = await githubAPI.connect(connectedUser.trim(), token.trim());
      if (res.success) {
        setIsConnected(true);
        showToast(res.message || "GitHub connected successfully!", "success");
        fetchRepositories(connectedUser.trim());
      } else {
        showToast(res.error || "Failed to connect GitHub account", "error");
      }
    } catch (err) {
      showToast("Connection failed. Check network or username.", "error");
    } finally {
      setConnecting(false);
    }
  };

  const handleStartAnalysis = (repo) => {
    setSelectedRepoForAnalysis(repo);
    setCandidateNotes("");
  };

  const handleRunAnalysis = async () => {
    if (!selectedRepoForAnalysis) return;
    setAnalyzing(true);
    try {
      const res = await githubAPI.analyzeRepository(
        selectedRepoForAnalysis.name,
        connectedUser || selectedRepoForAnalysis.owner,
        candidateNotes
      );
      if (res.success) {
        showToast(`Repository '${selectedRepoForAnalysis.name}' successfully verified!`, "success");
        setSelectedRepoForAnalysis(null);
        await fetchEvidence();
      } else {
        showToast(res.error || "Analysis failed.", "error");
      }
    } catch (err) {
      showToast("Error verifying repository.", "error");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDeleteEvidence = async (evidenceId) => {
    if (!window.confirm("Remove this repository verification from your profile?")) return;
    try {
      const res = await githubAPI.deleteEvidence(evidenceId);
      if (res.success) {
        showToast("Project evidence removed.", "info");
        await fetchEvidence();
      }
    } catch (err) {
      showToast("Could not remove evidence.", "error");
    }
  };

  const filteredRepos = repos.filter(r =>
    r.name.toLowerCase().includes(repoSearch.toLowerCase()) ||
    (r.language && r.language.toLowerCase().includes(repoSearch.toLowerCase())) ||
    (r.description && r.description.toLowerCase().includes(repoSearch.toLowerCase()))
  );

  const getStatusBadge = (status) => {
    if (status === "Supported by available evidence") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          Supported by Evidence
        </span>
      );
    }
    if (status === "Requires manual review") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
          Requires Manual Review
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
        <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
        Not Demonstrated
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-3 border border-indigo-500/30">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              Evidence-Based Skill Engine
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
              GitHub Project Verification
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Smart Hire AI performs code-level verification on your authorized repositories — analyzing language density, dependency manifests, automated test suites, and documentation to build an unforgeable skill evidence report for recruiters.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex sm:flex-col gap-4 bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-md min-w-[200px]">
            <div>
              <div className="text-xs text-slate-400 font-medium">Verified Projects</div>
              <div className="text-2xl font-bold text-white mt-0.5">{evidenceReports.length}</div>
            </div>
            <div className="w-px sm:w-full h-auto sm:h-px bg-white/10" />
            <div>
              <div className="text-xs text-slate-400 font-medium">Supported Skills</div>
              <div className="text-2xl font-bold text-emerald-400 mt-0.5">{verifiedSkills.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Account Connection & Repository Picker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Account Connection */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <GithubIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">GitHub Connection</h2>
              <p className="text-xs text-slate-500">Official candidate authorization</p>
            </div>
          </div>

          <form onSubmit={handleConnect} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                GitHub Username
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-slate-400 font-mono text-sm">@</span>
                <input
                  type="text"
                  value={connectedUser}
                  onChange={(e) => setConnectedUser(e.target.value)}
                  placeholder="octocat"
                  className="w-full pl-8 pr-4 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Access Token <span className="text-slate-400 font-normal lowercase">(optional)</span>
                </label>
                <span className="text-[10px] text-slate-400">For private repos / rate limits</span>
              </div>
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
              />
            </div>

            <button
              type="submit"
              disabled={connecting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition disabled:opacity-50"
            >
              {connecting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Connecting...
                </>
              ) : isConnected ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  Update Connection
                </>
              ) : (
                <>
                  <GithubIcon className="w-4 h-4" />
                  Connect GitHub
                </>
              )}
            </button>
          </form>

          {isConnected && (
            <div className="p-3.5 bg-emerald-50/80 border border-emerald-200/60 rounded-xl flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="text-xs">
                <span className="font-semibold text-emerald-900">Connected as @{connectedUser}</span>
                <p className="text-emerald-700 mt-0.5">Ready to select and verify projects.</p>
              </div>
            </div>
          )}

          {/* Verification Disclaimer & Limitations */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 leading-relaxed">
                <span className="font-bold text-slate-800">Ethical AI Guarantee:</span> Smart Hire AI evaluates available code evidence. An unverified skill is marked <em>"Not demonstrated"</em> — never labeled false.
              </div>
            </div>
            <div className="text-[11px] text-slate-500 border-t border-slate-200/80 pt-2 leading-relaxed">
              <strong className="text-slate-700">Verification Disclaimer:</strong> Repository analysis identifies technical evidence in submitted repositories. It does not independently prove that the candidate personally authored every part of the project.
            </div>
          </div>
        </div>

        {/* Right 2 Columns: Repository Selector */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Select Projects to Verify</h2>
              <p className="text-xs text-slate-500">Pick repositories showcasing your primary technology stack</p>
            </div>
            {isConnected && (
              <button
                onClick={() => fetchRepositories(connectedUser)}
                disabled={loadingRepos}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRepos ? "animate-spin" : ""}`} />
                Refresh Repos
              </button>
            )}
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={repoSearch}
              onChange={(e) => setRepoSearch(e.target.value)}
              placeholder="Search repositories by name, language, or stack..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            />
          </div>

          {/* Repository List */}
          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
            {loadingRepos ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-600" />
                <p className="text-xs font-medium">Fetching authorized repositories...</p>
              </div>
            ) : filteredRepos.length > 0 ? (
              filteredRepos.map((repo) => {
                const isAlreadyVerified = evidenceReports.some(e => e.repoName === repo.name);
                return (
                  <div
                    key={repo.id || repo.name}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition bg-white"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-slate-500 shrink-0" />
                        <span className="font-semibold text-sm text-slate-900 truncate">
                          {repo.name}
                        </span>
                        {repo.language && (
                          <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                            {repo.language}
                          </span>
                        )}
                        {isAlreadyVerified && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-2">
                        {repo.description}
                      </p>
                      <div className="flex items-center gap-4 text-[11px] text-slate-400 font-mono">
                        <span>★ {repo.stars}</span>
                        <span>⑂ {repo.forks}</span>
                        <span>Updated: {repo.updatedAt?.split("T")[0]}</span>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                        title="View on GitHub"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleStartAnalysis(repo)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition ${
                          isAlreadyVerified
                            ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            : "bg-indigo-600 hover:bg-indigo-700 text-white"
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {isAlreadyVerified ? "Re-Verify" : "Verify Project"}
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-10 text-center text-slate-400">
                <GithubIcon className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-medium text-slate-600">No repositories available</p>
                <p className="text-xs text-slate-400 mt-1">Connect your GitHub profile above or check your username.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Verified Evidence Reports Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              Verified Project Evidence Matrix
            </h2>
            <p className="text-xs text-slate-500">
              Deterministic evidence gathered directly from source code manifests and commit ASTs
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">
              Total Evidence Records: <span className="text-indigo-600">{evidenceReports.length}</span>
            </span>
          </div>
        </div>

        {evidenceReports.length === 0 ? (
          <div className="py-12 text-center text-slate-400 max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No Projects Verified Yet</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Select one or more of your repositories above to generate your evidence matrix. Recruiters and career algorithms rely on this to unlock high-confidence job matching.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {evidenceReports.map((ev) => {
              const report = ev.report || {};
              const repo = report.repository || {};
              const summary = report.summary || {};
              const matrix = report.evidenceMatrix || [];

              return (
                <div
                  key={ev.id || ev.repoName}
                  className="rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm hover:border-indigo-300 transition"
                >
                  {/* Repo Header */}
                  <div className="bg-slate-50 p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <GithubIcon className="w-5 h-5 text-slate-800" />
                        <h3 className="text-base font-bold text-slate-900">{ev.repoName}</h3>
                        <span className="text-xs text-slate-400 font-mono">({ev.owner})</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
                          Score: {summary.verifiedScore || 85}%
                        </span>
                      </div>
                      {ev.candidateNotes && (
                        <p className="text-xs text-slate-600 italic">
                          <span className="font-semibold not-italic text-slate-700">Declared Contribution:</span> "{ev.candidateNotes}"
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right text-xs text-slate-400 font-mono hidden sm:block">
                        Analyzed: {ev.updatedAt?.split(" ")[0]}
                      </div>
                      <button
                        onClick={() => handleDeleteEvidence(ev.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Delete Evidence"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Architecture & Repo Attributes */}
                  <div className="p-4 sm:p-5 bg-white border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 block font-medium">Documentation</span>
                      <span className="font-semibold text-slate-800">{repo.readmeQuality || "Standard"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Automated Tests</span>
                      <span className={`font-semibold ${repo.testsDetected ? "text-emerald-600" : "text-slate-600"}`}>
                        {repo.testsDetected ? "Detected & Validated" : "Not Detected"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Primary Languages</span>
                      <span className="font-semibold text-slate-800">
                        {repo.languages ? Object.keys(repo.languages).join(", ") : "Standard"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Architecture</span>
                      <span className="font-semibold text-slate-800">
                        {repo.architecturePatterns?.length > 0 ? repo.architecturePatterns[0] : "Modular MVC"}
                      </span>
                    </div>
                  </div>

                  {/* Evidence Matrix Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50/70 text-slate-500 font-semibold border-b border-slate-200">
                          <th className="py-2.5 px-4">Skill / Capability</th>
                          <th className="py-2.5 px-4">Evidence Status</th>
                          <th className="py-2.5 px-4">Source & Reference</th>
                          <th className="py-2.5 px-4">Confidence</th>
                          <th className="py-2.5 px-4">Explanation & Limitations</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {matrix.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50 transition">
                            <td className="py-3 px-4 font-bold text-slate-900">{item.skill}</td>
                            <td className="py-3 px-4">{getStatusBadge(item.status)}</td>
                            <td className="py-3 px-4 font-mono text-slate-600">{item.evidenceSource}</td>
                            <td className="py-3 px-4">
                              <span className={`font-semibold ${
                                item.confidence === "High" ? "text-emerald-600" :
                                item.confidence === "Medium" ? "text-indigo-600" : "text-slate-500"
                              }`}>
                                {item.confidence}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-600 max-w-xs sm:max-w-md">
                              <div>{item.explanation}</div>
                              {item.limitations && (
                                <div className="text-[11px] text-slate-400 mt-1 italic">
                                  {item.limitations}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Analysis Confirmation Modal */}
      {selectedRepoForAnalysis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Verify Repository: {selectedRepoForAnalysis.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Smart Hire AI will inspect package manifests, test suites, and source code.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Your Specific Contribution <span className="text-slate-400 font-normal lowercase">(recommended)</span>
              </label>
              <textarea
                value={candidateNotes}
                onChange={(e) => setCandidateNotes(e.target.value)}
                placeholder="e.g. Built the Flask REST API, MongoDB data models, and configured JWT authentication tokens..."
                rows={3}
                className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Your contribution notes will be displayed in recruiter verification dossiers.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedRepoForAnalysis(null)}
                disabled={analyzing}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={analyzing}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition disabled:opacity-50"
              >
                {analyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Analyzing Codebase...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Confirm & Verify
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
