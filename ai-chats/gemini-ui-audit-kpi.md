# AI Chat Transcript — AuditBanner & KpiGrid

- **Project:** `filesure-mca-viewer`
- **Tool:** Gemini
- **Share link:** N/A (local export)
- **Scope:** `src/components/AuditBanner.tsx` and `src/components/KpiGrid.tsx`.

## Prompts
- Paste verbatim prompts covering audit banners, KPI cards, and unit-anomaly toggles.

## Steering & Fixes
- Surfaced `S1239` (FY 2023-24) with `as_filed` vs. `possible_crore` (`₹8.91 Cr` estimate) toggle and explicit `Estimate` badges.
- Checked estimate badge accuracy when `S1239` or another FY is latest.

## Key Outcomes & Checks
- Aligned component props with `src/engine/normalizer.types.ts`.
