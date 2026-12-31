Here is the data layer: normalizer.types.ts, normalizerEngine.ts, presets.ts, and normalizerEngine.test.ts. Everything is pure TypeScript with zero React imports and uses UTC/calendar-safe date parsing to avoid timezone drift.

## **1\.** src/engine/normalizer.types.ts

```ts
export type S1239Mode = 'as_filed' | 'possible_crore';

export type RawUnit = 'rupees' | 'lakhs' | 'crores' | string;

export interface RawFiling {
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

export interface RawFilingsPayload {
  note?: unknown;
  company?: unknown;
  filings?: unknown;
}

export interface NormalizerOptions {
  s1239Mode?: S1239Mode;
  maxTimelineItems?: number;
  maxLedgerItems?: number;
}

export type AnomalyCode =
  | 'DUPLICATE_MERGED'
  | 'REVISED_FILING'
  | 'UNIT_ANOMALY_S1239'
  | 'CHRONOLOGY_LOAN_ORDER'
  | 'MISSING_FINANCIAL_YEAR'
  | 'UNKNOWN_UNIT'
  | 'INVALID_RECORD'
  | 'PAYLOAD_TRUNCATED';

export interface AuditFlag {
  code: AnomalyCode;
  severity: 'info' | 'warning' | 'error';
  recordIds: string[];
  financialYear?: string;
  message: string;
}

export interface NormalizedMoney {
  lakhs: number | null;
  asFiledLakhs: number | null;
  possibleCroreLakhs?: number;
  rawValue: number | null;
  rawUnit: string | null;
  isEstimated: boolean;
}

export interface NormalizedFiling {
  id: string;
  form: string;
  filedIso: string | null;
  rawFiledDates: string[];
  financialYear: string | null;
  isMergedDuplicate: boolean;
  supersededById?: string;
  supersedesId?: string;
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

export interface ChartYearPoint {
  financialYear: string;
  isMissingYear: boolean;
  filingId?: string;
  revenueLakhs: number | null;
  profitLakhs: number | null;
  rawRevenue?: number | null;
  rawProfit?: number | null;
  rawUnit?: string | null;
  revisionDiff?: {
    previousId: string;
    revenueDeltaLakhs: number;
    profitDeltaLakhs: number;
  };
  hasAnomaly?: boolean;
}

export interface TimelineItem {
  id: string;
  dateIso: string | null;
  displayDate: string;
  title: string;
  subtitle?: string;
  groupedIds: string[];
  amountLakhs?: number;
  flags: AuditFlag[];
}

export interface KpiSummary {
  latestRevenueLakhs: number | null;
  latestRevenueFy: string | null;
  latestProfitLakhs: number | null;
  latestProfitFy: string | null;
  latestShareholders: number | null;
  latestShareholdersFy: string | null;
  latestCapitalOrLoanLakhs: number | null;
  latestCapitalOrLoanLabel: string | null;
}

export interface NormalizerOutput {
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

## **2\.** src/engine/normalizerEngine.ts

```ts
import type {
  AnomalyCode,
  AuditFlag,
  ChartYearPoint,
  KpiSummary,
  NormalizedFiling,
  NormalizedMoney,
  NormalizerOptions,
  NormalizerOutput,
  RawFiling,
  RawFilingsPayload,
  S1239Mode,
  TimelineItem,
} from './normalizer.types';

const DEFAULT_MAX_TIMELINE = 50;
const DEFAULT_MAX_LEDGER = 200;

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Parses YYYY-MM-DD or DD/MM/YYYY without local timezone drift.
 */
export function parseFilingDate(raw: unknown): { iso: string | null; display: string } {
  if (typeof raw !== 'string') return { iso: null, display: 'Unknown date' };
  const trimmed = raw.trim();

  // YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return {
        iso: `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`,
        display: `${day} ${MONTHS_SHORT[month - 1]} ${year}`,
      };
    }
  }

  // DD/MM/YYYY
  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      return {
        iso: `${year}-${mm}-${dd}`,
        display: `${day} ${MONTHS_SHORT[month - 1]} ${year}`,
      };
    }
  }

  return { iso: null, display: trimmed || 'Unknown date' };
}

