-- Learn Lab. DA — Managed PostgreSQL & Supabase RLS Schema
-- Safe to run idempotently against Supabase Postgres, Neon Postgres, or standard PostgreSQL 15+.

CREATE TABLE IF NOT EXISTS ll_users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  linkedin_sub TEXT UNIQUE,
  avatar_url TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'email' CHECK (auth_provider IN ('email', 'linkedin', 'both')),
  primary_discipline TEXT NOT NULL DEFAULT 'feasibility-finance',
  active_state TEXT NOT NULL DEFAULT 'VIC',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ll_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES ll_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ll_sessions_user ON ll_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ll_sessions_expires ON ll_sessions(expires_at);

CREATE TABLE IF NOT EXISTS ll_career_profiles (
  user_id TEXT PRIMARY KEY REFERENCES ll_users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL DEFAULT 'manual' CHECK (source_type IN ('linkedin_pdf', 'linkedin_oauth_pdf', 'paste', 'manual')),
  headline TEXT NOT NULL DEFAULT '',
  total_years_experience INTEGER NOT NULL DEFAULT 0 CHECK (total_years_experience >= 0 AND total_years_experience <= 60),
  roles_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  calibration_answers_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  calibration_score INTEGER NOT NULL DEFAULT 0 CHECK (calibration_score >= 0 AND calibration_score <= 5),
  seniority_tier TEXT NOT NULL DEFAULT 'novice' CHECK (seniority_tier IN ('novice', 'practitioner', 'senior', 'executive')),
  ai_readiness_tier TEXT NOT NULL DEFAULT 'ai-novice' CHECK (ai_readiness_tier IN ('ai-novice', 'ai-working', 'ai-builder')),
  primary_discipline TEXT NOT NULL DEFAULT 'feasibility-finance',
  secondary_disciplines_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  discipline_scores_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  tailoring_reasons_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  path_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  client_request_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ll_lab_completions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES ll_users(id) ON DELETE CASCADE,
  lab_slug TEXT NOT NULL,
  discipline_slug TEXT NOT NULL,
  stage_number INTEGER NOT NULL CHECK (stage_number >= 1 AND stage_number <= 3),
  score INTEGER NOT NULL DEFAULT 100 CHECK (score >= 0 AND score <= 100),
  state_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  client_request_id TEXT NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, lab_slug)
);

CREATE INDEX IF NOT EXISTS idx_ll_lab_completions_user ON ll_lab_completions(user_id);

CREATE TABLE IF NOT EXISTS ll_reliability_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES ll_users(id) ON DELETE CASCADE,
  lab_slug TEXT NOT NULL,
  project_reference TEXT NOT NULL,
  discipline_slug TEXT NOT NULL,
  workflow_stage TEXT NOT NULL,
  risk_finding TEXT NOT NULL,
  verification_check TEXT NOT NULL,
  human_signoff_owner TEXT NOT NULL,
  confidence_level TEXT NOT NULL CHECK (confidence_level IN ('low', 'moderate', 'high')),
  client_request_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, client_request_id)
);

CREATE INDEX IF NOT EXISTS idx_ll_reliability_logs_user ON ll_reliability_logs(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS ll_certificates (
  id TEXT PRIMARY KEY,
  certificate_code TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES ll_users(id) ON DELETE CASCADE,
  learner_name TEXT NOT NULL,
  seniority_tier TEXT NOT NULL,
  discipline_slug TEXT NOT NULL,
  discipline_label TEXT NOT NULL,
  tier_badge TEXT NOT NULL CHECK (tier_badge IN ('explorer', 'practitioner', 'architect')),
  completed_labs_count INTEGER NOT NULL CHECK (completed_labs_count > 0),
  cpd_hours NUMERIC(4, 1) NOT NULL CHECK (cpd_hours > 0),
  client_request_id TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, tier_badge, discipline_slug)
);

CREATE INDEX IF NOT EXISTS idx_ll_certificates_user ON ll_certificates(user_id, issued_at DESC);

-- Optional Row-Level Security (RLS) for Supabase deployments using auth.uid()
ALTER TABLE ll_career_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE ll_lab_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ll_reliability_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ll_certificates ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
    DROP POLICY IF EXISTS ll_career_owner ON ll_career_profiles;
    CREATE POLICY ll_career_owner ON ll_career_profiles
      USING (auth.uid()::text = user_id)
      WITH CHECK (auth.uid()::text = user_id);

    DROP POLICY IF EXISTS ll_labs_owner ON ll_lab_completions;
    CREATE POLICY ll_labs_owner ON ll_lab_completions
      USING (auth.uid()::text = user_id)
      WITH CHECK (auth.uid()::text = user_id);

    DROP POLICY IF EXISTS ll_logs_owner ON ll_reliability_logs;
    CREATE POLICY ll_logs_owner ON ll_reliability_logs
      USING (auth.uid()::text = user_id)
      WITH CHECK (auth.uid()::text = user_id);

    DROP POLICY IF EXISTS ll_certs_owner ON ll_certificates;
    CREATE POLICY ll_certs_owner ON ll_certificates
      USING (auth.uid()::text = user_id)
      WITH CHECK (auth.uid()::text = user_id);
  END IF;
END $$;
