import { useMemo, useState } from 'react';
import type { AnomalyCode, NormalizedFiling, NormalizedMoney } from '../engine/normalizer.types';

export interface FilingsLedgerProps {
  filings: NormalizedFiling[];
  totalNormalizedCount: number;
  rawCount: number;
}

function formatLakhs(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const absFormatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return `${value < 0 ? '-' : ''}₹${absFormatted} L`;
}

function formatMoneyCell(money: NormalizedMoney | undefined): {
  primary: string;
  secondary: string | null;
  isLoss: boolean;
  isEstimate: boolean;
} {
  if (!money || money.lakhs === null) {
    return { primary: '—', secondary: null, isLoss: false, isEstimate: false };
  }
  const primary = formatLakhs(money.lakhs);
  const rawPart =
    money.rawValue !== null && money.rawUnit
      ? `${money.rawValue} ${money.rawUnit}`
      : null;
  const altPart =
    money.possibleCroreLakhs !== undefined && money.asFiledLakhs !== null
      ? money.isEstimated
        ? `filed ${formatLakhs(money.asFiledLakhs)}`
        : `est. ${formatLakhs(money.possibleCroreLakhs)}`
      : null;

  const secondary = [rawPart, altPart].filter(Boolean).join(' • ') || null;

  return {
    primary,
    secondary,
    isLoss: money.lakhs < 0,
    isEstimate: money.isEstimated,
  };
}

function flagPillStyle(code: AnomalyCode): string {
  switch (code) {
    case 'UNIT_ANOMALY_S1239':
    case 'CHRONOLOGY_LOAN_ORDER':
    case 'PAYLOAD_TRUNCATED':
      return 'border-amber-300 bg-amber-50 text-amber-950';
    case 'INVALID_RECORD':
    case 'UNKNOWN_UNIT':
      return 'border-rose-300 bg-rose-50 text-rose-950';
    case 'REVISED_FILING':
    case 'DUPLICATE_MERGED':
    case 'MISSING_FINANCIAL_YEAR':
      return 'border-sky-200 bg-sky-50 text-sky-900';
  }
}

function flagLabel(code: AnomalyCode): string {
  switch (code) {
    case 'DUPLICATE_MERGED':
      return 'Merged Dup';
    case 'REVISED_FILING':
      return 'Revised';
    case 'UNIT_ANOMALY_S1239':
      return 'S1239 Anomaly';
    case 'CHRONOLOGY_LOAN_ORDER':
      return 'Loan Order';
    case 'MISSING_FINANCIAL_YEAR':
      return 'FY Gap';
    case 'UNKNOWN_UNIT':
      return 'Unknown Unit';
    case 'INVALID_RECORD':
      return 'Invalid Row';
    case 'PAYLOAD_TRUNCATED':
      return 'Truncated';
  }
}

