import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseJobDescription } from "@/lib/ai/jd-parser";
import { createJobRecord, loadAllData } from "@/lib/db/store";
import type { Job } from "@/types/recruitment";

const CreateJobSchema = z.object({
  title: z.string().trim().max(120).optional(),
  department: z.string().trim().max(60).optional(),
  location: z.string().trim().max(80).optional(),
  employmentType: z.string().trim().max(40).optional(),
  rawJd: z.string().trim().min(30, "Job Description must be at least 30 characters."),
});

export async function GET() {
  const store = await loadAllData();
  return NextResponse.json({ jobs: store.jobs });
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }
    const parsed = CreateJobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid job description payload." },
        { status: 400 }
      );
    }

    const reqs = parseJobDescription(parsed.data.rawJd, {
      title: parsed.data.title,
      department: parsed.data.department,
      location: parsed.data.location,
      employmentType: parsed.data.employmentType,
    });

    const now = new Date().toISOString();
    const job: Job = {
      id: crypto.randomUUID(),
      title: reqs.title,
      department: reqs.department,
      location: reqs.location,
      employmentType: reqs.employmentType,
      seniority: reqs.seniority,
      rawJd: parsed.data.rawJd,
      requiredSkills: reqs.requiredSkills,
      preferredSkills: reqs.preferredSkills,
      minYearsExperience: reqs.minYearsExperience,
      educationRequirement: reqs.educationRequirement,
      status: "active",
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    };

    const created = await createJobRecord(job);
    return NextResponse.json({ job: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/jobs]", err);
    return NextResponse.json({ error: "Failed to create job requisition." }, { status: 500 });
  }
}
