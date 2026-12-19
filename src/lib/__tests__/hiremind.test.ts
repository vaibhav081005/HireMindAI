import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { sanitizeResumeForScoring } from "@/lib/ai/fairness";
import { parseJobDescription } from "@/lib/ai/jd-parser";
import { analyzeCandidateHeuristic } from "@/lib/ai/heuristic-screener";
import { generateJobPosting } from "@/lib/ai/job-post-generator";
import { scoreAllCatalogPlatforms, PLATFORM_CATALOG } from "@/lib/ai/platform-catalog";
import {
  extractTextFromPdfBuffer,
  extractTextFromImageBuffer,
  extractTextFromDocxBuffer,
  extractResumeSegments,
  splitMultiResumeText,
  detectImageMimeType,
  isZipDocxBuffer,
  computeFileHash,
} from "@/lib/pdf/extract";
import { computeDashboardMetrics } from "@/lib/metrics";
import { escapeCsvCell, scoreToTier } from "@/lib/utils";
import type { Candidate, Job, ScreeningBatch } from "@/types/recruitment";

describe("Fairness & PII Redaction (fairness.ts)", () => {
  it("redacts protected attributes while preserving job-relevant text", () => {
    const raw = [
      "Aarav Sharma",
      "Date of Birth: 1996-05-12 | Gender: Male | Marital Status: Single",
      "Nationality: Indian | Religion: Secular | Aadhaar: 1234-5678-9012",
      "Skills: TypeScript, React, Next.js, PostgreSQL",
      "Experience: 4 years building SaaS platforms.",
    ].join("\n");

    const { sanitizedText, fairnessCheck } = sanitizeResumeForScoring(raw);
    expect(fairnessCheck.passed).toBe(true);
    expect(fairnessCheck.redactedSignalsCount).toBeGreaterThanOrEqual(4);
    expect(sanitizedText).not.toContain("1996-05-12");
    expect(sanitizedText).not.toContain("Male");
    expect(sanitizedText).not.toContain("1234-5678-9012");
    expect(sanitizedText).toContain("TypeScript, React, Next.js, PostgreSQL");
  });
});

describe("JD Parser (jd-parser.ts)", () => {
  it("extracts title, location, seniority, years, and required vs preferred skills", () => {
    const jd = `
      Job Title: Senior Full-Stack Engineer
      Location: Bengaluru / Hybrid
      We need 5+ years of experience building scalable web apps with TypeScript, React, Next.js, Node.js, and PostgreSQL.
      Bachelor's degree in Computer Science required.
      Nice to have: Docker, Kubernetes, and LLMs & GenAI.
    `;
    const parsed = parseJobDescription(jd);
    expect(parsed.title).toBe("Senior Full-Stack Engineer");
    expect(parsed.location).toBe("Bengaluru / Hybrid");
    expect(parsed.seniority).toBe("Senior");
    expect(parsed.minYearsExperience).toBe(5);
    expect(parsed.requiredSkills).toEqual(
      expect.arrayContaining(["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL"])
    );
    expect(parsed.preferredSkills).toEqual(
      expect.arrayContaining(["Docker", "Kubernetes"])
    );
    expect(parsed.educationRequirement).toMatch(/bachelor/i);
  });
});

