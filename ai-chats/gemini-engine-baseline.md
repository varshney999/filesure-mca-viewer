# AI Chat Transcript — Engine Baseline & Normalizer Tests

- **Project:** `filesure-mca-viewer`
- **Tool:** Gemini
- **Share link:** N/A (local export)
- **Scope:** Deterministic normalizer contract (`NormalizerOutput`), date parsing, deduplication, revisions, and unit tests.

## Prompts
- Implement the deterministic MCA normalizer contract (`NormalizerOutput`) with DD/MM/YYYY and YYYY-MM-DD date parsing (no timezone drift), S1081 duplicate merging retaining raw dates, S1166/S1171 revision reconciliation, S1239 unit anomaly flags, S1190/S1102 loan chronology checks, FY 2020-21 gap handling, and Vitest unit tests.

## Steering & Fixes
- Preserved raw filed dates while merging duplicate `S1081` filings.
- Handled `S1166` / `S1171` superseded vs. active revision states.
- Verified `DD/MM/YYYY` and `YYYY-MM-DD` parsing without timezone drift.

## Key Outcomes & Checks
- `npm test` passed (7/7).
- Left `src/engine/` untouched during later UI edge-case passes.
