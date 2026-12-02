import { NextRequest } from "next/server";
import { errorJson, handleApiError, okJson } from "@/lib/api-response";
import { getAuthenticatedUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { computeTailoredPath } from "@/lib/tailoring-engine";
import { formatZodErrors, saveCareerProfileSchema } from "@/lib/validation";
import { loadLearnerWorkspace } from "@/lib/workspace-service";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to save your LinkedIn experience profile.", 401);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorJson("Please provide valid career profile details.", 400);
    }

    const parsed = saveCareerProfileSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodErrors(parsed.error);
      return errorJson(message, 400, { fieldErrors });
    }

    const input = parsed.data;
    const tailored = computeTailoredPath({
      headline: input.headline,
      totalYearsExperience: input.totalYearsExperience,
      roles: input.roles,
      skills: input.skills,
      calibrationScore: input.calibrationScore,
      preferredDiscipline: input.preferredDiscipline,
    });

    await dbQuery(
      `INSERT INTO ll_career_profiles (
         user_id, source_type, headline, total_years_experience, roles_json, skills_json,
         calibration_answers_json, calibration_score, seniority_tier, ai_readiness_tier,
         primary_discipline, secondary_disciplines_json, discipline_scores_json,
         tailoring_reasons_json, path_confirmed, client_request_id, updated_at
       )
       VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7::jsonb,$8,$9,$10,$11,$12::jsonb,$13::jsonb,$14::jsonb,$15,$16,NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         source_type = EXCLUDED.source_type,
         headline = EXCLUDED.headline,
         total_years_experience = EXCLUDED.total_years_experience,
         roles_json = EXCLUDED.roles_json,
         skills_json = EXCLUDED.skills_json,
         calibration_answers_json = EXCLUDED.calibration_answers_json,
         calibration_score = EXCLUDED.calibration_score,
         seniority_tier = EXCLUDED.seniority_tier,
         ai_readiness_tier = EXCLUDED.ai_readiness_tier,
         primary_discipline = EXCLUDED.primary_discipline,
         secondary_disciplines_json = EXCLUDED.secondary_disciplines_json,
         discipline_scores_json = EXCLUDED.discipline_scores_json,
         tailoring_reasons_json = EXCLUDED.tailoring_reasons_json,
         path_confirmed = EXCLUDED.path_confirmed,
         client_request_id = EXCLUDED.client_request_id,
         updated_at = NOW()`,
      [
        user.id,
        input.sourceType,
        input.headline,
        input.totalYearsExperience,
        JSON.stringify(input.roles),
        JSON.stringify(input.skills),
        JSON.stringify(input.calibrationAnswers),
        input.calibrationScore,
        tailored.seniorityTier,
        tailored.aiReadinessTier,
        tailored.primaryDiscipline,
        JSON.stringify(tailored.secondaryDisciplines),
        JSON.stringify(tailored.disciplineScores),
        JSON.stringify(tailored.tailoringReasons),
        input.pathConfirmed,
        input.clientRequestId,
      ]
    );

    const nextState = input.activeState ?? user.activeState;
    await dbQuery(
      `UPDATE ll_users
       SET primary_discipline = $1, active_state = $2, updated_at = NOW()
       WHERE id = $3`,
      [tailored.primaryDiscipline, nextState, user.id]
    );

    const workspace = await loadLearnerWorkspace({
      ...user,
      primaryDiscipline: tailored.primaryDiscipline,
      activeState: nextState,
    });

    return okJson(workspace, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not save your tailored career profile right now. Your edits remain on screen — please try again."
    );
  }
}

export async function DELETE() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return errorJson("Please sign in to manage your career profile data.", 401);
    }

    await dbQuery(`DELETE FROM ll_career_profiles WHERE user_id = $1`, [user.id]);
    const workspace = await loadLearnerWorkspace(user);
    return okJson({ deleted: true, ...workspace }, 200);
  } catch (error) {
    return handleApiError(
      error,
      "We could not remove your imported LinkedIn profile data right now. Please try again."
    );
  }
}
