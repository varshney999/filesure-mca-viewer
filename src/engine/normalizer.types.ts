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
