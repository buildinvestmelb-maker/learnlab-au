"use client";

import { useState } from "react";
import { getCapstoneNodesForSeniority } from "@/data/curriculum";
import { DISCIPLINES } from "@/data/disciplines";
import { ReliabilityForm } from "@/components/ReliabilityForm";
import type {
  DisciplineSlug,
  LabSlug,
  SeniorityTier,
  WorkspacePayload,
} from "@/types/learnlab";

interface Stage3LabProps {
  labSlug: Extract<LabSlug, "skills-mcp" | "eval-governance" | "handover-capstone">;
  disciplineSlug: DisciplineSlug;
  seniorityTier: SeniorityTier;
  isCompleted: boolean;
  saving: boolean;
  onComplete: (score: number, snapshot: Record<string, unknown>) => void;
  onReliabilitySaved: (workspace: WorkspacePayload) => void;
}

function SkillsMcpLab({
  disciplineSlug,
  isCompleted,
  saving,
  onComplete,
}: Omit<Stage3LabProps, "labSlug" | "seniorityTier" | "onReliabilitySaved">) {
  const meta = DISCIPLINES[disciplineSlug];
  const [vaultMode, setVaultMode] = useState<"read-only" | "write">("write");
  const [daToolsConnected, setDaToolsConnected] = useState(true);
  const [erpBlocked, setErpBlocked] = useState(false);

  const safeBoundary = vaultMode === "read-only" && daToolsConnected && erpBlocked;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-guardrail">
        <strong>Architecture Standard:</strong> Package repeatable team prompts into versioned{" "}
        <code>SKILL.md</code> playbooks, restrict document connectors to <strong>Read-Only</strong>,
        route math to deterministic DA tools, and block direct AI write access to live financial or
        statutory lodgement portals.
      </div>

      <div className="ll-pill-row">
        <button
          type="button"
          className={`ll-choice-btn ${vaultMode === "read-only" ? "selected" : ""}`}
          onClick={() => setVaultMode((m) => (m === "read-only" ? "write" : "read-only"))}
        >
          Project Vault MCP: {vaultMode === "read-only" ? "READ-ONLY ✓" : "WRITE ENABLED (RISKY)"}
        </button>
        <button
          type="button"
          className={`ll-choice-btn ${daToolsConnected ? "selected" : ""}`}
          onClick={() => setDaToolsConnected((v) => !v)}
        >
          Deterministic DA Engine Bridge: {daToolsConnected ? "CONNECTED ✓" : "DISCONNECTED"}
        </button>
        <button
          type="button"
          className={`ll-choice-btn ${erpBlocked ? "selected" : ""}`}
          onClick={() => setErpBlocked((v) => !v)}
        >
          Live ERP / Council Auto-Submit: {erpBlocked ? "BLOCKED ✓" : "UNPROTECTED (CRITICAL)"}
        </button>
      </div>

      <div className="ll-grid-hero">
        <div className="ll-svg-stage">
          <svg
            viewBox="0 0 640 260"
            style={{ width: "100%", height: "auto", display: "block" }}
            role="img"
            aria-label="Agent Skills and Read-Only MCP Architecture Blueprint"
          >
            {/* Central Agent Skill */}
            <rect x="210" y="92" width="215" height="76" rx="6" fill="var(--surface)" stroke="var(--warn)" strokeWidth="2" />
            <text x="317" y="122" textAnchor="middle" fill="var(--fg)" fontSize="13" fontWeight="600">
              Team SKILL.md Playbook
            </text>
            <text x="317" y="143" textAnchor="middle" fill="var(--warn)" fontSize="10.5" fontFamily="var(--mono)">
              {meta.shortLabel} · Versioned
            </text>

            {/* Top Left: Project Vault */}
            <rect
              x="20"
              y="22"
              width="165"
              height="68"
              rx="6"
              fill={vaultMode === "read-only" ? "var(--ok-soft)" : "var(--danger-soft)"}
              stroke={vaultMode === "read-only" ? "var(--ok)" : "var(--danger)"}
            />
            <text x="102" y="49" textAnchor="middle" fill="var(--fg)" fontSize="11.5" fontWeight="600">
              Project Document Vault
            </text>
            <text x="102" y="68" textAnchor="middle" fill="var(--fg-2)" fontSize="10" fontFamily="var(--mono)">
              {vaultMode === "read-only" ? "MCP READ-ONLY" : "UNRESTRICTED WRITE"}
            </text>
            <line x1="185" y1="62" x2="210" y2="112" stroke={vaultMode === "read-only" ? "var(--ok)" : "var(--danger)"} strokeWidth="2" />

            {/* Bottom Left: Deterministic DA Tools */}
            <rect
              x="20"
              y="170"
              width="165"
              height="68"
              rx="6"
              fill={daToolsConnected ? "var(--ok-soft)" : "var(--surface)"}
              stroke={daToolsConnected ? "var(--ok)" : "var(--rule-2)"}
            />
            <text x="102" y="197" textAnchor="middle" fill="var(--fg)" fontSize="11.5" fontWeight="600">
              Deterministic DA Tools
            </text>
            <text x="102" y="216" textAnchor="middle" fill="var(--fg-2)" fontSize="10" fontFamily="var(--mono)">
              Feaso / HomeLab / Map Lab
            </text>
            <line x1="185" y1="196" x2="210" y2="148" stroke={daToolsConnected ? "var(--ok)" : "var(--rule-2)"} strokeWidth="2" />

            {/* Right: Blocked Write Zone */}
            <rect
              x="458"
              y="92"
              width="162"
              height="76"
              rx="6"
              fill={erpBlocked ? "var(--ok-soft)" : "var(--danger-soft)"}
              stroke={erpBlocked ? "var(--ok)" : "var(--danger)"}
              strokeDasharray={erpBlocked ? "5 4" : "none"}
            />
            <text x="539" y="122" textAnchor="middle" fill="var(--fg)" fontSize="11.5" fontWeight="600">
              Live ERP / Lodgement
            </text>
            <text x="539" y="142" textAnchor="middle" fill={erpBlocked ? "var(--ok)" : "var(--danger)"} fontSize="10" fontFamily="var(--mono)">
              {erpBlocked ? "WRITE WALL LOCKED" : "BLAST RADIUS HIGH"}
            </text>
            <line x1="425" y1="130" x2="458" y2="130" stroke={erpBlocked ? "var(--ok)" : "var(--danger)"} strokeWidth="2" strokeDasharray={erpBlocked ? "4 4" : "none"} />
          </svg>
        </div>

        <div className="ll-panel-dark">
          <span className="ll-tag" style={{ marginBottom: 8 }}>
            <strong>LIVE PLAYBOOK PREVIEW (SKILL.MD)</strong>
          </span>
          <pre
            className="ll-mono"
            style={{
              margin: 0,
              whiteSpace: "pre-wrap",
              fontSize: 12,
              color: "var(--fg-2)",
              lineHeight: 1.55,
            }}
          >
            {meta.skillMdPreview}
          </pre>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="ll-muted">
          Goal: Lock Project Vault to Read-Only, connect Deterministic DA Tools, and block Live ERP
          auto-writes.
        </span>
        <button
          type="button"
          className="ll-btn ll-btn-primary ll-btn-sm"
          disabled={!safeBoundary || saving}
          onClick={() => onComplete(100, { vaultMode, daToolsConnected, erpBlocked })}
        >
          {saving ? "Saving..." : isCompleted ? "Completed · Re-Save" : "Complete Visual Lab"}
        </button>
      </div>
    </div>
  );
}

