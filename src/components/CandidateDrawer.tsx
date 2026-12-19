"use client";

import { useEffect, useState } from "react";
import {
  X,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Briefcase,
  GraduationCap,
  FolderGit2,
  Award,
  Mail,
  Phone,
  MapPin,
  FileText,
  Sparkles,
  Scale,
  BookmarkCheck,
  Clock,
  Archive,
  Trash2,
  MessageSquareText,
  Save,
  Info,
  Send,
  Copy,
  Check,
} from "lucide-react";
import type { Candidate, CandidateStatus, Job } from "@/types/recruitment";
import { cn, getEngineLabel, getStatusMeta, getTierMeta } from "@/lib/utils";
import { ScoreRing } from "./ui/ScoreRing";

interface CandidateDrawerProps {
  candidate: Candidate | null;
  job: Job | null;
  isCompared: boolean;
  onClose: () => void;
  onToggleCompare: (id: string) => void;
  onUpdateCandidate: (
    id: string,
    patch: { status?: CandidateStatus; recruiterNotes?: string }
  ) => Promise<void>;
  onDeleteCandidate: (id: string) => Promise<void>;
}

export function CandidateDrawer({
  candidate,
  job,
  isCompared,
  onClose,
  onToggleCompare,
  onUpdateCandidate,
  onDeleteCandidate,
}: CandidateDrawerProps) {
  const [notes, setNotes] = useState(candidate?.recruiterNotes || "");
  const [savingNotes, setSavingNotes] = useState(false);
  const [showRawText, setShowRawText] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [emailType, setEmailType] = useState<"invite" | "keep_in_touch">("invite");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);

  useEffect(() => {
    if (!candidate) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [candidate, onClose]);

  if (!candidate) return null;

  const tier = getTierMeta(candidate.recommendationTier);
  const statusMeta = getStatusMeta(candidate.status);

  const handleStatus = async (status: CandidateStatus) => {
    setUpdatingStatus(true);
    try {
      await onUpdateCandidate(candidate.id, { status });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await onUpdateCandidate(candidate.id, { recruiterNotes: notes });
    } finally {
      setSavingNotes(false);
    }
  };

  const breakdownRows = [
    { key: "skills", label: "Required Skills Match", data: candidate.scoreBreakdown.skills },
    { key: "experience", label: "Relevant Experience & Impact", data: candidate.scoreBreakdown.experience },
    { key: "projects", label: "Projects & Technical Depth", data: candidate.scoreBreakdown.projects },
    { key: "education", label: "Education & Domain Fit", data: candidate.scoreBreakdown.education },
  ];

  const firstName = candidate.fullName.split(/\s+/)[0] || "there";
  const roleTitle = job?.title || "our open role";
  const topHighlight =
    candidate.strengths[0]?.point ||
    (candidate.matchedSkills.length > 0
      ? `your experience with ${candidate.matchedSkills.slice(0, 3).join(", ")}`
      : "your background");

  const draftedEmail =
    emailType === "invite"
      ? `Subject: Next Steps — ${roleTitle} Interview Invitation\n\nHi ${firstName},\n\nThank you for applying for the ${roleTitle} position! Our team reviewed your resume and was especially impressed by ${topHighlight.toLowerCase()}.\n\nWe would love to invite you to a 30-minute introductory screening call to discuss your work${candidate.projects[0] ? ` (including ${candidate.projects[0].name})` : ""} and share more about the team.\n\nCould you reply with two time windows that work best for you over the next few days?\n\nBest regards,\nRecruiting Team`
      : `Subject: Update on your ${roleTitle} application\n\nHi ${firstName},\n\nThank you for taking the time to apply for the ${roleTitle} role. While we've decided to move forward with candidates whose background aligns slightly closer to our immediate needs, we appreciated seeing ${topHighlight.toLowerCase()}.\n\nWith your permission, we'd love to keep your profile in mind for upcoming openings that match your skills.\n\nWishing you all the best,\nRecruiting Team`;

  const handleCopyEmail = async () => {
    await navigator.clipboard.writeText(draftedEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyHmBrief = async () => {
    const brief = [
      `CANDIDATE EVALUATION BRIEF — ${candidate.fullName}`,
      `Role: ${roleTitle} | Match Score: ${candidate.matchScore}/100 (${tier.label}) | Status: ${statusMeta.label}`,
      `Experience: ${candidate.yearsExperience !== null ? `${candidate.yearsExperience} yrs` : "Not specified"} | Current: ${candidate.currentRole || "Not specified"}`,
      "",
      "SCORE BREAKDOWN:",
      ...breakdownRows.map((r) => `- ${r.label} (${Math.round(r.data.weight * 100)}%): ${r.data.score}/100 — ${r.data.rationale}`),
      "",
      `MATCHED SKILLS: ${candidate.matchedSkills.join(", ") || "None"}`,
      `MISSING SKILLS: ${candidate.missingSkills.join(", ") || "None"}`,
      "",
      "TOP STRENGTHS (EVIDENCE-BACKED):",
      ...candidate.strengths.slice(0, 3).map((s) => `- ${s.point} (${s.evidence})`),
      "",
      "GAPS TO VERIFY:",
      ...(candidate.concerns.length > 0
        ? candidate.concerns.slice(0, 3).map((c) => `- ${c.point}`)
        : ["- None flagged"]),
      "",
      "Note: AI Recommendation — Human Review Required.",
    ].join("\n");
    await navigator.clipboard.writeText(brief);
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Panel */}
      <aside className="relative w-full max-w-2xl bg-white dark:bg-zinc-950 h-full shadow-2xl border-l border-zinc-200 dark:border-zinc-800 flex flex-col animate-slide-in-right">
        {/* Sticky Top Header */}
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/70 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-4 min-w-0">
            <ScoreRing score={candidate.matchScore} size={64} strokeWidth={6} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 truncate">
                  {candidate.fullName}
                </h2>
                <span
                  className={cn(
                    "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border",
                    tier.badgeClass
                  )}
                >
                  {tier.label}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border",
                    statusMeta.badgeClass
                  )}
                >
                  {statusMeta.label}
                </span>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 truncate">
                {candidate.headline}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                {job && (
                  <span className="inline-flex items-center gap-1 font-medium text-indigo-700">
                    <Briefcase className="h-3.5 w-3.5" />
                    {job.title}
                  </span>
                )}
                {candidate.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {candidate.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 px-1.5 py-0.5 rounded">
                  {getEngineLabel(candidate.engineMode)}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:text-zinc-300 hover:bg-slate-200/70 transition-colors"
            aria-label="Close candidate profile"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Action Strip */}
        <div className="px-6 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => handleStatus("shortlisted")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                candidate.status === "shortlisted"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:border-emerald-300 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/40"
              )}
            >
              <BookmarkCheck className="h-3.5 w-3.5" />
              Shortlist
            </button>
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => handleStatus("maybe")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                candidate.status === "maybe"
                  ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                  : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:border-amber-300 hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-50/60 dark:hover:bg-amber-950/40"
              )}
            >
              <Clock className="h-3.5 w-3.5" />
              Review Later
            </button>
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => handleStatus("archived")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                candidate.status === "archived"
                  ? "bg-zinc-700 text-white border-zinc-700"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              )}
            >
              <Archive className="h-3.5 w-3.5" />
              Archive
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyHmBrief}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all cursor-pointer"
              title="Copy formatted evaluation brief for Hiring Manager"
            >
              {copiedBrief ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedBrief ? "Brief Copied" : "Copy HM Brief"}
            </button>
            <button
              type="button"
              onClick={() => onToggleCompare(candidate.id)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                isCompared
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-indigo-50/70 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
              )}
            >
              <Scale className="h-3.5 w-3.5" />
              {isCompared ? "In Compare" : "Compare"}
            </button>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="p-1.5 rounded-lg text-zinc-400 dark:text-zinc-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Remove candidate"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onDeleteCandidate(candidate.id)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
              >
                Confirm Delete
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Responsible AI & Demo Notice */}
          <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/40 p-3.5 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
            <div className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              <span className="font-semibold text-indigo-900 dark:text-indigo-200">
                AI Recommendation · Human Review Required.{" "}
              </span>
              {candidate.fairnessCheck.statement}
            </div>
          </div>

          {/* Contact Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-3 py-2 flex items-center gap-2 text-xs">
              <Mail className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500 shrink-0" />
              <span className="truncate text-zinc-700 dark:text-zinc-300">
                {candidate.email || "Not specified"}
              </span>
            </div>
            <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-3 py-2 flex items-center gap-2 text-xs">
              <Phone className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500 shrink-0" />
              <span className="truncate text-zinc-700 dark:text-zinc-300">
                {candidate.phone || "Not specified"}
              </span>
            </div>
            <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-3 py-2 flex items-center gap-2 text-xs">
              <FileText className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500 shrink-0" />
              <span className="truncate text-zinc-700 dark:text-zinc-300" title={candidate.fileName}>
                {candidate.fileName}
              </span>
            </div>
          </div>

          {/* Executive Recommendation Summary */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              Recruiter Summary
            </h3>
            <p className="text-sm text-zinc-800 dark:text-zinc-100 leading-relaxed bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-4">
              {candidate.recommendationSummary}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
              {candidate.summary}
            </p>
          </section>

          {/* Weighted Explainable Rubric */}
          <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 p-4">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                Explainable Score Breakdown
              </h3>
              <span className="font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">
                Total: {candidate.matchScore} / 100
              </span>
            </div>
            <div className="space-y-3.5">
              {breakdownRows.map(({ key, label, data }) => {
                const barColor =
                  data.score >= 82
                    ? "bg-emerald-500"
                    : data.score >= 66
                      ? "bg-indigo-500"
                      : data.score >= 48
                        ? "bg-amber-500"
                        : "bg-rose-500";
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-zinc-800 dark:text-zinc-100">
                        {label}{" "}
                        <span className="text-zinc-400 dark:text-zinc-500 font-normal">
                          ({Math.round(data.weight * 100)}%)
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-100 tabular-nums">
                        {data.score}/100
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all duration-500", barColor)}
                        style={{ width: `${Math.min(100, Math.max(0, data.score))}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">{data.rationale}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Skills Matrix */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Skills Alignment
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30 p-3.5">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mb-2">
                  Matched Required ({candidate.matchedSkills.length})
                </p>
                {candidate.matchedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.matchedSkills.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[11px] font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">None explicitly detected.</p>
                )}
              </div>
              <div className="rounded-xl border border-rose-200/80 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/30 p-3.5">
                <p className="text-xs font-semibold text-rose-800 dark:text-rose-300 mb-2">
                  Missing / Unverified ({candidate.missingSkills.length})
                </p>
                {candidate.missingSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.missingSkills.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-[11px] font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                    Full coverage of required JD skills.
                  </p>
                )}
              </div>
            </div>
            {candidate.bonusSkills.length > 0 && (
              <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3.5">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                  Additional / Bonus Skills ({candidate.bonusSkills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {candidate.bonusSkills.map((s) => (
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
          </section>

          {/* Evidence-Grounded Strengths & Concerns */}
          <div className="grid grid-cols-1 gap-4">
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-2.5 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Evidence-Backed Strengths ({candidate.strengths.length})
              </h3>
              <div className="space-y-2">
                {candidate.strengths.length > 0 ? (
                  candidate.strengths.map((st, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5"
                    >
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">{st.point}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 border-l-2 border-emerald-400 pl-2.5 italic">
                        {st.evidence}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">No standout strengths extracted.</p>
                )}
              </div>
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-700 mb-2.5 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Concerns & Gaps to Verify ({candidate.concerns.length})
              </h3>
              <div className="space-y-2">
                {candidate.concerns.length > 0 ? (
                  candidate.concerns.map((c, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5"
                    >
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">{c.point}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 border-l-2 border-amber-400 pl-2.5">
                        {c.evidence}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">No major gaps flagged.</p>
                )}
              </div>
            </section>
          </div>

          {/* Experience Timeline */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2.5 flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5" />
              Extracted Experience
            </h3>
            {candidate.experience.length > 0 ? (
              <div className="space-y-3 border-l-2 border-zinc-200/80 dark:border-zinc-800 pl-4 ml-1">
                {candidate.experience.map((exp, idx) => (
                  <div key={idx} className="relative">
                    <span
                      className={cn(
                        "absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white",
                        exp.relevantToRole ? "bg-indigo-500" : "bg-slate-400"
                      )}
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                        {exp.role}{" "}
                        <span className="font-normal text-zinc-500 dark:text-zinc-400">
                          · {exp.company}
                        </span>
                      </p>
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                        {exp.duration}
                      </span>
                    </div>
                    {exp.highlights.length > 0 && (
                      <ul className="mt-1.5 space-y-1 text-xs text-zinc-600 dark:text-zinc-400 list-disc list-inside">
                        {exp.highlights.map((h, hIdx) => (
                          <li key={hIdx} className="leading-relaxed">
                            {h}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 italic">
                Not specified in structured format in the uploaded resume.
              </p>
            )}
          </section>

          {/* Projects */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2.5 flex items-center gap-1.5">
              <FolderGit2 className="h-3.5 w-3.5" />
              Relevant Projects
            </h3>
            {candidate.projects.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {candidate.projects.map((p, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50 p-3.5"
                  >
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">{p.name}</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                      {p.description}
                    </p>
                    {p.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {p.technologies.map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-[10px] font-medium text-zinc-600 dark:text-zinc-400"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 italic">
                No dedicated project entries listed in the resume.
              </p>
            )}
          </section>

          {/* Education & Certifications */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2 flex items-center gap-1.5">
                <GraduationCap className="h-3.5 w-3.5" />
                Education
              </h3>
              {candidate.education.length > 0 ? (
                <div className="space-y-2">
                  {candidate.education.map((edu, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 p-3 bg-white dark:bg-zinc-900"
                    >
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">{edu.degree}</p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {edu.institution}
                        {edu.year ? ` · ${edu.year}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 italic">Not specified in resume.</p>
              )}
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2 flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5" />
                Certifications
              </h3>
              {candidate.certifications.length > 0 ? (
                <ul className="space-y-1.5">
                  {candidate.certifications.map((cert, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-800 rounded-lg px-3 py-2"
                    >
                      {cert}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 italic">None listed in resume.</p>
              )}
            </section>
          </div>

          {/* Suggested Interview Questions */}
          {candidate.interviewQuestions.length > 0 && (
            <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2.5 flex items-center gap-1.5">
                <MessageSquareText className="h-3.5 w-3.5 text-indigo-600" />
                Suggested Screening Questions
              </h3>
              <ol className="space-y-2 list-decimal list-inside text-xs text-zinc-700 dark:text-zinc-300">
                {candidate.interviewQuestions.map((q, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {q}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* 1-Click Outreach Email Drafter */}
          <section className="rounded-xl border border-indigo-200/80 bg-indigo-50/30 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                <Send className="h-3.5 w-3.5 text-indigo-600" />
                Outreach Email Drafter
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEmailType("invite")}
                  className={cn(
                    "px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer",
                    emailType === "invite"
                      ? "bg-indigo-600 text-white"
                      : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200/80 dark:border-zinc-800"
                  )}
                >
                  Interview Invite
                </button>
                <button
                  type="button"
                  onClick={() => setEmailType("keep_in_touch")}
                  className={cn(
                    "px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer",
                    emailType === "keep_in_touch"
                      ? "bg-slate-800 text-white"
                      : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200/80 dark:border-zinc-800"
                  )}
                >
                  Keep in Touch
                </button>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100 text-[11px] font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {copiedEmail ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedEmail ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
            <pre className="rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 p-3 text-[11px] text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed">
              {draftedEmail}
            </pre>
          </section>

          {/* Recruiter Notes */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Recruiter Notes
              </h3>
              <button
                type="button"
                disabled={savingNotes}
                onClick={handleSaveNotes}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 text-white text-[11px] font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3 w-3" />
                {savingNotes ? "Saving..." : "Save Note"}
              </button>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Add interview feedback, compensation expectations, notice period, or hiring manager thoughts..."
              className="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-xs text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 resize-none"
            />
          </section>

          {/* Toggleable Extracted Sanitized Text */}
          <section className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setShowRawText((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-indigo-700 cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" />
              {showRawText ? "Hide" : "Inspect"} Bias-Sanitized Resume Text
            </button>
            {showRawText && (
              <pre className="mt-2.5 max-h-60 overflow-auto rounded-xl bg-slate-900 text-slate-200 p-4 text-[11px] leading-relaxed whitespace-pre-wrap font-mono">
                {candidate.sanitizedText}
              </pre>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
