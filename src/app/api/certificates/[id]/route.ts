import { NextRequest } from "next/server";
import { errorJson, handleApiError, okJson } from "@/lib/api-response";
import { getAuthenticatedUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to view your certificate.", 401);
    }

    const { id } = await context.params;
    const res = await dbQuery(
      `SELECT id, certificate_code, learner_name, seniority_tier, discipline_slug,
              discipline_label, tier_badge, completed_labs_count, cpd_hours, issued_at
       FROM ll_certificates
       WHERE (id = $1 OR certificate_code = $1) AND user_id = $2
       LIMIT 1`,
      [id, user.id]
    );

    if (!res.rows[0]) {
      return errorJson("Certificate not found.", 404);
    }

    return okJson({ certificate: res.rows[0] }, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not load that certificate right now. Please try again."
    );
  }
}
