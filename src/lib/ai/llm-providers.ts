import { z } from "zod";
import { getServerConfig } from "../env";

export const CandidateAiSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().nullable().default(null),
  phone: z.string().nullable().default(null),
  location: z.string().nullable().default(null),
  currentRole: z.string().nullable().default(null),
  yearsExperience: z.number().min(0).max(50).nullable().default(null),
  headline: z.string().default("Candidate Profile"),
  summary: z.string(),
  skills: z.array(z.string()).default([]),
  matchedSkills: z.array(z.string()).default([]),
  missingSkills: z.array(z.string()).default([]),
  bonusSkills: z.array(z.string()).default([]),
  experience: z
    .array(
      z.object({
        role: z.string(),
        company: z.string(),
        duration: z.string(),
        highlights: z.array(z.string()).default([]),
        relevantToRole: z.boolean().default(true),
      })
    )
    .default([]),
  education: z
    .array(
      z.object({
        degree: z.string(),
        institution: z.string(),
        year: z.string().optional(),
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        technologies: z.array(z.string()).default([]),
      })
    )
    .default([]),
  certifications: z.array(z.string()).default([]),
  matchScore: z.coerce.number().min(0).max(100),
  scoreBreakdown: z.object({
    skills: z.object({
      score: z.number().min(0).max(100),
      weight: z.number().default(0.35),
      rationale: z.string(),
    }),
    experience: z.object({
      score: z.number().min(0).max(100),
      weight: z.number().default(0.3),
      rationale: z.string(),
    }),
    projects: z.object({
      score: z.number().min(0).max(100),
      weight: z.number().default(0.2),
      rationale: z.string(),
    }),
    education: z.object({
      score: z.number().min(0).max(100),
      weight: z.number().default(0.15),
      rationale: z.string(),
    }),
  }),
  strengths: z
    .array(
      z.object({
        point: z.string(),
        evidence: z.string(),
        category: z
          .enum([
            "skills",
            "experience",
            "projects",
            "education",
            "impact",
            "gap",
            "verification",
          ])
          .catch("skills"),
      })
    )
    .default([]),
  concerns: z
    .array(
      z.object({
        point: z.string(),
        evidence: z.string(),
        category: z
          .enum([
            "skills",
            "experience",
            "projects",
            "education",
            "impact",
            "gap",
            "verification",
          ])
          .catch("gap"),
      })
    )
    .default([]),
  recommendationSummary: z.string(),
  interviewQuestions: z.array(z.string()).default([]),
});

export const JobPostAiSchema = z.object({
  title: z.string().min(1),
  tagline: z.string().default(""),
  aboutRole: z.string(),
  responsibilities: z.array(z.string()).min(3),
  requirements: z.array(z.string()).min(3),
  niceToHave: z.array(z.string()).default([]),
  experienceRange: z.string(),
  skills: z.array(z.string()).default([]),
  compensationNote: z.string().default("Competitive compensation based on experience"),
  location: z.string().default("Flexible"),
  employmentType: z.string().default("Full-time"),
  benefits: z.array(z.string()).default([]),
  applicationCta: z.string(),
  recommendedPlatforms: z
    .array(
      z.object({
        platform: z.string(),
        category: z.enum([
          "Professional Network",
          "Job Board",
          "Startup & Tech",
          "Regional Portal",
          "Niche Community",
        ]).catch("Job Board"),
        fitScore: z.coerce.number().min(0).max(100),
        priority: z.enum(["Must Post", "Recommended", "Optional"]).catch("Recommended"),
        reason: z.string(),
        estimatedReach: z.string(),
        postingTip: z.string(),
      })
    )
    .min(3),
  seoKeywords: z.array(z.string()).default([]),
});

const LLM_TIMEOUT_MS = 40_000;

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  retries = 1
): Promise<Response> {
  const res = await fetch(url, init);
  if ((res.status === 429 || res.status === 503) && retries > 0) {
    await new Promise((r) => setTimeout(r, 800));
    return fetchWithRetry(url, init, retries - 1);
  }
  return res;
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

export async function callConfiguredLlmJson(
  systemPrompt: string,
  userPrompt: string
): Promise<{ json: unknown; mode: "gemini" | "openai" } | null> {
  const cfg = getServerConfig();

  if (cfg.geminiKey) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.geminiModel)}:generateContent`;
    const res = await fetchWithRetry(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": cfg.geminiKey },
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${body.slice(0, 200)}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    if (!text) throw new Error("Gemini returned an empty response.");
    return { json: JSON.parse(extractJsonObject(text)), mode: "gemini" };
  }

  if (cfg.openaiKey) {
    const res = await fetchWithRetry("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.openaiKey}`,
      },
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
      body: JSON.stringify({
        model: cfg.openaiModel,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`OpenAI API error (${res.status}): ${body.slice(0, 200)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content || "";
    if (!text) throw new Error("OpenAI returned an empty response.");
    return { json: JSON.parse(extractJsonObject(text)), mode: "openai" };
  }

  return null;
}
