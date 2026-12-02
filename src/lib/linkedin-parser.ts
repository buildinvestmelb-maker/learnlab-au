import type { CareerRole, CareerSourceType } from "@/types/learnlab";

export const MAX_LINKEDIN_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ParsedLinkedInDraft {
  sourceType: CareerSourceType;
  headline: string;
  totalYearsExperience: number;
  roles: CareerRole[];
  skills: string[];
  extractionNotes: string[];
}

export interface PdfValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates file extension, byte size, and %PDF- magic header before parsing.
 * Raw PDF bytes are discarded immediately after local structured extraction.
 */
export function validateLinkedInPdfBuffer(
  fileName: string,
  bytes: Uint8Array
): PdfValidationResult {
  const lower = fileName.trim().toLowerCase();
  if (!lower.endsWith(".pdf")) {
    return {
      valid: false,
      error:
        "Please upload a LinkedIn Save-to-PDF (.pdf) export. Other file formats are not supported.",
    };
  }
  if (bytes.byteLength === 0) {
    return {
      valid: false,
      error:
        "That PDF file appears to be empty. Export your LinkedIn profile again using Resources → Save to PDF.",
    };
  }
  if (bytes.byteLength > MAX_LINKEDIN_PDF_BYTES) {
    return {
      valid: false,
      error:
        "That file exceeds the 10 MB LinkedIn PDF limit. LinkedIn profile exports are normally under 1 MB.",
    };
  }
  // Check "%PDF-" signature in the first 1024 bytes
  const headerSlice = bytes.slice(0, Math.min(bytes.byteLength, 1024));
  let headerText = "";
  for (let i = 0; i < headerSlice.length; i += 1) {
    headerText += String.fromCharCode(headerSlice[i] ?? 0);
  }
  if (!headerText.includes("%PDF-")) {
    return {
      valid: false,
      error:
        "That file does not look like a valid PDF document. Please upload an unmodified LinkedIn Save-to-PDF export.",
    };
  }
  return { valid: true };
}

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const SECTION_HEADERS = new Set([
  "contact",
  "top skills",
  "skills",
  "languages",
  "certifications",
  "licenses & certifications",
  "honors-awards",
  "summary",
  "about",
  "experience",
  "education",
  "publications",
  "projects",
  "volunteering",
]);

const KNOWN_INDUSTRY_SKILLS = [
  "Feasibility",
  "Residual Land Value",
  "EstateMaster",
  "Feaso",
  "Development Management",
  "Acquisitions",
  "Property Finance",
  "Capital Raising",
  "Town Planning",
  "Urban Design",
  "Statutory Planning",
  "VCAT",
  "NSW LEC",
  "Planning Schemes",
  "Architecture",
  "Revit",
  "BIM",
  "AutoCAD",
  "NCC",
  "Interior Design",
  "Structural Engineering",
  "Civil Engineering",
  "MEP",
  "ESD",
  "Green Star",
  "NABERS",
  "Quantity Surveying",
  "Cost Planning",
  "CostX",
  "Estimating",
  "Contract Administration",
  "Tendering",
  "Construction Management",
  "Site Management",
  "Project Management",
  "EOT",
  "SWMS",
  "Superintendency",
  "Asset Management",
  "Commercial Leasing",
  "Property Marketing",
  "Valuations",
  "Argus",
  "Excel",
  "Python",
  "SQL",
  "Power BI",
  "GIS",
  "QGIS",
  "Prompt Engineering",
  "AI Governance",
  "Machine Learning",
  "Automation",
  "RICS",
];

function clampYears(years: number): number {
  if (!Number.isFinite(years) || years < 0) return 0;
  return Math.min(60, Math.round(years));
}

