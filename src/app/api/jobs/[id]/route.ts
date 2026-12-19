import { NextRequest, NextResponse } from "next/server";
import { deleteJobRecord } from "@/lib/db/store";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ok = await deleteJobRecord(id);
  if (!ok) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, id });
}