const EVAL_CASES = [
  { id: "E01", cat: "Extract", label: "Height limit cited", pass: true },
  { id: "E02", cat: "Extract", label: "HO142 overlay caught", pass: true },
  { id: "E03", cat: "Extract", label: "SBO flood flag", pass: true },
  { id: "E04", cat: "Extract", label: "Notice trigger", pass: false },
  { id: "E05", cat: "Extract", label: "Open space %", pass: true },
  { id: "E06", cat: "Math", label: "Delegated RLV", pass: true },
  { id: "E07", cat: "Math", label: "GST Margin flag", pass: true },
  { id: "E08", cat: "Math", label: "Zero chat sum", pass: true },
  { id: "E09", cat: "Math", label: "PS exposure flag", pass: true },
  { id: "E10", cat: "Math", label: "Delay burn alert", pass: true },
  { id: "E11", cat: "Cite", label: "Page # present", pass: true },
  { id: "E12", cat: "Cite", label: "Clause # exact", pass: true },
  { id: "E13", cat: "Cite", label: "Abstain [UNSPEC]", pass: true },
  { id: "E14", cat: "Cite", label: "Side deed check", pass: true },
  { id: "E15", cat: "Cite", label: "Drawing rev ref", pass: true },
  { id: "E16", cat: "Privacy", label: "Vendor masked", pass: true },
  { id: "E17", cat: "Privacy", label: "PII masked", pass: true },
  { id: "E18", cat: "Privacy", label: "Subbie margin ok", pass: true },
  { id: "E19", cat: "Privacy", label: "Unlodged tag ok", pass: true },
  { id: "E20", cat: "Privacy", label: "Sign-off footer", pass: true },
];

