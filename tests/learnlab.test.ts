import { describe, expect, it } from "vitest";
import { CURRICULUM_MODULES } from "@/data/curriculum";
import { DISCIPLINE_LIST, DISCIPLINES, STATE_CONTEXT } from "@/data/disciplines";
import { hashPassword, signOAuthState, verifyOAuthState, verifyPassword } from "@/lib/auth";
import {
  MAX_LINKEDIN_PDF_BYTES,
  parseLinkedInProfileText,
  validateLinkedInPdfBuffer,
} from "@/lib/linkedin-parser";
import { computeTailoredPath } from "@/lib/tailoring-engine";
import {
  reliabilityLogSchema,
  saveCareerProfileSchema,
  signupSchema,
} from "@/lib/validation";

describe("LinkedIn PDF validation & deterministic career parser", () => {
  it("rejects non-PDF files, empty buffers, invalid headers, and oversized PDFs", () => {
    const validHeader = new TextEncoder().encode("%PDF-1.7\nhello");
    expect(validateLinkedInPdfBuffer("notes.txt", validHeader).valid).toBe(false);
    expect(validateLinkedInPdfBuffer("empty.pdf", new Uint8Array(0)).valid).toBe(false);
    expect(
      validateLinkedInPdfBuffer("fake.pdf", new TextEncoder().encode("not a pdf")).valid
    ).toBe(false);
    expect(
      validateLinkedInPdfBuffer("huge.pdf", new Uint8Array(MAX_LINKEDIN_PDF_BYTES + 1)).valid
    ).toBe(false);
    expect(validateLinkedInPdfBuffer("Profile.pdf", validHeader).valid).toBe(true);
  });

  it("extracts roles, tenure, headline, and built-environment skills from LinkedIn PDF text", () => {
    const samplePdfText = `
      Contact
      alex@example.com
      www.linkedin.com/in/alex-property
      Top Skills
      Development Management
      Feasibility
      EstateMaster
      Quantity Surveying
      Alex Morgan
      Development Director | Residential & Mixed-Use Acquisitions
      Experience
      Harbourview Property Group
      Development Director
      Jan 2018 - Present (8 years)
      Leading feasibility modelling, Big 4 debt mandates, and JV waterfalls.
      Meridian Cost Consultancy
      Senior Quantity Surveyor
      Feb 2012 - Dec 2017 (5 years 10 months)
      CostX cost planning and 3-bidder tender normalisations.
    `;

    const parsed = parseLinkedInProfileText(samplePdfText, "linkedin_pdf");
    expect(parsed.roles.length).toBeGreaterThanOrEqual(2);
    expect(parsed.totalYearsExperience).toBeGreaterThanOrEqual(12);
    expect(parsed.skills).toContain("Feasibility");
    expect(parsed.skills).toContain("Quantity Surveying");
    expect(parsed.headline.toLowerCase()).toContain("development director");
  });
});

