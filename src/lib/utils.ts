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
        badgeClass:
          "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
        barClass: "bg-emerald-500",
        textClass: "text-emerald-700 dark:text-emerald-400",
      };
    case "promising":
      return {
        label: "Promising",
        shortLabel: "Promising",
        badgeClass:
          "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800",
        barClass: "bg-indigo-500",
        textClass: "text-indigo-700 dark:text-indigo-400",
      };
    case "review":
      return {
        label: "Needs Review",
        shortLabel: "Review",
        badgeClass:
          "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800",
        barClass: "bg-amber-500",
        textClass: "text-amber-700 dark:text-amber-400",
      };
    default:
      return {
        label: "Weak Match",
        shortLabel: "Weak",
        badgeClass:
          "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800",
        barClass: "bg-rose-500",
        textClass: "text-rose-700 dark:text-rose-400",
      };
  }
}

export function getStatusMeta(status: CandidateStatus) {
  switch (status) {
    case "shortlisted":
      return {
        label: "Shortlisted",
        badgeClass:
          "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
      };
    case "maybe":
      return {
        label: "Under Review",
        badgeClass:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800",
      };
    case "archived":
      return {
        label: "Archived",
        badgeClass:
          "bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
      };
    default:
      return {
        label: "New",
        badgeClass:
          "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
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
  let str = String(value ?? "");
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
