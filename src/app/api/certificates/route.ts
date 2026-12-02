import { NextRequest } from "next/server";
import { DISCIPLINES } from "@/data/disciplines";
import { errorJson, handleApiError, okJson } from "@/lib/api-response";
import { getAuthenticatedUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { formatZodErrors, issueCertificateSchema } from "@/lib/validation";
import {
  generateCertificateCode,
  generateRecordId,
  loadLearnerWorkspace,
} from "@/lib/workspace-service";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to view your CPD certificates.", 401);
    }
    const workspace = await loadLearnerWorkspace(user);
    return okJson({ certificates: workspace.certificates }, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not load your certificates right now. Please try again."
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to issue your CPD Skill Portfolio certificate.", 401);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorJson("Please provide valid certificate details.", 400);
    }

    const parsed = issueCertificateSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodErrors(parsed.error);
      return errorJson(message, 400, { fieldErrors });
    }

    const { disciplineSlug, tierBadge, clientRequestId } = parsed.data;
    const currentWorkspace = await loadLearnerWorkspace(user);
    const completedCount = currentWorkspace.completions.length;
    const logCount = currentWorkspace.reliabilityLogs.length;

    const minLabs = tierBadge === "architect" ? 7 : tierBadge === "practitioner" ? 4 : 2;
    if (completedCount < minLabs) {
      return errorJson(
        `Complete at least ${minLabs} interactive visual labs to unlock the ${
          tierBadge === "architect"
            ? "Property AI Practice Architect"
            : tierBadge === "practitioner"
              ? "Applied Property AI Practitioner"
              : "AI Foundations Explorer"
        } certificate (currently ${completedCount}/${minLabs}).`,
        400
      );
    }

    if ((tierBadge === "practitioner" || tierBadge === "architect") && logCount < 1) {
      return errorJson(
        "Record at least one Written Reliability Decision before issuing a Practitioner or Architect CPD certificate.",
        400
      );
    }

    const disciplineLabel = DISCIPLINES[disciplineSlug].label;
    const seniorityTier = currentWorkspace.careerProfile?.seniorityTier ?? "practitioner";
    const cpdHours =
      tierBadge === "architect" ? 3.5 : tierBadge === "practitioner" ? 2.0 : 1.0;

    const certId = generateRecordId("cert");
    const certCode = generateCertificateCode(disciplineSlug);

    // Strictly single certificate per (user_id, tier_badge, discipline_slug)
    const insertRes = await dbQuery<{ id: string }>(
      `INSERT INTO ll_certificates (
         id, certificate_code, user_id, learner_name, seniority_tier,
         discipline_slug, discipline_label, tier_badge, completed_labs_count,
         cpd_hours, client_request_id, issued_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW())
       ON CONFLICT (user_id, tier_badge, discipline_slug) DO NOTHING
       RETURNING id`,
      [
        certId,
        certCode,
        user.id,
        user.fullName,
        seniorityTier,
        disciplineSlug,
        disciplineLabel,
        tierBadge,
        completedCount,
        cpdHours,
        clientRequestId,
      ]
    );

    const deduplicated = !insertRes.rows[0]?.id;
    const updatedWorkspace = await loadLearnerWorkspace(user);
    const issued = updatedWorkspace.certificates.find(
      (c) => c.tierBadge === tierBadge && c.disciplineSlug === disciplineSlug
    );

    return okJson(
      {
        certificate: issued ?? null,
        deduplicated,
        ...updatedWorkspace,
      },
      deduplicated ? 200 : 201
    );
  } catch (error) {
    return handleApiError(
      error,
      "We could not issue your CPD certificate right now. Please try again in a moment."
    );
  }
}
