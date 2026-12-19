"use client";

import { useRef, useState } from "react";
import {
  UploadCloud,
  FileText,
  X,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Loader2,
  ShieldCheck,
  Briefcase,
  ArrowRight,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  Candidate,
  Job,
  SystemStatus,
  UploadFileResult,
} from "@/types/recruitment";
import { cn, getEngineLabel } from "@/lib/utils";
import { ScoreRing } from "../ui/ScoreRing";

interface ScreeningViewProps {
  jobs: Job[];
  system: SystemStatus | null;
  onComplete: (newJobId: string, processedCount: number) => Promise<void>;
  onJobCreated: (newJobId: string) => Promise<void>;
  onDeleteJob: (jobId: string) => Promise<void>;
  onInspectCandidate: (candidate: Candidate) => void;
  onToast: (type: "success" | "error" | "info", text: string) => void;
  onGoToCandidates: () => void;
}

const SAMPLE_JD_TEMPLATE = `Job Title: Full-Stack Product Engineer
Location: Bengaluru / Hybrid

We are seeking a Full-Stack Product Engineer to build fast, reliable B2B SaaS workflows.

Responsibilities:
- Ship customer-facing features in React, Next.js, and TypeScript.
- Build REST APIs and PostgreSQL data models with Node.js.
- Deploy and monitor services using Docker, CI/CD, and AWS.

Requirements:
- 3+ years of software engineering experience.
- Proficiency in TypeScript, React, Next.js, Node.js, and PostgreSQL.
- Experience with Docker and GitHub Actions CI/CD.

Nice to have:
- Experience with Supabase, Redis, Tailwind CSS, or LLMs & GenAI.`;

