import { NextRequest, NextResponse } from "next/server";
import { loadAllData } from "@/lib/db/store";
import { escapeCsvCell } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get("jobId");
  const store = await loadAllData();
  const jobMap = new Map(store.jobs.map((j) => [j.id, j.title]));

  const rows = store.candidates
    .filter((c) => !jobId || c.jobId === jobId)
    .sort((a, b) => b.matchScore - a.matchScore);

  const header = [
    "Rank",
    "Name",
    "Role Requisition",
    "Match Score",
    "Tier",
    "Status",
    "Current Role",
    "Experience (Yrs)",
    "Location",
    "Email",
    "Matched Skills",
    "Missing Skills",
    "Engine",
    "Recruiter Notes",
  ];

  const lines = [
    header.map(escapeCsvCell).join(","),
    ...rows.map((c, idx) =>
      [
        idx + 1,
        c.fullName,
        jobMap.get(c.jobId) || "",
        c.matchScore,
        c.recommendationTier,
        c.status,
        c.currentRole || "",
        c.yearsExperience ?? "Not specified",
        c.location || "",
        c.email || "",
        c.matchedSkills.join("; "),
        c.missingSkills.join("; "),
        c.engineMode,
        c.recruiterNotes,
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="hiremind-candidates.csv"',
    },
  });
}