describe("Heuristic Resume Screener (heuristic-screener.ts)", () => {
  const sampleJob: Job = {
    id: "job-1",
    title: "Full-Stack Engineer",
    department: "Engineering",
    location: "Remote",
    employmentType: "Full-time",
    seniority: "Mid-Level",
    rawJd: "Looking for TypeScript, React, Next.js, PostgreSQL, Docker with 3+ years experience.",
    requiredSkills: ["TypeScript", "React", "Next.js", "PostgreSQL", "Docker"],
    preferredSkills: ["AWS"],
    minYearsExperience: 3,
    educationRequirement: "B.Tech",
    status: "active",
    isDemo: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it("scores a strong matching resume accurately and cites evidence", () => {
    const resume = `
      Priya Nair
      priya.nair@example.com | Location: Bengaluru
      SUMMARY
      Full-Stack Engineer with 4 years of experience in TypeScript, React, Next.js, and PostgreSQL.
      EXPERIENCE
      Software Engineer | CloudScale | 2021 - Present
      - Built Next.js and TypeScript dashboards reducing p95 latency by 38%.
      - Managed PostgreSQL databases and Docker containers on AWS.
      PROJECTS
      TraceFlow | Real-time observability app using TypeScript and React
      EDUCATION
      B.Tech in Computer Science, NIT Surathkal, 2020
    `;
    const result = analyzeCandidateHeuristic(resume, "priya_nair.pdf", sampleJob);
    expect(result.fullName).toBe("Priya Nair");
    expect(result.email).toBe("priya.nair@example.com");
    expect(result.phone).toBeNull();
    expect(result.matchedSkills).toEqual(
      expect.arrayContaining(["TypeScript", "React", "Next.js", "PostgreSQL", "Docker"])
    );
    expect(result.missingSkills).toHaveLength(0);
    expect(result.matchScore).toBeGreaterThanOrEqual(80);
    expect(result.strengths.length).toBeGreaterThan(0);
    expect(result.strengths[0].evidence.length).toBeGreaterThan(5);
  });

  it("never fabricates missing contact info and flags missing skills", () => {
    const sparseResume = `
      Rohan Verma
      SUMMARY
      Frontend developer familiar with HTML5, CSS3, and JavaScript.
    `;
    const result = analyzeCandidateHeuristic(sparseResume, "rohan.pdf", sampleJob);
    expect(result.email).toBeNull();
    expect(result.phone).toBeNull();
    expect(result.missingSkills).toEqual(
      expect.arrayContaining(["TypeScript", "React", "Next.js", "PostgreSQL", "Docker"])
    );
    expect(result.matchScore).toBeLessThan(65);
    expect(result.concerns.length).toBeGreaterThan(0);
  });
});

describe("AI Job Post Generator (job-post-generator.ts)", () => {
  it("generates a complete job posting with ranked platform recommendations", async () => {
    const posting = await generateJobPosting({
      rawJd:
        "Senior Backend Engineer in Bengaluru. 5+ years with Go, PostgreSQL, Docker, Kubernetes, and AWS microservices.",
      companyName: "Acme Cloud",
      tone: "startup",
    });

    expect(posting.title.length).toBeGreaterThan(3);
    expect(posting.responsibilities.length).toBeGreaterThanOrEqual(3);
    expect(posting.requirements.length).toBeGreaterThanOrEqual(3);
    expect(posting.recommendedPlatforms.length).toBeGreaterThanOrEqual(3);

    const platforms = posting.recommendedPlatforms.map((p) => p.platform);
    expect(platforms).toEqual(expect.arrayContaining(["LinkedIn Jobs", "Indeed", "Naukri.com"]));
    // Verify descending fitScore order
    for (let i = 1; i < posting.recommendedPlatforms.length; i++) {
      expect(posting.recommendedPlatforms[i - 1].fitScore).toBeGreaterThanOrEqual(
        posting.recommendedPlatforms[i].fitScore
      );
    }
  });
});

describe("PDF Extractor (pdf/extract.ts)", () => {
  it("extracts text and deterministic SHA-256 hash from a valid PDF", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const lines = [
      "Ananya Iyer",
      "Senior Product Engineer with 5 years of experience in TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, and AWS.",
      "Built scalable B2B SaaS workflows and automated CI/CD pipelines for enterprise customers.",
    ];
    let y = 780;
    for (const line of lines) {
      page.drawText(line, { x: 48, y, size: 11, font });
      y -= 20;
    }
    const bytes = Buffer.from(await doc.save());

    const extracted = await extractTextFromPdfBuffer(bytes, "ananya.pdf");
    expect(extracted.text).toContain("Ananya Iyer");
    expect(extracted.text).toContain("TypeScript");
    expect(extracted.wordCount).toBeGreaterThanOrEqual(15);
    expect(extracted.fileHash).toBe(computeFileHash(bytes));
  });

  it("rejects empty buffers and non-PDF files", async () => {
    await expect(extractTextFromPdfBuffer(Buffer.alloc(0), "empty.pdf")).rejects.toThrow(/empty/i);
    await expect(
      extractTextFromPdfBuffer(Buffer.from("Not a PDF file"), "fake.pdf")
    ).rejects.toThrow(/valid PDF/i);
  });

  it("detects supported CV image formats (PNG, JPEG, WEBP) and rejects invalid images", async () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const jpgHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const webpHeader = Buffer.from("RIFF\x00\x00\x00\x00WEBP");

    expect(detectImageMimeType(pngHeader)).toBe("image/png");
    expect(detectImageMimeType(jpgHeader)).toBe("image/jpeg");
    expect(detectImageMimeType(webpHeader)).toBe("image/webp");
    expect(detectImageMimeType(Buffer.from("plain text"))).toBeNull();

    await expect(
      extractTextFromImageBuffer(Buffer.from("not-an-image"), "bad.png")
    ).rejects.toThrow(/not a valid PNG, JPEG, or WEBP image/i);
  });

  it("validates DOCX ZIP headers and rejects non-DOCX files", async () => {
    const zipHeader = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
    expect(isZipDocxBuffer(zipHeader)).toBe(true);
    expect(isZipDocxBuffer(Buffer.from("plain text"))).toBe(false);

    await expect(
      extractTextFromDocxBuffer(Buffer.from("not-a-docx"), "bad.docx")
    ).rejects.toThrow(/valid \.docx/i);
  });

  it("splits a single compiled multi-resume PDF packet into individual candidate segments", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);

    const candidates = [
      [
        "Aarav Kulkarni",
        "aarav.k@example.com | Bengaluru",
        "Senior Full-Stack Engineer with 5 years of experience in TypeScript, React, Next.js, Node.js, and PostgreSQL.",
      ],
      [
        "Meera Iyer",
        "meera.iyer@example.com | Mumbai",
        "Backend Engineer with 4 years of experience in Python, FastAPI, Docker, Kubernetes, and AWS cloud infrastructure.",
      ],
      [
        "Kabir Verma",
        "kabir.v@example.com | Remote",
        "Frontend Developer with 3 years of experience in React, JavaScript, Tailwind CSS, Figma, and Playwright testing.",
      ],
    ];

    for (const lines of candidates) {
      const page = doc.addPage([595, 842]);
      let y = 780;
      for (const line of lines) {
        page.drawText(line, { x: 48, y, size: 11, font });
        y -= 20;
      }
    }

    const packetBuffer = Buffer.from(await doc.save());
    const segments = await extractResumeSegments(packetBuffer, "25_candidates_packet.pdf");

    expect(segments).toHaveLength(3);
    expect(segments[0].text).toContain("Aarav Kulkarni");
    expect(segments[1].text).toContain("Meera Iyer");
    expect(segments[2].text).toContain("Kabir Verma");
    expect(new Set(segments.map((s) => s.fileHash)).size).toBe(3);
  });

  it("splits continuous multi-resume text (such as a compiled DOCX) into separate resumes", () => {
    const compiled = [
      "Ishaan Malhotra",
      "ishaan@example.com",
      "Senior Full-Stack Engineer with 6 years in TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, and AWS.",
      "Built multi-tenant SaaS analytics dashboards and CI/CD pipelines.",
      "Tanya Bose",
      "tanya@example.com",
      "AI Product Engineer with 4 years in Python, Next.js, Supabase, PostgreSQL, LLMs, and RAG evaluation workflows.",
      "Shipped production RAG pipelines and structured document parsers.",
    ].join("\n");

    const segments = splitMultiResumeText(compiled);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toContain("Ishaan Malhotra");
    expect(segments[1]).toContain("Tanya Bose");
  });

  it("extracts numbered candidate names (01. Aarav Mehta) and skips cover/appendix pages", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);

    const pages = [
      [
        "25 Synthetic Resumes - Python Developer Screening Test Pack",
        "Purpose: Fictional sample data for testing resume parsing.",
        "Target role: Python Developer | Suggested core skills: Python, SQL, REST APIs.",
      ],
      [
        "01. Aarav Mehta",
        "Python Developer | 2.5 years",
        "Pune, India | aarav.mehta@example.com | +91-9876510001",
        "Professional Summary",
        "Backend developer building REST APIs with Python, Django, PostgreSQL, and Docker.",
      ],
      [
        "02. Diya Nair",
        "Graduate / Entry-level",
        "Kochi, India | diya.nair@example.com | +91-9876510002",
        "Professional Summary",
        "Recent graduate building Flask task tracker with SQLite, MySQL, HTML, and Git.",
      ],
      [
        "Suggested Test Coverage",
        "Use these samples to test strong matches, freshers, and edge cases.",
      ],
    ];

    for (const lines of pages) {
      const page = doc.addPage([595, 842]);
      let y = 780;
      for (const line of lines) {
        page.drawText(line, { x: 48, y, size: 11, font });
        y -= 20;
      }
    }

    const buf = Buffer.from(await doc.save());
    const segments = await extractResumeSegments(buf, "python_pack.pdf");
    expect(segments).toHaveLength(2);

    const dummyJob: Job = {
      id: "py-job",
      title: "Python Developer",
      department: "Engineering",
      location: "Remote",
      employmentType: "Full-time",
      seniority: "Mid-Level",
      rawJd: "Python, Django, PostgreSQL, REST APIs, Docker",
      requiredSkills: ["Python", "Django", "PostgreSQL", "REST APIs", "Docker"],
      preferredSkills: [],
      minYearsExperience: 2,
      educationRequirement: null,
      status: "active",
      isDemo: false,
      createdAt: "",
      updatedAt: "",
    };

    const c1 = analyzeCandidateHeuristic(segments[0].text, segments[0].fileName, dummyJob);
    const c2 = analyzeCandidateHeuristic(segments[1].text, segments[1].fileName, dummyJob);
    expect(c1.fullName).toBe("Aarav Mehta");
    expect(c2.fullName).toBe("Diya Nair");

    // Verify section headings like "Technical Skills" are never mistaken for a candidate name
    const headlessSegment = [
      "Mumbai, India | kabir.shah@example.com | +91-9876510003",
      "Senior Python Engineer",
      "Professional Summary",
      "Designed high-throughput services with Python, FastAPI, Django, and PostgreSQL.",
      "Technical Skills",
      "Python, FastAPI, Django, PostgreSQL, Docker, Kubernetes",
    ].join("\n");
    const c3 = analyzeCandidateHeuristic(headlessSegment, "pack.docx (Resume 3/25)", dummyJob);
    expect(c3.fullName).toBe("Kabir Shah");
  });
});

