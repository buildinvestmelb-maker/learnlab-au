import type { AustralianState, DisciplineSlug } from "@/types/learnlab";

export interface PromptBlockData {
  weakPrompt: string;
  weakOutput: string[];
  structuredRows: Array<{
    field: string;
    value: string;
    citation: string;
    deterministicCheck: string;
  }>;
  workplacePromptTemplate: string;
}

export interface VisualTrapHotspot {
  id: string;
  label: string;
  metricBadge: string;
  x: number; // 0..100 SVG percent coordinate
  y: number; // 0..100 SVG percent coordinate
  isTrap: boolean;
  aiClaim: string;
  actualTruth: string;
  impactTag: string;
}

export interface DisciplineMeta {
  slug: DisciplineSlug;
  code: string;
  label: string;
  shortLabel: string;
  signOffOwner: string;
  signOffNotice: string;
  companionTool: "feasolab-au" | "homelab-au" | "cutsheet-au";
  promptLab: PromptBlockData;
  trapLab: {
    scenarioTitle: string;
    diagramKind:
      | "rlv-waterfall"
      | "zoning-parcel"
      | "floorplan-ncc"
      | "clash-matrix"
      | "qs-bidder-grid"
      | "site-elevation"
      | "lease-energy";
    sourceDocumentLabel: string;
    hotspots: VisualTrapHotspot[];
  };
  skillMdPreview: string;
}

export const STATE_CONTEXT: Record<
  AustralianState,
  { code: AustralianState; label: string; planningFramework: string; statutoryNote: string }
> = {
  VIC: {
    code: "VIC",
    label: "Victoria",
    planningFramework: "VPPs, Clause 55 / ResCode & VCAT",
    statutoryNote: "GAIC / ICP levies, Windfall Gains Tax & VIC transfer duty",
  },
  NSW: {
    code: "NSW",
    label: "New South Wales",
    planningFramework: "EP&A Act, Housing SEPP & NSW LEC",
    statutoryNote: "Housing & Productivity Contribution (HPC), s7.11/s7.12 & BASIX",
  },
  QLD: {
    code: "QLD",
    label: "Queensland",
    planningFramework: "Planning Act 2016 & City Plan",
    statutoryNote: "Adopted Infrastructure Charges Notice (ICN) & QDC siting",
  },
  WA: {
    code: "WA",
    label: "Western Australia",
    planningFramework: "R-Codes Vol 1 & 2, DAP & WAPC",
    statutoryNote: "Development Contribution Plans (DCP) & MRIT",
  },
  SA: {
    code: "SA",
    label: "South Australia",
    planningFramework: "Planning & Design Code (PlanSA)",
    statutoryNote: "Open space contributions & SA transfer duty",
  },
  TAS: {
    code: "TAS",
    label: "Tasmania",
    planningFramework: "Tasmanian Planning Scheme (TPS)",
    statutoryNote: "TasWater headworks & council scheme overlays",
  },
  ACT: {
    code: "ACT",
    label: "Australian Capital Territory",
    planningFramework: "Territory Plan 2023",
    statutoryNote: "Lease Variation Charge (LVC) & crown lease conditions",
  },
  NT: {
    code: "NT",
    label: "Northern Territory",
    planningFramework: "NT Planning Scheme 2020",
    statutoryNote: "Infrastructure contribution schemes & cyclone wind ratings",
  },
  GLOBAL: {
    code: "GLOBAL",
    label: "International / Global",
    planningFramework: "Local Statutory Zoning & Building Code",
    statutoryNote: "Jurisdiction-specific tax, development levies & RICS 2026 standard",
  },
};

