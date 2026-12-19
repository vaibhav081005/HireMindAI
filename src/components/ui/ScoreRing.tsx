"use client";

import { cn } from "@/lib/utils";

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function ScoreRing({
  score,
  size = 56,
  strokeWidth = 5,
  className,
}: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 82
      ? "#059669"
      : clamped >= 66
        ? "#4F46E5"
        : clamped >= 48
          ? "#D97706"
          : "#E11D48";

  const textColor =
    clamped >= 82
      ? "text-emerald-700 dark:text-emerald-400"
      : clamped >= 66
        ? "text-indigo-700 dark:text-indigo-400"
        : clamped >= 48
          ? "text-amber-700 dark:text-amber-400"
          : "text-rose-700 dark:text-rose-400";

  return (
    <div
      className={cn("relative inline-flex items-center justify-center shrink-0", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-zinc-200 dark:stroke-zinc-800"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <span
        className={cn(
          "absolute font-mono font-semibold tabular-nums leading-none",
          textColor,
          size >= 68 ? "text-lg" : size >= 50 ? "text-sm" : "text-xs"
        )}
      >
        {clamped}
      </span>
    </div>
  );
}
