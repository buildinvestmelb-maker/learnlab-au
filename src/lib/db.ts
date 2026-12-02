import { Pool, type QueryResult, type QueryResultRow } from "pg";

export class DatabaseUnavailableError extends Error {
  public readonly retryable = true;
  constructor(
    message = "Cloud storage is temporarily unavailable. Your work is still on screen — please try again in a moment."
  ) {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

const SCHEMA_SQL = `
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
`;

declare global {
  var __learnLabPool: Pool | undefined;
  var __learnLabSchemaReady: Promise<void> | undefined;
}

export function resolveConnectionString(): string | null {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL_NON_POOLING,
    process.env.DATABASE_URL_UNPOOLED,
    process.env.STORAGE_DATABASE_URL,
    process.env.STORAGE_POSTGRES_URL,
    process.env.NEON_DATABASE_URL,
    process.env.SUPABASE_DB_URL,
  ];
  for (const candidate of candidates) {
    if (candidate && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return null;
}

export function isDatabaseConfigured(): boolean {
  return resolveConnectionString() !== null;
}

function shouldUseSsl(connectionString: string): boolean | { rejectUnauthorized: boolean } {
  const lower = connectionString.toLowerCase();
  if (lower.includes("sslmode=disable")) return false;
  if (
    lower.includes("sslmode=require") ||
    lower.includes("sslmode=verify") ||
    lower.includes("neon.tech") ||
    lower.includes("supabase.co") ||
    lower.includes("supabase.com") ||
    lower.includes("vercel-storage.com") ||
    process.env.NODE_ENV === "production"
  ) {
    return { rejectUnauthorized: false };
  }
  return false;
}

function getPool(): Pool {
  const connectionString = resolveConnectionString();
  if (!connectionString) {
    throw new DatabaseUnavailableError(
      "Cloud storage is not yet configured for this deployment. Add DATABASE_URL in Vercel Environment Variables and click Retry."
    );
  }
  if (!globalThis.__learnLabPool) {
    globalThis.__learnLabPool = new Pool({
      connectionString,
      ssl: shouldUseSsl(connectionString),
      max: 8,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 8_000,
    });
  }
  return globalThis.__learnLabPool;
}

export async function ensureSchema(): Promise<void> {
  if (process.env.DATABASE_SCHEMA_MANAGED === "true") return;
  const pool = getPool();
  if (!globalThis.__learnLabSchemaReady) {
    globalThis.__learnLabSchemaReady = pool
      .query(SCHEMA_SQL)
      .then(() => undefined)
      .catch((error: unknown) => {
        globalThis.__learnLabSchemaReady = undefined;
        throw error;
      });
  }
  try {
    await globalThis.__learnLabSchemaReady;
  } catch {
    throw new DatabaseUnavailableError();
  }
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  try {
    await ensureSchema();
    const pool = getPool();
    return await pool.query<T>(text, params);
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      throw error;
    }
    const pgError = error as { code?: string };
    if (pgError?.code && (pgError.code.startsWith("22") || pgError.code.startsWith("23"))) {
      throw error;
    }
    throw new DatabaseUnavailableError();
  }
}
