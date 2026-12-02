import Link from "next/link";
import { redirect } from "next/navigation";
import { DISCIPLINES } from "@/data/disciplines";
import { getAuthenticatedUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import type { DisciplineSlug } from "@/types/learnlab";

export const dynamic = "force-dynamic";

interface LogRow {
  id: string;
  lab_slug: string;
  project_reference: string;
  discipline_slug: DisciplineSlug;
  workflow_stage: string;
  risk_finding: string;
  verification_check: string;
  human_signoff_owner: string;
  confidence_level: "low" | "moderate" | "high";
  created_at: Date | string;
}

export default async function ReliabilityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/?authNotice=signin-required");
  }

  const { id } = await params;
  const res = await dbQuery<LogRow>(
    `SELECT id, lab_slug, project_reference, discipline_slug, workflow_stage,
            risk_finding, verification_check, human_signoff_owner, confidence_level, created_at
     FROM ll_reliability_logs
     WHERE id = $1 AND user_id = $2
     LIMIT 1`,
    [id, user.id]
  );

  const log = res.rows[0];
  if (!log) {
    return (
      <main className="ll-wrap" style={{ paddingTop: 32 }}>
        <section className="ll-sheet">
          <div className="ll-sheet-bar">
            <span className="ll-tag">
              <strong>PRIVATE RECORD WALL</strong>
            </span>
          </div>
          <div className="ll-sheet-body">
            <h1 className="ll-h2">Written Reliability Decision not found.</h1>
            <p className="ll-lede" style={{ marginBottom: 16 }}>
              This record does not belong to your signed-in account or has been removed.
            </p>
            <Link href="/?view=portfolio" className="ll-btn ll-btn-primary">
              Return to My Portfolio
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const discipline = DISCIPLINES[log.discipline_slug];

  return (
    <main className="ll-wrap" style={{ paddingTop: 22, paddingBottom: 36 }}>
      <div style={{ marginBottom: 14 }}>
        <Link href="/?view=portfolio" className="ll-btn ll-btn-sm">
          &larr; Back to My Register
        </Link>
      </div>

      <section className="ll-sheet">
        <div className="ll-sheet-bar">
          <span className="ll-tag">
            <strong>WRITTEN RELIABILITY DECISION</strong> &middot; {discipline.shortLabel}
          </span>
          <span className="ll-pill">
            {new Date(log.created_at).toLocaleDateString("en-AU")}
          </span>
        </div>

        <div className="ll-sheet-body" style={{ display: "grid", gap: 14 }}>
          <h1 className="ll-h2" style={{ margin: 0 }}>
            {log.project_reference}
          </h1>
          <p className="ll-muted" style={{ margin: 0 }}>
            Stage: <strong>{log.workflow_stage}</strong> &middot; Qualified Sign-Off Role:{" "}
            <strong>{log.human_signoff_owner}</strong> &middot; Confidence:{" "}
            <strong>{log.confidence_level.toUpperCase()}</strong>
          </p>

          <div className="ll-panel">
            <span className="ll-label" style={{ display: "block", marginBottom: 4 }}>
              AI Risk / Planted Trap Observed
            </span>
            <p style={{ margin: 0 }}>{log.risk_finding}</p>
          </div>

          <div className="ll-panel">
            <span className="ll-label" style={{ display: "block", marginBottom: 4 }}>
              Deterministic / Source Verification Performed
            </span>
            <p style={{ margin: 0 }}>{log.verification_check}</p>
          </div>

          <div className="ll-guardrail">{discipline.signOffNotice}</div>
        </div>
      </section>
    </main>
  );
}
