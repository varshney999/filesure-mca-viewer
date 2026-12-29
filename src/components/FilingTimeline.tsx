import type { AuditFlag, NormalizedFiling, TimelineItem } from '../engine/normalizer.types';

export interface FilingTimelineProps {
  items: TimelineItem[];
  ledger: NormalizedFiling[];
  totalCount: number;
}

function flagPillClasses(severity: AuditFlag['severity']): string {
  switch (severity) {
    case 'error':
      return 'border-rose-300 bg-rose-50 text-rose-900';
    case 'warning':
      return 'border-amber-300 bg-amber-50 text-amber-950';
    case 'info':
      return 'border-sky-200 bg-sky-50 text-sky-900';
  }
}

function formatFlagShort(flag: AuditFlag): string {
  switch (flag.code) {
    case 'CHRONOLOGY_LOAN_ORDER':
      return 'Repayment before registration';
    case 'UNIT_ANOMALY_S1239':
      return 'S1239 unit check';
    case 'REVISED_FILING':
      return 'Revised filing';
    case 'DUPLICATE_MERGED':
      return 'Merged duplicate';
    case 'MISSING_FINANCIAL_YEAR':
      return 'FY gap';
    case 'UNKNOWN_UNIT':
      return 'Unknown unit';
    case 'INVALID_RECORD':
      return 'Invalid date/row';
    case 'PAYLOAD_TRUNCATED':
      return 'Truncated';
  }
}

function formatLakhs(value: number | undefined): string | null {
  if (value === undefined || !Number.isFinite(value)) return null;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return `${value < 0 ? '-' : ''}₹${formatted} L`;
}

export function FilingTimeline({ items, ledger, totalCount }: FilingTimelineProps) {
  const ledgerById = new Map(ledger.map((f) => [f.id, f]));

  return (
    <section
      id="timeline"
      aria-label="Chronological filing timeline"
      className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Filing Story Timeline</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Chronological milestones with same-day board moves grouped.
          </p>
        </div>
        <span className="text-xs text-slate-500">
          Showing {items.length} of {totalCount}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No timeline events available.</p>
      ) : (
        <ol className="relative mt-4 space-y-4 border-l border-slate-200 pl-5">
          {items.map((item) => {
            const hasWarning = item.flags.some(
              (f) => f.severity === 'warning' || f.severity === 'error',
            );
            const matchedFilings = item.groupedIds
              .map((id) => ledgerById.get(id))
              .filter((f): f is NormalizedFiling => Boolean(f));

            const mergedDates = matchedFilings
              .filter((f) => f.isMergedDuplicate && f.rawFiledDates.length > 1)
              .map((f) => ({ id: f.id, dates: f.rawFiledDates }));

            const amountText = formatLakhs(item.amountLakhs);

            return (
              <li key={item.id} className="relative">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                    hasWarning ? 'bg-amber-500' : 'bg-slate-800'
                  }`}
                />

                <div
                  className={`rounded-xl border p-3 ${
                    hasWarning
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-slate-200/80 bg-slate-50/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <time
                        dateTime={item.dateIso ?? undefined}
                        className="font-mono text-xs font-medium text-slate-600"
                      >
                        {item.displayDate}
                      </time>
                      {item.groupedIds.length > 1 && (
                        <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                          Grouped ({item.groupedIds.length})
                        </span>
                      )}
                    </div>
                    {amountText && (
                      <span className="font-mono text-xs font-semibold text-slate-800">
                        {amountText}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-sm font-semibold text-slate-900">{item.title}</p>

                  {item.subtitle && (
                    <p className="mt-0.5 text-xs text-slate-600">{item.subtitle}</p>
                  )}

                  {mergedDates.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-sky-900">
                      <span className="font-medium">Merged dates:</span>
                      {mergedDates.map((m) => (
                        <span
                          key={m.id}
                          className="rounded bg-sky-100 px-1.5 py-0.5 font-mono text-[10px]"
                        >
                          {m.id}: {m.dates.join(' & ')}
                        </span>
                      ))}
                    </div>
                  )}

                  {item.flags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.flags.map((flag, i) => (
                        <span
                          key={`${flag.code}-${i}`}
                          title={flag.message}
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${flagPillClasses(flag.severity)}`}
                        >
                          {formatFlagShort(flag)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
