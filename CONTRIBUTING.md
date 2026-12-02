# Contributing to Learn Lab. DA

Thank you for helping advance open, inspectable AI literacy across the property and built environment.

## Principles for Contributions

1. **Visual-first, zero text walls:** Every module or discipline case study should teach through an interactive visual diagram, slider, diff canvas, or simulation supported by brief scannable callouts rather than paragraphs of prose.
2. **Zero external AI API keys required:** All visual simulators, LinkedIn PDF career parsing heuristics, and adaptive roadmap tailoring must remain deterministic and inspectable in open TypeScript.
3. **Built-environment accuracy & sign-off honesty:** Use plain Australian English, realistic property development mechanics (RLV, GST margin scheme, NCC 2022, state planning overlays, QS scope gaps, EOT claims, lease abstracts), and keep the qualified human sign-off notice intact on every applied lab.
4. **Strict privacy & idempotency:** Never log or retain raw LinkedIn PDF binaries, never scrape external LinkedIn profile URLs, and preserve strict per-user data isolation and single-execution idempotency on all mutations.

## Local Development

```bash
npm install
cp .env.example .env.local
# Add DATABASE_URL and AUTH_SECRET in .env.local
npm run dev
```

## Verification Before Opening a Pull Request

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Adding a New Discipline Scenario or Visual Lab

- Discipline taxonomy & trap-spotter scenarios live in `src/data/disciplines.ts` and `src/data/curriculum.ts`.
- Deterministic LinkedIn career parsing and tailoring logic lives in `src/lib/linkedin-parser.ts` and `src/lib/tailoring-engine.ts`.
- Interactive visual simulator components live in `src/components/labs/`.
- Add unit tests in `tests/` whenever adding or refining parsing or tailoring logic.
