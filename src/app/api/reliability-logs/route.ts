import { NextRequest } from "next/server";
import { errorJson, handleApiError, okJson } from "@/lib/api-response";
import { getAuthenticatedUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { formatZodErrors, reliabilityLogSchema } from "@/lib/validation";
import { generateRecordId, loadLearnerWorkspace } from "@/lib/workspace-service";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to view your Written Reliability Decisions.", 401);
    }
    const workspace = await loadLearnerWorkspace(user);
    return okJson({ reliabilityLogs: workspace.reliabilityLogs }, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not load your Written Reliability Decisions right now. Please try again."
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to save a Written Reliability Decision.", 401);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorJson("Please provide valid Written Reliability Decision details.", 400);
    }

    const parsed = reliabilityLogSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodErrors(parsed.error);
      return errorJson(message, 400, { fieldErrors });
    }

    const data = parsed.data;
    const recordId = generateRecordId("rel");

    // Single-execution idempotency enforced via UNIQUE (user_id, client_request_id)
    const insertRes = await dbQuery<{ id: string }>(
      `INSERT INTO ll_reliability_logs (
         id, user_id, lab_slug, project_reference, discipline_slug, workflow_stage,
         risk_finding, verification_check, human_signoff_owner, confidence_level,
         client_request_id, created_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW())
       ON CONFLICT (user_id, client_request_id) DO NOTHING
       RETURNING id`,
      [
        recordId,
        user.id,
        data.labSlug,
        data.projectReference,
        data.disciplineSlug,
        data.workflowStage,
        data.riskFinding,
        data.verificationCheck,
        data.humanSignoffOwner,
        data.confidenceLevel,
        data.clientRequestId,
      ]
    );

    let savedId = insertRes.rows[0]?.id;
    const deduplicated = !savedId;
    if (!savedId) {
      const existing = await dbQuery<{ id: string }>(
        `SELECT id FROM ll_reliability_logs
         WHERE user_id = $1 AND client_request_id = $2
         LIMIT 1`,
        [user.id, data.clientRequestId]
      );
      savedId = existing.rows[0]?.id;
    }

    const workspace = await loadLearnerWorkspace(user);
    return okJson(
      {
        savedId,
        deduplicated,
        ...workspace,
      },
      deduplicated ? 200 : 201
    );
  } catch (error) {
    return handleApiError(
      error,
      "We could not save your Written Reliability Decision right now. Your text is still on screen — please try again."
    );
  }
}
