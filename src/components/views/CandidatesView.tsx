"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Download,
  Scale,
  BookmarkCheck,
  ArrowUpDown,
  Eye,
  Archive,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type {
  Candidate,
  CandidateStatus,
  Job,
  RecommendationTier,
} from "@/types/recruitment";
import {
  cn,
  getEngineLabel,
  getStatusMeta,
  getTierMeta,
} from "@/lib/utils";
import { ScoreRing } from "../ui/ScoreRing";

interface CandidatesViewProps {
  candidates: Candidate[];
  allCandidates: Candidate[];
  jobs: Job[];
  selectedJobId: string;
  compareIds: string[];
  onChangeJobId: (jobId: string) => void;
  onSelectCandidate: (c: Candidate) => void;
  onToggleCompare: (id: string) => void;
  onUpdateStatus: (id: string, status: CandidateStatus) => Promise<void>;
  onGoToCompare: () => void;
  onGoToScreening: () => void;
}

type SortKey = "score" | "experience" | "name" | "recent";

type RubricPresetKey = "standard" | "skills_first" | "experience_first" | "builder";

const RUBRIC_PRESETS: Array<{
  key: RubricPresetKey;
  label: string;
  weights: { skills: number; experience: number; projects: number; education: number };
}> = [
  {
    key: "standard",
    label: "Balanced (35/30/20/15)",
    weights: { skills: 0.35, experience: 0.3, projects: 0.2, education: 0.15 },
  },
  {
    key: "skills_first",
    label: "Skills-First (50/25/15/10)",
    weights: { skills: 0.5, experience: 0.25, projects: 0.15, education: 0.1 },
  },
  {
    key: "experience_first",
    label: "Seniority (25/45/15/15)",
    weights: { skills: 0.25, experience: 0.45, projects: 0.15, education: 0.15 },
  },
  {
    key: "builder",
    label: "Builder / Projects (30/20/40/10)",
    weights: { skills: 0.3, experience: 0.2, projects: 0.4, education: 0.1 },
  },
];

function computeWeightedScore(c: Candidate, presetKey: RubricPresetKey): number {
  if (presetKey === "standard") return c.matchScore;
  const w = RUBRIC_PRESETS.find((p) => p.key === presetKey)!.weights;
  return Math.round(
    c.scoreBreakdown.skills.score * w.skills +
      c.scoreBreakdown.experience.score * w.experience +
      c.scoreBreakdown.projects.score * w.projects +
      c.scoreBreakdown.education.score * w.education
  );
}