function parseDurationYears(line: string, nowYear = new Date().getFullYear()): number | null {
  // Explicit LinkedIn parenthetical "(3 years 4 months)" or "(11 months)"
  const parenMatch = line.match(
    /\((?:(\d+)\s+years?)?\s*(?:(\d+)\s+months?)?\)/i
  );
  if (parenMatch && (parenMatch[1] || parenMatch[2])) {
    const yrs = Number(parenMatch[1] ?? 0);
    const mos = Number(parenMatch[2] ?? 0);
    return Math.max(0.25, Math.round((yrs + mos / 12) * 10) / 10);
  }

  // Date range "Jan 2019 - Present" or "2018 - 2023"
  const rangeMatch = line.match(
    /\b(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+)?((?:19|20)\d{2})\s*[-–—to]+\s*(present|current|(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+)?(?:19|20)\d{2})\b/i
  );
  if (!rangeMatch) return null;

  const startMonth = rangeMatch[1] ? (MONTH_MAP[rangeMatch[1].toLowerCase()] ?? 0) : 0;
  const startYear = Number(rangeMatch[2]);
  const endRaw = (rangeMatch[3] ?? "").toLowerCase();

  let endYear = nowYear;
  let endMonth = new Date().getMonth();

  if (endRaw !== "present" && endRaw !== "current") {
    const endYearMatch = endRaw.match(/((?:19|20)\d{2})/);
    const endMonthMatch = endRaw.match(
      /(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)/i
    );
    if (endYearMatch) endYear = Number(endYearMatch[1]);
    endMonth = endMonthMatch ? (MONTH_MAP[endMonthMatch[1]!.toLowerCase()] ?? 6) : 6;
  }

  const diffYears = endYear - startYear + (endMonth - startMonth) / 12;
  if (diffYears < 0 || diffYears > 60) return null;
  return Math.max(0.5, Math.round(diffYears * 10) / 10);
}

function looksLikeDateRangeLine(line: string): boolean {
  return /\b(?:19|20)\d{2}\s*[-–—to]+\s*(?:present|current|(?:[a-z]{3,9}\s+)?(?:19|20)\d{2})/i.test(
    line
  );
}

function looksLikeNoiseLine(line: string): boolean {
  const lower = line.toLowerCase();
  return (
    /^page \d+ of \d+$/i.test(lower) ||
    lower.includes("www.linkedin.com") ||
    lower.includes("linkedin.com/in/") ||
    /@[a-z0-9.-]+\.[a-z]{2,}/i.test(lower) ||
    /^\+?\d[\d\s()-]{7,}$/.test(lower)
  );
}

/**
 * Deterministically extracts structured career milestones, skills, headline,
 * and total years of experience from LinkedIn Save-to-PDF text or pasted profile text.
 */
