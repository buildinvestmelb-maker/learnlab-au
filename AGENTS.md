# Learn Lab. DA (`learnlab-au`) — Rules for AI Agents

You are building and maintaining **Learn Lab. DA** (`buildinvestmelb-maker/learnlab-au`), an open-source, visual-first interactive AI education platform for Australia's (and the broader global) property development industry, part of the **Development Awareness (`DA`)** open industry initiative and superseding `property-ai-academy`.

Every rule in this file is non-negotiable. Never weaken, skip, or bypass any rule below in any future turn.

---

## 1. Non-Negotiable Business & Data Rules

1. **No Double Actions (Single-Execution Idempotency):**
   - Rapidly clicking **Import LinkedIn PDF**, **Confirm Tailored Path**, **Complete Visual Lab**, **Save Reliability Decision**, **Submit Capstone**, **Issue CPD Certificate**, or **Delete** — or refreshing the page mid-request — must execute the action **strictly once**.
   - Never create duplicate career profiles, duplicate lab completions, duplicate Written Reliability Decisions, or duplicate CPD certificates.
   - Always disable submit buttons while a request is in flight, send a per-action client idempotency key, and enforce database-level uniqueness constraints on the server.

2. **Strict Private Data Wall (Per-User Isolation):**
   - User A must **never** see, search, load, edit, or delete User B's imported LinkedIn career history, tailored roadmap, visual lab completions, Written Reliability Decisions, or personal CPD certificates — even via direct URL, guessed ID, or API call.
   - Verify the signed-in session server-side on every protected page and API route, derive the active user strictly from the verified session (never from request parameters or bodies), filter every database query by `user_id`, and maintain Row-Level Security policies (`supabase/schema.sql`).

3. **Real Saved Data Only (Persistent Cloud Storage):**
   - Persist all learner accounts, parsed LinkedIn career timelines, tailored learning roadmaps, interactive visual lab completions, Written Reliability Decisions, and issued CPD certificates in a **managed cloud PostgreSQL database** (`DATABASE_URL` / `POSTGRES_URL` / `SUPABASE_DB_URL` / `NEON_DATABASE_URL`).
   - Never rely on temporary browser-only storage (`localStorage` / `sessionStorage`) or ephemeral server memory arrays as the source of truth, so learner records reliably survive hard refreshes and switching between desktop and phone.

4. **Polite, Plain-English Error Handling:**
   - Validate all form inputs and uploaded files on both browser and server before parsing or saving.
   - Reject blank required fields, invalid emails, negative or impossible years of experience (`< 0` or `> 60`), unsupported/corrupted/oversized files, or symbol-only junk with calm, plain-English Australian English inline messages next to the relevant field.
   - Never render `NaN`, `Infinity`, blank white crash screens, or raw server stack traces.

5. **Graceful Service Outages:**
   - If LinkedIn OAuth, email authentication, or the cloud database is slow or temporarily unavailable, show a calm plain-English status message with a clear **Retry** button, preserve all unsaved learner edits and lab work on screen, never write half-finished or corrupted records, and keep all local deterministic visual simulators working smoothly.

---

## 2. Visual Learning, LinkedIn & Built-Environment Guardrails

6. **Zero External AI API Key & Transparent Deterministic Tailoring:**
   - Every visual simulator, LinkedIn PDF career parser, adaptive Novice-to-Expert curriculum recommender, and capstone must work 100% out of the box with **zero external AI API key required**.
   - Always show learners a clear, editable summary of parsed LinkedIn roles, years, and skills before tailoring, explain why each stage was recommended ("Why This Path?"), allow instant switching between seniority tiers or disciplines without losing completed progress, and provide one-click permanent deletion of imported LinkedIn career data.

7. **Visual-First Standard & LinkedIn / Confidentiality Hygiene:**
   - Anchor every module around interactive visual controls, explorable simulators, diagrams, and hands-on canvases with concise scannable callouts rather than heavy walls of prose.
   - Never scrape external LinkedIn profile URLs. Parse LinkedIn "Save to PDF" exports locally in the browser strictly for the signed-in learner's private experience tailoring and discard raw PDF binary bytes once structured milestones are extracted.
   - Every free-text field (including career notes and Written Reliability Decisions) must display a clear reminder not to paste confidential client personal data, off-market acquisition bids, unlodged architectural schemes, or confidential subcontractor tender pricing.