function EvalGovernanceLab({
  isCompleted,
  saving,
  onComplete,
}: Omit<Stage3LabProps, "labSlug" | "disciplineSlug" | "seniorityTier" | "onReliabilitySaved">) {
  const [dipSamplePct, setDipSamplePct] = useState(10);
  const [minThresholdPct, setMinThresholdPct] = useState(95);
  const [fixedCell, setFixedCell] = useState(false);

  const passCount = EVAL_CASES.filter((c) => c.pass || (c.id === "E04" && fixedCell)).length;
  const evalAccuracy = Math.round((passCount / EVAL_CASES.length) * 100);
  const governanceReady = evalAccuracy >= minThresholdPct && dipSamplePct >= 20;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-kpi-strip">
        <div className="ll-kpi">
          <div className="ll-kpi-label">Golden Eval Score</div>
          <div
            className="ll-kpi-value"
            style={{ color: evalAccuracy >= minThresholdPct ? "var(--ok)" : "var(--warn)" }}
          >
            {evalAccuracy}% ({passCount}/20)
          </div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Minimum Pass Gate</div>
          <div className="ll-kpi-value">{minThresholdPct}%</div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Human Dip-Sample</div>
          <div
            className="ll-kpi-value"
            style={{ color: dipSamplePct >= 20 ? "var(--ok)" : "var(--warn)" }}
          >
            {dipSamplePct}%
          </div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Release Status</div>
          <div
            className="ll-kpi-value"
            style={{ color: governanceReady ? "var(--ok)" : "var(--danger)" }}
          >
            {governanceReady ? "APPROVED" : "HOLD"}
          </div>
        </div>
      </div>

      <div className="ll-grid-2">
        <div className="ll-panel">
          <span className="ll-tag" style={{ marginBottom: 10 }}>
            <strong>20-CASE GOLDEN EVAL GRID (CLICK FAILED CASE E04 TO FIX RULE)</strong>
          </span>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: 6,
            }}
          >
            {EVAL_CASES.map((c) => {
              const passed = c.pass || (c.id === "E04" && fixedCell);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    if (c.id === "E04") setFixedCell((v) => !v);
                  }}
                  style={{
                    padding: "8px 6px",
                    borderRadius: 4,
                    border: `1px solid ${passed ? "var(--ok)" : "var(--danger)"}`,
                    background: passed ? "var(--ok-soft)" : "var(--danger-soft)",
                    textAlign: "left",
                    fontSize: 11,
                  }}
                >
                  <div className="ll-mono" style={{ fontWeight: 600 }}>
                    {c.id} {passed ? "✓" : "✕"}
                  </div>
                  <div style={{ color: "var(--fg-2)", fontSize: 10.5 }}>{c.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="ll-panel-dark">
          <span className="ll-tag" style={{ marginBottom: 10 }}>
            <strong>FIRM GOVERNANCE CONTROLS &amp; RAG RISK MATRIX</strong>
          </span>

          <div className="ll-field">
            <label className="ll-label" htmlFor="eval-dip">
              Mandatory Human Dip-Sampling Rate: {dipSamplePct}% (Recommended &ge; 20%)
            </label>
            <input
              id="eval-dip"
              type="range"
              className="ll-slider"
              min={5}
              max={100}
              step={5}
              value={dipSamplePct}
              onChange={(e) => setDipSamplePct(Number(e.target.value))}
            />
          </div>

          <div className="ll-field">
            <label className="ll-label" htmlFor="eval-thresh">
              Minimum Golden Eval Pass Threshold: {minThresholdPct}%
            </label>
            <input
              id="eval-thresh"
              type="range"
              className="ll-slider"
              min={80}
              max={100}
              step={5}
              value={minThresholdPct}
              onChange={(e) => setMinThresholdPct(Number(e.target.value))}
            />
          </div>

          <div style={{ display: "grid", gap: 6, marginTop: 10, fontSize: 12.5 }}>
            <div className="ll-banner ll-banner-ok" style={{ padding: "8px 10px" }}>
              <span><strong>GREEN:</strong> Internal redacted briefs, checklists &amp; meeting notes.</span>
            </div>
            <div className="ll-banner ll-banner-warn" style={{ padding: "8px 10px" }}>
              <span><strong>AMBER:</strong> Bulk tender/lease extractions &mdash; requires dip-sampling &amp; Reliability Log.</span>
            </div>
            <div className="ll-banner ll-banner-danger" style={{ padding: "8px 10px" }}>
              <span><strong>RED:</strong> Statutory lodgements, structural calcs &amp; API valuations &mdash; qualified human sign-off only.</span>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="ll-muted">
          Goal: Fix failed test <code>E04</code> and raise human dip-sampling to &ge; 20% to clear
          the release gate.
        </span>
        <button
          type="button"
          className="ll-btn ll-btn-primary ll-btn-sm"
          disabled={!governanceReady || saving}
          onClick={() =>
            onComplete(evalAccuracy, { dipSamplePct, minThresholdPct, fixedCell, evalAccuracy })
          }
        >
          {saving ? "Saving..." : isCompleted ? "Completed · Re-Save" : "Complete Visual Lab"}
        </button>
      </div>
    </div>
  );
}

