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
