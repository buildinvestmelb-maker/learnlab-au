import Link from "next/link";
import { redirect } from "next/navigation";
import { DaMark } from "@/components/DaMark";
import { PrintButton } from "@/components/PrintButton";
import { getAuthenticatedUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

export const dynamic = "force-dynamic";

interface CertRow {
  id: string;
  certificate_code: string;
  learner_name: string;
  seniority_tier: string;
  discipline_slug: string;
  discipline_label: string;
  tier_badge: "explorer" | "practitioner" | "architect";
  completed_labs_count: number;
  cpd_hours: string | number;
  issued_at: Date | string;
}

export default async function CertificateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/?authNotice=signin-required");
  }

  const { id } = await params;
  const res = await dbQuery<CertRow>(
    `SELECT id, certificate_code, learner_name, seniority_tier, discipline_slug,
            discipline_label, tier_badge, completed_labs_count, cpd_hours, issued_at
     FROM ll_certificates
     WHERE (id = $1 OR certificate_code = $1) AND user_id = $2
     LIMIT 1`,
    [id, user.id]
  );

  const cert = res.rows[0];
  if (!cert) {
    return (
      <main className="ll-wrap" style={{ paddingTop: 32 }}>
        <section className="ll-sheet">
          <div className="ll-sheet-bar">
            <span className="ll-tag">
              <strong>PRIVATE CREDENTIAL WALL</strong>
            </span>
          </div>
          <div className="ll-sheet-body">
            <h1 className="ll-h2">Certificate not available for this account.</h1>
            <p className="ll-lede" style={{ marginBottom: 16 }}>
              Certificates and career portfolios belong strictly to the signed-in learner who earned
              them.
            </p>
            <Link href="/?view=portfolio" className="ll-btn ll-btn-primary">
              Return to My Portfolio
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const tierTitle =
    cert.tier_badge === "architect"
      ? "Property AI Practice Architect"
      : cert.tier_badge === "practitioner"
        ? "Applied Property AI Practitioner"
        : "AI Foundations Explorer";

  const issuedDate = new Date(cert.issued_at).toLocaleDateString("en-AU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <main className="ll-wrap" style={{ paddingTop: 22, paddingBottom: 36 }}>
      <div
        className="ll-no-print"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          marginBottom: 14,
          flexWrap: "wrap",
        }}
      >
        <Link href="/?view=portfolio" className="ll-btn ll-btn-sm">
          &larr; Back to My Portfolio
        </Link>
        <PrintButton />
      </div>

      <section className="ll-cert-frame" aria-label="Printable CPD Skill Portfolio Certificate">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            borderBottom: "1px solid var(--rule-2)",
            paddingBottom: 14,
            marginBottom: 22,
            flexWrap: "wrap",
          }}
        >
          <div className="ll-brand">
            <DaMark size={24} />
            <span>Learn Lab. DA</span>
            <span className="ll-brand-sub">Development Awareness Open Learning</span>
          </div>
          <span className="ll-mono" style={{ fontSize: 12, color: "var(--fg-3)" }}>
            CODE: {cert.certificate_code}
          </span>
        </div>

        <p className="ll-tag" style={{ marginBottom: 8 }}>
          <strong>CPD SKILL PORTFOLIO &amp; COMPLETION CERTIFICATE</strong>
        </p>
        <h1 className="ll-h1" style={{ marginBottom: 6 }}>
          {cert.learner_name}
        </h1>
        <p className="ll-lede" style={{ marginBottom: 22 }}>
          Has completed the open-source interactive visual learning track for{" "}
          <strong>{tierTitle}</strong> calibrated to{" "}
          <strong>{cert.discipline_label}</strong>.
        </p>

        <div className="ll-kpi-strip" style={{ marginBottom: 22 }}>
          <div className="ll-kpi">
            <div className="ll-kpi-label">Credential Tier</div>
            <div className="ll-kpi-value" style={{ fontSize: 14 }}>
              {tierTitle}
            </div>
          </div>
          <div className="ll-kpi">
            <div className="ll-kpi-label">Career Lens</div>
            <div className="ll-kpi-value" style={{ fontSize: 14 }}>
              {cert.seniority_tier.toUpperCase()}
            </div>
          </div>
          <div className="ll-kpi">
            <div className="ll-kpi-label">Visual Labs Verified</div>
            <div className="ll-kpi-value">{cert.completed_labs_count} / 10</div>
          </div>
          <div className="ll-kpi">
            <div className="ll-kpi-label">Self-Paced CPD</div>
            <div className="ll-kpi-value">{Number(cert.cpd_hours).toFixed(1)} hrs</div>
          </div>
        </div>

        <p className="ll-mono" style={{ fontSize: 12, color: "var(--fg-3)", marginBottom: 16 }}>
          Issued {issuedDate} &middot; Aligned with the March 2026 RICS Responsible Use of AI
          professional standard &middot; Zero external AI API keys required.
        </p>

        <div className="ll-guardrail">
          <strong>Professional Pre-Certification &amp; Sign-Off Notice:</strong> This record
          confirms completion of open-source educational visual simulations inside Learn Lab. DA. It
          is not a statutory registration, professional licence, API valuation certification, or
          building code approval. Statutory planning timeframes, structural engineering
          calculations, $/m² construction cost certifications, and formal API valuations always
          require qualified human sign-off.
        </div>
      </section>
    </main>
  );
}
