"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  LayoutDashboard,
  FolderPlus,
  UploadCloud,
  Users,
  Scale,
  Megaphone,
  Globe2,
  MessageSquareText,
  Settings,
  BrainCircuit,
  Menu,
  X,
  Briefcase,
  Sparkles,
  Database,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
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
  <div className="h-64 flex items-center justify-center text-zinc-400">
    <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
  </div>
);

const NewProjectView = dynamic(
  () => import("./views/NewProjectView").then((m) => m.NewProjectView),
  { loading: TabLoader }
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
const PlatformsView = dynamic(
  () => import("./views/PlatformsView").then((m) => m.PlatformsView),
  { loading: TabLoader }
);
const RecruiterChatView = dynamic(
  () => import("./views/RecruiterChatView").then((m) => m.RecruiterChatView),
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

export type NavTab =
  | "overview"
  | "new_project"
  | "screening"
  | "candidates"
  | "compare"
  | "studio"
  | "platforms"
  | "chat"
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [inspectedCandidateId, setInspectedCandidateId] = useState<string | null>(
    null
  );
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Restore theme preference
  useEffect(() => {
    const saved = localStorage.getItem("hiremind-theme");
    const isDark = saved === "dark";
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem("hiremind-theme", next ? "dark" : "light");
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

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
        const target = allCandidates.find((c) => c.id === id);
        const sameRoleCount = target
          ? prev.filter(
              (pid) => allCandidates.find((c) => c.id === pid)?.jobId === target.jobId
            ).length
          : prev.length;
        if (sameRoleCount >= 4) {
          addToast("info", "You can compare up to 4 candidates per role at a time.");
          return prev;
        }
        return [...prev, id];
      });
    },
    [allCandidates, addToast]
  );

  const handleUpdateCandidate = useCallback(
    async (
      id: string,
      patch: { status?: CandidateStatus; recruiterNotes?: string }
    ) => {
      const prevData = data;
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
      addToast("error", "Failed to restore starter dataset.");
      return;
    }
    setSelectedJobId("__all__");
    setCompareIds([]);
    setInspectedCandidateId(null);
    await fetchOverview();
    addToast("success", "Starter recruitment dataset restored.");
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

  const navGroups: Array<{
    label: string;
    items: Array<{
      id: NavTab;
      label: string;
      icon: typeof LayoutDashboard;
      badge?: string | number;
    }>;
  }> = [
    {
      label: "Hiring Pipeline",
      items: [
        { id: "overview", label: "Dashboard", icon: LayoutDashboard },
        { id: "new_project", label: "New Hiring Project", icon: FolderPlus },
        { id: "screening", label: "Resume Screening", icon: UploadCloud },
        {
          id: "candidates",
          label: "Candidate Results",
          icon: Users,
          badge: candidates.length,
        },
        {
          id: "compare",
          label: "Compare Finalists",
          icon: Scale,
          badge: compareIds.length > 0 ? compareIds.length : undefined,
        },
      ],
    },
    {
      label: "AI Copilot",
      items: [
        { id: "studio", label: "AI Job Generator", icon: Megaphone },
        { id: "platforms", label: "Platform Advisor", icon: Globe2 },
        { id: "chat", label: "AI Recruiter Chat", icon: MessageSquareText },
      ],
    },
    {
      label: "Workspace",
      items: [{ id: "settings", label: "System & Guardrails", icon: Settings }],
    },
  ];

  const inspectedJob = inspectedCandidate
    ? jobs.find((j) => j.id === inspectedCandidate.jobId) || null
    : null;

  const renderSidebar = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full bg-white dark:bg-zinc-950 border-r border-zinc-200/80 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 transition-all duration-200">
        {/* Brand Header */}
        <div
          className={cn(
            "h-16 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center shrink-0",
            collapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab("overview");
              setMobileMenuOpen(false);
            }}
            title="Go to Dashboard"
            className="flex items-center gap-2.5 min-w-0 text-left rounded-lg hover:opacity-85 transition-opacity cursor-pointer"
          >
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <BrainCircuit className="h-4.5 w-4.5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-50 tracking-tight leading-none truncate">
                  HireMind AI
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                  Talent Intelligence
                </p>
              </div>
            )}
          </button>
          {!isMobile && !collapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {collapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="w-full flex items-center justify-center p-2 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer mb-2"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-1.5">
                  {group.label}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed ? item.label : undefined}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center rounded-lg text-xs font-medium transition-all cursor-pointer",
                      collapsed
                        ? "justify-center p-2.5"
                        : "justify-between gap-2 px-2.5 py-2",
                      active
                        ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold shadow-[inset_0_0_0_1px_rgba(79,70,229,0.18)]"
                        : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/80 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100"
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active
                            ? "text-indigo-600 dark:text-indigo-400"
                            : "text-zinc-400 dark:text-zinc-500"
                        )}
                      />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>
                    {!collapsed && item.badge !== undefined && (
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums",
                          active
                            ? "bg-indigo-600 text-white"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer System Pill */}
        {!collapsed && (
          <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800 text-[11px]">
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 p-3 space-y-1.5">
              <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200 font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="truncate">
                  {data?.system.aiMode === "local_heuristic"
                    ? "Heuristic Scorer"
                    : data?.system.aiProviderLabel || "AI Engine"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                <Database className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate">
                  {data?.system.storageMode === "supabase"
                    ? "Supabase Connected"
                    : "Local Store"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-zinc-950">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200",
          sidebarCollapsed ? "w-[68px]" : "w-64"
        )}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[82vw] h-full z-10">
            {renderSidebar(true)}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <Briefcase className="h-4 w-4 text-zinc-400 hidden sm:block shrink-0" />
              <select
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                aria-label="Filter workspace by job requisition"
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100 max-w-[240px] sm:max-w-xs truncate focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="__all__">
                  All Requisitions ({allCandidates.length} candidates)
                </option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Day and Night mode"
              className="inline-flex items-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5"
            >
              <button
                type="button"
                onClick={() => {
                  if (darkMode) toggleTheme();
                }}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer",
                  !darkMode
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
                title="Day Mode (Light)"
              >
                <Sun className="h-3.5 w-3.5 text-amber-500" />
                <span className="hidden sm:inline">Day</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!darkMode) toggleTheme();
                }}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer",
                  darkMode
                    ? "bg-zinc-800 text-indigo-300 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900"
                )}
                title="Night Mode (Dark)"
              >
                <Moon className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                <span className="hidden sm:inline">Night</span>
              </button>
            </div>

            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("compare")}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
              >
                <Scale className="h-3.5 w-3.5" />
                Compare ({compareIds.length})
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab("screening")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs transition-colors cursor-pointer"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Screen Resumes</span>
              <span className="sm:hidden">Screen</span>
            </button>
          </div>
        </header>

        {/* Workspace View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loading && !data ? (
            <div className="h-80 flex flex-col items-center justify-center gap-3 text-zinc-500">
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
                  batches={data.batches}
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

              {activeTab === "new_project" && (
                <NewProjectView
                  jobs={jobs}
                  onCreateJob={async (jobId, nextTab) => {
                    await fetchOverview();
                    setSelectedJobId(jobId);
                    if (nextTab !== "stay") setActiveTab(nextTab);
                  }}
                  onDeleteJob={handleDeleteJob}
                  onSelectJob={(jobId) => {
                    setSelectedJobId(jobId);
                    setActiveTab("screening");
                  }}
                  onToast={addToast}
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
                  allCandidates={allCandidates}
                  jobs={jobs}
                  selectedJobId={selectedJobId}
                  compareIds={compareIds}
                  onChangeJobId={setSelectedJobId}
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
                  allCandidates={allCandidates}
                  jobs={jobs}
                  selectedJobId={selectedJobId}
                  compareIds={compareIds}
                  onChangeJobId={setSelectedJobId}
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

              {activeTab === "platforms" && (
                <PlatformsView
                  jobs={jobs}
                  jobPostings={data.jobPostings}
                  onRefresh={fetchOverview}
                  onGoToStudio={() => setActiveTab("studio")}
                  onToast={addToast}
                />
              )}

              {activeTab === "chat" && (
                <RecruiterChatView
                  candidates={candidates}
                  selectedJobId={selectedJobId}
                  system={data.system}
                  onSelectCandidate={(c) => setInspectedCandidateId(c.id)}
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
