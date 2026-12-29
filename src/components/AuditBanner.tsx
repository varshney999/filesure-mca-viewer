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

  const rawFlagGroups: Array<{
    key: AuditFlag['severity'];
    heading: string;
    items: AuditFlag[];
  }> = [
    { key: 'error', heading: 'Errors', items: errorFlags },
    { key: 'warning', heading: 'Warnings', items: warningFlags },
    { key: 'info', heading: 'Notes & Reconciliations', items: infoFlags },
  ];

  const flagGroups = rawFlagGroups.filter((group) => group.items.length > 0);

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
