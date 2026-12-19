import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteCandidateRecord,
  loadAllData,
  updateCandidateRecord,
} from "@/lib/db/store";

const PatchSchema = z.object({
  status: z.enum(["new", "shortlisted", "maybe", "archived"]).optional(),
  recruiterNotes: z.string().max(4000).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = await loadAllData();
  const candidate = store.candidates.find((c) => c.id === id);
  if (!candidate) {
    return NextResponse.json({ error: "Candidate not found." }, { status: 404 });
  }
  const job = store.jobs.find((j) => j.id === candidate.jobId) || null;
  return NextResponse.json({ candidate, job });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = PatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const updated = await updateCandidateRecord(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Candidate not found." }, { status: 404 });
    }
    return NextResponse.json({ candidate: updated });
  } catch (err) {
    console.error("[PATCH /api/candidates/[id]]", err);
    return NextResponse.json({ error: "Failed to update candidate." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ok = await deleteCandidateRecord(id);
  if (!ok) {
    return NextResponse.json({ error: "Candidate not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, id });
}
