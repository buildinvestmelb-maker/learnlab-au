import { NextRequest } from "next/server";
import { errorJson, handleApiError, okJson } from "@/lib/api-response";
import { createSessionForUser, setSessionCookie, verifyPassword } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { formatZodErrors, loginSchema } from "@/lib/validation";
import { loadLearnerWorkspace } from "@/lib/workspace-service";
import type { AustralianState, DisciplineSlug, LearnerUser } from "@/types/learnlab";

interface LoginUserRow {
  id: string;
  full_name: string;
  email: string;
  password_hash: string | null;
  avatar_url: string | null;
  auth_provider: "email" | "linkedin" | "both";
  primary_discipline: DisciplineSlug;
  active_state: AustralianState;
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorJson("Please provide valid sign-in details.", 400);
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodErrors(parsed.error);
      return errorJson(message, 400, { fieldErrors });
    }

    const { email, password } = parsed.data;
    const res = await dbQuery<LoginUserRow>(
      `SELECT id, full_name, email, password_hash, avatar_url, auth_provider, primary_discipline, active_state
       FROM ll_users
       WHERE email = $1
       LIMIT 1`,
      [email]
    );

    const row = res.rows[0];
    if (!row || !verifyPassword(password, row.password_hash)) {
      return errorJson(
        "Email or password did not match. Please check your details and try again.",
        401
      );
    }

    const session = await createSessionForUser(row.id);
    await setSessionCookie(session.rawToken, session.expiresAt);

    const user: LearnerUser = {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      avatarUrl: row.avatar_url,
      authProvider: row.auth_provider,
      primaryDiscipline: row.primary_discipline,
      activeState: row.active_state,
    };

    const workspace = await loadLearnerWorkspace(user);
    return okJson(workspace, 200);
  } catch (error) {
    return handleApiError(
      error,
      "Sign-in is temporarily unavailable. Please try again in a moment."
    );
  }
}
