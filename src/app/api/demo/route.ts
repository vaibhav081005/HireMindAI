import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clearAllDataStore, resetToDemoStore } from "@/lib/db/store";

const DemoActionSchema = z.object({
  action: z.enum(["load_demo", "clear_all"]),
});

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }
    const parsed = DemoActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    }
    if (parsed.data.action === "load_demo") {
      const store = await resetToDemoStore();
      return NextResponse.json({ ok: true, count: store.candidates.length });
    }
    await clearAllDataStore();
    return NextResponse.json({ ok: true, count: 0 });
  } catch (err) {
    console.error("[POST /api/demo]", err);
    return NextResponse.json({ error: "Failed to update workspace data." }, { status: 500 });
  }
}
