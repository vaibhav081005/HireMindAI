import type {
  Candidate,
  DashboardMetrics,
  Job,
  ScreeningBatch,
} from "@/types/recruitment";

/**
 * Pure metrics computation shared by the server API and the client.
 * Running it in the browser lets the job filter switch instantly without a network round-trip.
 */
export function computeDashboardMetrics(
  input: { jobs: Job[]; candidates: Candidate[]; batches: ScreeningBatch[] },
  jobId?: string | null
): DashboardMetrics {
  const filterJob = jobId && jobId !== "__all__" ? jobId : null;
  const candidates = filterJob
    ? input.candidates.filter((c) => c.jobId === filterJob)
    : input.candidates;
  const batches = filterJob
    ? input.batches.filter((b) => b.jobId === filterJob)
    : input.batches;

  let shortlistedCount = 0;
  let maybeCount = 0;
  let archivedCount = 0;
  let newCount = 0;
  let strongMatchCount = 0;
  let scoreSum = 0;
  const buckets = [0, 0, 0, 0];
  const skillStats = new Map<string, { matchedCount: number; missingCount: number }>();

  for (const c of candidates) {
    if (c.status === "shortlisted") shortlistedCount += 1;
    else if (c.status === "maybe") maybeCount += 1;
    else if (c.status === "archived") archivedCount += 1;
    else newCount += 1;

    if (c.matchScore >= 82) strongMatchCount += 1;
    scoreSum += c.matchScore;

    if (c.matchScore < 40) buckets[0] += 1;
    else if (c.matchScore < 60) buckets[1] += 1;
    else if (c.matchScore < 80) buckets[2] += 1;
    else buckets[3] += 1;

    for (const s of c.matchedSkills) {
      const cur = skillStats.get(s) ?? { matchedCount: 0, missingCount: 0 };
      cur.matchedCount += 1;
      skillStats.set(s, cur);
    }
    for (const s of c.missingSkills) {
      const cur = skillStats.get(s) ?? { matchedCount: 0, missingCount: 0 };
      cur.missingCount += 1;
      skillStats.set(s, cur);
    }
  }

  let duplicatesPrevented = 0;
  let errorsCaught = 0;
  for (const b of batches) {
    duplicatesPrevented += b.duplicateCount;
    errorsCaught += b.errorCount;
  }

  const analysedCandidates = candidates.length;

  return {
    totalJobs: input.jobs.length,
    totalResumes: analysedCandidates + duplicatesPrevented + errorsCaught,
    analysedCandidates,
    shortlistedCount,
    maybeCount,
    archivedCount,
    averageScore: analysedCandidates > 0 ? Math.round(scoreSum / analysedCandidates) : 0,
    strongMatchCount,
    scoreDistribution: [
      { bucket: "0-39", count: buckets[0], fill: "#F43F5E" },
      { bucket: "40-59", count: buckets[1], fill: "#F59E0B" },
      { bucket: "60-79", count: buckets[2], fill: "#6366F1" },
      { bucket: "80-100", count: buckets[3], fill: "#10B981" },
    ],
    statusBreakdown: [
      { name: "Shortlisted", value: shortlistedCount, fill: "#10B981" },
      { name: "Under Review", value: maybeCount, fill: "#F59E0B" },
      { name: "New", value: newCount, fill: "#6366F1" },
      { name: "Archived", value: archivedCount, fill: "#94A3B8" },
    ].filter((item) => item.value > 0),
    skillGaps: Array.from(skillStats.entries())
      .map(([skill, counts]) => ({ skill, ...counts }))
      .sort((a, b) => b.missingCount - a.missingCount || b.matchedCount - a.matchedCount)
      .slice(0, 7),
    batchesProcessed: batches.length,
    duplicatesPrevented,
    errorsCaught,
  };
}