describe("Dashboard Metrics & Utilities (metrics.ts, utils.ts)", () => {
  it("computes scoped metrics and neutralizes CSV formula injection", () => {
    const jobs: Job[] = [
      {
        id: "j1",
        title: "Role A",
        department: "Eng",
        location: "Remote",
        employmentType: "Full-time",
        seniority: "Senior",
        rawJd: "...",
        requiredSkills: ["TypeScript"],
        preferredSkills: [],
        minYearsExperience: 3,
        educationRequirement: null,
        status: "active",
        isDemo: false,
        createdAt: "",
        updatedAt: "",
      },
    ];
    const batches: ScreeningBatch[] = [
      {
        id: "b1",
        jobId: "j1",
        label: "Batch 1",
        totalFiles: 3,
        processedCount: 2,
        duplicateCount: 1,
        errorCount: 0,
        engineMode: "local_heuristic",
        createdAt: "",
      },
    ];
    const candidates = [
      {
        id: "c1",
        jobId: "j1",
        matchScore: 88,
        status: "shortlisted",
        matchedSkills: ["TypeScript"],
        missingSkills: [],
      },
      {
        id: "c2",
        jobId: "j2",
        matchScore: 50,
        status: "new",
        matchedSkills: [],
        missingSkills: ["TypeScript"],
      },
    ] as unknown as Candidate[];

    const scoped = computeDashboardMetrics({ jobs, candidates, batches }, "j1");
    expect(scoped.analysedCandidates).toBe(1);
    expect(scoped.shortlistedCount).toBe(1);
    expect(scoped.averageScore).toBe(88);
    expect(scoped.duplicatesPrevented).toBe(1);

    expect(scoreToTier(85)).toBe("strong_match");
    expect(scoreToTier(70)).toBe("promising");
    expect(scoreToTier(50)).toBe("review");
    expect(scoreToTier(30)).toBe("weak_match");

    expect(escapeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(escapeCsvCell("Hello, World")).toBe('"Hello, World"');
  });

  it("scores all 4-category platform catalog entries dynamically by role", () => {
    expect(PLATFORM_CATALOG.length).toBeGreaterThanOrEqual(55);
    const scored = scoreAllCatalogPlatforms({
      title: "Python Developer Intern",
      department: "Engineering",
      seniority: "Junior / Entry",
      location: "Bengaluru, India",
      rawJd: "Fresher Python internship with Django, SQL, and REST APIs in India.",
    });

    expect(scored.length).toBe(PLATFORM_CATALOG.length);
    const groups = new Set(scored.map((p) => p.group));
    expect(groups).toEqual(
      new Set([
        "India Job Portals",
        "International Platforms",
        "IT & Developer",
        "Internship & Fresher",
      ])
    );
    const topNames = scored.slice(0, 12).map((p) => p.platform);
    expect(topNames).toEqual(expect.arrayContaining(["Naukri.com", "Internshala", "Unstop"]));
  });
});
