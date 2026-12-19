import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { EngineMode, RecommendationTier, CandidateStatus } from "@/types/recruitment";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getTierMeta(tier: RecommendationTier) {
  switch (tier) {
    case "strong_match":
      return {
        label: "Strong Match",
        shortLabel: "Strong",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
        barClass: "bg-emerald-500",
        textClass: "text-emerald-700",
      };
    case "promising":
      return {
        label: "Promising",
        shortLabel: "Promising",
        badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
        barClass: "bg-indigo-500",
        textClass: "text-indigo-700",
      };
    case "review":
      return {
        label: "Needs Review",
        shortLabel: "Review",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
        barClass: "bg-amber-500",
        textClass: "text-amber-700",
      };
    default:
      return {
        label: "Weak Match",
        shortLabel: "Weak",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200/80",
        barClass: "bg-rose-500",
        textClass: "text-rose-700",
      };
  }
}

export function getStatusMeta(status: CandidateStatus) {
  switch (status) {
    case "shortlisted":
      return {
        label: "Shortlisted",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    case "maybe":
      return {
        label: "Under Review",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      };
    case "archived":
      return {
        label: "Archived",
        badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
      };
    default:
      return {
        label: "New",
        badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
      };
  }
}

export function getEngineLabel(mode: EngineMode) {
  switch (mode) {
    case "gemini":
      return "Gemini AI";
    case "openai":
      return "OpenAI";
    case "demo_sample":
      return "HireMind Engine";
    default:
      return "Local Heuristic Engine";
  }
}

export function scoreToTier(score: number): RecommendationTier {
  if (score >= 82) return "strong_match";
  if (score >= 66) return "promising";
  if (score >= 48) return "review";
  return "weak_match";
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
