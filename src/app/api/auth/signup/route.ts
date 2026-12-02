import { NextRequest } from "next/server";
import { errorJson, handleApiError, okJson } from "@/lib/api-response";
import { createSessionForUser, hashPassword, setSessionCookie } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { formatZodErrors, signupSchema } from "@/lib/validation";
import { generateRecordId, loadLearnerWorkspace } from "@/lib/workspace-service";
import type { LearnerUser } from "@/types/learnlab";

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorJson("Please provide valid sign-up details.", 400);
    }

    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodErrors(parsed.error);
      return errorJson(message, 400, { fieldErrors });
    }

    const { fullName, email, password, primaryDiscipline, activeState } = parsed.data;
    const userId = generateRecordId("usr");
    const passwordHash = hashPassword(password);

    try {
      await dbQuery(
        `INSERT INTO ll_users (id, full_name, email, password_hash, auth_provider, primary_discipline, active_state)
         VALUES ($1, $2, $3, $4, 'email', $5, $6)`,
        [userId, fullName, email, passwordHash, primaryDiscipline, activeState]
      );
    } catch (error) {
      const pgError = error as { code?: string };
      if (pgError?.code === "23505") {
        return errorJson(
          "An account with that email already exists. Please sign in instead.",
          409,
          { fieldErrors: { email: "This email is already registered." } }
        );
      }
      throw error;
    }

    const session = await createSessionForUser(userId);
    await setSessionCookie(session.rawToken, session.expiresAt);

    const user: LearnerUser = {
      id: userId,
      fullName,
      email,
      avatarUrl: null,
      authProvider: "email",
      primaryDiscipline,
      activeState,
    };

    const workspace = await loadLearnerWorkspace(user);
    return okJson(workspace, 201);
  } catch (error) {
    return handleApiError(
      error,
      "We could not create your account right now. Your details are still on screen — please try again."
    );
  }
}
