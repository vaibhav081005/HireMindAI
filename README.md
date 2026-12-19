# HireMind AI — Explainable AI HR Recruiter Platform

**HireMind AI** is a production-quality AI recruitment platform built with Next.js 15, TypeScript, Tailwind CSS v4, Recharts, `unpdf`, and Supabase. It transforms flooded PDF resume pipelines into ranked, evidence-backed candidate shortlists—and turns rough Job Descriptions into ready-to-publish job postings with tailored platform recommendations.

**Live Production URL:** https://hiremindai-taupe.vercel.app

---

## Pages & Capabilities

1. **Dashboard**: Hiring KPIs, Match Score Distribution bar chart, Pipeline Stage donut, Talent Pool Skill Coverage, Top Picks, and Recent Screening Runs.
2. **New Hiring Project**: Create a role with live, real-time JD skill, seniority, and location extraction before screening.
3. **Resume Screening**: Drag-and-drop batch upload (up to 25 PDFs), 1-click **Load 5 Test Resumes**, SHA-256 duplicate detection, and corrupt/image-only PDF handling.
4. **Candidate Results**: Search, status/tier/score filters, sorting, **Live Rubric Priority Presets** (*Balanced*, *Skills-First*, *Seniority*, *Builder / Projects*), bulk shortlist/archive, and CSV export.
5. **Candidate Profile**: Slide-over inspection drawer with 4-pillar score breakdown, matched/missing/bonus skills, evidence-cited strengths & gaps, experience timeline, projects, suggested interview questions, **1-Click Outreach Email Drafter**, **Copy HM Brief**, and recruiter notes.
6. **Candidate Comparison**: Side-by-side matrix for 2–4 finalists across sub-scores, experience, strengths, risks, and a Skill Coverage Matrix.
7. **AI Job Generator**: Clean 3-tab studio (*Post Preview*, *Edit Content*, *Where to Post*) with `+ New Blank Post`, Markdown/Plain Text copy, and delete support.
8. **Platform Advisor**: Dedicated recruitment channel recommendations ranked by fit score with priority filters (*Must Post*, *Recommended*, *Optional*) and posting tips.
9. **AI Recruiter Chat** (`/api/chat`): Grounded conversational assistant for ranking, comparing, searching skills, and analyzing gaps across your live candidate pool.
10. **System & Guardrails** + **Light / Dark Mode** + **Collapsible Sidebar**: Live AI/Supabase status, bias-mitigation commitments, and workspace data controls.

---

## Responsible AI & Fairness Guardrails

- **Protected Attribute Redaction (`src/lib/ai/fairness.ts`)**: Strips explicit DOB/age, gender, religion, caste, disability, marital status, nationality, family info, and government IDs prior to scoring.
- **No Fabricated Information**: Missing fields remain `Not specified` and every strength/concern cites direct resume evidence.
- **Human-in-the-Loop**: All 0–100 scores are explicitly framed as recommendations for human review.

---

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables (`.env.example`)
- **AI Provider (optional)**: `GEMINI_API_KEY` or `OPENAI_API_KEY` (falls back to deterministic NLP scorer when unset).
- **Supabase (optional locally, recommended for Vercel)**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=resumes` (`supabase/schema.sql`).
