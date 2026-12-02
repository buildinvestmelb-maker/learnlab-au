import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { dbQuery } from "@/lib/db";
import type { AustralianState, DisciplineSlug, LearnerUser } from "@/types/learnlab";

export const SESSION_COOKIE_NAME = "ll_da_session";
export const LINKEDIN_STATE_COOKIE = "ll_da_li_state";
const SESSION_TTL_DAYS = 14;

function getAuthSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET_MISSING");
  }
  return "dev-only-learnlab-ephemeral-signing-key-replace-in-env";
}

export function isAuthSecretConfigured(): boolean {
  const configured = process.env.AUTH_SECRET?.trim();
  return Boolean(configured && configured.length >= 16);
}

export function isLinkedInOAuthConfigured(): boolean {
  return Boolean(
    process.env.LINKEDIN_CLIENT_ID?.trim() &&
      process.env.LINKEDIN_CLIENT_SECRET?.trim()
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = parts[1];
  const expectedHex = parts[2];
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function hashToken(rawToken: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(rawToken)
    .digest("hex");
}

export function signOAuthState(nonce: string): string {
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(`linkedin-state:${nonce}`)
    .digest("hex");
  return `${nonce}.${sig}`;
}

export function verifyOAuthState(signedState: string): string | null {
  const [nonce, sig] = signedState.split(".");
  if (!nonce || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getAuthSecret())
    .update(`linkedin-state:${nonce}`)
    .digest("hex");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return nonce;
}

export function getAppOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    return `${proto}://${host}`;
  }
  return req.nextUrl.origin;
}

export async function createSessionForUser(userId: string): Promise<{
  rawToken: string;
  expiresAt: Date;
}> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const sessionId = `ses_${crypto.randomBytes(12).toString("hex")}`;
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await dbQuery(
    `INSERT INTO ll_sessions (id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [sessionId, userId, tokenHash, expiresAt.toISOString()]
  );

  return { rawToken, expiresAt };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    try {
      const tokenHash = hashToken(rawToken);
      await dbQuery(`DELETE FROM ll_sessions WHERE token_hash = $1`, [tokenHash]);
    } catch {
      // Ignore cleanup failures if DB is temporarily unreachable
    }
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
}

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  auth_provider: "email" | "linkedin" | "both";
  primary_discipline: DisciplineSlug;
  active_state: AustralianState;
}

/**
 * Verifies the active learner strictly from the signed HttpOnly session cookie
 * against ll_sessions in PostgreSQL. Never trusts client-supplied user IDs.
 */
export async function getAuthenticatedUser(): Promise<LearnerUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 32) return null;

  let tokenHash: string;
  try {
    tokenHash = hashToken(rawToken);
  } catch {
    return null;
  }

  const res = await dbQuery<UserRow>(
    `SELECT u.id, u.full_name, u.email, u.avatar_url, u.auth_provider, u.primary_discipline, u.active_state
     FROM ll_sessions s
     INNER JOIN ll_users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );

  const row = res.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    avatarUrl: row.avatar_url,
    authProvider: row.auth_provider,
    primaryDiscipline: row.primary_discipline,
    activeState: row.active_state,
  };
}
