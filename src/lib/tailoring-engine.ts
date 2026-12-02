import type {
  AiReadinessTier,
  CareerRole,
  DisciplineSlug,
  LabSlug,
  SeniorityTier,
  TailoredModulePlan,
} from "@/types/learnlab";

export interface TailoringInput {
  headline: string;
  totalYearsExperience: number;
  roles: CareerRole[];
  skills: string[];
  calibrationScore: number;
  preferredDiscipline?: DisciplineSlug;
}

export interface TailoringOutput {
  seniorityTier: SeniorityTier;
  aiReadinessTier: AiReadinessTier;
  primaryDiscipline: DisciplineSlug;
  secondaryDisciplines: DisciplineSlug[];
  disciplineScores: Record<DisciplineSlug, number>;
  tailoringReasons: string[];
  modulePlan: TailoredModulePlan[];
}

const DISCIPLINE_KEYWORDS: Record<DisciplineSlug, Array<{ term: string; weight: number }>> = {
  "feasibility-finance": [
    { term: "development manager", weight: 22 },
    { term: "development director", weight: 24 },
    { term: "property developer", weight: 24 },
    { term: "acquisitions", weight: 22 },
    { term: "feasibility", weight: 22 },
    { term: "estatemaster", weight: 20 },
    { term: "residual land", weight: 20 },
    { term: "rlv", weight: 16 },
    { term: "property finance", weight: 18 },
    { term: "capital", weight: 12 },
    { term: "valuation", weight: 16 },
    { term: "investment", weight: 12 },
    { term: "analyst", weight: 12 },
    { term: "funds management", weight: 16 },
    { term: "private credit", weight: 16 },
  ],
  "town-planning": [
    { term: "town planner", weight: 26 },
    { term: "town planning", weight: 26 },
    { term: "urban planner", weight: 24 },
    { term: "urban design", weight: 22 },
    { term: "statutory planning", weight: 24 },
    { term: "strategic planning", weight: 20 },
    { term: "vcat", weight: 18 },
    { term: "planning scheme", weight: 18 },
    { term: "zoning", weight: 16 },
    { term: "development assessment", weight: 18 },
    { term: "council", weight: 10 },
    { term: "pia", weight: 12 },
  ],
  "architecture-design": [
    { term: "architect", weight: 26 },
    { term: "architecture", weight: 24 },
    { term: "interior design", weight: 22 },
    { term: "revit", weight: 18 },
    { term: "bim", weight: 16 },
    { term: "autocad", weight: 14 },
    { term: "building designer", weight: 22 },
    { term: "masterplan", weight: 16 },
    { term: "ncc", weight: 14 },
    { term: "floorplan", weight: 14 },
    { term: "ff&e", weight: 16 },
  ],
  "engineering-esd": [
    { term: "structural engineer", weight: 26 },
    { term: "civil engineer", weight: 26 },
    { term: "mep", weight: 22 },
    { term: "esd", weight: 22 },
    { term: "sustainability", weight: 18 },
    { term: "green star", weight: 20 },
    { term: "nabers", weight: 18 },
    { term: "geotechnical", weight: 18 },
    { term: "hydraulics", weight: 16 },
    { term: "traffic engineer", weight: 18 },
    { term: "engineering", weight: 16 },
    { term: "embodied carbon", weight: 16 },
  ],
  "quantity-surveying": [
    { term: "quantity surveyor", weight: 28 },
    { term: "quantity surveying", weight: 28 },
    { term: "cost planner", weight: 24 },
    { term: "cost planning", weight: 22 },
    { term: "costx", weight: 22 },
    { term: "estimator", weight: 22 },
    { term: "estimating", weight: 20 },
    { term: "aiqs", weight: 20 },
    { term: "rics", weight: 12 },
    { term: "progress claim", weight: 16 },
    { term: "bill of quantities", weight: 20 },
    { term: "tender", weight: 12 },
  ],
  "construction-site": [
    { term: "construction manager", weight: 26 },
    { term: "site manager", weight: 26 },
    { term: "contract administrator", weight: 22 },
    { term: "project manager", weight: 16 },
    { term: "builder", weight: 20 },
    { term: "superintendent", weight: 20 },
    { term: "swms", weight: 18 },
    { term: "eot", weight: 16 },
    { term: "delivery", weight: 10 },
    { term: "defect", weight: 14 },
    { term: "programme", weight: 12 },
  ],
  "marketing-asset": [
    { term: "asset manager", weight: 26 },
    { term: "asset management", weight: 26 },
    { term: "leasing", weight: 24 },
    { term: "property manager", weight: 22 },
    { term: "property marketing", weight: 24 },
    { term: "sales director", weight: 18 },
    { term: "project marketing", weight: 22 },
    { term: "facilities", weight: 18 },
    { term: "tenant", weight: 14 },
    { term: "portfolio", weight: 12 },
    { term: "hvac", weight: 14 },
  ],
};

