import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  Candidate,
  HireMindStore,
  Job,
  JobPosting,
  ScreeningBatch,
} from "@/types/recruitment";
import { getServerConfig } from "../env";
import { buildDemoSeed } from "./demo-data";

// On serverless hosts (e.g. Vercel) process.cwd() is read-only; use os.tmpdir() when VERCEL is set
const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "hiremind-data")
  : path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "hiremind-store.json");

let supabaseClientCache: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient | null {
  const cfg = getServerConfig();
  if (!cfg.supabaseUrl || !cfg.supabaseKey) return null;
  if (!supabaseClientCache) {
    supabaseClientCache = createClient(cfg.supabaseUrl, cfg.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClientCache;
}

type StoreCache = { data: HireMindStore; mtimeMs: number };
const globalForStore = globalThis as unknown as {
  __hiremindStoreCache?: StoreCache | null;
  __hiremindWriteChain?: Promise<unknown>;
};

async function readLocalStore(): Promise<HireMindStore> {
  let stat: { mtimeMs: number } | null = null;
  try {
    stat = await fs.stat(STORE_PATH);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }

  // First run: seed clearly-labelled demo data
  if (!stat) {
    const seed = buildDemoSeed();
    await writeLocalStore(seed);
    return seed;
  }

  // In-memory cache keyed on file mtime: avoids re-reading/parsing JSON on every request
  const cached = globalForStore.__hiremindStoreCache;
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return cached.data;
  }

  const raw = await fs.readFile(STORE_PATH, "utf-8");
  try {
    const parsed = JSON.parse(raw) as HireMindStore;
    if (!Array.isArray(parsed.jobs) || !Array.isArray(parsed.candidates)) {
      throw new Error("Invalid store shape");
    }
    parsed.batches = parsed.batches ?? [];
    parsed.jobPostings = parsed.jobPostings ?? [];
    globalForStore.__hiremindStoreCache = { data: parsed, mtimeMs: stat.mtimeMs };
    return parsed;
  } catch {
    // Never silently wipe recruiter data: keep a backup of the unreadable file before reseeding
    const backupPath = `${STORE_PATH}.corrupt-${Date.now()}.bak`;
    await fs.copyFile(STORE_PATH, backupPath).catch(() => undefined);
    console.warn(`[HireMind AI] Store file unreadable. Backed up to ${backupPath} and reseeded.`);
    const seed = buildDemoSeed();
    await writeLocalStore(seed);
    return seed;
  }
}

async function writeLocalStore(store: HireMindStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(store), "utf-8");
  const stat = await fs.stat(STORE_PATH);
  globalForStore.__hiremindStoreCache = { data: store, mtimeMs: stat.mtimeMs };
}

/**
 * Serializes all local read-modify-write operations so concurrent requests
 * (e.g. rapid shortlist clicks) can never overwrite each other's changes.
 */
function mutateLocalStore<T>(mutator: (store: HireMindStore) => T): Promise<T> {
  const prev = globalForStore.__hiremindWriteChain ?? Promise.resolve();
  const run = prev.then(async () => {
    const current = await readLocalStore();
    const draft: HireMindStore = {
      ...current,
      jobs: [...current.jobs],
      batches: [...current.batches],
      candidates: [...current.candidates],
      jobPostings: [...current.jobPostings],
    };
    const result = mutator(draft);
    await writeLocalStore(draft);
    return result;
  });
  globalForStore.__hiremindWriteChain = run.catch(() => undefined);
  return run;
}

