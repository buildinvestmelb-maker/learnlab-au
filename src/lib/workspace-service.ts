import crypto from "node:crypto";
import { dbQuery } from "@/lib/db";
import { isLinkedInOAuthConfigured } from "@/lib/auth";
import type {
  AiReadinessTier,
  CareerProfileData,
  CareerRole,
  CareerSourceType,
  CertificateRecord,
  CertificateTierBadge,
  DisciplineSlug,
  LabCompletionRecord,
  LabSlug,
  LearnerUser,
  ReliabilityLogRecord,
  SeniorityTier,
  WorkspacePayload,
} from "@/types/learnlab";

interface CareerRow {
  source_type: CareerSourceType;
  headline: string;
  total_years_experience: number;
  roles_json: CareerRole[];
  skills_json: string[];
  calibration_answers_json: number[];
  calibration_score: number;
  seniority_tier: SeniorityTier;
  ai_readiness_tier: AiReadinessTier;
  primary_discipline: DisciplineSlug;
  secondary_disciplines_json: DisciplineSlug[];
  discipline_scores_json: Record<DisciplineSlug, number>;
  tailoring_reasons_json: string[];
  path_confirmed: boolean;
  updated_at: Date | string;
}

interface LabCompletionRow {
  id: string;
  lab_slug: LabSlug;
  discipline_slug: DisciplineSlug;
  stage_number: 1 | 2 | 3;
  score: number;
  state_snapshot_json: Record<string, unknown>;
  completed_at: Date | string;
}

interface ReliabilityLogRow {
  id: string;
  lab_slug: string;
  project_reference: string;
  discipline_slug: DisciplineSlug;
  workflow_stage: string;
  risk_finding: string;
  verification_check: string;
  human_signoff_owner: string;
  confidence_level: "low" | "moderate" | "high";
  created_at: Date | string;
}

interface CertificateRow {
  id: string;
  certificate_code: string;
  learner_name: string;
  seniority_tier: SeniorityTier;
  discipline_slug: DisciplineSlug;
  discipline_label: string;
  tier_badge: CertificateTierBadge;
  completed_labs_count: number;
  cpd_hours: string | number;
  issued_at: Date | string;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export async function loadLearnerWorkspace(user: LearnerUser): Promise<WorkspacePayload> {
  const [careerRes, labsRes, logsRes, certsRes] = await Promise.all([
    dbQuery<CareerRow>(
      `SELECT source_type, headline, total_years_experience, roles_json, skills_json,
              calibration_answers_json, calibration_score, seniority_tier, ai_readiness_tier,
              primary_discipline, secondary_disciplines_json, discipline_scores_json,
              tailoring_reasons_json, path_confirmed, updated_at
       FROM ll_career_profiles
       WHERE user_id = $1
       LIMIT 1`,
      [user.id]
    ),
    dbQuery<LabCompletionRow>(
      `SELECT id, lab_slug, discipline_slug, stage_number, score, state_snapshot_json, completed_at
       FROM ll_lab_completions
       WHERE user_id = $1
       ORDER BY completed_at ASC`,
      [user.id]
    ),
    dbQuery<ReliabilityLogRow>(
      `SELECT id, lab_slug, project_reference, discipline_slug, workflow_stage,
              risk_finding, verification_check, human_signoff_owner, confidence_level, created_at
       FROM ll_reliability_logs
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [user.id]
    ),
    dbQuery<CertificateRow>(
      `SELECT id, certificate_code, learner_name, seniority_tier, discipline_slug,
              discipline_label, tier_badge, completed_labs_count, cpd_hours, issued_at
       FROM ll_certificates
       WHERE user_id = $1
       ORDER BY issued_at DESC`,
      [user.id]
    ),
  ]);

  const careerRow = careerRes.rows[0];
  const careerProfile: CareerProfileData | null = careerRow
    ? {
        sourceType: careerRow.source_type,
        headline: careerRow.headline,
        totalYearsExperience: careerRow.total_years_experience,
        roles: Array.isArray(careerRow.roles_json) ? careerRow.roles_json : [],
        skills: Array.isArray(careerRow.skills_json) ? careerRow.skills_json : [],
        calibrationAnswers: Array.isArray(careerRow.calibration_answers_json)
          ? careerRow.calibration_answers_json
          : [],
        calibrationScore: careerRow.calibration_score,
        seniorityTier: careerRow.seniority_tier,
        aiReadinessTier: careerRow.ai_readiness_tier,
        primaryDiscipline: careerRow.primary_discipline,
        secondaryDisciplines: Array.isArray(careerRow.secondary_disciplines_json)
          ? careerRow.secondary_disciplines_json
          : [],
        disciplineScores: careerRow.discipline_scores_json ?? ({} as Record<DisciplineSlug, number>),
        tailoringReasons: Array.isArray(careerRow.tailoring_reasons_json)
          ? careerRow.tailoring_reasons_json
          : [],
        pathConfirmed: Boolean(careerRow.path_confirmed),
        updatedAt: toIso(careerRow.updated_at),
      }
    : null;

  const completions: LabCompletionRecord[] = labsRes.rows.map((r) => ({
    id: r.id,
    labSlug: r.lab_slug,
    disciplineSlug: r.discipline_slug,
    stageNumber: r.stage_number,
    score: r.score,
    stateSnapshot: r.state_snapshot_json ?? {},
    completedAt: toIso(r.completed_at),
  }));

  const reliabilityLogs: ReliabilityLogRecord[] = logsRes.rows.map((r) => ({
    id: r.id,
    labSlug: r.lab_slug,
    projectReference: r.project_reference,
    disciplineSlug: r.discipline_slug,
    workflowStage: r.workflow_stage,
    riskFinding: r.risk_finding,
    verificationCheck: r.verification_check,
    humanSignoffOwner: r.human_signoff_owner,
    confidenceLevel: r.confidence_level,
    createdAt: toIso(r.created_at),
  }));

  const certificates: CertificateRecord[] = certsRes.rows.map((r) => ({
    id: r.id,
    certificateCode: r.certificate_code,
    learnerName: r.learner_name,
    seniorityTier: r.seniority_tier,
    disciplineSlug: r.discipline_slug,
    disciplineLabel: r.discipline_label,
    tierBadge: r.tier_badge,
    completedLabsCount: r.completed_labs_count,
    cpdHours: Number(r.cpd_hours),
    issuedAt: toIso(r.issued_at),
  }));

  return {
    user,
    careerProfile,
    completions,
    reliabilityLogs,
    certificates,
    linkedinOAuthConfigured: isLinkedInOAuthConfigured(),
  };
}

export function generateRecordId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString("hex")}`;
}

export function generateCertificateCode(disciplineSlug: DisciplineSlug): string {
  const short = disciplineSlug.slice(0, 3).toUpperCase();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `LLDA-${short}-${new Date().getFullYear()}-${suffix}`;
}
