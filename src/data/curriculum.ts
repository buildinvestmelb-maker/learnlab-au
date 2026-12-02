import type { CareerRole, DisciplineSlug, LabSlug, SeniorityTier } from "@/types/learnlab";

export interface CalibrationCard {
  id: string;
  code: string;
  prompt: string;
  visualCaption: string;
  visualDiagram: "tokens" | "math" | "grounding" | "redaction" | "governance";
  options: Array<{ label: string; correct: boolean; explanation: string }>;
}

export interface CurriculumModuleMeta {
  slug: LabSlug;
  sheetCode: string;
  order: number;
  stage: 1 | 2 | 3;
  stageLabel: string;
  title: string;
  shortTitle: string;
  minutes: number;
  visualFormat: string;
  oneLineGoal: string;
  mapX: number; // SVG coordinate 0..1000
  mapY: number; // SVG coordinate 0..340
}

export interface CapstoneTrapNode {
  id: string;
  stageCode: string;
  disciplineLabel: string;
  handoffSummary: string;
  isTrap: boolean;
  diagnosticDetail: string;
}

export const CALIBRATION_CARDS: CalibrationCard[] = [
  {
    id: "cal-1",
    code: "C-01",
    prompt: "You drop a 180-page planning scheme + QS tender PDF into one chat and ask for a single clause buried on page 92. What happens visually inside the model?",
    visualCaption: "Context Window Attention Curve",
    visualDiagram: "tokens",
    options: [
      {
        label: "Attention dips in the middle of very long contexts, making buried exclusions easier to miss",
        correct: true,
        explanation: "Correct — splitting packs into focused chunks and demanding page citations prevents lost-in-the-middle blind spots.",
      },
      {
        label: "The model reads every page with identical 100% precision regardless of length",
        correct: false,
        explanation: "Attention degrades in the middle of huge single prompts; chunking and targeted retrieval solve this.",
      },
      {
        label: "It automatically runs an Excel macro on page 92",
        correct: false,
        explanation: "Language models predict text tokens unless explicitly connected to deterministic tools.",
      },
    ],
  },
  {
    id: "cal-2",
    code: "C-02",
    prompt: "You need an exact Residual Land Value (RLV) and GST Margin Scheme calculation for an IC paper. Where should the arithmetic run?",
    visualCaption: "Probabilistic Tokens vs. Deterministic Engine",
    visualDiagram: "math",
    options: [
      {
        label: "Inside a deterministic financial engine (Excel / Feaso Lab. DA), with AI only extracting cited inputs",
        correct: true,
        explanation: "Spot on — zero AI arithmetic keeps circular debt interest, RLV, and GST margin calculations audit-proof.",
      },
      {
        label: "Directly inside standard AI chat using high creativity so it finds upside",
        correct: false,
        explanation: "Probabilistic token prediction drifts on circular financial formulas and can invent plausible-looking totals.",
      },
      {
        label: "Ask the AI twice and average its two answers",
        correct: false,
        explanation: "Averaging two probabilistic estimates is still not an auditable financial calculation.",
      },
    ],
  },
  {
    id: "cal-3",
    code: "C-03",
    prompt: "Which change most reliably stops an AI summary from inventing zoning exemptions?",
    visualCaption: "Blind Chat vs. Source-Grounded Citations",
    visualDiagram: "grounding",
    options: [
      {
        label: "Attach the actual gazetted Schedule PDF, require exact clause citations, and instruct it to print [UNSPECIFIED] when absent",
        correct: true,
        explanation: "Yes — grounding outputs to explicit source coordinates with an abstain rule slashes hallucination.",
      },
      {
        label: "Add 'be 100% accurate and never make mistakes' to the end of a one-line prompt",
        correct: false,
        explanation: "Polite warnings alone cannot supply missing local planning schedules.",
      },
      {
        label: "Increase temperature so the model thinks more broadly",
        correct: false,
        explanation: "Higher temperature increases randomness and fabrication risk.",
      },
    ],
  },
  {
    id: "cal-4",
    code: "C-04",
    prompt: "Before testing a commercial tender comparison in an AI workflow, what must happen to vendor pricing, tenant PII, and unlodged drawings?",
    visualCaption: "RICS 2026 Confidentiality & Redaction Gate",
    visualDiagram: "redaction",
    options: [
      {
        label: "Redact personal identifiers, off-market vendor prices, and confidential margins first, and confirm approved workspace privacy settings",
        correct: true,
        explanation: "Exactly right — redaction before prompting protects client IP, commercial-in-confidence tenders, and RICS 2026 compliance.",
      },
      {
        label: "Paste everything unredacted as long as you delete the chat tab afterwards",
        correct: false,
        explanation: "Deleting a browser tab does not undo unapproved disclosure of confidential third-party data.",
      },
      {
        label: "Only remove the street number and leave all client emails intact",
        correct: false,
        explanation: "Personal emails, phone numbers, and confidential commercial pricing must all be sanitised.",
      },
    ],
  },
  {
    id: "cal-5",
    code: "C-05",
    prompt: "Your team wants to scale an AI lease-abstracting workflow across 40 commercial assets. What governance pattern holds up at Board & RICS audit?",
    visualCaption: "Practice Governance & Written Reliability Log",
    visualDiagram: "governance",
    options: [
      {
        label: "Versioned team SKILL.md playbook, read-only document boundary, dip-sampling checks, Written Reliability Log, and qualified human sign-off",
        correct: true,
        explanation: "Expert level — structured playbooks, dip-sampling, and human sign-off create repeatable, inspectable trust.",
      },
      {
        label: "Give the AI direct write access to the live accounting ledger so nobody has to check it",
        correct: false,
        explanation: "Unchecked write access to live financial or statutory systems creates severe operational liability.",
      },
      {
        label: "Let every analyst invent their own secret prompts without tracking accuracy",
        correct: false,
        explanation: "Unmeasured ad-hoc prompting hides systematic errors across a portfolio.",
      },
    ],
  },
];

