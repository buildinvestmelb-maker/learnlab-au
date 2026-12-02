"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { DISCIPLINES, STATE_CONTEXT } from "@/data/disciplines";
import type {
  CertificateTierBadge,
  DisciplineSlug,
  WorkspacePayload,
} from "@/types/learnlab";

interface PortfolioViewProps {
  workspace: WorkspacePayload;
  activeDiscipline: DisciplineSlug;
  onWorkspaceUpdate: (ws: WorkspacePayload) => void;
  onGoToOnboarding: () => void;
}

function makeReqId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

const TIER_CONFIG: Array<{
  tier: CertificateTierBadge;
  title: string;
  minLabs: number;
  needsLog: boolean;
  cpdHours: number;
}> = [
  {
    tier: "explorer",
    title: "AI Foundations Explorer",
    minLabs: 2,
    needsLog: false,
    cpdHours: 1.0,
  },
  {
    tier: "practitioner",
    title: "Applied Property AI Practitioner",
    minLabs: 4,
    needsLog: true,
    cpdHours: 2.0,
  },
  {
    tier: "architect",
    title: "Property AI Practice Architect",
    minLabs: 7,
    needsLog: true,
    cpdHours: 3.5,
  },
];

export function PortfolioView({
  workspace,
  activeDiscipline,
  onWorkspaceUpdate,
  onGoToOnboarding,
}: PortfolioViewProps) {
  const [issuingTier, setIssuingTier] = useState<CertificateTierBadge | null>(null);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);
  const [deletingCareer, setDeletingCareer] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "danger"; text: string } | null>(null);

  const inFlightCertRef = useRef(false);
  const certReqIdsRef = useRef<Record<string, string>>({});

  const completedSlugs = new Set(workspace.completions.map((c) => c.labSlug));
  const stage1Pct = Math.round(
    (["token-context", "prediction-calculator", "grounding-radar", "redaction-shield"].filter(
      (s) => completedSlugs.has(s as never)
    ).length /
      4) *
      100
  );
  const governancePct = Math.min(
    100,
    (completedSlugs.has("redaction-shield") ? 40 : 0) +
      (completedSlugs.has("eval-governance") ? 35 : 0) +
      (workspace.reliabilityLogs.length > 0 ? 25 : 0)
  );
  const stage2Pct = Math.round(
    (["prompt-architecture", "trap-spotter", "workflow-pipeline"].filter((s) =>
      completedSlugs.has(s as never)
    ).length /
      3) *
      100
  );
  const stage3Pct = Math.round(
    (["skills-mcp", "eval-governance", "handover-capstone"].filter((s) =>
      completedSlugs.has(s as never)
    ).length /
      3) *
      100
  );

  const disciplineMeta = DISCIPLINES[activeDiscipline];
  const stateMeta = STATE_CONTEXT[workspace.user.activeState];

  async function issueCertificate(tier: CertificateTierBadge) {
    if (inFlightCertRef.current || issuingTier) return;
    inFlightCertRef.current = true;
    setIssuingTier(tier);
    setBanner(null);

    const key = `${tier}:${activeDiscipline}`;
    if (!certReqIdsRef.current[key]) {
      certReqIdsRef.current[key] = makeReqId("cert");
    }

    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineSlug: activeDiscipline,
          tierBadge: tier,
          clientRequestId: certReqIdsRef.current[key],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({
          type: "danger",
          text: data.error ?? "Could not issue your CPD certificate right now.",
        });
        return;
      }
      setBanner({
        type: "ok",
        text: data.deduplicated
          ? "This CPD certificate is already issued in your portfolio (duplicate prevented)."
          : "Visual CPD Skill Portfolio certificate issued and saved cleanly in the cloud.",
      });
      onWorkspaceUpdate(data as WorkspacePayload);
    } catch {
      setBanner({
        type: "danger",
        text: "Network error while issuing certificate. Please retry in a moment.",
      });
    } finally {
      inFlightCertRef.current = false;
      setIssuingTier(null);
    }
  }

  async function deleteReliabilityLog(id: string) {
    if (deletingLogId) return;
    setDeletingLogId(id);
    setBanner(null);
    try {
      const res = await fetch(`/api/reliability-logs/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: "danger", text: data.error ?? "Could not delete log right now." });
        return;
      }
      setBanner({ type: "ok", text: "Written Reliability Decision deleted from your register." });
      onWorkspaceUpdate(data as WorkspacePayload);
    } catch {
      setBanner({ type: "danger", text: "Connection error while deleting log. Please retry." });
    } finally {
      setDeletingLogId(null);
    }
  }

  async function deleteCareerProfile() {
    if (deletingCareer) return;
    setDeletingCareer(true);
    setBanner(null);
    try {
      const res = await fetch("/api/career-profile", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({
          type: "danger",
          text: data.error ?? "Could not remove LinkedIn career profile right now.",
        });
        return;
      }
      setBanner({
        type: "ok",
        text: "All imported LinkedIn career data permanently removed from your account.",
      });
      onWorkspaceUpdate(data as WorkspacePayload);
    } catch {
      setBanner({ type: "danger", text: "Network error while removing profile data." });
    } finally {
      setDeletingCareer(false);
    }
  }

  function exportLogsMarkdown() {
    const lines = [
      `# Learn Lab. DA — Written Reliability Decision Register`,
      `Learner: ${workspace.user.fullName}`,
      `Exported: ${new Date().toISOString()}`,
      ``,
      `> Pre-Certification Notice: Educational working drafts only — statutory planning, structural engineering, QS cost planning, and API valuations require qualified human sign-off.`,
      ``,
      ...workspace.reliabilityLogs.flatMap((log) => [
        `## ${log.projectReference} (${DISCIPLINES[log.disciplineSlug].shortLabel})`,
        `- **Date:** ${new Date(log.createdAt).toLocaleDateString("en-AU")}`,
        `- **Workflow Stage:** ${log.workflowStage}`,
        `- **AI Risk / Trap Observed:** ${log.riskFinding}`,
        `- **Deterministic / Source Check:** ${log.verificationCheck}`,
        `- **Qualified Sign-Off Role:** ${log.humanSignoffOwner}`,
        `- **Confidence:** ${log.confidenceLevel.toUpperCase()}`,
        ``,
      ]),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "learnlab-reliability-register.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  // 4-axis Radar SVG polygon coordinates (center 130, 120, radius 82)
  const rTop = Math.max(12, (stage1Pct / 100) * 80);
  const rRight = Math.max(12, (governancePct / 100) * 80);
  const rBottom = Math.max(12, (stage2Pct / 100) * 80);
  const rLeft = Math.max(12, (stage3Pct / 100) * 80);
  const radarPoly = `${130},${120 - rTop} ${130 + rRight},${120} ${130},${120 + rBottom} ${130 - rLeft},${120}`;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {banner && (
        <div
          className={`ll-banner ${banner.type === "ok" ? "ll-banner-ok" : "ll-banner-danger"}`}
          role="status"
        >
          <span>{banner.text}</span>
        </div>
      )}

      {/* Visual Skill Radar & LinkedIn Profile Manager */}
      <section className="ll-sheet" aria-label="Visual skill portfolio and LinkedIn data manager">
        <div className="ll-sheet-bar">
          <span className="ll-tag">
            <strong>LL-04 · VISUAL SKILL PORTFOLIO &amp; CAREER DATA</strong>
          </span>
          <span className="ll-pill ll-pill-ok">
            {workspace.completions.length} / 10 Visual Labs Complete
          </span>
        </div>

        <div className="ll-sheet-body">
          <div className="ll-grid-2">
            {/* 4-Axis Visual Skill Radar */}
            <div className="ll-panel-dark" style={{ display: "grid", placeItems: "center" }}>
              <span className="ll-tag" style={{ justifySelf: "start", marginBottom: 8 }}>
                <strong>MASTERY RADAR (UNDERSTANDING &rarr; APPLIED)</strong>
              </span>
              <svg
                viewBox="0 0 260 245"
                style={{ width: "100%", maxWidth: 300, height: "auto" }}
                role="img"
                aria-label="4-axis visual AI skill mastery radar"
              >
                {[28, 54, 80].map((r) => (
                  <polygon
                    key={r}
                    points={`130,${120 - r} ${130 + r},120 130,${120 + r} ${130 - r},120`}
                    fill="none"
                    stroke="var(--rule)"
                  />
                ))}
                <line x1="130" y1="38" x2="130" y2="202" stroke="var(--rule-2)" />
                <line x1="48" y1="120" x2="212" y2="120" stroke="var(--rule-2)" />
                <polygon
                  points={radarPoly}
                  fill="var(--warn-soft)"
                  stroke="var(--warn)"
                  strokeWidth="2.2"
                />
                <text x="130" y="22" textAnchor="middle" fill="var(--fg)" fontSize="10" fontFamily="var(--mono)">
                  AI UNDERSTANDING ({stage1Pct}%)
                </text>
                <text x="218" y="124" textAnchor="start" fill="var(--fg)" fontSize="9.5" fontFamily="var(--mono)">
                  GOV ({governancePct}%)
                </text>
                <text x="130" y="224" textAnchor="middle" fill="var(--fg)" fontSize="10" fontFamily="var(--mono)">
                  APPLIED WORKFLOWS ({stage2Pct}%)
                </text>
                <text x="42" y="124" textAnchor="end" fill="var(--fg)" fontSize="9.5" fontFamily="var(--mono)">
                  ARCH ({stage3Pct}%)
                </text>
              </svg>
            </div>

            {/* LinkedIn Profile Privacy & Management Card */}
            <div className="ll-panel" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
              <div>
                <span className="ll-tag" style={{ marginBottom: 8 }}>
                  <strong>PRIVATE LINKEDIN EXPERIENCE PROFILE</strong>
                </span>
                {workspace.careerProfile ? (
                  <div style={{ display: "grid", gap: 6, fontSize: 13.5 }}>
                    <p style={{ margin: 0, fontWeight: 600 }}>{workspace.careerProfile.headline}</p>
                    <p className="ll-muted" style={{ margin: 0 }}>
                      Tier: <strong>{workspace.careerProfile.seniorityTier.toUpperCase()}</strong>{" "}
                      &middot; Experience:{" "}
                      <strong>{workspace.careerProfile.totalYearsExperience} yrs</strong> &middot;
                      AI Readiness:{" "}
                      <strong>{workspace.careerProfile.aiReadinessTier.toUpperCase()}</strong>
                    </p>
                    <p className="ll-muted" style={{ margin: 0 }}>
                      Roles saved: {workspace.careerProfile.roles.length} &middot; Skills matched:{" "}
                      {workspace.careerProfile.skills.length} &middot; Raw PDF bytes retained: 0 B
                    </p>
                  </div>
                ) : (
                  <p className="ll-muted" style={{ margin: 0 }}>
                    No LinkedIn career data stored. Upload your Save-to-PDF export anytime to
                    calibrate visual labs.
                  </p>
                )}
              </div>

              <div className="ll-pill-row">
                <button type="button" className="ll-btn ll-btn-amber ll-btn-sm" onClick={onGoToOnboarding}>
                  {workspace.careerProfile ? "Update LinkedIn PDF / Timeline" : "Load LinkedIn Experience"}
                </button>
                {workspace.careerProfile && (
                  <button
                    type="button"
                    className="ll-btn ll-btn-danger ll-btn-sm"
                    onClick={deleteCareerProfile}
                    disabled={deletingCareer}
                  >
                    {deletingCareer ? "Deleting..." : "Delete LinkedIn Data"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CPD Skill Portfolio Certificate Issuer */}
      <section className="ll-sheet" aria-label="CPD skill portfolio certificates">
        <div className="ll-sheet-bar">
          <span className="ll-tag">
            <strong>CPD SKILL PORTFOLIO &amp; COMPLETION CERTIFICATES</strong>
          </span>
          <span className="ll-pill">
            {disciplineMeta.shortLabel} &middot; {stateMeta.code}
          </span>
        </div>

        <div className="ll-sheet-body">
          <div className="ll-guardrail" style={{ marginBottom: 14 }}>
            <strong>Pre-Certification Notice:</strong> Learn Lab. DA certificates verify open-source
            interactive completion only — they are not formal statutory registrations, RICS/API
            valuer licences, or engineering certifications.
          </div>

          <div className="ll-grid-3" style={{ marginBottom: 16 }}>
            {TIER_CONFIG.map((cfg) => {
              const existing = workspace.certificates.find(
                (c) => c.tierBadge === cfg.tier && c.disciplineSlug === activeDiscipline
              );
              const eligible =
                workspace.completions.length >= cfg.minLabs &&
                (!cfg.needsLog || workspace.reliabilityLogs.length >= 1);

              return (
                <div key={cfg.tier} className="ll-panel" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 10 }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span className="ll-mono" style={{ fontSize: 11, color: "var(--fg-3)" }}>
                        {cfg.cpdHours.toFixed(1)} CPD HRS
                      </span>
                      {existing && <span className="ll-pill ll-pill-ok">ISSUED</span>}
                    </div>
                    <h3 className="ll-h3">{cfg.title}</h3>
                    <p className="ll-muted" style={{ margin: 0, fontSize: 12.5 }}>
                      Requires {cfg.minLabs}+ visual labs
                      {cfg.needsLog ? " + 1 Written Reliability Decision" : ""}.
                    </p>
                  </div>

                  {existing ? (
                    <Link
                      href={`/certificates/${existing.id}`}
                      className="ll-btn ll-btn-amber ll-btn-sm"
                    >
                      Open Printable Certificate &rarr;
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="ll-btn ll-btn-primary ll-btn-sm"
                      disabled={!eligible || issuingTier !== null}
                      onClick={() => issueCertificate(cfg.tier)}
                    >
                      {issuingTier === cfg.tier
                        ? "Issuing..."
                        : eligible
                          ? "Issue CPD Certificate"
                          : `Complete ${Math.max(0, cfg.minLabs - workspace.completions.length)} More Lab(s)`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {workspace.certificates.length > 0 && (
            <div className="ll-table-wrap">
              <table className="ll-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Credential</th>
                    <th>Discipline</th>
                    <th>CPD</th>
                    <th>Issued</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {workspace.certificates.map((cert) => (
                    <tr key={cert.id}>
                      <td className="ll-mono">{cert.certificateCode}</td>
                      <td>
                        <strong>
                          {cert.tierBadge === "architect"
                            ? "Property AI Practice Architect"
                            : cert.tierBadge === "practitioner"
                              ? "Applied Property AI Practitioner"
                              : "AI Foundations Explorer"}
                        </strong>
                      </td>
                      <td>{cert.disciplineLabel}</td>
                      <td className="ll-mono">{cert.cpdHours.toFixed(1)}h</td>
                      <td className="ll-mono">
                        {new Date(cert.issuedAt).toLocaleDateString("en-AU")}
                      </td>
                      <td>
                        <Link href={`/certificates/${cert.id}`} className="ll-btn ll-btn-sm">
                          Open / Print
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Private Written Reliability Decision Register */}
      <section className="ll-sheet" aria-label="Written Reliability Decision register">
        <div className="ll-sheet-bar">
          <span className="ll-tag">
            <strong>PRIVATE WRITTEN RELIABILITY DECISION REGISTER</strong> ({workspace.reliabilityLogs.length})
          </span>
          {workspace.reliabilityLogs.length > 0 && (
            <button type="button" className="ll-btn ll-btn-sm" onClick={exportLogsMarkdown}>
              Export Register (.md)
            </button>
          )}
        </div>

        <div className="ll-sheet-body">
          {workspace.reliabilityLogs.length === 0 ? (
            <p className="ll-muted" style={{ margin: 0 }}>
              No Written Reliability Decisions logged yet. Complete the Visual Trap-Spotter (LL-06)
              or Cross-Discipline Handover Capstone (LL-10) to save your first RICS-aligned entry.
            </p>
          ) : (
            <div className="ll-table-wrap">
              <table className="ll-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Discipline</th>
                    <th>Risk / Trap Observed</th>
                    <th>Sign-Off Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {workspace.reliabilityLogs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <strong>{log.projectReference}</strong>
                        <div className="ll-muted" style={{ fontSize: 11.5 }}>
                          {log.workflowStage}
                        </div>
                      </td>
                      <td>{DISCIPLINES[log.disciplineSlug].shortLabel}</td>
                      <td>{log.riskFinding}</td>
                      <td>{log.humanSignoffOwner}</td>
                      <td>
                        <div className="ll-pill-row">
                          <Link href={`/reliability/${log.id}`} className="ll-btn ll-btn-sm">
                            Open
                          </Link>
                          <button
                            type="button"
                            className="ll-btn ll-btn-danger ll-btn-sm"
                            disabled={deletingLogId === log.id}
                            onClick={() => deleteReliabilityLog(log.id)}
                          >
                            {deletingLogId === log.id ? "..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
