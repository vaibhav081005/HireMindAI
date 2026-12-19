"use client";

import { useEffect, useState } from "react";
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
} from "lucide-react";
import type { Job, JobPosting, SystemStatus } from "@/types/recruitment";
import { cn, getEngineLabel } from "@/lib/utils";

interface JobPostStudioViewProps {
  jobs: Job[];
  jobPostings: JobPosting[];
  system: SystemStatus | null;
  onRefresh: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", text: string) => void;
}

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

  const [activePosting, setActivePosting] = useState<JobPosting | null>(
    jobPostings[0] || null
  );
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedMode, setCopiedMode] = useState<"text" | "md" | null>(null);
  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");

  useEffect(() => {
    if (jobPostings.length === 0) {
      setActivePosting(null);
    } else if (!activePosting || !jobPostings.some((p) => p.id === activePosting.id)) {
      setActivePosting(jobPostings[0]);
    }
  }, [jobPostings, activePosting]);

  const handleSelectSourceJob = (id: string) => {
    setSourceJobId(id);
    if (id !== "__custom__") {
      const found = jobs.find((j) => j.id === id);
      if (found) {
        setRawJd(found.rawJd);
        setTitleOverride(found.title);
        setLocationOverride(found.location);
      }
    }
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
          jobId: sourceJobId !== "__custom__" ? sourceJobId : null,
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
      await onRefresh();
      onToast("success", "Ready-to-publish job posting and platform plan generated.");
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
${p.applicationCta}
`;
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
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            AI Job Post Generator & Channel Advisor
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Transform any raw JD or role brief into an inclusive, ready-to-publish job post with tailored platform recommendations.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs shrink-0">
          <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
          <span className="text-slate-500">Generator:</span>
          <span className="font-semibold text-slate-900">
            {system ? system.aiProviderLabel : "Loading..."}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Input Controls */}
        <div className="xl:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit">
          <h3 className="text-sm font-semibold text-slate-900">
            1. Role Input & Tone
          </h3>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Load from existing job or write custom
            </label>
            <select
              value={sourceJobId}
              onChange={(e) => handleSelectSourceJob(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} ({j.location})
                </option>
              ))}
              <option value="__custom__">Custom JD / Role Notes</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Company Name
              </label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Writing Tone
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as typeof tone)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="professional">Crisp & Professional</option>
                <option value="startup">High-Ownership Startup</option>
                <option value="inclusive">Warm & Inclusive</option>
                <option value="executive">Executive / Leadership</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Title Override
              </label>
              <input
                value={titleOverride}
                onChange={(e) => setTitleOverride(e.target.value)}
                placeholder="Auto-detected from JD"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Compensation Band (optional)
              </label>
              <input
                value={compensationRange}
                onChange={(e) => setCompensationRange(e.target.value)}
                placeholder="e.g. ₹28L–₹40L + ESOPs"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Source Job Description or Rough Role Brief *
            </label>
            <textarea
              value={rawJd}
              onChange={(e) => setRawJd(e.target.value)}
              rows={9}
              placeholder="Paste your raw JD, hiring manager notes, or required skills..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
            />
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Post & Channels...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Job Posting
              </>
            )}
          </button>

          {jobPostings.length > 1 && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Saved Drafts ({jobPostings.length})
              </p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {jobPostings.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePosting(p)}
                    className={cn(
                      "w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer",
                      activePosting?.id === p.id
                        ? "bg-indigo-50 border-indigo-200 text-indigo-900 font-semibold"
                        : "bg-slate-50/50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <p className="truncate">{p.title}</p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {p.location} · {getEngineLabel(p.engineMode)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Editable Ready-to-Publish Posting + Platform Recommendations */}
        <div className="xl:col-span-8 space-y-6">
          {activePosting ? (
            <>
              {/* Editable Job Post Card */}
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      2. Editable Ready-to-Publish Posting
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] text-slate-500">
                      {getEngineLabel(activePosting.engineMode)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 mr-1">
                      <button
                        type="button"
                        onClick={() => setViewMode("edit")}
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer",
                          viewMode === "edit"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-600 hover:text-slate-900"
                        )}
                      >
                        <PencilLine className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("preview")}
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer",
                          viewMode === "preview"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-600 hover:text-slate-900"
                        )}
                      >
                        <Eye className="h-3 w-3" />
                        Preview
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveEdits}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? "Saving..." : "Save Edits"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy("text")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      {copiedMode === "md" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <FileCode2 className="h-3.5 w-3.5" />
                      )}
                      Copy Markdown
                    </button>
                  </div>
                </div>

                {viewMode === "preview" ? (
                  <div className="p-6 space-y-5 bg-white">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-indigo-700 font-semibold mb-1">
                        <span>{companyName || "Our Team"}</span>
                        <span>·</span>
                        <span>{activePosting.location}</span>
                        <span>·</span>
                        <span>{activePosting.employmentType}</span>
                        <span>·</span>
                        <span>{activePosting.experienceRange}</span>
                      </div>
                      <h2 className="text-2xl font-bold text-slate-900">{activePosting.title}</h2>
                      <p className="text-sm text-slate-600 mt-1">{activePosting.tagline}</p>
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-900">About the Role</h4>
                      <p className="text-sm text-slate-700 leading-relaxed">{activePosting.aboutRole}</p>
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-900">Key Responsibilities</h4>
                      <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-700">
                        {activePosting.responsibilities.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-900">Requirements</h4>
                      <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-700">
                        {activePosting.requirements.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                    {activePosting.niceToHave.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-bold text-slate-900">Nice to Have</h4>
                        <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-700">
                          {activePosting.niceToHave.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-900">Compensation & Benefits</h4>
                      <p className="text-sm text-slate-700">{activePosting.compensationNote}</p>
                      <ul className="list-disc list-inside space-y-1 text-sm text-slate-700">
                        {activePosting.benefits.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl bg-indigo-50/60 border border-indigo-200 p-4 text-sm text-slate-800">
                      {activePosting.applicationCta}
                    </div>
                  </div>
                ) : (
                <div className="p-5 space-y-5">
                  {/* Title & Meta */}
                  <div className="space-y-2.5">
                    <input
                      value={activePosting.title}
                      onChange={(e) =>
                        setActivePosting({ ...activePosting, title: e.target.value })
                      }
                      className="w-full text-xl font-bold text-slate-900 border-b border-transparent hover:border-slate-200 focus:border-indigo-400 focus:outline-none pb-1"
                    />
                    <input
                      value={activePosting.tagline}
                      onChange={(e) =>
                        setActivePosting({ ...activePosting, tagline: e.target.value })
                      }
                      className="w-full text-sm text-indigo-700 font-medium border-b border-transparent hover:border-slate-200 focus:border-indigo-400 focus:outline-none pb-1"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <input
                          value={activePosting.location}
                          onChange={(e) =>
                            setActivePosting({
                              ...activePosting,
                              location: e.target.value,
                            })
                          }
                          className="bg-transparent w-full text-slate-700 focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <input
                          value={activePosting.employmentType}
                          onChange={(e) =>
                            setActivePosting({
                              ...activePosting,
                              employmentType: e.target.value,
                            })
                          }
                          className="bg-transparent w-full text-slate-700 focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs">
                        <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <input
                          value={activePosting.experienceRange}
                          onChange={(e) =>
                            setActivePosting({
                              ...activePosting,
                              experienceRange: e.target.value,
                            })
                          }
                          className="bg-transparent w-full text-slate-700 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* About */}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      About the Role
                    </label>
                    <textarea
                      rows={3}
                      value={activePosting.aboutRole}
                      onChange={(e) =>
                        setActivePosting({
                          ...activePosting,
                          aboutRole: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>

                  {/* Responsibilities & Requirements */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Key Responsibilities (one per line)
                      </label>
                      <textarea
                        rows={6}
                        value={activePosting.responsibilities.join("\n")}
                        onChange={(e) =>
                          setActivePosting({
                            ...activePosting,
                            responsibilities: e.target.value
                              .split("\n")
                              .filter((l) => l.trim().length > 0),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Requirements (one per line)
                      </label>
                      <textarea
                        rows={6}
                        value={activePosting.requirements.join("\n")}
                        onChange={(e) =>
                          setActivePosting({
                            ...activePosting,
                            requirements: e.target.value
                              .split("\n")
                              .filter((l) => l.trim().length > 0),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                  </div>

                  {/* Nice to Have & Benefits */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Nice to Have (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={activePosting.niceToHave.join("\n")}
                        onChange={(e) =>
                          setActivePosting({
                            ...activePosting,
                            niceToHave: e.target.value
                              .split("\n")
                              .filter((l) => l.trim().length > 0),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Benefits (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={activePosting.benefits.join("\n")}
                        onChange={(e) =>
                          setActivePosting({
                            ...activePosting,
                            benefits: e.target.value
                              .split("\n")
                              .filter((l) => l.trim().length > 0),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                  </div>

                  {/* Compensation & Skills */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Compensation Note
                      </label>
                      <input
                        value={activePosting.compensationNote}
                        onChange={(e) =>
                          setActivePosting({
                            ...activePosting,
                            compensationNote: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Skills (comma separated)
                      </label>
                      <input
                        value={activePosting.skills.join(", ")}
                        onChange={(e) =>
                          setActivePosting({
                            ...activePosting,
                            skills: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Application Call-to-Action
                    </label>
                    <textarea
                      rows={2}
                      value={activePosting.applicationCta}
                      onChange={(e) =>
                        setActivePosting({
                          ...activePosting,
                          applicationCta: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>
                </div>
                )}
              </div>

              {/* Recommended Platforms */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Globe2 className="h-4 w-4 text-indigo-600" />
                      3. Recommended Publishing Platforms
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tailored channel strategy based on role domain, seniority, and location.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {activePosting.recommendedPlatforms.map((plat) => (
                    <div
                      key={plat.platform}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {plat.platform}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {plat.category} · {plat.estimatedReach}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono text-sm font-bold text-indigo-700 tabular-nums">
                              {plat.fitScore}%
                            </span>
                            <span
                              className={cn(
                                "block text-[10px] font-semibold mt-0.5 px-1.5 py-0.5 rounded",
                                plat.priority === "Must Post"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : plat.priority === "Recommended"
                                    ? "bg-indigo-100 text-indigo-800"
                                    : "bg-slate-200 text-slate-700"
                              )}
                            >
                              {plat.priority}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-700 mt-2.5 leading-relaxed">
                          {plat.reason}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200/80 px-3 py-2 text-[11px] text-slate-600">
                        <strong className="text-slate-800">Tip:</strong> {plat.postingTip}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
              <Sparkles className="h-8 w-8 text-indigo-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-800">
                Ready to craft your job posting
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Paste a Job Description on the left and click Generate Job Posting.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
