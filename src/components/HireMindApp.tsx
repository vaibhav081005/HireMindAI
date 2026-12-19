"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  LayoutDashboard,
  UploadCloud,
  Users,
  Scale,
  Megaphone,
  Settings,
  BrainCircuit,
  Menu,
  X,
  Briefcase,
  Sparkles,
  Database,
  Loader2,
} from "lucide-react";
import type {
  Candidate,
  CandidateStatus,
  Job,
  JobPosting,
  ScreeningBatch,
  SystemStatus,
} from "@/types/recruitment";
import { cn } from "@/lib/utils";
import { computeDashboardMetrics } from "@/lib/metrics";
import { OverviewView } from "./views/OverviewView";
import { ToastStack, type ToastMessage } from "./ui/Toast";

const TabLoader = () => (
  <div className="h-64 flex items-center justify-center text-slate-400">
    <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
  </div>
);

const ScreeningView = dynamic(
  () => import("./views/ScreeningView").then((m) => m.ScreeningView),
  { loading: TabLoader }
);
const CandidatesView = dynamic(
  () => import("./views/CandidatesView").then((m) => m.CandidatesView),
  { loading: TabLoader }
);
const CompareView = dynamic(
  () => import("./views/CompareView").then((m) => m.CompareView),
  { loading: TabLoader }
);
const JobPostStudioView = dynamic(
  () => import("./views/JobPostStudioView").then((m) => m.JobPostStudioView),
  { loading: TabLoader }
);
const SettingsView = dynamic(
  () => import("./views/SettingsView").then((m) => m.SettingsView),
  { loading: TabLoader }
);
const CandidateDrawer = dynamic(
  () => import("./CandidateDrawer").then((m) => m.CandidateDrawer),
  { ssr: false }
);

type NavTab =
  | "overview"
  | "screening"
  | "candidates"
  | "compare"
  | "studio"
  | "settings";

interface OverviewResponse {
  jobs: Job[];
  batches: ScreeningBatch[];
  candidates: Candidate[];
  allCandidatesCount: number;
  jobPostings: JobPosting[];
  system: SystemStatus;
}

