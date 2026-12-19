import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteJobPostingRecord, updateJobPostingRecord } from "@/lib/db/store";

const PatchPostingSchema = z.object({
  title: z.string().min(1).optional(),
  tagline: z.string().optional(),
  aboutRole: z.string().optional(),
  responsibilities: z.array(z.string()).optional(),
  requirements: z.array(z.string()).optional(),
  niceToHave: z.array(z.string()).optional(),
  experienceRange: z.string().optional(),
  skills: z.array(z.string()).optional(),
  compensationNote: z.string().optional(),
  location: z.string().optional(),
  employmentType: z.string().optional(),
  benefits: z.array(z.string()).optional(),
  applicationCta: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }
    const parsed = PatchPostingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid job posting fields." },
        { status: 400 }
      );
    }
    const updated = await updateJobPostingRecord(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Job posting not found." }, { status: 404 });
    }
    return NextResponse.json({ jobPosting: updated });
  } catch (err) {
    console.error("[PATCH /api/job-posts/[id]]", err);
    return NextResponse.json(
      { error: "Failed to save job posting changes." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ok = await deleteJobPostingRecord(id);
    if (!ok) {
      return NextResponse.json({ error: "Job posting not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("[DELETE /api/job-posts/[id]]", err);
    return NextResponse.json({ error: "Failed to delete job posting." }, { status: 500 });
  }
}
