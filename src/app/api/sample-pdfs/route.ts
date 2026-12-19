import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts } from "pdf-lib";

export const runtime = "nodejs";

interface SampleSpec {
  fileName: string;
  lines: string[];
}

const SAMPLE_RESUMES: SampleSpec[] = [
  {
    fileName: "ishaan_malhotra_senior_fullstack.pdf",
    lines: [
      "Ishaan Malhotra",
      "ishaan.malhotra@example.com | +91 98451 22908 | Location: Bengaluru",
      "SUMMARY",
      "Senior Full-Stack Engineer with 6 years of experience building B2B SaaS products with TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, AWS, and CI/CD.",
      "EXPERIENCE",
      "Senior Software Engineer | CloudPulse | 2022 - Present",
      "- Architected multi-tenant analytics dashboard in Next.js, React, and TypeScript serving 25,000+ users.",
      "- Built REST APIs with Node.js, PostgreSQL, Redis, and OAuth 2.0 / JWT auth, cutting p95 latency by 42%.",
      "- Automated Docker builds and GitHub Actions CI/CD pipelines deployed on AWS ECS.",
      "Software Engineer | StackForge | 2020 - 2022",
      "- Shipped Playwright end-to-end test suite and Tailwind CSS component library.",
      "PROJECTS",
      "QueryLens | PostgreSQL slow-query analyzer built with Next.js, TypeScript, and Docker",
      "EDUCATION",
      "B.Tech in Computer Science, IIIT Bangalore, 2019",
    ],
  },
  {
    fileName: "tanya_bose_fullstack_ai.pdf",
    lines: [
      "Tanya Bose",
      "tanya.bose@example.com | +91 98301 77412 | Location: Remote / Kolkata",
      "Date of Birth: 1997-08-14 | Gender: Female",
      "SUMMARY",
      "Full-Stack & AI Product Engineer with 4.5 years of experience shipping Next.js, TypeScript, Supabase, PostgreSQL, and LLMs & GenAI workflows.",
      "EXPERIENCE",
      "Product Engineer | PromptFlow AI | 2022 - Present",
      "- Built RAG evaluation workspace in Next.js, TypeScript, Tailwind CSS, and Supabase.",
      "- Developed Node.js REST APIs with JWT authentication and Docker containers on Vercel and AWS.",
      "PROJECTS",
      "DocExtract | Structured PDF parser using TypeScript, Node.js, and LLMs",
      "EDUCATION",
      "B.E. in Computer Science, Jadavpur University, 2020",
    ],
  },
  {
    fileName: "kunal_desai_backend_go.pdf",
    lines: [
      "Kunal Desai",
      "kunal.desai@example.com | +91 98209 55103 | Location: Mumbai",
      "SUMMARY",
      "Backend & Infrastructure Engineer with 5 years of experience in Go, Python, PostgreSQL, Docker, Kubernetes, AWS, and CI/CD.",
      "EXPERIENCE",
      "Senior Backend Engineer | LedgerScale | 2021 - Present",
      "- Built high-throughput payment microservices in Go, PostgreSQL, and Kafka handling 18k req/min.",
      "- Managed AWS EKS Kubernetes clusters, Terraform IaC, and OAuth 2.0 service auth.",
      "EDUCATION",
      "B.Tech in Information Technology, VJTI Mumbai, 2019",
    ],
  },
  {
    fileName: "riya_patel_frontend_ui.pdf",
    lines: [
      "Riya Patel",
      "riya.patel@example.com | +91 98982 31044 | Location: Ahmedabad",
      "SUMMARY",
      "Frontend Engineer with 2.5 years of experience in React, JavaScript, TypeScript, HTML5, CSS3, Tailwind CSS, and Figma.",
      "EXPERIENCE",
      "Frontend Developer | PixelMint | 2023 - Present",
      "- Built responsive SaaS marketing and dashboard UIs using React, Next.js, and Tailwind CSS.",
      "PROJECTS",
      "UIKit Studio | Accessible React and Tailwind CSS component library",
      "EDUCATION",
      "B.Sc in Computer Applications, 2022",
    ],
  },
];

async function renderPdfBase64(lines: string[]): Promise<string> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let y = 790;
  for (const line of lines) {
    page.drawText(line, { x: 48, y, size: 10.5, font });
    y -= 18;
  }
  const bytes = await doc.save();
  return Buffer.from(bytes).toString("base64");
}

export async function GET() {
  const rendered = await Promise.all(
    SAMPLE_RESUMES.map(async (spec) => ({
      fileName: spec.fileName,
      base64: await renderPdfBase64(spec.lines),
    }))
  );

  // Include 1 exact duplicate copy so judges can watch SHA-256 deduplication live
  const files = [
    ...rendered,
    {
      fileName: "ishaan_malhotra_duplicate_copy.pdf",
      base64: rendered[0].base64,
    },
  ];

  return NextResponse.json({ files });
}
