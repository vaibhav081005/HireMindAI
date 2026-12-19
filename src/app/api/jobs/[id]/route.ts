import { NextRequest, NextResponse } from "next/server";
import { deleteJobRecord } from "@/lib/db/store";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ok = await deleteJobRecord(id);
    if (!ok) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("[DELETE /api/jobs/[id]]", err);
    return NextResponse.json({ error: "Failed to delete job." }, { status: 500 });
  }
}
