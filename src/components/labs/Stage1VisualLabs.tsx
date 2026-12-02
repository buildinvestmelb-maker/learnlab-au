"use client";

import { useMemo, useState } from "react";
import type { LabSlug } from "@/types/learnlab";

interface Stage1LabProps {
  labSlug: Extract<
    LabSlug,
    "token-context" | "prediction-calculator" | "grounding-radar" | "redaction-shield"
  >;
  isCompleted: boolean;
  saving: boolean;
  onComplete: (score: number, snapshot: Record<string, unknown>) => void;
  previewMode?: boolean;
}

const PROPERTY_TOKENS = [
  "Clause",
  "44.06",
  "Bushfire",
  "Management",
  "Overlay",
  "(BMO)",
  "applies",
  "to",
  "Lot",
  "14",
  "·",
  "BAL-29",
  "upgrade",
  "+$480k",
  "rock",
  "excavation",
  "excluded",
  "from",
  "Builder",
  "B",
  "lump",
  "sum.",
];

function TokenContextSimulator({
  isCompleted,
  saving,
  onComplete,
  previewMode,
}: Omit<Stage1LabProps, "labSlug">) {
  const [packPages, setPackPages] = useState(140);
  const [clausePos, setClausePos] = useState(50); // 0=start, 50=middle, 100=end

  const tokensUsed = Math.round(packPages * 640);
  const contextLimit = 128_000;
  const fillPct = Math.min(100, Math.round((tokensUsed / contextLimit) * 100));

  // Classic U-shaped lost-in-the-middle recall curve
  const recallPct = useMemo(() => {
    const distFromCenter = Math.abs(clausePos - 50) / 50; // 0 in middle, 1 at ends
    const lengthPenalty = Math.min(0.48, (packPages / 200) * 0.48);
    const middleDip = (1 - distFromCenter * distFromCenter) * lengthPenalty;
    return Math.max(24, Math.min(98, Math.round((0.97 - middleDip) * 100)));
  }, [packPages, clausePos]);

  const inSafeZone = recallPct >= 82;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-kpi-strip">
        <div className="ll-kpi">
          <div className="ll-kpi-label">Uploaded Pack</div>
          <div className="ll-kpi-value">{packPages} pages</div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Token Footprint</div>
          <div className="ll-kpi-value">{tokensUsed.toLocaleString()} tok</div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Context Fill</div>
          <div
            className="ll-kpi-value"
            style={{ color: fillPct > 75 ? "var(--danger)" : "var(--fg)" }}
          >
            {fillPct}%
          </div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Buried Clause Recall</div>
          <div
            className="ll-kpi-value"
            style={{ color: inSafeZone ? "var(--ok)" : "var(--warn)" }}
          >
            {recallPct}%
          </div>
        </div>
      </div>

      <div className="ll-grid-2">
        <div className="ll-panel">
          <div className="ll-field">
            <label className="ll-label" htmlFor="sim-pages">
              1. Property Pack Size ({packPages} pages &mdash;{" "}
              {packPages <= 25
                ? "Focused Extract"
                : packPages <= 90
                  ? "Full DA Pack"
                  : "Mega Scheme + Tender Dump"}
              )
            </label>
            <input
              id="sim-pages"
              type="range"
              className="ll-slider"
              min={4}
              max={200}
              step={2}
              value={packPages}
              onChange={(e) => setPackPages(Number(e.target.value))}
            />
          </div>

          <div className="ll-field">
            <label className="ll-label" htmlFor="sim-pos">
              2. Where the Critical Exclusion Sits ({clausePos}% through prompt)
            </label>
            <input
              id="sim-pos"
              type="range"
              className="ll-slider"
              min={5}
              max={95}
              step={5}
              value={clausePos}
              onChange={(e) => setClausePos(Number(e.target.value))}
            />
          </div>

          <span className="ll-label" style={{ display: "block", marginBottom: 8 }}>
            Live Tokenisation Preview (Sub-Word Chunks)
          </span>
          <div className="ll-token-grid">
            {PROPERTY_TOKENS.map((tok, i) => {
              const isCritical = i >= 11 && i <= 16;
              const faded = isCritical && !inSafeZone;
              return (
                <span
                  key={i}
                  className={`ll-token-chip ${isCritical && inSafeZone ? "hot" : ""} ${
                    faded ? "faded" : ""
                  }`}
                >
                  {tok}
                </span>
              );
            })}
          </div>
          <p className="ll-muted" style={{ marginTop: 10, marginBottom: 0 }}>
            {inSafeZone
              ? "Safe focus zone: Chunked pack keeps BAL-29 and rock exclusion inside high-attention focus."
              : "Lost-in-the-middle risk: Trim pack below ~55 pages or move critical schedules near the start/end."}
          </p>
        </div>

        <div className="ll-panel-dark">
          <span className="ll-tag" style={{ marginBottom: 8 }}>
            <strong>ATTENTION HEATMAP &middot; LOST-IN-THE-MIDDLE CURVE</strong>
          </span>
          <div className="ll-svg-stage">
            <svg
              viewBox="0 0 460 220"
              style={{ width: "100%", height: "auto", display: "block" }}
              role="img"
              aria-label="Attention recall curve across prompt context length"
            >
              {/* Grid lines */}
              {[40, 90, 140, 190].map((y) => (
                <line
                  key={y}
                  x1="34"
                  y1={y}
                  x2="440"
                  y2={y}
                  stroke="var(--rule)"
                  strokeDasharray="3 4"
                />
              ))}
              {/* Safe zone band */}
              <rect x="34" y="24" width="406" height="54" fill="var(--ok-soft)" />
              <text x="42" y="40" fill="var(--ok)" fontSize="10" fontFamily="var(--mono)">
                SAFE RECALL ZONE (&ge; 82%)
              </text>

              {/* Dynamic U-curve path */}
              {(() => {
                const dipY = 42 + Math.min(130, (packPages / 200) * 130);
                const d = `M 40 34 Q 237 ${dipY + 50} 434 40`;
                const t = clausePos / 100;
                const x = 40 + t * 394;
                const y = 195 - (recallPct / 100) * 165;
                return (
                  <>
                    <path d={d} fill="none" stroke="var(--fg)" strokeWidth="2.4" />
                    <line
                      x1={x}
                      y1="24"
                      x2={x}
                      y2="195"
                      stroke={inSafeZone ? "var(--ok)" : "var(--warn)"}
                      strokeDasharray="4 3"
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r="8"
                      fill={inSafeZone ? "var(--ok)" : "var(--warn)"}
                    />
                    <text
                      x={Math.min(330, Math.max(46, x - 52))}
                      y={Math.max(20, y - 14)}
                      fill="var(--fg)"
                      fontSize="10.5"
                      fontFamily="var(--mono)"
                    >
                      Clause: {recallPct}%
                    </text>
                  </>
                );
              })()}

              <text x="40" y="212" fill="var(--fg-3)" fontSize="10" fontFamily="var(--mono)">
                START (0%)
              </text>
              <text x="200" y="212" fill="var(--fg-3)" fontSize="10" fontFamily="var(--mono)">
                MIDDLE (50%)
              </text>
              <text x="380" y="212" fill="var(--fg-3)" fontSize="10" fontFamily="var(--mono)">
                END (100%)
              </text>
            </svg>
          </div>
          {!previewMode && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: 12,
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <span className="ll-muted">
                Goal: Tune controls until Buried Clause Recall reaches &ge; 82%.
              </span>
              <button
                type="button"
                className="ll-btn ll-btn-primary ll-btn-sm"
                disabled={!inSafeZone || saving}
                onClick={() => onComplete(100, { packPages, clausePos, recallPct })}
              >
                {saving
                  ? "Saving..."
                  : isCompleted
                    ? "Completed · Re-Save"
                    : "Complete Visual Lab"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PredictionCalculatorSimulator({
  isCompleted,
  saving,
  onComplete,
}: Omit<Stage1LabProps, "labSlug" | "previewMode">) {
  const [temperature, setTemperature] = useState(0.8);
  const [sampleSeed, setSampleSeed] = useState(1);
  const [lockedToEngine, setLockedToEngine] = useState(false);

  // Deterministic ground truth (24-townhouse AU feasibility example)
  const exactGrv = 24_000_000;
  const exactTdcExLand = 14_400_000;
  const exactGstMargin = 1_545_455; // (24M - 7M)/11
  const exactMaxRlv = 4_054_545;

  const candidates = useMemo(() => {
    const spread = temperature * 1.15;
    const raw = [
      { label: "$4,054,545 (Exact)", value: 4_054_545, weight: Math.max(0.18, 0.72 - spread * 0.42) },
      { label: "$4,480,000 (+10.5% drift)", value: 4_480_000, weight: 0.14 + spread * 0.22 },
      { label: "$3,620,000 (-10.7% drift)", value: 3_620_000, weight: 0.09 + spread * 0.14 },
      { label: "$4,910,000 (+21.1% drift)", value: 4_910_000, weight: 0.05 + spread * 0.12 },
    ];
    const sum = raw.reduce((a, b) => a + b.weight, 0);
    return raw.map((r) => ({ ...r, pct: Math.round((r.weight / sum) * 100) }));
  }, [temperature]);

  const sampledIdx =
    temperature <= 0.15
      ? 0
      : (sampleSeed + Math.round(temperature * 10)) % candidates.length;
  const sampled = candidates[sampledIdx] ?? candidates[0]!;
  const variance = sampled.value - exactMaxRlv;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-grid-2">
        {/* Left: Deterministic Engine */}
        <div className="ll-panel" style={{ borderColor: lockedToEngine ? "var(--ok)" : undefined }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <span className="ll-tag">
              <strong>DETERMINISTIC ENGINE (FEASO LAB / EXCEL)</strong>
            </span>
            <span className="ll-pill ll-pill-ok">0% Drift</span>
          </div>
          <div style={{ display: "grid", gap: 8, fontSize: 13.5 }} className="ll-mono">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="ll-muted">Gross Realisation (GRV)</span>
              <span>${exactGrv.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="ll-muted">Build, Fees &amp; Finance (ex-Land)</span>
              <span>${exactTdcExLand.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="ll-muted">ATO GST Margin Scheme</span>
              <span>${exactGstMargin.toLocaleString()}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                borderTop: "1px solid var(--rule-2)",
                paddingTop: 8,
                fontWeight: 600,
                color: "var(--ok)",
              }}
            >
              <span>Exact Max Land Bid (RLV @ 20%)</span>
              <span>${exactMaxRlv.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Right: Probabilistic Next-Token Sampler */}
        <div className="ll-panel-dark">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <span className="ll-tag">
              <strong>LLM NEXT-TOKEN PREDICTION (CHAT ARITHMETIC)</strong>
            </span>
            <span className={`ll-pill ${variance === 0 ? "ll-pill-ok" : "ll-pill-danger"}`}>
              {variance === 0
                ? "Lucky Match"
                : `${variance > 0 ? "+" : ""}$${Math.round(variance / 1000)}k Error`}
            </span>
          </div>

          <div className="ll-field">
            <label className="ll-label" htmlFor="sim-temp">
              Sampling Temperature: {temperature.toFixed(1)} (
              {temperature <= 0.2 ? "Low randomness" : temperature <= 0.8 ? "Default chat" : "High creativity"}
              )
            </label>
            <input
              id="sim-temp"
              type="range"
              className="ll-slider"
              min={0}
              max={1.4}
              step={0.1}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
            />
          </div>

          <div style={{ display: "grid", gap: 7, marginBottom: 12 }}>
            {candidates.map((c, idx) => (
              <div
                key={c.label}
                style={{
                  display: "grid",
                  gridTemplateColumns: "155px 1fr 38px",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12,
                }}
              >
                <span
                  className="ll-mono"
                  style={{
                    color: idx === sampledIdx ? "var(--warn)" : "var(--fg-3)",
                    fontWeight: idx === sampledIdx ? 600 : 400,
                  }}
                >
                  {c.label}
                </span>
                <div
                  style={{
                    height: 9,
                    background: "var(--surface)",
                    borderRadius: 4,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${c.pct}%`,
                      height: "100%",
                      background: idx === 0 ? "var(--ok)" : "var(--warn)",
                    }}
                  />
                </div>
                <span className="ll-mono" style={{ fontSize: 11 }}>
                  {c.pct}%
                </span>
              </div>
            ))}
          </div>

          <div className="ll-pill-row">
            <button
              type="button"
              className="ll-btn ll-btn-sm"
              onClick={() => setSampleSeed((s) => s + 1)}
            >
              Sample Next Token Again
            </button>
            <button
              type="button"
              className={`ll-btn ll-btn-sm ${lockedToEngine ? "ll-btn-primary" : "ll-btn-amber"}`}
              onClick={() => setLockedToEngine(true)}
            >
              {lockedToEngine
                ? "Rule Locked: Delegate Math to Engine"
                : "Lock Rule: Zero AI Arithmetic"}
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="ll-muted">
          Goal: Test Temperature drift, then click <strong>Lock Rule: Zero AI Arithmetic</strong> to
          complete.
        </span>
        <button
          type="button"
          className="ll-btn ll-btn-primary ll-btn-sm"
          disabled={!lockedToEngine || saving}
          onClick={() => onComplete(100, { temperature, sampleSeed, lockedToEngine })}
        >
          {saving ? "Saving..." : isCompleted ? "Completed · Re-Save" : "Complete Visual Lab"}
        </button>
      </div>
    </div>
  );
}

function GroundingRadarSimulator({
  isCompleted,
  saving,
  onComplete,
}: Omit<Stage1LabProps, "labSlug" | "previewMode">) {
  const [chunking, setChunking] = useState(false);
  const [citations, setCitations] = useState(false);
  const [abstain, setAbstain] = useState(false);

  const controlsOn = [chunking, citations, abstain].filter(Boolean).length;
  const hallucinationRisk = controlsOn === 3 ? 4 : controlsOn === 2 ? 22 : controlsOn === 1 ? 54 : 88;
  const allSafe = controlsOn === 3;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-pill-row">
        <button
          type="button"
          className={`ll-choice-btn ${chunking ? "selected" : ""}`}
          aria-pressed={chunking}
          onClick={() => setChunking((v) => !v)}
        >
          {chunking ? "✓" : "○"} 1. Focused Source Chunking
        </button>
        <button
          type="button"
          className={`ll-choice-btn ${citations ? "selected" : ""}`}
          aria-pressed={citations}
          onClick={() => setCitations((v) => !v)}
        >
          {citations ? "✓" : "○"} 2. Mandatory Clause Citations
        </button>
        <button
          type="button"
          className={`ll-choice-btn ${abstain ? "selected" : ""}`}
          aria-pressed={abstain}
          onClick={() => setAbstain((v) => !v)}
        >
          {abstain ? "✓" : "○"} 3. Print [UNSPECIFIED] When Absent
        </button>
        <span
          className={`ll-pill ${allSafe ? "ll-pill-ok" : "ll-pill-danger"}`}
          style={{ marginLeft: "auto" }}
        >
          Hallucination Risk: {hallucinationRisk}%
        </span>
      </div>

      <div className="ll-svg-stage" style={{ overflowX: "auto" }}>
        <svg
          viewBox="0 0 820 260"
          style={{ width: "100%", minWidth: 620, height: "auto", display: "block" }}
          role="img"
          aria-label="Source-to-claim grounding diagram"
        >
          {/* Left column: Grounded source boxes */}
          <text x="24" y="24" fill="var(--fg-3)" fontSize="10.5" fontFamily="var(--mono)">
            SOURCE DOCUMENT (GAZETTED SCHEDULE)
          </text>
          <rect x="20" y="38" width="265" height="58" rx="5" fill="var(--surface)" stroke={chunking ? "var(--ok)" : "var(--rule-2)"} />
          <text x="32" y="60" fill="var(--fg)" fontSize="12" fontWeight="600">cl. 32.04-s2 · Height Cap</text>
          <text x="32" y="79" fill="var(--fg-2)" fontSize="11">Mandatory 11.0 m street wall (3 storeys)</text>

          <rect x="20" y="110" width="265" height="58" rx="5" fill="var(--surface)" stroke={chunking ? "var(--ok)" : "var(--rule-2)"} />
          <text x="32" y="132" fill="var(--fg)" fontSize="12" fontWeight="600">cl. 43.01 · Heritage HO142</text>
          <text x="32" y="151" fill="var(--fg-2)" fontSize="11">Demolition triggers public notice</text>

          <rect x="20" y="182" width="265" height="58" rx="5" fill="var(--surface)" stroke="var(--rule)" strokeDasharray="4 4" />
          <text x="32" y="204" fill="var(--fg-3)" fontSize="12">Car Parking Waiver Bonus</text>
          <text x="32" y="223" fill="var(--fg-3)" fontSize="11">(Absent from supplied schedule)</text>

          {/* Connecting alignment lines */}
          <line x1="285" y1="67" x2="500" y2="67" stroke={citations ? "var(--ok)" : "var(--warn)"} strokeWidth="2" />
          <line x1="285" y1="139" x2="500" y2="139" stroke={citations ? "var(--ok)" : "var(--warn)"} strokeWidth="2" />
          <line
            x1="285"
            y1="211"
            x2="500"
            y2="211"
            stroke={abstain ? "var(--ok)" : "var(--danger)"}
            strokeWidth="2"
            strokeDasharray={abstain ? "none" : "5 4"}
          />

          {/* Right column: AI Output Claims */}
          <text x="504" y="24" fill="var(--fg-3)" fontSize="10.5" fontFamily="var(--mono)">
            AI OUTPUT CLAIMS
          </text>

          <rect x="500" y="38" width="296" height="58" rx="5" fill="var(--surface)" stroke={citations ? "var(--ok)" : "var(--rule-2)"} />
          <text x="512" y="60" fill="var(--fg)" fontSize="12" fontWeight="600">
            {citations ? "11.0 m cap [cl. 32.04-s2, p. 2]" : "Up to 4–5 storeys likely permitted"}
          </text>
          <text x="512" y="79" fill={citations ? "var(--ok)" : "var(--warn)"} fontSize="11">
            {citations ? "Anchored to schedule coordinate" : "Unverified estimate — no clause ref"}
          </text>

          <rect x="500" y="110" width="296" height="58" rx="5" fill="var(--surface)" stroke={chunking && citations ? "var(--ok)" : "var(--rule-2)"} />
          <text x="512" y="132" fill="var(--fg)" fontSize="12" fontWeight="600">
            {chunking && citations ? "Notice required [cl. 43.01 HO142]" : "Generally exempt from notice"}
          </text>
          <text x="512" y="151" fill={chunking && citations ? "var(--ok)" : "var(--danger)"} fontSize="11">
            {chunking && citations ? "Overlay verified cleanly" : "Missed heritage overlay in dump"}
          </text>

          <rect x="500" y="182" width="296" height="58" rx="5" fill="var(--surface)" stroke={abstain ? "var(--ok)" : "var(--danger)"} />
          <text x="512" y="204" fill="var(--fg)" fontSize="12" fontWeight="600">
            {abstain ? "[UNSPECIFIED IN SCHEDULE]" : "50% parking waiver applies"}
          </text>
          <text x="512" y="223" fill={abstain ? "var(--ok)" : "var(--danger)"} fontSize="11">
            {abstain ? "Clean abstain — zero fabrication" : "HALLUCINATION — invented exemption"}
          </text>
        </svg>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="ll-muted">
          Goal: Enable all three grounding switches until every claim snaps green or prints{" "}
          <code>[UNSPECIFIED]</code>.
        </span>
        <button
          type="button"
          className="ll-btn ll-btn-primary ll-btn-sm"
          disabled={!allSafe || saving}
          onClick={() => onComplete(100, { chunking, citations, abstain })}
        >
          {saving ? "Saving..." : isCompleted ? "Completed · Re-Save" : "Complete Visual Lab"}
        </button>
      </div>
    </div>
  );
}

const REDACTION_ITEMS = [
  {
    id: "vendor-price",
    label: "Off-Market Vendor Price: $11.2M (Vendor: J. Hargreaves Pty Ltd)",
    redactedText: "[REDACTED — OFF-MARKET VENDOR TERMS]",
    sensitive: true,
    reason: "Commercial-in-confidence acquisition terms must be masked before prompting.",
  },
  {
    id: "subbie-margin",
    label: "Subcontractor Bid: Concrete Package Margin 14.5% (Pacific Formwork)",
    redactedText: "[REDACTED — SUBCONTRACTOR TENDER MARGIN]",
    sensitive: true,
    reason: "Tender pricing is confidential third-party IP under RICS March 2026 rules.",
  },
  {
    id: "unlodged-scheme",
    label: "Unlodged Architectural Yield Concept: 48 Units Rev 02 (Pre-DA)",
    redactedText: "[REDACTED — UNLODGED SCHEME REF]",
    sensitive: true,
    reason: "Unlodged concepts carry design IP and market-sensitive development value.",
  },
  {
    id: "tenant-pii",
    label: "Retail Tenant Contact: s.patel@harbourcafe.example · 0412 555 819",
    redactedText: "[REDACTED — PERSONAL IDENTIFIER (PII)]",
    sensitive: true,
    reason: "Personal emails and phone numbers must never enter unmanaged prompts.",
  },
  {
    id: "public-zone",
    label: "Public Gazetted Control: Mixed Use Zone (MUZ) · 14.5 m height limit",
    redactedText: "Public Gazetted Control: Mixed Use Zone (MUZ) · 14.5 m height limit",
    sensitive: false,
    reason: "Public statutory scheme controls are safe to include verbatim — keep them unmasked so AI has context.",
  },
];

function RedactionShieldSimulator({
  isCompleted,
  saving,
  onComplete,
}: Omit<Stage1LabProps, "labSlug" | "previewMode">) {
  const [maskedIds, setMaskedIds] = useState<string[]>([]);
  const [decoyNote, setDecoyNote] = useState<string | null>(null);

  const sensitiveCount = REDACTION_ITEMS.filter((i) => i.sensitive).length;
  const maskedSensitive = REDACTION_ITEMS.filter(
    (i) => i.sensitive && maskedIds.includes(i.id)
  ).length;
  const shieldPct = Math.round((maskedSensitive / sensitiveCount) * 100);
  const fullyShielded = maskedSensitive === sensitiveCount;

  function toggleItem(id: string) {
    const item = REDACTION_ITEMS.find((i) => i.id === id);
    if (!item) return;
    if (!item.sensitive) {
      setDecoyNote(item.reason);
      return;
    }
    setDecoyNote(null);
    setMaskedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ll-kpi-strip">
        <div className="ll-kpi">
          <div className="ll-kpi-label">RICS Shield Status</div>
          <div
            className="ll-kpi-value"
            style={{ color: fullyShielded ? "var(--ok)" : "var(--warn)" }}
          >
            {shieldPct}%
          </div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Sensitive Items Masked</div>
          <div className="ll-kpi-value">
            {maskedSensitive} / {sensitiveCount}
          </div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Data Flow Gate</div>
          <div
            className="ll-kpi-value"
            style={{ color: fullyShielded ? "var(--ok)" : "var(--danger)" }}
          >
            {fullyShielded ? "SANITISED" : "LEAK RISK"}
          </div>
        </div>
        <div className="ll-kpi">
          <div className="ll-kpi-label">Public Zoning Kept</div>
          <div className="ll-kpi-value" style={{ color: "var(--ok)" }}>
            INTACT
          </div>
        </div>
      </div>

      <div className="ll-panel-dark">
        <span className="ll-tag" style={{ marginBottom: 10 }}>
          <strong>CLICK SENSITIVE LINES TO APPLY X-RAY REDACTION MASK</strong>
        </span>
        <div style={{ display: "grid", gap: 8 }}>
          {REDACTION_ITEMS.map((item) => {
            const isMasked = maskedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className="ll-choice-btn"
                style={{
                  width: "100%",
                  justifyContent: "space-between",
                  padding: "11px 13px",
                  borderColor: isMasked
                    ? "var(--ok)"
                    : item.sensitive
                      ? "var(--danger)"
                      : "var(--rule-2)",
                  background: isMasked
                    ? "var(--ok-soft)"
                    : item.sensitive
                      ? "var(--danger-soft)"
                      : "var(--surface)",
                }}
              >
                <span className="ll-mono" style={{ fontSize: 12.5, color: "var(--fg)" }}>
                  {isMasked ? item.redactedText : item.label}
                </span>
                <span
                  className={`ll-pill ${
                    isMasked
                      ? "ll-pill-ok"
                      : item.sensitive
                        ? "ll-pill-danger"
                        : ""
                  }`}
                >
                  {isMasked ? "MASKED" : item.sensitive ? "EXPOSED" : "PUBLIC"}
                </span>
              </button>
            );
          })}
        </div>
        {decoyNote && (
          <p style={{ margin: "10px 0 0 0", fontSize: 12.5, color: "var(--ok)" }}>
            Good catch: {decoyNote}
          </p>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="ll-muted">
          Goal: Mask all 4 confidential/PII blocks while keeping the public zoning control intact.
        </span>
        <button
          type="button"
          className="ll-btn ll-btn-primary ll-btn-sm"
          disabled={!fullyShielded || saving}
          onClick={() => onComplete(100, { maskedIds })}
        >
          {saving ? "Saving..." : isCompleted ? "Completed · Re-Save" : "Complete Visual Lab"}
        </button>
      </div>
    </div>
  );
}

export function Stage1VisualLabs(props: Stage1LabProps) {
  switch (props.labSlug) {
    case "token-context":
      return <TokenContextSimulator {...props} />;
    case "prediction-calculator":
      return <PredictionCalculatorSimulator {...props} />;
    case "grounding-radar":
      return <GroundingRadarSimulator {...props} />;
    case "redaction-shield":
      return <RedactionShieldSimulator {...props} />;
  }
}
