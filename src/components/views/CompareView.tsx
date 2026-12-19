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
  candidates: Candidate[];
  jobs: Job[];
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onSelectCandidate: (c: Candidate) => void;
  onUpdateStatus: (id: string, status: CandidateStatus) => Promise<void>;
}

export function CompareView({
  candidates,
  jobs,
  compareIds,
  onToggleCompare,
  onSelectCandidate,
  onUpdateStatus,
}: CompareViewProps) {
  // Default to top 3 candidates if user hasn't picked any yet
  const compared = useMemo(() => {
    if (compareIds.length > 0) {
      return compareIds
        .map((id) => candidates.find((c) => c.id === id))
        .filter((c): c is Candidate => Boolean(c));
    }
    return [...candidates]
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 3);
  }, [compareIds, candidates]);

  const availableToAdd = useMemo(
    () =>
      candidates
        .filter((c) => !compared.some((x) => x.id === c.id))
        .sort((a, b) => b.matchScore - a.matchScore),
    [candidates, compared]
  );

  // Union of required skills across compared candidates' jobs
  const skillMatrixRows = useMemo(() => {
    const jobSet = new Set(compared.map((c) => c.jobId));
    const skills = new Set<string>();
    for (const jId of jobSet) {
      const job = jobs.find((j) => j.id === jId);
      job?.requiredSkills.forEach((s) => skills.add(s));
    }
    compared.forEach((c) => {
      c.matchedSkills.forEach((s) => skills.add(s));
      c.missingSkills.forEach((s) => skills.add(s));
    });
    return Array.from(skills).slice(0, 14);
  }, [compared, jobs]);

  if (candidates.length < 2) {
    return (
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-12 text-center animate-fade-in-up">
        <Scale className="h-8 w-8 text-slate-300 mx-auto mb-3" />
        <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
          Need at least 2 candidates to compare
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
          Screen a batch of resumes first, then compare top finalists side by side.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Header & Picker */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            Side-by-Side Candidate Comparison
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Compare up to 4 finalists across weighted rubric scores, required skill coverage, experience, and risks.
          </p>
        </div>

        {compared.length < 4 && availableToAdd.length > 0 && (
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-indigo-600 shrink-0" />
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

      {/* Fairness Banner */}
      <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 px-4 py-2.5 flex items-center gap-2 text-xs text-indigo-950">
        <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" />
        <span>
          Comparison metrics reflect job-relevant skills, experience, projects, and education only. Final shortlisting decisions remain human-led.
        </span>
      </div>

      {/* Comparison Matrix */}
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-x-auto">
        <table className="w-full border-collapse text-left min-w-[740px]">
          <thead>
            <tr className="border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70">
              <th className="p-4 w-48 align-bottom text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Evaluation Dimension
              </th>
              {compared.map((c) => {
                const tier = getTierMeta(c.recommendationTier);
                const statusMeta = getStatusMeta(c.status);
                return (
                  <th key={c.id} className="p-4 align-top border-l border-zinc-200/80 dark:border-zinc-800 min-w-[220px]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <ScoreRing score={c.matchScore} size={48} strokeWidth={5} />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectCandidate(c)}
                            className="text-sm font-bold text-zinc-900 dark:text-zinc-50 hover:text-indigo-700 truncate block text-left cursor-pointer"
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
                          className="p-1 rounded text-zinc-400 dark:text-zinc-500 hover:text-rose-600 cursor-pointer"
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
                            : "bg-white text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:border-emerald-300 hover:text-emerald-700"
                        )}
                      >
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        {c.status === "shortlisted" ? "Shortlisted" : "Shortlist"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectCandidate(c)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1"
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
            {/* Sub-scores */}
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
                    <td key={c.id} className="p-4 border-l border-zinc-100 dark:border-zinc-800/80">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono font-bold text-zinc-900 dark:text-zinc-50 tabular-nums">
                          {val}/100
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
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

            {/* Experience & Education */}
            <tr>
              <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-50/40 dark:bg-zinc-900/50">
                Years of Experience
              </td>
              {compared.map((c) => (
                <td
                  key={c.id}
                  className="p-4 border-l border-zinc-100 dark:border-zinc-800/80 font-mono font-semibold text-zinc-900 dark:text-zinc-50"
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
                <td key={c.id} className="p-4 border-l border-zinc-100 dark:border-zinc-800/80 text-zinc-700 dark:text-zinc-300">
                  {c.education[0] ? (
                    <>
                      <p className="font-medium text-zinc-900 dark:text-zinc-50">{c.education[0].degree}</p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{c.education[0].institution}</p>
                    </>
                  ) : (
                    <span className="text-zinc-400 dark:text-zinc-500 italic">Not specified</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Top Strengths */}
            <tr>
              <td className="p-4 font-semibold text-emerald-800 bg-emerald-50/30 align-top">
                Key Strengths
              </td>
              {compared.map((c) => (
                <td key={c.id} className="p-4 border-l border-zinc-100 dark:border-zinc-800/80 align-top">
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

            {/* Concerns / Gaps */}
            <tr>
              <td className="p-4 font-semibold text-amber-800 bg-amber-50/30 align-top">
                Gaps & Risks
              </td>
              {compared.map((c) => (
                <td key={c.id} className="p-4 border-l border-zinc-100 dark:border-zinc-800/80 align-top">
                  {c.concerns.length > 0 ? (
                    <ul className="space-y-1.5 list-disc list-inside text-zinc-700 dark:text-zinc-300">
                      {c.concerns.slice(0, 3).map((g, i) => (
                        <li key={i} className="leading-snug">
                          {g.point}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-emerald-700 font-medium">No major gaps flagged</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Skill Coverage Matrix */}
            <tr className="bg-slate-50/80">
              <td
                colSpan={compared.length + 1}
                className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Skill Coverage Matrix
              </td>
            </tr>
            {skillMatrixRows.map((skill) => (
              <tr key={skill}>
                <td className="px-4 py-2.5 font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-50/40 dark:bg-zinc-900/50">
                  {skill}
                </td>
                {compared.map((c) => {
                  const hasSkill = c.skills.some(
                    (s) => s.toLowerCase() === skill.toLowerCase()
                  ) || c.matchedSkills.some((s) => s.toLowerCase() === skill.toLowerCase());
                  return (
                    <td key={c.id} className="px-4 py-2.5 border-l border-zinc-100 dark:border-zinc-800/80">
                      {hasSkill ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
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
    </div>
  );
}
