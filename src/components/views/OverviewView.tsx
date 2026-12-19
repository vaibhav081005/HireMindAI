"use client";

import {
  Users,
  FileStack,
  BookmarkCheck,
  TrendingUp,
  ArrowUpRight,
  Upload,
  Sparkles,
  Scale,
  ShieldCheck,
  AlertTriangle,
  CopyCheck,
  Clock,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import type {
  Candidate,
  DashboardMetrics,
  Job,
  ScreeningBatch,
} from "@/types/recruitment";
import {
  cn,
  formatRelativeDate,
  getEngineLabel,
  getStatusMeta,
  getTierMeta,
} from "@/lib/utils";
import { ScoreRing } from "../ui/ScoreRing";

import type { NavTab } from "../HireMindApp";

interface OverviewViewProps {
  metrics: DashboardMetrics;
  candidates: Candidate[];
  jobs: Job[];
  batches: ScreeningBatch[];
  compareIds: string[];
  selectedJobId: string;
  onNavigate: (tab: NavTab) => void;
  onSelectCandidate: (candidate: Candidate) => void;
  onToggleCompare: (id: string) => void;
  onQuickShortlist: (candidate: Candidate) => Promise<void>;
}

export function OverviewView({
  metrics,
  candidates,
  jobs,
  batches,
  compareIds,
  selectedJobId,
  onNavigate,
  onSelectCandidate,
  onToggleCompare,
  onQuickShortlist,
}: OverviewViewProps) {
  const topCandidates = [...candidates]
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 5);
  const jobMap = new Map(jobs.map((j) => [j.id, j.title]));
  const recentBatches =
    selectedJobId === "__all__"
      ? batches.slice(0, 4)
      : batches.filter((b) => b.jobId === selectedJobId).slice(0, 4);

  const kpis = [
    {
      label: "Total Resumes",
      value: metrics.totalResumes,
      sub: `${metrics.batchesProcessed} batch${metrics.batchesProcessed === 1 ? "" : "es"} processed`,
      icon: FileStack,
      iconBg: "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300",
    },
    {
      label: "Candidates Analysed",
      value: metrics.analysedCandidates,
      sub: `${metrics.duplicatesPrevented} duplicate${metrics.duplicatesPrevented === 1 ? "" : "s"} skipped`,
      icon: Users,
      iconBg: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Shortlisted",
      value: metrics.shortlistedCount,
      sub: `${metrics.strongMatchCount} strong matches (82+)`,
      icon: BookmarkCheck,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Avg Match Score",
      value: `${metrics.averageScore}`,
      sub: `out of 100 weighted rubric`,
      icon: TrendingUp,
      iconBg: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Executive Welcome / Action Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-gradient-to-br from-white via-white to-indigo-50/40 dark:from-zinc-900 dark:via-zinc-900 dark:to-indigo-950/30 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-indigo-500/8 blur-2xl pointer-events-none" />
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Bias-Mitigated Screening
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              Explainable 0–100 Rubric
            </span>
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
            Surface your strongest hires in minutes, with evidence behind every score.
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
            Upload a batch of PDF resumes against any role to extract structured profiles, rank suitability fairly, compare finalists side by side, and draft ready-to-publish job postings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("screening")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-xs transition-all cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            Screen Resume Batch
          </button>
          <button
            type="button"
            onClick={() => onNavigate("new_project")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            New Job Posting
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-sm transition-all"
            >
              <div className="flex items-start justify-between">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {kpi.label}
                </span>
                <span className={cn("p-2 rounded-lg", kpi.iconBg)}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 mt-3 tabular-nums tracking-tight">
                {kpi.value}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Score Distribution */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Match Score Distribution
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Candidate spread across weighted suitability tiers
              </p>
            </div>
          </div>
          <div className="h-56 w-full">
            {metrics.analysedCandidates > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={140}>
                <BarChart
                  data={metrics.scoreDistribution}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <XAxis
                    dataKey="bucket"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(99, 102, 241, 0.08)" }}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #3F3F46",
                      backgroundColor: "#18181B",
                      color: "#FAFAFA",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={48}>
                    {metrics.scoreDistribution.map((entry) => (
                      <Cell key={entry.bucket} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-zinc-400 dark:text-zinc-500">
                Upload resumes to visualize score distribution.
              </div>
            )}
          </div>
        </div>

        {/* Pipeline Status Donut */}
        <div className="lg:col-span-3 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Pipeline Stage</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">Human review decisions</p>
          {metrics.statusBreakdown.length > 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={140}>
                  <PieChart>
                    <Pie
                      data={metrics.statusBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={66}
                      paddingAngle={3}
                    >
                      {metrics.statusBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid #3F3F46",
                        backgroundColor: "#18181B",
                        color: "#FAFAFA",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full grid grid-cols-2 gap-2 mt-2">
                {metrics.statusBreakdown.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5 text-xs">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.fill }}
                    />
                    <span className="text-zinc-600 dark:text-zinc-400 truncate">{item.name}</span>
                    <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-50 ml-auto tabular-nums">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-zinc-400 dark:text-zinc-500">
              No candidates yet.
            </div>
          )}
        </div>

        {/* Common Skill Gaps */}
        <div className="lg:col-span-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Talent Pool Skill Coverage
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
            Matched vs missing required skills
          </p>
          {metrics.skillGaps.length > 0 ? (
            <div className="space-y-3">
              {metrics.skillGaps.map((item) => {
                const total = Math.max(1, item.matchedCount + item.missingCount);
                const matchPct = Math.round((item.matchedCount / total) * 100);
                return (
                  <div key={item.skill}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-zinc-800 dark:text-zinc-100 truncate pr-2">
                        {item.skill}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                        {item.matchedCount} have · {item.missingCount} miss
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-rose-100 overflow-hidden flex">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${matchPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-xs text-zinc-400 dark:text-zinc-500">
              Screen resumes to detect skill gaps across applicants.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Top Recommended Picks + Recent Batches */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Top Recommended Candidates
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Ranked strictly on job-related evidence — human review required
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("candidates")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {topCandidates.length > 0 ? (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {topCandidates.map((c, idx) => {
                const tier = getTierMeta(c.recommendationTier);
                const statusMeta = getStatusMeta(c.status);
                const inCompare = compareIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/50 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <span className="font-mono text-xs font-semibold text-zinc-400 dark:text-zinc-500 w-5 shrink-0 tabular-nums">
                        #{idx + 1}
                      </span>
                      <ScoreRing score={c.matchScore} size={46} strokeWidth={4.5} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectCandidate(c)}
                            className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 hover:text-indigo-700 truncate cursor-pointer"
                          >
                            {c.fullName}
                          </button>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-semibold border",
                              tier.badgeClass
                            )}
                          >
                            {tier.shortLabel}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-medium border",
                              statusMeta.badgeClass
                            )}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                          {c.headline} · {jobMap.get(c.jobId) || "Open Role"}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {c.matchedSkills.slice(0, 4).map((s) => (
                            <span
                              key={s}
                              className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-medium"
                            >
                              {s}
                            </span>
                          ))}
                          {c.missingSkills.slice(0, 2).map((s) => (
                            <span
                              key={s}
                              className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-medium"
                            >
                              Missing: {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onQuickShortlist(c)}
                        className={cn(
                          "px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer",
                          c.status === "shortlisted"
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:border-emerald-300 hover:text-emerald-700 dark:hover:text-emerald-400"
                        )}
                      >
                        {c.status === "shortlisted" ? "Shortlisted" : "Shortlist"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleCompare(c.id)}
                        className={cn(
                          "p-1.5 rounded-lg border transition-colors cursor-pointer",
                          inCompare
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 border-zinc-200/80 dark:border-zinc-800 hover:text-indigo-700 dark:hover:text-indigo-400 hover:border-indigo-300"
                        )}
                        title={inCompare ? "Remove from comparison" : "Add to comparison"}
                      >
                        <Scale className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectCandidate(c)}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                No candidates analysed yet
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 mb-4">
                Start by uploading a batch of PDF resumes on the Screening page.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("screening")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Resumes
              </button>
            </div>
          )}
        </div>

        {/* Recent Screening Batches */}
        <div className="xl:col-span-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Recent Screening Runs
            </h3>
            <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
              {recentBatches.length} shown
            </span>
          </div>
          {recentBatches.length > 0 ? (
            <div className="space-y-3 flex-1">
              {recentBatches.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/60 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50 leading-snug">
                      {b.label}
                    </p>
                    <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0">
                      {formatRelativeDate(b.createdAt)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <CopyCheck className="h-3 w-3" />
                      {b.processedCount} screened
                    </span>
                    {b.duplicateCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <Clock className="h-3 w-3" />
                        {b.duplicateCount} dup
                      </span>
                    )}
                    {b.errorCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-rose-700">
                        <AlertTriangle className="h-3 w-3" />
                        {b.errorCount} err
                      </span>
                    )}
                    <span className="ml-auto px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 font-mono text-[10px] text-zinc-600 dark:text-zinc-300">
                      {getEngineLabel(b.engineMode)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-zinc-400 dark:text-zinc-500">
              No screening runs recorded yet.
            </div>
          )}

          {/* Responsible AI Footer Card */}
          <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-start gap-2.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Protected attributes (age, gender, religion, caste, disability, photos) are excluded from every rubric. Final hiring decisions always remain human-led.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