export function parseLinkedInProfileText(
  rawText: string,
  sourceType: CareerSourceType = "linkedin_pdf"
): ParsedLinkedInDraft {
  const cleanedLines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0 && !looksLikeNoiseLine(line));

  const sections: Record<string, string[]> = {
    preamble: [],
    summary: [],
    experience: [],
    skills: [],
    education: [],
    certifications: [],
  };

  let currentSection = "preamble";

  for (const line of cleanedLines) {
    const normalized = line.toLowerCase().replace(/:$/, "");
    if (SECTION_HEADERS.has(normalized)) {
      if (normalized === "top skills" || normalized === "skills") {
        currentSection = "skills";
      } else if (normalized === "summary" || normalized === "about") {
        currentSection = "summary";
      } else if (normalized === "experience") {
        currentSection = "experience";
      } else if (normalized === "education") {
        currentSection = "education";
      } else if (
        normalized === "certifications" ||
        normalized === "licenses & certifications"
      ) {
        currentSection = "certifications";
      } else {
        currentSection = "preamble";
      }
      continue;
    }
    sections[currentSection]?.push(line);
  }

  // Determine headline from preamble (usually line 2 after learner name, or first line with | or role word)
  const preamble = sections.preamble ?? [];
  let headline = "";
  for (let i = 0; i < Math.min(preamble.length, 6); i += 1) {
    const candidate = preamble[i] ?? "";
    if (
      candidate.length >= 10 &&
      candidate.length <= 160 &&
      (candidate.includes("|") ||
        candidate.includes(" at ") ||
        candidate.includes("·") ||
        /\b(director|manager|planner|architect|engineer|surveyor|analyst|developer|student|graduate|consultant|lead|principal|coordinator|builder)\b/i.test(
          candidate
        ))
    ) {
      headline = candidate;
      break;
    }
  }
  if (!headline && preamble.length >= 2) {
    headline = (preamble[1] ?? "").slice(0, 140);
  } else if (!headline && preamble.length === 1) {
    headline = (preamble[0] ?? "").slice(0, 140);
  }

  // Parse experience roles using date-range anchors (works cleanly on LinkedIn PDF & pasted text)
  const expSource =
    (sections.experience?.length ?? 0) > 0 ? sections.experience! : cleanedLines;

  const roles: CareerRole[] = [];
  for (let i = 0; i < expSource.length; i += 1) {
    const line = expSource[i] ?? "";
    if (!looksLikeDateRangeLine(line)) continue;

    const years = parseDurationYears(line) ?? 1;
    const prev1 = expSource[i - 1] ?? "";
    const prev2 = expSource[i - 2] ?? "";

    let title = "";
    let company = "";

    // Check inline "Title at Company" or "Title - Company"
    if (/\s+at\s+/i.test(prev1)) {
      const [t, c] = prev1.split(/\s+at\s+/i);
      title = (t ?? "").trim();
      company = (c ?? "").trim();
    } else if (prev1 && prev2 && !looksLikeDateRangeLine(prev2) && prev2.length < 90) {
      // LinkedIn PDF standard layout: Company line, then Title line, then Date line
      company = prev2;
      title = prev1;
    } else if (prev1) {
      title = prev1;
      company = "Property & Built Environment";
    }

    // Grab up to 2 concise description lines after the date line
    const summaryParts: string[] = [];
    for (let j = i + 1; j <= Math.min(i + 3, expSource.length - 1); j += 1) {
      const nextLine = expSource[j] ?? "";
      if (looksLikeDateRangeLine(nextLine)) break;
      if (
        j + 1 < expSource.length &&
        looksLikeDateRangeLine(expSource[j + 1] ?? "")
      ) {
        break;
      }
      if (nextLine.length > 18) {
        summaryParts.push(nextLine);
      }
    }

    if (title && title.length >= 2 && title.length <= 120) {
      roles.push({
        id: `role-${roles.length + 1}`,
        title: title.slice(0, 110),
        company: (company || "Organisation").slice(0, 100),
        durationLabel: line.slice(0, 60),
        years: Math.max(0.5, Math.min(45, years)),
        summary: summaryParts.join(" ").slice(0, 260),
      });
    }
    if (roles.length >= 8) break;
  }

  // Extract explicit years mention like "14 years experience" if roles were sparse
  const explicitYearsMatch = rawText.match(
    /\b(\d{1,2})\+?\s+years?\s+(?:of\s+)?(?:experience|in\s+property|in\s+development|in\s+construction|industry)/i
  );
  const summedRoleYears = roles.reduce((acc, role) => acc + role.years, 0);
  const computedTotalYears = clampYears(
    summedRoleYears > 0
      ? Math.round(summedRoleYears)
      : explicitYearsMatch
        ? Number(explicitYearsMatch[1])
        : 0
  );

  // Extract skills from Top Skills section + known industry taxonomy scan
  const skillSet = new Set<string>();
  for (const s of sections.skills ?? []) {
    if (s.length >= 2 && s.length <= 48 && !looksLikeDateRangeLine(s)) {
      const parts = s.split(/[•·,|]/).map((p) => p.trim());
      for (const p of parts) {
        if (p.length >= 2 && p.length <= 42) skillSet.add(p);
      }
    }
  }
  const fullLower = rawText.toLowerCase();
  for (const known of KNOWN_INDUSTRY_SKILLS) {
    if (fullLower.includes(known.toLowerCase())) {
      skillSet.add(known);
    }
  }
  const skills = Array.from(skillSet).slice(0, 18);

  const extractionNotes: string[] = [];
  if (roles.length > 0) {
    extractionNotes.push(
      `Extracted ${roles.length} career ${roles.length === 1 ? "role" : "roles"} (${computedTotalYears} yrs estimated).`
    );
  } else {
    extractionNotes.push(
      "No dated role lines detected automatically — review and add your current role and years below."
    );
  }
  if (skills.length > 0) {
    extractionNotes.push(`Matched ${skills.length} property & workflow skills.`);
  }
  extractionNotes.push("Raw PDF bytes were processed locally and discarded immediately.");

  return {
    sourceType,
    headline: headline || (roles[0]?.title ?? ""),
    totalYearsExperience: computedTotalYears,
    roles,
    skills,
    extractionNotes,
  };
}
