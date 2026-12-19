import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadAllData } from "@/lib/db/store";
import { getServerConfig } from "@/lib/env";
import type { Candidate, Job } from "@/types/recruitment";

const ChatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  jobId: z.string().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .max(12)
    .optional(),
});

function buildWorkspaceContext(jobs: Job[], candidates: Candidate[]) {
  const jobMap = new Map(jobs.map((j) => [j.id, j.title]));
  const topCandidates = [...candidates]
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 20)
    .map((c) => ({
      id: c.id,
      name: c.fullName,
      role: jobMap.get(c.jobId) || "Open Role",
      score: c.matchScore,
      tier: c.recommendationTier,
      status: c.status,
      yearsExperience: c.yearsExperience,
      currentRole: c.currentRole,
      location: c.location,
      matchedSkills: c.matchedSkills,
      missingSkills: c.missingSkills,
      topStrength: c.strengths[0]?.point || null,
      topConcern: c.concerns[0]?.point || null,
    }));

  return {
    totalJobs: jobs.length,
    jobs: jobs.map((j) => ({
      id: j.id,
      title: j.title,
      location: j.location,
      seniority: j.seniority,
      requiredSkills: j.requiredSkills,
    })),
    totalCandidates: candidates.length,
    shortlistedCount: candidates.filter((c) => c.status === "shortlisted").length,
    candidates: topCandidates,
  };
}