const ALL_DISCIPLINES: DisciplineSlug[] = [
  "feasibility-finance",
  "town-planning",
  "architecture-design",
  "engineering-esd",
  "quantity-surveying",
  "construction-site",
  "marketing-asset",
];

const ALL_LABS: LabSlug[] = [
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
];

const DISCIPLINE_DISPLAY: Record<DisciplineSlug, string> = {
  "feasibility-finance": "Acquisitions, Feasibility & Finance",
  "town-planning": "Town Planning & Urban Design",
  "architecture-design": "Architecture & Interior Design",
  "engineering-esd": "Civil, Structural, MEP & ESD Engineering",
  "quantity-surveying": "Quantity Surveying & Cost Estimating",
  "construction-site": "Construction & Site Management",
  "marketing-asset": "Marketing, Leasing & Asset Management",
};

const SENIORITY_DISPLAY: Record<SeniorityTier, string> = {
  novice: "Novice / Student / Graduate",
  practitioner: "Working Practitioner",
  senior: "Senior Lead / Manager",
  executive: "Executive / Director / Principal",
};

export function computeTailoredPath(input: TailoringInput): TailoringOutput {
  const safeYears = Math.max(0, Math.min(60, Math.round(input.totalYearsExperience || 0)));
  const safeCalibration = Math.max(0, Math.min(5, Math.round(input.calibrationScore || 0)));

  const roleText = input.roles
    .map((r) => `${r.title} ${r.company} ${r.summary}`)
    .join(" ");
  const corpus = `${input.headline} ${roleText} ${input.skills.join(" ")}`.toLowerCase();
  const titleCorpus = `${input.headline} ${input.roles.map((r) => r.title).join(" ")}`.toLowerCase();

  // 1. Score all 7 built-environment disciplines deterministically (0-100)
  const rawScores: Record<DisciplineSlug, number> = {
    "feasibility-finance": 10,
    "town-planning": 10,
    "architecture-design": 10,
    "engineering-esd": 10,
    "quantity-surveying": 10,
    "construction-site": 10,
    "marketing-asset": 10,
  };

  for (const slug of ALL_DISCIPLINES) {
    let score = 12;
    for (const kw of DISCIPLINE_KEYWORDS[slug]) {
      if (corpus.includes(kw.term)) {
        score += kw.weight;
      }
      if (titleCorpus.includes(kw.term)) {
        score += Math.round(kw.weight * 0.45);
      }
    }
    rawScores[slug] = Math.min(100, score);
  }

  const sortedDisciplines = [...ALL_DISCIPLINES].sort(
    (a, b) => rawScores[b] - rawScores[a]
  );

  const topDetected = sortedDisciplines[0] ?? "feasibility-finance";
  const topScore = rawScores[topDetected];

  // Respect explicit user discipline override when no strong signal or when chosen
  const primaryDiscipline: DisciplineSlug =
    input.preferredDiscipline && topScore <= 20
      ? input.preferredDiscipline
      : input.preferredDiscipline &&
          rawScores[input.preferredDiscipline] >= topScore - 15
        ? input.preferredDiscipline
        : topScore > 20
          ? topDetected
          : input.preferredDiscipline ?? "feasibility-finance";

  const secondaryDisciplines = sortedDisciplines
    .filter((d) => d !== primaryDiscipline && rawScores[d] >= 28)
    .slice(0, 2);

  // 2. Compute Career Seniority Tier from years + leadership titles
  const hasExecutiveMarker =
    /\b(director|principal|partner|head of|managing director|ceo|coo|chief|general manager|gm|board|founder)\b/i.test(
      titleCorpus
    );
  const hasSeniorMarker =
    /\b(senior|associate|lead|development manager|project director|manager|superintendent)\b/i.test(
      titleCorpus
    );
  const hasNoviceMarker =
    /\b(student|graduate|intern|cadet|junior|assistant|entry)\b/i.test(titleCorpus);

  let seniorityTier: SeniorityTier = "practitioner";
  if (safeYears >= 13 || (hasExecutiveMarker && safeYears >= 7)) {
    seniorityTier = "executive";
  } else if (safeYears >= 7 || (hasSeniorMarker && safeYears >= 4)) {
    seniorityTier = "senior";
  } else if (safeYears <= 2 || (hasNoviceMarker && safeYears <= 3)) {
    seniorityTier = "novice";
  } else {
    seniorityTier = "practitioner";
  }

  // 3. Compute AI Fluency Readiness Tier from visual calibration + LinkedIn technical/AI skills
  const hasAiTechSkills =
    /\b(python|prompt engineering|ai governance|machine learning|automation|llm|mcp|sql)\b/i.test(
      corpus
    );

  let aiReadinessTier: AiReadinessTier = "ai-novice";
  if (safeCalibration >= 4 || (safeCalibration >= 3 && hasAiTechSkills)) {
    aiReadinessTier = "ai-builder";
  } else if (safeCalibration >= 2 || hasAiTechSkills) {
    aiReadinessTier = "ai-working";
  } else {
    aiReadinessTier = "ai-novice";
  }

  // 4. Build transparent "Why This Path?" reasons referencing real profile inputs
  const tailoringReasons: string[] = [];
  const leadRole = input.roles[0]?.title || input.headline || "Property profile";
  tailoringReasons.push(
    `Career lens: ${SENIORITY_DISPLAY[seniorityTier]} (${safeYears} ${safeYears === 1 ? "yr" : "yrs"} · ${leadRole.slice(0, 56)}).`
  );
  tailoringReasons.push(
    `Primary focus: ${DISCIPLINE_DISPLAY[primaryDiscipline]}${
      secondaryDisciplines.length > 0
        ? ` + adjacent ${secondaryDisciplines.map((d) => DISCIPLINE_DISPLAY[d].split(",")[0]).join(" & ")}.`
        : "."
    }`
  );
  if (aiReadinessTier === "ai-novice") {
    tailoringReasons.push(
      "Starts with Stage 1 visual AI simulators so core mechanics (tokens, hallucination drift, grounding, redaction) click intuitively before applied labs."
    );
  } else if (aiReadinessTier === "ai-working") {
    tailoringReasons.push(
      "Highlights Stage 2 Applied Property AI sandboxes (Prompt Architecture, Trap-Spotter & Pipeline) while keeping Stage 1 visual simulators unlocked for quick verification."
    );
  } else {
    tailoringReasons.push(
      "Fast-tracks Stage 1 foundations into Stage 2/3 governance, Agent Skills (SKILL.md), MCP boundaries, and 20-case visual eval calibration."
    );
  }
  if (seniorityTier === "executive" || seniorityTier === "senior") {
    tailoringReasons.push(
      "Elevates Stage 3 Governance Risk Matrix & Cross-Discipline Handover Capstone for portfolio and team sign-off."
    );
  }

  // 5. Assign tailored status per module across all 10 visual modules
  const modulePlan: TailoredModulePlan[] = ALL_LABS.map((slug) => {
    const isStage1 =
      slug === "token-context" ||
      slug === "prediction-calculator" ||
      slug === "grounding-radar" ||
      slug === "redaction-shield";
    const isStage2 =
      slug === "prompt-architecture" ||
      slug === "trap-spotter" ||
      slug === "workflow-pipeline";

    if (aiReadinessTier === "ai-novice") {
      if (slug === "token-context") {
        return {
          slug,
          status: "recommended-start",
          rationale: "Best visual starting point to see how AI reads long property packs.",
        };
      }
      if (isStage1 || isStage2) {
        return {
          slug,
          status: "core-priority",
          rationale: isStage1
            ? "Core visual mental model before applying AI to live projects."
            : "Hands-on applied sandbox calibrated to your discipline.",
        };
      }
      return {
        slug,
        status:
          seniorityTier === "executive" || seniorityTier === "senior"
            ? "core-priority"
            : "advanced-stretch",
        rationale:
          seniorityTier === "executive" || seniorityTier === "senior"
            ? "Essential leadership governance and cross-team handover lab."
            : "Optional expert module once Stage 1 & Stage 2 feel natural.",
      };
    }

    if (aiReadinessTier === "ai-working") {
      if (slug === "redaction-shield") {
        return {
          slug,
          status: "core-priority",
          rationale: "Mandatory RICS 2026 visual redaction and confidentiality drill.",
        };
      }
      if (isStage1) {
        return {
          slug,
          status: "fast-track-optional",
          rationale: "Fast-tracked based on your calibration — open anytime as a visual refresher.",
        };
      }
      if (slug === "trap-spotter" && (seniorityTier === "senior" || seniorityTier === "executive")) {
        return {
          slug,
          status: "recommended-start",
          rationale: "Jump straight into spotting realistic errors in your discipline.",
        };
      }
      if (slug === "prompt-architecture" && seniorityTier !== "senior" && seniorityTier !== "executive") {
        return {
          slug,
          status: "recommended-start",
          rationale: "Start by building reusable, page-cited workplace prompt blocks.",
        };
      }
      if (isStage2) {
        return {
          slug,
          status: "core-priority",
          rationale: "Core applied workflow lab matched to your experience.",
        };
      }
      return {
        slug,
        status:
          seniorityTier === "executive" || seniorityTier === "senior"
            ? "core-priority"
            : "advanced-stretch",
        rationale:
          seniorityTier === "executive" || seniorityTier === "senior"
            ? "Prioritised for senior oversight, risk calibration, and team scaling."
            : "Expert extension into team playbooks and 20-case evaluations.",
      };
    }

    // ai-builder
    if (isStage1) {
      return {
        slug,
        status: "fast-track-optional",
        rationale: "Fast-tracked for experienced AI users — available anytime for visual demos.",
      };
    }
    if (slug === "trap-spotter" && seniorityTier !== "executive") {
      return {
        slug,
        status: "recommended-start",
        rationale: "Direct applied audit challenge tailored to your discipline.",
      };
    }
    if (slug === "eval-governance" && seniorityTier === "executive") {
      return {
        slug,
        status: "recommended-start",
        rationale: "Executive start: calibrate firm-wide risk tiers and dip-sampling rates.",
      };
    }
    return {
      slug,
      status: "core-priority",
      rationale: "High-leverage applied & practice architecture lab for your seniority.",
    };
  });

  return {
    seniorityTier,
    aiReadinessTier,
    primaryDiscipline,
    secondaryDisciplines,
    disciplineScores: rawScores,
    tailoringReasons,
    modulePlan,
  };
}
