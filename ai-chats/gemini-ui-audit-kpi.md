Here are AuditBanner.tsx and KpiGrid.tsx built strictly against your src/engine/normalizer.types.ts contracts (leaving normalizer.types.ts, normalizerEngine.ts, and presets.ts untouched), plus a concise App.tsx wiring snippet.

## **1\.** src/components/AuditBanner.tsx

```ts
import type { AuditFlag, AnomalyCode, NormalizerOutput, S1239Mode } from '../engine/normalizer.types';

export interface AuditBannerProps {
  output: NormalizerOutput;
  s1239Mode: S1239Mode;
  onS1239ModeChange: (mode: S1239Mode) => void;
  onJumpToSection?: (sectionId: 'chart' | 'timeline' | 'ledger') => void;
}

const FLAG_ORDER: Record<AnomalyCode, number> = {
  UNIT_ANOMALY_S1239: 1,
  CHRONOLOGY_LOAN_ORDER: 2,
  PAYLOAD_TRUNCATED: 3,
  MISSING_FINANCIAL_YEAR: 4,
  REVISED_FILING: 5,
  DUPLICATE_MERGED: 6,
  UNKNOWN_UNIT: 7,
  INVALID_RECORD: 8,
};

function severityClasses(severity: AuditFlag['severity']): string {
  switch (severity) {
    case 'error':
      return 'border-rose-300 bg-rose-50 text-rose-950';
    case 'warning':
      return 'border-amber-300 bg-amber-50 text-amber-950';
    case 'info':
      return 'border-sky-200 bg-sky-50 text-sky-950';
  }
}

function severityBadgeClasses(severity: AuditFlag['severity']): string {
  switch (severity) {
    case 'error':
      return 'bg-rose-600 text-white';
    case 'warning':
      return 'bg-amber-600 text-white';
    case 'info':
      return 'bg-sky-700 text-white';
  }
}

function targetSectionForCode(code: AnomalyCode): 'chart' | 'timeline' | 'ledger' {
  switch (code) {
    case 'UNIT_ANOMALY_S1239':
    case 'MISSING_FINANCIAL_YEAR':
    case 'REVISED_FILING':
      return 'chart';
    case 'CHRONOLOGY_LOAN_ORDER':
      return 'timeline';
    case 'DUPLICATE_MERGED':
    case 'UNKNOWN_UNIT':
    case 'INVALID_RECORD':
    case 'PAYLOAD_TRUNCATED':
      return 'ledger';
  }
}

function formatFlagLabel(code: AnomalyCode): string {
  switch (code) {
    case 'UNIT_ANOMALY_S1239':
      return 'S1239 Unit Check';
    case 'CHRONOLOGY_LOAN_ORDER':
      return 'Loan Order';
    case 'PAYLOAD_TRUNCATED':
      return 'Truncated';
    case 'MISSING_FINANCIAL_YEAR':
      return 'FY Gap';
    case 'REVISED_FILING':
      return 'Revised';
    case 'DUPLICATE_MERGED':
      return 'Merged Dup';
    case 'UNKNOWN_UNIT':
      return 'Unknown Unit';
    case 'INVALID_RECORD':
      return 'Invalid Row';
  }
}

export function AuditBanner({
  output,
  s1239Mode,
  onS1239ModeChange,
  onJumpToSection,
}: AuditBannerProps) {
  const hasS1239Flag = output.auditFlags.some((f) => f.code === 'UNIT_ANOMALY_S1239');
  const sortedFlags = [...output.auditFlags].sort(
    (a, b) => (FLAG_ORDER[a.code] ?? 99) - (FLAG_ORDER[b.code] ?? 99),
  );

  const errorFlags = sortedFlags.filter((f) => f.severity === 'error');
  const warningFlags = sortedFlags.filter((f) => f.severity === 'warning');
  const infoFlags = sortedFlags.filter((f) => f.severity === 'info');

  const flagGroups: Array<{
    key: AuditFlag['severity'];
    heading: string;
    items: AuditFlag[];
  }> = [
    { key: 'error', heading: 'Errors', items: errorFlags },
    { key: 'warning', heading: 'Warnings', items: warningFlags },
    { key: 'info', heading: 'Notes & Reconciliations', items: infoFlags },
  ].filter((group) => group.items.length > 0);

  return (
    <section
      aria-label="Company audit summary"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              {output.companyName}
            </h1>
            {output.status === 'ok' && (
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {output.counts.normalizedFilings} filings
              </span>
            )}
            {output.counts.mergedDuplicates > 0 && (
              <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-800">
                {output.counts.mergedDuplicates} merged dup
              </span>
            )}
            {output.counts.activeWarnings > 0 && (
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                {output.counts.activeWarnings} alerts
              </span>
            )}
          </div>

          {output.datasetNote && (
            <p className="text-xs text-slate-500">{output.datasetNote}</p>
          )}

          {output.status === 'ok' && (
            <p className="text-xs text-slate-600">
              Raw: {output.counts.rawFilings} • Shown: {output.counts.shownLedger} ledger,{' '}
              {output.counts.shownTimeline} timeline • Charts normalized to ₹ Lakhs
            </p>
          )}
        </div>

        {hasS1239Flag && (
          <div
            role="group"
            aria-label="S1239 revenue interpretation mode"
            className="flex shrink-0 flex-col gap-1 rounded-xl border border-amber-200 bg-amber-50/70 p-2 sm:flex-row sm:items-center sm:gap-2"
          >
            <span className="px-1 text-xs font-medium text-amber-950">FY 2023-24 (S1239):</span>
            <div className="inline-flex rounded-lg bg-white p-0.5 ring-1 ring-amber-300/70">
              <button
                type="button"
                aria-pressed={s1239Mode === 'as_filed'}
                onClick={() => onS1239ModeChange('as_filed')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  s1239Mode === 'as_filed'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                As filed
              </button>
              <button
                type="button"
                aria-pressed={s1239Mode === 'possible_crore'}
                onClick={() => onS1239ModeChange('possible_crore')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  s1239Mode === 'possible_crore'
                    ? 'bg-amber-700 text-white'
                    : 'text-slate-700 hover:bg-amber-100/70'
                }`}
              >
                Possible ₹8.91 Cr (Estimate)
              </button>
            </div>
          </div>
        )}
      </div>

      {output.status === 'invalid_json' && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-sm text-rose-950"
        >
          <p className="font-semibold">Invalid JSON payload</p>
          <p className="mt-0.5 font-mono text-xs text-rose-900">
            {output.parseError ?? 'Could not parse input as JSON.'}
          </p>
        </div>
      )}

      {output.status === 'invalid_root' && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-sm text-rose-950"
        >
          <p className="font-semibold">Unsupported JSON structure</p>
          <p className="mt-0.5 text-xs text-rose-900">
            {output.parseError ?? 'Expected an object with a filings array.'}
          </p>
        </div>
      )}

      {output.status === 'empty' && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-700">
          No filings found in this dataset. Load a sample payload or paste another JSON feed.
        </div>
      )}

      {output.status === 'ok' && flagGroups.length > 0 && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
          {flagGroups.map((group) => (
            <div key={group.key} className="space-y-1.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group.heading} ({group.items.length})
              </h2>
              <ul className="grid gap-2 md:grid-cols-2">
                {group.items.map((flag, idx) => {
                  const target = targetSectionForCode(flag.code);
                  return (
                    <li
                      key={`${flag.code}-${flag.financialYear ?? 'na'}-${flag.recordIds.join('-')}-${idx}`}
                      className={`flex flex-col justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs ${severityClasses(flag.severity)}`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${severityBadgeClasses(flag.severity)}`}
                          >
                            {formatFlagLabel(flag.code)}
                          </span>
                          {flag.financialYear && (
                            <span className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-800 ring-1 ring-black/10">
                              FY {flag.financialYear}
                            </span>
                          )}
                          {flag.recordIds.map((id) => (
                            <span
                              key={id}
                              className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-800 ring-1 ring-black/10"
                            >
                              {id}
                            </span>
                          ))}
                        </div>
                        <p className="leading-relaxed">{flag.message}</p>
                      </div>

                      {onJumpToSection && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => onJumpToSection(target)}
                            className="text-[11px] font-medium underline underline-offset-2 opacity-85 hover:opacity-100"
                          >
                            Inspect in {target}
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
```

## **2\.** src/components/KpiGrid.tsx

```ts
import type { KpiSummary, S1239Mode } from '../engine/normalizer.types';

export interface KpiGridProps {
  kpis: KpiSummary;
  s1239Mode: S1239Mode;
  hasS1239Anomaly?: boolean;
}

function formatLakhs(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  const absFormatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return `${value < 0 ? '-' : ''}₹${absFormatted} L`;
}

function formatCount(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-IN').format(value);
}

export function KpiGrid({ kpis, s1239Mode, hasS1239Anomaly = false }: KpiGridProps) {
  const isRevenueEstimated =
    s1239Mode === 'possible_crore' && hasS1239Anomaly && kpis.latestRevenueFy === '2023-24';
  const isProfitEstimated =
    s1239Mode === 'possible_crore' && hasS1239Anomaly && kpis.latestProfitFy === '2023-24';

  const profitIsLoss = kpis.latestProfitLakhs !== null && kpis.latestProfitLakhs < 0;

  return (
    <section
      aria-label="Key financial metrics"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
    >
      {/* Latest Revenue */}
      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-xs font-medium text-slate-500">Latest Revenue</h2>
          {isRevenueEstimated && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
              Estimate
            </span>
          )}
        </div>
        <p className="mt-2 font-mono text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {formatLakhs(kpis.latestRevenueLakhs)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {kpis.latestRevenueFy ? `FY ${kpis.latestRevenueFy}` : 'No FY available'}
        </p>
      </article>

      {/* Latest Profit / Loss */}
      <article
        className={`rounded-2xl border p-4 shadow-sm ${
          profitIsLoss
            ? 'border-rose-200 bg-rose-50/50'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-xs font-medium text-slate-500">
            {profitIsLoss ? 'Latest Net Loss' : 'Latest Profit'}
          </h2>
          {isProfitEstimated && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
              Estimate
            </span>
          )}
        </div>
        <p
          className={`mt-2 font-mono text-xl font-semibold tracking-tight sm:text-2xl ${
            profitIsLoss ? 'text-rose-700' : 'text-slate-900'
          }`}
        >
          {formatLakhs(kpis.latestProfitLakhs)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {kpis.latestProfitFy ? `FY ${kpis.latestProfitFy}` : 'No FY available'}
        </p>
      </article>

      {/* Shareholders */}
      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-xs font-medium text-slate-500">Shareholders</h2>
        <p className="mt-2 font-mono text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {formatCount(kpis.latestShareholders)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {kpis.latestShareholdersFy
            ? `Annual return FY ${kpis.latestShareholdersFy}`
            : 'No annual return'}
        </p>
      </article>

      {/* Capital / Loan */}
      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-xs font-medium text-slate-500">Capital / Loan</h2>
        <p className="mt-2 font-mono text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {formatLakhs(kpis.latestCapitalOrLoanLakhs)}
        </p>
        <p className="mt-1 truncate text-xs text-slate-500">
          {kpis.latestCapitalOrLoanLabel ?? 'No charge/capital record'}
        </p>
      </article>
    </section>
  );
}
```

## **3\. Short** App.tsx **Wiring Snippet**

```ts
import { useMemo, useState } from 'react';
import { AuditBanner } from './components/AuditBanner';
import { KpiGrid } from './components/KpiGrid';
import { SAMPLE_PAYLOAD } from './data/presets';
import type { S1239Mode } from './engine/normalizer.types';
import { normalizeFilings } from './engine/normalizerEngine';

export function App() {
  const [rawJson, setRawJson] = useState<string>(() => JSON.stringify(SAMPLE_PAYLOAD, null, 2));
  const [s1239Mode, setS1239Mode] = useState<S1239Mode>('as_filed');

  const output = useMemo(
    () => normalizeFilings(rawJson, { s1239Mode }),
    [rawJson, s1239Mode],
  );

  const hasS1239Anomaly = output.auditFlags.some((f) => f.code === 'UNIT_ANOMALY_S1239');

  const jumpToSection = (sectionId: 'chart' | 'timeline' | 'ledger') => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6">
      <AuditBanner
        output={output}
        s1239Mode={s1239Mode}
        onS1239ModeChange={setS1239Mode}
        onJumpToSection={jumpToSection}
      />

      {output.status === 'ok' && (
        <KpiGrid
          kpis={output.kpis}
          s1239Mode={s1239Mode}
          hasS1239Anomaly={hasS1239Anomaly}
        />
      )}

      {/* Wire setRawJson to your ingestion bar; keep chart/timeline/ledger IDs matching jumpToSection */}
    </main>
  );
}
```

One small behavior note on KpiGrid: in SAMPLE\_PAYLOAD, latestRevenueFy is 2024-25 (S1266), so the Estimate badge won't light up on the default dataset—it will automatically show if someone feeds a dataset where S1239 (2023-24) is the latest FY and possible\_crore is selected. Want to move on to FinancialChart.tsx next?