"use client";

import { useMemo, useState } from "react";
import {
  Briefcase,
  Sparkles,
  CheckCircle2,
  Loader2,
  UploadCloud,
  Megaphone,
  Trash2,
  MapPin,
  Clock,
  Layers,
} from "lucide-react";
import type { Job } from "@/types/recruitment";
import { parseJobDescription } from "@/lib/ai/jd-parser";
import { cn, formatRelativeDate } from "@/lib/utils";

interface NewProjectViewProps {
  jobs: Job[];
  onCreateJob: (jobId: string, nextTab: "screening" | "studio" | "stay") => Promise<void>;
  onDeleteJob: (jobId: string) => Promise<void>;
  onSelectJob: (jobId: string) => void;
  onToast: (type: "success" | "error" | "info", text: string) => void;
}

const STARTER_JD = `Job Title: Senior Product Engineer
Department: Engineering
Location: Remote / Hybrid

We are looking for a Senior Product Engineer to build intuitive, high-performance SaaS workflows.

Responsibilities:
- Architect and ship customer-facing features using TypeScript, React, and Next.js.
- Design reliable Node.js APIs and PostgreSQL schemas with strong security practices.
- Partner with design and product from discovery through production rollout.

Requirements:
- 4+ years of full-stack software engineering experience.
- Strong proficiency in TypeScript, React, Next.js, Node.js, and PostgreSQL.
- Production experience with Docker, CI/CD, and AWS or GCP.

Nice to have:
- Experience with Supabase, Tailwind CSS, or LLMs & GenAI.`;

export function NewProjectView({
  jobs,
  onCreateJob,
  onDeleteJob,
  onSelectJob,
  onToast,
}: NewProjectViewProps) {
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");
  const [employmentType, setEmploymentType] = useState("Full-time");
  const [rawJd, setRawJd] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Real-time parsed preview as the recruiter writes or pastes the JD
  const livePreview = useMemo(() => {
    if (rawJd.trim().length < 20) return null;
    return parseJobDescription(rawJd, {
      title: title.trim() || undefined,
      department: department.trim() || undefined,
      location: location.trim() || undefined,
      employmentType: employmentType || undefined,
    });
  }, [rawJd, title, department, location, employmentType]);

  const handleSubmit = async (nextTab: "screening" | "studio" | "stay") => {
    if (rawJd.trim().length < 30) {
      onToast(
        "error",
        "Please enter a Job Description (at least 30 characters)."
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          department: department.trim() || undefined,
          location: location.trim() || undefined,
          employmentType,
          rawJd: rawJd.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create hiring project.");

      setTitle("");
      setDepartment("");
      setLocation("");
      setRawJd("");
      onToast("success", `Created hiring project "${data.job.title}".`);
      await onCreateJob(data.job.id, nextTab);
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Failed to create hiring project."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            New Hiring Project
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Define a role and Job Description. HireMind automatically extracts required skills, seniority, and scoring criteria.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTitle("Senior Product Engineer");
            setDepartment("Engineering");
            setLocation("Remote / Hybrid");
            setEmploymentType("Full-time");
            setRawJd(STARTER_JD);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
        >
          <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          Use Template JD
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Project Form */}
        <div className="xl:col-span-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Role Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior Full-Stack Engineer"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Department
              </label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Engineering, Design, Data & AI"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Location
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bengaluru / Hybrid or Remote"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Employment Type
              </label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="Full-time">Full-time</option>
                <option value="Contract">Contract</option>
                <option value="Part-time">Part-time</option>
                <option value="Internship">Internship</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
              Job Description *
            </label>
            <textarea
              value={rawJd}
              onChange={(e) => setRawJd(e.target.value)}
              rows={11}
              placeholder="Paste the full Job Description including responsibilities, required skills, nice-to-have skills, and minimum years of experience..."
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              disabled={saving || rawJd.trim().length < 30}
              onClick={() => handleSubmit("stay")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Save Project
            </button>
            <button
              type="button"
              disabled={saving || rawJd.trim().length < 30}
              onClick={() => handleSubmit("studio")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/40 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 disabled:opacity-50 cursor-pointer"
            >
              <Megaphone className="h-3.5 w-3.5" />
              Save & Draft Post
            </button>
            <button
              type="button"
              disabled={saving || rawJd.trim().length < 30}
              onClick={() => handleSubmit("screening")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UploadCloud className="h-3.5 w-3.5" />
              )}
              Save & Screen Resumes
            </button>
          </div>
        </div>

        {/* Right: Live Rubric Preview + Active Projects */}
        <div className="xl:col-span-5 space-y-5">
          {/* Live Extracted Criteria */}
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              Live Extracted Scoring Criteria
            </h3>
            {livePreview ? (
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                    {livePreview.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3 w-3" /> {livePreview.department}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {livePreview.location}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {livePreview.seniority}
                      {livePreview.minYearsExperience
                        ? ` (${livePreview.minYearsExperience}+ yrs)`
                        : ""}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Detected Required Skills ({livePreview.requiredSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {livePreview.requiredSkills.length > 0 ? (
                      livePreview.requiredSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-zinc-400">
                        Add technical or domain skills to your JD to see them here.
                      </span>
                    )}
                  </div>
                </div>
                {livePreview.preferredSkills.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Nice-to-Have Skills ({livePreview.preferredSkills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {livePreview.preferredSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] font-medium"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-zinc-400 py-4 text-center">
                Start typing or paste a Job Description on the left to preview extracted skills and seniority in real time.
              </p>
            )}
          </div>

          {/* Existing Hiring Projects */}
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5" />
                Active Hiring Projects ({jobs.length})
              </h3>
            </div>
            {jobs.length > 0 ? (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {jobs.map((j) => (
                  <div
                    key={j.id}
                    className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 p-3 flex items-start justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectJob(j.id)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:text-indigo-600 dark:hover:text-indigo-400 truncate">
                        {j.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                        {j.location} · {j.requiredSkills.length} skills ·{" "}
                        {formatRelativeDate(j.createdAt)}
                      </p>
                    </button>
                    {confirmDeleteId === j.id ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteJob(j.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 text-[10px] text-zinc-600 dark:text-zinc-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(j.id)}
                        className={cn(
                          "p-1 rounded text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer shrink-0"
                        )}
                        title="Delete project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-400 text-center py-4">
                No hiring projects created yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
