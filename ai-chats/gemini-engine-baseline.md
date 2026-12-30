# AI Chat Transcript — Engine Baseline & Normalizer Tests

- **Project:** `filesure-mca-viewer`
- **Tool:** Gemini
- **Share link:** N/A (local export)
- **Scope:** Deterministic normalizer contract (`NormalizerOutput`), date parsing, deduplication, revisions, and unit tests.

## Prompts
- Paste verbatim prompts used for `src/engine/` and `src/engine/normalizerEngine.test.ts`.

## Steering & Fixes
- Preserved raw filed dates while merging duplicate `S1081` filings.
- Handled `S1166` / `S1171` superseded vs. active revision states.
- Verified `DD/MM/YYYY` and `YYYY-MM-DD` parsing without timezone drift.

## Key Outcomes & Checks
- `npm test` passed (7/7).
- Left `src/engine/` untouched during later UI edge-case passes.