export function FilingsLedger({
  filings,
  totalNormalizedCount,
  rawCount,
}: FilingsLedgerProps) {
  const [query, setQuery] = useState('');
  const [formFilter, setFormFilter] = useState<string>('ALL');
  const [onlyFlagged, setOnlyFlagged] = useState(false);

  const formOptions = useMemo(() => {
    const set = new Set<string>();
    for (const f of filings) set.add(f.form);
    return ['ALL', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [filings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return filings.filter((f) => {
      if (formFilter !== 'ALL' && f.form !== formFilter) return false;
      if (onlyFlagged && f.flags.length === 0 && !f.supersededById) return false;
      if (!q) return true;

      const haystack = [
        f.id,
        f.form,
        f.financialYear ?? '',
        f.filedIso ?? '',
        ...f.rawFiledDates,
        f.note ?? '',
        f.inrAmounts.lender ?? '',
        ...(f.people.directors ?? []),
        f.people.directorChangeName ?? '',
        ...f.flags,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [filings, formFilter, onlyFlagged, query]);

  return (
    <section
      id="ledger"
      aria-label="MCA filings ledger"
      className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Filings Ledger</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Showing {filtered.length} of {filings.length} loaded rows ({totalNormalizedCount}{' '}
            normalized from {rawCount} raw).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, FY, lender, director..."
            aria-label="Search filings"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none sm:w-56"
          />
          <select
            value={formFilter}
            onChange={(e) => setFormFilter(e.target.value)}
            aria-label="Filter by filing form"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
          >
            {formOptions.map((form) => (
              <option key={form} value={form}>
                {form === 'ALL' ? 'All forms' : form}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-pressed={onlyFlagged}
            onClick={() => setOnlyFlagged((prev) => !prev)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              onlyFlagged
                ? 'border-amber-400 bg-amber-50 text-amber-950'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Flagged / Superseded
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No filings match the current search or filter.
        </p>
      ) : (
        <>
          <ul className="mt-4 space-y-2.5 md:hidden">
            {filtered.map((f) => {
              const rev = formatMoneyCell(f.revenue);
              const prof = formatMoneyCell(f.profit);
              const extraAmount =
                f.inrAmounts.loanLakhs ??
                f.inrAmounts.raisedLakhs ??
                f.inrAmounts.capitalLakhs;

              return (
                <li
                  key={`${f.id}-${f.form}-${f.financialYear ?? 'na'}`}
                  className={`rounded-xl border p-3 text-xs ${
                    f.supersededById
                      ? 'border-slate-200 bg-slate-50/80 opacity-80'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-semibold text-slate-900">{f.id}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                        {f.form}
                      </span>
                      {f.financialYear && (
                        <span className="font-mono text-[11px] text-slate-500">
                          FY {f.financialYear}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-slate-600">
                      {f.filedIso ?? 'No date'}
                    </span>
                  </div>

                  {f.isMergedDuplicate && f.rawFiledDates.length > 1 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-sky-900">
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 font-mono text-[10px] font-medium">
                        Merged dates: {f.rawFiledDates.join(' · ')}
                      </span>
                    </div>
                  )}

                  {f.supersededById && (
                    <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                      Superseded by <span className="font-mono">{f.supersededById}</span>
                    </p>
                  )}
                  {f.supersedesId && (
                    <p className="mt-1.5 text-[11px] font-medium text-sky-800">
                      Active revised filing (supersedes{' '}
                      <span className="font-mono">{f.supersedesId}</span>)
                    </p>
                  )}

                  <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
                    <div>
                      <span className="text-[10px] text-slate-500">Revenue</span>
                      <p className="font-mono font-semibold text-slate-900">
                        {rev.primary}
                        {rev.isEstimate && (
                          <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-900">
                            Est.
                          </span>
                        )}
                      </p>
                      {rev.secondary && (
                        <p className="text-[10px] text-slate-500">{rev.secondary}</p>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Profit / Loss</span>
                      <p
                        className={`font-mono font-semibold ${
                          prof.isLoss ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {prof.primary}
                      </p>
                      {prof.secondary && (
                        <p className="text-[10px] text-slate-500">{prof.secondary}</p>
                      )}
                    </div>
                  </div>

                  {(extraAmount !== undefined ||
                    f.people.shareholders !== undefined ||
                    f.people.directorChangeName ||
                    f.people.directors ||
                    f.inrAmounts.lender) && (
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
                      {extraAmount !== undefined && (
                        <span>Amount: {formatLakhs(extraAmount)}</span>
                      )}
                      {f.inrAmounts.lender && <span>Lender: {f.inrAmounts.lender}</span>}
                      {f.people.shareholders !== undefined && (
                        <span>Shareholders: {f.people.shareholders}</span>
                      )}
                      {f.people.directorChangeName && (
                        <span>Director: {f.people.directorChangeName}</span>
                      )}
                      {f.people.directors && (
                        <span>Directors: {f.people.directors.join(', ')}</span>
                      )}
                    </div>
                  )}

                  {f.flags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {f.flags.map((code) => (
                        <span
                          key={code}
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${flagPillStyle(code)}`}
                        >
                          {flagLabel(code)}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">ID / Form</th>
                  <th className="px-3 py-2.5">FY</th>
                  <th className="px-3 py-2.5">Filed Date</th>
                  <th className="px-3 py-2.5 text-right">Revenue</th>
                  <th className="px-3 py-2.5 text-right">Profit / Loss</th>
                  <th className="px-3 py-2.5">Details / Status</th>
                  <th className="py-2.5 pl-3">Flags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((f) => {
                  const rev = formatMoneyCell(f.revenue);
                  const prof = formatMoneyCell(f.profit);
                  const extraAmount =
                    f.inrAmounts.loanLakhs ??
                    f.inrAmounts.raisedLakhs ??
                    f.inrAmounts.capitalLakhs;

                  const details: string[] = [];
                  if (f.supersededById) details.push(`Superseded by ${f.supersededById}`);
                  if (f.supersedesId) details.push(`Active (revises ${f.supersedesId})`);
                  if (f.note) details.push(`Note: ${f.note}`);
                  if (f.inrAmounts.lender) details.push(`Lender: ${f.inrAmounts.lender}`);
                  if (extraAmount !== undefined) details.push(`Amt: ${formatLakhs(extraAmount)}`);
                  if (f.people.shareholders !== undefined) {
                    details.push(`Shareholders: ${f.people.shareholders}`);
                  }
                  if (f.people.directorChangeName) {
                    details.push(`Director: ${f.people.directorChangeName}`);
                  }
                  if (f.people.directors) {
                    details.push(`Directors: ${f.people.directors.join(', ')}`);
                  }

                  return (
                    <tr
                      key={`${f.id}-${f.form}-${f.financialYear ?? 'na'}`}
                      className={f.supersededById ? 'bg-slate-50/80 text-slate-500' : 'hover:bg-slate-50/70'}
                    >
                      <td className="py-2.5 pr-3 align-top">
                        <div className="font-mono font-semibold text-slate-900">{f.id}</div>
                        <div className="text-[11px] text-slate-600">{f.form}</div>
                      </td>
                      <td className="px-3 py-2.5 align-top font-mono text-slate-700">
                        {f.financialYear ?? '—'}
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <div className="font-mono text-slate-800">{f.filedIso ?? '—'}</div>
                        {f.isMergedDuplicate && f.rawFiledDates.length > 1 && (
                          <span className="mt-1 inline-block rounded bg-sky-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-sky-900">
                            {f.rawFiledDates.join(' · ')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right align-top">
                        <div className="font-mono font-semibold text-slate-900">
                          {rev.primary}
                          {rev.isEstimate && (
                            <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-900">
                              Est.
                            </span>
                          )}
                        </div>
                        {rev.secondary && (
                          <div className="text-[10px] text-slate-500">{rev.secondary}</div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right align-top">
                        <div
                          className={`font-mono font-semibold ${
                            prof.isLoss ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          {prof.primary}
                        </div>
                        {prof.secondary && (
                          <div className="text-[10px] text-slate-500">{prof.secondary}</div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-top text-[11px] text-slate-600">
                        {details.length > 0 ? details.join(' • ') : '—'}
                      </td>
                      <td className="py-2.5 pl-3 align-top">
                        <div className="flex flex-wrap gap-1">
                          {f.flags.map((code) => (
                            <span
                              key={code}
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${flagPillStyle(code)}`}
                            >
                              {flagLabel(code)}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
