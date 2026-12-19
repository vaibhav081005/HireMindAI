export type EngineMode =
  | "gemini"
  | "openai"
  | "local_heuristic"
  | "demo_sample";

export type StorageMode = "supabase" | "local_file";

export type CandidateStatus = "new" | "shortlisted" | "maybe" | "archived";

export type RecommendationTier =
  | "strong_match"
  | "promising"
  | "review"
  | "weak_match";

export interface ExperienceItem {
  role: string;
  company: string;
  duration: string;
  highlights: string[];
  relevantToRole: boolean;
}

export interface EducationItem {
  degree: string;
  institution: string;
  year?: string;
}

export interface ProjectItem {
  name: string;
  description: string;
  technologies: string[];
}

export interface EvidencePoint {
  point: string;
  evidence: string;
  category: "skills" | "experience" | "projects" | "education" | "impact" | "gap" | "verification";
}

export interface ScoreBreakdown {
  skills: {
    score: number; // 0-100
    weight: number; // 0.35
    rationale: string;
  };
  experience: {
    score: number;
    weight: number; // 0.30
    rationale: string;
  };
  projects: {
    score: number;
    weight: number; // 0.20
    rationale: string;
  };
  education: {
    score: number;
    weight: number; // 0.15
    rationale: string;
  };
}

export interface FairnessCheck {
  passed: boolean;
  excludedAttributes: string[];
  redactedSignalsCount: number;
  statement: string;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  seniority: string;
  rawJd: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minYearsExperience: number | null;
  educationRequirement: string | null;
  status: "active" | "paused" | "closed";
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScreeningBatch {
  id: string;
  jobId: string;
  label: string;
  totalFiles: number;
  processedCount: number;
  duplicateCount: number;
  errorCount: number;
  engineMode: EngineMode;
  createdAt: string;
}

export interface Candidate {
  id: string;
  jobId: string;
  batchId: string | null;
  fileName: string;
  fileHash: string;
  storagePath: string | null;
  rawText: string;
  sanitizedText: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  currentRole: string | null;
  yearsExperience: number | null;
  headline: string;
  summary: string;
  skills: string[];
  matchedSkills: string[];
  missingSkills: string[];
  bonusSkills: string[];
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  certifications: string[];
  matchScore: number; // 0-100
  scoreBreakdown: ScoreBreakdown;
  strengths: EvidencePoint[];
  concerns: EvidencePoint[];
  recommendationTier: RecommendationTier;
  recommendationSummary: string;
  interviewQuestions: string[];
  fairnessCheck: FairnessCheck;
  engineMode: EngineMode;
  isDemo: boolean;
  status: CandidateStatus;
  recruiterNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformRecommendation {
  platform: string;
  category: "Professional Network" | "Job Board" | "Startup & Tech" | "Regional Portal" | "Niche Community";
  fitScore: number; // 0-100
  priority: "Must Post" | "Recommended" | "Optional";
  reason: string;
  estimatedReach: string;
  postingTip: string;
}

export interface JobPosting {
  id: string;
  jobId: string | null;
  sourceJd: string;
  title: string;
  tagline: string;
  aboutRole: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  experienceRange: string;
  skills: string[];
  compensationNote: string;
  location: string;
  employmentType: string;
  benefits: string[];
  applicationCta: string;
  recommendedPlatforms: PlatformRecommendation[];
  seoKeywords: string[];
  engineMode: EngineMode;
  createdAt: string;
  updatedAt: string;
}

export interface UploadFileResult {
  fileName: string;
  status: "processed" | "duplicate" | "error";
  message: string;
  candidate?: Candidate;
  duplicateOfId?: string;
}

export interface SystemStatus {
  aiMode: Exclude<EngineMode, "demo_sample">;
  aiProviderLabel: string;
  aiModel: string | null;
  storageMode: StorageMode;
  storageLabel: string;
  hasDemoData: boolean;
  configuredKeys: {
    gemini: boolean;
    openai: boolean;
    supabaseUrl: boolean;
    supabaseKey: boolean;
  };
}

export interface DashboardMetrics {
  totalJobs: number;
  totalResumes: number;
  analysedCandidates: number;
  shortlistedCount: number;
  maybeCount: number;
  archivedCount: number;
  averageScore: number;
  strongMatchCount: number;
  scoreDistribution: Array<{ bucket: string; count: number; fill: string }>;
  statusBreakdown: Array<{ name: string; value: number; fill: string }>;
  skillGaps: Array<{ skill: string; missingCount: number; matchedCount: number }>;
  batchesProcessed: number;
  duplicatesPrevented: number;
  errorsCaught: number;
}

export interface HireMindStore {
  jobs: Job[];
  batches: ScreeningBatch[];
  candidates: Candidate[];
  jobPostings: JobPosting[];
  dismissedDemoSeed?: boolean;
}