// Convert camelCase <-> snake_case for Supabase rows
function jobFromRow(r: Record<string, unknown>): Job {
  return {
    id: String(r.id),
    title: String(r.title),
    department: String(r.department ?? "Engineering"),
    location: String(r.location ?? "Not specified"),
    employmentType: String(r.employment_type ?? "Full-time"),
    seniority: String(r.seniority ?? "Mid-Level"),
    rawJd: String(r.raw_jd ?? ""),
    requiredSkills: (r.required_skills as string[]) ?? [],
    preferredSkills: (r.preferred_skills as string[]) ?? [],
    minYearsExperience: r.min_years_experience === null || r.min_years_experience === undefined ? null : Number(r.min_years_experience),
    educationRequirement: r.education_requirement ? String(r.education_requirement) : null,
    status: (r.status as Job["status"]) ?? "active",
    isDemo: Boolean(r.is_demo),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function candidateFromRow(r: Record<string, unknown>): Candidate {
  return {
    id: String(r.id),
    jobId: String(r.job_id),
    batchId: r.batch_id ? String(r.batch_id) : null,
    fileName: String(r.file_name),
    fileHash: String(r.file_hash),
    storagePath: r.storage_path ? String(r.storage_path) : null,
    rawText: String(r.raw_text),
    sanitizedText: String(r.sanitized_text),
    fullName: String(r.full_name),
    email: r.email ? String(r.email) : null,
    phone: r.phone ? String(r.phone) : null,
    location: r.location ? String(r.location) : null,
    currentRole: r.candidate_role ? String(r.candidate_role) : null,
    yearsExperience: r.years_experience === null || r.years_experience === undefined ? null : Number(r.years_experience),
    headline: String(r.headline ?? ""),
    summary: String(r.summary ?? ""),
    skills: (r.skills as string[]) ?? [],
    matchedSkills: (r.matched_skills as string[]) ?? [],
    missingSkills: (r.missing_skills as string[]) ?? [],
    bonusSkills: (r.bonus_skills as string[]) ?? [],
    experience: (r.experience as Candidate["experience"]) ?? [],
    education: (r.education as Candidate["education"]) ?? [],
    projects: (r.projects as Candidate["projects"]) ?? [],
    certifications: (r.certifications as string[]) ?? [],
    matchScore: Number(r.match_score ?? 0),
    scoreBreakdown: r.score_breakdown as Candidate["scoreBreakdown"],
    strengths: (r.strengths as Candidate["strengths"]) ?? [],
    concerns: (r.concerns as Candidate["concerns"]) ?? [],
    recommendationTier: r.recommendation_tier as Candidate["recommendationTier"],
    recommendationSummary: String(r.recommendation_summary ?? ""),
    interviewQuestions: (r.interview_questions as string[]) ?? [],
    fairnessCheck: r.fairness_check as Candidate["fairnessCheck"],
    engineMode: r.engine_mode as Candidate["engineMode"],
    isDemo: Boolean(r.is_demo),
    status: (r.status as Candidate["status"]) ?? "new",
    recruiterNotes: String(r.recruiter_notes ?? ""),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function postingFromRow(r: Record<string, unknown>): JobPosting {
  return {
    id: String(r.id),
    jobId: r.job_id ? String(r.job_id) : null,
    sourceJd: String(r.source_jd ?? ""),
    title: String(r.title ?? ""),
    tagline: String(r.tagline ?? ""),
    aboutRole: String(r.about_role ?? ""),
    responsibilities: (r.responsibilities as string[]) ?? [],
    requirements: (r.requirements as string[]) ?? [],
    niceToHave: (r.nice_to_have as string[]) ?? [],
    experienceRange: String(r.experience_range ?? ""),
    skills: (r.skills as string[]) ?? [],
    compensationNote: String(r.compensation_note ?? ""),
    location: String(r.location ?? ""),
    employmentType: String(r.employment_type ?? "Full-time"),
    benefits: (r.benefits as string[]) ?? [],
    applicationCta: String(r.application_cta ?? ""),
    recommendedPlatforms: (r.recommended_platforms as JobPosting["recommendedPlatforms"]) ?? [],
    seoKeywords: (r.seo_keywords as string[]) ?? [],
    engineMode: r.engine_mode as JobPosting["engineMode"],
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export async function uploadPdfToStorage(
  buffer: Buffer,
  jobId: string,
  fileHash: string,
  fileName: string,
  contentType = "application/pdf"
): Promise<string | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const cfg = getServerConfig();
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${jobId}/${fileHash.slice(0, 12)}-${safeName}`;
  const { error } = await sb.storage
    .from(cfg.storageBucket)
    .upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });
  if (error && !/already exists/i.test(error.message)) {
    console.warn("[HireMind AI] Storage upload warning:", error.message);
    return null;
  }
  return storagePath;
}

export async function loadAllData(): Promise<HireMindStore> {
  const sb = getSupabaseClient();
  if (sb) {
    try {
      const [jobsRes, batchesRes, candRes, postRes] = await Promise.all([
        sb.from("jobs").select("*").order("created_at", { ascending: false }),
        sb.from("screening_batches").select("*").order("created_at", { ascending: false }),
        sb.from("candidates").select("*").order("match_score", { ascending: false }),
        sb.from("job_postings").select("*").order("created_at", { ascending: false }),
      ]);
      if (!jobsRes.error && !candRes.error && !postRes.error) {
        return {
          jobs: (jobsRes.data ?? []).map((r) => jobFromRow(r as Record<string, unknown>)),
          batches: (batchesRes.data ?? []).map((r) => ({
            id: String(r.id),
            jobId: String(r.job_id),
            label: String(r.label),
            totalFiles: Number(r.total_files ?? 0),
            processedCount: Number(r.processed_count ?? 0),
            duplicateCount: Number(r.duplicate_count ?? 0),
            errorCount: Number(r.error_count ?? 0),
            engineMode: r.engine_mode as ScreeningBatch["engineMode"],
            createdAt: String(r.created_at),
          })),
          candidates: (candRes.data ?? []).map((r) => candidateFromRow(r as Record<string, unknown>)),
          jobPostings: (postRes.data ?? []).map((r) => postingFromRow(r as Record<string, unknown>)),
        };
      }
      console.warn("[HireMind AI] Supabase query fallback to local store:", jobsRes.error?.message);
    } catch (err) {
      console.warn("[HireMind AI] Supabase unreachable, falling back to local store:", err);
    }
  }
  return readLocalStore();
}

export async function createJobRecord(job: Job): Promise<Job> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("jobs").insert({
      id: job.id,
      title: job.title,
      department: job.department,
      location: job.location,
      employment_type: job.employmentType,
      seniority: job.seniority,
      raw_jd: job.rawJd,
      required_skills: job.requiredSkills,
      preferred_skills: job.preferredSkills,
      min_years_experience: job.minYearsExperience,
      education_requirement: job.educationRequirement,
      status: job.status,
      is_demo: job.isDemo,
      created_at: job.createdAt,
      updated_at: job.updatedAt,
    });
    if (!error) return job;
    console.warn("[HireMind AI] Supabase job insert failed, writing locally:", error.message);
  }
  await mutateLocalStore((store) => {
    store.jobs.unshift(job);
  });
  return job;
}

export async function deleteJobRecord(jobId: string): Promise<boolean> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("jobs").delete().eq("id", jobId);
    if (!error) return true;
  }
  return mutateLocalStore((store) => {
    const prevLen = store.jobs.length;
    store.jobs = store.jobs.filter((j) => j.id !== jobId);
    store.candidates = store.candidates.filter((c) => c.jobId !== jobId);
    store.batches = store.batches.filter((b) => b.jobId !== jobId);
    store.jobPostings = store.jobPostings.map((p) =>
      p.jobId === jobId ? { ...p, jobId: null } : p
    );
    return store.jobs.length < prevLen;
  });
}

export async function saveBatchRecord(batch: ScreeningBatch): Promise<ScreeningBatch> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("screening_batches").insert({
      id: batch.id,
      job_id: batch.jobId,
      label: batch.label,
      total_files: batch.totalFiles,
      processed_count: batch.processedCount,
      duplicate_count: batch.duplicateCount,
      error_count: batch.errorCount,
      engine_mode: batch.engineMode,
      created_at: batch.createdAt,
    });
    if (!error) return batch;
  }
  await mutateLocalStore((store) => {
    store.batches.unshift(batch);
  });
  return batch;
}

export async function saveCandidateRecord(candidate: Candidate): Promise<Candidate> {
  await saveCandidateRecords([candidate]);
  return candidate;
}

function candidateToRow(candidate: Candidate) {
  return {
      id: candidate.id,
      job_id: candidate.jobId,
      batch_id: candidate.batchId,
      file_name: candidate.fileName,
      file_hash: candidate.fileHash,
      storage_path: candidate.storagePath,
      raw_text: candidate.rawText,
      sanitized_text: candidate.sanitizedText,
      full_name: candidate.fullName,
      email: candidate.email,
      phone: candidate.phone,
      location: candidate.location,
      candidate_role: candidate.currentRole,
      years_experience: candidate.yearsExperience,
      headline: candidate.headline,
      summary: candidate.summary,
      skills: candidate.skills,
      matched_skills: candidate.matchedSkills,
      missing_skills: candidate.missingSkills,
      bonus_skills: candidate.bonusSkills,
      experience: candidate.experience,
      education: candidate.education,
      projects: candidate.projects,
      certifications: candidate.certifications,
      match_score: candidate.matchScore,
      score_breakdown: candidate.scoreBreakdown,
      strengths: candidate.strengths,
      concerns: candidate.concerns,
      recommendation_tier: candidate.recommendationTier,
      recommendation_summary: candidate.recommendationSummary,
      interview_questions: candidate.interviewQuestions,
      fairness_check: candidate.fairnessCheck,
      engine_mode: candidate.engineMode,
      is_demo: candidate.isDemo,
      status: candidate.status,
      recruiter_notes: candidate.recruiterNotes,
      created_at: candidate.createdAt,
      updated_at: candidate.updatedAt,
  };
}

/** Persists a whole batch of screened candidates in a single write (one file write / one insert). */
export async function saveCandidateRecords(candidates: Candidate[]): Promise<void> {
  if (candidates.length === 0) return;
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("candidates").insert(candidates.map(candidateToRow));
    if (!error) return;
    console.warn("[HireMind AI] Supabase candidate insert failed:", error.message);
  }
  await mutateLocalStore((store) => {
    store.candidates.unshift(...candidates);
  });
}

export async function updateCandidateRecord(
  id: string,
  patch: Partial<Pick<Candidate, "status" | "recruiterNotes">>
): Promise<Candidate | null> {
  const updatedAt = new Date().toISOString();
  const sb = getSupabaseClient();
  if (sb) {
    const dbPatch: Record<string, unknown> = { updated_at: updatedAt };
    if (patch.status !== undefined) dbPatch.status = patch.status;
    if (patch.recruiterNotes !== undefined) dbPatch.recruiter_notes = patch.recruiterNotes;
    const { data, error } = await sb
      .from("candidates")
      .update(dbPatch)
      .eq("id", id)
      .select("*")
      .single();
    if (!error && data) return candidateFromRow(data as Record<string, unknown>);
  }
  return mutateLocalStore((store) => {
    const idx = store.candidates.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    store.candidates[idx] = {
      ...store.candidates[idx],
      ...patch,
      updatedAt,
    };
    return store.candidates[idx];
  });
}

export async function deleteCandidateRecord(id: string): Promise<boolean> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("candidates").delete().eq("id", id);
    if (!error) return true;
  }
  return mutateLocalStore((store) => {
    const prevLen = store.candidates.length;
    store.candidates = store.candidates.filter((c) => c.id !== id);
    return store.candidates.length < prevLen;
  });
}

export async function saveJobPostingRecord(posting: JobPosting): Promise<JobPosting> {
  const sb = getSupabaseClient();
  const normalizedJobId = posting.jobId && posting.jobId.trim() ? posting.jobId.trim() : null;
  if (sb) {
    const { error } = await sb.from("job_postings").insert({
      id: posting.id,
      job_id: normalizedJobId,
      source_jd: posting.sourceJd,
      title: posting.title,
      tagline: posting.tagline,
      about_role: posting.aboutRole,
      responsibilities: posting.responsibilities,
      requirements: posting.requirements,
      nice_to_have: posting.niceToHave,
      experience_range: posting.experienceRange,
      skills: posting.skills,
      compensation_note: posting.compensationNote,
      location: posting.location,
      employment_type: posting.employmentType,
      benefits: posting.benefits,
      application_cta: posting.applicationCta,
      recommended_platforms: posting.recommendedPlatforms,
      seo_keywords: posting.seoKeywords,
      engine_mode: posting.engineMode,
      created_at: posting.createdAt,
      updated_at: posting.updatedAt,
    });
    if (!error) return { ...posting, jobId: normalizedJobId };
    console.warn("[HireMind AI] Supabase job_postings insert failed:", error.message);
  }
  await mutateLocalStore((store) => {
    store.jobPostings.unshift({ ...posting, jobId: normalizedJobId });
  });
  return { ...posting, jobId: normalizedJobId };
}

export async function updateJobPostingRecord(
  id: string,
  patch: Partial<JobPosting>
): Promise<JobPosting | null> {
  const updatedAt = new Date().toISOString();
  const sb = getSupabaseClient();
  if (sb) {
    const dbPatch: Record<string, unknown> = { updated_at: updatedAt };
    if (patch.title !== undefined) dbPatch.title = patch.title;
    if (patch.tagline !== undefined) dbPatch.tagline = patch.tagline;
    if (patch.aboutRole !== undefined) dbPatch.about_role = patch.aboutRole;
    if (patch.responsibilities !== undefined) dbPatch.responsibilities = patch.responsibilities;
    if (patch.requirements !== undefined) dbPatch.requirements = patch.requirements;
    if (patch.niceToHave !== undefined) dbPatch.nice_to_have = patch.niceToHave;
    if (patch.experienceRange !== undefined) dbPatch.experience_range = patch.experienceRange;
    if (patch.skills !== undefined) dbPatch.skills = patch.skills;
    if (patch.compensationNote !== undefined) dbPatch.compensation_note = patch.compensationNote;
    if (patch.location !== undefined) dbPatch.location = patch.location;
    if (patch.employmentType !== undefined) dbPatch.employment_type = patch.employmentType;
    if (patch.benefits !== undefined) dbPatch.benefits = patch.benefits;
    if (patch.applicationCta !== undefined) dbPatch.application_cta = patch.applicationCta;
    const { data, error } = await sb
      .from("job_postings")
      .update(dbPatch)
      .eq("id", id)
      .select("*")
      .single();
    if (!error && data) return postingFromRow(data as Record<string, unknown>);
  }
  return mutateLocalStore((store) => {
    const idx = store.jobPostings.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    store.jobPostings[idx] = {
      ...store.jobPostings[idx],
      ...patch,
      id,
      updatedAt,
    };
    return store.jobPostings[idx];
  });
}

export async function deleteJobPostingRecord(id: string): Promise<boolean> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("job_postings").delete().eq("id", id);
    if (!error) return true;
  }
  return mutateLocalStore((store) => {
    const prevLen = store.jobPostings.length;
    store.jobPostings = store.jobPostings.filter((p) => p.id !== id);
    return store.jobPostings.length < prevLen;
  });
}

export async function resetToDemoStore(): Promise<HireMindStore> {
  const seed = buildDemoSeed();
  const sb = getSupabaseClient();
  if (sb) {
    const delResults = await Promise.all([
      sb.from("candidates").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
      sb.from("screening_batches").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
      sb.from("job_postings").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
      sb.from("jobs").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
    ]);
    for (const r of delResults) {
      if (r.error) console.warn("[HireMind AI] Supabase reset delete warning:", r.error.message);
    }

    const jobsUpsert = await sb.from("jobs").upsert(
      seed.jobs.map((job) => ({
        id: job.id,
        title: job.title,
        department: job.department,
        location: job.location,
        employment_type: job.employmentType,
        seniority: job.seniority,
        raw_jd: job.rawJd,
        required_skills: job.requiredSkills,
        preferred_skills: job.preferredSkills,
        min_years_experience: job.minYearsExperience,
        education_requirement: job.educationRequirement,
        status: job.status,
        is_demo: job.isDemo,
        created_at: job.createdAt,
        updated_at: job.updatedAt,
      }))
    );
    if (jobsUpsert.error) console.warn("[HireMind AI] Supabase jobs upsert warning:", jobsUpsert.error.message);
    const batchesUpsert = await sb.from("screening_batches").upsert(
      seed.batches.map((b) => ({
        id: b.id,
        job_id: b.jobId,
        label: b.label,
        total_files: b.totalFiles,
        processed_count: b.processedCount,
        duplicate_count: b.duplicateCount,
        error_count: b.errorCount,
        engine_mode: b.engineMode,
        created_at: b.createdAt,
      }))
    );
    if (batchesUpsert.error) console.warn("[HireMind AI] Supabase batches upsert warning:", batchesUpsert.error.message);
    const candUpsert = await sb.from("candidates").upsert(seed.candidates.map(candidateToRow));
    if (candUpsert.error) console.warn("[HireMind AI] Supabase candidates upsert warning:", candUpsert.error.message);
    const postUpsert = await sb.from("job_postings").upsert(
      seed.jobPostings.map((p) => ({
        id: p.id,
        job_id: p.jobId,
        source_jd: p.sourceJd,
        title: p.title,
        tagline: p.tagline,
        about_role: p.aboutRole,
        responsibilities: p.responsibilities,
        requirements: p.requirements,
        nice_to_have: p.niceToHave,
        experience_range: p.experienceRange,
        skills: p.skills,
        compensation_note: p.compensationNote,
        location: p.location,
        employment_type: p.employmentType,
        benefits: p.benefits,
        application_cta: p.applicationCta,
        recommended_platforms: p.recommendedPlatforms,
        seo_keywords: p.seoKeywords,
        engine_mode: p.engineMode,
        created_at: p.createdAt,
        updated_at: p.updatedAt,
      }))
    );
    if (postUpsert.error) console.warn("[HireMind AI] Supabase postings upsert warning:", postUpsert.error.message);
    return seed;
  }

  await mutateLocalStore((store) => {
    store.jobs = seed.jobs;
    store.batches = seed.batches;
    store.candidates = seed.candidates;
    store.jobPostings = seed.jobPostings;
    store.dismissedDemoSeed = false;
  });
  return seed;
}

export async function clearAllDataStore(): Promise<HireMindStore> {
  const sb = getSupabaseClient();
  if (sb) {
    const delResults = await Promise.all([
      sb.from("candidates").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
      sb.from("screening_batches").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
      sb.from("job_postings").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
      sb.from("jobs").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
    ]);
    for (const r of delResults) {
      if (r.error) console.warn("[HireMind AI] Supabase clear warning:", r.error.message);
    }
    return { jobs: [], batches: [], candidates: [], jobPostings: [], dismissedDemoSeed: true };
  }

  await mutateLocalStore((store) => {
    store.jobs = [];
    store.batches = [];
    store.candidates = [];
    store.jobPostings = [];
    store.dismissedDemoSeed = true;
  });
  return { jobs: [], batches: [], candidates: [], jobPostings: [], dismissedDemoSeed: true };
}

export { computeDashboardMetrics } from "../metrics";
