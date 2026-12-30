# AI Chat Transcript — FinancialChart & FilingTimeline

- **Project:** `filesure-mca-viewer`
- **Tool:** Gemini
- **Share link:** N/A (local export)
- **Scope:** `src/components/FinancialChart.tsx` and `src/components/FilingTimeline.tsx`.

## Prompts
- Build `FinancialChart` and `FilingTimeline` so missing FYs like FY 2020-21 render as explicit chart gaps (never ₹0), S1190-before-S1102 loan chronology warnings are highlighted, and superseded vs. active revisions are clear.

## Steering & Fixes
- Kept missing FYs (such as `FY 2020-21`) as explicit chart gaps instead of `₹0`.
- Flagged loan-order anomalies (`S1190` before `S1102`) and checked Recharts `ReferenceArea` behavior on categorical FY axes.

## Key Outcomes & Checks
- Confirmed superseded/active revision cues in the timeline.
