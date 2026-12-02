import { NextRequest } from "next/server";
import { errorJson, handleApiError, okJson } from "@/lib/api-response";
import { getAuthenticatedUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { loadLearnerWorkspace } from "@/lib/workspace-service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to view this record.", 401);
    }

    const { id } = await context.params;
    const res = await dbQuery(
      `SELECT id, lab_slug, project_reference, discipline_slug, workflow_stage,
              risk_finding, verification_check, human_signoff_owner, confidence_level, created_at
       FROM ll_reliability_logs
       WHERE id = $1 AND user_id = $2
       LIMIT 1`,
      [id, user.id]
    );

    if (!res.rows[0]) {
      return errorJson("Record not found.", 404);
    }

    return okJson({ log: res.rows[0] }, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not load that record right now. Please try again."
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to delete this record.", 401);
    }

    const { id } = await context.params;
    await dbQuery(
      `DELETE FROM ll_reliability_logs WHERE id = $1 AND user_id = $2`,
      [id, user.id]
    );

    const workspace = await loadLearnerWorkspace(user);
    return okJson(workspace, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not delete that record right now. Please try again."
    );
  }
}
