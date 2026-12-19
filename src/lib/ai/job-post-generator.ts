import crypto from "crypto";
import type { EngineMode, JobPosting, PlatformRecommendation } from "@/types/recruitment";
import { parseJobDescription } from "./jd-parser";
import { callConfiguredLlmJson, JobPostAiSchema } from "./llm-providers";

export interface GenerateJobPostInput {
  rawJd: string;
  jobId?: string | null;
  companyName?: string;
  title?: string;
  location?: string;
  employmentType?: string;
  compensationRange?: string;
  tone?: "professional" | "startup" | "executive" | "inclusive";
}

function buildPlatformRecommendations(
  title: string,
  department: string,
  seniority: string,
  location: string,
  rawJd: string
): PlatformRecommendation[] {
  const combined = `${title} ${department} ${rawJd}`.toLowerCase();
  const isTech = /\b(engineer|developer|devops|cloud|backend|frontend|full[\s-]?stack|software|sre|mobile)\b/.test(combined);
  const isAiData = /\b(data|ml|ai|machine learning|scientist|analytics|llm|python)\b/.test(combined);
  const isDesign = /\b(designer|ux|ui\/ux|ui design|figma|product designer|creative director)\b/.test(combined);
  const isStartupTone = /\b(startup|founding|0 to 1|early[\s-]stage|seed|series a|equity)\b/.test(combined);
  const isIndiaFriendly = /\b(india|bangalore|bengaluru|hyderabad|pune|mumbai|delhi|noida|gurgaon|inr)\b/.test(combined) || /₹/.test(combined) || /\bremote\b/i.test(location);

  const recs: PlatformRecommendation[] = [
    {
      platform: "LinkedIn Jobs",
      category: "Professional Network",
      fitScore: seniority.includes("Senior") || seniority.includes("Staff") ? 96 : 92,
      priority: "Must Post",
      reason: `Highest signal pool for ${seniority.toLowerCase()} ${department.toLowerCase()} roles with rich work-history verification and direct passive-candidate outreach.`,
      estimatedReach: "High · Global & Passive Talent",
      postingTip: "Include 3–5 exact skill tags and turn on the Easy Apply knockout question for core experience.",
    },
    {
      platform: "Indeed",
      category: "Job Board",
      fitScore: 86,
      priority: "Must Post",
      reason: `Broadest active-applicant funnel for ${title} searches, strong SEO indexing across Google Jobs, and cost-effective sponsored reach.`,
      estimatedReach: "Very High · Active Job Seekers",
      postingTip: "Put clear salary/range and location type in the first 3 lines to boost apply-conversion rate.",
    },
  ];

  if (isTech || isAiData || isStartupTone) {
    recs.push({
      platform: "Wellfound (AngelList)",
      category: "Startup & Tech",
      fitScore: isStartupTone ? 94 : 88,
      priority: isStartupTone ? "Must Post" : "Recommended",
      reason: `Attracts high-ownership builders, engineers, and product-minded talent specifically looking for startup/high-growth ${title} roles.`,
      estimatedReach: "Targeted · Builder & Startup Talent",
      postingTip: "Highlight engineering autonomy, equity band, and product stage explicitly.",
    });
  }

  if (isIndiaFriendly) {
    recs.push({
      platform: "Naukri.com",
      category: "Regional Portal",
      fitScore: isTech ? 87 : 83,
      priority: "Recommended",
      reason: "Dominant hiring portal across India with deep active candidate databases for immediate joiners and hybrid/remote engineering roles.",
      estimatedReach: "Very High · India Region",
      postingTip: "Tag exact notice-period flexibility and primary tech stack keywords to surface faster.",
    });
  }

  if (isDesign) {
    recs.push({
      platform: "Dribbble & Behance Jobs",
      category: "Niche Community",
      fitScore: 91,
      priority: "Must Post",
      reason: "Visual portfolio-first platforms where senior product and UI/UX designers showcase real craft before applying.",
      estimatedReach: "Niche · Portfolio-Ready Designers",
      postingTip: "Ask applicants for 2 case studies showing problem framing and measurable UX outcomes.",
    });
  } else if (isAiData) {
    recs.push({
      platform: "Kaggle / Hugging Face / AI Jobs",
      category: "Niche Community",
      fitScore: 89,
      priority: "Recommended",
      reason: "Concentrated community of applied ML engineers, data scientists, and LLM practitioners with verifiable open-source work.",
      estimatedReach: "Niche · Specialized AI/ML Pool",
      postingTip: "Describe actual dataset scale, eval workflow, and model deployment stack.",
    });
  } else if (isTech) {
    recs.push({
      platform: "Y Combinator Work at a Startup / HN Who's Hiring",
      category: "Startup & Tech",
      fitScore: 85,
      priority: "Recommended",
      reason: "High signal-to-noise ratio among senior engineers and full-stack developers with strong computer science fundamentals.",
      estimatedReach: "Medium · High-Signal Engineers",
      postingTip: "Keep the post concise, honest about stack and hard technical problems, and link directly to apply.",
    });
  }

  recs.push({
    platform: "Glassdoor",
    category: "Job Board",
    fitScore: 76,
    priority: "Optional",
    reason: "Builds employer-brand credibility for candidates researching team culture, compensation benchmarks, and interview process.",
    estimatedReach: "High · Brand-Aware Candidates",
    postingTip: "Pair your posting with an updated company profile and transparent interview stages.",
  });

  return recs.sort((a, b) => b.fitScore - a.fitScore).slice(0, 6);
}