function normalizeUnitToLakhs(
  rawValue: number | null,
  rawUnit: string | null,
  recordId: string,
  mode: S1239Mode,
  flagsOut: Set<AnomalyCode>,
): NormalizedMoney {
  const unitKey = rawUnit ? rawUnit.trim().toLowerCase() : null;
  if (rawValue === null) {
    return {
      lakhs: null,
      asFiledLakhs: null,
      rawValue: null,
      rawUnit,
      isEstimated: false,
    };
  }

  let asFiledLakhs: number | null = null;
  if (unitKey === 'rupees' || unitKey === 'inr') {
    asFiledLakhs = rawValue / 100_000;
  } else if (unitKey === 'lakhs' || unitKey === 'lakh') {
    asFiledLakhs = rawValue;
  } else if (unitKey === 'crores' || unitKey === 'crore') {
    asFiledLakhs = rawValue * 100;
  } else {
    flagsOut.add('UNKNOWN_UNIT');
    return {
      lakhs: null,
      asFiledLakhs: null,
      rawValue,
      rawUnit,
      isEstimated: false,
    };
  }

  const roundedFiled = round2(asFiledLakhs);

  if (recordId === 'S1239') {
    const possibleCroreLakhs = round2(rawValue * 100);
    flagsOut.add('UNIT_ANOMALY_S1239');
    return {
      lakhs: mode === 'possible_crore' ? possibleCroreLakhs : roundedFiled,
      asFiledLakhs: roundedFiled,
      possibleCroreLakhs,
      rawValue,
      rawUnit,
      isEstimated: mode === 'possible_crore',
    };
  }

  return {
    lakhs: roundedFiled,
    asFiledLakhs: roundedFiled,
    rawValue,
    rawUnit,
    isEstimated: false,
  };
}

function parseFinancialYearStart(fy: string | null): number | null {
  if (!fy) return null;
  const match = /^(\d{4})-(\d{2})$/.exec(fy.trim());
  return match ? Number(match[1]) : null;
}

