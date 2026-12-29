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
