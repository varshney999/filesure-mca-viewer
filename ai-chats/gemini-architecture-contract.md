Here is the proposed React \+ Vite \+ Tailwind CSS \+ Recharts file tree and the exact input/output contract for NormalizerEngine (pure TypeScript, zero React imports) — no code yet.

## **1\. Proposed File Tree**

```
filesure-mca-viewer/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── data/
    │   ├── sampleFilings.json          # Bundled Tarangini Packaging mock dataset
    │   └── presets.ts                  # Empty, broken JSON, and synthetic long-payload generators
    ├── engine/
    │   ├── normalizer.types.ts         # Input/output interfaces, flag codes, unit types
    │   ├── normalizerEngine.ts         # Pure TS module: parse, validate, dedupe, normalize, flag
    │   └── normalizerEngine.test.ts    # Unit tests for S1081, S1166/S1171, S1239, S1190/S1102, edge cases
    └── components/
        ├── DataIngestionBar.tsx        # Paste/upload JSON, preset buttons, parse error banner
        ├── AuditBanner.tsx             # Active anomaly summary + jump links
        ├── KpiGrid.tsx                 # 4 normalized ₹ Lakhs cards + provenance tooltips
        ├── FinancialChart.tsx          # Recharts revenue/profit chart, FY 2020-21 gap, S1239 toggle
        ├── FilingTimeline.tsx          # Chronological story feed, grouped board moves, S1190 warning
        ├── FilingsLedger.tsx           # Search/filter chips, responsive table/cards, badges
        └── EmptyOrErrorState.tsx       # Fallback state for empty/broken/non-array payloads
```

## **2\.** NormalizerEngine **Input / Output Contract**

### **Options & Input Shape**

```ts
type S1239Mode = 'as_filed' | 'possible_crore';

type RawUnit = 'rupees' | 'lakhs' | 'crores' | string;

interface RawFiling {
  id?: unknown;
  form?: unknown;
  filed?: unknown;
  financial_year?: unknown;
  unit?: unknown;
  revenue?: unknown;
  profit?: unknown;
  shareholders?: unknown;
  shares?: unknown;
  raised_inr?: unknown;
  capital_inr?: unknown;
  lender?: unknown;
  amount_inr?: unknown;
  directors?: unknown;
  name?: unknown;
  note?: unknown;
}

interface RawFilingsPayload {
  company?: unknown;
  note?: unknown;
  filings?: unknown;
}

interface NormalizerOptions {
  s1239Mode?: S1239Mode;          // default: 'as_filed'
  maxTimelineItems?: number;      // default: 50 (for long-payload safety)
  maxLedgerItems?: number;        // default: 200
}
```

### **Output Shape**

```ts
type AnomalyCode =
  | 'DUPLICATE_MERGED'          // S1081 (retains both date formats)
  | 'REVISED_FILING'            // S1171 supersedes S1166 for FY 2021-22
  | 'UNIT_ANOMALY_S1239'        // FY 2023-24 8.91L vs surrounding crores/lakhs
  | 'CHRONOLOGY_LOAN_ORDER'     // S1190 repayment before S1102 registration
  | 'MISSING_FINANCIAL_YEAR'    // Gap in FY sequence (e.g., 2020-21)
  | 'UNKNOWN_UNIT'              // Unrecognized monetary unit string
  | 'INVALID_RECORD'            // Non-object row, bad date, or non-finite number
  | 'PAYLOAD_TRUNCATED';        // Exceeded display cap for oversized input

interface AuditFlag {
  code: AnomalyCode;
  severity: 'info' | 'warning' | 'error';
  recordIds: string[];
  financialYear?: string;
  message: string;
}

interface NormalizedMoney {
  lakhs: number | null;         // Active normalized value in ₹ Lakhs (respects s1239Mode)
  asFiledLakhs: number | null;  // Normalized strictly as filed
  possibleCroreLakhs?: number;  // Set on S1239 (8.91 Cr -> 891 Lakhs)
  rawValue: number | null;
  rawUnit: RawUnit | null;
  isEstimated: boolean;
}

interface NormalizedFiling {
  id: string;
  form: string;
  filedIso: string | null;      // Normalized YYYY-MM-DD when parseable
  rawFiledDates: string[];      // Preserves ['29/10/2019', '2019-10-29'] on S1081
  financialYear: string | null;
  isMergedDuplicate: boolean;
  supersededById?: string;      // 'S1171' on S1166
  supersedesId?: string;        // 'S1166' on S1171
  note?: string;
  revenue?: NormalizedMoney;
  profit?: NormalizedMoney;
  inrAmounts: {
    capitalLakhs?: number;
    raisedLakhs?: number;
    loanLakhs?: number;
    lender?: string;
  };
  people: {
    directors?: string[];
    directorChangeName?: string;
    shareholders?: number;
    shares?: number;
  };
  flags: AnomalyCode[];
}

interface ChartYearPoint {
  financialYear: string;        // e.g. '2016-17' .. '2024-25'
  isMissingYear: boolean;       // true for '2020-21' -> revenue/profit are null (gap in Recharts)
  filingId?: string;            // 'S1171' for 2021-22, 'S1239' for 2023-24
  revenueLakhs: number | null;
  profitLakhs: number | null;
  rawRevenue?: number | null;
  rawProfit?: number | null;
  rawUnit?: string | null;
  revisionDiff?: {
    previousId: string;         // 'S1166'
    revenueDeltaLakhs: number;  // +10.0
    profitDeltaLakhs: number;   // -1.7
  };
  hasAnomaly?: boolean;
}

interface TimelineItem {
  id: string;
  dateIso: string | null;
  displayDate: string;
  title: string;
  subtitle?: string;
  groupedIds: string[];         // e.g. ['S1130', 'S1131'] for 2020-12-02
  amountLakhs?: number;
  flags: AuditFlag[];
}

interface KpiSummary {
  latestRevenueLakhs: number | null;
  latestRevenueFy: string | null;
  latestProfitLakhs: number | null;
  latestProfitFy: string | null;
  latestShareholders: number | null;
  latestShareholdersFy: string | null;
  latestCapitalOrLoanLakhs: number | null;
  latestCapitalOrLoanLabel: string | null;
}

interface NormalizerOutput {
  status: 'ok' | 'empty' | 'invalid_json' | 'invalid_root';
  parseError?: string;
  companyName: string;
  datasetNote?: string;
  kpis: KpiSummary;
  chartSeries: ChartYearPoint[];
  timeline: TimelineItem[];
  ledger: NormalizedFiling[];
  auditFlags: AuditFlag[];
  counts: {
    rawFilings: number;
    normalizedFilings: number;
    mergedDuplicates: number;
    activeWarnings: number;
    shownTimeline: number;
    shownLedger: number;
  };
}
```

## **3\. Key Pure-Function Guarantees**

* **Deterministic & side-effect free:** Accepts either a raw JSON string (for paste/upload/broken tests) or an already-parsed object, returning status: 'invalid\_json' rather than throwing.  
* **Reversible** S1239 **toggle:** Switching s1239Mode recomputes revenueLakhs/profitLakhs and KPIs without mutating asFiledLakhs, rawUnit, or auditFlags.  
* **Safe bounds:** maxTimelineItems and maxLedgerItems emit PAYLOAD\_TRUNCATED so pasting thousands of synthetic filings keeps rendering responsive.

Ready to move to the implementation phase—want to start with normalizerEngine.ts \+ tests, or scaffold the Vite/Tailwind shell first?