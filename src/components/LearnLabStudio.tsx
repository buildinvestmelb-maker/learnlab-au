"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CURRICULUM_MODULES, MODULE_MAP } from "@/data/curriculum";
import { DISCIPLINE_LIST, STATE_CONTEXT } from "@/data/disciplines";
import { DaMark } from "@/components/DaMark";
import { LinkedInOnboarding } from "@/components/LinkedInOnboarding";
import { PortfolioView } from "@/components/PortfolioView";
import { VisualRoadmapMap } from "@/components/VisualRoadmapMap";
import { Stage1VisualLabs } from "@/components/labs/Stage1VisualLabs";
import { Stage2VisualLabs } from "@/components/labs/Stage2VisualLabs";
import { Stage3VisualLabs } from "@/components/labs/Stage3VisualLabs";
import {
  applyThemeMode,
  COMPANION_APPS,
  isEmbeddedInOs,
  notifyAppFocus,
  notifyAppReady,
  openCompanionApp,
  parseSyncedProject,
  parseTheme,
  setCachedHostOrigin,
  THEME_STORAGE_KEY,
  type SyncedOsProject,
  type ThemeMode,
} from "@/lib/os-bridge";
import { computeTailoredPath } from "@/lib/tailoring-engine";
import { hasMeaningfulText } from "@/lib/validation";
import type {
  AustralianState,
  DisciplineSlug,
  LabSlug,
  WorkspacePayload,
} from "@/types/learnlab";

type ActiveView = "onboarding" | "studio" | "portfolio";

interface LearnLabStudioProps {
  initialWorkspace: WorkspacePayload | null;
  linkedinOAuthConfigured: boolean;
  dbUnavailable?: boolean;
  initialAuthNotice?: string | null;
  initialViewParam?: string | null;
  initialLabParam?: string | null;
}

function makeReqId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

const AUTH_NOTICE_TEXT: Record<string, string> = {
  "linkedin-unconfigured":
    "LinkedIn Sign-In is not configured on this deployment yet. Create an account or sign in with email and password below, then upload your LinkedIn Save-to-PDF export to tailor your visual path.",
  "linkedin-cancelled": "LinkedIn sign-in was cancelled. You can retry or sign in with email below.",
  "linkedin-state-error": "LinkedIn sign-in session expired. Please try signing in again.",
  "linkedin-unavailable":
    "LinkedIn sign-in is temporarily unreachable. You can sign in with email and password below and still load your LinkedIn PDF.",
  "linkedin-missing-email":
    "LinkedIn did not share a verified email address. Please sign in with email and password below.",
  "auth-unconfigured":
    "Authentication signing secret is not yet configured for this preview. Add AUTH_SECRET in Vercel Environment Variables.",
  "signin-required": "Please sign in to access your private records or certificate.",
};

function isValidLab(value: string | null | undefined): value is LabSlug {
  return Boolean(value && value in MODULE_MAP);
}

