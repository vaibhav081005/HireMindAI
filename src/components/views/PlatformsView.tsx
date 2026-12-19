"use client";

import { useMemo, useState } from "react";
import {
  Globe2,
  Lightbulb,
  Sparkles,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Copy,
  Check,
  Search,
} from "lucide-react";
import type { Job, JobPosting } from "@/types/recruitment";
import {
  scoreAllCatalogPlatforms,
  type PlatformGroup,
  type ScoredCatalogPlatform,
} from "@/lib/ai/platform-catalog";
import { cn } from "@/lib/utils";

interface PlatformsViewProps {
  jobs: Job[];
  jobPostings: JobPosting[];
  onRefresh: () => Promise<void>;
  onGoToStudio: () => void;
  onToast: (type: "success" | "error" | "info", text: string) => void;
}

export function PlatformsView({
  jobs,
  jobPostings,
  onRefresh,
  onGoToStudio,
  onToast,
}: PlatformsViewProps) {
  const [selectedPostingId, setSelectedPostingId] = useState<string>(
    jobPostings[0]?.id || ""
  );
  const [priorityFilter, setPriorityFilter] = useState<
    "all" | "Must Post" | "Recommended" | "Optional"
  >("all");
  const [groupFilter, setGroupFilter] = useState<"all" | PlatformGroup>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [generatingForJobId, setGeneratingForJobId] = useState<string | null>(null);
  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);

  const activePosting = useMemo(
    () =>
      jobPostings.find((p) => p.id === selectedPostingId) ||
      jobPostings[0] ||
      null,
    [jobPostings, selectedPostingId]
  );

  const allScoredPlatforms = useMemo<ScoredCatalogPlatform[]>(() => {
    const refJob =
      (activePosting?.jobId && jobs.find((j) => j.id === activePosting.jobId)) ||
      jobs[0] ||
      null;

    const catalog = scoreAllCatalogPlatforms({
      title: activePosting?.title || refJob?.title || "Software Engineer",
      department: refJob?.department || "Engineering",
      seniority: refJob?.seniority || "Mid-Level",
      location: activePosting?.location || refJob?.location || "India / Remote",
      rawJd: activePosting?.sourceJd || refJob?.rawJd || "",
    });

    if (!activePosting) return catalog;

    const aiMap = new Map(
      activePosting.recommendedPlatforms.map((p) => [p.platform.toLowerCase(), p])
    );

    return catalog
      .map((item) => {
        const ai = aiMap.get(item.platform.toLowerCase());
        return ai
          ? {
              ...item,
              fitScore: ai.fitScore,
              priority: ai.priority,
              reason: ai.reason,
              estimatedReach: ai.estimatedReach,
              postingTip: ai.postingTip,
            }
          : item;
      })
      .sort((a, b) => b.fitScore - a.fitScore);
  }, [activePosting, jobs]);

  const filteredPlatforms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allScoredPlatforms.filter((p) => {
      if (groupFilter !== "all" && p.group !== groupFilter) return false;
      if (priorityFilter !== "all" && p.priority !== priorityFilter) return false;
      if (q && !`${p.platform} ${p.group} ${p.category} ${p.reason}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allScoredPlatforms, groupFilter, priorityFilter, searchQuery]);

  const handleGenerateForJob = async (job: Job) => {
    setGeneratingForJobId(job.id);
    try {
      const res = await fetch("/api/job-posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          rawJd: job.rawJd,
          title: job.title,
          location: job.location,
          employmentType: job.employmentType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate recommendations.");
      await onRefresh();
      setSelectedPostingId(data.jobPosting.id);
      onToast("success", `Generated channel plan for "${job.title}".`);
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Could not generate platform plan."
      );
    } finally {
      setGeneratingForJobId(null);
    }
  };

  const handleCopyTip = async (platform: string, reason: string, tip: string) => {
    await navigator.clipboard.writeText(`${platform}\nWhy: ${reason}\nTip: ${tip}`);
    setCopiedPlatform(platform);
    onToast("success", `Copied ${platform} strategy.`);
    setTimeout(() => setCopiedPlatform(null), 1800);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            Recruitment Platform Recommendations
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            AI-ranked job boards and talent communities tailored to each role&apos;s domain, seniority, and location.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToStudio}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
        >
          Open Job Post Generator
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Selector & Filter Bar */}
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center gap-2.5">
          {jobPostings.length > 0 && (
            <select
              value={activePosting?.id || ""}
              onChange={(e) => setSelectedPostingId(e.target.value)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {jobPostings.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} — {p.location}
                </option>
              ))}
            </select>
          )}

          {jobs.length > 0 && (
            <select
              defaultValue=""
              disabled={generatingForJobId !== null}
              onChange={(e) => {
                const job = jobs.find((j) => j.id === e.target.value);
                if (job) handleGenerateForJob(job);
                e.target.value = "";
              }}
              className="rounded-xl border border-indigo-200 dark:border-indigo-700 bg-indigo-50/70 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 focus:outline-none cursor-pointer"
            >
              <option value="" disabled className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                {generatingForJobId
                  ? "Generating channel plan..."
                  : "+ Analyze Channels for Role..."}
              </option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id} className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                  {j.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "Must Post", "Recommended", "Optional"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer",
                priorityFilter === p
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-indigo-300"
              )}
            >
              {p === "all" ? "All Priorities" : p}
            </button>
          ))}
        </div>
      </div>

      {/* Category Group Pills & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              "all",
              "India Job Portals",
              "International Platforms",
              "IT & Developer",
              "Internship & Fresher",
            ] as const
          ).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroupFilter(g)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer",
                groupFilter === g
                  ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-indigo-300"
              )}
            >
              {g === "all" ? `All Platforms (${allScoredPlatforms.length})` : g}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search platforms..."
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-8 pr-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>
      </div>

      {generatingForJobId && (
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 p-6 flex items-center justify-center gap-2.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
          <Loader2 className="h-4 w-4 animate-spin" />
          Analyzing role seniority, skills, and location to rank recruitment platforms...
        </div>
      )}

      {/* Platform Grid */}
      {filteredPlatforms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPlatforms.map((plat, idx) => (
            <div
              key={plat.platform}
              className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="h-8 w-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                          {plat.platform}
                        </h3>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-semibold",
                            plat.priority === "Must Post"
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                              : plat.priority === "Recommended"
                                ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                          )}
                        >
                          {plat.priority}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {plat.group} · {plat.estimatedReach}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-base font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {plat.fitScore}%
                    </span>
                    <span className="block text-[10px] text-zinc-400">Fit Score</span>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                    style={{ width: `${plat.fitScore}%` }}
                  />
                </div>

                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {plat.reason}
                </p>
              </div>

              <div className="flex items-start justify-between gap-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800 p-3 text-[11px] text-zinc-600 dark:text-zinc-400">
                <div className="flex items-start gap-2">
                  <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-zinc-800 dark:text-zinc-200">
                      Optimization tip:
                    </strong>{" "}
                    {plat.postingTip}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyTip(plat.platform, plat.reason, plat.postingTip)}
                  className="p-1 rounded hover:bg-zinc-200/70 dark:hover:bg-zinc-800 text-zinc-500 cursor-pointer shrink-0"
                  title="Copy channel strategy"
                >
                  {copiedPlatform === plat.platform ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-12 text-center">
          <Globe2 className="h-8 w-8 text-indigo-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
            No platform recommendations match this filter
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 mb-4">
            Generate a job posting in AI Job Post Generator or choose a role above to analyze channels.
          </p>
          <button
            type="button"
            onClick={onGoToStudio}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate Job Post
          </button>
        </div>
      )}

      {/* SEO Keywords Footer */}
      {activePosting && activePosting.seoKeywords.length > 0 && (
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 mr-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            Recommended Search Keywords:
          </span>
          {activePosting.seoKeywords.map((kw) => (
            <span
              key={kw}
              className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium"
            >
              {kw}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