export function CandidatesView({
  candidates,
  allCandidates,
  jobs,
  selectedJobId,
  compareIds,
  onChangeJobId,
  onSelectCandidate,
  onToggleCompare,
  onUpdateStatus,
  onGoToCompare,
  onGoToScreening,
}: CandidatesViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [minScore, setMinScore] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortKey>("score");
  const [sortAsc, setSortAsc] = useState(false);
  const [rubricPreset, setRubricPreset] = useState<RubricPresetKey>("standard");
  const [selectedIdsState, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const selectedIds = useMemo(() => {
    const validIds = new Set(candidates.map((c) => c.id));
    return selectedIdsState.filter((id) => validIds.has(id));
  }, [selectedIdsState, candidates]);

  const jobMap = useMemo(() => new Map(jobs.map((j) => [j.id, j.title])), [jobs]);
  const jobCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of allCandidates) {
      map.set(c.jobId, (map.get(c.jobId) || 0) + 1);
    }
    return map;
  }, [allCandidates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = candidates
      .map((c) => ({
        ...c,
        effectiveScore: computeWeightedScore(c, rubricPreset),
      }))
      .filter((c) => {
        if (statusFilter !== "all" && c.status !== statusFilter) return false;
        if (tierFilter !== "all" && c.recommendationTier !== tierFilter) return false;
        if (c.effectiveScore < minScore) return false;
        if (!q) return true;
        const haystack = [
          c.fullName,
          c.headline,
          c.currentRole || "",
          c.location || "",
          c.email || "",
          ...c.skills,
          ...c.matchedSkills,
          jobMap.get(c.jobId) || "",
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "score") cmp = b.effectiveScore - a.effectiveScore;
      else if (sortBy === "experience")
        cmp = (b.yearsExperience ?? -1) - (a.yearsExperience ?? -1);
      else if (sortBy === "name") cmp = a.fullName.localeCompare(b.fullName);
      else cmp = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return sortAsc ? -cmp : cmp;
    });

    return list;
  }, [candidates, search, statusFilter, tierFilter, minScore, sortBy, sortAsc, jobMap, rubricPreset]);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) setSortAsc((v) => !v);
    else {
      setSortBy(key);
      setSortAsc(false);
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((c) => selectedIds.includes(c.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(filtered.map((c) => c.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...filtered.map((c) => c.id)])));
    }
  };

  const handleBulkStatus = async (status: CandidateStatus) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(selectedIds.map((id) => onUpdateStatus(id, status)));
      setSelectedIds([]);
    } finally {
      setBulkBusy(false);
    }
  };

  const exportUrl =
    selectedJobId && selectedJobId !== "__all__"
      ? `/api/export?jobId=${encodeURIComponent(selectedJobId)}`
      : "/api/export";

  return (
    <div className="space-y-4 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            Ranked Candidate Pipeline
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {filtered.length} of {candidates.length} candidates shown · Inspect any profile for cited evidence & rubric breakdown.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {compareIds.length >= 2 && (
            <button
              type="button"
              onClick={onGoToCompare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
            >
              <Scale className="h-3.5 w-3.5" />
              Compare ({compareIds.length})
            </button>
          )}
          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Role Session Selector Pills */}
      {jobs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1">
            Role Session:
          </span>
          <button
            type="button"
            onClick={() => onChangeJobId("__all__")}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer",
              selectedJobId === "__all__"
                ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-indigo-300"
            )}
          >
            All Roles ({allCandidates.length})
          </button>
          {jobs.map((j) => (
            <button
              key={j.id}
              type="button"
              onClick={() => onChangeJobId(j.id)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer",
                selectedJobId === j.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-indigo-300"
              )}
            >
              {j.title} ({jobCounts.get(j.id) || 0})
            </button>
          ))}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="h-4 w-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, skill (e.g. Next.js, PostgreSQL), role, or location..."
            className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 pl-9 pr-8 py-2 text-xs text-zinc-900 dark:text-zinc-50 placeholder:text-zinc-400 dark:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:text-zinc-400 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="all">All Statuses</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="maybe">Under Review</option>
            <option value="new">New</option>
            <option value="archived">Archived</option>
          </select>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as RecommendationTier | "all")}
            className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="all">All Match Tiers</option>
            <option value="strong_match">Strong Match (82+)</option>
            <option value="promising">Promising (66–81)</option>
            <option value="review">Needs Review (48–65)</option>
            <option value="weak_match">Weak Match (&lt;48)</option>
          </select>

          <select
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value={0}>Score: Any</option>
            <option value={50}>Score ≥ 50</option>
            <option value={70}>Score ≥ 70</option>
            <option value={80}>Score ≥ 80</option>
          </select>
        </div>
      </div>

      {/* Live Rubric Re-Ranking Presets */}
      <div className="flex flex-wrap items-center gap-2 px-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1">
          Rubric Priority:
        </span>
        {RUBRIC_PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => setRubricPreset(preset.key)}
            className={cn(
              "px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer",
              rubricPreset === preset.key
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:border-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-300"
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 animate-fade-in-up">
          <span className="text-xs font-semibold text-indigo-950 dark:text-indigo-200">
            {selectedIds.length} candidate{selectedIds.length === 1 ? "" : "s"} selected
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkStatus("shortlisted")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              <BookmarkCheck className="h-3.5 w-3.5" />
              Shortlist Selected
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkStatus("archived")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-700 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <Archive className="h-3.5 w-3.5" />
              Archive Selected
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      aria-label="Select all visible candidates"
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-2 w-10">Cmp</th>
                  <th className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("name")}
                      className="inline-flex items-center gap-1 hover:text-zinc-900 dark:text-zinc-50 cursor-pointer"
                    >
                      Candidate
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("score")}
                      className="inline-flex items-center gap-1 hover:text-zinc-900 dark:text-zinc-50 cursor-pointer"
                    >
                      Match
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 hidden md:table-cell">
                    <button
                      type="button"
                      onClick={() => toggleSort("experience")}
                      className="inline-flex items-center gap-1 hover:text-zinc-900 dark:text-zinc-50 cursor-pointer"
                    >
                      Exp
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 hidden lg:table-cell">Key Skills & Gaps</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                {filtered.map((c, idx) => {
                  const tier = getTierMeta(c.recommendationTier);
                  const statusMeta = getStatusMeta(c.status);
                  const inCompare = compareIds.includes(c.id);
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/50 transition-colors group"
                    >
                      <td className="py-3.5 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(c.id)}
                          onChange={() => toggleSelectRow(c.id)}
                          aria-label={`Select ${c.fullName} for bulk action`}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-2">
                        <input
                          type="checkbox"
                          checked={inCompare}
                          onChange={() => onToggleCompare(c.id)}
                          aria-label={`Select ${c.fullName} for comparison`}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-3 max-w-[260px]">
                        <div className="flex items-start gap-2">
                          <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5 tabular-nums">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectCandidate(c)}
                              className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 hover:text-indigo-700 truncate block text-left cursor-pointer"
                            >
                              {c.fullName}
                            </button>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              {c.currentRole || c.headline}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="text-[10px] font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded">
                                {jobMap.get(c.jobId) || "Role"}
                              </span>
                              <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                                {getEngineLabel(c.engineMode)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <ScoreRing score={c.effectiveScore} size={42} strokeWidth={4} />
                          <div>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap",
                                tier.badgeClass
                              )}
                            >
                              {tier.shortLabel}
                            </span>
                            {rubricPreset !== "standard" && c.effectiveScore !== c.matchScore && (
                              <span className="block text-[10px] font-mono text-zinc-400 dark:text-zinc-500 mt-0.5">
                                base {c.matchScore}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 hidden md:table-cell font-mono text-zinc-700 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                        {c.yearsExperience !== null ? `${c.yearsExperience} yrs` : "N/A"}
                      </td>
                      <td className="py-3.5 px-3 hidden lg:table-cell max-w-[300px]">
                        <div className="flex flex-wrap gap-1">
                          {c.matchedSkills.slice(0, 4).map((s) => (
                            <span
                              key={s}
                              className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-medium"
                            >
                              {s}
                            </span>
                          ))}
                          {c.missingSkills.slice(0, 2).map((s) => (
                            <span
                              key={s}
                              className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-medium"
                            >
                              − {s}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap",
                            statusMeta.badgeClass
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStatus(
                                c.id,
                                c.status === "shortlisted" ? "new" : "shortlisted"
                              )
                            }
                            title={
                              c.status === "shortlisted"
                                ? "Remove from shortlist"
                                : "Shortlist candidate"
                            }
                            className={cn(
                              "p-1.5 rounded-lg border transition-colors cursor-pointer",
                              c.status === "shortlisted"
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 border-zinc-200/80 dark:border-zinc-800 hover:text-emerald-700 dark:hover:text-emerald-400 hover:border-emerald-300"
                            )}
                          >
                            <BookmarkCheck className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStatus(
                                c.id,
                                c.status === "archived" ? "new" : "archived"
                              )
                            }
                            title={
                              c.status === "archived"
                                ? "Restore candidate"
                                : "Archive candidate"
                            }
                            className={cn(
                              "p-1.5 rounded-lg border transition-colors cursor-pointer",
                              c.status === "archived"
                                ? "bg-slate-700 text-white border-slate-700"
                                : "bg-white dark:bg-zinc-900 text-zinc-400 dark:text-zinc-500 border-zinc-200/80 dark:border-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200"
                            )}
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectCandidate(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 dark:bg-indigo-600 text-white text-[11px] font-semibold hover:bg-zinc-800 dark:hover:bg-indigo-700 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
              No candidates match the current filters
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 mb-4">
              Try clearing your search filters or upload a new batch of PDF resumes.
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setTierFilter("all");
                  setMinScore(0);
                }}
                className="px-3.5 py-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={onGoToScreening}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
              >
                Go to Screening
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
