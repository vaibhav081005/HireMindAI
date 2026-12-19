# Changelog

## 2026-12-19 — Full Engineering Audit, Hardening & Test Suite

### Fixed
- **JD Parser (`src/lib/ai/jd-parser.ts`)**: Added word boundaries to the education requirement regex so substrings inside city names (e.g., `"Be"` inside `"Bengaluru"`) are no longer misclassified as a `B.E.` degree.
- **ESLint & React Hooks (`eslint.config.mjs`, `CandidateDrawer.tsx`, `HireMindApp.tsx`, `CandidatesView.tsx`, `ScreeningView.tsx`, `JobPostStudioView.tsx`)**: Configured ESLint 9 flat config for Next.js 15 and refactored 6 `react-hooks/set-state-in-effect` patterns to use derived state, `useSyncExternalStore`, and key-based remounting.
- **Dark Mode Contrast (`SettingsView.tsx`, `CandidateDrawer.tsx`, `JobPostStudioView.tsx`)**: Added `dark:` background and text tokens to badges, code blocks, action buttons, and certification cards.
- **AI Recruiter Chat (`src/app/api/chat/route.ts`)**: Forwarded multi-turn conversation history to Gemini (`contents`) to match OpenAI behavior, and returned `400` on malformed JSON bodies.
- **API Route Validation & Error Handling (`src/app/api/**`)**: Added `400` malformed-JSON handling and `try/catch` 500 guards across job, candidate, demo, and job-post endpoints; added early 10 MB file-size check in `/api/screen` before buffering uploads.
- **CSV Export Security (`src/lib/utils.ts`)**: Neutralized spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR) in `escapeCsvCell`.
- **LLM Resilience (`src/lib/ai/llm-providers.ts`)**: Added single-retry backoff on transient `429` / `503` provider responses.
- **Supabase Store (`src/lib/db/store.ts`, `supabase/schema.sql`)**: Added error logging on `resetToDemoStore` / `clearAllDataStore` and documented RLS posture in `schema.sql`.

### Added
- **Automated Test Suite (`vitest.config.ts`, `src/lib/__tests__/hiremind.test.ts`)**: Added unit and integration tests covering fairness redaction, JD parsing, heuristic resume scoring, job post generation, PDF text extraction & SHA-256 hashing, dashboard metrics, and CSV escaping.
