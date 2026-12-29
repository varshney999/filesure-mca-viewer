import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartYearPoint, S1239Mode } from '../engine/normalizer.types';

export interface FinancialChartProps {
  series: ChartYearPoint[];
  s1239Mode: S1239Mode;
  onS1239ModeChange?: (mode: S1239Mode) => void;
}

interface TooltipPayloadEntry {
  dataKey?: string;
  value?: number | null;
  payload?: ChartYearPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
  s1239Mode: S1239Mode;
}

function formatLakhs(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return `${value < 0 ? '-' : ''}₹${formatted} L`;
}

function CustomFinancialTooltip({
  active,
  payload,
  label,
  s1239Mode,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0]?.payload;
  if (!point) return null;

  if (point.isMissingYear) {
    return (
      <div className="max-w-xs rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg">
        <p className="font-semibold text-slate-900">FY {label ?? point.financialYear}</p>
        <p className="mt-1 text-slate-600">
          No accounts filing in dataset. Chart keeps a gap instead of plotting ₹0.
        </p>
      </div>
    );
  }

  const isS1239 = point.filingId === 'S1239';
  const profitIsLoss = point.profitLakhs !== null && point.profitLakhs < 0;

  return (
    <div className="max-w-xs space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5">
        <span className="font-semibold text-slate-900">FY {point.financialYear}</span>
        {point.filingId && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
            {point.filingId}
          </span>
        )}
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-600">Revenue (normalized):</span>
          <span className="font-mono font-semibold text-slate-900">
            {formatLakhs(point.revenueLakhs)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-600">
            {profitIsLoss ? 'Net Loss (normalized):' : 'Profit (normalized):'}
          </span>
          <span
            className={`font-mono font-semibold ${
              profitIsLoss ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {formatLakhs(point.profitLakhs)}
          </span>
        </div>
      </div>

      {point.rawUnit && (
        <div className="rounded-lg bg-slate-50 px-2 py-1.5 text-[11px] text-slate-600">
          Filed unit: <span className="font-medium text-slate-800">{point.rawUnit}</span>
          {point.rawRevenue !== null && point.rawRevenue !== undefined && (
            <>
              {' '}
              - Raw rev: <span className="font-mono">{point.rawRevenue}</span>
            </>
          )}
          {point.rawProfit !== null && point.rawProfit !== undefined && (
            <>
              {' '}
              - Raw P/L: <span className="font-mono">{point.rawProfit}</span>
            </>
          )}
        </div>
      )}

      {point.revisionDiff && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1.5 text-[11px] text-sky-950">
          <p className="font-semibold">
            Revised ({point.filingId} ← {point.revisionDiff.previousId})
          </p>
          <p className="mt-0.5 font-mono">
            Rev {point.revisionDiff.revenueDeltaLakhs >= 0 ? '+' : ''}
            {point.revisionDiff.revenueDeltaLakhs}L • P/L{' '}
            {point.revisionDiff.profitDeltaLakhs >= 0 ? '+' : ''}
            {point.revisionDiff.profitDeltaLakhs}L
          </p>
        </div>
      )}

      {isS1239 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1.5 text-[11px] text-amber-950">
          <p className="font-semibold">
            {s1239Mode === 'possible_crore'
              ? 'Showing possible ₹8.91 Cr estimate (891 L)'
              : 'Unit anomaly: filed as 8.91 Lakhs'}
          </p>
          <p className="mt-0.5">Verify against MCA AOC-4 before relying on FY 2023-24.</p>
        </div>
      )}
    </div>
  );
}

export function FinancialChart({
  series,
  s1239Mode,
  onS1239ModeChange,
}: FinancialChartProps) {
  const missingYears = series.filter((p) => p.isMissingYear).map((p) => p.financialYear);
  const hasS1239 = series.some((p) => p.filingId === 'S1239');
  const hasRevised = series.some((p) => Boolean(p.revisionDiff));

  if (series.length === 0) {
    return (
      <section
        id="chart"
        aria-label="Financial trend chart"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <h2 className="text-base font-semibold text-slate-900">Revenue & Profit Trend</h2>
        <p className="mt-2 text-sm text-slate-500">
          No financial-year accounts available to plot.
        </p>
      </section>
    );
  }

  return (
    <section
      id="chart"
      aria-label="Financial trend chart"
      className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Revenue & Profit Trend (₹ Lakhs)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Normalized from rupees, lakhs, and crores. Missing FYs stay unplotted (never zero).
          </p>
        </div>

        {hasS1239 && onS1239ModeChange && (
          <div className="inline-flex shrink-0 self-start rounded-lg bg-slate-100 p-0.5 ring-1 ring-slate-200">
            <button
              type="button"
              aria-pressed={s1239Mode === 'as_filed'}
              onClick={() => onS1239ModeChange('as_filed')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                s1239Mode === 'as_filed'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              S1239 As filed
            </button>
            <button
              type="button"
              aria-pressed={s1239Mode === 'possible_crore'}
              onClick={() => onS1239ModeChange('possible_crore')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                s1239Mode === 'possible_crore'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Possible ₹8.91 Cr
            </button>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-slate-900" />
          Revenue (₹ L)
        </span>
        {hasS1239 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500 ring-2 ring-amber-200" />
            S1239 anomaly
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-emerald-600" />
          Profit / Loss line
        </span>
        {hasRevised && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-sky-600 bg-white" />
            Revised filing (hover for diff)
          </span>
        )}
        {missingYears.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-xs border border-dashed border-slate-400 bg-slate-100" />
            Gap: FY {missingYears.join(', ')}
          </span>
        )}
      </div>

      <div className="mt-4 h-72 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={series}
            margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="financialYear"
              tick={{ fontSize: 11, fill: '#475569' }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#475569' }}
              axisLine={false}
              tickLine={false}
              width={56}
              tickFormatter={(v: number) => `${v}`}
            />
            <ReferenceLine y={0} stroke="#94a3b8" strokeWidth={1} />

            {missingYears.map((fy) => (
              <ReferenceArea
                key={fy}
                x1={fy}
                x2={fy}
                fill="#f1f5f9"
                fillOpacity={0.85}
                stroke="#cbd5e1"
                strokeDasharray="4 4"
              />
            ))}

            <Tooltip
              content={<CustomFinancialTooltip s1239Mode={s1239Mode} />}
              cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
            />

            <Bar
              dataKey="revenueLakhs"
              name="Revenue"
              radius={[6, 6, 0, 0]}
              maxBarSize={42}
              isAnimationActive={false}
            >
              {series.map((entry) => {
                const isS1239 = entry.filingId === 'S1239';
                const fill = isS1239
                  ? s1239Mode === 'possible_crore'
                    ? '#d97706'
                    : '#f59e0b'
                  : '#0f172a';
                return (
                  <Cell
                    key={entry.financialYear}
                    fill={fill}
                    stroke={entry.revisionDiff ? '#0284c7' : undefined}
                    strokeWidth={entry.revisionDiff ? 2 : 0}
                  />
                );
              })}
            </Bar>

            <Line
              type="monotone"
              dataKey="profitLakhs"
              name="Profit / Loss"
              stroke="#059669"
              strokeWidth={2.25}
              connectNulls={false}
              isAnimationActive={false}
              dot={(dotProps) => {
                const { cx, cy, payload } = dotProps as {
                  cx?: number;
                  cy?: number;
                  payload?: ChartYearPoint;
                };
                if (
                  cx === undefined ||
                  cy === undefined ||
                  !payload ||
                  payload.isMissingYear ||
                  payload.profitLakhs === null
                ) {
                  return <g key={`empty-${payload?.financialYear ?? 'dot'}`} />;
                }
                const isLoss = payload.profitLakhs < 0;
                const isRevised = Boolean(payload.revisionDiff);
                return (
                  <circle
                    key={`dot-${payload.financialYear}`}
                    cx={cx}
                    cy={cy}
                    r={isRevised ? 5 : 3.5}
                    fill={isLoss ? '#e11d48' : isRevised ? '#ffffff' : '#059669'}
                    stroke={isRevised ? '#0284c7' : isLoss ? '#be123c' : '#059669'}
                    strokeWidth={isRevised ? 2.5 : 1.5}
                  />
                );
              }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
