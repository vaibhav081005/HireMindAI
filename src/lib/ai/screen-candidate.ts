import type { Candidate, EngineMode, Job } from "@/types/recruitment";
import { sanitizeResumeForScoring } from "./fairness";
import { analyzeCandidateHeuristic } from "./heuristic-screener";
import { callConfiguredLlmJson, CandidateAiSchema } from "./llm-providers";
import { scoreToTier } from "../utils";
import crypto from "crypto";

const SYSTEM_PROMPT = `You are HireMind AI, a rigorous, fair, evidence-grounded HR screening assistant.
RULES (STRICT):
1. NEVER fabricate or infer missing information from a resume. Use null for missing scalar fields and [] for missing arrays.
2. NEVER use age, date of birth, gender, pronouns, religion, caste, community, disability, marital status, ethnicity, nationality, or photographs in scoring or reasoning.
3. Every strength and concern MUST cite direct evidence quoted or paraphrased strictly from the provided resume text.
4. Weighted score formula (0-100):
   - skills (weight 0.35): match against actual JD required & preferred skills
   - experience (weight 0.30): relevant years, role alignment, measurable impact
   - projects (weight 0.20): depth and relevance of shipped projects/portfolio
   - education (weight 0.15): relevant degree, coursework, or certifications
5. Scores are recommendations for human review — NEVER state automatic hire/reject decisions.
6. Return strictly valid JSON matching the exact requested schema.`;

export interface ScreenResumeInput {
  job: Job;
  batchId: string | null;
  fileName: string;
  fileHash: string;
  storagePath: string | null;
  rawText: string;
}

export async function screenResumeAgainstJob(
  input: ScreenResumeInput
): Promise<Candidate> {
  const { sanitizedText, fairnessCheck } = sanitizeResumeForScoring(input.rawText);

  let output = null;
  let engineMode: EngineMode = "local_heuristic";

  try {
    const userPrompt = JSON.stringify({
      task: "Evaluate this candidate resume against the job description and return structured JSON.",
      job: {
        title: input.job.title,
        department: input.job.department,
        location: input.job.location,
        seniority: input.job.seniority,
        requiredSkills: input.job.requiredSkills,
        preferredSkills: input.job.preferredSkills,
        minYearsExperience: input.job.minYearsExperience,
        rawJd: input.job.rawJd.slice(0, 4000),
      },
      resumeFileName: input.fileName,
      resumeText: sanitizedText.slice(0, 10000),
      requiredOutputKeys: [
        "fullName", "email", "phone", "location", "currentRole", "yearsExperience",
        "headline", "summary", "skills", "matchedSkills", "missingSkills", "bonusSkills",
        "experience[{role,company,duration,highlights,relevantToRole}]",
        "education[{degree,institution,year}]",
        "projects[{name,description,technologies}]",
        "certifications", "matchScore",
        "scoreBreakdown{skills,experience,projects,education -> {score,weight,rationale}}",
        "strengths[{point,evidence,category}]",
        "concerns[{point,evidence,category}]",
        "recommendationSummary", "interviewQuestions"
      ],
    });

    const llmRes = await callConfiguredLlmJson(SYSTEM_PROMPT, userPrompt);
    if (llmRes) {
      const parsed = CandidateAiSchema.parse(llmRes.json);
      output = parsed;
      engineMode = llmRes.mode;
    }
  } catch (err) {
    console.warn(
      "[HireMind AI] LLM screening failed, falling back to local heuristic engine:",
      err instanceof Error ? err.message : err
    );
  }

  if (!output) {
    output = analyzeCandidateHeuristic(sanitizedText, input.fileName, input.job);
    engineMode = "local_heuristic";
  }

  const now = new Date().toISOString();
  const clampedScore = Math.round(Math.min(100, Math.max(0, output.matchScore)));

  return {
    id: crypto.randomUUID(),
    jobId: input.job.id,
    batchId: input.batchId,
    fileName: input.fileName,
    fileHash: input.fileHash,
    storagePath: input.storagePath,
    rawText: input.rawText,
    sanitizedText,
    fullName: output.fullName,
    email: output.email,
    phone: output.phone,
    location: output.location,
    currentRole: output.currentRole,
    yearsExperience: output.yearsExperience,
    headline: output.headline,
    summary: output.summary,
    skills: output.skills,
    matchedSkills: output.matchedSkills,
    missingSkills: output.missingSkills,
    bonusSkills: output.bonusSkills,
    experience: output.experience,
    education: output.education,
    projects: output.projects,
    certifications: output.certifications,
    matchScore: clampedScore,
    scoreBreakdown: output.scoreBreakdown,
    strengths: output.strengths,
    concerns: output.concerns,
    recommendationTier: scoreToTier(clampedScore),
    recommendationSummary: output.recommendationSummary,
    interviewQuestions: output.interviewQuestions,
    fairnessCheck,
    engineMode,
    isDemo: false,
    status: "new",
    recruiterNotes: "",
    createdAt: now,
    updatedAt: now,
  };
}
