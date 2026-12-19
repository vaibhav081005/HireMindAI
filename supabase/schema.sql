-- HireMind AI — Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor to enable persistent database + storage.

create extension if not exists "pgcrypto";

-- Jobs / Requisitions
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department text,
  location text,
  employment_type text default 'Full-time',
  seniority text,
  raw_jd text not null,
  required_skills text[] default '{}',
  preferred_skills text[] default '{}',
  min_years_experience numeric,
  education_requirement text,
  status text default 'active' check (status in ('active', 'paused', 'closed')),
  is_demo boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Screening Batches
create table if not exists public.screening_batches (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  label text not null,
  total_files integer not null default 0,
  processed_count integer not null default 0,
  duplicate_count integer not null default 0,
  error_count integer not null default 0,
  engine_mode text not null,
  created_at timestamptz default now()
);

-- Candidates & Explainable Screening Results
create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  batch_id uuid references public.screening_batches(id) on delete set null,
  file_name text not null,
  file_hash text not null,
  storage_path text,
  raw_text text not null,
  sanitized_text text not null,
  full_name text not null,
  email text,
  phone text,
  location text,
  candidate_role text,
  years_experience numeric,
  headline text,
  summary text,
  skills text[] default '{}',
  matched_skills text[] default '{}',
  missing_skills text[] default '{}',
  bonus_skills text[] default '{}',
  experience jsonb default '[]'::jsonb,
  education jsonb default '[]'::jsonb,
  projects jsonb default '[]'::jsonb,
  certifications text[] default '{}',
  match_score integer not null check (match_score >= 0 and match_score <= 100),
  score_breakdown jsonb not null,
  strengths jsonb default '[]'::jsonb,
  concerns jsonb default '[]'::jsonb,
  recommendation_tier text not null check (recommendation_tier in ('strong_match', 'promising', 'review', 'weak_match')),
  recommendation_summary text not null,
  interview_questions text[] default '{}',
  fairness_check jsonb not null,
  engine_mode text not null,
  is_demo boolean default false,
  status text not null default 'new' check (status in ('new', 'shortlisted', 'maybe', 'archived')),
  recruiter_notes text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (job_id, file_hash)
);

-- Generated Job Postings
create table if not exists public.job_postings (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete set null,
  source_jd text not null,
  title text not null,
  tagline text,
  about_role text not null,
  responsibilities text[] default '{}',
  requirements text[] default '{}',
  nice_to_have text[] default '{}',
  experience_range text,
  skills text[] default '{}',
  compensation_note text,
  location text,
  employment_type text,
  benefits text[] default '{}',
  application_cta text,
  recommended_platforms jsonb default '[]'::jsonb,
  seo_keywords text[] default '{}',
  engine_mode text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Indexes for dashboard speed
create index if not exists idx_candidates_job_score on public.candidates (job_id, match_score desc);
create index if not exists idx_candidates_status on public.candidates (status);
create index if not exists idx_candidates_hash on public.candidates (file_hash);

-- Storage bucket for uploaded PDF resumes (private bucket recommended)
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

-- Security Note:
-- HireMind AI performs all Supabase queries exclusively from server-side Next.js API routes
-- using SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS).
-- If you expose Supabase to client-side requests, enable RLS on all tables:
--   alter table public.jobs enable row level security;
--   alter table public.screening_batches enable row level security;
--   alter table public.candidates enable row level security;
--   alter table public.job_postings enable row level security;