export function LearnLabStudio({
  initialWorkspace,
  linkedinOAuthConfigured,
  dbUnavailable = false,
  initialAuthNotice = null,
  initialViewParam = null,
  initialLabParam = null,
}: LearnLabStudioProps) {
  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(initialWorkspace);
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const embedded = useSyncExternalStore(
    () => () => undefined,
    () => isEmbeddedInOs(),
    () => false
  );
  const [osProject, setOsProject] = useState<SyncedOsProject | null>(null);

  // Auth form states
  const [authTab, setAuthTab] = useState<"signup" | "login">("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authDiscipline, setAuthDiscipline] = useState<DisciplineSlug>("feasibility-finance");
  const [authState, setAuthState] = useState<AustralianState>("VIC");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authFieldErrors, setAuthFieldErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState<string | null>(
    dbUnavailable
      ? "Cloud storage is temporarily unavailable. You can still explore the interactive visual simulator below and retry sign-in shortly."
      : null
  );
  const [authRetryable, setAuthRetryable] = useState(dbUnavailable);
  const [authNotice, setAuthNotice] = useState<string | null>(
    initialAuthNotice ? AUTH_NOTICE_TEXT[initialAuthNotice] ?? null : null
  );

  // Studio navigation states
  const defaultView: ActiveView =
    initialViewParam === "onboarding" ||
    initialViewParam === "studio" ||
    initialViewParam === "portfolio"
      ? initialViewParam
      : initialWorkspace && !initialWorkspace.careerProfile?.pathConfirmed
        ? "onboarding"
        : "studio";

  const [view, setView] = useState<ActiveView>(defaultView);
  const [activeLab, setActiveLab] = useState<LabSlug>(
    isValidLab(initialLabParam) ? initialLabParam : "token-context"
  );
  const [activeDiscipline, setActiveDiscipline] = useState<DisciplineSlug>(
    initialWorkspace?.user.primaryDiscipline ?? "feasibility-finance"
  );
  const [activeState, setActiveState] = useState<AustralianState>(
    initialWorkspace?.user.activeState ?? "VIC"
  );

  const [savingLab, setSavingLab] = useState(false);
  const [studioStatus, setStudioStatus] = useState<{
    type: "ok" | "danger";
    text: string;
    retryAction?: () => void;
  } | null>(null);

  const labInFlightRef = useRef(false);
  const authInFlightRef = useRef(false);

  // Synchronize persisted theme & @devaware/os-bridge listeners
  useEffect(() => {
    const syncFrame = window.requestAnimationFrame(() => {
      try {
        const saved = parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
        if (saved && saved !== "dark") {
          setTheme(saved);
          applyThemeMode(saved);
        }
      } catch {
        // Ignore storage access restrictions
      }
    });

    notifyAppReady();

    function onMessage(event: MessageEvent) {
      if (!event.data || typeof event.data !== "object") return;
      const msg = event.data as Record<string, unknown>;
      if (msg.type === "OS_INIT" || msg.type === "OS_THEME_SYNC") {
        setCachedHostOrigin(event.origin);
        const t = parseTheme(msg.theme);
        if (t) {
          setTheme(t);
          applyThemeMode(t);
        }
      }
      if (msg.type === "OS_INIT" || msg.type === "OS_PROJECT_SYNC") {
        const proj = parseSyncedProject(msg.project);
        if (proj) setOsProject(proj);
      }
    }

    function onFocus() {
      notifyAppFocus();
    }

    function onPopState() {
      const params = new URLSearchParams(window.location.search);
      const v = params.get("view");
      const l = params.get("lab");
      if (v === "onboarding" || v === "studio" || v === "portfolio") {
        setView(v);
      }
      if (isValidLab(l)) {
        setActiveLab(l);
      }
    }

    window.addEventListener("message", onMessage);
    window.addEventListener("focus", onFocus);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.cancelAnimationFrame(syncFrame);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  function navigateTo(nextView: ActiveView, nextLab?: LabSlug) {
    setView(nextView);
    if (nextLab) setActiveLab(nextLab);
    setStudioStatus(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("view", nextView);
      if (nextLab) url.searchParams.set("lab", nextLab);
      url.searchParams.delete("authNotice");
      window.history.pushState({}, "", url.toString());
    }
  }

  function toggleTheme() {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyThemeMode(next);
  }

  const tailoredPlan = useMemo(() => {
    const cp = workspace?.careerProfile;
    const output = computeTailoredPath({
      headline: cp?.headline || "Property Development Learner",
      totalYearsExperience: cp?.totalYearsExperience ?? 0,
      roles: cp?.roles ?? [],
      skills: cp?.skills ?? [],
      calibrationScore: cp?.calibrationScore ?? 0,
      preferredDiscipline: activeDiscipline,
    });
    return output;
  }, [workspace?.careerProfile, activeDiscipline]);

  const completedSet = useMemo(
    () => new Set(workspace?.completions.map((c) => c.labSlug) ?? []),
    [workspace?.completions]
  );

  async function handleAuthSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    if (authInFlightRef.current || authSubmitting) return;

    const errs: Record<string, string> = {};
    if (authTab === "signup" && (fullName.trim().length < 2 || !hasMeaningfulText(fullName))) {
      errs.fullName = "Please enter your name (readable letters or numbers).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Please enter a valid email address (for example, alex@practice.com.au).";
    }
    if (authTab === "signup" && password.length < 8) {
      errs.password = "Please choose a password of at least 8 characters.";
    } else if (authTab === "login" && password.length === 0) {
      errs.password = "Please enter your password.";
    }

    if (Object.keys(errs).length > 0) {
      setAuthFieldErrors(errs);
      setAuthError("Please fix the highlighted fields to continue.");
      setAuthRetryable(false);
      return;
    }

    authInFlightRef.current = true;
    setAuthSubmitting(true);
    setAuthFieldErrors({});
    setAuthError(null);
    setAuthNotice(null);

    try {
      const endpoint = authTab === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        authTab === "signup"
          ? {
              fullName: fullName.trim(),
              email: email.trim().toLowerCase(),
              password,
              primaryDiscipline: authDiscipline,
              activeState: authState,
            }
          : { email: email.trim().toLowerCase(), password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthFieldErrors(data.fieldErrors ?? {});
        setAuthError(data.error ?? "We could not complete sign-in right now.");
        setAuthRetryable(Boolean(data.retryable || res.status >= 500));
        return;
      }

      const ws = data as WorkspacePayload;
      setWorkspace(ws);
      setActiveDiscipline(ws.user.primaryDiscipline);
      setActiveState(ws.user.activeState);
      navigateTo(ws.careerProfile?.pathConfirmed ? "studio" : "onboarding");
    } catch {
      setAuthError(
        "Connection interrupted during sign-in. Your details are still on screen — click Retry."
      );
      setAuthRetryable(true);
    } finally {
      authInFlightRef.current = false;
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setWorkspace(null);
    setPassword("");
    setStudioStatus(null);
    if (typeof window !== "undefined") {
      window.history.replaceState({}, "", "/");
    }
  }

  async function handleDisciplineOrStateChange(
    nextDiscipline: DisciplineSlug,
    nextState: AustralianState
  ) {
    setActiveDiscipline(nextDiscipline);
    setActiveState(nextState);
    if (!workspace) return;
    try {
      const res = await fetch("/api/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryDiscipline: nextDiscipline, activeState: nextState }),
      });
      if (res.ok) {
        const ws = (await res.json()) as WorkspacePayload;
        setWorkspace(ws);
      }
    } catch {
      // Keep responsive local switch intact; user can retry on next mutation
    }
  }

  async function handleCompleteLab(
    labSlug: LabSlug,
    score: number,
    stateSnapshot: Record<string, unknown>
  ) {
    if (!workspace || labInFlightRef.current || savingLab) return;
    labInFlightRef.current = true;
    setSavingLab(true);
    setStudioStatus(null);

    const mod = MODULE_MAP[labSlug];
    const reqId = makeReqId(`lab_${labSlug}`);

    try {
      const res = await fetch("/api/labs/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          labSlug,
          disciplineSlug: activeDiscipline,
          stageNumber: mod.stage,
          score,
          stateSnapshot,
          clientRequestId: reqId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStudioStatus({
          type: "danger",
          text: data.error ?? "Could not save your visual lab completion right now.",
          retryAction: () => void handleCompleteLab(labSlug, score, stateSnapshot),
        });
        return;
      }

      setWorkspace(data as WorkspacePayload);
      setStudioStatus({
        type: "ok",
        text: `${mod.sheetCode} (${mod.title}) saved cleanly to your cloud progress.`,
      });
    } catch {
      setStudioStatus({
        type: "danger",
        text: "Connection interrupted while saving lab progress. Your simulator state is intact — click Retry.",
        retryAction: () => void handleCompleteLab(labSlug, score, stateSnapshot),
      });
    } finally {
      labInFlightRef.current = false;
      setSavingLab(false);
    }
  }

  const currentModule = MODULE_MAP[activeLab];
  const currentModIdx = CURRICULUM_MODULES.findIndex((m) => m.slug === activeLab);
  const nextModule = CURRICULUM_MODULES[currentModIdx + 1] ?? null;

  return (
    <div className="ll-app">
      {/* Top Architectural Studio Header */}
      <header className="ll-header ll-no-print">
        <div className="ll-wrap ll-header-in">
          <div className="ll-brand">
            <DaMark size={20} />
            <span>Learn Lab. DA</span>
            <span className="ll-brand-sub">Visual AI Studio · Open Source</span>
          </div>

          {workspace && (
            <nav className="ll-nav" aria-label="Studio navigation">
              <button
                type="button"
                className={`ll-tab ${view === "onboarding" ? "active" : ""}`}
                onClick={() => navigateTo("onboarding")}
              >
                01 · LinkedIn Profile
              </button>
              <button
                type="button"
                className={`ll-tab ${view === "studio" ? "active" : ""}`}
                onClick={() => navigateTo("studio", activeLab)}
              >
                02 · Visual Labs ({workspace.completions.length}/10)
              </button>
              <button
                type="button"
                className={`ll-tab ${view === "portfolio" ? "active" : ""}`}
                onClick={() => navigateTo("portfolio")}
              >
                03 · Portfolio &amp; CPD
              </button>
            </nav>
          )}

          <div className="ll-header-controls">
            {osProject && (
              <span className="ll-pill ll-pill-amber">
                OS Sync: {osProject.name}
              </span>
            )}
            <button
              type="button"
              className="ll-btn ll-btn-sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light paper" : "dark"} theme`}
            >
              {theme === "dark" ? "Paper Light" : "Studio Dark"}
            </button>
            {workspace && (
              <button type="button" className="ll-btn ll-btn-sm" onClick={handleLogout}>
                Sign Out
              </button>
            )}
          </div>
        </div>
        <div className="ll-datum" aria-hidden="true" />
      </header>

      <main className="ll-wrap" style={{ flex: 1, paddingTop: 10, paddingBottom: 32 }}>
        {/* ================= UNAUTHENTICATED: WELCOME & SIGN-IN + LIVE VISUAL PREVIEW ================= */}
        {!workspace ? (
          <>
            <section className="ll-sheet" aria-label="Welcome and Sign-In">
              <div className="ll-sheet-bar">
                <span className="ll-tag">
                  <strong>LL-00 · LEARN LAB. DA</strong> · Open Source · Zero AI API Key Required
                </span>
                <span className="ll-pill ll-pill-ok">Novice &rarr; Expert · 7 Disciplines</span>
              </div>

              <div className="ll-sheet-body">
                <div className="ll-grid-hero">
                  <div>
                    <h1 className="ll-h1">
                      See how AI thinks. Apply it safely across property development.
                    </h1>
                    <p className="ll-lede" style={{ marginBottom: 18 }}>
                      An open-source, visual-first interactive AI studio for planners, architects,
                      engineers, quantity surveyors, developers, builders, and asset teams. Load
                      your LinkedIn experience to calibrate visual sandboxes from first-time novice
                      to executive governance.
                    </p>

                    <div className="ll-grid-3" style={{ marginBottom: 16 }}>
                      <div className="ll-panel">
                        <span className="ll-tag">
                          <strong>STEP 01</strong>
                        </span>
                        <h3 className="ll-h3" style={{ marginTop: 6 }}>
                          Load LinkedIn PDF
                        </h3>
                        <p className="ll-muted" style={{ margin: 0 }}>
                          Sign in via LinkedIn or email, upload your Save-to-PDF export locally, and
                          edit your career timeline transparently.
                        </p>
                      </div>
                      <div className="ll-panel">
                        <span className="ll-tag">
                          <strong>STEP 02</strong>
                        </span>
                        <h3 className="ll-h3" style={{ marginTop: 6 }}>
                          Visual AI Simulators
                        </h3>
                        <p className="ll-muted" style={{ margin: 0 }}>
                          Explore tokens, temperature drift, RAG grounding, and RICS redaction
                          visually — zero text walls, zero API keys.
                        </p>
                      </div>
                      <div className="ll-panel">
                        <span className="ll-tag">
                          <strong>STEP 03</strong>
                        </span>
                        <h3 className="ll-h3" style={{ marginTop: 6 }}>
                          Applied &amp; Certified
                        </h3>
                        <p className="ll-muted" style={{ margin: 0 }}>
                          Spot planted errors in your discipline schematic, log Reliability
                          Decisions, and print your CPD Skill Portfolio.
                        </p>
                      </div>
                    </div>

                    <div className="ll-guardrail">
                      <strong>Honest Industry Standard:</strong> Free, MIT open-source, Australian
                      8-state + global coverage, aligned with Development Awareness principles and
                      the March 2026 RICS Responsible Use of AI standard.
                    </div>
                  </div>

                  {/* Sign-In & Sign-Up Panel */}
                  <div className="ll-panel">
                    <div className="ll-pill-row" style={{ marginBottom: 14 }}>
                      <button
                        type="button"
                        className={`ll-choice-btn ${authTab === "signup" ? "selected" : ""}`}
                        onClick={() => {
                          setAuthTab("signup");
                          setAuthError(null);
                          setAuthFieldErrors({});
                        }}
                      >
                        Create Free Account
                      </button>
                      <button
                        type="button"
                        className={`ll-choice-btn ${authTab === "login" ? "selected" : ""}`}
                        onClick={() => {
                          setAuthTab("login");
                          setAuthError(null);
                          setAuthFieldErrors({});
                        }}
                      >
                        Sign In
                      </button>
                    </div>

                    {/* LinkedIn OAuth Button */}
                    <a
                      href="/api/auth/linkedin"
                      className="ll-btn ll-btn-amber"
                      style={{ width: "100%", marginBottom: 10 }}
                    >
                      Continue with LinkedIn (OAuth)
                    </a>
                    <p className="ll-muted" style={{ margin: "0 0 12px 0", fontSize: 12 }}>
                      {linkedinOAuthConfigured
                        ? "LinkedIn OAuth shares your name and email; upload your LinkedIn Save-to-PDF next to import your full career history."
                        : "Or sign in with email below and upload your LinkedIn Save-to-PDF immediately."}
                    </p>

                    {authNotice && (
                      <div className="ll-banner ll-banner-warn" role="status" style={{ marginBottom: 12 }}>
                        <span>{authNotice}</span>
                      </div>
                    )}

                    {authError && (
                      <div className="ll-banner ll-banner-danger" role="alert" style={{ marginBottom: 12 }}>
                        <span>{authError}</span>
                        {authRetryable && (
                          <button
                            type="button"
                            className="ll-btn ll-btn-sm"
                            onClick={() => void handleAuthSubmit()}
                            disabled={authSubmitting}
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    )}

                    <form onSubmit={handleAuthSubmit} noValidate>
                      {authTab === "signup" && (
                        <div className="ll-field">
                          <label className="ll-label" htmlFor="auth-name">
                            Full Name
                          </label>
                          <input
                            id="auth-name"
                            className={`ll-input ${authFieldErrors.fullName ? "ll-input-error" : ""}`}
                            placeholder="Alex Chen"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            autoComplete="name"
                          />
                          {authFieldErrors.fullName && (
                            <p className="ll-err-msg">{authFieldErrors.fullName}</p>
                          )}
                        </div>
                      )}

                      <div className="ll-field">
                        <label className="ll-label" htmlFor="auth-email">
                          Email Address
                        </label>
                        <input
                          id="auth-email"
                          type="email"
                          className={`ll-input ${authFieldErrors.email ? "ll-input-error" : ""}`}
                          placeholder="alex@practice.com.au"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          autoComplete="email"
                        />
                        {authFieldErrors.email && (
                          <p className="ll-err-msg">{authFieldErrors.email}</p>
                        )}
                      </div>

                      <div className="ll-field">
                        <label className="ll-label" htmlFor="auth-password">
                          Password {authTab === "signup" ? "(8+ characters)" : ""}
                        </label>
                        <input
                          id="auth-password"
                          type="password"
                          className={`ll-input ${authFieldErrors.password ? "ll-input-error" : ""}`}
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          autoComplete={authTab === "signup" ? "new-password" : "current-password"}
                        />
                        {authFieldErrors.password && (
                          <p className="ll-err-msg">{authFieldErrors.password}</p>
                        )}
                      </div>

                      {authTab === "signup" && (
                        <div className="ll-grid-2">
                          <div className="ll-field">
                            <label className="ll-label" htmlFor="auth-disc">
                              Primary Discipline
                            </label>
                            <select
                              id="auth-disc"
                              className="ll-select"
                              value={authDiscipline}
                              onChange={(e) =>
                                setAuthDiscipline(e.target.value as DisciplineSlug)
                              }
                            >
                              {DISCIPLINE_LIST.map((d) => (
                                <option key={d.slug} value={d.slug}>
                                  {d.shortLabel}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="ll-field">
                            <label className="ll-label" htmlFor="auth-state">
                              Jurisdiction
                            </label>
                            <select
                              id="auth-state"
                              className="ll-select"
                              value={authState}
                              onChange={(e) => setAuthState(e.target.value as AustralianState)}
                            >
                              {Object.values(STATE_CONTEXT).map((s) => (
                                <option key={s.code} value={s.code}>
                                  {s.code} — {s.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="ll-btn ll-btn-primary"
                        style={{ width: "100%", marginTop: 6 }}
                        disabled={authSubmitting}
                      >
                        {authSubmitting
                          ? "Connecting..."
                          : authTab === "signup"
                            ? "Start Visual Studio"
                            : "Sign In to My Studio"}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </section>

            {/* Interactive Live Visual Simulator Preview (works even before sign-in or during DB outage!) */}
            <section className="ll-sheet" aria-label="Live interactive visual simulator preview">
              <div className="ll-sheet-bar">
                <span className="ll-tag">
                  <strong>LIVE INTERACTIVE PREVIEW · LL-01 TOKEN &amp; CONTEXT VISUALISER</strong>
                </span>
                <span className="ll-pill">Try the Sliders &middot; Zero Login Needed to Preview</span>
              </div>
              <div className="ll-sheet-body">
                <Stage1VisualLabs
                  labSlug="token-context"
                  isCompleted={false}
                  saving={false}
                  previewMode
                  onComplete={() => undefined}
                />
              </div>
            </section>
          </>
        ) : (
          /* ================= AUTHENTICATED STUDIO WORKSPACE ================= */
          <>
            {/* Compact Command Bar: Seniority, Discipline Switcher & Jurisdiction */}
            <section
              className="ll-panel"
              style={{
                marginTop: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
              aria-label="Learner context bar"
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span className="ll-mono" style={{ fontWeight: 600, fontSize: 13 }}>
                  {workspace.user.fullName}
                </span>
                <span className="ll-pill ll-pill-amber">
                  {(workspace.careerProfile?.seniorityTier ?? "novice").toUpperCase()}
                  {workspace.careerProfile
                    ? ` · ${workspace.careerProfile.totalYearsExperience} YRS`
                    : ""}
                </span>
                <span className="ll-pill">
                  {(workspace.careerProfile?.aiReadinessTier ?? "ai-novice").toUpperCase()}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <label className="ll-mono" htmlFor="bar-disc" style={{ fontSize: 11, color: "var(--fg-3)" }}>
                  DISCIPLINE
                </label>
                <select
                  id="bar-disc"
                  className="ll-select"
                  style={{ width: "auto", minHeight: 38, padding: "4px 10px", fontSize: 13 }}
                  value={activeDiscipline}
                  onChange={(e) =>
                    void handleDisciplineOrStateChange(
                      e.target.value as DisciplineSlug,
                      activeState
                    )
                  }
                >
                  {DISCIPLINE_LIST.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.code} · {d.shortLabel}
                    </option>
                  ))}
                </select>

                <label className="ll-mono" htmlFor="bar-state" style={{ fontSize: 11, color: "var(--fg-3)" }}>
                  STATE
                </label>
                <select
                  id="bar-state"
                  className="ll-select"
                  style={{ width: "auto", minHeight: 38, padding: "4px 10px", fontSize: 13 }}
                  value={activeState}
                  onChange={(e) =>
                    void handleDisciplineOrStateChange(
                      activeDiscipline,
                      e.target.value as AustralianState
                    )
                  }
                >
                  {Object.values(STATE_CONTEXT).map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code}
                    </option>
                  ))}
                </select>

                {embedded && (
                  <div className="ll-pill-row">
                    {COMPANION_APPS.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        className="ll-btn ll-btn-sm"
                        onClick={() => openCompanionApp(app.id)}
                      >
                        Open {app.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {view === "onboarding" && (
              <LinkedInOnboarding
                user={workspace.user}
                existingProfile={workspace.careerProfile}
                onSaved={(ws) => {
                  setWorkspace(ws);
                  setActiveDiscipline(ws.user.primaryDiscipline);
                  setActiveState(ws.user.activeState);
                  const startMod =
                    computeTailoredPath({
                      headline: ws.careerProfile?.headline ?? "",
                      totalYearsExperience: ws.careerProfile?.totalYearsExperience ?? 0,
                      roles: ws.careerProfile?.roles ?? [],
                      skills: ws.careerProfile?.skills ?? [],
                      calibrationScore: ws.careerProfile?.calibrationScore ?? 0,
                      preferredDiscipline: ws.user.primaryDiscipline,
                    }).modulePlan.find((m) => m.status === "recommended-start")?.slug ??
                    "token-context";
                  navigateTo("studio", startMod);
                }}
                onDeleted={(ws) => setWorkspace(ws)}
              />
            )}

            {view === "studio" && (
              <>
                <VisualRoadmapMap
                  activeLab={activeLab}
                  onSelectLab={(slug) => navigateTo("studio", slug)}
                  completions={workspace.completions}
                  modulePlan={tailoredPlan.modulePlan}
                  careerProfile={workspace.careerProfile}
                  activeDiscipline={activeDiscipline}
                />

                {/* Active Visual Sandbox Sheet */}
                <section className="ll-sheet" aria-label={`Interactive visual lab ${currentModule.title}`}>
                  <div className="ll-sheet-bar">
                    <span className="ll-tag">
                      <strong>
                        {currentModule.sheetCode} · {currentModule.title}
                      </strong>{" "}
                      &middot; {currentModule.stageLabel}
                    </span>
                    <div className="ll-pill-row">
                      <span className="ll-pill">{currentModule.visualFormat}</span>
                      <span className="ll-pill">{currentModule.minutes} min</span>
                      {completedSet.has(activeLab) && (
                        <span className="ll-pill ll-pill-ok">COMPLETED ✓</span>
                      )}
                    </div>
                  </div>

                  <div className="ll-sheet-body">
                    <p className="ll-lede" style={{ marginBottom: 16 }}>
                      {currentModule.oneLineGoal}
                    </p>

                    {studioStatus && (
                      <div
                        className={`ll-banner ${
                          studioStatus.type === "ok" ? "ll-banner-ok" : "ll-banner-danger"
                        }`}
                        role="status"
                        style={{ marginBottom: 14 }}
                      >
                        <span>{studioStatus.text}</span>
                        <div className="ll-pill-row">
                          {studioStatus.retryAction && (
                            <button
                              type="button"
                              className="ll-btn ll-btn-sm"
                              onClick={studioStatus.retryAction}
                            >
                              Retry
                            </button>
                          )}
                          {studioStatus.type === "ok" && nextModule && (
                            <button
                              type="button"
                              className="ll-btn ll-btn-amber ll-btn-sm"
                              onClick={() => navigateTo("studio", nextModule.slug)}
                            >
                              Next: {nextModule.shortTitle} &rarr;
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {(activeLab === "token-context" ||
                      activeLab === "prediction-calculator" ||
                      activeLab === "grounding-radar" ||
                      activeLab === "redaction-shield") && (
                      <Stage1VisualLabs
                        key={activeLab}
                        labSlug={activeLab}
                        isCompleted={completedSet.has(activeLab)}
                        saving={savingLab}
                        onComplete={(score, snap) => void handleCompleteLab(activeLab, score, snap)}
                      />
                    )}

                    {(activeLab === "prompt-architecture" ||
                      activeLab === "trap-spotter" ||
                      activeLab === "workflow-pipeline") && (
                      <Stage2VisualLabs
                        key={`${activeLab}-${activeDiscipline}-${activeState}`}
                        labSlug={activeLab}
                        disciplineSlug={activeDiscipline}
                        activeState={activeState}
                        isCompleted={completedSet.has(activeLab)}
                        saving={savingLab}
                        onComplete={(score, snap) => void handleCompleteLab(activeLab, score, snap)}
                        onReliabilitySaved={(ws) => setWorkspace(ws)}
                      />
                    )}

                    {(activeLab === "skills-mcp" ||
                      activeLab === "eval-governance" ||
                      activeLab === "handover-capstone") && (
                      <Stage3VisualLabs
                        key={`${activeLab}-${activeDiscipline}`}
                        labSlug={activeLab}
                        disciplineSlug={activeDiscipline}
                        seniorityTier={workspace.careerProfile?.seniorityTier ?? "practitioner"}
                        isCompleted={completedSet.has(activeLab)}
                        saving={savingLab}
                        onComplete={(score, snap) => void handleCompleteLab(activeLab, score, snap)}
                        onReliabilitySaved={(ws) => setWorkspace(ws)}
                      />
                    )}
                  </div>
                </section>
              </>
            )}

            {view === "portfolio" && (
              <PortfolioView
                workspace={workspace}
                activeDiscipline={activeDiscipline}
                onWorkspaceUpdate={(ws) => setWorkspace(ws)}
                onGoToOnboarding={() => navigateTo("onboarding")}
              />
            )}
          </>
        )}
      </main>

      <footer className="ll-footer ll-no-print">
        <div className="ll-wrap ll-footer-in">
          <span>
            <strong>Learn Lab. DA</strong> &middot; An open-source visual learning tool from
            Development Awareness &middot; MIT License
          </span>
          <span>
            Zero external AI API keys required &middot; Working educational simulations only —
            statutory, structural, QS &amp; API valuation decisions require qualified human
            sign-off.
          </span>
        </div>
      </footer>
    </div>
  );
}
