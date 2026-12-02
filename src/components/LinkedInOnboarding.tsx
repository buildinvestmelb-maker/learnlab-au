"use client";

import { useMemo, useRef, useState } from "react";
import { CALIBRATION_CARDS, SAMPLE_CAREER_PRESETS } from "@/data/curriculum";
import { DISCIPLINE_LIST, STATE_CONTEXT } from "@/data/disciplines";
import { parseLinkedInProfileText } from "@/lib/linkedin-parser";
import { extractLinkedInPdfInBrowser } from "@/lib/pdf-client";
import { computeTailoredPath } from "@/lib/tailoring-engine";
import { hasMeaningfulText } from "@/lib/validation";
import type {
  AustralianState,
  CareerProfileData,
  CareerRole,
  CareerSourceType,
  DisciplineSlug,
  LearnerUser,
  WorkspacePayload,
} from "@/types/learnlab";

interface LinkedInOnboardingProps {
  user: LearnerUser;
  existingProfile: CareerProfileData | null;
  onSaved: (workspace: WorkspacePayload) => void;
  onDeleted: (workspace: WorkspacePayload) => void;
}

function makeReqId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function LinkedInOnboarding({
  user,
  existingProfile,
  onSaved,
  onDeleted,
}: LinkedInOnboardingProps) {
  const [sourceType, setSourceType] = useState<CareerSourceType>(
    existingProfile?.sourceType ?? "manual"
  );
  const [headline, setHeadline] = useState(existingProfile?.headline ?? "");
  const [yearsText, setYearsText] = useState(
    existingProfile !== null ? String(existingProfile.totalYearsExperience) : "0"
  );
  const [roles, setRoles] = useState<CareerRole[]>(
    existingProfile?.roles ?? [
      {
        id: "role-1",
        title: "",
        company: "",
        durationLabel: "",
        years: 1,
        summary: "",
      },
    ]
  );
  const [skillsText, setSkillsText] = useState(
    existingProfile?.skills?.join(", ") ?? ""
  );
  const [preferredDiscipline, setPreferredDiscipline] = useState<DisciplineSlug>(
    existingProfile?.primaryDiscipline ?? user.primaryDiscipline
  );
  const [activeState, setActiveState] = useState<AustralianState>(user.activeState);
  const [calibrationAnswers, setCalibrationAnswers] = useState<number[]>(
    existingProfile?.calibrationAnswers?.length === 5
      ? existingProfile.calibrationAnswers
      : [-1, -1, -1, -1, -1]
  );

  // Import states
  const [dragOver, setDragOver] = useState(false);
  const [parsingPdf, setParsingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [extractionNotes, setExtractionNotes] = useState<string[]>([]);
  const [pasteBoxOpen, setPasteBoxOpen] = useState(false);
  const [pastedText, setPastedText] = useState("");

  // Save/delete states
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [retryable, setRetryable] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const confirmReqIdRef = useRef<string>(makeReqId("tailor"));
  const inFlightRef = useRef(false);

  const parsedYears = Number(yearsText);
  const calibrationScore = useMemo(() => {
    let score = 0;
    CALIBRATION_CARDS.forEach((card, idx) => {
      const chosenIdx = calibrationAnswers[idx];
      if (chosenIdx !== undefined && chosenIdx >= 0 && card.options[chosenIdx]?.correct) {
        score += 1;
      }
    });
    return score;
  }, [calibrationAnswers]);

  const parsedSkills = useMemo(
    () =>
      skillsText
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
        .slice(0, 20),
    [skillsText]
  );

  const livePreview = useMemo(() => {
    const cleanYears = Number.isFinite(parsedYears) ? Math.max(0, Math.min(60, parsedYears)) : 0;
    return computeTailoredPath({
      headline: headline || "Property Development Learner",
      totalYearsExperience: cleanYears,
      roles: roles.filter((r) => r.title.trim().length > 0),
      skills: parsedSkills,
      calibrationScore,
      preferredDiscipline,
    });
  }, [headline, parsedYears, roles, parsedSkills, calibrationScore, preferredDiscipline]);

  async function handlePdfFile(file: File | undefined) {
    if (!file) return;
    setParsingPdf(true);
    setPdfError(null);
    setNotice(null);

    try {
      const result = await extractLinkedInPdfInBrowser(
        file,
        user.authProvider === "linkedin" || user.authProvider === "both"
      );
      if (!result.ok) {
        setPdfError(result.error);
        return;
      }

      const d = result.draft;
      setSourceType(d.sourceType);
      setHeadline(d.headline);
      setYearsText(String(d.totalYearsExperience));
      setRoles(
        d.roles.length > 0
          ? d.roles
          : [
              {
                id: "role-1",
                title: d.headline || "",
                company: "",
                durationLabel: "",
                years: d.totalYearsExperience,
                summary: "",
              },
            ]
      );
      setSkillsText(d.skills.join(", "));
      setExtractionNotes(d.extractionNotes);

      // Update discipline suggestion immediately from parsed LinkedIn text
      const tailored = computeTailoredPath({
        headline: d.headline,
        totalYearsExperience: d.totalYearsExperience,
        roles: d.roles,
        skills: d.skills,
        calibrationScore,
      });
      setPreferredDiscipline(tailored.primaryDiscipline);
      setNotice(
        "LinkedIn Save-to-PDF parsed locally in your browser. Review or adjust your career timeline below, then click Confirm & Tailor My Visual Path."
      );
    } finally {
      setParsingPdf(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleParsePastedText() {
    if (pastedText.trim().length < 10 || !hasMeaningfulText(pastedText)) {
      setPdfError("Please paste readable LinkedIn experience text before parsing.");
      return;
    }
    setPdfError(null);
    const d = parseLinkedInProfileText(pastedText, "paste");
    setSourceType("paste");
    setHeadline(d.headline);
    setYearsText(String(d.totalYearsExperience));
    if (d.roles.length > 0) setRoles(d.roles);
    setSkillsText(d.skills.join(", "));
    setExtractionNotes(d.extractionNotes);
    const tailored = computeTailoredPath({
      headline: d.headline,
      totalYearsExperience: d.totalYearsExperience,
      roles: d.roles,
      skills: d.skills,
      calibrationScore,
    });
    setPreferredDiscipline(tailored.primaryDiscipline);
    setPasteBoxOpen(false);
    setNotice("Career text parsed deterministically. Review and confirm below.");
  }

  function applySamplePreset(presetId: string) {
    const preset = SAMPLE_CAREER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSourceType("manual");
    setHeadline(preset.headline);
    setYearsText(String(preset.totalYearsExperience));
    setRoles(preset.roles);
    setSkillsText(preset.skills.join(", "));
    setPreferredDiscipline(preset.preferredDiscipline);
    // Align calibration answers with preset score
    const presetAnswers = CALIBRATION_CARDS.map((card, idx) => {
      const correctIdx = card.options.findIndex((o) => o.correct);
      const wrongIdx = card.options.findIndex((o) => !o.correct);
      return idx < preset.calibrationScore ? correctIdx : wrongIdx;
    });
    setCalibrationAnswers(presetAnswers);
    setExtractionNotes([`Loaded sample template: ${preset.label}. Edit freely before confirming.`]);
    setPdfError(null);
    setFieldErrors({});
    setFormError(null);
  }

  function updateRole(index: number, patch: Partial<CareerRole>) {
    setRoles((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function addRole() {
    if (roles.length >= 8) return;
    setRoles((prev) => [
      ...prev,
      {
        id: `role-${Date.now()}`,
        title: "",
        company: "",
        durationLabel: "",
        years: 1,
        summary: "",
      },
    ]);
  }

  function removeRole(index: number) {
    setRoles((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleConfirmPath(e?: React.FormEvent) {
    e?.preventDefault();
    if (inFlightRef.current || submitting) return;

    const errs: Record<string, string> = {};
    if (headline.trim().length < 2 || !hasMeaningfulText(headline)) {
      errs.headline = "Enter your current role, study area, or LinkedIn headline.";
    }
    if (
      yearsText.trim() === "" ||
      !Number.isFinite(parsedYears) ||
      !Number.isInteger(parsedYears) ||
      parsedYears < 0 ||
      parsedYears > 60
    ) {
      errs.totalYearsExperience =
        "Enter a whole number of years between 0 (student/newcomer) and 60.";
    }

    const cleanedRoles = roles
      .filter((r) => r.title.trim().length > 0 || r.company.trim().length > 0)
      .map((r, idx) => ({
        ...r,
        id: r.id || `role-${idx + 1}`,
        title: r.title.trim(),
        company: r.company.trim() || "Property & Built Environment",
        years: Number.isFinite(r.years) ? r.years : 0,
      }));

    for (let i = 0; i < cleanedRoles.length; i += 1) {
      const r = cleanedRoles[i]!;
      if (!hasMeaningfulText(r.title)) {
        errs[`role-${i}`] = "Role title must include readable letters or numbers.";
      }
      if (r.years < 0 || r.years > 60) {
        errs[`role-${i}`] = "Role years must be between 0 and 60.";
      }
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFormError("Please fix the highlighted career profile fields before confirming.");
      setRetryable(false);
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);
    setNotice(null);

    try {
      const safeCalAnswers = calibrationAnswers.map((v) => (v >= 0 ? v : 0));
      const res = await fetch("/api/career-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType,
          headline: headline.trim(),
          totalYearsExperience: parsedYears,
          roles: cleanedRoles,
          skills: parsedSkills.filter(hasMeaningfulText),
          calibrationAnswers: safeCalAnswers,
          calibrationScore,
          preferredDiscipline,
          activeState,
          pathConfirmed: true,
          clientRequestId: confirmReqIdRef.current,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldErrors(data.fieldErrors ?? {});
        setFormError(data.error ?? "We could not save your tailored profile right now.");
        setRetryable(Boolean(data.retryable || res.status >= 500));
        return;
      }

      confirmReqIdRef.current = makeReqId("tailor");
      onSaved(data as WorkspacePayload);
    } catch {
      setFormError(
        "Connection interrupted while saving your tailored path. Your edits remain on screen — click Retry."
      );
      setRetryable(true);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleDeleteCareerData() {
    if (deleting) return;
    setDeleting(true);
    setFormError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/career-profile", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error ?? "We could not delete your LinkedIn career data right now.");
        setRetryable(Boolean(data.retryable || res.status >= 500));
        return;
      }
      setHeadline("");
      setYearsText("0");
      setRoles([
        { id: "role-1", title: "", company: "", durationLabel: "", years: 1, summary: "" },
      ]);
      setSkillsText("");
      setExtractionNotes([]);
      setNotice("All imported LinkedIn career data has been permanently deleted from your account.");
      onDeleted(data as WorkspacePayload);
    } catch {
      setFormError("Network interrupted while deleting profile data. Please retry.");
      setRetryable(true);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Sheet 1: LinkedIn PDF Importer */}
      <section className="ll-sheet" aria-label="LinkedIn experience importer">
        <div className="ll-sheet-bar">
          <span className="ll-tag">
            <strong>LL-01 · LINKEDIN EXPERIENCE LOADER</strong> · Deterministic · Zero AI API Key
          </span>
          <span className="ll-pill ll-pill-ok">Local Browser PDF Parse · 10 MB Max</span>
        </div>

        <div className="ll-sheet-body">
          <div className="ll-grid-2" style={{ alignItems: "start" }}>
            <div>
              <h2 className="ll-h2">Load your LinkedIn experience.</h2>
              <p className="ll-lede" style={{ marginBottom: 14 }}>
                Upload your official LinkedIn <strong>Save to PDF</strong> export so Learn Lab. DA
                calibrates visual labs from novice foundations to executive governance — without
                scraping URLs or storing raw PDF files.
              </p>

              <div className="ll-panel-dark" style={{ marginBottom: 14 }}>
                <span className="ll-tag" style={{ marginBottom: 8 }}>
                  <strong>2-STEP LINKEDIN EXPORT</strong>
                </span>
                <ol
                  style={{
                    margin: 0,
                    paddingLeft: 18,
                    fontSize: 13.5,
                    color: "var(--fg-2)",
                    display: "grid",
                    gap: 4,
                  }}
                >
                  <li>
                    Open your LinkedIn profile &rarr; click <strong>Resources</strong> (or{" "}
                    <strong>More</strong>) &rarr; select <strong>Save to PDF</strong>.
                  </li>
                  <li>
                    Drop that <code>Profile.pdf</code> here. Raw PDF bytes stay in your browser and
                    are discarded immediately after extracting structured career roles.
                  </li>
                </ol>
              </div>

              <div
                className={`ll-dropzone ${dragOver ? "active" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  void handlePdfFile(e.dataTransfer.files?.[0]);
                }}
              >
                <input
                  ref={fileInputRef}
                  id="linkedin-pdf-input"
                  type="file"
                  accept=".pdf,application/pdf"
                  style={{ display: "none" }}
                  onChange={(e) => void handlePdfFile(e.target.files?.[0])}
                />
                <p style={{ margin: "0 0 10px 0", fontWeight: 500 }}>
                  {parsingPdf
                    ? "Extracting LinkedIn career timeline locally..."
                    : "Drop your LinkedIn Save-to-PDF export here"}
                </p>
                <div className="ll-pill-row" style={{ justifyContent: "center" }}>
                  <button
                    type="button"
                    className="ll-btn ll-btn-primary"
                    disabled={parsingPdf}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {parsingPdf ? "Reading PDF..." : "Choose LinkedIn PDF (.pdf)"}
                  </button>
                  <button
                    type="button"
                    className="ll-btn"
                    onClick={() => setPasteBoxOpen((v) => !v)}
                  >
                    {pasteBoxOpen ? "Close Paste Box" : "Paste Profile Text Instead"}
                  </button>
                </div>
                <p className="ll-muted" style={{ margin: "10px 0 0 0", fontSize: 12 }}>
                  Accepted: <code>.pdf</code> only &middot; Maximum 10 MB &middot; Zero external AI
                  calls
                </p>
              </div>

              {pdfError && (
                <div className="ll-banner ll-banner-danger" role="alert" style={{ marginTop: 12 }}>
                  <span>{pdfError}</span>
                </div>
              )}

              {pasteBoxOpen && (
                <div className="ll-panel" style={{ marginTop: 12 }}>
                  <label className="ll-label" htmlFor="linkedin-paste-area">
                    Paste LinkedIn About / Experience Text (Redact private client details)
                  </label>
                  <textarea
                    id="linkedin-paste-area"
                    className="ll-textarea"
                    style={{ marginTop: 6 }}
                    placeholder="Paste your LinkedIn headline, Experience roles (with dates), and Top Skills..."
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                  />
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
                    <button
                      type="button"
                      className="ll-btn ll-btn-amber ll-btn-sm"
                      onClick={handleParsePastedText}
                    >
                      Extract Roles &amp; Skills
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick sample career templates & live deterministic preview */}
            <div style={{ display: "grid", gap: 12 }}>
              <div className="ll-panel">
                <span className="ll-tag" style={{ marginBottom: 8 }}>
                  <strong>NO PDF HANDY? TRY A SAMPLE PROPERTY CAREER PROFILE</strong>
                </span>
                <div style={{ display: "grid", gap: 8 }}>
                  {SAMPLE_CAREER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="ll-choice-btn"
                      style={{
                        width: "100%",
                        justifyContent: "space-between",
                        padding: "10px 12px",
                      }}
                      onClick={() => applySamplePreset(preset.id)}
                    >
                      <span>
                        <strong style={{ display: "block", color: "var(--fg)" }}>
                          {preset.label}
                        </strong>
                        <span style={{ fontSize: 12, color: "var(--fg-3)" }}>
                          {preset.subtitle}
                        </span>
                      </span>
                      <span className="ll-mono" style={{ fontSize: 11, color: "var(--warn)" }}>
                        LOAD &rarr;
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="ll-panel-dark">
                <span className="ll-tag" style={{ marginBottom: 8 }}>
                  <strong>LIVE DETERMINISTIC TAILORING PREVIEW</strong>
                </span>
                <div className="ll-pill-row" style={{ marginBottom: 10 }}>
                  <span className="ll-pill ll-pill-amber">
                    Tier: {livePreview.seniorityTier.toUpperCase()}
                  </span>
                  <span className="ll-pill ll-pill-ok">
                    AI Readiness: {livePreview.aiReadinessTier.toUpperCase()}
                  </span>
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: 18,
                    fontSize: 12.5,
                    color: "var(--fg-2)",
                    display: "grid",
                    gap: 4,
                  }}
                >
                  {livePreview.tailoringReasons.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
                {extractionNotes.length > 0 && (
                  <p className="ll-muted" style={{ marginTop: 10, marginBottom: 0, fontSize: 12 }}>
                    {extractionNotes.join(" ")}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sheet 2: Editable Career Timeline & 5-Card Visual Calibration */}
      <form className="ll-sheet" onSubmit={handleConfirmPath} noValidate>
        <div className="ll-sheet-bar">
          <span className="ll-tag">
            <strong>STEP 2 · REVIEW CAREER TIMELINE &amp; 5-CARD VISUAL CALIBRATION</strong>
          </span>
          {existingProfile && (
            <button
              type="button"
              className="ll-btn ll-btn-danger ll-btn-sm"
              onClick={handleDeleteCareerData}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete LinkedIn Profile Data"}
            </button>
          )}
        </div>

        <div className="ll-sheet-body">
          {notice && (
            <div className="ll-banner ll-banner-ok" role="status" style={{ marginBottom: 14 }}>
              <span>{notice}</span>
            </div>
          )}

          {formError && (
            <div className="ll-banner ll-banner-danger" role="alert" style={{ marginBottom: 14 }}>
              <span>{formError}</span>
              {retryable && (
                <button
                  type="button"
                  className="ll-btn ll-btn-sm"
                  onClick={() => handleConfirmPath()}
                  disabled={submitting}
                >
                  Retry
                </button>
              )}
            </div>
          )}

          <div className="ll-guardrail" style={{ marginBottom: 14 }}>
            <strong>Privacy Reminder:</strong> Review what was extracted below before saving. Do not
            enter confidential client names, off-market deal addresses, or private tender bids.
          </div>

          <div className="ll-grid-3">
            <div className="ll-field">
              <label className="ll-label" htmlFor="career-headline">
                Current Role or LinkedIn Headline
              </label>
              <input
                id="career-headline"
                className={`ll-input ${fieldErrors.headline ? "ll-input-error" : ""}`}
                placeholder="e.g. Development Manager | Townhouses & Mixed-Use"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={160}
              />
              {fieldErrors.headline && <p className="ll-err-msg">{fieldErrors.headline}</p>}
            </div>

            <div className="ll-field">
              <label className="ll-label" htmlFor="career-years">
                Total Industry Experience (0–60 Years)
              </label>
              <input
                id="career-years"
                type="number"
                min={0}
                max={60}
                step={1}
                className={`ll-input ${fieldErrors.totalYearsExperience ? "ll-input-error" : ""}`}
                value={yearsText}
                onChange={(e) => setYearsText(e.target.value)}
              />
              {fieldErrors.totalYearsExperience && (
                <p className="ll-err-msg">{fieldErrors.totalYearsExperience}</p>
              )}
            </div>

            <div className="ll-field">
              <label className="ll-label" htmlFor="career-state">
                Primary Jurisdiction
              </label>
              <select
                id="career-state"
                className="ll-select"
                value={activeState}
                onChange={(e) => setActiveState(e.target.value as AustralianState)}
              >
                {Object.values(STATE_CONTEXT).map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ll-grid-2">
            <div className="ll-field">
              <label className="ll-label" htmlFor="career-discipline">
                Primary Property Discipline (Auto-Detected — Change Anytime)
              </label>
              <select
                id="career-discipline"
                className="ll-select"
                value={preferredDiscipline}
                onChange={(e) => setPreferredDiscipline(e.target.value as DisciplineSlug)}
              >
                {DISCIPLINE_LIST.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.code} · {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ll-field">
              <label className="ll-label" htmlFor="career-skills">
                Detected Industry &amp; Tool Skills (Comma-Separated)
              </label>
              <input
                id="career-skills"
                className="ll-input"
                placeholder="Feasibility, CostX, Town Planning, Revit, Excel, RICS"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
              />
            </div>
          </div>

          {/* Editable career roles list */}
          <div style={{ marginTop: 8, marginBottom: 18 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <span className="ll-label">Career Roles ({roles.length})</span>
              <button
                type="button"
                className="ll-btn ll-btn-sm"
                onClick={addRole}
                disabled={roles.length >= 8}
              >
                + Add Role
              </button>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {roles.map((role, idx) => (
                <div
                  key={role.id}
                  className="ll-panel"
                  style={{
                    padding: 12,
                    display: "grid",
                    gridTemplateColumns: "1.2fr 1fr 90px auto",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <input
                    aria-label={`Role ${idx + 1} title`}
                    className="ll-input"
                    placeholder="Role Title (e.g. Senior Quantity Surveyor)"
                    value={role.title}
                    onChange={(e) => updateRole(idx, { title: e.target.value })}
                  />
                  <input
                    aria-label={`Role ${idx + 1} company`}
                    className="ll-input"
                    placeholder="Organisation"
                    value={role.company}
                    onChange={(e) => updateRole(idx, { company: e.target.value })}
                  />
                  <input
                    aria-label={`Role ${idx + 1} years`}
                    type="number"
                    min={0}
                    max={60}
                    className="ll-input"
                    placeholder="Yrs"
                    value={role.years}
                    onChange={(e) => updateRole(idx, { years: Number(e.target.value) })}
                  />
                  <button
                    type="button"
                    className="ll-btn ll-btn-sm"
                    onClick={() => removeRole(idx)}
                    disabled={roles.length <= 1}
                    aria-label={`Remove role ${idx + 1}`}
                  >
                    Remove
                  </button>
                  {fieldErrors[`role-${idx}`] && (
                    <p className="ll-err-msg" style={{ gridColumn: "1 / -1" }}>
                      {fieldErrors[`role-${idx}`]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 5-Card Visual AI Calibration Check */}
          <div style={{ borderTop: "1px solid var(--rule)", paddingTop: 18 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div>
                <h3 className="ll-h3" style={{ marginBottom: 2 }}>
                  60-Second Visual AI Calibration (Optional — Refines Fast-Track)
                </h3>
                <p className="ll-muted" style={{ margin: 0 }}>
                  Separates your property seniority from your current AI familiarity so foundations
                  are never too basic or too rushed.
                </p>
              </div>
              <span className="ll-pill ll-pill-amber">Score: {calibrationScore} / 5</span>
            </div>

            <div className="ll-grid-2">
              {CALIBRATION_CARDS.map((card, cardIdx) => {
                const chosen = calibrationAnswers[cardIdx] ?? -1;
                return (
                  <div key={card.id} className="ll-panel">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 6,
                      }}
                    >
                      <span className="ll-tag">
                        <strong>{card.code}</strong> · {card.visualCaption}
                      </span>
                    </div>
                    <p style={{ margin: "0 0 10px 0", fontSize: 13.5, fontWeight: 500 }}>
                      {card.prompt}
                    </p>
                    <div style={{ display: "grid", gap: 6 }}>
                      {card.options.map((opt, optIdx) => {
                        const isPicked = chosen === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            className={`ll-choice-btn ${isPicked ? "selected" : ""}`}
                            style={{ width: "100%", padding: "8px 10px", fontSize: 12.5 }}
                            onClick={() =>
                              setCalibrationAnswers((prev) =>
                                prev.map((val, i) => (i === cardIdx ? optIdx : val))
                              )
                            }
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {chosen >= 0 && card.options[chosen] && (
                      <p
                        style={{
                          margin: "8px 0 0 0",
                          fontSize: 12,
                          color: card.options[chosen]!.correct ? "var(--ok)" : "var(--warn)",
                        }}
                      >
                        {card.options[chosen]!.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 18,
              flexWrap: "wrap",
            }}
          >
            <button type="submit" className="ll-btn ll-btn-primary" disabled={submitting}>
              {submitting ? "Tailoring & Saving..." : "Confirm & Tailor My Visual Path"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
