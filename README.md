# Learn Lab. DA (`learnlab-au`)

**Learn Lab. DA** is an open-source, visual-first interactive AI education platform built for the property development industry — part of the **Development Awareness (`DA`)** open industry initiative and the visual successor to `property-ai-academy`.

It takes built-environment professionals from **Novice / Student** all the way to **Senior Lead / Director / Executive** along a structured arc from **AI Understanding** (seeing visually how AI actually works) to **Applied Property AI** (safe, verified industry workflows), dynamically calibrated to their real career history loaded from LinkedIn — with **zero external AI API keys required**.

## Key Capabilities

- **LinkedIn Sign-In (OAuth OIDC) + Browser-Native "Save to PDF" Career Parser:**
  - Supports **LinkedIn OpenID Connect (`openid profile email`)** alongside email/password sign-in.
  - Parses official LinkedIn **Resources &rarr; Save to PDF** exports locally inside the browser via `pdfjs-dist` (max `10 MB`, `.pdf` allowlist + header verification; raw PDF bytes are discarded immediately after extracting structured career roles and skills — never scraping third-party URLs).
  - Presents a transparent, editable career timeline and 60-second visual AI calibration check before tailoring, plus one-click permanent deletion of imported LinkedIn career data.
- **Deterministic Novice-to-Expert Tailoring Engine:**
  - Scores affinity across all **7 property development disciplines** (Acquisitions/Feasibility/Finance, Town Planning, Architecture, Civil/Structural/MEP/ESD Engineering, Quantity Surveying, Construction/Site, Marketing/Leasing/Asset) and separates career seniority from AI readiness.
  - Displays a transparent **"Why This Path?"** rationale and lets learners switch disciplines or Australian jurisdictions (`VIC`, `NSW`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT`, `GLOBAL`) freely without losing progress.
- **10 Interactive Visual Sandboxes (Zero Text Walls, Zero External AI API Keys):**
  - **Stage 1 — AI Understanding:** Token & Context Window Visualiser, Next-Token Prediction vs. Deterministic Calculator, Hallucination & Grounding Radar, Redaction & Confidentiality Shield.
  - **Stage 2 — Applied Property AI:** Modular Prompt Architecture Canvas (all 7 disciplines), 7-Discipline Visual Trap-Spotter & Annotated Diff Sandbox, Human-in-the-Loop Workflow Pipeline Builder.
  - **Stage 3 — Expert Practice Architecture:** Agent Skills (`SKILL.md`) & Read-Only MCP Boundary Designer, 20-Case Visual Eval & Governance Risk Matrix, Cross-Discipline Visual Handover Capstone.
- **RICS March 2026 Alignment & Printable Visual CPD Skill Portfolio:**
  - Private Written Reliability Decision register (with Markdown export), 4-axis visual Skill Radar, and printable CPD completion certificates with qualified human sign-off guardrails.
- **Development Awareness Ecosystem Bridge:**
  - Aligns visually with Development Awareness dark-first and light paper themes and preserves `@devaware/os-bridge` interoperability inside `devaware-os`.

## Vercel Deployment & Environment Variables

Configure the following environment variables in **Vercel Project Settings &rarr; Environment Variables**:

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | **Required** | Managed PostgreSQL connection URL (Supabase Postgres, Neon, or Vercel Postgres). Also recognises `POSTGRES_URL` / `SUPABASE_DB_URL` / `NEON_DATABASE_URL`. |
| `AUTH_SECRET` | **Required** | Random signing secret (32+ characters) for HttpOnly session cookies and OAuth CSRF state tokens. |
| `NEXT_PUBLIC_APP_URL` | Recommended | Public deployed origin (for example `https://learnlab-au.vercel.app`) for LinkedIn OAuth redirect URIs. |
| `LINKEDIN_CLIENT_ID` | Optional | LinkedIn Developer App Client ID (`openid profile email` OpenID Connect product). |
| `LINKEDIN_CLIENT_SECRET` | Optional | LinkedIn Developer App Client Secret. |
| `DATABASE_SCHEMA_MANAGED` | Optional | Set to `true` if applying `supabase/schema.sql` manually instead of auto-initialising tables on first query. |

**LinkedIn Developer App Redirect URL:**
Register `<YOUR_VERCEL_URL>/api/auth/linkedin/callback` in your LinkedIn Developer App under **Auth &rarr; Authorized redirect URLs**. If LinkedIn credentials are not yet configured, email/password sign-in and LinkedIn Save-to-PDF importing continue working cleanly out of the box.

## Local Development & Verification

```bash
npm install
cp .env.example .env.local
# Fill DATABASE_URL and AUTH_SECRET in .env.local
npm run dev
```

Run all quality and security gates:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## License

MIT — see [LICENSE](./LICENSE). Contributions welcome via [CONTRIBUTING.md](./CONTRIBUTING.md).
