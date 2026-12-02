"use client";

import { useState } from "react";
import { CURRICULUM_MODULES } from "@/data/curriculum";
import { DISCIPLINE_LIST, DISCIPLINES } from "@/data/disciplines";
import type {
  CareerProfileData,
  DisciplineSlug,
  LabCompletionRecord,
  LabSlug,
  TailoredModulePlan,
} from "@/types/learnlab";

interface VisualRoadmapMapProps {
  activeLab: LabSlug;
  onSelectLab: (slug: LabSlug) => void;
  completions: LabCompletionRecord[];
  modulePlan: TailoredModulePlan[];
  careerProfile: CareerProfileData | null;
  activeDiscipline: DisciplineSlug;
}

const STAGE_BANDS = [
  { stage: 1, y: 42, h: 98, label: "STAGE 01 · AI UNDERSTANDING (SEE HOW AI THINKS)" },
  { stage: 2, y: 152, h: 98, label: "STAGE 02 · APPLIED PROPERTY AI (SAFE VISUAL WORKFLOWS)" },
  { stage: 3, y: 262, h: 94, label: "STAGE 03 · EXPERT PRACTICE ARCHITECTURE (LEAD & SCALE)" },
];

export function VisualRoadmapMap({
  activeLab,
  onSelectLab,
  completions,
  modulePlan,
  careerProfile,
  activeDiscipline,
}: VisualRoadmapMapProps) {
  const [showWhy, setShowWhy] = useState(true);
  const completedSet = new Set(completions.map((c) => c.labSlug));
  const planMap = new Map(modulePlan.map((p) => [p.slug, p]));

  const radarScores = careerProfile?.disciplineScores ?? {
    "feasibility-finance": 65,
    "town-planning": 40,
    "architecture-design": 35,
    "engineering-esd": 35,
    "quantity-surveying": 45,
    "construction-site": 40,
    "marketing-asset": 30,
  };

  return (
    <section className="ll-sheet" aria-label="Tailored visual curriculum map">
      <div className="ll-sheet-bar">
        <span className="ll-tag">
          <strong>LL-02 · VISUAL PATHWAY</strong> · AI Understanding &rarr; Applied AI
        </span>
        <div className="ll-pill-row">
          <span className="ll-pill">
            {completions.length}/{CURRICULUM_MODULES.length} Labs Complete
          </span>
          <span className="ll-pill ll-pill-amber">
            {DISCIPLINES[activeDiscipline].shortLabel}
          </span>
          <button
            type="button"
            className="ll-btn ll-btn-sm"
            onClick={() => setShowWhy((v) => !v)}
            aria-expanded={showWhy}
          >
            {showWhy ? "Hide" : "Why this path?"}
          </button>
        </div>
      </div>

      <div className="ll-sheet-body">
        {showWhy && (
          <div
            className="ll-grid-hero"
            style={{ marginBottom: 16, gap: 14, alignItems: "stretch" }}
          >
            <div className="ll-panel">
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
                  <strong>WHY THIS PATH WAS TAILORED FOR YOU</strong>
                </span>
                {careerProfile && (
                  <span className="ll-pill ll-pill-ok">
                    {careerProfile.seniorityTier.toUpperCase()} ·{" "}
                    {careerProfile.totalYearsExperience} YRS
                  </span>
                )}
              </div>
              {careerProfile ? (
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: 18,
                    display: "grid",
                    gap: 6,
                    fontSize: 13.5,
                    color: "var(--fg-2)",
                  }}
                >
                  {careerProfile.tailoringReasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              ) : (
                <p className="ll-muted" style={{ margin: 0 }}>
                  Load your LinkedIn Save-to-PDF profile or career timeline in Onboarding to
                  calibrate this visual roadmap to your seniority and property discipline. All 10
                  visual sandboxes stay open for exploration at any time.
                </p>
              )}
            </div>

            <div className="ll-panel">
              <span className="ll-tag" style={{ marginBottom: 8 }}>
                <strong>7-DISCIPLINE AFFINITY PROFILE</strong>
              </span>
              <div style={{ display: "grid", gap: 6 }}>
                {DISCIPLINE_LIST.map((d) => {
                  const pct = Math.max(10, Math.min(100, radarScores[d.slug] ?? 15));
                  const isActive = d.slug === activeDiscipline;
                  return (
                    <div
                      key={d.slug}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "130px 1fr 34px",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 12,
                      }}
                    >
                      <span
                        style={{
                          color: isActive ? "var(--fg)" : "var(--fg-3)",
                          fontWeight: isActive ? 600 : 400,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {d.shortLabel}
                      </span>
                      <div
                        style={{
                          height: 7,
                          borderRadius: 99,
                          background: "var(--bg)",
                          border: "1px solid var(--rule)",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: "100%",
                            background: isActive ? "var(--warn)" : "var(--fg-3)",
                            transition: "width 240ms var(--ease)",
                          }}
                        />
                      </div>
                      <span className="ll-mono" style={{ fontSize: 11, color: "var(--fg-3)" }}>
                        {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Interactive Architectural Metro Map SVG */}
        <div className="ll-svg-stage" style={{ overflowX: "auto" }}>
          <svg
            viewBox="0 0 960 370"
            style={{ width: "100%", minWidth: 680, height: "auto", display: "block" }}
            role="img"
            aria-label="Interactive 10-module visual learning map across 3 stages"
          >
            {/* Stage architectural bands */}
            {STAGE_BANDS.map((band) => (
              <g key={band.stage}>
                <rect
                  x="16"
                  y={band.y}
                  width="928"
                  height={band.h}
                  rx="6"
                  fill="var(--surface)"
                  stroke="var(--rule)"
                  strokeWidth="1"
                />
                <text
                  x="28"
                  y={band.y + 18}
                  fill="var(--fg-3)"
                  fontSize="10"
                  fontFamily="var(--mono)"
                  letterSpacing="0.08em"
                >
                  {band.label}
                </text>
              </g>
            ))}

            {/* Connecting metro rails */}
            <path
              d="M 90 95 L 585 95 C 635 95, 635 152, 220 152 L 220 205 L 690 205 C 745 205, 745 262, 330 262 L 330 310 L 855 310"
              fill="none"
              stroke="var(--rule-2)"
              strokeWidth="2.5"
            />

            {/* Fast-track dashed bypass line for working/expert users */}
            {careerProfile && careerProfile.aiReadinessTier !== "ai-novice" && (
              <path
                d="M 90 95 C 120 155, 165 205, 220 205"
                fill="none"
                stroke="var(--warn)"
                strokeWidth="2"
                strokeDasharray="6 5"
              />
            )}

            {/* Module Nodes */}
            {CURRICULUM_MODULES.map((mod) => {
              const isSelected = activeLab === mod.slug;
              const isDone = completedSet.has(mod.slug);
              const plan = planMap.get(mod.slug);
              const isRecommended = plan?.status === "recommended-start";
              const isFastTracked = plan?.status === "fast-track-optional";

              const ringStroke = isSelected
                ? "var(--warn)"
                : isDone
                  ? "var(--ok)"
                  : isRecommended
                    ? "var(--warn)"
                    : "var(--rule-2)";

              const fill = isSelected
                ? "var(--warn-soft)"
                : isDone
                  ? "var(--ok-soft)"
                  : "var(--bg)";

              return (
                <g
                  key={mod.slug}
                  transform={`translate(${mod.mapX}, ${mod.mapY})`}
                  onClick={() => onSelectLab(mod.slug)}
                  style={{ cursor: "pointer" }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${mod.sheetCode} ${mod.title}${isDone ? " (completed)" : ""}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectLab(mod.slug);
                    }
                  }}
                >
                  {isRecommended && !isDone && (
                    <circle
                      r="27"
                      fill="none"
                      stroke="var(--warn)"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                  )}
                  <circle
                    r="21"
                    fill={fill}
                    stroke={ringStroke}
                    strokeWidth={isSelected ? "2.5" : "1.8"}
                  />
                  <text
                    textAnchor="middle"
                    y="4"
                    fill={isDone ? "var(--ok)" : isSelected ? "var(--warn)" : "var(--fg)"}
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="var(--mono)"
                  >
                    {isDone ? "OK" : String(mod.order).padStart(2, "0")}
                  </text>
                  <text
                    textAnchor="middle"
                    y="35"
                    fill={isSelected ? "var(--fg)" : "var(--fg-2)"}
                    fontSize="11"
                    fontWeight={isSelected ? "600" : "500"}
                    fontFamily="var(--text)"
                  >
                    {mod.shortTitle}
                  </text>
                  {isRecommended && !isDone && (
                    <text
                      textAnchor="middle"
                      y="-29"
                      fill="var(--warn)"
                      fontSize="9.5"
                      fontWeight="600"
                      fontFamily="var(--mono)"
                    >
                      START HERE
                    </text>
                  )}
                  {isFastTracked && !isDone && (
                    <text
                      textAnchor="middle"
                      y="-27"
                      fill="var(--fg-3)"
                      fontSize="9"
                      fontFamily="var(--mono)"
                    >
                      OPTIONAL
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Accessible quick-tap strip for mobile phones (390px) */}
        <div
          className="ll-pill-row"
          style={{ marginTop: 12 }}
          aria-label="Quick module selector"
        >
          {CURRICULUM_MODULES.map((mod) => {
            const isSelected = activeLab === mod.slug;
            const isDone = completedSet.has(mod.slug);
            const plan = planMap.get(mod.slug);
            return (
              <button
                key={mod.slug}
                type="button"
                className={`ll-choice-btn ${isSelected ? "selected" : ""}`}
                onClick={() => onSelectLab(mod.slug)}
              >
                <span className="ll-mono" style={{ fontSize: 11 }}>
                  {isDone ? "✓" : mod.sheetCode}
                </span>
                <span>{mod.shortTitle}</span>
                {plan?.status === "recommended-start" && !isDone && (
                  <span className="ll-pill ll-pill-amber" style={{ padding: "1px 6px" }}>
                    Start
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
