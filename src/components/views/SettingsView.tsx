"use client";

import { useState } from "react";
import {
  Database,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  KeyRound,
} from "lucide-react";
import type { SystemStatus } from "@/types/recruitment";
import { EXCLUDED_PROTECTED_ATTRIBUTES } from "@/lib/ai/fairness";
import { cn } from "@/lib/utils";

interface SettingsViewProps {
  system: SystemStatus | null;
  onReloadDemo: () => Promise<void>;
  onClearAll: () => Promise<void>;
}

export function SettingsView({
  system,
  onReloadDemo,
  onClearAll,
}: SettingsViewProps) {
  const [busy, setBusy] = useState(false);

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
          Platform Status, AI Guardrails & Integrations
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
          Inspect active AI/storage providers, responsible hiring safeguards, and manage workspace data.
        </p>
      </div>

      {/* Runtime Connections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-50">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              AI Screening Engine
            </span>
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                system?.aiMode === "local_heuristic"
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              )}
            >
              {system?.aiMode === "local_heuristic" ? "Local Mode" : "LLM Connected"}
            </span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            <strong>Provider:</strong> {system?.aiProviderLabel || "Checking..."}
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            <strong>Model:</strong>{" "}
            <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
              {system?.aiModel || "â€”"}
            </code>
          </p>
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">GEMINI_API_KEY</span>
              {system?.configuredKeys.gemini ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-zinc-400 dark:text-zinc-500">
                  <AlertCircle className="h-3.5 w-3.5" /> Not set
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">OPENAI_API_KEY</span>
              {system?.configuredKeys.openai ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-zinc-400 dark:text-zinc-500">
                  <AlertCircle className="h-3.5 w-3.5" /> Not set
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-50">
              <Database className="h-4 w-4 text-indigo-600" />
              Persistence & PDF Storage
            </span>
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                system?.storageMode === "supabase"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-sky-50 text-sky-700 border border-sky-200"
              )}
            >
              {system?.storageMode === "supabase" ? "Supabase Live" : "Local Store"}
            </span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            <strong>Backend:</strong> {system?.storageLabel || "Checking..."}
          </p>
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">NEXT_PUBLIC_SUPABASE_URL</span>
              {system?.configuredKeys.supabaseUrl ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-zinc-400 dark:text-zinc-500">
                  <AlertCircle className="h-3.5 w-3.5" /> Not set
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">SUPABASE_SERVICE_ROLE_KEY</span>
              {system?.configuredKeys.supabaseKey ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-zinc-400 dark:text-zinc-500">
                  <AlertCircle className="h-3.5 w-3.5" /> Not set
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Environment Setup Instructions */}
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-indigo-600" />
          Enabling Live LLM & Supabase Cloud Persistence
        </h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          All API keys stay strictly server-side. Copy{" "}
          <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">.env.example</code>{" "}
          to <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">.env.local</code>, add your credentials, and run{" "}
          <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">supabase/schema.sql</code>{" "}
          in your Supabase SQL Editor. Without external keys, HireMind AI automatically runs its genuine deterministic NLP PDF scorer and local JSON persistence so every upload works out of the box.
        </p>
      </div>

      {/* Responsible AI & Bias Mitigation */}
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/20 p-5 space-y-3">
        <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-300 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          Responsible AI & Bias-Mitigation Commitments
        </h3>
        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
          Every resume is sanitized prior to evaluation. Protected demographic attributes are stripped and strictly excluded from scoring:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {EXCLUDED_PROTECTED_ATTRIBUTES.map((attr) => (
            <span
              key={attr}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-900 dark:text-emerald-300"
            >
              {attr}
            </span>
          ))}
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          All match scores (0â€“100) are explainable recommendations for human review â€” never automatic hiring or rejection decisions.
        </p>
      </div>

      {/* Workspace Data Controls */}
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
            Workspace Data Controls
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Restore the starter multi-role dataset, or clear all records to start with a clean slate.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction(onReloadDemo)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Restore Starter Dataset
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction(onClearAll)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All Data
          </button>
        </div>
      </div>
    </div>
  );
}
