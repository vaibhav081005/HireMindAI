"use client";

import { useRef, useState } from "react";
import {
  Send,
  Sparkles,
  Bot,
  User,
  Loader2,
  ShieldCheck,
  ArrowUpRight,
  Trash2,
} from "lucide-react";
import type { Candidate, SystemStatus } from "@/types/recruitment";
import { cn, getEngineLabel } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  referencedCandidateIds?: string[];
  engineMode?: string;
}

interface RecruiterChatViewProps {
  candidates: Candidate[];
  selectedJobId: string;
  system: SystemStatus | null;
  onSelectCandidate: (c: Candidate) => void;
}

const STARTER_PROMPTS = [
  "Who are the top 3 candidates right now?",
  "Compare our top 2 candidates",
  "What skill gaps exist across this pool?",
  "Summarize our shortlisted candidates",
];

export function RecruiterChatView({
  candidates,
  selectedJobId,
  system,
  onSelectCandidate,
}: RecruiterChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I am **HireMind AI Recruiter Copilot**. Ask me to rank candidates, compare finalists, identify skill gaps, search for specific skills (e.g., PostgreSQL, Docker, Next.js), or suggest screening questions—grounded strictly in your analysed resumes.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const candidateMap = new Map(candidates.map((c) => [c.id, c]));

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content,
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textToSend) setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          jobId: selectedJobId,
          history: nextMessages
            .filter((m) => m.id !== "welcome")
            .slice(-8)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Chat request failed.");

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply,
          referencedCandidateIds: data.referencedCandidateIds || [],
          engineMode: data.engineMode,
        },
      ]);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? `Error: ${err.message}`
              : "Sorry, I could not process that request.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in-up max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            AI Recruiter Chat
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Query your candidate pipeline in plain English—every answer is grounded in extracted resume data.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-600 dark:text-zinc-300">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            {system ? system.aiProviderLabel : "Ready"}
          </span>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => setMessages([messages[0]])}
              className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              title="Clear chat"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Chat Container */}
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col h-[calc(100vh-250px)] min-h-[460px] overflow-hidden">
        {/* Starter Chips */}
        <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex flex-wrap items-center gap-1.5">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(prompt)}
              className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "flex items-start gap-3",
                m.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              {m.role === "assistant" && (
                <div className="h-8 w-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={cn(
                  "max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-2.5",
                  m.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-zinc-100/80 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-100 border border-zinc-200/60 dark:border-zinc-700/60"
                )}
              >
                <div className="whitespace-pre-wrap">
                  {m.content.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
                    part.startsWith("**") && part.endsWith("**") ? (
                      <strong key={i} className="font-semibold">
                        {part.slice(2, -2)}
                      </strong>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )}
                </div>

                {m.referencedCandidateIds && m.referencedCandidateIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-zinc-200/70 dark:border-zinc-700/70">
                    {m.referencedCandidateIds.map((id) => {
                      const cand = candidateMap.get(id);
                      if (!cand) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onSelectCandidate(cand)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 cursor-pointer"
                        >
                          {cand.fullName} ({cand.matchScore})
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {m.engineMode && (
                  <p className="text-[10px] font-mono text-zinc-400">
                    {getEngineLabel(m.engineMode as never)}
                  </p>
                )}
              </div>

              {m.role === "user" && (
                <div className="h-8 w-8 rounded-xl bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl px-4 py-3 bg-zinc-100 dark:bg-zinc-800 text-xs text-zinc-500 flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                Analyzing pipeline data...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3.5 border-t border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center gap-2.5"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about top candidates, compare profiles, search skills, or draft questions..."
            className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-4 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </form>
      </div>

      <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 px-1">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
        <span>
          Grounded exclusively in extracted candidate records; protected attributes are excluded and final decisions require human review.
        </span>
      </div>
    </div>
  );
}