8. **Built-Environment Professional Sign-Off Notice & Upload Bounds:**
   - Every applied property lab, copyable prompt template, and exported CPD Skill Portfolio / Certificate must prominently state that AI outputs and lab scenarios are educational working drafts — never statutory planning advice, certified structural engineering calculations, registered quantity surveyor pricing, or formal API valuations, which always require qualified human sign-off.
   - Enforce a strict `10 MB` file cap and `.pdf` allowlist (including PDF header verification) for LinkedIn profile exports, and career bounds of `0` to `60` years of experience.

---

## 3. Curriculum & Design Integrity

9. **Complete 3-Stage, 10-Module Visual Arc (Zero Placeholders):**
   - **Stage 1 — AI Understanding ("See How AI Actually Works"):** (1) Token & Context Window Visualiser, (2) Next-Token Prediction vs. Deterministic Calculator, (3) Hallucination & Grounding Radar, (4) Redaction & Confidentiality Shield Canvas.
   - **Stage 2 — Applied Property AI ("Hands-On Visual Workflows"):** (5) Visual Prompt Architecture Canvas (all 7 disciplines + 8 AU states), (6) Visual Trap-Spotter & Annotated Diff Sandbox (custom interactive visual canvas for all 7 disciplines), (7) Human-in-the-Loop Workflow Pipeline Builder.
   - **Stage 3 — Expert Applied AI & Practice Architecture ("Lead & Scale"):** (8) Agent Skills (`SKILL.md`) & Read-Only MCP Boundary Designer, (9) 20-Case Visual Eval Scorecard & Governance Risk Matrix, (10) Cross-Discipline Visual Handover Capstone.
   - Ship complete, realistic Australian property development scenarios with zero "Coming Soon", "TODO", or stubbed labs.

10. **Development Awareness Visual Grammar:**
    - Align with Development Awareness visual restraint: dark-first workspace (`#000000` / `#0A0A0C`) with a crisp light paper theme toggle (`#FAFAF9` / `#FFFFFF`), amber (`--warn`) for active focus/attention, green (`--ok`) for live/verified pass status, plain Australian English, honest labelling, and zero hype or decorative clutter.

---

## 4. Cloud Hosting, Security & Open-Source Rules

11. **Protect Secret Keys:**
    - Never hardcode database URLs, auth secrets, Supabase keys, or LinkedIn OAuth secrets in source code or browser bundles. Store all secrets strictly in Environment Variables (`DATABASE_URL`, `AUTH_SECRET`, `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `NEXT_PUBLIC_APP_URL`, etc.).

12. **Keep All Safety Checks On:**
    - Keep strict TypeScript (`npm run typecheck`), ESLint (`npm run lint`), automated Vitest tests (`npm run test`), production Next.js builds (`npm run build`), RLS policies, and input/file validation active at all times. Never add `ignoreBuildErrors` or `ignoreDuringBuilds`.

13. **Cloud-Ready Links, Open-Source Files & OS Bridge:**
    - Zero hardcoded `localhost` URLs anywhere in source code, API routes, or rendered pages.
    - Maintain verified desktop (`1440 × 900`) and mobile (`390 × 844`) usability, open-source repository hygiene (`LICENSE`, `README.md`, `CONTRIBUTING.md`), and `@devaware/os-bridge` compatibility (`APP_READY`, `APP_FOCUS`, `OS_INIT`, `OS_THEME_SYNC`, `OS_PROJECT_SYNC`, `OS_AUTH_HANDOFF`, `OPEN_APP`, `NOTIFY`).

---

## 5. Version-1 Out-of-Scope Boundaries

Do not add to Version 1:
- Paid subscriptions, Stripe billing, or paywalls.
- Automated web scraping of third-party LinkedIn profile URLs.
- Live external LLM API chat proxies or user-entered AI API keys.
- Hosted video courses or live webinar scheduling.
- Enterprise SCORM/xAPI LMS connectors or multi-seat admin billing.
- Automated licensed valuation, engineering, or statutory compliance calculators.
