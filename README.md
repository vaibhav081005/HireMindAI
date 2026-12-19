# HireMind AI — Explainable AI HR Recruiter Agent

**HireMind AI** is a full-stack AI recruitment platform that turns flooded PDF resume pipelines into ranked, evidence-backed candidate shortlists—and transforms rough Job Descriptions into ready-to-publish job postings with tailored platform recommendations.

---

## Key Capabilities

### 1. Batch PDF Resume Screening (`Batch Screening`)
- **Multi-PDF Upload**: Drag & drop up to 25 PDF resumes per batch against an existing role or a newly pasted Job Description (or click **Load 5 Sample PDFs** to generate and test real PDF resumes in one click).
- **SHA-256 Deduplication & Error Handling**: Automatically skips duplicate resumes within the same requisition and cleanly flags non-PDF, corrupt, encrypted, or image-only PDFs.
- **Bias-Mitigated, Evidence-Grounded Scoring (0–100)**:
  - Redacts sensitive personal attributes (DOB/age, gender, nationality, marital status, religion/caste, disability, family info, gov IDs) prior to evaluation.
  - Weighted rubric across **Required Skills (35%)**, **Relevant Experience & Impact (30%)**, **Projects & Technical Depth (20%)**, and **Education & Domain Fit (15%)**.
  - Every strength and concern cites direct evidence from the extracted resume text—never fabricating missing fields.
  - Every score is explicitly framed as an **AI Recommendation for Human Review**.

### 2. Recruiter Dashboard, Live Rubric Tuning & Comparison
- **Executive Overview**: KPIs, Match Score Distribution chart, Pipeline Stage breakdown, Talent Pool Skill Coverage bars, Top Recommended Picks, and Recent Screening Runs.
- **Candidates Pipeline**: Instant search, status/tier/score filters, **Live Rubric Priority Presets** (*Balanced*, *Skills-First*, *Seniority*, *Builder / Projects*) that re-rank candidates in real time, and **CSV Export**.
- **Deep-Dive Candidate Drawer**: Weighted score breakdown, matched/missing/bonus skills, cited strengths & gaps, experience timeline, projects, suggested interview questions, **1-Click Outreach Email Drafter** (Interview Invite / Keep in Touch), and persistent recruiter notes.
- **Side-by-Side Comparison**: Compare 2–4 finalists across rubric sub-scores, experience, strengths, risks, and a full skill-coverage matrix.

### 3. AI Job Post Studio (`Job Post Studio`)
- Converts any raw JD or role brief into an editable, inclusive, ready-to-publish posting with Plain Text & Markdown copy.
- Recommends tailored publishing channels (LinkedIn Jobs, Indeed, Wellfound, Naukri.com, Dribbble/Kaggle/YC, Glassdoor) ranked by fit score with rationale and posting tips.

---

## Architecture

```
Next.js 15 App Router (TypeScript + Tailwind CSS + Recharts)
 ├── /api/overview           -> Dashboard metrics, jobs, candidates, system status
 ├── /api/screen             -> Concurrent PDF extraction (unpdf) + fairness redaction + AI/heuristic scoring
 ├── /api/sample-pdfs        -> On-demand real PDF resume batch generator (pdf-lib)
 ├── /api/candidates/[id]    -> Shortlist status, recruiter notes, delete
 ├── /api/job-posts          -> AI Job Post + publishing platform recommendations
 ├── /api/export             -> CSV pipeline export
 └── Dual Persistence & AI:
      ├── AI: Gemini (GEMINI_API_KEY) -> OpenAI (OPENAI_API_KEY) -> Local Heuristic NLP Engine
      └── DB/Storage: Supabase Postgres + Storage (supabase/schema.sql) -> Local JSON Store (.data/)
```

---

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional: Enable Live LLM & Supabase Cloud Persistence
Copy `.env.example` to `.env.local` and configure:
- **AI Provider**: `GEMINI_API_KEY` (recommended) or `OPENAI_API_KEY`
- **Supabase**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and run `supabase/schema.sql` in your Supabase SQL Editor.

Without external keys, HireMind AI runs its built-in deterministic NLP scorer and local file persistence so every upload and workflow works immediately out of the box.
