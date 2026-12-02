"use client";

import { useState } from "react";
import { DISCIPLINES, STATE_CONTEXT } from "@/data/disciplines";
import { ReliabilityForm } from "@/components/ReliabilityForm";
import type {
  AustralianState,
  DisciplineSlug,
  LabSlug,
  WorkspacePayload,
} from "@/types/learnlab";

interface Stage2LabProps {
  labSlug: Extract<LabSlug, "prompt-architecture" | "trap-spotter" | "workflow-pipeline">;
  disciplineSlug: DisciplineSlug;
  activeState: AustralianState;
  isCompleted: boolean;
  saving: boolean;
  onComplete: (score: number, snapshot: Record<string, unknown>) => void;
  onReliabilitySaved: (workspace: WorkspacePayload) => void;
}

const PROMPT_BLOCKS = [
  { id: "role", label: "Role Lens", note: "Pins built-environment expertise & terminology" },
  { id: "jurisdiction", label: "State / Statutory Context", note: "Grounds local scheme, levies & code" },
  { id: "source", label: "Source-Only Citation Rule", note: "Requires page/clause ref for every figure" },
  { id: "deterministic", label: "Zero AI Arithmetic Rule", note: "Delegates totals & RLV to deterministic software" },
  { id: "schema", label: "Structured Table Schema", note: "Eliminates rambling prose essays" },
] as const;

