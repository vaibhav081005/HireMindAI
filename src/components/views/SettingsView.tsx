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
        <h2 className="text-xl font-bold text-slate-900">
          Platform Status, AI Guardrails & Integrations
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Inspect active AI/storage providers, responsible hiring safeguards, and manage workspace demo data.
        </p>
      </div>

      {/* Runtime Connections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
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
          <p className="text-xs text-slate-600">
            <strong>Provider:</strong> {system?.aiProviderLabel || "Checking..."}
          </p>
          <p className="text-xs text-slate-600">
            <strong>Model:</strong>{" "}
            <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
              {system?.aiModel || "—"}
            </code>
          </p>
          <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">GEMINI_API_KEY</span>
              {system?.configuredKeys.gemini ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <AlertCircle className="h-3.5 w-3.5" /> Not set
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">OPENAI_API_KEY</span>
              {system?.configuredKeys.openai ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <AlertCircle className="h-3.5 w-3.5" /> Not set
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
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
          <p className="text-xs text-slate-600">
            <strong>Backend:</strong> {system?.storageLabel || "Checking..."}
          </p>
          <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">NEXT_PUBLIC_SUPABASE_URL</span>
              {system?.configuredKeys.supabaseUrl ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <AlertCircle className="h-3.5 w-3.5" /> Not set
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">SUPABASE_SERVICE_ROLE_KEY</span>
              {system?.configuredKeys.supabaseKey ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <AlertCircle className="h-3.5 w-3.5" /> Not set
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Environment Setup Instructions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-indigo-600" />
          Enabling Live LLM & Supabase Cloud Persistence
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          All API keys stay strictly server-side. Copy{" "}
          <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">.env.example</code>{" "}
          to <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">.env.local</code>, add your credentials, and run{" "}
          <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">supabase/schema.sql</code>{" "}
          in your Supabase SQL Editor. Without external keys, HireMind AI automatically runs its genuine deterministic NLP PDF scorer and local JSON persistence so every upload works out of the box.
        </p>
      </div>

      {/* Responsible AI & Bias Mitigation */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-5 space-y-3">
        <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Responsible AI & Bias-Mitigation Commitments
        </h3>
        <p className="text-xs text-slate-700 leading-relaxed">
          Every resume is sanitized prior to evaluation. Protected demographic attributes are stripped and strictly excluded from scoring:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {EXCLUDED_PROTECTED_ATTRIBUTES.map((attr) => (
            <span
              key={attr}
              className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-[11px] font-medium text-emerald-900"
            >
              {attr}
            </span>
          ))}
        </div>
        <p className="text-xs text-slate-600">
          All match scores (0–100) are explainable recommendations for human review — never automatic hiring or rejection decisions.
        </p>
      </div>

      {/* Workspace Data Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Workspace Data Controls
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Restore the sample multi-role dataset for demos, or clear all records to start with a clean slate.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction(onReloadDemo)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload Demo Data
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