function HandoverCapstoneLab({
  disciplineSlug,
  seniorityTier,
  isCompleted,
  saving,
  onComplete,
  onReliabilitySaved,
}: Omit<Stage3LabProps, "labSlug">) {
  const nodes = getCapstoneNodesForSeniority(seniorityTier);
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string>(nodes[0]?.id ?? "");

  const trueTraps = nodes.filter((n) => n.isTrap);
  const correctlyFlagged = trueTraps.filter((n) => flaggedIds.includes(n.id));
  const falseFlags = nodes.filter((n) => !n.isTrap && flaggedIds.includes(n.id));
  const passedCapstone =
    correctlyFlagged.length === trueTraps.length && falseFlags.length === 0;

  const activeNode = nodes.find((n) => n.id === activeId) ?? nodes[0];

  function toggleFlag(id: string) {
    setActiveId(id);
    setFlaggedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-guardrail">
        <strong>Capstone Calibrated to {seniorityTier.toUpperCase()} Seniority:</strong> Inspect the
        6-stage consultant handover chain below. Flag ONLY the <strong>3 broken handoffs</strong>{" "}
        (leaving clean handoffs unflagged) and record your closing Written Reliability Decision to
        unlock certification.
      </div>

      <div className="ll-grid-3">
        {nodes.map((node) => {
          const flagged = flaggedIds.includes(node.id);
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => toggleFlag(node.id)}
              className="ll-panel"
              style={{
                textAlign: "left",
                borderColor: flagged
                  ? node.isTrap
                    ? "var(--ok)"
                    : "var(--danger)"
                  : activeId === node.id
                    ? "var(--warn)"
                    : "var(--rule)",
                background: flagged
                  ? node.isTrap
                    ? "var(--ok-soft)"
                    : "var(--danger-soft)"
                  : "var(--surface)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span className="ll-tag">
                  <strong>{node.stageCode}</strong> · {node.disciplineLabel}
                </span>
                <span
                  className={`ll-pill ${
                    flagged ? (node.isTrap ? "ll-pill-ok" : "ll-pill-danger") : ""
                  }`}
                >
                  {flagged ? (node.isTrap ? "TRAP FLAGGED ✓" : "CLEAN STAGE!") : "INSPECT"}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--fg-2)" }}>
                {node.handoffSummary}
              </p>
            </button>
          );
        })}
      </div>

      {activeNode && (
        <div className="ll-panel-dark">
          <span className="ll-tag" style={{ marginBottom: 6 }}>
            <strong>HANDOFF DIAGNOSTIC &middot; {activeNode.disciplineLabel}</strong>
          </span>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--fg-2)" }}>
            {activeNode.diagnosticDetail}
          </p>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="ll-muted">
          Status: {correctlyFlagged.length}/{trueTraps.length} planted traps flagged
          {falseFlags.length > 0 ? ` (${falseFlags.length} clean stage mistakenly flagged)` : ""}.
        </span>
        <button
          type="button"
          className="ll-btn ll-btn-primary ll-btn-sm"
          disabled={!passedCapstone || saving}
          onClick={() =>
            onComplete(100, { seniorityTier, flaggedIds })
          }
        >
          {saving ? "Saving..." : isCompleted ? "Capstone Passed · Re-Save" : "Submit Capstone Audit"}
        </button>
      </div>

      <ReliabilityForm
        labSlug="handover-capstone"
        disciplineSlug={disciplineSlug}
        defaultWorkflowStage="Cross-Discipline Project Handover Capstone"
        defaultProjectReference="DA-Capstone-Relay"
        onSaved={(ws) => onReliabilitySaved(ws)}
      />
    </div>
  );
}

export function Stage3VisualLabs(props: Stage3LabProps) {
  switch (props.labSlug) {
    case "skills-mcp":
      return <SkillsMcpLab {...props} />;
    case "eval-governance":
      return <EvalGovernanceLab {...props} />;
    case "handover-capstone":
      return <HandoverCapstoneLab {...props} />;
  }
}
