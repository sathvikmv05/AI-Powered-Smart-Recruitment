import React, { useState, useEffect } from "react";
import { roadmapAPI } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  BookOpen, CheckCircle2, Clock, ExternalLink, RefreshCw,
  Sparkles, Award, Code, CheckSquare, Square, ChevronRight,
  Lightbulb, FolderGit2
} from "lucide-react";

export function LearningRoadmapView({ currentUser, onNavigateToAssessments }) {
  const { showToast } = useToast();

  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [updatingModuleId, setUpdatingModuleId] = useState(null);

  useEffect(() => {
    loadRoadmap();
  }, []);

  const loadRoadmap = async () => {
    setLoading(true);
    try {
      const res = await roadmapAPI.getRoadmap();
      if (res.success && res.roadmap) {
        setRoadmap(res.roadmap);
      }
    } catch (err) {
      console.warn("Could not load roadmap:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const targetRole = roadmap?.targetRole || currentUser?.targetRole || "Full Stack Developer";
      const res = await roadmapAPI.generate(targetRole);
      if (res.success && res.roadmap) {
        setRoadmap(res.roadmap);
        showToast("Personalized learning roadmap generated from latest skill gaps!", "success");
      }
    } catch (err) {
      showToast("Could not regenerate roadmap.", "error");
    } finally {
      setRegenerating(false);
    }
  };

  const handleToggleModule = async (moduleId, currentCompleted) => {
    setUpdatingModuleId(moduleId);
    try {
      const newStatus = !currentCompleted;
      const res = await roadmapAPI.updateProgress(moduleId, newStatus);
      if (res.success) {
        // Update local state smoothly
        setRoadmap(prev => {
          if (!prev) return prev;
          const updatedModules = prev.modules.map(m => {
            if (m.id === moduleId) {
              return {
                ...m,
                completed: newStatus,
                status: newStatus ? "Completed" : "In Progress"
              };
            }
            return m;
          });
          return {
            ...prev,
            modules: updatedModules,
            completedModules: res.completedModules,
            progressPercentage: res.progressPercentage
          };
        });
        showToast(newStatus ? "Module completed! Progress updated." : "Module marked in progress.", "info");
      }
    } catch (err) {
      showToast("Failed to update module status.", "error");
    } finally {
      setUpdatingModuleId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-600" />
        <p className="text-sm font-medium text-slate-600">Loading personalized learning roadmap...</p>
      </div>
    );
  }

  const modules = roadmap?.modules || [];
  const progress = roadmap?.progressPercentage || 0;
  const completedCount = roadmap?.completedModules || 0;
  const totalCount = modules.length;

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-wider border border-indigo-500/30">
              <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
              Evidence Remediation Engine
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Personalized Learning Roadmap
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed">
              Targeted curriculum generated from your verified skill gaps for{" "}
              <strong className="text-white">{roadmap?.targetRole || "Software Developer"}</strong>. Each module pairs curated documentation with hands-on exercises and project assignments to elevate your readiness score.
            </p>
          </div>

          <div className="flex sm:flex-col gap-4 bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-md min-w-[210px]">
            <div>
              <div className="text-xs text-slate-400 font-medium">Curriculum Progress</div>
              <div className="text-2xl font-bold text-white mt-0.5">{progress}%</div>
            </div>
            <div className="w-px sm:w-full h-auto sm:h-px bg-white/10" />
            <div>
              <div className="text-xs text-slate-400 font-medium">Completed Milestones</div>
              <div className="text-2xl font-bold text-emerald-400 mt-0.5">
                {completedCount} <span className="text-sm font-normal text-slate-400">/ {totalCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="mt-6 pt-4 border-t border-white/10">
          <div className="flex justify-between text-xs text-slate-300 mb-2">
            <span>Overall Career Milestone Completion</span>
            <span>{completedCount} of {totalCount} Weeks Done</span>
          </div>
          <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Weekly Remediation Schedule</h2>
          <p className="text-xs text-slate-500">Work through modules and submit project evidence to close skill gaps</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRegenerate}
            disabled={regenerating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? "animate-spin" : ""}`} />
            Re-Sync with Latest Gaps
          </button>
          {onNavigateToAssessments && (
            <button
              onClick={onNavigateToAssessments}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <Code className="w-3.5 h-3.5" />
              Take Practical Assessment
            </button>
          )}
        </div>
      </div>

      {/* Module Cards */}
      <div className="space-y-4">
        {modules.map((mod, idx) => {
          const isDone = mod.completed;
          const isUpdating = updatingModuleId === mod.id;

          return (
            <div
              key={mod.id || idx}
              className={`rounded-2xl border transition shadow-sm p-6 bg-white ${
                isDone
                  ? "border-emerald-200/80 bg-emerald-50/20"
                  : "border-slate-200/90 hover:border-indigo-300"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-900 text-white">
                      {mod.weekLabel || `Week ${idx + 1}`}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      Skill: {mod.skill}
                    </span>
                    {isDone ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        <Clock className="w-3.5 h-3.5" /> {mod.estimatedHours || 8} hrs estimated
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-900">
                    {mod.learningObjective}
                  </h3>

                  {/* Recommended Topics */}
                  {mod.recommendedTopics && mod.recommendedTopics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {mod.recommendedTopics.map((top, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          {top}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Practical Exercise & Project */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-600" /> Practical Exercise
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {mod.practicalExercise}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                        <FolderGit2 className="w-3.5 h-3.5 text-indigo-600" /> Project Milestone
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {mod.projectAssignment}
                      </p>
                    </div>
                  </div>

                  {/* Verified Resource Links */}
                  {mod.resourceLinks && mod.resourceLinks.length > 0 && (
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Verified Resources:
                      </span>
                      {mod.resourceLinks.map((link, lIdx) => (
                        <a
                          key={lIdx}
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                        >
                          {link.title} <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mark as Completed Checkbox/Button */}
                <div className="shrink-0 pt-1">
                  <button
                    onClick={() => handleToggleModule(mod.id, isDone)}
                    disabled={isUpdating}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                      isDone
                        ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
                    }`}
                  >
                    {isUpdating ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : isDone ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                    {isDone ? "Completed" : "Mark as Completed"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