export function HireMindApp() {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [selectedJobId, setSelectedJobId] = useState<string>("__all__");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [inspectedCandidateId, setInspectedCandidateId] = useState<string | null>(
    null
  );
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (type: ToastMessage["type"], text: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, text }]);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchOverview = useCallback(async () => {
    const res = await fetch("/api/overview", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load workspace");
    const json = (await res.json()) as OverviewResponse;
    setData(json);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchOverview()
      .catch(() => {
        if (active) addToast("error", "Could not load dashboard data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchOverview, addToast]);

  // Client-side instant filtering & metrics (0ms on job switch)
  const jobs = useMemo(() => data?.jobs ?? [], [data]);
  const allCandidates = useMemo(() => data?.candidates ?? [], [data]);
  const batches = useMemo(() => data?.batches ?? [], [data]);

  const candidates = useMemo(() => {
    if (selectedJobId === "__all__") return allCandidates;
    return allCandidates.filter((c) => c.jobId === selectedJobId);
  }, [allCandidates, selectedJobId]);

  const metrics = useMemo(
    () =>
      computeDashboardMetrics(
        { jobs, candidates: allCandidates, batches },
        selectedJobId
      ),
    [jobs, allCandidates, batches, selectedJobId]
  );

  const inspectedCandidate = useMemo(
    () =>
      inspectedCandidateId
        ? allCandidates.find((c) => c.id === inspectedCandidateId) || null
        : null,
    [allCandidates, inspectedCandidateId]
  );

  const handleToggleCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= 4) {
          addToast("info", "You can compare up to 4 candidates at a time.");
          return prev;
        }
        return [...prev, id];
      });
    },
    [addToast]
  );

  const handleUpdateCandidate = useCallback(
    async (
      id: string,
      patch: { status?: CandidateStatus; recruiterNotes?: string }
    ) => {
      const prevData = data;
      // Optimistic update for instant UI responsiveness
      setData((cur) => {
        if (!cur) return cur;
        return {
          ...cur,
          candidates: cur.candidates.map((c) =>
            c.id === id
              ? { ...c, ...patch, updatedAt: new Date().toISOString() }
              : c
          ),
        };
      });

      try {
        const res = await fetch(`/api/candidates/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Update failed.");

        if (patch.status) {
          addToast("success", `Candidate marked as ${patch.status}.`);
        } else if (patch.recruiterNotes !== undefined) {
          addToast("success", "Recruiter note saved.");
        }
      } catch (err) {
        setData(prevData);
        addToast(
          "error",
          err instanceof Error ? err.message : "Update failed."
        );
      }
    },
    [data, addToast]
  );

  const handleDeleteCandidate = useCallback(
    async (id: string) => {
      const prevData = data;
      setInspectedCandidateId((cur) => (cur === id ? null : cur));
      setCompareIds((prev) => prev.filter((x) => x !== id));
      setData((cur) => {
        if (!cur) return cur;
        return {
          ...cur,
          candidates: cur.candidates.filter((c) => c.id !== id),
          allCandidatesCount: Math.max(0, cur.allCandidatesCount - 1),
        };
      });

      try {
        const res = await fetch(`/api/candidates/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Could not remove candidate.");
        addToast("info", "Candidate removed from pipeline.");
      } catch {
        setData(prevData);
        addToast("error", "Could not remove candidate.");
      }
    },
    [data, addToast]
  );

  const handleDeleteJob = useCallback(
    async (jobId: string) => {
      const res = await fetch(`/api/jobs/${jobId}`, { method: "DELETE" });
      if (!res.ok) {
        addToast("error", "Could not delete role.");
        return;
      }
      if (selectedJobId === jobId) setSelectedJobId("__all__");
      await fetchOverview();
      addToast("info", "Role and its associated candidates removed.");
    },
    [selectedJobId, fetchOverview, addToast]
  );

  const handleReloadDemo = async () => {
    const res = await fetch("/api/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "load_demo" }),
    });
    if (!res.ok) {
      addToast("error", "Failed to reload demo dataset.");
      return;
    }
    setSelectedJobId("__all__");
    setCompareIds([]);
    setInspectedCandidateId(null);
    await fetchOverview();
    addToast("success", "Sample recruitment dataset restored.");
  };

  const handleClearAll = async () => {
    const res = await fetch("/api/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clear_all" }),
    });
    if (!res.ok) {
      addToast("error", "Failed to clear data.");
      return;
    }
    setSelectedJobId("__all__");
    setCompareIds([]);
    setInspectedCandidateId(null);
    await fetchOverview();
    addToast("info", "Workspace cleared. Ready for fresh PDF uploads.");
  };

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string | number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "screening", label: "Batch Screening", icon: UploadCloud },
    {
      id: "candidates",
      label: "Candidates",
      icon: Users,
      badge: candidates.length,
    },
    {
      id: "compare",
      label: "Compare",
      icon: Scale,
      badge: compareIds.length > 0 ? compareIds.length : undefined,
    },
    { id: "studio", label: "Job Post Studio", icon: Megaphone },
    { id: "settings", label: "System & Guardrails", icon: Settings },
  ];

  const inspectedJob = inspectedCandidate
    ? jobs.find((j) => j.id === inspectedCandidate.jobId) || null
    : null;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-300">
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-950/50">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white tracking-tight leading-none">
              HireMind AI
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Recruiter Copilot
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={cn(
                "w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer",
                active
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums",
                    active
                      ? "bg-indigo-500 text-white"
                      : "bg-slate-800 text-slate-300"
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80 space-y-2 text-[11px]">
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-2">
          <div className="flex items-center gap-2 text-slate-200 font-semibold">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            <span className="truncate">
              {data?.system.aiMode === "local_heuristic"
                ? "Heuristic Scorer"
                : data?.system.aiProviderLabel || "AI Engine"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <Database className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">
              {data?.system.storageMode === "supabase"
                ? "Supabase Connected"
                : "Local File Store"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <Briefcase className="h-4 w-4 text-slate-400 hidden sm:block shrink-0" />
              <select
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                aria-label="Filter workspace by job requisition"
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-semibold text-slate-800 max-w-[260px] sm:max-w-xs truncate focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="__all__">
                  All Requisitions ({allCandidates.length} candidates)
                </option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} {j.isDemo ? "(Sample)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("compare")}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
              >
                <Scale className="h-3.5 w-3.5" />
                Compare ({compareIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab("screening")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs cursor-pointer"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Screen Resumes</span>
              <span className="sm:hidden">Screen</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loading && !data ? (
            <div className="h-80 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
              <p className="text-xs font-medium">Loading HireMind AI workspace...</p>
            </div>
          ) : data ? (
            <>
              {activeTab === "overview" && (
                <OverviewView
                  metrics={metrics}
                  candidates={candidates}
                  jobs={jobs}
                  batches={batches}
                  system={data.system}
                  compareIds={compareIds}
                  selectedJobId={selectedJobId}
                  onNavigate={(tab) => setActiveTab(tab)}
                  onSelectCandidate={(c) => setInspectedCandidateId(c.id)}
                  onToggleCompare={handleToggleCompare}
                  onQuickShortlist={(c) =>
                    handleUpdateCandidate(c.id, {
                      status: c.status === "shortlisted" ? "new" : "shortlisted",
                    })
                  }
                />
              )}

              {activeTab === "screening" && (
                <ScreeningView
                  jobs={jobs}
                  system={data.system}
                  onComplete={async (newJobId) => {
                    setSelectedJobId(newJobId);
                    await fetchOverview();
                  }}
                  onJobCreated={async (newJobId) => {
                    await fetchOverview();
                    setSelectedJobId(newJobId);
                  }}
                  onDeleteJob={handleDeleteJob}
                  onInspectCandidate={(c) => setInspectedCandidateId(c.id)}
                  onToast={addToast}
                  onGoToCandidates={() => setActiveTab("candidates")}
                />
              )}

              {activeTab === "candidates" && (
                <CandidatesView
                  candidates={candidates}
                  jobs={jobs}
                  selectedJobId={selectedJobId}
                  compareIds={compareIds}
                  onSelectCandidate={(c) => setInspectedCandidateId(c.id)}
                  onToggleCompare={handleToggleCompare}
                  onUpdateStatus={(id, status) =>
                    handleUpdateCandidate(id, { status })
                  }
                  onGoToCompare={() => setActiveTab("compare")}
                  onGoToScreening={() => setActiveTab("screening")}
                />
              )}

              {activeTab === "compare" && (
                <CompareView
                  candidates={candidates}
                  jobs={jobs}
                  compareIds={compareIds}
                  onToggleCompare={handleToggleCompare}
                  onSelectCandidate={(c) => setInspectedCandidateId(c.id)}
                  onUpdateStatus={(id, status) =>
                    handleUpdateCandidate(id, { status })
                  }
                />
              )}

              {activeTab === "studio" && (
                <JobPostStudioView
                  jobs={jobs}
                  jobPostings={data.jobPostings}
                  system={data.system}
                  onRefresh={fetchOverview}
                  onToast={addToast}
                />
              )}

              {activeTab === "settings" && (
                <SettingsView
                  system={data.system}
                  onReloadDemo={handleReloadDemo}
                  onClearAll={handleClearAll}
                />
              )}
            </>
          ) : null}
        </main>
      </div>

      {inspectedCandidate && (
        <CandidateDrawer
          candidate={inspectedCandidate}
          job={inspectedJob}
          isCompared={compareIds.includes(inspectedCandidate.id)}
          onClose={() => setInspectedCandidateId(null)}
          onToggleCompare={handleToggleCompare}
          onUpdateCandidate={handleUpdateCandidate}
          onDeleteCandidate={handleDeleteCandidate}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