function generateLocalJobPost(input: GenerateJobPostInput): Omit<JobPosting, "id" | "createdAt" | "updatedAt" | "engineMode"> {
  const parsed = parseJobDescription(input.rawJd, {
    title: input.title,
    location: input.location,
    employmentType: input.employmentType,
  });

  const company = input.companyName?.trim() || "Our Team";
  const experienceRange = parsed.minYearsExperience
    ? `${parsed.minYearsExperience}–${parsed.minYearsExperience + 3} years`
    : parsed.seniority === "Senior"
      ? "5+ years"
      : parsed.seniority === "Junior / Entry"
        ? "0–2 years"
        : "2–5 years";

  // Extract bullet-like lines from raw JD to preserve grounded responsibilities/requirements
  const rawBullets = input.rawJd
    .split(/\r?\n/)
    .map((l) => l.replace(/^[•\-*\d.)]+\s*/, "").trim())
    .filter((l) => l.length >= 20 && l.length <= 220);

  const respCandidates = rawBullets.filter((l) =>
    /^(build|design|develop|lead|own|collaborate|architect|ship|maintain|drive|manage|create|partner|optimize|implement|mentor|analyze|define|research|deliver)/i.test(
      l
    )
  );

  const reqCandidates = rawBullets.filter((l) =>
    /(experience|proficien|strong|knowledge|familiar|degree|track record|ability|hands-on|expertise|years|bachelor|master|skill)/i.test(
      l
    ) && !respCandidates.includes(l)
  );

  const responsibilities =
    respCandidates.length >= 3
      ? respCandidates.slice(0, 7)
      : [
          `Own end-to-end delivery of high-impact initiatives as a ${parsed.title} at ${company}.`,
          `Collaborate closely with cross-functional partners across product, design, and engineering to translate goals into shipped outcomes.`,
          `Raise the bar on quality, reliability, and documentation while making pragmatic technical tradeoffs.`,
          ...(parsed.requiredSkills.length > 0
            ? [`Build and scale production systems leveraging ${parsed.requiredSkills.slice(0, 4).join(", ")}.`]
            : []),
          `Participate in reviews, mentor peers, and continuously improve team workflows and tooling.`,
        ];

  const requirements =
    reqCandidates.length >= 3
      ? reqCandidates.slice(0, 7)
      : [
          `${experienceRange} of relevant hands-on experience in a comparable ${parsed.department.toLowerCase()} role.`,
          ...(parsed.requiredSkills.length > 0
            ? [`Strong working proficiency in ${parsed.requiredSkills.slice(0, 5).join(", ")}.`]
            : [`Demonstrated track record shipping measurable outcomes in a fast-moving environment.`]),
          `Clear written and verbal communication skills with strong ownership mentality.`,
          ...(parsed.educationRequirement
            ? [`${parsed.educationRequirement} or equivalent practical experience.`]
            : []),
        ];

  const niceToHave =
    parsed.preferredSkills.length > 0
      ? parsed.preferredSkills.map((s) => `Experience with ${s}.`).slice(0, 5)
      : [
          "Prior experience working in a high-growth SaaS or product-led environment.",
          "Open-source contributions, technical writing, or shipped portfolio projects.",
          "Comfort working asynchronously with distributed stakeholders.",
        ];

  const taglineMap = {
    professional: `Join ${company} to shape the next phase of our ${parsed.department} roadmap.`,
    startup: `High ownership. Real impact. Help us build from the ground up as our next ${parsed.title}.`,
    executive: `Strategic leadership opportunity to define ${parsed.department} excellence at ${company}.`,
    inclusive: `We care about what you can build — bring your perspective to our ${parsed.department} team.`,
  };

  const tone = input.tone || "professional";
  const allSkills = Array.from(new Set([...parsed.requiredSkills, ...parsed.preferredSkills]));

  return {
    jobId: input.jobId || null,
    sourceJd: input.rawJd,
    title: parsed.title,
    tagline: taglineMap[tone],
    aboutRole: `${company} is looking for a ${parsed.seniority.toLowerCase()} ${parsed.title} (${parsed.employmentType}, ${parsed.location}) to join our ${parsed.department} team. In this role, you will tackle meaningful real-world problems, collaborate with thoughtful teammates, and see your work ship directly to users.`,
    responsibilities,
    requirements,
    niceToHave,
    experienceRange,
    skills: allSkills.slice(0, 14),
    compensationNote:
      input.compensationRange?.trim() ||
      "Competitive base salary + performance/equity component (final band aligned to experience).",
    location: parsed.location,
    employmentType: parsed.employmentType,
    benefits: [
      "Flexible hybrid/remote working options",
      "Learning & conference stipend for continuous growth",
      "Comprehensive health & wellness coverage",
      "High-trust, low-ego team culture focused on outcomes",
    ],
    applicationCta: `Excited about this role? Submit your resume (no cover letter required) and optionally share a link to a project, portfolio, or repository you're proud of. All qualified candidates are evaluated fairly on job-related skills and experience.`,
    recommendedPlatforms: buildPlatformRecommendations(
      parsed.title,
      parsed.department,
      parsed.seniority,
      parsed.location,
      input.rawJd
    ),
    seoKeywords: [
      parsed.title,
      `${parsed.title} ${parsed.location}`,
      parsed.department,
      ...allSkills.slice(0, 6),
    ],
  };
}