function answerLocally(
  query: string,
  jobs: Job[],
  candidates: Candidate[]
): { reply: string; referencedCandidateIds: string[] } {
  const q = query.toLowerCase();
  const sorted = [...candidates].sort((a, b) => b.matchScore - a.matchScore);
  const jobMap = new Map(jobs.map((j) => [j.id, j.title]));

  if (sorted.length === 0) {
    return {
      reply:
        "There are currently no screened candidates in this workspace. Head to **Resume Screening** to upload PDF resumes (or load the 5 test resumes), and I can rank, compare, and answer questions about them.",
      referencedCandidateIds: [],
    };
  }

  // 1. Shortlisted / pipeline summary
  if (/\b(shortlist|shortlisted|pipeline|status|summary|overview)\b/.test(q)) {
    const shortlisted = sorted.filter((c) => c.status === "shortlisted");
    const maybe = sorted.filter((c) => c.status === "maybe");
    const lines = [
      `Here is your current pipeline summary across **${sorted.length} analysed candidate${sorted.length === 1 ? "" : "s"}**:`,
      `- **Shortlisted (${shortlisted.length}):** ${shortlisted.length > 0 ? shortlisted.map((c) => `${c.fullName} (${c.matchScore}/100)`).join(", ") : "None yet"}`,
      `- **Under Review (${maybe.length}):** ${maybe.length > 0 ? maybe.map((c) => `${c.fullName} (${c.matchScore}/100)`).join(", ") : "None"}`,
      `- **Top Overall Pick:** ${sorted[0].fullName} (${sorted[0].matchScore}/100 for ${jobMap.get(sorted[0].jobId) || "Open Role"})`,
    ];
    return {
      reply: lines.join("\n"),
      referencedCandidateIds: (shortlisted.length > 0 ? shortlisted : sorted.slice(0, 3)).map((c) => c.id),
    };
  }

  // 2. Compare two or more named candidates
  const mentioned = sorted.filter((c) =>
    q.includes(c.fullName.toLowerCase()) ||
    q.includes(c.fullName.split(" ")[0].toLowerCase())
  );
  if (/\b(compare|vs|versus|difference|better)\b/.test(q) || mentioned.length >= 2) {
    const pair = mentioned.length >= 2 ? mentioned.slice(0, 3) : sorted.slice(0, 2);
    const lines = [
      `Comparison of **${pair.map((c) => c.fullName).join(" vs ")}** (based strictly on extracted resume evidence):`,
      ...pair.map(
        (c) =>
          `- **${c.fullName}** — **${c.matchScore}/100** (${c.yearsExperience ?? "N/A"} yrs) · Skills: ${c.scoreBreakdown.skills.score}, Exp: ${c.scoreBreakdown.experience.score}, Projects: ${c.scoreBreakdown.projects.score}. Strengths: ${c.strengths[0]?.point || "Solid match"}. ${c.missingSkills.length > 0 ? `Missing: ${c.missingSkills.slice(0, 3).join(", ")}.` : "No missing required skills."}`
      ),
      `\n*Recommendation:* ${pair[0].fullName} leads on weighted match score; review both profiles in **Candidate Comparison** for final human decision.`,
    ];
    return {
      reply: lines.join("\n"),
      referencedCandidateIds: pair.map((c) => c.id),
    };
  }

  // 3. Skill gap analysis
  if (/\b(gap|gaps|missing|weakness|lack)\b/.test(q)) {
    const gapCounts = new Map<string, number>();
    for (const c of sorted) {
      for (const s of c.missingSkills) {
        gapCounts.set(s, (gapCounts.get(s) || 0) + 1);
      }
    }
    const topGaps = Array.from(gapCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    if (topGaps.length === 0) {
      return {
        reply: "Your current candidate pool has full coverage on the required skills with no recurring skill gaps.",
        referencedCandidateIds: sorted.slice(0, 2).map((c) => c.id),
      };
    }
    return {
      reply: [
        "Most common missing skills across your current applicant pool:",
        ...topGaps.map(
          ([skill, count]) =>
            `- **${skill}**: missing in ${count} of ${sorted.length} candidate${sorted.length === 1 ? "" : "s"}`
        ),
        "\nConsider screening specifically for these skills or adjusting nice-to-have vs required priorities.",
      ].join("\n"),
      referencedCandidateIds: [],
    };
  }

  // 4. Skill search (check if query mentions any skills in the candidate pool)
  const allSkills = Array.from(
    new Set(sorted.flatMap((c) => [...c.skills, ...c.matchedSkills]))
  );
  const matchedQuerySkills = allSkills.filter((s) =>
    q.includes(s.toLowerCase())
  );
  if (matchedQuerySkills.length > 0) {
    const hits = sorted.filter((c) =>
      matchedQuerySkills.every((req) =>
        [...c.skills, ...c.matchedSkills].some(
          (cs) => cs.toLowerCase() === req.toLowerCase()
        )
      )
    );
    if (hits.length === 0) {
      return {
        reply: `No candidates in the current filter have all of: **${matchedQuerySkills.join(", ")}**.`,
        referencedCandidateIds: [],
      };
    }
    return {
      reply: [
        `Found **${hits.length}** candidate${hits.length === 1 ? "" : "s"} with **${matchedQuerySkills.join(", ")}**:`,
        ...hits.slice(0, 5).map(
          (c, i) =>
            `${i + 1}. **${c.fullName}** (${c.matchScore}/100) — ${c.currentRole || c.headline}`
        ),
      ].join("\n"),
      referencedCandidateIds: hits.slice(0, 5).map((c) => c.id),
    };
  }

  // 5. Single candidate deep-dive or interview questions
  if (mentioned.length === 1) {
    const c = mentioned[0];
    return {
      reply: [
        `**${c.fullName}** — **${c.matchScore}/100** (${jobMap.get(c.jobId) || "Open Role"})`,
        `- **Experience:** ${c.yearsExperience ?? "Not specified"} yrs · ${c.currentRole || c.headline}`,
        `- **Strengths:** ${c.strengths.slice(0, 2).map((s) => s.point).join("; ") || "See profile"}`,
        `- **Gaps to verify:** ${c.missingSkills.length > 0 ? c.missingSkills.join(", ") : "None flagged"}`,
        c.interviewQuestions[0]
          ? `- **Suggested interview question:** "${c.interviewQuestions[0]}"`
          : "",
      ]
        .filter(Boolean)
        .join("\n"),
      referencedCandidateIds: [c.id],
    };
  }

  // 6. Default: top candidates recommendation
  const top = sorted.slice(0, 4);
  return {
    reply: [
      `Top **${top.length}** recommended candidates right now (human review required):`,
      ...top.map(
        (c, idx) =>
          `${idx + 1}. **${c.fullName}** — **${c.matchScore}/100** (${jobMap.get(c.jobId) || "Role"}) · ${c.strengths[0]?.point || c.headline}`
      ),
      "\nYou can ask me to *compare any two candidates*, *find candidates with specific skills*, *summarize skill gaps*, or *suggest interview questions*.",
    ].join("\n"),
    referencedCandidateIds: top.map((c) => c.id),
  };
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }
    const parsed = ChatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid question for the AI Recruiter." },
        { status: 400 }
      );
    }

    const store = await loadAllData();
    const scopedCandidates =
      parsed.data.jobId && parsed.data.jobId !== "__all__"
        ? store.candidates.filter((c) => c.jobId === parsed.data.jobId)
        : store.candidates;

    const cfg = getServerConfig();
    const context = buildWorkspaceContext(store.jobs, scopedCandidates);

    if (cfg.geminiKey || cfg.openaiKey) {
      try {
        const sysPrompt = `You are HireMind AI Recruiter Copilot. Answer the recruiter's question concisely using ONLY the structured candidate and job data provided below.
RULES:
- Never fabricate candidate skills, experience, or scores not present in the context.
- Never reference protected personal attributes.
- Always treat scores as recommendations for human review.
- Keep responses crisp with bullet points and cite exact match scores.`;

        const userMsg = `WORKSPACE CONTEXT:\n${JSON.stringify(context)}\n\nRECRUITER QUESTION: ${parsed.data.message}`;

        if (cfg.geminiKey) {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.geminiModel)}:generateContent`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": cfg.geminiKey,
              },
              signal: AbortSignal.timeout(25_000),
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: sysPrompt }] },
                contents: [
                  ...(parsed.data.history || []).slice(-6).map((m) => ({
                    role: m.role === "assistant" ? "model" : "user",
                    parts: [{ text: m.content }],
                  })),
                  { role: "user", parts: [{ text: userMsg }] },
                ],
                generationConfig: { temperature: 0.3 },
              }),
            }
          );
          if (res.ok) {
            const data = (await res.json()) as {
              candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
            };
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              const mentionedIds = scopedCandidates
                .filter((c) => text.toLowerCase().includes(c.fullName.toLowerCase()))
                .slice(0, 4)
                .map((c) => c.id);
              return NextResponse.json({
                reply: text,
                referencedCandidateIds: mentionedIds,
                engineMode: "gemini",
              });
            }
          }
        } else if (cfg.openaiKey) {
          const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${cfg.openaiKey}`,
            },
            signal: AbortSignal.timeout(25_000),
            body: JSON.stringify({
              model: cfg.openaiModel,
              temperature: 0.3,
              messages: [
                { role: "system", content: sysPrompt },
                ...(parsed.data.history || []).slice(-6),
                { role: "user", content: userMsg },
              ],
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              choices?: Array<{ message?: { content?: string } }>;
            };
            const text = data.choices?.[0]?.message?.content;
            if (text) {
              const mentionedIds = scopedCandidates
                .filter((c) => text.toLowerCase().includes(c.fullName.toLowerCase()))
                .slice(0, 4)
                .map((c) => c.id);
              return NextResponse.json({
                reply: text,
                referencedCandidateIds: mentionedIds,
                engineMode: "openai",
              });
            }
          }
        }
      } catch (err) {
        console.warn("[POST /api/chat] LLM fallback to local workspace engine:", err);
      }
    }

    const local = answerLocally(parsed.data.message, store.jobs, scopedCandidates);
    return NextResponse.json({
      ...local,
      engineMode: "local_heuristic",
    });
  } catch (err) {
    console.error("[POST /api/chat]", err);
    return NextResponse.json(
      { error: "Failed to process recruiter chat message." },
      { status: 500 }
    );
  }
}