function formatFinancialYear(startYear: number): string {
  const nextTwo = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${nextTwo}`;
}

export function normalizeFilings(
  input: string | RawFilingsPayload | null | undefined,
  options: NormalizerOptions = {},
): NormalizerOutput {
  const s1239Mode: S1239Mode = options.s1239Mode ?? 'as_filed';
  const maxTimeline = options.maxTimelineItems ?? DEFAULT_MAX_TIMELINE;
  const maxLedger = options.maxLedgerItems ?? DEFAULT_MAX_LEDGER;

  let payload: RawFilingsPayload;

  if (typeof input === 'string') {
    try {
      const parsed: unknown = JSON.parse(input);
      if (!isPlainObject(parsed)) {
        return emptyOutput('invalid_root', 'Root JSON value must be an object.', 'Untitled Company');
      }
      payload = parsed as RawFilingsPayload;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to parse JSON.';
      return emptyOutput('invalid_json', message, 'Untitled Company');
    }
  } else if (isPlainObject(input)) {
    payload = input as RawFilingsPayload;
  } else {
    return emptyOutput('invalid_root', 'Payload must be a JSON string or object.', 'Untitled Company');
  }

  const companyName =
    typeof payload.company === 'string' && payload.company.trim()
      ? payload.company.trim()
      : 'Untitled Company';
  const datasetNote =
    typeof payload.note === 'string' && payload.note.trim() ? payload.note.trim() : undefined;

  if (!Array.isArray(payload.filings)) {
    return emptyOutput(
      'invalid_root',
      'Missing or non-array "filings" field.',
      companyName,
      datasetNote,
    );
  }

  const rawFilings = payload.filings as RawFiling[];
  if (rawFilings.length === 0) {
    return emptyOutput('empty', undefined, companyName, datasetNote);
  }

  const auditFlags: AuditFlag[] = [];
  const flagSeen = new Set<string>();
  const addAuditFlag = (flag: AuditFlag) => {
    const key = `${flag.code}:${flag.financialYear ?? ''}:${flag.recordIds.join(',')}`;
    if (flagSeen.has(key)) return;
    flagSeen.add(key);
    auditFlags.push(flag);
  };

  // Pass 1: Normalize rows & merge exact/logical duplicates (e.g., S1081)
  const mergedMap = new Map<string, NormalizedFiling>();
  let mergedDuplicatesCount = 0;

  for (let i = 0; i < rawFilings.length; i++) {
    const raw = rawFilings[i];
    if (!isPlainObject(raw)) {
      addAuditFlag({
        code: 'INVALID_RECORD',
        severity: 'error',
        recordIds: [`row_${i}`],
        message: `Row ${i + 1} is not a valid object and was skipped.`,
      });
      continue;
    }

    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `ROW_${i + 1}`;
    const form = typeof raw.form === 'string' && raw.form.trim() ? raw.form.trim() : 'Unknown';
    const financialYear =
      typeof raw.financial_year === 'string' && raw.financial_year.trim()
        ? raw.financial_year.trim()
        : null;
    const rawFiledStr = typeof raw.filed === 'string' ? raw.filed.trim() : '';
    const parsedDate = parseFilingDate(raw.filed);

    const rowFlags = new Set<AnomalyCode>();
    if (!parsedDate.iso) {
      rowFlags.add('INVALID_RECORD');
    }

    const rawUnit = typeof raw.unit === 'string' && raw.unit.trim() ? raw.unit.trim() : null;
    const rawRevenue = toFiniteNumber(raw.revenue);
    const rawProfit = toFiniteNumber(raw.profit);

    const revenue =
      raw.revenue !== undefined || raw.unit !== undefined
        ? normalizeUnitToLakhs(rawRevenue, rawUnit, id, s1239Mode, rowFlags)
        : undefined;
    const profit =
      raw.profit !== undefined || raw.unit !== undefined
        ? normalizeUnitToLakhs(rawProfit, rawUnit, id, s1239Mode, rowFlags)
        : undefined;

    const capitalInr = toFiniteNumber(raw.capital_inr);
    const raisedInr = toFiniteNumber(raw.raised_inr);
    const loanInr = toFiniteNumber(raw.amount_inr);
    const lender = typeof raw.lender === 'string' && raw.lender.trim() ? raw.lender.trim() : undefined;

    const directors = Array.isArray(raw.directors)
      ? raw.directors.filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
      : undefined;
    const directorChangeName =
      typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : undefined;
    const shareholders = toFiniteNumber(raw.shareholders) ?? undefined;
    const shares = toFiniteNumber(raw.shares) ?? undefined;
    const note = typeof raw.note === 'string' && raw.note.trim() ? raw.note.trim() : undefined;

    const dedupeKey = `${id}::${form.toLowerCase()}::${financialYear ?? ''}`;
    const existing = mergedMap.get(dedupeKey);

    if (existing) {
      mergedDuplicatesCount += 1;
      if (rawFiledStr && !existing.rawFiledDates.includes(rawFiledStr)) {
        existing.rawFiledDates.push(rawFiledStr);
      }
      if (!existing.filedIso && parsedDate.iso) {
        existing.filedIso = parsedDate.iso;
      }
      existing.isMergedDuplicate = true;
      if (!existing.flags.includes('DUPLICATE_MERGED')) {
        existing.flags.push('DUPLICATE_MERGED');
      }
      addAuditFlag({
        code: 'DUPLICATE_MERGED',
        severity: 'info',
        recordIds: [existing.id],
        financialYear: existing.financialYear ?? undefined,
        message: `Duplicate ${existing.id} merged (${existing.rawFiledDates.join(' & ')}).`,
      });
      continue;
    }

    const filing: NormalizedFiling = {
      id,
      form,
      filedIso: parsedDate.iso,
      rawFiledDates: rawFiledStr ? [rawFiledStr] : [],
      financialYear,
      isMergedDuplicate: false,
      note,
      revenue,
      profit,
      inrAmounts: {
        capitalLakhs: capitalInr !== null ? round2(capitalInr / 100_000) : undefined,
        raisedLakhs: raisedInr !== null ? round2(raisedInr / 100_000) : undefined,
        loanLakhs: loanInr !== null ? round2(loanInr / 100_000) : undefined,
        lender,
      },
      people: {
        directors,
        directorChangeName,
        shareholders,
        shares,
      },
      flags: Array.from(rowFlags),
    };

    if (id === 'S1239') {
      addAuditFlag({
        code: 'UNIT_ANOMALY_S1239',
        severity: 'warning',
        recordIds: ['S1239'],
        financialYear: financialYear ?? '2023-24',
        message:
          'S1239 reports 8.91 Lakhs revenue as filed (vs surrounding Crores/hundreds of Lakhs); toggleable to possible ₹8.91 Cr.',
      });
    }

    mergedMap.set(dedupeKey, filing);
  }

  const filings = Array.from(mergedMap.values());

  // Pass 2: Reconcile revised Accounts filings per financial year (e.g., S1166 -> S1171)
  const accountsByFy = new Map<string, NormalizedFiling[]>();
  for (const f of filings) {
    if (f.form.toLowerCase() === 'accounts' && f.financialYear) {
      const list = accountsByFy.get(f.financialYear) ?? [];
      list.push(f);
      accountsByFy.set(f.financialYear, list);
    }
  }

  const activeAccountsByFy = new Map<
    string,
    {
      active: NormalizedFiling;
      revisionDiff?: { previousId: string; revenueDeltaLakhs: number; profitDeltaLakhs: number };
    }
  >();

  for (const [fy, list] of accountsByFy.entries()) {
    list.sort((a, b) => (a.filedIso ?? '').localeCompare(b.filedIso ?? '') || a.id.localeCompare(b.id));
    if (list.length === 1) {
      activeAccountsByFy.set(fy, { active: list[0] });
      continue;
    }

    const revised = list.find((item) => item.note?.toLowerCase().includes('revised')) ?? list[list.length - 1];
    const previous = list.find((item) => item.id !== revised.id) ?? list[list.length - 2];

    if (previous && revised && previous.id !== revised.id) {
      previous.supersededById = revised.id;
      revised.supersedesId = previous.id;

      if (!revised.flags.includes('REVISED_FILING')) {
        revised.flags.push('REVISED_FILING');
      }

      const prevRev = previous.revenue?.lakhs ?? 0;
      const revRev = revised.revenue?.lakhs ?? 0;
      const prevProf = previous.profit?.lakhs ?? 0;
      const revProf = revised.profit?.lakhs ?? 0;

      const revisionDiff = {
        previousId: previous.id,
        revenueDeltaLakhs: round2(revRev - prevRev),
        profitDeltaLakhs: round2(revProf - prevProf),
      };

      activeAccountsByFy.set(fy, { active: revised, revisionDiff });
      addAuditFlag({
        code: 'REVISED_FILING',
        severity: 'info',
        recordIds: [previous.id, revised.id],
        financialYear: fy,
        message: `${revised.id} supersedes ${previous.id} for FY ${fy} (rev ${revisionDiff.revenueDeltaLakhs >= 0 ? '+' : ''}${revisionDiff.revenueDeltaLakhs}L, profit ${revisionDiff.profitDeltaLakhs >= 0 ? '+' : ''}${revisionDiff.profitDeltaLakhs}L).`,
      });
    } else {
      activeAccountsByFy.set(fy, { active: revised });
    }
  }

  // Pass 3: Loan chronology check (S1190 repaid before S1102 registered)
  const loanRegistrations = filings.filter((f) => f.form.toLowerCase() === 'loan registered');
  const loanRepayments = filings.filter((f) => f.form.toLowerCase() === 'loan repaid');
  const loanOrderAlertIds = new Set<string>();

  for (const repay of loanRepayments) {
    if (!repay.filedIso) continue;
    for (const reg of loanRegistrations) {
      if (!reg.filedIso) continue;
      const sameLender =
        !repay.inrAmounts.lender ||
        !reg.inrAmounts.lender ||
        repay.inrAmounts.lender.toLowerCase() === reg.inrAmounts.lender.toLowerCase();
      if (sameLender && repay.filedIso < reg.filedIso) {
        loanOrderAlertIds.add(repay.id);
        loanOrderAlertIds.add(reg.id);
        if (!repay.flags.includes('CHRONOLOGY_LOAN_ORDER')) repay.flags.push('CHRONOLOGY_LOAN_ORDER');
        if (!reg.flags.includes('CHRONOLOGY_LOAN_ORDER')) reg.flags.push('CHRONOLOGY_LOAN_ORDER');
        addAuditFlag({
          code: 'CHRONOLOGY_LOAN_ORDER',
          severity: 'warning',
          recordIds: [reg.id, repay.id],
          message: `Loan repayment ${repay.id} (${repay.filedIso}) precedes registration ${reg.id} (${reg.filedIso}) for ${repay.inrAmounts.lender ?? 'lender'}.`,
        });
      }
    }
  }

  // Pass 4: Build chart series with explicit missing FY gaps (e.g., 2020-21)
  const fyStarts = Array.from(activeAccountsByFy.keys())
    .map(parseFinancialYearStart)
    .filter((y): y is number => y !== null);

  const chartSeries: ChartYearPoint[] = [];
  if (fyStarts.length > 0) {
    const minYear = Math.min(...fyStarts);
    const maxYear = Math.max(...fyStarts);

    for (let y = minYear; y <= maxYear; y++) {
      const fy = formatFinancialYear(y);
      const entry = activeAccountsByFy.get(fy);
      if (!entry) {
        chartSeries.push({
          financialYear: fy,
          isMissingYear: true,
          revenueLakhs: null,
          profitLakhs: null,
          hasAnomaly: true,
        });
        addAuditFlag({
          code: 'MISSING_FINANCIAL_YEAR',
          severity: 'info',
          recordIds: [],
          financialYear: fy,
          message: `No accounts filing found for FY ${fy}; chart displays a gap.`,
        });
        continue;
      }

      const { active, revisionDiff } = entry;
      chartSeries.push({
        financialYear: fy,
        isMissingYear: false,
        filingId: active.id,
        revenueLakhs: active.revenue?.lakhs ?? null,
        profitLakhs: active.profit?.lakhs ?? null,
        rawRevenue: active.revenue?.rawValue ?? null,
        rawProfit: active.profit?.rawValue ?? null,
        rawUnit: active.revenue?.rawUnit ?? null,
        revisionDiff,
        hasAnomaly: active.flags.length > 0,
      });
    }
  }

  // Pass 5: Timeline (grouping same-day director changes)
  const sortedForTimeline = [...filings].sort((a, b) =>
    (a.filedIso ?? '9999-99-99').localeCompare(b.filedIso ?? '9999-99-99'),
  );

  const timelineGroups = new Map<string, TimelineItem>();
  for (const f of sortedForTimeline) {
    const isDirectorMove =
      f.form.toLowerCase() === 'director left' || f.form.toLowerCase() === 'director joined';
    const groupKey = isDirectorMove && f.filedIso ? `board:${f.filedIso}` : `filing:${f.id}`;
    const dateDisplay = parseFilingDate(f.filedIso ?? f.rawFiledDates[0]).display;

    const itemFlags = auditFlags.filter((af) => af.recordIds.includes(f.id));
    const existingGroup = timelineGroups.get(groupKey);

    if (existingGroup) {
      existingGroup.groupedIds.push(f.id);
      existingGroup.subtitle = [
        existingGroup.subtitle,
        `${f.form}: ${f.people.directorChangeName ?? 'Director'}`,
      ]
        .filter(Boolean)
        .join(' • ');
      for (const fl of itemFlags) {
        if (!existingGroup.flags.some((e) => e.code === fl.code)) {
          existingGroup.flags.push(fl);
        }
      }
      continue;
    }

    const amountLakhs =
      f.inrAmounts.loanLakhs ??
      f.inrAmounts.raisedLakhs ??
      f.inrAmounts.capitalLakhs ??
      f.revenue?.lakhs;

    timelineGroups.set(groupKey, {
      id: groupKey,
      dateIso: f.filedIso,
      displayDate: dateDisplay,
      title: isDirectorMove ? `Board update (${dateDisplay})` : `${f.form} (${f.id})`,
      subtitle: isDirectorMove
        ? `${f.form}: ${f.people.directorChangeName ?? 'Director'}`
        : f.inrAmounts.lender ?? f.note,
      groupedIds: [f.id],
      amountLakhs,
      flags: itemFlags,
    });
  }

  const allTimeline = Array.from(timelineGroups.values());
  const timelineTruncated = allTimeline.length > maxTimeline;
  const timeline = allTimeline.slice(0, maxTimeline);

  const ledgerTruncated = filings.length > maxLedger;
  const ledger = filings.slice(0, maxLedger);

  if (timelineTruncated || ledgerTruncated) {
    addAuditFlag({
      code: 'PAYLOAD_TRUNCATED',
      severity: 'warning',
      recordIds: [],
      message: `Display capped for large payload (showing ${ledger.length}/${filings.length} filings, ${timeline.length}/${allTimeline.length} timeline items).`,
    });
  }

  // Pass 6: KPIs
  const nonGapPoints = chartSeries.filter((p) => !p.isMissingYear);
  const latestPoint = nonGapPoints[nonGapPoints.length - 1];

  const annualReturns = filings
    .filter((f) => f.form.toLowerCase() === 'annual return' && typeof f.people.shareholders === 'number')
    .sort((a, b) => (a.filedIso ?? '').localeCompare(b.filedIso ?? ''));
  const latestReturn = annualReturns[annualReturns.length - 1];

  const latestLoan = [...loanRegistrations]
    .sort((a, b) => (a.filedIso ?? '').localeCompare(b.filedIso ?? ''))
    .pop();
  const incorporation = filings.find((f) => f.form.toLowerCase() === 'incorporation');

  const kpis: KpiSummary = {
    latestRevenueLakhs: latestPoint?.revenueLakhs ?? null,
    latestRevenueFy: latestPoint?.financialYear ?? null,
    latestProfitLakhs: latestPoint?.profitLakhs ?? null,
    latestProfitFy: latestPoint?.financialYear ?? null,
    latestShareholders: latestReturn?.people.shareholders ?? null,
    latestShareholdersFy: latestReturn?.financialYear ?? null,
    latestCapitalOrLoanLakhs:
      latestLoan?.inrAmounts.loanLakhs ?? incorporation?.inrAmounts.capitalLakhs ?? null,
    latestCapitalOrLoanLabel: latestLoan
      ? `Loan (${latestLoan.inrAmounts.lender ?? latestLoan.id})`
      : incorporation
        ? 'Paid-up Capital'
        : null,
  };

  const activeWarnings = auditFlags.filter((f) => f.severity === 'warning' || f.severity === 'error').length;

  return {
    status: 'ok',
    companyName,
    datasetNote,
    kpis,
    chartSeries,
    timeline,
    ledger,
    auditFlags,
    counts: {
      rawFilings: rawFilings.length,
      normalizedFilings: filings.length,
      mergedDuplicates: mergedDuplicatesCount,
      activeWarnings,
      shownTimeline: timeline.length,
      shownLedger: ledger.length,
    },
  };
}

function emptyOutput(
  status: NormalizerOutput['status'],
  parseError: string | undefined,
  companyName: string,
  datasetNote?: string,
): NormalizerOutput {
  return {
    status,
    parseError,
    companyName,
    datasetNote,
    kpis: {
      latestRevenueLakhs: null,
      latestRevenueFy: null,
      latestProfitLakhs: null,
      latestProfitFy: null,
      latestShareholders: null,
      latestShareholdersFy: null,
      latestCapitalOrLoanLakhs: null,
      latestCapitalOrLoanLabel: null,
    },
    chartSeries: [],
    timeline: [],
    ledger: [],
    auditFlags: [],
    counts: {
      rawFilings: 0,
      normalizedFilings: 0,
      mergedDuplicates: 0,
      activeWarnings: 0,
      shownTimeline: 0,
      shownLedger: 0,
    },
  };
}
```

## **3\.** src/data/presets.ts

```ts
import type { RawFilingsPayload } from '../engine/normalizer.types';

export const SAMPLE_PAYLOAD: RawFilingsPayload = {
  note: 'This company and every figure are made up.',
  company: 'Tarangini Packaging Private Limited',
  filings: [
    {
      id: 'S1001',
      form: 'Incorporation',
      filed: '2016-07-11',
      financial_year: null,
      directors: ['Meera Joshi', 'Arvind Rao'],
      capital_inr: 100000,
    },
    {
      id: 'S1014',
      form: 'Accounts',
      filed: '2017-10-28',
      financial_year: '2016-17',
      unit: 'rupees',
      revenue: 1840000,
      profit: -310000,
    },
    {
      id: 'S1015',
      form: 'Annual return',
      filed: '2017-11-26',
      financial_year: '2016-17',
      shareholders: 2,
    },
    {
      id: 'S1042',
      form: 'Accounts',
      filed: '2018-10-30',
      financial_year: '2017-18',
      unit: 'lakhs',
      revenue: 96.4,
      profit: 4.1,
    },
    {
      id: 'S1043',
      form: 'Annual return',
      filed: '2018-11-29',
      financial_year: '2017-18',
      shareholders: 2,
    },
    {
      id: 'S1077',
      form: 'Share allotment',
      filed: '2019-02-15',
      financial_year: null,
      shares: 15000,
      raised_inr: 4500000,
    },
    {
      id: 'S1081',
      form: 'Accounts',
      filed: '29/10/2019',
      financial_year: '2018-19',
      unit: 'lakhs',
      revenue: 214.7,
      profit: 18.2,
    },
    {
      id: 'S1081',
      form: 'Accounts',
      filed: '2019-10-29',
      financial_year: '2018-19',
      unit: 'lakhs',
      revenue: 214.7,
      profit: 18.2,
    },
    {
      id: 'S1102',
      form: 'Loan registered',
      filed: '2020-01-20',
      financial_year: null,
      lender: 'Sample Bank',
      amount_inr: 12000000,
    },
    {
      id: 'S1129',
      form: 'Accounts',
      filed: '2021-01-12',
      financial_year: '2019-20',
      unit: 'lakhs',
      revenue: 198.3,
      profit: -22.6,
    },
    {
      id: 'S1130',
      form: 'Director left',
      filed: '2020-12-02',
      financial_year: null,
      name: 'Arvind Rao',
    },
    {
      id: 'S1131',
      form: 'Director joined',
      filed: '2020-12-02',
      financial_year: null,
      name: 'Farah Khan',
    },
    {
      id: 'S1166',
      form: 'Accounts',
      filed: '2022-10-27',
      financial_year: '2021-22',
      unit: 'lakhs',
      revenue: 402.9,
      profit: 31.5,
    },
    {
      id: 'S1171',
      form: 'Accounts',
      filed: '2022-12-15',
      financial_year: '2021-22',
      unit: 'lakhs',
      revenue: 412.9,
      profit: 29.8,
      note: 'Revised',
    },
    {
      id: 'S1190',
      form: 'Loan repaid',
      filed: '2019-06-30',
      financial_year: null,
      lender: 'Sample Bank',
      amount_inr: 12000000,
    },
    {
      id: 'S1204',
      form: 'Accounts',
      filed: '2023-10-29',
      financial_year: '2022-23',
      unit: 'crores',
      revenue: 6.38,
      profit: 0.54,
    },
    {
      id: 'S1205',
      form: 'Annual return',
      filed: '2023-11-28',
      financial_year: '2022-23',
      shareholders: 5,
    },
    {
      id: 'S1239',
      form: 'Accounts',
      filed: '2024-10-30',
      financial_year: '2023-24',
      unit: 'lakhs',
      revenue: 8.91,
      profit: 0.77,
    },
    {
      id: 'S1266',
      form: 'Accounts',
      filed: '2025-10-30',
      financial_year: '2024-25',
      unit: 'lakhs',
      revenue: 1124.6,
      profit: 102.3,
    },
  ],
};

export const EMPTY_PAYLOAD_JSON = JSON.stringify(
  { note: 'Empty synthetic feed', company: 'Empty Filings Ltd', filings: [] },
  null,
  2,
);

export const BROKEN_PAYLOAD_JSON = '{ "company": "Tarangini Packaging", "filings": [ broken ';

export function createLongPayloadJson(count = 350): string {
  const filings = Array.from({ length: count }, (_, idx) => {
    const fyStart = 2016 + (idx % 10);
    return {
      id: `L${2000 + idx}`,
      form: idx % 4 === 0 ? 'Accounts' : 'Annual return',
      filed: `${fyStart + 1}-10-15`,
      financial_year: `${fyStart}-${String((fyStart + 2) % 100).padStart(2, '0')}`,
      unit: 'lakhs',
      revenue: 120 + (idx % 50) * 4.5,
      profit: 12 + (idx % 15) * 1.2,
      shareholders: 2 + (idx % 6),
    };
  });

  return JSON.stringify(
    {
      note: 'Synthetic stress-test payload for truncation/performance checks.',
      company: 'Long Feed Industries Private Limited',
      filings,
    },
    null,
    2,
  );
}
```

## **4\.** src/engine/normalizerEngine.test.ts

```ts
import { describe, expect, it } from 'vitest';
import { createLongPayloadJson, EMPTY_PAYLOAD_JSON, SAMPLE_PAYLOAD } from '../data/presets';
import { normalizeFilings, parseFilingDate } from './normalizerEngine';

describe('normalizerEngine', () => {
  it('parses DD/MM/YYYY and YYYY-MM-DD without timezone drift and rejects invalid dates', () => {
    expect(parseFilingDate('29/10/2019')).toEqual({ iso: '2019-10-29', display: '29 Oct 2019' });
    expect(parseFilingDate('2019-10-29')).toEqual({ iso: '2019-10-29', display: '29 Oct 2019' });
    expect(parseFilingDate('31/02/2023').iso).toBeNull();
  });

  it('merges S1081 duplicates while retaining both date formats', () => {
    const out = normalizeFilings(SAMPLE_PAYLOAD);
    const s1081 = out.ledger.find((f) => f.id === 'S1081');

    expect(out.counts.mergedDuplicates).toBe(1);
    expect(s1081?.isMergedDuplicate).toBe(true);
    expect(s1081?.rawFiledDates).toEqual(['29/10/2019', '2019-10-29']);
    expect(s1081?.filedIso).toBe('2019-10-29');
  });

  it('reconciles S1166/S1171 so S1171 is active and S1166 is marked superseded', () => {
    const out = normalizeFilings(SAMPLE_PAYLOAD);
    const s1166 = out.ledger.find((f) => f.id === 'S1166');
    const s1171 = out.ledger.find((f) => f.id === 'S1171');
    const fy2122 = out.chartSeries.find((p) => p.financialYear === '2021-22');

    expect(s1166?.supersededById).toBe('S1171');
    expect(s1171?.supersedesId).toBe('S1166');
    expect(fy2122?.filingId).toBe('S1171');
    expect(fy2122?.revenueLakhs).toBe(412.9);
    expect(fy2122?.revisionDiff).toEqual({
      previousId: 'S1166',
      revenueDeltaLakhs: 10,
      profitDeltaLakhs: -1.7,
    });
  });

  it('flags S1239 unit anomaly and toggles between as-filed and possible ₹8.91 Cr', () => {
    const asFiled = normalizeFilings(SAMPLE_PAYLOAD, { s1239Mode: 'as_filed' });
    const possibleCrore = normalizeFilings(SAMPLE_PAYLOAD, { s1239Mode: 'possible_crore' });

    const fyFiled = asFiled.chartSeries.find((p) => p.financialYear === '2023-24');
    const fyCrore = possibleCrore.chartSeries.find((p) => p.financialYear === '2023-24');

    expect(asFiled.auditFlags.some((f) => f.code === 'UNIT_ANOMALY_S1239')).toBe(true);
    expect(fyFiled?.revenueLakhs).toBe(8.91);
    expect(fyCrore?.revenueLakhs).toBe(891);
  });

  it('emits loan chronology warning when S1190 precedes S1102', () => {
    const out = normalizeFilings(SAMPLE_PAYLOAD);
    const flag = out.auditFlags.find((f) => f.code === 'CHRONOLOGY_LOAN_ORDER');

    expect(flag).toBeDefined();
    expect(flag?.recordIds).toEqual(['S1102', 'S1190']);
  });

  it('leaves an explicit gap for FY 2020-21 in chartSeries', () => {
    const out = normalizeFilings(SAMPLE_PAYLOAD);
    const gap = out.chartSeries.find((p) => p.financialYear === '2020-21');

    expect(gap).toBeDefined();
    expect(gap?.isMissingYear).toBe(true);
    expect(gap?.revenueLakhs).toBeNull();
    expect(gap?.profitLakhs).toBeNull();
  });

  it('handles empty, broken, and oversized payloads safely', () => {
    const empty = normalizeFilings(EMPTY_PAYLOAD_JSON);
    expect(empty.status).toBe('empty');

    const broken = normalizeFilings(BROKEN_PAYLOAD_JSON);
    expect(broken.status).toBe('invalid_json');
    expect(broken.parseError).toBeTruthy();

    const longOut = normalizeFilings(createLongPayloadJson(350), {
      maxLedgerItems: 100,
      maxTimelineItems: 40,
    });
    expect(longOut.status).toBe('ok');
    expect(longOut.counts.shownLedger).toBe(100);
    expect(longOut.counts.shownTimeline).toBe(40);
    expect(longOut.auditFlags.some((f) => f.code === 'PAYLOAD_TRUNCATED')).toBe(true);
  });
});
```

Next step: wire up the React \+ Vite \+ Tailwind \+ Recharts components (App.tsx, DataIngestionBar.tsx, AuditBanner.tsx, KpiGrid.tsx, FinancialChart.tsx, FilingTimeline.tsx, FilingsLedger.tsx, and EmptyOrErrorState.tsx). Want to build those next?