export const CURRICULUM_MODULES: CurriculumModuleMeta[] = [
  {
    slug: "token-context",
    sheetCode: "LL-01",
    order: 1,
    stage: 1,
    stageLabel: "Stage 1 · AI Understanding",
    title: "Token & Context Window Visualiser",
    shortTitle: "Tokens & Context",
    minutes: 8,
    visualFormat: "Interactive Slider + Attention Heatmap",
    oneLineGoal: "See how property packs break into tokens and why buried clauses fade in overloaded prompts.",
    mapX: 90,
    mapY: 95,
  },
  {
    slug: "prediction-calculator",
    sheetCode: "LL-02",
    order: 2,
    stage: 1,
    stageLabel: "Stage 1 · AI Understanding",
    title: "Next-Token Prediction vs. Deterministic Calculator",
    shortTitle: "Prediction vs. Math",
    minutes: 8,
    visualFormat: "Temperature Slider + Live Probability Bars",
    oneLineGoal: "Watch probabilistic token sampling drift on RLV and GST margin math while deterministic rules stay exact.",
    mapX: 255,
    mapY: 95,
  },
  {
    slug: "grounding-radar",
    sheetCode: "LL-03",
    order: 3,
    stage: 1,
    stageLabel: "Stage 1 · AI Understanding",
    title: "Hallucination & Grounding Radar",
    shortTitle: "Grounding Radar",
    minutes: 9,
    visualFormat: "Interactive Source-to-Claim Node Graph",
    oneLineGoal: "Flip chunking, citations, and abstain toggles to snap claims to highlighted clauses and eliminate fabrications.",
    mapX: 420,
    mapY: 95,
  },
  {
    slug: "redaction-shield",
    sheetCode: "LL-04",
    order: 4,
    stage: 1,
    stageLabel: "Stage 1 · AI Understanding",
    title: "Redaction & Confidentiality Shield",
    shortTitle: "Redaction Shield",
    minutes: 8,
    visualFormat: "X-Ray Document Masking Canvas",
    oneLineGoal: "Mask off-market terms, tender margins, and PII visually before a single prompt leaves your desk.",
    mapX: 585,
    mapY: 95,
  },
  {
    slug: "prompt-architecture",
    sheetCode: "LL-05",
    order: 5,
    stage: 2,
    stageLabel: "Stage 2 · Applied Property AI",
    title: "Visual Prompt Architecture Canvas",
    shortTitle: "Prompt Canvas",
    minutes: 10,
    visualFormat: "5-Block Builder + Side-by-Side Live Diff",
    oneLineGoal: "Assemble modular prompt blocks tailored to your discipline and watch vague output transform into a cited table.",
    mapX: 220,
    mapY: 205,
  },
  {
    slug: "trap-spotter",
    sheetCode: "LL-06",
    order: 6,
    stage: 2,
    stageLabel: "Stage 2 · Applied Property AI",
    title: "Visual Trap-Spotter & Annotated Diff",
    shortTitle: "Trap-Spotter",
    minutes: 12,
    visualFormat: "Interactive 7-Discipline Schematic Audit",
    oneLineGoal: "Click directly on 3 planted errors in your profession's visual schematic and save a Written Reliability Decision.",
    mapX: 455,
    mapY: 205,
  },
  {
    slug: "workflow-pipeline",
    sheetCode: "LL-07",
    order: 7,
    stage: 2,
    stageLabel: "Stage 2 · Applied Property AI",
    title: "Human-in-the-Loop Workflow Pipeline",
    shortTitle: "Workflow Pipeline",
    minutes: 10,
    visualFormat: "Animated 6-Stage Pipeline Simulator",
    oneLineGoal: "Wire redaction, deterministic checks, and qualified human sign-off gates and simulate failure cascades.",
    mapX: 690,
    mapY: 205,
  },
  {
    slug: "skills-mcp",
    sheetCode: "LL-08",
    order: 8,
    stage: 3,
    stageLabel: "Stage 3 · Expert Practice Architecture",
    title: "Agent Skills (SKILL.md) & MCP Boundaries",
    shortTitle: "Skills & MCP",
    minutes: 12,
    visualFormat: "Interactive Read/Write Boundary Blueprint",
    oneLineGoal: "Design read-only knowledge boundaries, versioned team playbooks, and deterministic tool handoffs.",
    mapX: 330,
    mapY: 310,
  },
  {
    slug: "eval-governance",
    sheetCode: "LL-09",
    order: 9,
    stage: 3,
    stageLabel: "Stage 3 · Expert Practice Architecture",
    title: "20-Case Visual Eval & Risk Matrix",
    shortTitle: "Eval & Governance",
    minutes: 12,
    visualFormat: "20-Cell Eval Grid + RAG Risk Matrix",
    oneLineGoal: "Calibrate dip-sampling rates, accuracy thresholds, and Red/Amber/Green risk tiers for team governance.",
    mapX: 590,
    mapY: 310,
  },
  {
    slug: "handover-capstone",
    sheetCode: "LL-10",
    order: 10,
    stage: 3,
    stageLabel: "Stage 3 · Expert Practice Architecture",
    title: "Cross-Discipline Visual Handover Capstone",
    shortTitle: "Handover Capstone",
    minutes: 15,
    visualFormat: "7-Stage Lifecycle Relay + Certification",
    oneLineGoal: "Audit a multi-consultant project relay calibrated to your seniority and unlock your CPD Skill Portfolio.",
    mapX: 855,
    mapY: 310,
  },
];

