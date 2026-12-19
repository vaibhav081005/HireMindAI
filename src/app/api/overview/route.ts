import { NextRequest, NextResponse } from "next/server";
import { computeDashboardMetrics, loadAllData } from "@/lib/db/store";
import { buildSystemStatus } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const jobId = req.nextUrl.searchParams.get("jobId") || null;
    const store = await loadAllData();
    const metrics = computeDashboardMetrics(store, jobId);
    const hasDemoData =
      store.jobs.some((j) => j.isDemo) || store.candidates.some((c) => c.isDemo);
    const system = buildSystemStatus(hasDemoData);

    const sortedCandidates = [...store.candidates]
      .sort((a, b) => b.matchScore - a.matchScore)
      .map((c) => ({
        ...c,
        // Omit rawText from bulk overview payload to keep responses fast; full text stays in storage
        rawText: "",
      }));

    return NextResponse.json({
      jobs: store.jobs,
      batches: store.batches,
      candidates: jobId
        ? sortedCandidates.filter((c) => c.jobId === jobId)
        : sortedCandidates,
      allCandidatesCount: store.candidates.length,
      jobPostings: store.jobPostings,
      metrics,
      system,
    });
  } catch (err) {
    console.error("[GET /api/overview]", err);
    return NextResponse.json(
      { error: "Failed to load recruiter dashboard data." },
      { status: 500 }
    );
  }
}