describe("Deterministic Novice-to-Expert tailoring engine", () => {
  it("routes a 0-year planning graduate to Stage 1 visual AI foundations first", () => {
    const out = computeTailoredPath({
      headline: "Town Planning Student & Graduate",
      totalYearsExperience: 0,
      roles: [
        {
          id: "r1",
          title: "Graduate Town Planner",
          company: "City Urban Studio",
          durationLabel: "2026 - Present",
          years: 0.5,
          summary: "Planning schemes and ResCode checks",
        },
      ],
      skills: ["Town Planning", "GIS"],
      calibrationScore: 0,
    });

    expect(out.seniorityTier).toBe("novice");
    expect(out.aiReadinessTier).toBe("ai-novice");
    expect(out.primaryDiscipline).toBe("town-planning");
    const first = out.modulePlan.find((m) => m.status === "recommended-start");
    expect(first?.slug).toBe("token-context");
    expect(out.tailoringReasons.length).toBeGreaterThanOrEqual(2);
  });

  it("calibrates a 16-year Development Director to executive governance & fast-tracks Stage 1", () => {
    const out = computeTailoredPath({
      headline: "Development Director | Acquisitions & Feasibility",
      totalYearsExperience: 16,
      roles: [
        {
          id: "r1",
          title: "Development Director",
          company: "Southern Cross Developments",
          durationLabel: "2016 - Present",
          years: 10,
          summary: "Feasibility, RLV, acquisitions, lender covenants",
        },
        {
          id: "r2",
          title: "Senior Quantity Surveyor",
          company: "Cost Partners",
          durationLabel: "2010 - 2016",
          years: 6,
          summary: "Cost planning and tender audits",
        },
      ],
      skills: ["Feasibility", "Quantity Surveying", "AI Governance", "EstateMaster"],
      calibrationScore: 4,
    });

    expect(out.seniorityTier).toBe("executive");
    expect(out.aiReadinessTier).toBe("ai-builder");
    expect(out.primaryDiscipline).toBe("feasibility-finance");
    expect(out.secondaryDisciplines).toContain("quantity-surveying");
    const tokenPlan = out.modulePlan.find((m) => m.slug === "token-context");
    expect(tokenPlan?.status).toBe("fast-track-optional");
    const startPlan = out.modulePlan.find((m) => m.status === "recommended-start");
    expect(startPlan?.slug).toBe("eval-governance");
  });
});

describe("Input validation, auth security & curriculum completeness", () => {
  it("rejects empty, malformed, negative, and symbol-only inputs politely", () => {
    expect(
      signupSchema.safeParse({
        fullName: "!@#$%^&*()",
        email: "not-an-email",
        password: "short",
      }).success
    ).toBe(false);

    expect(
      saveCareerProfileSchema.safeParse({
        sourceType: "manual",
        headline: "Valid Role",
        totalYearsExperience: -999,
        roles: [],
        skills: [],
        calibrationAnswers: [],
        calibrationScore: 0,
        clientRequestId: "req_12345678",
      }).success
    ).toBe(false);

    expect(
      saveCareerProfileSchema.safeParse({
        sourceType: "manual",
        headline: "Valid Role",
        totalYearsExperience: 9999,
        roles: [],
        skills: [],
        calibrationAnswers: [],
        calibrationScore: 0,
        clientRequestId: "req_12345678",
      }).success
    ).toBe(false);

    expect(
      reliabilityLogSchema.safeParse({
        labSlug: "trap-spotter",
        projectReference: "!@#$%^&*()",
        disciplineSlug: "feasibility-finance",
        workflowStage: "Audit",
        riskFinding: "!!!",
        verificationCheck: "Checked model",
        humanSignoffOwner: "Director",
        confidenceLevel: "moderate",
        clientRequestId: "req_12345678",
      }).success
    ).toBe(false);
  });

  it("hashes passwords with scrypt and signs/verifies OAuth CSRF state safely", () => {
    const hash = hashPassword("StrongPass123!");
    expect(verifyPassword("StrongPass123!", hash)).toBe(true);
    expect(verifyPassword("WrongPass!", hash)).toBe(false);

    const signed = signOAuthState("nonce-abc-123");
    expect(verifyOAuthState(signed)).toBe("nonce-abc-123");
    expect(verifyOAuthState(`${signed}tampered`)).toBeNull();
  });

  it("ships complete 7 disciplines, 8 AU states + Global, and all 10 visual modules with sign-off guardrails", () => {
    expect(DISCIPLINE_LIST).toHaveLength(7);
    expect(Object.keys(STATE_CONTEXT)).toHaveLength(9);
    expect(CURRICULUM_MODULES).toHaveLength(10);

    for (const d of DISCIPLINE_LIST) {
      expect(DISCIPLINES[d.slug].signOffNotice.toLowerCase()).toContain("sign-off");
      expect(DISCIPLINES[d.slug].trapLab.hotspots.filter((h) => h.isTrap)).toHaveLength(3);
      expect(DISCIPLINES[d.slug].promptLab.structuredRows.length).toBeGreaterThanOrEqual(4);
    }
  });
});
