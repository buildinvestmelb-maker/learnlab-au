import { NextRequest } from "next/server";
import { errorJson, handleApiError, okJson } from "@/lib/api-response";
import { getAuthenticatedUser, isLinkedInOAuthConfigured } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { formatZodErrors, updatePreferencesSchema } from "@/lib/validation";
import { loadLearnerWorkspace } from "@/lib/workspace-service";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return okJson(
        {
          authenticated: false,
          linkedinOAuthConfigured: isLinkedInOAuthConfigured(),
        },
        200
      );
    }
    const workspace = await loadLearnerWorkspace(user);
    return okJson({ authenticated: true, ...workspace }, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not load your workspace right now. Please try again in a moment."
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to update your workspace preferences.", 401);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorJson("Please provide valid preference settings.", 400);
    }

    const parsed = updatePreferencesSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodErrors(parsed.error);
      return errorJson(message, 400, { fieldErrors });
    }

    const nextDiscipline = parsed.data.primaryDiscipline ?? user.primaryDiscipline;
    const nextState = parsed.data.activeState ?? user.activeState;

    await dbQuery(
      `UPDATE ll_users
       SET primary_discipline = $1, active_state = $2, updated_at = NOW()
       WHERE id = $3`,
      [nextDiscipline, nextState, user.id]
    );

    const workspace = await loadLearnerWorkspace({
      ...user,
      primaryDiscipline: nextDiscipline,
      activeState: nextState,
    });
    return okJson(workspace, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not save your discipline or state preference right now. Please try again."
    );
  }
}
