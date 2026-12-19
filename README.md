# HireMind AI — Explainable AI HR Recruiter Platform

**HireMind AI** is a production-quality AI recruitment platform built with Next.js 15, TypeScript, Tailwind CSS v4, Recharts, `unpdf`, `mammoth`, and Supabase. It transforms flooded PDF, `.docx`, and CV image pipelines (including single compiled 25-resume packets) into ranked, evidence-backed candidate shortlists—and turns rough Job Descriptions into ready-to-publish job postings with tailored platform recommendations.

- **Live Production URL:** https://hiremindai-taupe.vercel.app
- **Demo Video (3–5 min):** [Watch HireMindAI Demo Video](https://drive.google.com/file/d/1XRbpSkdY_w3PEyamgZVd88CyWdhubviJ/view?usp=drivesdk)

---

## Pages & Capabilities

1. **Dashboard**: Hiring KPIs, Match Score Distribution bar chart, Pipeline Stage donut, Talent Pool Skill Coverage, Top Picks, Recent Screening Runs, and Day/Night mode toggle.
2. **New Job Posting**: Create a role with live, real-time JD skill, seniority, and location extraction before screening.
3. **Resume Screening**: Drag-and-drop batch upload (PDF, `.docx`, and CV images `PNG`/`JPG`/`WEBP`, up to 25 resumes), single-document multi-resume packet splitting, 1-click **Load 5 Test Resumes**, and SHA-256 duplicate detection.
4. **Candidate Results**: Search, status/tier/score filters, sorting, **Live Rubric Priority Presets** (*Balanced*, *Skills-First*, *Seniority*, *Builder / Projects*), bulk shortlist/archive, and formula-safe CSV export.
5. **Candidate Profile**: Slide-over inspection drawer with 4-pillar score breakdown, matched/missing/bonus skills, evidence-cited strengths & gaps, experience timeline, projects, suggested interview questions, **1-Click Outreach Email Drafter**, **Copy HM Brief**, and recruiter notes.
6. **Compare Finalists**: Side-by-side matrix for 2–4 finalists across sub-scores, experience, strengths, risks, and a Skill Coverage Matrix.
7. **AI Job Generator**: Clean 3-tab studio (*Post Preview*, *Edit Content*, *Where to Post*) with `+ New Blank Post`, Markdown/Plain Text copy, and delete support.
8. **Platform Advisor**: **59 recruitment platforms** across 4 categories (*India Job Portals*, *International Platforms*, *IT & Developer*, *Internship & Fresher*) ranked by fit score with priority filters and posting tips.
9. **AI Recruiter Chat** (`/api/chat`): Grounded conversational assistant for ranking, comparing, searching skills, and analyzing gaps across your live candidate pool.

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

### Verification & Testing

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
