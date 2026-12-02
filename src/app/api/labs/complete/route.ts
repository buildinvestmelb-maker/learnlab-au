import { NextRequest } from "next/server";
import { errorJson, handleApiError, okJson } from "@/lib/api-response";
import { getAuthenticatedUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { completeLabSchema, formatZodErrors } from "@/lib/validation";
import { generateRecordId, loadLearnerWorkspace } from "@/lib/workspace-service";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to save your visual lab completion.", 401);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorJson("Please provide valid lab completion data.", 400);
    }

    const parsed = completeLabSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodErrors(parsed.error);
      return errorJson(message, 400, { fieldErrors });
    }

    const { labSlug, disciplineSlug, stageNumber, score, stateSnapshot, clientRequestId } =
      parsed.data;

    const recordId = generateRecordId("lab");

    await dbQuery(
      `INSERT INTO ll_lab_completions (
         id, user_id, lab_slug, discipline_slug, stage_number, score,
         state_snapshot_json, client_request_id, completed_at, updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, NOW(), NOW())
       ON CONFLICT (user_id, lab_slug) DO UPDATE SET
         discipline_slug = EXCLUDED.discipline_slug,
         score = GREATEST(ll_lab_completions.score, EXCLUDED.score),
         state_snapshot_json = EXCLUDED.state_snapshot_json,
         client_request_id = EXCLUDED.client_request_id,
         updated_at = NOW()`,
      [
        recordId,
        user.id,
        labSlug,
        disciplineSlug,
        stageNumber,
        score,
        JSON.stringify(stateSnapshot),
        clientRequestId,
      ]
    );

    const workspace = await loadLearnerWorkspace(user);
    return okJson(workspace, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not save your lab progress right now. Your lab work is still on screen — please try again."
    );
  }
}