function PromptArchitectureLab({
  disciplineSlug,
  activeState,
  isCompleted,
  saving,
  onComplete,
}: Omit<Stage2LabProps, "labSlug" | "onReliabilitySaved">) {
  const meta = DISCIPLINES[disciplineSlug];
  const stateMeta = STATE_CONTEXT[activeState];
  const [enabledBlocks, setEnabledBlocks] = useState<string[]>(["role"]);
  const [copied, setCopied] = useState(false);

  const count = enabledBlocks.length;
  const citationPct = enabledBlocks.includes("source") ? 100 : 10;
  const mathSafetyPct = enabledBlocks.includes("deterministic") ? 100 : 20;
  const clarityPct = Math.round((count / PROMPT_BLOCKS.length) * 100);
  const allEnabled = count === PROMPT_BLOCKS.length;

  const renderedPrompt = meta.promptLab.workplacePromptTemplate.replace(
    "{{STATE}}",
    `${stateMeta.code} (${stateMeta.planningFramework})`
  );

  function toggleBlock(id: string) {
    setEnabledBlocks((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(renderedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-guardrail">
        <strong>Qualified Human Sign-Off Required ({meta.label}):</strong> {meta.signOffNotice}
      </div>

      {/* Modular interactive blocks */}
      <div className="ll-panel">
        <span className="ll-tag" style={{ marginBottom: 10 }}>
          <strong>TOGGLE MODULAR PROMPT BLOCKS ({count}/5 ACTIVE)</strong>
        </span>
        <div className="ll-pill-row">
          {PROMPT_BLOCKS.map((b) => {
            const on = enabledBlocks.includes(b.id);
            return (
              <button
                key={b.id}
                type="button"
                className={`ll-choice-btn ${on ? "selected" : ""}`}
                aria-pressed={on}
                onClick={() => toggleBlock(b.id)}
              >
                <span className="ll-mono">{on ? "✓" : "+"}</span>
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="ll-kpi-strip">
        <div className="ll-kpi">
          <div className="ll-kpi-label">Active State</div>
          <div className="ll-kpi-value">{stateMeta.code}</div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Citation Coverage</div>
          <div
            className="ll-kpi-value"
            style={{ color: citationPct === 100 ? "var(--ok)" : "var(--warn)" }}
          >
            {citationPct}%
          </div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Math Safety</div>
          <div
            className="ll-kpi-value"
            style={{ color: mathSafetyPct === 100 ? "var(--ok)" : "var(--danger)" }}
          >
            {mathSafetyPct}%
          </div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Schema Precision</div>
          <div className="ll-kpi-value">{clarityPct}%</div>
        </div>
      </div>

      {/* Side-by-side live visual diff */}
      <div className="ll-grid-2">
        <div className="ll-panel-dark">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span className="ll-tag">
              <strong>BEFORE · WEAK ONE-LINER</strong>
            </span>
            <span className="ll-pill ll-pill-danger">High Drift Risk</span>
          </div>
          <p className="ll-mono" style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 0 }}>
            &ldquo;{meta.promptLab.weakPrompt}&rdquo;
          </p>
          <div style={{ display: "grid", gap: 8 }}>
            {meta.promptLab.weakOutput.map((line, idx) => (
              <p
                key={idx}
                style={{
                  margin: 0,
                  padding: 10,
                  borderRadius: 4,
                  background: "var(--danger-soft)",
                  border: "1px solid var(--danger)",
                  fontSize: 13,
                }}
              >
                {line}
              </p>
            ))}
          </div>
        </div>

        <div className="ll-panel">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span className="ll-tag">
              <strong>AFTER · STRUCTURED CITED OUTPUT ({stateMeta.code})</strong>
            </span>
            <span className={`ll-pill ${allEnabled ? "ll-pill-ok" : "ll-pill-amber"}`}>
              {allEnabled ? "Audit-Ready" : `${count}/5 Blocks`}
            </span>
          </div>
          <div className="ll-table-wrap">
            <table className="ll-table">
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Extracted Fact</th>
                  <th>Citation</th>
                </tr>
              </thead>
              <tbody>
                {meta.promptLab.structuredRows.map((row, idx) => (
                  <tr
                    key={row.field}
                    style={{
                      opacity: idx < Math.max(1, count) ? 1 : 0.32,
                      transition: "opacity 160ms var(--ease)",
                    }}
                  >
                    <td>
                      <strong>{row.field}</strong>
                    </td>
                    <td>{row.value}</td>
                    <td className="ll-mono" style={{ fontSize: 11.5 }}>
                      {enabledBlocks.includes("source") ? row.citation : "Missing citation"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Copyable workplace prompt card */}
      <div className="ll-panel-dark">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            marginBottom: 8,
            flexWrap: "wrap",
          }}
        >
          <span className="ll-tag">
            <strong>COPYABLE WORKPLACE PROMPT ({meta.shortLabel} · {stateMeta.code})</strong>
          </span>
          <button type="button" className="ll-btn ll-btn-amber ll-btn-sm" onClick={copyPrompt}>
            {copied ? "Copied to Clipboard" : "Copy Structured Prompt"}
          </button>
        </div>
        <pre
          className="ll-mono"
          style={{
            margin: 0,
            whiteSpace: "pre-wrap",
            fontSize: 12.5,
            color: "var(--fg-2)",
            lineHeight: 1.5,
          }}
        >
          {renderedPrompt}
        </pre>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="ll-muted">
          Goal: Activate all 5 visual prompt blocks to transform the output into an audit-ready
          table.
        </span>
        <button
          type="button"
          className="ll-btn ll-btn-primary ll-btn-sm"
          disabled={!allEnabled || saving}
          onClick={() => onComplete(100, { disciplineSlug, activeState, enabledBlocks })}
        >
          {saving ? "Saving..." : isCompleted ? "Completed · Re-Save" : "Complete Visual Lab"}
        </button>
      </div>
    </div>
  );
}

function DisciplineSchematicBackdrop({
  kind,
}: {
  kind: (typeof DISCIPLINES)["feasibility-finance"]["trapLab"]["diagramKind"];
}) {
  switch (kind) {
    case "rlv-waterfall":
      return (
        <g opacity="0.55">
          <rect x="45" y="130" width="90" height="90" fill="none" stroke="var(--rule-2)" strokeWidth="1.5" />
          <rect x="175" y="85" width="110" height="135" fill="none" stroke="var(--rule-2)" strokeWidth="1.5" />
          <rect x="330" y="110" width="120" height="110" fill="none" stroke="var(--rule-2)" strokeWidth="1.5" />
          <rect x="500" y="70" width="120" height="150" fill="none" stroke="var(--rule-2)" strokeWidth="1.5" />
          <line x1="25" y1="220" x2="675" y2="220" stroke="var(--fg-3)" strokeWidth="1.5" />
        </g>
      );
    case "zoning-parcel":
      return (
        <g opacity="0.55">
          <polygon points="80,55 610,55 640,225 60,225" fill="none" stroke="var(--fg-3)" strokeWidth="1.5" />
          <path d="M 65 135 Q 240 120 340 225 L 60 225 Z" fill="var(--warn-soft)" stroke="var(--warn)" strokeDasharray="4 4" />
          <line x1="80" y1="100" x2="615" y2="100" stroke="var(--rule-2)" strokeDasharray="3 4" />
        </g>
      );
    case "floorplan-ncc":
      return (
        <g opacity="0.55">
          <rect x="70" y="45" width="560" height="185" fill="none" stroke="var(--fg-3)" strokeWidth="2" />
          <rect x="70" y="45" width="190" height="105" fill="none" stroke="var(--rule-2)" strokeWidth="1.5" />
          <rect x="260" y="45" width="140" height="185" fill="none" stroke="var(--rule-2)" strokeWidth="1.5" />
          <rect x="400" y="120" width="230" height="110" fill="none" stroke="var(--rule-2)" strokeWidth="1.5" />
        </g>
      );
    default:
      return (
        <g opacity="0.5">
          {[80, 150, 220].map((y) => (
            <line key={y} x1="40" y1={y} x2="660" y2={y} stroke="var(--rule-2)" strokeDasharray="3 4" />
          ))}
          {[140, 320, 500].map((x) => (
            <line key={x} x1={x} y1="40" x2={x} y2="235" stroke="var(--rule-2)" strokeDasharray="3 4" />
          ))}
          <rect x="40" y="40" width="620" height="195" fill="none" stroke="var(--fg-3)" strokeWidth="1.5" />
        </g>
      );
  }
}

function TrapSpotterLab({
  disciplineSlug,
  isCompleted,
  saving,
  onComplete,
  onReliabilitySaved,
}: Omit<Stage2LabProps, "labSlug" | "activeState">) {
  const meta = DISCIPLINES[disciplineSlug];
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeHotspotId, setActiveHotspotId] = useState<string>(
    meta.trapLab.hotspots[0]?.id ?? ""
  );

  const traps = meta.trapLab.hotspots.filter((h) => h.isTrap);
  const foundTraps = traps.filter((h) => selectedIds.includes(h.id));
  const allTrapsFound = foundTraps.length === traps.length;
  const activeHotspot =
    meta.trapLab.hotspots.find((h) => h.id === activeHotspotId) ?? meta.trapLab.hotspots[0];

  function inspectHotspot(id: string) {
    setActiveHotspotId(id);
    setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-guardrail">
        <strong>Qualified Human Sign-Off Required ({meta.label}):</strong> {meta.signOffNotice}
      </div>

      <div className="ll-grid-hero" style={{ alignItems: "stretch" }}>
        {/* Left: Interactive Visual Schematic Canvas */}
        <div className="ll-panel-dark">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              marginBottom: 10,
              flexWrap: "wrap",
            }}
          >
            <span className="ll-tag">
              <strong>{meta.trapLab.scenarioTitle}</strong>
            </span>
            <span className={`ll-pill ${allTrapsFound ? "ll-pill-ok" : "ll-pill-amber"}`}>
              Traps Found: {foundTraps.length} / {traps.length}
            </span>
          </div>

          <div className="ll-svg-stage">
            <svg
              viewBox="0 0 700 270"
              style={{ width: "100%", height: "auto", display: "block" }}
              role="img"
              aria-label={`Interactive visual schematic for ${meta.label}`}
            >
              <DisciplineSchematicBackdrop kind={meta.trapLab.diagramKind} />
              <text x="20" y="24" fill="var(--fg-3)" fontSize="10.5" fontFamily="var(--mono)">
                SOURCE: {meta.trapLab.sourceDocumentLabel.toUpperCase()}
              </text>

              {meta.trapLab.hotspots.map((spot) => {
                const cx = (spot.x / 100) * 700;
                const cy = (spot.y / 100) * 270;
                const inspected = selectedIds.includes(spot.id);
                const isActive = activeHotspot?.id === spot.id;
                const color = !inspected
                  ? "var(--warn)"
                  : spot.isTrap
                    ? "var(--danger)"
                    : "var(--ok)";

                return (
                  <g
                    key={spot.id}
                    transform={`translate(${cx}, ${cy})`}
                    style={{ cursor: "pointer" }}
                    onClick={() => inspectHotspot(spot.id)}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect ${spot.label}: ${spot.metricBadge}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        inspectHotspot(spot.id);
                      }
                    }}
                  >
                    <rect
                      x="-74"
                      y="-24"
                      width="148"
                      height="48"
                      rx="5"
                      fill="var(--bg-2)"
                      stroke={color}
                      strokeWidth={isActive ? "2.6" : "1.6"}
                    />
                    <text
                      textAnchor="middle"
                      y="-4"
                      fill="var(--fg)"
                      fontSize="11.5"
                      fontWeight="600"
                    >
                      {spot.label}
                    </text>
                    <text
                      textAnchor="middle"
                      y="13"
                      fill={color}
                      fontSize="10.5"
                      fontFamily="var(--mono)"
                    >
                      {spot.metricBadge}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="ll-pill-row" style={{ marginTop: 10 }}>
            {meta.trapLab.hotspots.map((spot) => {
              const inspected = selectedIds.includes(spot.id);
              return (
                <button
                  key={spot.id}
                  type="button"
                  className={`ll-choice-btn ${activeHotspot?.id === spot.id ? "selected" : ""}`}
                  onClick={() => inspectHotspot(spot.id)}
                >
                  <span>{inspected ? (spot.isTrap ? "⚑" : "✓") : "◎"}</span>
                  <span>{spot.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Live Visual Diagnostic Inspector */}
        <div className="ll-panel" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
          {activeHotspot && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span className="ll-tag">
                  <strong>INSPECTION FINDING</strong>
                </span>
                <span
                  className={`ll-pill ${
                    activeHotspot.isTrap ? "ll-pill-danger" : "ll-pill-ok"
                  }`}
                >
                  {activeHotspot.impactTag}
                </span>
              </div>
              <h3 className="ll-h3">{activeHotspot.label}</h3>
              <div className="ll-panel-dark" style={{ marginBottom: 10, padding: 12 }}>
                <span className="ll-label" style={{ display: "block", marginBottom: 4 }}>
                  What AI Claimed
                </span>
                <p style={{ margin: 0, fontSize: 13.5, color: "var(--fg-2)" }}>
                  {activeHotspot.aiClaim}
                </p>
              </div>
              <div
                className="ll-panel-dark"
                style={{
                  padding: 12,
                  borderColor: activeHotspot.isTrap ? "var(--danger)" : "var(--ok)",
                }}
              >
                <span className="ll-label" style={{ display: "block", marginBottom: 4 }}>
                  Verified Ground Truth
                </span>
                <p style={{ margin: 0, fontSize: 13.5, color: "var(--fg)" }}>
                  {activeHotspot.actualTruth}
                </p>
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="ll-muted">
              Click all 3 planted traps on the schematic to unlock completion.
            </span>
            <button
              type="button"
              className="ll-btn ll-btn-primary ll-btn-sm"
              disabled={!allTrapsFound || saving}
              onClick={() =>
                onComplete(100, { disciplineSlug, foundTrapIds: foundTraps.map((t) => t.id) })
              }
            >
              {saving ? "Saving..." : isCompleted ? "Completed · Re-Save" : "Complete Visual Lab"}
            </button>
          </div>
        </div>
      </div>

      <ReliabilityForm
        labSlug="trap-spotter"
        disciplineSlug={disciplineSlug}
        defaultWorkflowStage={`${meta.shortLabel} — Visual Trap Audit`}
        defaultProjectReference={`${meta.code}-Visual-Audit`}
        onSaved={(ws) => onReliabilitySaved(ws)}
      />
    </div>
  );
}

function WorkflowPipelineLab({
  disciplineSlug,
  isCompleted,
  saving,
  onComplete,
}: Omit<Stage2LabProps, "labSlug" | "activeState" | "onReliabilitySaved">) {
  const meta = DISCIPLINES[disciplineSlug];
  const [redactionOn, setRedactionOn] = useState(true);
  const [deterministicOn, setDeterministicOn] = useState(false);
  const [humanGateOn, setHumanGateOn] = useState(false);
  const [runCount, setRunCount] = useState(0);

  const passedAll = redactionOn && deterministicOn && humanGateOn;
  const failureReason = !redactionOn
    ? "CONFIDENTIALITY BREACH: Unredacted vendor pricing & tenant PII exited to external prompt."
    : !deterministicOn
      ? "ARITHMETIC CASCADE: Probabilistic math drifted $640k downstream into the IC/Lender pack."
      : !humanGateOn
        ? "RICS 2026 GOVERNANCE FAIL: Unverified draft released without qualified human sign-off."
        : "ALL GATES VERIFIED: Redacted extraction -> deterministic check -> qualified sign-off passed cleanly.";

  const stages = [
    { label: "01 Source Pack", status: "ok", sub: "PDF / CSV / Drawing" },
    { label: "02 Redaction", status: redactionOn ? "ok" : "fail", sub: redactionOn ? "Masked" : "BYPASSED" },
    { label: "03 AI Extract", status: "ok", sub: "Cited Draft Only" },
    { label: "04 Deterministic", status: deterministicOn ? "ok" : "fail", sub: deterministicOn ? "Engine Verified" : "BYPASSED" },
    { label: "05 Human Gate", status: humanGateOn ? "ok" : "fail", sub: humanGateOn ? meta.signOffOwner.split("/")[0] : "BYPASSED" },
    { label: "06 Output", status: passedAll ? "ok" : "fail", sub: passedAll ? "Audit-Ready" : "CORRUPTED" },
  ];

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-guardrail">
        <strong>Pipeline Safety Principle:</strong> Toggle each safety gate below and click{" "}
        <strong>Simulate Project Run</strong> to observe how skipping a single gate cascades
        failures downstream.
      </div>

      <div className="ll-pill-row">
        <button
          type="button"
          className={`ll-choice-btn ${redactionOn ? "selected" : ""}`}
          aria-pressed={redactionOn}
          onClick={() => setRedactionOn((v) => !v)}
        >
          {redactionOn ? "✓" : "✕"} Gate 02: Redaction Shield
        </button>
        <button
          type="button"
          className={`ll-choice-btn ${deterministicOn ? "selected" : ""}`}
          aria-pressed={deterministicOn}
          onClick={() => setDeterministicOn((v) => !v)}
        >
          {deterministicOn ? "✓" : "✕"} Gate 04: Deterministic Engine Check
        </button>
        <button
          type="button"
          className={`ll-choice-btn ${humanGateOn ? "selected" : ""}`}
          aria-pressed={humanGateOn}
          onClick={() => setHumanGateOn((v) => !v)}
        >
          {humanGateOn ? "✓" : "✕"} Gate 05: Qualified Human Sign-Off
        </button>
        <button
          type="button"
          className="ll-btn ll-btn-amber ll-btn-sm"
          onClick={() => setRunCount((c) => c + 1)}
        >
          Simulate Project Run #{runCount + 1}
        </button>
      </div>

      <div className="ll-svg-stage" style={{ overflowX: "auto" }}>
        <svg
          viewBox="0 0 880 180"
          style={{ width: "100%", minWidth: 660, height: "auto", display: "block" }}
          role="img"
          aria-label="6-stage Human-in-the-Loop property AI workflow pipeline"
        >
          {stages.map((st, idx) => {
            const x = 18 + idx * 144;
            const stroke = st.status === "ok" ? "var(--ok)" : "var(--danger)";
            const fill = st.status === "ok" ? "var(--ok-soft)" : "var(--danger-soft)";
            return (
              <g key={st.label}>
                {idx < stages.length - 1 && (
                  <line
                    x1={x + 124}
                    y1="90"
                    x2={x + 144}
                    y2="90"
                    stroke={st.status === "ok" ? "var(--ok)" : "var(--danger)"}
                    strokeWidth="2.5"
                    strokeDasharray={st.status === "ok" ? "none" : "4 3"}
                  />
                )}
                <rect
                  x={x}
                  y="44"
                  width="124"
                  height="92"
                  rx="6"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="1.8"
                />
                <text
                  x={x + 62}
                  y="74"
                  textAnchor="middle"
                  fill="var(--fg)"
                  fontSize="11.5"
                  fontWeight="600"
                >
                  {st.label}
                </text>
                <text
                  x={x + 62}
                  y="98"
                  textAnchor="middle"
                  fill={stroke}
                  fontSize="10"
                  fontFamily="var(--mono)"
                >
                  {st.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div
        className={`ll-banner ${passedAll ? "ll-banner-ok" : "ll-banner-danger"}`}
        role="status"
      >
        <span>{failureReason}</span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="ll-muted">
          Goal: Enable all three protection gates and run a clean simulation.
        </span>
        <button
          type="button"
          className="ll-btn ll-btn-primary ll-btn-sm"
          disabled={!passedAll || runCount < 1 || saving}
          onClick={() =>
            onComplete(100, { redactionOn, deterministicOn, humanGateOn, runCount })
          }
        >
          {saving ? "Saving..." : isCompleted ? "Completed · Re-Save" : "Complete Visual Lab"}
        </button>
      </div>
    </div>
  );
}

export function Stage2VisualLabs(props: Stage2LabProps) {
  switch (props.labSlug) {
    case "prompt-architecture":
      return <PromptArchitectureLab {...props} />;
    case "trap-spotter":
      return <TrapSpotterLab {...props} />;
    case "workflow-pipeline":
      return <WorkflowPipelineLab {...props} />;
  }
}
