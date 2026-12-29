# FileSure AI Builder — MCA Filings Viewer

React + TypeScript + Vite + Tailwind v4 dashboard for inspecting synthetic MCA filings on top of a deterministic normalizer contract (`NormalizerOutput`).

## Quick Start
```bash
npm install
npm test          # Vitest unit tests (src/engine/normalizerEngine.test.ts)
npm run build     # tsc -b && vite build
npm run dev       # Local interactive preview
```

## Normalization & Audit Rules (`src/engine/`)
- **Dates**: Parses `DD/MM/YYYY` and `YYYY-MM-DD` without timezone drift; rejects invalid dates.
- **Deduplication (`S1081`)**: Merges duplicate filings while preserving raw filed dates.
- **Revisions (`S1166` / `S1171`)**: Marks superseded filings and reconciles active revised records.
- **Unit anomaly (`S1239`)**: Surfaces FY 2023-24 unit flags with an `as_filed` vs. `possible_crore` (`₹8.91 Cr` estimate) toggle and explicit `Estimate` badges.
- **Chronology & gaps**: Flags loan-order anomalies (`S1190` before `S1102`) and keeps missing FYs (such as `FY 2020-21`) as explicit chart gaps rather than `₹0`.

## Data Note
`SAMPLE_PAYLOAD` and the `DataIngestionBar` presets (`Empty`, `Broken JSON`, `360+ Filings`) use synthetic/sample data for local inspection and testing.

## AI Session Logs
Exported session transcripts and backup share links are stored under `ai-chats/`.
