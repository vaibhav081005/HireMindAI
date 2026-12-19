import type { SystemStatus } from "@/types/recruitment";

export function getServerConfig() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const openaiKey = process.env.OPENAI_API_KEY?.trim() || "";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  const supabaseKey = supabaseServiceKey || supabaseAnonKey;

  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const openaiModel = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const storageBucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "resumes";

  const hasGemini = geminiKey.length > 10;
  const hasOpenai = openaiKey.length > 10;
  const hasSupabase = supabaseUrl.startsWith("http") && supabaseKey.length > 20;

  return {
    geminiKey: hasGemini ? geminiKey : null,
    geminiModel,
    openaiKey: hasOpenai ? openaiKey : null,
    openaiModel,
    supabaseUrl: hasSupabase ? supabaseUrl : null,
    supabaseKey: hasSupabase ? supabaseKey : null,
    storageBucket,
    aiMode: hasGemini ? "gemini" : hasOpenai ? "openai" : "local_heuristic",
    storageMode: hasSupabase ? "supabase" : "local_file",
  } as const;
}

export function buildSystemStatus(hasDemoData: boolean): SystemStatus {
  const cfg = getServerConfig();
  return {
    aiMode: cfg.aiMode,
    aiProviderLabel:
      cfg.aiMode === "gemini"
        ? "Google Gemini AI"
        : cfg.aiMode === "openai"
          ? "OpenAI"
          : "Local Heuristic Engine (No LLM Key)",
    aiModel:
      cfg.aiMode === "gemini"
        ? cfg.geminiModel
        : cfg.aiMode === "openai"
          ? cfg.openaiModel
          : "Deterministic NLP Scorer v1",
    storageMode: cfg.storageMode,
    storageLabel:
      cfg.storageMode === "supabase"
        ? "Supabase Postgres + Storage"
        : "Local File Store (.data/hiremind-store.json)",
    hasDemoData,
    configuredKeys: {
      gemini: Boolean(cfg.geminiKey),
      openai: Boolean(cfg.openaiKey),
      supabaseUrl: Boolean(cfg.supabaseUrl),
      supabaseKey: Boolean(cfg.supabaseKey),
    },
  };
}
