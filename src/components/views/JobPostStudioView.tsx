"use client";

import { useState } from "react";
import {
  Sparkles,
  Copy,
  Check,
  Globe2,
  Loader2,
  Save,
  MapPin,
  Briefcase,
  Clock,
  FileCode2,
  Eye,
  PencilLine,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Lightbulb,
  Plus,
  Trash2,
} from "lucide-react";
import type { Job, JobPosting, SystemStatus } from "@/types/recruitment";
import { cn } from "@/lib/utils";

interface JobPostStudioViewProps {
  jobs: Job[];
  jobPostings: JobPosting[];
  system: SystemStatus | null;
  onRefresh: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", text: string) => void;
}

type StudioTab = "preview" | "edit" | "channels";

const TONE_OPTIONS: Array<{
  value: "professional" | "startup" | "inclusive" | "executive";
  label: string;
}> = [
  { value: "professional", label: "Professional" },
  { value: "startup", label: "Startup" },
  { value: "inclusive", label: "Inclusive" },
  { value: "executive", label: "Executive" },
];

export function JobPostStudioView({
  jobs,
  jobPostings,
  system,
  onRefresh,
  onToast,
}: JobPostStudioViewProps) {
  const [sourceJobId, setSourceJobId] = useState<string>(jobs[0]?.id || "__custom__");
  const [companyName, setCompanyName] = useState("HireMind Partner Co.");
  const [titleOverride, setTitleOverride] = useState("");
  const [locationOverride, setLocationOverride] = useState("");
  const [compensationRange, setCompensationRange] = useState("");
  const [tone, setTone] = useState<"professional" | "startup" | "executive" | "inclusive">("professional");
  const [rawJd, setRawJd] = useState(jobs[0]?.rawJd || "");
  const [showOptions, setShowOptions] = useState(false);

  const [activePostingDraft, setActivePosting] = useState<JobPosting | null>(
    jobPostings[0] || null
  );
  const [startedBlank, setStartedBlank] = useState(false);
  const [studioTab, setStudioTab] = useState<StudioTab>("preview");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [copiedMode, setCopiedMode] = useState<"text" | "md" | null>(null);

  const activePosting =
    activePostingDraft !== null
      ? activePostingDraft
      : startedBlank || jobPostings.length === 0
        ? null
        : jobPostings[0];

  const handleStartBlank = () => {
    setStartedBlank(true);
    setSourceJobId("__custom__");
    setRawJd("");
    setTitleOverride("");
    setLocationOverride("");
    setCompensationRange("");
    setActivePosting(null);
    setIsDirty(false);
  };

  const handleSelectSourceJob = (id: string) => {
    setSourceJobId(id);
    if (id !== "__custom__") {
      const found = jobs.find((j) => j.id === id);
      if (found) {
        setRawJd(found.rawJd);
        setTitleOverride(found.title);
        setLocationOverride(found.location);
      }
      const matchingPost = jobPostings.find((p) => p.jobId === id);
      if (matchingPost) {
        setStartedBlank(false);
        setActivePosting(matchingPost);
      } else {
        setStartedBlank(true);
        setActivePosting(null);
      }
    } else {
      handleStartBlank();
    }
  };

  const handleDeletePosting = async (id: string) => {
    try {
      const res = await fetch(`/api/job-posts/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete posting");
      if (activePosting?.id === id) {
        setActivePosting(null);
        setStartedBlank(true);
      }
      await onRefresh();
      onToast("info", "Job posting removed.");
    } catch {
      onToast("error", "Could not delete job posting.");
    }
  };

  const patchDraft = (patch: Partial<JobPosting>) => {
    if (!activePosting) return;
    setActivePosting({ ...activePosting, ...patch });
    setIsDirty(true);
  };

  const handleGenerate = async () => {
    if (rawJd.trim().length < 20) {
      onToast(
        "error",
        "Please enter a Job Description or basic role summary (at least 20 characters)."
      );
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/job-posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawJd,
          jobId: sourceJobId && sourceJobId !== "__custom__" ? sourceJobId : null,
          companyName,
          title: titleOverride || undefined,
          location: locationOverride || undefined,
          compensationRange: compensationRange || undefined,
          tone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate job posting.");
      setActivePosting(data.jobPosting);
      setStartedBlank(false);
      setIsDirty(false);
      setStudioTab("preview");
      await onRefresh();
      onToast("success", "Ready-to-publish job posting and channel plan generated.");
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Could not generate job posting."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEdits = async () => {
    if (!activePosting) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/job-posts/${activePosting.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activePosting.title,
          tagline: activePosting.tagline,
          aboutRole: activePosting.aboutRole,
          responsibilities: activePosting.responsibilities,
          requirements: activePosting.requirements,
          niceToHave: activePosting.niceToHave,
          experienceRange: activePosting.experienceRange,
          skills: activePosting.skills,
          compensationNote: activePosting.compensationNote,
          location: activePosting.location,
          employmentType: activePosting.employmentType,
          benefits: activePosting.benefits,
          applicationCta: activePosting.applicationCta,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save edits.");
      setActivePosting(data.jobPosting);
      setIsDirty(false);
      await onRefresh();
      onToast("success", "Job posting edits saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const formatPosting = (format: "text" | "md") => {
    if (!activePosting) return "";
    const p = activePosting;
    if (format === "md") {
      return `# ${p.title}
*${p.tagline}*

**Location:** ${p.location} | **Type:** ${p.employmentType} | **Experience:** ${p.experienceRange}

## About the Role
${p.aboutRole}

## Key Responsibilities
${p.responsibilities.map((r) => `- ${r}`).join("\n")}

## Requirements
${p.requirements.map((r) => `- ${r}`).join("\n")}

${p.niceToHave.length > 0 ? `## Nice to Have\n${p.niceToHave.map((r) => `- ${r}`).join("\n")}\n` : ""}
## Core Skills
${p.skills.join(", ")}

## Compensation & Benefits
${p.compensationNote}
${p.benefits.map((b) => `- ${b}`).join("\n")}

## How to Apply
${p.applicationCta}`;
    }

    return `${p.title}
${p.tagline}
Location: ${p.location} | Type: ${p.employmentType} | Experience: ${p.experienceRange}

ABOUT THE ROLE
${p.aboutRole}

KEY RESPONSIBILITIES
${p.responsibilities.map((r) => `• ${r}`).join("\n")}

REQUIREMENTS
${p.requirements.map((r) => `• ${r}`).join("\n")}

${p.niceToHave.length > 0 ? `NICE TO HAVE\n${p.niceToHave.map((r) => `• ${r}`).join("\n")}\n` : ""}
CORE SKILLS
${p.skills.join(", ")}

COMPENSATION & BENEFITS
${p.compensationNote}
${p.benefits.map((b) => `• ${b}`).join("\n")}

HOW TO APPLY
${p.applicationCta}`;
  };

  const handleCopy = async (format: "text" | "md") => {
    const content = formatPosting(format);
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopiedMode(format);
    onToast(
      "success",
      format === "md" ? "Copied Markdown posting!" : "Copied formatted job posting!"
    );
    setTimeout(() => setCopiedMode(null), 2000);
  };

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            AI Job Post Studio
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Turn any Job Description into a polished job listing and channel distribution plan.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs shrink-0">
          <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
          <span className="text-zinc-500 dark:text-zinc-400">Engine:</span>
          <span className="font-semibold text-zinc-900 dark:text-zinc-50">
            {system ? system.aiProviderLabel : "Loading..."}
          </span>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Clean Role Brief Composer */}
        <div className="xl:col-span-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Role Brief</h3>
            <button
              type="button"
              onClick={handleStartBlank}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Blank Post
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Source Requisition
            </label>
            <select
              value={sourceJobId}
              onChange={(e) => handleSelectSourceJob(e.target.value)}
              className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 px-3 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} ({j.location})
                </option>
              ))}
              <option value="__custom__">+ Custom JD / Role Notes</option>
            </select>
          </div>

          {/* Tone Pills */}
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Writing Tone
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {TONE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTone(opt.value)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer",
                    tone === opt.value
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-zinc-600 dark:text-zinc-400 border-zinc-200/80 dark:border-zinc-800 hover:border-indigo-300"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Source JD */}
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Job Description or Rough Notes
            </label>
            <textarea
              value={rawJd}
              onChange={(e) => setRawJd(e.target.value)}
              rows={7}
              placeholder="Paste your raw JD, required skills, or hiring manager notes..."
              className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 px-3 py-2.5 text-xs text-zinc-800 dark:text-zinc-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
            />
          </div>

          {/* Collapsible Optional Overrides */}
          <div className="border-t border-zinc-100 dark:border-zinc-800/80 pt-3">
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:text-zinc-50 cursor-pointer"
            >
              <span>Company, Title & Compensation (Optional)</span>
              {showOptions ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showOptions && (
              <div className="mt-3 space-y-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Company Name
                  </label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                      Title Override
                    </label>
                    <input
                      value={titleOverride}
                      onChange={(e) => setTitleOverride(e.target.value)}
                      placeholder="Auto from JD"
                      className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                      Location
                    </label>
                    <input
                      value={locationOverride}
                      onChange={(e) => setLocationOverride(e.target.value)}
                      placeholder="Auto from JD"
                      className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Compensation Band
                  </label>
                  <input
                    value={compensationRange}
                    onChange={(e) => setCompensationRange(e.target.value)}
                    placeholder="e.g. ₹28L–₹40L + ESOPs"
                    className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 shadow-xs cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Post...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Job Posting
              </>
            )}
          </button>

          {/* Saved Drafts Switcher */}
          {jobPostings.length > 0 && (
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2">
                Saved Postings ({jobPostings.length})
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {jobPostings.map((p) => (
                  <div
                    key={p.id}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs border transition-colors",
                      activePosting?.id === p.id
                        ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-950 dark:text-indigo-200 font-semibold"
                        : "bg-zinc-50/60 dark:bg-zinc-900/70 border-zinc-200/80 dark:border-zinc-800/80 text-zinc-700 dark:text-zinc-300 hover:bg-slate-100"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setStartedBlank(false);
                        setActivePosting(p);
                        setIsDirty(false);
                      }}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <p className="truncate">{p.title}</p>
                      <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5 font-normal">
                        {p.location} · {p.employmentType}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePosting(p.id)}
                      title="Delete saved posting"
                      className="p-1 rounded text-zinc-400 dark:text-zinc-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Clean Tabbed Studio */}
        <div className="xl:col-span-8">
          {activePosting ? (
            <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-xs">
              {/* Studio Toolbar */}
              <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/80 flex flex-wrap items-center justify-between gap-3">
                {/* Navigation Tabs */}
                <div className="inline-flex rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80 p-1">
                  <button
                    type="button"
                    onClick={() => setStudioTab("preview")}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                      studioTab === "preview"
                        ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                    )}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Post Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudioTab("edit")}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                      studioTab === "edit"
                        ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                    )}
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                    Edit Content
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudioTab("channels")}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                      studioTab === "channels"
                        ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                    )}
                  >
                    <Globe2 className="h-3.5 w-3.5" />
                    Where to Post
                    <span className="px-1.5 py-0.2 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-mono text-[10px]">
                      {activePosting.recommendedPlatforms.length}
                    </span>
                  </button>
                </div>

                {/* Right Action Buttons */}
                <div className="flex items-center gap-2">
                  {isDirty && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveEdits}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopy("text")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    {copiedMode === "text" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy Post
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy("md")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    {copiedMode === "md" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <FileCode2 className="h-3.5 w-3.5" />
                    )}
                    Markdown
                  </button>
                </div>
              </div>

              {/* TAB 1: CLEAN EDITORIAL PREVIEW */}
              {studioTab === "preview" && (
                <div className="p-6 sm:p-8 space-y-6">
                  {/* Hero Header */}
                  <div className="pb-6 border-b border-zinc-100 dark:border-zinc-800/80">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1.5">
                      {companyName || "Open Position"}
                    </p>
                    <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
                      {activePosting.title}
                    </h2>
                    {activePosting.tagline && (
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                        {activePosting.tagline}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 mt-4">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium">
                        <MapPin className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                        {activePosting.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium">
                        <Briefcase className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                        {activePosting.employmentType}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium">
                        <Clock className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                        {activePosting.experienceRange}
                      </span>
                    </div>
                  </div>

                  {/* About */}
                  <section className="space-y-2">
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">About the Role</h4>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      {activePosting.aboutRole}
                    </p>
                  </section>

                  {/* Responsibilities & Requirements */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <section className="space-y-2.5">
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                        Key Responsibilities
                      </h4>
                      <ul className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                        {activePosting.responsibilities.map((r, i) => (
                          <li key={i} className="flex items-start gap-2 leading-relaxed">
                            <CheckCircle2 className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="space-y-2.5">
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                        What We&apos;re Looking For
                      </h4>
                      <ul className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                        {activePosting.requirements.map((r, i) => (
                          <li key={i} className="flex items-start gap-2 leading-relaxed">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>

                  {/* Nice to Have & Skills */}
                  {activePosting.niceToHave.length > 0 && (
                    <section className="space-y-2">
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Nice to Have</h4>
                      <ul className="list-disc list-inside space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                        {activePosting.niceToHave.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {activePosting.skills.length > 0 && (
                    <section className="space-y-2">
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Core Skills</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {activePosting.skills.map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 text-xs font-medium"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Compensation & Benefits */}
                  <section className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800/80 p-4 space-y-2">
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                      Compensation & Benefits
                    </h4>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 font-medium">
                      {activePosting.compensationNote}
                    </p>
                    {activePosting.benefits.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {activePosting.benefits.map((b, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-700 text-xs text-zinc-700 dark:text-zinc-200"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* CTA */}
                  <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800 p-4 text-sm text-indigo-950 dark:text-indigo-200 leading-relaxed">
                    {activePosting.applicationCta}
                  </div>
                </div>
              )}

              {/* TAB 2: CLEAN STRUCTURED EDITOR */}
              {studioTab === "edit" && (
                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Job Title
                      </label>
                      <input
                        value={activePosting.title}
                        onChange={(e) => patchDraft({ title: e.target.value })}
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Tagline
                      </label>
                      <input
                        value={activePosting.tagline}
                        onChange={(e) => patchDraft({ tagline: e.target.value })}
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-sm text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Location
                      </label>
                      <input
                        value={activePosting.location}
                        onChange={(e) => patchDraft({ location: e.target.value })}
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Employment Type
                      </label>
                      <input
                        value={activePosting.employmentType}
                        onChange={(e) => patchDraft({ employmentType: e.target.value })}
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Experience Range
                      </label>
                      <input
                        value={activePosting.experienceRange}
                        onChange={(e) => patchDraft({ experienceRange: e.target.value })}
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      About the Role
                    </label>
                    <textarea
                      rows={3}
                      value={activePosting.aboutRole}
                      onChange={(e) => patchDraft({ aboutRole: e.target.value })}
                      className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-3 text-xs text-zinc-800 dark:text-zinc-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Responsibilities (one per line)
                      </label>
                      <textarea
                        rows={5}
                        value={activePosting.responsibilities.join("\n")}
                        onChange={(e) =>
                          patchDraft({
                            responsibilities: e.target.value
                              .split("\n")
                              .filter((l) => l.trim().length > 0),
                          })
                        }
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-3 text-xs text-zinc-800 dark:text-zinc-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Requirements (one per line)
                      </label>
                      <textarea
                        rows={5}
                        value={activePosting.requirements.join("\n")}
                        onChange={(e) =>
                          patchDraft({
                            requirements: e.target.value
                              .split("\n")
                              .filter((l) => l.trim().length > 0),
                          })
                        }
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-3 text-xs text-zinc-800 dark:text-zinc-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Nice to Have (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={activePosting.niceToHave.join("\n")}
                        onChange={(e) =>
                          patchDraft({
                            niceToHave: e.target.value
                              .split("\n")
                              .filter((l) => l.trim().length > 0),
                          })
                        }
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-3 text-xs text-zinc-800 dark:text-zinc-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Benefits (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={activePosting.benefits.join("\n")}
                        onChange={(e) =>
                          patchDraft({
                            benefits: e.target.value
                              .split("\n")
                              .filter((l) => l.trim().length > 0),
                          })
                        }
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-3 text-xs text-zinc-800 dark:text-zinc-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Compensation Note
                      </label>
                      <input
                        value={activePosting.compensationNote}
                        onChange={(e) => patchDraft({ compensationNote: e.target.value })}
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Core Skills (comma-separated)
                      </label>
                      <input
                        value={activePosting.skills.join(", ")}
                        onChange={(e) =>
                          patchDraft({
                            skills: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveEdits}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? "Saving..." : "Save All Changes"}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: RECOMMENDED PUBLISHING PLATFORMS */}
              {studioTab === "channels" && (
                <div className="p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                      Recommended Channels for {activePosting.title}
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Ranked by audience alignment, role seniority, and geographic reach.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {activePosting.recommendedPlatforms.map((plat) => (
                      <div
                        key={plat.platform}
                        className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                              {plat.platform}
                            </span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-semibold",
                                plat.priority === "Must Post"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : plat.priority === "Recommended"
                                    ? "bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300"
                                    : "bg-slate-200 text-zinc-700 dark:text-zinc-300"
                              )}
                            >
                              {plat.priority}
                            </span>
                            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                              {plat.category} · {plat.estimatedReach}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-indigo-600"
                                style={{ width: `${plat.fitScore}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
                              {plat.fitScore}%
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {plat.reason}
                        </p>

                        <div className="flex items-start gap-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 px-3 py-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                          <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-zinc-800 dark:text-zinc-100">Posting tip:</strong>{" "}
                            {plat.postingTip}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-14 text-center">
              <Sparkles className="h-8 w-8 text-indigo-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                No job posting generated yet
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Select a role or paste your notes on the left and click Generate Job Posting.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
