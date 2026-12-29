import { describe, expect, it } from 'vitest';
import {
  BROKEN_PAYLOAD_JSON,
  createLongPayloadJson,
  EMPTY_PAYLOAD_JSON,
  SAMPLE_PAYLOAD,
} from '../data/presets';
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

  it('inserts an explicit gap for FY 2020-21', () => {
    const out = normalizeFilings(SAMPLE_PAYLOAD);
    const fy2021 = out.chartSeries.find((p) => p.financialYear === '2020-21');

    expect(fy2021?.isMissingYear).toBe(true);
    expect(fy2021?.revenueLakhs).toBeNull();
    expect(
      out.auditFlags.some(
        (f) => f.code === 'MISSING_FINANCIAL_YEAR' && f.financialYear === '2020-21',
      ),
    ).toBe(true);
  });

  it('handles empty, broken, and oversized payloads safely', () => {
    const emptyOut = normalizeFilings(EMPTY_PAYLOAD_JSON);
    expect(emptyOut.status).toBe('empty');

    const brokenOut = normalizeFilings(BROKEN_PAYLOAD_JSON);
    expect(brokenOut.status).toBe('invalid_json');

    const longOut = normalizeFilings(createLongPayloadJson(350), {
      maxTimelineItems: 50,
      maxLedgerItems: 200,
    });
    expect(longOut.status).toBe('ok');
    expect(longOut.counts.shownLedger).toBe(200);
    expect(longOut.counts.shownTimeline).toBe(50);
    expect(longOut.auditFlags.some((f) => f.code === 'PAYLOAD_TRUNCATED')).toBe(true);
  });
});
