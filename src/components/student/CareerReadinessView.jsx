import React, { useState, useEffect } from "react";
import { readinessAPI, roadmapAPI } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  TrendingUp, Award, CheckCircle2, AlertCircle, HelpCircle,
  RefreshCw, ChevronRight, Sparkles, BookOpen, ShieldCheck,
  Target, Layers, ArrowUpRight, BarChart3, Info
} from "lucide-react";

export function CareerReadinessView({ currentUser, onNavigateToRoadmap, onNavigateToAssessments }) {
  const { showToast } = useToast();

  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(
    currentUser?.targetRole || currentUser?.preferredJobRole || "Full Stack Developer"
  );
  const [readiness, setReadiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);

  useEffect(() => {
    loadRolesAndReadiness();
  }, []);

  const loadRolesAndReadiness = async () => {
    setLoading(true);
    try {
      const [rolesRes, readRes] = await Promise.allSettled([
        readinessAPI.getRoles(),
        readinessAPI.getReadiness()
      ]);

      if (rolesRes.status === "fulfilled" && rolesRes.value.success) {
        setRoles(rolesRes.value.roles || []);
      }

      if (readRes.status === "fulfilled" && readRes.value.success && readRes.value.readiness) {
        setReadiness(readRes.value.readiness);
        if (readRes.value.readiness.targetRole) {
          setSelectedRole(readRes.value.readiness.targetRole);
        }
      }
    } catch (err) {
      console.warn("Could not load career readiness:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (newRole) => {
    setSelectedRole(newRole);
    setEvaluating(true);
    try {
      const res = await readinessAPI.evaluate(newRole);
      if (res.success && res.readiness) {
        setReadiness(res.readiness);
        showToast(`Readiness evaluated for ${newRole}!`, "success");
      }
    } catch (err) {
      showToast("Evaluation failed. Check network connection.", "error");
    } finally {
      setEvaluating(false);
    }
  };

  const handleReevaluate = async () => {
    setEvaluating(true);
    try {
      const res = await readinessAPI.evaluate(selectedRole);
      if (res.success && res.readiness) {
        setReadiness(res.readiness);
        showToast("Readiness recalculated with latest verified evidence!", "success");
      }
    } catch (err) {
      showToast("Recalculation failed.", "error");
    } finally {
      setEvaluating(false);
    }
  };

  const getTierColor = (tier = "") => {
    if (tier.includes("Advanced")) return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (tier.includes("Intermediate")) return "bg-indigo-50 text-indigo-700 border-indigo-200";
    if (tier.includes("Developing")) return "bg-amber-50 text-amber-700 border-amber-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  };

  const getGapBadge = (gap) => {
    if (gap === "None") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" /> Benchmarked
        </span>
      );
    }
    if (gap === "Medium") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertCircle className="w-3.5 h-3.5" /> Moderate Gap
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <AlertCircle className="w-3.5 h-3.5" /> High Priority Gap
      </span>
    );
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-600" />
        <p className="text-sm font-medium text-slate-600">Calculating evidence-backed career readiness...</p>
      </div>
    );
  }

  const score = readiness?.overallReadinessScore || 70;
  const breakdown = readiness?.skillBreakdown || [];
  const methodology = readiness?.scoringMethodology || {};

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-wider border border-indigo-500/30">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
              Role Benchmark Framework
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              AI Career Readiness Engine
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed">
              Transparent, deterministic readiness evaluation for your target career role. Synthesizes student self-declaration, parsed resume credentials, verified GitHub repository manifests, and practical coding assessments.
            </p>
          </div>

          {/* Role Selector Card */}
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/15 min-w-[240px] space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
              Target Job Role
            </label>
            <select
              value={selectedRole}
              onChange={(e) => handleRoleChange(e.target.value)}
              disabled={evaluating}
              className="w-full px-3 py-2 text-sm bg-slate-900/90 text-white border border-white/20 rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none"
            >
              {roles.map((r) => (
                <option key={r.role} value={r.role} className="bg-slate-900 text-white">
                  {r.title}
                </option>
              ))}
            </select>
            <div className="text-[11px] text-slate-400">
              7 standard institutional career frameworks
            </div>
          </div>
        </div>
      </div>

      {/* Main Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Readiness Score Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Readiness Score</span>
            <Target className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold text-slate-900">{score}%</span>
            <span className="text-xs font-semibold text-slate-500">/ 100</span>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${getTierColor(readiness?.readinessTier)}`}>
            <Award className="w-3.5 h-3.5" />
            {readiness?.readinessTier || "Developing Candidate"}
          </span>
        </div>

        {/* Meeting Requirements */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Skills Benchmarked</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="my-3">
            <span className="text-4xl font-extrabold text-emerald-600">
              {methodology.skillsMeetingRequirements ?? 0}
            </span>
            <span className="text-xs text-slate-400 ml-1.5 font-medium">skills verified</span>
          </div>
          <p className="text-xs text-slate-500">Meets or exceeds role benchmarks</p>
        </div>

        {/* Needing Improvement */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Identified Gaps</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="my-3">
            <span className="text-4xl font-extrabold text-amber-600">
              {methodology.skillsRequiringImprovement ?? 0}
            </span>
            <span className="text-xs text-slate-400 ml-1.5 font-medium">skills to improve</span>
          </div>
          <p className="text-xs text-slate-500">Targeted by personalized roadmap</p>
        </div>

        {/* Unassessed Skills */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Missing Evidence</span>
            <HelpCircle className="w-4 h-4 text-slate-400" />
          </div>
          <div className="my-3">
            <span className="text-4xl font-extrabold text-slate-700">
              {methodology.unassessedSkills ?? 0}
            </span>
            <span className="text-xs text-slate-400 ml-1.5 font-medium">unverified</span>
          </div>
          <p className="text-xs text-slate-500">Awaiting GitHub project or test proof</p>
        </div>
      </div>

      {/* Methodology Notice */}
      <div className="p-4 bg-indigo-50/70 border border-indigo-200/70 rounded-2xl flex items-start gap-3">
        <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div className="text-xs text-indigo-950 leading-relaxed space-y-1">
          <p className="font-bold">Transparent Scoring Guarantee:</p>
          <p>
            {methodology.formula || "Weighted sum: GitHub codebase proof (1.2x), Assessments passed (1.3x), Resume extraction (1.0x), Self-declared (0.8x)."} Unassessed competencies are explicitly labelled <em>"Not Assessed"</em> rather than penalized as zero. Protected demographic characteristics are strictly excluded from all recruitment calculations.
          </p>
        </div>
      </div>

      {/* Skill Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Competency Breakdown: {readiness?.roleTitle || selectedRole}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparison between required proficiency levels (1-5) and candidate verified evidence
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleReevaluate}
              disabled={evaluating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${evaluating ? "animate-spin" : ""}`} />
              Re-Calculate
            </button>
            {onNavigateToRoadmap && (
              <button
                onClick={onNavigateToRoadmap}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                View Learning Roadmap
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/70 text-slate-500 font-semibold border-b border-slate-200">
                <th className="py-3 px-5">Competency</th>
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5">Required vs Current</th>
                <th className="py-3 px-5">Gap Status</th>
                <th className="py-3 px-5">Evidence Verification Sources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {breakdown.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50 transition">
                  <td className="py-3.5 px-5 font-bold text-slate-900">
                    {item.skill}
                  </td>
                  <td className="py-3.5 px-5 text-slate-500">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="space-y-1 w-32">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Lvl {item.currentLevel}</span>
                        <span className="font-semibold text-slate-700">Req Lvl {item.requiredLevel}</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
                        <div
                          className={`h-full ${
                            item.gap === "None" ? "bg-emerald-500" :
                            item.gap === "Medium" ? "bg-amber-500" : "bg-rose-500"
                          }`}
                          style={{ width: `${Math.min(100, (item.currentLevel / 5) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-5">
                    {getGapBadge(item.gap)}
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="flex flex-wrap gap-1">
                      {item.sources && item.sources.length > 0 ? (
                        item.sources.map((src, sIdx) => (
                          <span
                            key={sIdx}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                              src.includes("GitHub") ? "bg-indigo-50 text-indigo-700 border border-indigo-100" :
                              src.includes("Assessment") ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                              src.includes("Resume") ? "bg-blue-50 text-blue-700 border border-blue-100" :
                              "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {src}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No evidence recorded</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
