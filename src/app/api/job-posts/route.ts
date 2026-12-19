import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateJobPosting } from "@/lib/ai/job-post-generator";
import { loadAllData, saveJobPostingRecord } from "@/lib/db/store";

const GenerateSchema = z.object({
  rawJd: z.string().trim().min(20, "Please provide a Job Description or basic role details (at least 20 characters)."),
  jobId: z.string().nullable().optional(),
  companyName: z.string().trim().max(100).optional(),
  title: z.string().trim().max(120).optional(),
  location: z.string().trim().max(80).optional(),
  employmentType: z.string().trim().max(40).optional(),
  compensationRange: z.string().trim().max(80).optional(),
  tone: z.enum(["professional", "startup", "executive", "inclusive"]).optional(),
});

export async function GET() {
  const store = await loadAllData();
  return NextResponse.json({ jobPostings: store.jobPostings });
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }
    const parsed = GenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input for job post generation." },
        { status: 400 }
      );
    }

    const posting = await generateJobPosting(parsed.data);
    await saveJobPostingRecord(posting);
    return NextResponse.json({ jobPosting: posting }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/job-posts]", err);
    return NextResponse.json(
      { error: "Failed to generate job posting." },
      { status: 500 }
    );
  }
}
