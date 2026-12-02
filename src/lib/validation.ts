import { z } from "zod";
import type { AustralianState, DisciplineSlug, LabSlug } from "@/types/learnlab";

export const DISCIPLINE_SLUGS: readonly DisciplineSlug[] = [
  "feasibility-finance",
  "town-planning",
  "architecture-design",
  "engineering-esd",
  "quantity-surveying",
  "construction-site",
  "marketing-asset",
] as const;

export const AUSTRALIAN_STATES: readonly AustralianState[] = [
  "VIC",
  "NSW",
  "QLD",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
  "GLOBAL",
] as const;

export const LAB_SLUGS: readonly LabSlug[] = [
  "token-context",
  "prediction-calculator",
  "grounding-radar",
  "redaction-shield",
  "prompt-architecture",
  "trap-spotter",
  "workflow-pipeline",
  "skills-mcp",
  "eval-governance",
  "handover-capstone",
] as const;

/** Rejects strings that contain only punctuation/symbols with zero letters or digits. */
export function hasMeaningfulText(value: string): boolean {
  return /[a-zA-Z0-9]/.test(value.trim());
}

const meaningfulString = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `Please enter ${label} (at least ${min} characters).`)
    .max(max, `${label} must be ${max} characters or fewer.`)
    .refine(
      hasMeaningfulText,
      `${label} must include readable words or numbers rather than symbols alone.`
    );

export const signupSchema = z.object({
  fullName: meaningfulString("your name", 2, 80),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address (for example, alex@practice.com.au).")
    .max(120, "Email address is too long."),
  password: z
    .string()
    .min(8, "Please choose a password of at least 8 characters.")
    .max(128, "Password must be 128 characters or fewer."),
  primaryDiscipline: z.enum(DISCIPLINE_SLUGS).optional().default("feasibility-finance"),
  activeState: z.enum(AUSTRALIAN_STATES).optional().default("VIC"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(120, "Email address is too long."),
  password: z
    .string()
    .min(1, "Please enter your password.")
    .max(128, "Password is too long."),
});

export const careerRoleSchema = z.object({
  id: z.string().trim().min(1).max(60),
  title: meaningfulString("a role title", 2, 110),
  company: meaningfulString("an organisation name", 2, 100),
  durationLabel: z.string().trim().max(60).optional().default(""),
  years: z
    .number({ message: "Role duration must be a valid number." })
    .min(0, "Years in a role cannot be negative.")
    .max(60, "Years in a role must be 60 or fewer."),
  summary: z.string().trim().max(280).optional().default(""),
});

export const saveCareerProfileSchema = z.object({
  sourceType: z.enum(["linkedin_pdf", "linkedin_oauth_pdf", "paste", "manual"]),
  headline: meaningfulString("your current role or headline", 2, 160),
  totalYearsExperience: z
    .number({ message: "Total years of experience must be a valid number." })
    .int("Please enter whole years of experience.")
    .min(0, "Years of experience cannot be negative (use 0 for students or newcomers).")
    .max(60, "Please enter a realistic career span between 0 and 60 years."),
  roles: z.array(careerRoleSchema).max(10, "Keep up to 10 key career roles."),
  skills: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(48)
        .refine(hasMeaningfulText, "Skills must contain readable letters or numbers.")
    )
    .max(20, "Keep up to 20 skills."),
  calibrationAnswers: z
    .array(z.number().int().min(0).max(3))
    .max(5),
  calibrationScore: z.number().int().min(0).max(5),
  preferredDiscipline: z.enum(DISCIPLINE_SLUGS).optional(),
  activeState: z.enum(AUSTRALIAN_STATES).optional(),
  pathConfirmed: z.boolean().optional().default(true),
  clientRequestId: z.string().trim().min(8).max(120),
});

export const completeLabSchema = z.object({
  labSlug: z.enum(LAB_SLUGS),
  disciplineSlug: z.enum(DISCIPLINE_SLUGS),
  stageNumber: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  score: z.number().int().min(0).max(100),
  stateSnapshot: z.record(z.string(), z.unknown()).optional().default({}),
  clientRequestId: z.string().trim().min(8).max(120),
});

export const reliabilityLogSchema = z.object({
  labSlug: z.string().trim().min(2).max(60),
  projectReference: meaningfulString("a redacted project or scenario reference", 3, 120),
  disciplineSlug: z.enum(DISCIPLINE_SLUGS),
  workflowStage: meaningfulString("the workflow stage", 3, 120),
  riskFinding: meaningfulString("the AI risk or trap finding", 6, 600),
  verificationCheck: meaningfulString("your deterministic or source verification check", 6, 600),
  humanSignoffOwner: meaningfulString("the qualified human sign-off role", 2, 100),
  confidenceLevel: z.enum(["low", "moderate", "high"]),
  clientRequestId: z.string().trim().min(8).max(120),
});

export const issueCertificateSchema = z.object({
  disciplineSlug: z.enum(DISCIPLINE_SLUGS),
  tierBadge: z.enum(["explorer", "practitioner", "architect"]),
  clientRequestId: z.string().trim().min(8).max(120),
});

export const updatePreferencesSchema = z.object({
  primaryDiscipline: z.enum(DISCIPLINE_SLUGS).optional(),
  activeState: z.enum(AUSTRALIAN_STATES).optional(),
});

export function formatZodErrors(error: z.ZodError): {
  message: string;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  const firstMessage =
    error.issues[0]?.message ??
    "Please review the highlighted fields and try again.";
  return { message: firstMessage, fieldErrors };
}