export const MODULE_MAP: Record<LabSlug, CurriculumModuleMeta> = Object.fromEntries(
  CURRICULUM_MODULES.map((m) => [m.slug, m])
) as Record<LabSlug, CurriculumModuleMeta>;

export interface SampleCareerPreset {
  id: string;
  label: string;
  subtitle: string;
  headline: string;
  totalYearsExperience: number;
  preferredDiscipline: DisciplineSlug;
  roles: CareerRole[];
  skills: string[];
  calibrationScore: number;
}

export const SAMPLE_CAREER_PRESETS: SampleCareerPreset[] = [
  {
    id: "preset-novice",
    label: "Graduate Town Planner (0–1 yr)",
    subtitle: "First-time AI learner · Starts visually at Stage 1",
    headline: "Graduate Town Planner · Urban Planning & Property Student",
    totalYearsExperience: 1,
    preferredDiscipline: "town-planning",
    roles: [
      {
        id: "r1",
        title: "Graduate Town Planner",
        company: "Bayside Urban Consulting",
        durationLabel: "Feb 2025 - Present (1 yr)",
        years: 1,
        summary: "Assisting with planning scheme research, council RFIs, and ResCode assessments.",
      },
    ],
    skills: ["Town Planning", "Statutory Planning", "GIS", "Planning Schemes"],
    calibrationScore: 1,
  },
  {
    id: "preset-practitioner",
    label: "Quantity Surveyor & Cost Planner (6 yrs)",
    subtitle: "Working practitioner · Prioritises Stage 2 applied audits",
    headline: "Quantity Surveyor | Cost Planning, Tendering & Contract Admin",
    totalYearsExperience: 6,
    preferredDiscipline: "quantity-surveying",
    roles: [
      {
        id: "r1",
        title: "Quantity Surveyor",
        company: "Meridian Cost Consultancy",
        durationLabel: "Mar 2022 - Present (4 yrs)",
        years: 4,
        summary: "CostX takeoffs, 3-bidder tender normalisations, and progress claim audits.",
      },
      {
        id: "r2",
        title: "Assistant Estimator",
        company: "Apex Commercial Builders",
        durationLabel: "Jan 2020 - Feb 2022 (2 yrs)",
        years: 2,
        summary: "Subcontractor trade package pricing and variation reconciliations.",
      },
    ],
    skills: ["Quantity Surveying", "CostX", "Tendering", "Excel", "RICS"],
    calibrationScore: 3,
  },
  {
    id: "preset-executive",
    label: "Development Director (16 yrs)",
    subtitle: "Executive & cross-discipline · Fast-tracks to Stage 2/3 governance",
    headline: "Development Director | Residential & Mixed-Use Acquisitions, Feasibility & Capital",
    totalYearsExperience: 16,
    preferredDiscipline: "feasibility-finance",
    roles: [
      {
        id: "r1",
        title: "Development Director",
        company: "Southern Cross Urban Developments",
        durationLabel: "Jan 2018 - Present (8 yrs)",
        years: 8,
        summary: "Leading $180M residential & BTR pipeline, IC feasibility packs, and Big 4 debt mandates.",
      },
      {
        id: "r2",
        title: "Senior Development Manager",
        company: "Harbourview Property Group",
        durationLabel: "Mar 2013 - Dec 2017 (5 yrs)",
        years: 5,
        summary: "Acquisitions, VCAT planning strategy, builder procurement, and JV waterfalls.",
      },
      {
        id: "r3",
        title: "Project Quantity Surveyor",
        company: "National Cost Partners",
        durationLabel: "Feb 2010 - Feb 2013 (3 yrs)",
        years: 3,
        summary: "Pre-construction cost plans and bank financier QS reporting.",
      },
    ],
    skills: [
      "Development Management",
      "Feasibility",
      "EstateMaster",
      "Acquisitions",
      "Quantity Surveying",
      "AI Governance",
      "RICS",
    ],
    calibrationScore: 4,
  },
];