const JOB_POST_SYSTEM_PROMPT = `You are HireMind AI, an expert talent marketer and recruiting strategist.
Transform a raw Job Description or brief role summary into a clear, inclusive, ready-to-publish job posting AND recommend the best publishing platforms with honest, role-specific rationale.
RULES:
1. Keep language inclusive and free of exclusionary jargon or biased demographic cues.
2. Only include qualifications grounded in the input JD — do not invent fake company awards, revenue, or fake salaries.
3. Recommend 4 to 6 real publishing platforms (e.g. LinkedIn Jobs, Indeed, Wellfound, Naukri.com, Dribbble, YC Work at a Startup, Glassdoor, etc.) ranked by fitScore (0-100) with clear reason, estimatedReach, priority, and postingTip.
4. Return strictly valid JSON matching the requested schema.`;

export async function generateJobPosting(
  input: GenerateJobPostInput
): Promise<JobPosting> {
  let result: Omit<JobPosting, "id" | "createdAt" | "updatedAt" | "engineMode"> | null = null;
  let engineMode: EngineMode = "local_heuristic";

  try {
    const userPrompt = JSON.stringify({
      companyName: input.companyName || "Our Company",
      titleOverride: input.title || null,
      locationOverride: input.location || null,
      employmentTypeOverride: input.employmentType || null,
      compensationRange: input.compensationRange || null,
      tone: input.tone || "professional",
      rawJobDescription: input.rawJd.slice(0, 6000),
      requiredOutputKeys: [
        "title", "tagline", "aboutRole", "responsibilities[]", "requirements[]",
        "niceToHave[]", "experienceRange", "skills[]", "compensationNote",
        "location", "employmentType", "benefits[]", "applicationCta",
        "recommendedPlatforms[{platform,category,fitScore,priority,reason,estimatedReach,postingTip}]",
        "seoKeywords[]"
      ],
    });

    const llmRes = await callConfiguredLlmJson(JOB_POST_SYSTEM_PROMPT, userPrompt);
    if (llmRes) {
      const parsed = JobPostAiSchema.parse(llmRes.json);
      result = {
        ...parsed,
        jobId: input.jobId || null,
        sourceJd: input.rawJd,
      };
      engineMode = llmRes.mode;
    }
  } catch (err) {
    console.warn(
      "[HireMind AI] LLM job post generation failed, falling back to local synthesizer:",
      err instanceof Error ? err.message : err
    );
  }

  if (!result) {
    result = generateLocalJobPost(input);
    engineMode = "local_heuristic";
  }

  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    ...result,
    engineMode,
    createdAt: now,
    updatedAt: now,
  };
}
