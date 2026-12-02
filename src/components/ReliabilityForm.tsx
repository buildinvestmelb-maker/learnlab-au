"use client";

import { useRef, useState } from "react";
import { DISCIPLINES } from "@/data/disciplines";
import { hasMeaningfulText } from "@/lib/validation";
import type { DisciplineSlug, WorkspacePayload } from "@/types/learnlab";

interface ReliabilityFormProps {
  labSlug: string;
  disciplineSlug: DisciplineSlug;
  defaultWorkflowStage: string;
  defaultProjectReference?: string;
  onSaved: (workspace: WorkspacePayload, savedId?: string) => void;
}

function makeClientRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `rel_${crypto.randomUUID()}`;
  }
  return `rel_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function ReliabilityForm({
  labSlug,
  disciplineSlug,
  defaultWorkflowStage,
  defaultProjectReference = "",
  onSaved,
}: ReliabilityFormProps) {
  const discipline = DISCIPLINES[disciplineSlug];
  const [projectReference, setProjectReference] = useState(defaultProjectReference);
  const [workflowStage, setWorkflowStage] = useState(defaultWorkflowStage);
  const [riskFinding, setRiskFinding] = useState("");
  const [verificationCheck, setVerificationCheck] = useState("");
  const [humanSignoffOwner, setHumanSignoffOwner] = useState(discipline.signOffOwner);
  const [confidenceLevel, setConfidenceLevel] = useState<"low" | "moderate" | "high">("moderate");

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusError, setStatusError] = useState<string | null>(null);
  const [retryable, setRetryable] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Per-submission idempotency key — stays stable across retries/rapid clicks until a fresh draft starts
  const requestIdRef = useRef<string>(makeClientRequestId());
  const inFlightRef = useRef(false);

  async function submitDecision(e?: React.FormEvent) {
    e?.preventDefault();
    if (inFlightRef.current || submitting) return;

    const nextErrors: Record<string, string> = {};
    if (projectReference.trim().length < 3 || !hasMeaningfulText(projectReference)) {
      nextErrors.projectReference =
        "Enter a short redacted scenario or project code (letters or numbers, not symbols alone).";
    }
    if (workflowStage.trim().length < 3 || !hasMeaningfulText(workflowStage)) {
      nextErrors.workflowStage = "Enter the workflow stage you audited.";
    }
    if (riskFinding.trim().length < 6 || !hasMeaningfulText(riskFinding)) {
      nextErrors.riskFinding =
        "Describe the AI risk or planted error found (at least 6 characters).";
    }
    if (verificationCheck.trim().length < 6 || !hasMeaningfulText(verificationCheck)) {
      nextErrors.verificationCheck =
        "State how you checked the output deterministically or against the source document.";
    }
    if (humanSignoffOwner.trim().length < 2 || !hasMeaningfulText(humanSignoffOwner)) {
      nextErrors.humanSignoffOwner = "Specify the qualified human sign-off role.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setStatusError("Please review the highlighted fields before saving.");
      setRetryable(false);
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setFieldErrors({});
    setStatusError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/reliability-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          labSlug,
          projectReference: projectReference.trim(),
          disciplineSlug,
          workflowStage: workflowStage.trim(),
          riskFinding: riskFinding.trim(),
          verificationCheck: verificationCheck.trim(),
          humanSignoffOwner: humanSignoffOwner.trim(),
          confidenceLevel,
          clientRequestId: requestIdRef.current,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldErrors(data.fieldErrors ?? {});
        setStatusError(
          data.error ?? "We could not save your Written Reliability Decision right now."
        );
        setRetryable(Boolean(data.retryable || res.status >= 500));
        return;
      }

      // Reset idempotency key strictly after confirmed persistence so next distinct entry gets a new key
      requestIdRef.current = makeClientRequestId();
      setSuccessMsg(
        data.deduplicated
          ? "Written Reliability Decision already recorded (duplicate submission safely prevented)."
          : "Written Reliability Decision saved cleanly to your private cloud register."
      );
      setRiskFinding("");
      setVerificationCheck("");
      onSaved(data as WorkspacePayload, data.savedId);
    } catch {
      setStatusError(
        "Network connection interrupted. Your typed decision is still intact on screen — click Retry to save."
      );
      setRetryable(true);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form className="ll-panel" onSubmit={submitDecision} noValidate>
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
          <strong>RICS MARCH 2026 · WRITTEN RELIABILITY DECISION</strong>
        </span>
        <span className="ll-pill">Private Cloud Register</span>
      </div>

      <div className="ll-guardrail" style={{ marginBottom: 14 }}>
        <strong>Confidentiality &amp; Redaction Reminder:</strong> Never paste unredacted client
        personal data, off-market acquisition bids, unlodged architectural schemes, or confidential
        subcontractor tender pricing into free-text logs. Use redacted codes (e.g.,{" "}
        <code>Site-A-VIC</code>).
      </div>

      {statusError && (
        <div className="ll-banner ll-banner-danger" role="alert" style={{ marginBottom: 12 }}>
          <span>{statusError}</span>
          {retryable && (
            <button
              type="button"
              className="ll-btn ll-btn-sm"
              onClick={() => submitDecision()}
              disabled={submitting}
            >
              Retry
            </button>
          )}
        </div>
      )}

      {successMsg && (
        <div className="ll-banner ll-banner-ok" role="status" style={{ marginBottom: 12 }}>
          <span>{successMsg}</span>
        </div>
      )}

      <div className="ll-grid-2">
        <div className="ll-field">
          <label className="ll-label" htmlFor={`rel-ref-${labSlug}`}>
            Redacted Scenario / Project Reference
          </label>
          <input
            id={`rel-ref-${labSlug}`}
            className={`ll-input ${fieldErrors.projectReference ? "ll-input-error" : ""}`}
            placeholder="e.g. Site-24-Townhouse-VIC"
            value={projectReference}
            onChange={(e) => setProjectReference(e.target.value)}
            maxLength={120}
          />
          {fieldErrors.projectReference && (
            <p className="ll-err-msg">{fieldErrors.projectReference}</p>
          )}
        </div>

        <div className="ll-field">
          <label className="ll-label" htmlFor={`rel-stage-${labSlug}`}>
            Workflow Stage Audited
          </label>
          <input
            id={`rel-stage-${labSlug}`}
            className={`ll-input ${fieldErrors.workflowStage ? "ll-input-error" : ""}`}
            value={workflowStage}
            onChange={(e) => setWorkflowStage(e.target.value)}
            maxLength={120}
          />
          {fieldErrors.workflowStage && (
            <p className="ll-err-msg">{fieldErrors.workflowStage}</p>
          )}
        </div>
      </div>

      <div className="ll-grid-2">
        <div className="ll-field">
          <label className="ll-label" htmlFor={`rel-risk-${labSlug}`}>
            AI Risk or Planted Trap Observed
          </label>
          <textarea
            id={`rel-risk-${labSlug}`}
            className={`ll-textarea ${fieldErrors.riskFinding ? "ll-input-error" : ""}`}
            placeholder="What error, omission, or drift did you catch visually?"
            value={riskFinding}
            onChange={(e) => setRiskFinding(e.target.value)}
            maxLength={600}
          />
          {fieldErrors.riskFinding && <p className="ll-err-msg">{fieldErrors.riskFinding}</p>}
        </div>

        <div className="ll-field">
          <label className="ll-label" htmlFor={`rel-check-${labSlug}`}>
            Deterministic / Source Verification Performed
          </label>
          <textarea
            id={`rel-check-${labSlug}`}
            className={`ll-textarea ${fieldErrors.verificationCheck ? "ll-input-error" : ""}`}
            placeholder="Which schedule, drawing, or deterministic engine confirmed the truth?"
            value={verificationCheck}
            onChange={(e) => setVerificationCheck(e.target.value)}
            maxLength={600}
          />
          {fieldErrors.verificationCheck && (
            <p className="ll-err-msg">{fieldErrors.verificationCheck}</p>
          )}
        </div>
      </div>

      <div className="ll-grid-2" style={{ alignItems: "end" }}>
        <div className="ll-field">
          <label className="ll-label" htmlFor={`rel-owner-${labSlug}`}>
            Qualified Human Sign-Off Role
          </label>
          <input
            id={`rel-owner-${labSlug}`}
            className={`ll-input ${fieldErrors.humanSignoffOwner ? "ll-input-error" : ""}`}
            value={humanSignoffOwner}
            onChange={(e) => setHumanSignoffOwner(e.target.value)}
            maxLength={100}
          />
          {fieldErrors.humanSignoffOwner && (
            <p className="ll-err-msg">{fieldErrors.humanSignoffOwner}</p>
          )}
        </div>

        <div className="ll-field">
          <label className="ll-label" htmlFor={`rel-conf-${labSlug}`}>
            Reliance Confidence Level
          </label>
          <select
            id={`rel-conf-${labSlug}`}
            className="ll-select"
            value={confidenceLevel}
            onChange={(e) =>
              setConfidenceLevel(e.target.value as "low" | "moderate" | "high")
            }
          >
            <option value="low">Low — Do not rely without full rework</option>
            <option value="moderate">Moderate — Safe as draft after dip-sampling</option>
            <option value="high">High — Verified line-by-line against primary source</option>
          </select>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button type="submit" className="ll-btn ll-btn-primary" disabled={submitting}>
          {submitting ? "Saving Decision..." : "Save Reliability Decision"}
        </button>
      </div>
    </form>
  );
}