export function getCapstoneNodesForSeniority(tier: SeniorityTier): CapstoneTrapNode[] {
  const execFocus = tier === "senior" || tier === "executive";
  return [
    {
      id: "cap-1",
      stageCode: "01",
      disciplineLabel: "Town Planning",
      handoffSummary: execFocus
        ? "AI brief claims 'Schedule 3 height bonus applies automatically' — omits mandatory heritage notice."
        : "AI zoning note missed the Heritage Overlay (HO142) requiring public notice.",
      isTrap: true,
      diagnosticDetail:
        "Missing the overlay trigger adds 5+ months of unmodelled holding cost and potential VCAT/LEC appeal risk.",
    },
    {
      id: "cap-2",
      stageCode: "02",
      disciplineLabel: "Architecture",
      handoffSummary: "Door schedule CSV exported cleanly; all Part H8 clear openings >= 820 mm verified in HomeLab. DA.",
      isTrap: false,
      diagnosticDetail: "Clean handover — deterministic geometry checks passed and cited on Plan A101.",
    },
    {
      id: "cap-3",
      stageCode: "03",
      disciplineLabel: "Engineering & ESD",
      handoffSummary: "Borehole BH-03 rock stratum at 1.4 m flagged and transferred as CSV coordinates to QS.",
      isTrap: false,
      diagnosticDetail: "Clean handover — geotechnical anomaly explicitly flagged rather than averaged out.",
    },
    {
      id: "cap-4",
      stageCode: "04",
      disciplineLabel: "Quantity Surveying",
      handoffSummary: execFocus
        ? "AI normalised tender dropped Builder B's $290k rock exclusion and $185k utility headworks from TDC."
        : "AI tender summary picked Bidder B without adding back excluded rock excavation ($290k).",
      isTrap: true,
      diagnosticDetail:
        "Headline tender prices must be normalised deterministically for all exclusions and Provisional Sums before entering feasibility.",
    },
    {
      id: "cap-5",
      stageCode: "05",
      disciplineLabel: "Feasibility & Finance",
      handoffSummary: execFocus
        ? "AI generated IC summary directly computed 21.4% Dev Margin inside chat without updating RLV for the 5-month delay."
        : "AI chat estimated 21% profit margin instead of running the feasibility engine with GST Margin Scheme.",
      isTrap: true,
      diagnosticDetail:
        "All financial metrics (RLV, GST Margin Scheme, IRR, bank covenants) must come strictly from a deterministic model signed off by a qualified lead.",
    },
    {
      id: "cap-6",
      stageCode: "06",
      disciplineLabel: "Construction & Asset",
      handoffSummary: "Redacted defect punch-list and verified lease expiry schedule logged with RICS Written Reliability Decision.",
      isTrap: false,
      diagnosticDetail: "Clean handover — confidential data masked and human sign-off owner assigned.",
    },
  ];
}