export function ScreeningView({
  jobs,
  system,
  onComplete,
  onJobCreated,
  onDeleteJob,
  onInspectCandidate,
  onToast,
  onGoToCandidates,
}: ScreeningViewProps) {
  const [selectedJobModeState, setSelectedJobMode] = useState<string>(
    jobs[0]?.id || "__new__"
  );
  const [jobTitle, setJobTitle] = useState("");
  const [location, setLocation] = useState("");
  const [rawJd, setRawJd] = useState("");
  const [batchLabel, setBatchLabel] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [savingRole, setSavingRole] = useState(false);
  const [confirmDeleteJobId, setConfirmDeleteJobId] = useState<string | null>(null);
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [lastResults, setLastResults] = useState<{
    jobTitle: string;
    totalFiles: number;
    processedCount: number;
    duplicateCount: number;
    errorCount: number;
    engineMode: string;
    results: UploadFileResult[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedJobMode =
    selectedJobModeState === "__new__" || jobs.some((j) => j.id === selectedJobModeState)
      ? selectedJobModeState
      : jobs[0]?.id || "__new__";

  const activeExistingJob =
    selectedJobMode !== "__new__"
      ? jobs.find((j) => j.id === selectedJobMode) || null
      : null;

  const appendFiles = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    if (arr.length === 0) return;

    const merged = [...files];
    const seen = new Set(files.map((f) => `${f.name}-${f.size}-${f.lastModified}`));
    let added = 0;

    for (const f of arr) {
      const key = `${f.name}-${f.size}-${f.lastModified}`;
      if (!seen.has(key)) {
        merged.push(f);
        seen.add(key);
        added += 1;
      }
    }

    if (merged.length > 25) {
      onToast("error", "Maximum 25 PDF resumes allowed per batch.");
      setFiles(merged.slice(0, 25));
      return;
    }

    setFiles(merged);
    if (added > 0) {
      onToast("info", `Added ${added} file${added === 1 ? "" : "s"} to batch queue.`);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveRoleOnly = async () => {
    if (rawJd.trim().length < 30) {
      onToast(
        "error",
        "Please enter a Job Description (at least 30 characters) before saving the role."
      );
      return;
    }
    setSavingRole(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: jobTitle.trim() || undefined,
          location: location.trim() || undefined,
          rawJd: rawJd.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save role.");
      await onJobCreated(data.job.id);
      setSelectedJobMode(data.job.id);
      setJobTitle("");
      setLocation("");
      setRawJd("");
      onToast("success", `Saved role "${data.job.title}" permanently.`);
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Failed to save role."
      );
    } finally {
      setSavingRole(false);
    }
  };

  const handleLoadSamplePdfs = async () => {
    setLoadingSamples(true);
    try {
      const res = await fetch("/api/sample-pdfs");
      if (!res.ok) throw new Error("Could not generate sample PDFs.");
      const data = (await res.json()) as {
        files: Array<{ fileName: string; base64: string }>;
      };
      const built = data.files.map((item) => {
        const bin = atob(item.base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
        return new File([bytes], item.fileName, { type: "application/pdf" });
      });
      setFiles(built);
      onToast(
        "info",
        "Loaded 5 real sample PDFs (4 unique candidates + 1 duplicate copy to demo deduplication)."
      );
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Failed to load sample PDFs."
      );
    } finally {
      setLoadingSamples(false);
    }
  };

  const handleRunScreening = async () => {
    if (files.length === 0) {
      onToast("error", "Please upload at least one PDF resume.");
      return;
    }
    if (selectedJobMode === "__new__" && rawJd.trim().length < 30) {
      onToast(
        "error",
        "Please paste a Job Description (at least 30 characters) or select an existing role."
      );
      return;
    }

    setIsProcessing(true);
    setLastResults(null);
    try {
      const formData = new FormData();
      formData.append("jobId", selectedJobMode);
      if (selectedJobMode === "__new__") {
        formData.append("rawJd", rawJd);
        formData.append("jobTitle", jobTitle);
        formData.append("location", location);
      }
      if (batchLabel.trim()) {
        formData.append("batchLabel", batchLabel.trim());
      }
      for (const file of files) {
        formData.append("files", file);
      }

      const res = await fetch("/api/screen", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Batch screening failed.");
      }

      setLastResults({
        jobTitle: data.job.title,
        totalFiles: data.summary.totalFiles,
        processedCount: data.summary.processedCount,
        duplicateCount: data.summary.duplicateCount,
        errorCount: data.summary.errorCount,
        engineMode: data.summary.engineMode,
        results: data.results,
      });

      setFiles([]);
      if (selectedJobMode === "__new__") {
        setSelectedJobMode(data.job.id);
      }
      await onComplete(data.job.id, data.summary.processedCount);
      onToast(
        "success",
        `Analyzed ${data.summary.processedCount} resume${data.summary.processedCount === 1 ? "" : "s"}${data.summary.duplicateCount ? `, skipped ${data.summary.duplicateCount} duplicate(s)` : ""}${data.summary.errorCount ? `, caught ${data.summary.errorCount} error(s)` : ""}.`
      );
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Could not process resume batch."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header Info Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            Batch AI Resume Screening
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Upload multiple PDF resumes in one batch. HireMind extracts structured profiles, deduplicates uploads, and produces explainable 0–100 match scores.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs shrink-0">
          <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
          <span className="text-zinc-500 dark:text-zinc-400">Active Engine:</span>
          <span className="font-semibold text-zinc-900 dark:text-zinc-50">
            {system ? system.aiProviderLabel : "Loading..."}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Step 1: Role / JD Setup */}
        <div className="xl:col-span-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                1
              </span>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Target Role & Job Description
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedJobMode("__new__")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Role
            </button>
          </div>

          {/* Role Selector */}
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Select existing requisition or create new
            </label>
            <select
              value={selectedJobMode}
              onChange={(e) => setSelectedJobMode(e.target.value)}
              className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} — {j.location} ({j.requiredSkills.length} skills)
                </option>
              ))}
              <option value="__new__">+ Create New Job Role from JD</option>
            </select>
          </div>

          {activeExistingJob ? (
            <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
                    <Briefcase className="h-4 w-4 text-indigo-600" />
                    {activeExistingJob.title}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {activeExistingJob.department} · {activeExistingJob.seniority} ·{" "}
                    {activeExistingJob.location}
                    {activeExistingJob.minYearsExperience
                      ? ` · ${activeExistingJob.minYearsExperience}+ yrs`
                      : ""}
                  </p>
                </div>
                {confirmDeleteJobId === activeExistingJob.id ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = activeExistingJob.id;
                        setConfirmDeleteJobId(null);
                        void onDeleteJob(targetId);
                      }}
                      className="px-2 py-1 rounded-md bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700 cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteJobId(null)}
                      className="px-2 py-1 rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 text-[11px] font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteJobId(activeExistingJob.id)}
                    title="Delete this role and its candidates"
                    className="p-1.5 rounded-lg text-zinc-400 dark:text-zinc-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Required Skills Used for Scoring
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeExistingJob.requiredSkills.length > 0 ? (
                    activeExistingJob.requiredSkills.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-indigo-200/80 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 text-[11px] font-medium"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      Parsed dynamically from JD text.
                    </span>
                  )}
                </div>
              </div>
              {activeExistingJob.preferredSkills.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Preferred / Bonus Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeExistingJob.preferredSkills.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <details className="pt-1">
                <summary className="text-xs font-medium text-indigo-700 cursor-pointer hover:underline">
                  View full Job Description
                </summary>
                <pre className="mt-2 max-h-40 overflow-auto text-[11px] text-zinc-600 dark:text-zinc-400 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-lg p-3 whitespace-pre-wrap font-sans leading-relaxed">
                  {activeExistingJob.rawJd}
                </pre>
              </details>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Job Title (optional)
                  </label>
                  <input
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer"
                    className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Location (optional)
                  </label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Remote / Bengaluru"
                    className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Job Description *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setJobTitle("Full-Stack Product Engineer");
                      setLocation("Bengaluru / Hybrid");
                      setRawJd(SAMPLE_JD_TEMPLATE);
                    }}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Fill sample JD
                  </button>
                </div>
                <textarea
                  value={rawJd}
                  onChange={(e) => setRawJd(e.target.value)}
                  rows={8}
                  placeholder="Paste the full Job Description including responsibilities, required skills, and years of experience..."
                  className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 leading-relaxed resize-none"
                />
              </div>
              <button
                type="button"
                disabled={savingRole || rawJd.trim().length < 30}
                onClick={handleSaveRoleOnly}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {savingRole ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving Role...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Save Role Permanently
                  </>
                )}
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Batch Label (optional)
            </label>
            <input
              value={batchLabel}
              onChange={(e) => setBatchLabel(e.target.value)}
              placeholder="e.g. LinkedIn Inbound — Week 3"
              className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
            />
          </div>
        </div>

        {/* Step 2: PDF Batch Upload */}
        <div className="xl:col-span-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Upload PDF, DOCX & CV Images
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loadingSamples || isProcessing}
                onClick={handleLoadSamplePdfs}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100 disabled:opacity-50 cursor-pointer"
              >
                {loadingSamples ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                Load 5 Test Resumes
              </button>
              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                {files.length} / 25
              </span>
            </div>
          </div>

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              appendFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer",
              isDragging
                ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 scale-[1.005]"
                : "border-zinc-300 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/60 hover:border-indigo-400 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/30"
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) appendFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-100/80 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Drag & drop PDF, DOCX, or CV images here, or click to browse
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Supports individual resumes or a single compiled PDF/DOCX packet containing up to 25 resumes (PDF, DOCX, PNG, JPG, WEBP · max 10 MB/file) with SHA-256 duplicate detection.
            </p>
          </div>

          {/* Queued Files List */}
          {files.length > 0 && (
            <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-56 overflow-y-auto">
              {files.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-zinc-900"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span className="text-xs font-medium text-zinc-800 dark:text-zinc-100 truncate">
                      {file.name}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 shrink-0">
                      {formatBytes(file.size)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(idx);
                    }}
                    className="p-1 rounded text-zinc-400 dark:text-zinc-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Responsible AI Safeguard Bar */}
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30 px-4 py-3 flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-emerald-900 dark:text-emerald-300">Fairness Guardrail Active:</strong>{" "}
              Sensitive personal attributes (age, gender, religion, caste, disability, photos) are redacted prior to scoring. No fabricated facts — missing info is explicitly marked.
            </p>
          </div>

          {/* Primary Action */}
          <div className="mt-auto pt-2 flex flex-wrap items-center justify-between gap-3">
            {files.length > 0 && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setFiles([])}
                className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:text-zinc-100 cursor-pointer"
              >
                Clear queue
              </button>
            )}
            <button
              type="button"
              disabled={isProcessing || files.length === 0}
              onClick={handleRunScreening}
              className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-xs transition-all cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Extracting & Screening {files.length} PDF{files.length === 1 ? "" : "s"}...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze {files.length > 0 ? `${files.length} ` : ""}Resume
                  {files.length === 1 ? "" : "s"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Live Batch Results Ledger */}
      {lastResults && (
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden animate-fade-in-up">
          <div className="px-6 py-4 bg-zinc-50/70 dark:bg-zinc-900/80 border-b border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                Batch Screening Report — {lastResults.jobTitle}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 flex flex-wrap items-center gap-2">
                <span className="text-emerald-700 font-semibold">
                  {lastResults.processedCount} screened
                </span>
                <span>·</span>
                <span className="text-amber-700 font-semibold">
                  {lastResults.duplicateCount} duplicates skipped
                </span>
                <span>·</span>
                <span className="text-rose-700 font-semibold">
                  {lastResults.errorCount} errors
                </span>
                <span>·</span>
                <span className="font-mono text-[11px] bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-700 px-1.5 py-0.5 rounded">
                  Engine: {getEngineLabel(lastResults.engineMode as never)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToCandidates}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer shrink-0"
            >
              View Ranked Table
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {lastResults.results.map((r, idx) => (
              <div
                key={`${r.fileName}-${idx}`}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  {r.status === "processed" && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  )}
                  {r.status === "duplicate" && (
                    <Copy className="h-5 w-5 text-amber-500 shrink-0" />
                  )}
                  {r.status === "error" && (
                    <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50 truncate">
                      {r.fileName}
                    </p>
                    <p
                      className={cn(
                        "text-xs mt-0.5",
                        r.status === "processed" && "text-zinc-600 dark:text-zinc-400",
                        r.status === "duplicate" && "text-amber-700",
                        r.status === "error" && "text-rose-700"
                      )}
                    >
                      {r.message}
                    </p>
                  </div>
                </div>
                {r.candidate && (
                  <div className="flex items-center gap-3 shrink-0">
                    <ScoreRing score={r.candidate.matchScore} size={40} strokeWidth={4} />
                    <button
                      type="button"
                      onClick={() => onInspectCandidate(r.candidate!)}
                      className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
                    >
                      Inspect Profile
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
