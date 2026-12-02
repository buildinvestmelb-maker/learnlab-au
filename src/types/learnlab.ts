export type DisciplineSlug =
  | "feasibility-finance"
  | "town-planning"
  | "architecture-design"
  | "engineering-esd"
  | "quantity-surveying"
  | "construction-site"
  | "marketing-asset";

export type AustralianState =
  | "VIC"
  | "NSW"
  | "QLD"
  | "WA"
  | "SA"
  | "TAS"
  | "ACT"
  | "NT"
  | "GLOBAL";

export type SeniorityTier = "novice" | "practitioner" | "senior" | "executive";
export type AiReadinessTier = "ai-novice" | "ai-working" | "ai-builder";
export type CareerSourceType = "linkedin_pdf" | "linkedin_oauth_pdf" | "paste" | "manual";

export type LabSlug =
  | "token-context"
  | "prediction-calculator"
  | "grounding-radar"
  | "redaction-shield"
  | "prompt-architecture"
  | "trap-spotter"
  | "workflow-pipeline"
  | "skills-mcp"
  | "eval-governance"
  | "handover-capstone";

export type ModuleRecommendationStatus =
  | "recommended-start"
  | "core-priority"
  | "fast-track-optional"
  | "advanced-stretch";

export type CertificateTierBadge = "explorer" | "practitioner" | "architect";

export interface CareerRole {
  id: string;
  title: string;
  company: string;
  durationLabel: string;
  years: number;
  summary: string;
}

export interface CareerProfileData {
  sourceType: CareerSourceType;
  headline: string;
  totalYearsExperience: number;
  roles: CareerRole[];
  skills: string[];
  calibrationAnswers: number[];
  calibrationScore: number;
  seniorityTier: SeniorityTier;
  aiReadinessTier: AiReadinessTier;
  primaryDiscipline: DisciplineSlug;
  secondaryDisciplines: DisciplineSlug[];
  disciplineScores: Record<DisciplineSlug, number>;
  tailoringReasons: string[];
  pathConfirmed: boolean;
  updatedAt: string;
}

export interface TailoredModulePlan {
  slug: LabSlug;
  status: ModuleRecommendationStatus;
  rationale: string;
}

export interface LabCompletionRecord {
  id: string;
  labSlug: LabSlug;
  disciplineSlug: DisciplineSlug;
  stageNumber: 1 | 2 | 3;
  score: number;
  stateSnapshot: Record<string, unknown>;
  completedAt: string;
}

export interface ReliabilityLogRecord {
  id: string;
  labSlug: string;
  projectReference: string;
  disciplineSlug: DisciplineSlug;
  workflowStage: string;
  riskFinding: string;
  verificationCheck: string;
  humanSignoffOwner: string;
  confidenceLevel: "low" | "moderate" | "high";
  createdAt: string;
}

export interface CertificateRecord {
  id: string;
  certificateCode: string;
  learnerName: string;
  seniorityTier: SeniorityTier;
  disciplineSlug: DisciplineSlug;
  disciplineLabel: string;
  tierBadge: CertificateTierBadge;
  completedLabsCount: number;
  cpdHours: number;
  issuedAt: string;
}

export interface LearnerUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  authProvider: "email" | "linkedin" | "both";
  primaryDiscipline: DisciplineSlug;
  activeState: AustralianState;
}

export interface WorkspacePayload {
  user: LearnerUser;
  careerProfile: CareerProfileData | null;
  completions: LabCompletionRecord[];
  reliabilityLogs: ReliabilityLogRecord[];
  certificates: CertificateRecord[];
  linkedinOAuthConfigured: boolean;
}
