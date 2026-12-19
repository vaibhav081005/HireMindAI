"use client";

import { useMemo } from "react";
import {
  Check,
  Minus,
  BookmarkCheck,
  Scale,
  Plus,
  X,
  Eye,
  ShieldCheck,
} from "lucide-react";
import type { Candidate, CandidateStatus, Job } from "@/types/recruitment";
import { cn, getStatusMeta, getTierMeta } from "@/lib/utils";
import { ScoreRing } from "../ui/ScoreRing";

interface CompareViewProps {
  allCandidates: Candidate[];
  jobs: Job[];
  selectedJobId: string;
  compareIds: string[];
  onChangeJobId: (jobId: string) => void;
  onToggleCompare: (id: string) => void;
  onSelectCandidate: (c: Candidate) => void;
  onUpdateStatus: (id: string, status: CandidateStatus) => Promise<void>;
}

export function CompareView({
  allCandidates,
  jobs,
  selectedJobId,
  compareIds,
  onChangeJobId,
  onToggleCompare,
  onSelectCandidate,
  onUpdateStatus,
}: CompareViewProps) {
  // Count candidates per role
  const jobCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of allCandidates) {
      map.set(c.jobId, (map.get(c.jobId) || 0) + 1);
    }
    return map;
  }, [allCandidates]);

  // Strict per-role session: never mix candidates from different roles in the same comparison
  const activeRoleId = useMemo(() => {
    if (selectedJobId !== "__all__" && jobs.some((j) => j.id === selectedJobId)) {
      return selectedJobId;
    }
    const withEnough = jobs.find((j) => (jobCounts.get(j.id) || 0) >= 2);
    return withEnough?.id || jobs[0]?.id || "";
  }, [selectedJobId, jobs, jobCounts]);

  const activeJob = useMemo(
    () => jobs.find((j) => j.id === activeRoleId) || null,
    [jobs, activeRoleId]
  );

  const roleCandidates = useMemo(
    () => allCandidates.filter((c) => c.jobId === activeRoleId),
    [allCandidates, activeRoleId]
  );

  // Only show compared candidates belonging to the active role session
  const compared = useMemo(() => {
    const roleCompareIds = compareIds.filter((id) =>
      roleCandidates.some((c) => c.id === id)
    );
    if (roleCompareIds.length > 0) {
      return roleCompareIds
        .map((id) => roleCandidates.find((c) => c.id === id))
        .filter((c): c is Candidate => Boolean(c));
    }
    return [...roleCandidates]
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 3);
  }, [compareIds, roleCandidates]);

  const availableToAdd = useMemo(
    () =>
      roleCandidates
        .filter((c) => !compared.some((x) => x.id === c.id))
        .sort((a, b) => b.matchScore - a.matchScore),
    [roleCandidates, compared]
  );

  const skillMatrixRows = useMemo(() => {
    const skills = new Set<string>();
    activeJob?.requiredSkills.forEach((s) => skills.add(s));
    compared.forEach((c) => {
      c.matchedSkills.forEach((s) => skills.add(s));
      c.missingSkills.forEach((s) => skills.add(s));
    });
    return Array.from(skills).slice(0, 14);
  }, [compared, activeJob]);

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Header & Picker */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            Side-by-Side Candidate Comparison
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {activeJob
              ? `Comparing finalists strictly within "${activeJob.title}" so scores share the exact same rubric.`
              : "Select a role session to compare finalists side by side."}
          </p>
        </div>

        {compared.length < 4 && availableToAdd.length > 0 && (
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  onToggleCompare(e.target.value);
                  e.target.value = "";
                }
              }}
              className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="" disabled>
                + Add candidate to compare...
              </option>
              {availableToAdd.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.matchScore}/100)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Role Session Selector Pills */}
      {jobs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1">
            Role Session:
          </span>
          {jobs.map((j) => (
            <button
              key={j.id}
              type="button"
              onClick={() => onChangeJobId(j.id)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer",
                activeRoleId === j.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-indigo-300"
              )}
            >
              {j.title} ({jobCounts.get(j.id) || 0})
            </button>
          ))}
        </div>
      )}

      {roleCandidates.length < 2 ? (
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-12 text-center">
          <Scale className="h-8 w-8 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
            Need at least 2 candidates in {activeJob?.title || "this role"} to compare
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Screen more resumes for this role or switch to another Role Session above.
          </p>
        </div>
      ) : (
        <>
          {/* Fairness Banner */}
          <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/40 px-4 py-2.5 flex items-center gap-2 text-xs text-indigo-950 dark:text-indigo-200">
            <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              Comparison metrics reflect job-relevant skills, experience, projects, and education for{" "}
              <strong>{activeJob?.title}</strong>. Final shortlisting decisions remain human-led.
            </span>
          </div>

          {/* Comparison Matrix */}
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-x-auto">
            <table className="w-full border-collapse text-left min-w-[740px]">
              <thead>
                <tr className="border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
                  <th className="p-4 w-48 align-bottom text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Evaluation Dimension
                  </th>
                  {compared.map((c) => {
                    const tier = getTierMeta(c.recommendationTier);
                    const statusMeta = getStatusMeta(c.status);
                    return (
                      <th
                        key={c.id}
                        className="p-4 align-top border-l border-zinc-200/80 dark:border-zinc-800 min-w-[220px]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <ScoreRing score={c.matchScore} size={48} strokeWidth={5} />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onSelectCandidate(c)}
                                className="text-sm font-bold text-zinc-900 dark:text-zinc-50 hover:text-indigo-600 dark:hover:text-indigo-400 truncate block text-left cursor-pointer"
                              >
                                {c.fullName}
                              </button>
                              <p className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400 truncate">
                                {c.currentRole || c.headline}
                              </p>
                            </div>
                          </div>
                          {compareIds.includes(c.id) && (
                            <button
                              type="button"
                              onClick={() => onToggleCompare(c.id)}
                              className="p-1 rounded text-zinc-400 hover:text-rose-500 cursor-pointer"
                              title="Remove from comparison"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-3">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-semibold border",
                              tier.badgeClass
                            )}
                          >
                            {tier.label}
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
                        <div className="flex items-center gap-1.5 mt-3">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStatus(
                                c.id,
                                c.status === "shortlisted" ? "new" : "shortlisted"
                              )
                            }
                            className={cn(
                              "flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors",
                              c.status === "shortlisted"
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-200 border-zinc-200/80 dark:border-zinc-700 hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300"
                            )}
                          >
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            {c.status === "shortlisted" ? "Shortlisted" : "Shortlist"}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectCandidate(c)}
                            className="px-2.5 py-1.5 rounded-lg bg-zinc-900 dark:bg-indigo-600 text-white text-[11px] font-semibold hover:bg-zinc-800 dark:hover:bg-indigo-700 cursor-pointer inline-flex items-center gap-1"
                          >
                            <Eye className="h-3 w-3" />
                            Profile
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                {[
                  { label: "Skills Score (35%)", key: "skills" as const },
                  { label: "Experience Score (30%)", key: "experience" as const },
                  { label: "Projects Score (20%)", key: "projects" as const },
                  { label: "Education Score (15%)", key: "education" as const },
                ].map((row) => (
                  <tr key={row.key}>
                    <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-50/40 dark:bg-zinc-900/50">
                      {row.label}
                    </td>
                    {compared.map((c) => {
                      const val = c.scoreBreakdown[row.key].score;
                      return (
                        <td
                          key={c.id}
                          className="p-4 border-l border-zinc-100 dark:border-zinc-800/80"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                              {val}/100
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                val >= 82
                                  ? "bg-emerald-500"
                                  : val >= 66
                                    ? "bg-indigo-500"
                                    : val >= 48
                                      ? "bg-amber-500"
                                      : "bg-rose-500"
                              )}
                              style={{ width: `${val}%` }}
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}

                <tr>
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-50/40 dark:bg-zinc-900/50">
                    Years of Experience
                  </td>
                  {compared.map((c) => (
                    <td
                      key={c.id}
                      className="p-4 border-l border-zinc-100 dark:border-zinc-800/80 font-mono font-semibold text-zinc-900 dark:text-zinc-100"
                    >
                      {c.yearsExperience !== null ? `${c.yearsExperience} years` : "Not specified"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-50/40 dark:bg-zinc-900/50">
                    Education
                  </td>
                  {compared.map((c) => (
                    <td
                      key={c.id}
                      className="p-4 border-l border-zinc-100 dark:border-zinc-800/80 text-zinc-700 dark:text-zinc-300"
                    >
                      {c.education[0] ? (
                        <>
                          <p className="font-medium text-zinc-900 dark:text-zinc-100">
                            {c.education[0].degree}
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {c.education[0].institution}
                          </p>
                        </>
                      ) : (
                        <span className="text-zinc-400 dark:text-zinc-500 italic">
                          Not specified
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50/30 dark:bg-emerald-950/30 align-top">
                    Key Strengths
                  </td>
                  {compared.map((c) => (
                    <td
                      key={c.id}
                      className="p-4 border-l border-zinc-100 dark:border-zinc-800/80 align-top"
                    >
                      <ul className="space-y-1.5 list-disc list-inside text-zinc-700 dark:text-zinc-300">
                        {c.strengths.slice(0, 3).map((s, i) => (
                          <li key={i} className="leading-snug">
                            {s.point}
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-semibold text-amber-800 dark:text-amber-300 bg-amber-50/30 dark:bg-amber-950/30 align-top">
                    Gaps & Risks
                  </td>
                  {compared.map((c) => (
                    <td
                      key={c.id}
                      className="p-4 border-l border-zinc-100 dark:border-zinc-800/80 align-top"
                    >
                      {c.concerns.length > 0 ? (
                        <ul className="space-y-1.5 list-disc list-inside text-zinc-700 dark:text-zinc-300">
                          {c.concerns.slice(0, 3).map((g, i) => (
                            <li key={i} className="leading-snug">
                              {g.point}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          No major gaps flagged
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                <tr className="bg-zinc-50/80 dark:bg-zinc-950/60">
                  <td
                    colSpan={compared.length + 1}
                    className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    Skill Coverage Matrix ({activeJob?.title || "Role"})
                  </td>
                </tr>
                {skillMatrixRows.map((skill) => (
                  <tr key={skill}>
                    <td className="px-4 py-2.5 font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-50/40 dark:bg-zinc-900/50">
                      {skill}
                    </td>
                    {compared.map((c) => {
                      const hasSkill =
                        c.skills.some((s) => s.toLowerCase() === skill.toLowerCase()) ||
                        c.matchedSkills.some((s) => s.toLowerCase() === skill.toLowerCase());
                      return (
                        <td
                          key={c.id}
                          className="px-4 py-2.5 border-l border-zinc-100 dark:border-zinc-800/80"
                        >
                          {hasSkill ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                              <Check className="h-3.5 w-3.5" />
                              Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-zinc-400 dark:text-zinc-500">
                              <Minus className="h-3.5 w-3.5" />
                              Missing
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