export const DISCIPLINES: Record<DisciplineSlug, DisciplineMeta> = {
  "feasibility-finance": {
    slug: "feasibility-finance",
    code: "D-01",
    label: "Acquisitions, Feasibility & Finance",
    shortLabel: "Feasibility & Finance",
    signOffOwner: "Development Director / API Valuer / Financier",
    signOffNotice:
      "AI outputs are working pre-feasibility extracts only — never licensed financial advice, bank credit approval, ATO tax rulings, or formal API valuations. Every total, GST margin calculation, IRR, and RLV requires a deterministic engine and qualified human sign-off.",
    companionTool: "feasolab-au",
    promptLab: {
      weakPrompt: "Check this site IM and tell me if the deal makes 20% profit.",
      weakOutput: [
        "Looks profitable! Based on typical townhouse builds around $3,200/m², you should achieve roughly 22% margin and $4.2M profit.",
        "GST is approximately 10% of costs, and land holding interest is minimal over 18 months.",
      ],
      structuredRows: [
        {
          field: "Asking Land Price & Terms",
          value: "$6,800,000 · 10% deposit · 12-month settlement",
          citation: "Site IM p. 4 · Key Terms",
          deterministicCheck: "Feed to Feaso Lab. DA RLV solver (do not compute in LLM)",
        },
        {
          field: "GST Treatment Trigger",
          value: "Margin Scheme eligibility flagged — verify vendor contract box",
          citation: "Draft Contract Spec. Cond. 14, p. 22",
          deterministicCheck: "Verify via ATO Margin Scheme engine + tax adviser",
        },
        {
          field: "Pre-Sale Senior Debt Cover",
          value: "80% Net Pre-Sale Cover required (net of GST & selling fees)",
          citation: "Term Sheet Draft cl. 5.2, p. 3",
          deterministicCheck: "Test in Lender Covenant Audit (< 50 ms deterministic)",
        },
        {
          field: "Missing / Unverified Data",
          value: "Geotech rock allowance & council levy absent — marked [UNSPECIFIED]",
          citation: "Not found in supplied pack",
          deterministicCheck: "Obtain QS benchmark before IC submission",
        },
      ],
      workplacePromptTemplate: `ROLE: Australian Property Acquisitions & Feasibility Analyst.
JURISDICTION: {{STATE}} statutory tax, transfer duty, and levy framework.
SOURCE RULE: Extract figures ONLY from the attached redacted IM and Term Sheet. Cite exact page/clause for every row. Write [UNSPECIFIED] if absent — never estimate $/m² build rates or calculate RLV/IRR/GST inside chat.
OUTPUT SCHEMA: Return a 4-column table [Assumption | Extracted Value | Page/Clause Citation | Deterministic Verification Step] ready to paste into our feasibility engine.`,
    },
    trapLab: {
      scenarioTitle: "24-Townhouse Acquisition — AI Feasibility Summary vs. Model",
      diagramKind: "rlv-waterfall",
      sourceDocumentLabel: "Redacted IM + Lender Term Sheet (VIC)",
      hotspots: [
        {
          id: "ff-trap-1",
          label: "Land Cost Line",
          metricBadge: "$6.8M + $6.8M",
          x: 18,
          y: 34,
          isTrap: true,
          aiClaim: "AI listed land purchase under both Acquisition Costs and Stage 1 Drawdown.",
          actualTruth:
            "Double-counted $6.8M land acquisition inflates TDC by 31% and wrecks Margin %.",
          impactTag: "Trap · Double Count",
        },
        {
          id: "ff-trap-2",
          label: "GST Margin Base",
          metricBadge: "1/11th of GRV",
          x: 48,
          y: 52,
          isTrap: true,
          aiClaim: "AI applied 1/11th GST to full Gross Realisation ($26.4M).",
          actualTruth:
            "Under the GST Margin Scheme, GST applies to (Sale Price − Original Acquisition Price), not full GRV — a ~$618k cashflow distortion.",
          impactTag: "Trap · Tax Math",
        },
        {
          id: "ff-trap-3",
          label: "DA Delay Holding Burn",
          metricBadge: "$0 / mo",
          x: 78,
          y: 38,
          isTrap: true,
          aiClaim: "AI assumed 0 holding interest during a 6-month VCAT approval delay.",
          actualTruth:
            "Unmodelled debt interest, land tax, and rates burn ~$54,000/month ($324k total) directly out of equity.",
          impactTag: "Trap · Hidden Burn",
        },
        {
          id: "ff-safe-1",
          label: "Deposit Schedule",
          metricBadge: "10% Cited p.4",
          x: 50,
          y: 82,
          isTrap: false,
          aiClaim: "10% deposit paid on contract exchange (IM p. 4).",
          actualTruth: "Verified — matches Contract of Sale Particulars exactly.",
          impactTag: "Verified Source",
        },
      ],
    },
    skillMdPreview: `# SKILL: au-feasibility-intake
mode: read-only-extraction
deterministic_handoff: feasolab-au
rules:
  - cite_exact_page_and_clause: required
  - llm_arithmetic: forbidden
  - flag_gst_margin_scheme_clause: required
  - sign_off_gate: Development Director / API Valuer`,
  },

  "town-planning": {
    slug: "town-planning",
    code: "D-02",
    label: "Town Planning & Urban Design",
    shortLabel: "Town Planning",
    signOffOwner: "Registered Town Planner (MPIA)",
    signOffNotice:
      "Statutory planning timeframes, overlay triggers, notice exemptions, and merit submissions always require verification against official gazetted planning schemes and qualified planner sign-off.",
    companionTool: "cutsheet-au",
    promptLab: {
      weakPrompt: "Summarise what I can build on this Mixed Use Zone site.",
      weakOutput: [
        "Mixed Use Zone allows up to 6 storeys with minimal setbacks and is generally exempt from public notice.",
        "Car parking can usually be waived near public transport without a formal reduction application.",
      ],
      structuredRows: [
        {
          field: "Zone & Schedule Height",
          value: "MUZ Schedule 2 — Preferred max 14.5 m (4 storeys), mandatory street wall 11.0 m",
          citation: "Planning Scheme cl. 32.04-s2, p. 2",
          deterministicCheck: "Cross-check against live state planning map",
        },
        {
          field: "Overlay Controls",
          value: "HO142 (Heritage) + SBO (Special Building Overlay — flood floor level)",
          citation: "Property Planning Report p. 1 & cl. 44.05",
          deterministicCheck: "Confirm referral authority (Melbourne Water / Heritage)",
        },
        {
          field: "Notice & Review Trigger",
          value: "NOT exempt — Heritage demolition & parking reduction trigger third-party notice",
          citation: "cl. 43.01-4 & cl. 52.06-3",
          deterministicCheck: "Add 45–60 statutory days to programme",
        },
        {
          field: "Open Space / Contribution",
          value: "5% public open space contribution on 3+ lot subdivision",
          citation: "cl. 53.01 Schedule, p. 1",
          deterministicCheck: "Pass % to feasibility statutory levy input",
        },
      ],
      workplacePromptTemplate: `ROLE: Senior Statutory Town Planner ({{STATE}}).
SOURCE RULE: Extract controls ONLY from the attached Planning Property Report and Scheme Schedule PDFs. Cite exact clause number for every control. Never assume notice exemption or height bonuses unless explicitly printed in the Schedule.
OUTPUT SCHEMA: Table [Control | Statutory Rule | Mandatory vs. Discretionary | Clause Ref | Referral / Notice Trigger].`,
    },
    trapLab: {
      scenarioTitle: "Infill Corner Lot — AI Zoning Summary vs. Overlay Plan",
      diagramKind: "zoning-parcel",
      sourceDocumentLabel: "Gazetted Planning Property Report + Draft Permit",
      hotspots: [
        {
          id: "tp-trap-1",
          label: "Floodway Fringe (SBO)",
          metricBadge: "Omitted Overlay",
          x: 24,
          y: 36,
          isTrap: true,
          aiClaim: "AI summary listed only the primary Residential Growth Zone.",
          actualTruth:
            "Southern 38% of the lot sits in a Special Building Overlay requiring +600 mm finished floor level and drainage referral.",
          impactTag: "Trap · Missed Overlay",
        },
        {
          id: "tp-trap-2",
          label: "Clause 52.06 Notice",
          metricBadge: "Claimed Exempt",
          x: 68,
          y: 30,
          isTrap: true,
          aiClaim: "AI stated the 4-bay parking shortfall is exempt from public notice.",
          actualTruth:
            "Parking reduction triggers full public notice and third-party appeal rights (6+ months risk).",
          impactTag: "Trap · Statutory Error",
        },
        {
          id: "tp-trap-3",
          label: "Height Datum (AHD)",
          metricBadge: "13.5m vs 11.0m",
          x: 74,
          y: 68,
          isTrap: true,
          aiClaim: "AI cited the general zone 13.5 m height limit.",
          actualTruth:
            "Schedule 4 overrides the parent zone with a mandatory 11.0 m cap from natural ground level.",
          impactTag: "Trap · Schedule Override",
        },
        {
          id: "tp-safe-1",
          label: "Lot Area Check",
          metricBadge: "1,140 m² Verified",
          x: 28,
          y: 76,
          isTrap: false,
          aiClaim: "Total parcel area 1,140 m² across Title Plan Lot 2.",
          actualTruth: "Verified — matches Title Plan and cadastre boundary.",
          impactTag: "Verified Source",
        },
      ],
    },
    skillMdPreview: `# SKILL: au-planning-overlay-audit
mode: read-only-extraction
deterministic_handoff: cutsheet-au
rules:
  - extract_all_schedule_overrides: required
  - never_assume_notice_exemption: required
  - cite_exact_clause_number: required
  - sign_off_gate: Registered Town Planner (MPIA)`,
  },

  "architecture-design": {
    slug: "architecture-design",
    code: "D-03",
    label: "Architecture & Interior Design",
    shortLabel: "Architecture",
    signOffOwner: "Registered Architect / Building Surveyor",
    signOffNotice:
      "NCC 2022/2025 compliance, Livable Housing clearances, fire-separation assemblies, and accessible doorway widths require deterministic geometric checks and qualified architect/surveyor sign-off.",
    companionTool: "homelab-au",
    promptLab: {
      weakPrompt: "Check if this townhouse ground floor meets NCC Livable Housing rules.",
      weakOutput: [
        "The ground floor looks well laid out and spacious, with good open-plan flow and standard 820 mm doors meeting NCC accessibility standards.",
      ],
      structuredRows: [
        {
          field: "Entry & Internal Doorways",
          value: "Door D-04 (WC) shows 780 mm leaf (~740 mm clear) — FAILS >= 820 mm clear rule",
          citation: "Door Schedule Rev C, Row 4 · NCC Part H8",
          deterministicCheck: "Run deterministic clear-width check in HomeLab. DA",
        },
        {
          field: "Connecting Corridor Width",
          value: "Hallway H-01 annotated 960 mm — FAILS >= 1000 mm clear minimum",
          citation: "Ground Plan A101 Grid B–C",
          deterministicCheck: "Adjust wall setout +50 mm before DA issue",
        },
        {
          field: "Ground-Level Sanitary Clear Space",
          value: "900 × 1200 mm clear zone in front of pan confirmed on Plan A101",
          citation: "Plan A101 Wet Area Detail · Livable Housing Std",
          deterministicCheck: "Verify vanity projection does not encroach zone",
        },
        {
          field: "NSA / GFA Efficiency Ratio",
          value: "Calculated outside LLM from BIM CSV export — [RUN DETERMINISTIC CHECK]",
          citation: "Room Area Schedule CSV",
          deterministicCheck: "Export BIM CSV to deterministic area checker",
        },
      ],
      workplacePromptTemplate: `ROLE: Australian Architectural Compliance Reviewer (NCC 2022 Part H8 & {{STATE}} Siting).
SOURCE RULE: Cross-check ONLY the attached Room & Door Schedule CSV against explicit NCC numeric thresholds (>= 820 mm clear door opening, >= 1000 mm corridor, >= 900x1200 mm ground WC clear space). Flag any unlabelled dimension as [VERIFY ON DRAWING].
OUTPUT SCHEMA: Table [Element ID | Scheduled Dim | NCC Clause Threshold | Pass/Fail/Verify | Drawing Ref].`,
    },
    trapLab: {
      scenarioTitle: "Class 1a Residence — AI Door Schedule vs. NCC Floorplan",
      diagramKind: "floorplan-ncc",
      sourceDocumentLabel: "Plan A101 + Door Schedule CSV (NCC 2022 Part H8)",
      hotspots: [
        {
          id: "ar-trap-1",
          label: "WC Door D-04",
          metricBadge: "780 mm Leaf",
          x: 24,
          y: 34,
          isTrap: true,
          aiClaim: "AI reported all doors compliant because a 820 mm standard spec was in the header.",
          actualTruth:
            "Door D-04 has a 780 mm leaf (~740 mm clear opening), failing the >= 820 mm clear doorway mandate.",
          impactTag: "Trap · NCC Part H8",
        },
        {
          id: "ar-trap-2",
          label: "Entry Corridor",
          metricBadge: "920 mm Clear",
          x: 54,
          y: 50,
          isTrap: true,
          aiClaim: "AI ignored wall lining thickness and passed the 1000 mm structural frame width.",
          actualTruth:
            "Finished plasterboard reduces clear passage to 920 mm — failing the >= 1000 mm corridor requirement.",
          impactTag: "Trap · Lining Deduction",
        },
        {
          id: "ar-trap-3",
          label: "Garage Frontage %",
          metricBadge: "54% Lot Width",
          x: 80,
          y: 72,
          isTrap: true,
          aiClaim: "AI approved the double garage on a 10.5 m frontage lot.",
          actualTruth:
            "5.7 m garage opening equals 54.3% of lot frontage, breaching the Estate DAP 50% maximum rule.",
          impactTag: "Trap · Estate DAP Gate",
        },
        {
          id: "ar-safe-1",
          label: "Ceiling Height",
          metricBadge: "2,700 mm Pass",
          x: 28,
          y: 74,
          isTrap: false,
          aiClaim: "Ground habitable rooms at 2,700 mm finished ceiling height.",
          actualTruth: "Verified — exceeds 2,400 mm NCC minimum habitable height.",
          impactTag: "Verified Source",
        },
      ],
    },
    skillMdPreview: `# SKILL: au-ncc-schedule-audit
mode: read-only-extraction
deterministic_handoff: homelab-au
rules:
  - distinguish_leaf_width_vs_clear_opening: required
  - check_gate1_estate_dap_and_gate2_ncc: required
  - cite_drawing_and_schedule_id: required
  - sign_off_gate: Registered Architect / Building Surveyor`,
  },

  "engineering-esd": {
    slug: "engineering-esd",
    code: "D-04",
    label: "Civil, Structural, MEP & ESD Engineering",
    shortLabel: "Engineering & ESD",
    signOffOwner: "Chartered Engineer (CPEng / RPEQ / BLA)",
    signOffNotice:
      "Structural load paths, geotechnical bearing capacities, hydraulic/stormwater sizing, and Green Star / NABERS certifications must strictly use engineered calculation software and Chartered Engineer sign-off.",
    companionTool: "cutsheet-au",
    promptLab: {
      weakPrompt: "Read the geotech and services reports and tell me if there are any clashes.",
      weakOutput: [
        "Soil conditions are generally moderate clay suitable for standard slab footings, and services appear coordinated across levels.",
      ],
      structuredRows: [
        {
          field: "Geotech Borehole BH-03",
          value: "Basalt rock encountered at 1.4 m depth — heavy hydraulic ripping required",
          citation: "Geotech Report Rev 2, Borelog BH-03 p. 19",
          deterministicCheck: "Quantify rock volume m³ in civil model + flag to QS",
        },
        {
          field: "Structural / Mech Clash",
          value: "450 mm transfer beam at Grid D2 conflicts with 400 mm supply duct soffit",
          citation: "Struct S-204 vs. Mech M-108",
          deterministicCheck: "Verify clearance in federated BIM clash detection",
        },
        {
          field: "ESD Embodied Carbon Credit",
          value: "30% Portland cement replacement required for Green Star Buildings v1.1 claim",
          citation: "ESD Strategy Report cl. 6.2, p. 14",
          deterministicCheck: "Confirm mix availability & cure schedule with Structural Eng",
        },
        {
          field: "Stormwater OSD Volume",
          value: "42 m³ detention tank noted — final orifice calc [ENGINEER SOFTWARE ONLY]",
          citation: "Civil Concept C-02",
          deterministicCheck: "Run DRAINS/MUSIC deterministic hydrology model",
        },
      ],
      workplacePromptTemplate: `ROLE: Built-Environment Engineering Coordination Analyst ({{STATE}}).
SOURCE RULE: Extract ONLY verbatim borehole depths, beam/duct invert levels, and Green Star credit targets from the attached consultant reports. Cite exact drawing/page references. Never calculate structural loads, footing sizes, or stormwater volumes inside chat.
OUTPUT SCHEMA: Table [Discipline Pair | Potential Clash / Constraint | Exact Drawing/Page Ref | Action Owner].`,
    },
    trapLab: {
      scenarioTitle: "Mid-Rise Podium — AI Services Summary vs. Clash Matrix",
      diagramKind: "clash-matrix",
      sourceDocumentLabel: "Geotech + Structural S-204 + Mechanical M-108 + ESD",
      hotspots: [
        {
          id: "en-trap-1",
          label: "Borehole BH-03 Rock",
          metricBadge: "Basalt @ 1.4 m",
          x: 22,
          y: 34,
          isTrap: true,
          aiClaim: "AI summarised boreholes BH-01 and BH-02 as 'uniform stiff clay to 4 m'.",
          actualTruth:
            "Borehole BH-03 (p. 19) strikes hard basalt at 1.4 m directly across the basement ramp — major excavation cost cliff.",
          impactTag: "Trap · Missed Borelog",
        },
        {
          id: "en-trap-2",
          label: "Grid D2 Soffit Clash",
          metricBadge: "-180 mm Clearance",
          x: 54,
          y: 44,
          isTrap: true,
          aiClaim: "AI confirmed 2,400 mm clear carpark headroom under Grid D2.",
          actualTruth:
            "Deepened 550 mm transfer beam + 350 mm exhaust duct drops headroom to 2,120 mm, violating AS 2890.1 clearance.",
          impactTag: "Trap · Headroom Clash",
        },
        {
          id: "en-trap-3",
          label: "Green Star Evidence",
          metricBadge: "Unverified Mix",
          x: 80,
          y: 66,
          isTrap: true,
          aiClaim: "AI marked Upfront Carbon credit 'Achieved' based on design intent notes.",
          actualTruth:
            "No concrete EPD certificate or structural curing approval exists yet — credit is 'At Risk', not achieved.",
          impactTag: "Trap · False Green Star",
        },
        {
          id: "en-safe-1",
          label: "Wind Classification",
          metricBadge: "N2 Cited p. 6",
          x: 26,
          y: 76,
          isTrap: false,
          aiClaim: "Site wind classification N2 per AS 4055 (Civil Report p. 6).",
          actualTruth: "Verified — matches structural design criteria schedule.",
          impactTag: "Verified Source",
        },
      ],
    },
    skillMdPreview: `# SKILL: au-engineering-clash-triage
mode: read-only-extraction
deterministic_handoff: cutsheet-au
rules:
  - inspect_every_borehole_individually: required
  - engineering_math_in_llm: forbidden
  - cite_drawing_rev_and_grid: required
  - sign_off_gate: Chartered Engineer (CPEng / RPEQ)`,
  },

  "quantity-surveying": {
    slug: "quantity-surveying",
    code: "D-05",
    label: "Quantity Surveying & Cost Estimating",
    shortLabel: "Quantity Surveying",
    signOffOwner: "Certified Quantity Surveyor (AIQS / MRICS)",
    signOffNotice:
      "Trade $/m² rates, Bill of Quantities totals, provisional sum adjustments, and progress claim certifications must be reconciled in deterministic cost-planning spreadsheets and always require qualified human sign-off by a Certified Quantity Surveyor.",
    companionTool: "feasolab-au",
    promptLab: {
      weakPrompt: "Compare these 3 builder tenders and pick the cheapest one.",
      weakOutput: [
        "Builder B is the clear winner at $9.42M — $480,000 cheaper than Builder A and $610,000 cheaper than Builder C.",
      ],
      structuredRows: [
        {
          field: "Builder B — Rock Excavation",
          value: "EXCLUDED from lump sum — priced at $380/m³ latent rate",
          citation: "Builder B Quals cl. 4.1, p. 11",
          deterministicCheck: "Add QS rock allowance ($290k) to normalise bid",
        },
        {
          field: "Builder B — Authority Headworks",
          value: "EXCLUDED — sewer/water authority charges pushed to Principal",
          citation: "Builder B Exclusions List #14",
          deterministicCheck: "Add $185k utility headworks to normalised sheet",
        },
        {
          field: "Builder B — Provisional Sum (Joinery)",
          value: "$210k PS vs. Builder A's $340k fixed lump sum (under-allowed)",
          citation: "Tender Breakdown Trade 18",
          deterministicCheck: "Reconcile variance in deterministic CostX/Excel matrix",
        },
        {
          field: "Normalised Comparison Total",
          value: "Compute totals ONLY in Excel / CostX after exclusions added",
          citation: "QS Normalisation Rule",
          deterministicCheck: "Human QS verifies arithmetic & contingency",
        },
      ],
      workplacePromptTemplate: `ROLE: Australian Quantity Surveyor Tender Auditor (AIQS / RICS).
SOURCE RULE: Extract ONLY trade inclusions, exclusions, qualifications, and Provisional Sums from the 3 redacted bidder PDFs. Cite exact page/clause for each qualification. Never sum tender totals or declare a lowest bidder inside chat.
OUTPUT SCHEMA: Table [Trade / Risk Item | Bidder A | Bidder B | Bidder C | Citation | Normalisation Flag].`,
    },
    trapLab: {
      scenarioTitle: "3-Bidder Civil & Build Tender — AI Summary vs. Scope Matrix",
      diagramKind: "qs-bidder-grid",
      sourceDocumentLabel: "Redacted Tender Return Pack (Bidders A, B, C)",
      hotspots: [
        {
          id: "qs-trap-1",
          label: "Bidder B Exclusions",
          metricBadge: "-$290k Rock Out",
          x: 24,
          y: 36,
          isTrap: true,
          aiClaim: "AI ranked Bidder B cheapest by comparing headline cover-page prices.",
          actualTruth:
            "Bidder B excluded rock excavation and dewatering (p. 11) — adding ~$290k swings Bidder B above Bidder A.",
          impactTag: "Trap · Scope Gap",
        },
        {
          id: "qs-trap-2",
          label: "Provisional Sum",
          metricBadge: "Under-Allowed",
          x: 56,
          y: 52,
          isTrap: true,
          aiClaim: "AI treated Bidder B's $180k Facade Provisional Sum as a fixed cap.",
          actualTruth:
            "Provisional Sums are non-binding allowances — realistic market cost is $335k (+$155k variation risk).",
          impactTag: "Trap · PS Exposure",
        },
        {
          id: "qs-trap-3",
          label: "Headworks & Protection",
          metricBadge: "Principal Risk",
          x: 80,
          y: 34,
          isTrap: true,
          aiClaim: "AI stated all three bids include statutory connections and adjoining protection.",
          actualTruth:
            "Bidder B pushed Protection Works insurance and authority headworks back to the Principal.",
          impactTag: "Trap · Shifted Risk",
        },
        {
          id: "qs-safe-1",
          label: "Liquidated Damages",
          metricBadge: "$2,500/day Agreed",
          x: 42,
          y: 80,
          isTrap: false,
          aiClaim: "All three tenderers accepted $2,500/day Liquidated Damages (cl. 22).",
          actualTruth: "Verified — no departures logged on LD schedule.",
          impactTag: "Verified Source",
        },
      ],
    },
    skillMdPreview: `# SKILL: au-qs-scope-gap-hunt
mode: read-only-extraction
deterministic_handoff: feasolab-au
rules:
  - extract_every_exclusion_and_provisional_sum: required
  - prohibit_headline_winner_ranking: required
  - cite_bidder_page_and_clause: required
  - sign_off_gate: Certified Quantity Surveyor (AIQS)`,
  },

  "construction-site": {
    slug: "construction-site",
    code: "D-06",
    label: "Construction & Site Management",
    shortLabel: "Construction & Site",
    signOffOwner: "Construction Manager / Superintendent",
    signOffNotice:
      "Safety SWMS compliance, critical-path Extension of Time (EOT) entitlements, and contractual Superintendent directions always require site verification and qualified human sign-off.",
    companionTool: "homelab-au",
    promptLab: {
      weakPrompt: "Write an EOT approval letter from these site diary notes.",
      weakOutput: [
        "We approve your 14-day Extension of Time with full prolongation costs due to rain and slab steel delivery delays.",
      ],
      structuredRows: [
        {
          field: "Inclement Weather Event",
          value: "4 wet days logged — contract allows time ONLY (no prolongation costs)",
          citation: "AS 4000 cl. 34.3 & Site Diary 12–15 May",
          deterministicCheck: "Verify BOM rainfall gauge & critical path float",
        },
        {
          field: "Concurrent Trade Delay",
          value: "Subcontractor steel shop-drawing late on same dates — concurrent delay",
          citation: "RFI Log #41 & Programme Rev 4",
          deterministicCheck: "Check contract concurrency apportionment rule",
        },
        {
          field: "Notice Time-Bar Check",
          value: "Claim submitted Day 19 — exceeds 14-day contractual notice window",
          citation: "Special Condition 34.2, p. 18",
          deterministicCheck: "Escalate to Contract Admin / Superintendent",
        },
        {
          field: "High-Risk SWMS Flag",
          value: "Crane lift over boundary requires road-closure permit — [VERIFY ON SITE]",
          citation: "SWMS-09 p. 3",
          deterministicCheck: "Physical site inspection before lift permit issued",
        },
      ],
      workplacePromptTemplate: `ROLE: Australian Construction Superintendent Assistant ({{STATE}}).
SOURCE RULE: Build a factual chronology ONLY from the attached redacted Site Diaries, RFI Log, and Contract Clause extract. Cite exact dates and clause numbers. Flag concurrent delays and notice time-bars — never grant EOT days or approve costs automatically.
OUTPUT SCHEMA: Table [Date | Event | Critical Path Impact? | Contract Clause | Superintendent Check Required].`,
    },
    trapLab: {
      scenarioTitle: "EOT Claim & Site Walk — AI Chronology vs. Programme",
      diagramKind: "site-elevation",
      sourceDocumentLabel: "Site Diaries + AS 4000 Extract + SWMS-09",
      hotspots: [
        {
          id: "cs-trap-1",
          label: "Concurrent Delay",
          metricBadge: "6 Days Overlap",
          x: 24,
          y: 38,
          isTrap: true,
          aiClaim: "AI credited 10 compensable delay days for a council footpath hold.",
          actualTruth:
            "Builder's own rebar delivery was simultaneously 6 days late — concurrent contractor delay blocks prolongation cost.",
          impactTag: "Trap · Concurrency",
        },
        {
          id: "cs-trap-2",
          label: "14-Day Notice Bar",
          metricBadge: "Lodged Day 19",
          x: 58,
          y: 30,
          isTrap: true,
          aiClaim: "AI stated the EOT notice was 'submitted promptly within May'.",
          actualTruth:
            "Clause 34.2 sets a strict 14-calendar-day time-bar; claim arrived on Day 19.",
          impactTag: "Trap · Time-Bar Missed",
        },
        {
          id: "cs-trap-3",
          label: "SWMS Fall Control",
          metricBadge: "Generic Boilerplate",
          x: 78,
          y: 66,
          isTrap: true,
          aiClaim: "AI marked SWMS-09 compliant because 'fall arrest' was mentioned.",
          actualTruth:
            "Missing live edge-protection detail for the Level 3 cantilevered balcony — unsafe for sign-off.",
          impactTag: "Trap · Site Safety",
        },
        {
          id: "cs-safe-1",
          label: "Defect Photo Pin",
          metricBadge: "L2-Unit 04 Logged",
          x: 30,
          y: 76,
          isTrap: false,
          aiClaim: "Waterproofing membrane pinhole tagged to Level 2 Unit 04 wet area.",
          actualTruth: "Verified — matches timestamped site photo and trade assignee.",
          impactTag: "Verified Source",
        },
      ],
    },
    skillMdPreview: `# SKILL: au-eot-chronology-audit
mode: read-only-extraction
deterministic_handoff: homelab-au
rules:
  - check_contract_notice_timebar: required
  - flag_concurrent_contractor_delays: required
  - prohibit_auto_approval_letters: required
  - sign_off_gate: Construction Manager / Superintendent`,
  },

  "marketing-asset": {
    slug: "marketing-asset",
    code: "D-07",
    label: "Marketing, Leasing & Asset Management",
    shortLabel: "Marketing & Asset",
    signOffOwner: "Asset Manager / Licensed Real Estate Agent / Lawyer",
    signOffNotice:
      "Commercial lease obligations, retail tenancy disclosures, yield/cap-rate forecasts, and ACL marketing claims always require qualified legal, valuation, and licensed agent sign-off.",
    companionTool: "feasolab-au",
    promptLab: {
      weakPrompt: "Summarise this commercial lease and draft a property ad.",
      weakOutput: [
        "Great 5-year lease with 4% fixed annual rent increases and tenant pays all outgoings. Guaranteed 7% net return!",
      ],
      structuredRows: [
        {
          field: "Rent Review Mechanism",
          value: "CPI capped at 3.5% in Years 2–4; market review with 5% collar at Option",
          citation: "Lease Item 11 & cl. 4.2, p. 9",
          deterministicCheck: "Verify rent steps in Asset Cashflow spreadsheet",
        },
        {
          field: "Retail Legislation Exclusion",
          value: "Land tax non-recoverable from tenant under state Retail Leases Act",
          citation: "Disclosure Statement s. 50",
          deterministicCheck: "Adjust Net Operating Income (NOI) model accordingly",
        },
        {
          field: "Make-Good Clause",
          value: "Soft make-good: tenant leaves base-build partitions in place (no strip-out)",
          citation: "Special Condition 9, p. 31",
          deterministicCheck: "Budget landlord capex reserve before expiry",
        },
        {
          field: "ACL Marketing Check",
          value: "Remove 'guaranteed return' language — violates Australian Consumer Law",
          citation: "ACL s. 18 Misleading Conduct Guardrail",
          deterministicCheck: "Legal / Licensed Agent sign-off prior to publication",
        },
      ],
      workplacePromptTemplate: `ROLE: Australian Commercial Asset & Leasing Analyst ({{STATE}}).
SOURCE RULE: Extract ONLY explicit rent review caps, outgoing exclusions, incentive clawbacks, and make-good clauses from the attached redacted Lease PDF. Cite exact Item/Clause numbers. Never write 'guaranteed returns' or compute portfolio IRR in chat.
OUTPUT SCHEMA: Table [Lease Clause | Obligation / Cap | Financial Direction (Landlord/Tenant) | Clause Ref | Verification Step].`,
    },
    trapLab: {
      scenarioTitle: "Commercial Portfolio — AI Lease Abstract & HVAC Triage",
      diagramKind: "lease-energy",
      sourceDocumentLabel: "Redacted Lease Deed + BMS Energy CSV",
      hotspots: [
        {
          id: "ma-trap-1",
          label: "CPI Review Cap",
          metricBadge: "3.5% Cap Missed",
          x: 24,
          y: 36,
          isTrap: true,
          aiClaim: "AI abstracted rent reviews as 'Uncapped CPI annually'.",
          actualTruth:
            "Special Condition 3 caps CPI at 3.5% p.a. — overstating Year 3–5 projected NOI by $142,000.",
          impactTag: "Trap · Missed Cap",
        },
        {
          id: "ma-trap-2",
          label: "Make-Good Capex",
          metricBadge: "Landlord Pays",
          x: 56,
          y: 48,
          isTrap: true,
          aiClaim: "AI stated tenant must return tenancy to bare-shell condition at expiry.",
          actualTruth:
            "Side Deed waived strip-out make-good, shifting ~$215,000 demolition capex onto the landlord.",
          impactTag: "Trap · Side Deed",
        },
        {
          id: "ma-trap-3",
          label: "Chiller Spike (2 AM)",
          metricBadge: "Sensor Override",
          x: 80,
          y: 64,
          isTrap: true,
          aiClaim: "AI blamed weekend chiller spikes on 'higher tenant occupancy'.",
          actualTruth:
            "BMS logs show an after-hours override switch stuck ON at 2:00 AM — quick controls fix saves $38k/yr.",
          impactTag: "Trap · False Cause",
        },
        {
          id: "ma-safe-1",
          label: "Expiry Date",
          metricBadge: "30 Jun 2029 Cited",
          x: 30,
          y: 78,
          isTrap: false,
          aiClaim: "Initial 5-year lease term expires 30 June 2029 (Item 6).",
          actualTruth: "Verified — matches Lease Reference Schedule Item 6.",
          impactTag: "Verified Source",
        },
      ],
    },
    skillMdPreview: `# SKILL: au-lease-abstract-audit
mode: read-only-extraction
deterministic_handoff: feasolab-au
rules:
  - inspect_side_deeds_and_special_conditions: required
  - block_guaranteed_return_copy_acl: required
  - cite_item_and_clause_number: required
  - sign_off_gate: Asset Manager / Property Lawyer`,
  },
};

export const DISCIPLINE_LIST: DisciplineMeta[] = [
  DISCIPLINES["feasibility-finance"],
  DISCIPLINES["town-planning"],
  DISCIPLINES["architecture-design"],
  DISCIPLINES["engineering-esd"],
  DISCIPLINES["quantity-surveying"],
  DISCIPLINES["construction-site"],
  DISCIPLINES["marketing-asset"],
];
