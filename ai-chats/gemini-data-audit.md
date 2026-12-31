Here is a thorough data audit of filings.json for **Tarangini Packaging Private Limited** before we touch any code.

## **1\. Quick Summary & Schema Overview**

* **Entity:** Tarangini Packaging Private Limited (19 filing records, IDs S1001–S1266, explicitly marked as mock/synthetic data)  
* **Filing dates covered:** 2016-07-11 through 2025-10-30 (note: one repayment date sits out-of-order in 2019-06-30)  
* **Financial years covered:** 2016-17, 2017-18, 2018-19, 2019-20, 2021-22, 2022-23, 2023-24, 2024-25  
* **Form types present:** Incorporation, Accounts, Annual return, Share allotment, Loan registered, Director left, Director joined, Loan repaid  
* **Fields observed across records:**  
  * Common: id, form, filed, financial\_year (often null for non-FY events)  
  * Form-specific: directors, capital\_inr, unit, revenue, profit, shareholders, shares, raised\_inr, lender, amount\_inr, name, note

## **2\. Data Issues, What's Wrong, and How to Surface Them**

| \# | Record(s) / FY | What's Wrong | How to Handle & Explain on the Page |
| :---- | :---- | :---- | :---- |
| 1 | S1081 (duplicate, FY 2018-19) | Exact duplicate entry appears twice; the first uses 29/10/2019 (DD/MM/YYYY) and the second uses 2019-10-29 (ISO) | Deduplicate by (id, form, financial\_year, normalized\_date, revenue, profit) before charting so revenue isn't double-counted. Show a subtle badge: *"Duplicate filing record merged (filed 29 Oct 2019)."* |
| 2 | S1166 & S1171 (FY 2021-22) | Two Accounts filings for the same FY: S1166 (rev 402.9L, profit 31.5L) and S1171 (note: "Revised", rev 412.9L, profit 29.8L) | Not an error—treat S1171 as the active figure for charts/KPIs, and display a *"Revised filing"* callout linking/comparing both versions so a CA sees the 10.0L revenue bump and 1.7L profit dip. |
| 3 | Mixed monetary units (S1014, S1042–S1266) | revenue and profit mix rupees (S1014), lakhs (most rows), and crores (S1204: 6.38, 0.54). Separate fields use \*\_inr (capital\_inr, raised\_inr, amount\_inr) | Normalize everything internally to INR (or display-consistent lakhs/crores) using a single unit helper. Show the original filed unit in tooltips/tables and include a clear legend (*"All charts normalized to ₹ Lakhs"*). |
| 4 | S1239 (FY 2023-24) | Marked "unit": "lakhs" with revenue: 8.91, profit: 0.77—right between 6.38 crores (638L) in FY 2022-23 and 1124.6L in FY 2024-25. Likely a crores-vs-lakhs unit typo (891L?) | Flag with a amber warning: *"Unverified unit anomaly—check against MCA AOC-4."* Do **not** silently rewrite it to 891L; optionally show a toggle or dashed line for *"As filed"* vs *"Possible ₹8.91 Cr interpretation."* |
| 5 | S1190 vs S1102 | Loan repaid (₹1,20,00,000, 2019-06-30) is dated **before** Loan registered (₹1,20,00,000, 2020-01-20) with Sample Bank | Surface a timeline/chronology alert: *"Repayment date precedes registration date—verify charge satisfaction/modification filing."* |
| 6 | FY 2020-21 | No Accounts or Annual return filing appears for 2020-21, and S1129 (2019-20 accounts) was filed late on 2021-01-12 | Render a visible gap on the FY axis (never connect across missing years as if zero) with a note: *"No FY 2020-21 accounts in dataset."* |
| 7 | S1130 & S1131 | Both director changes share 2020-12-02 (Arvind Rao out, Farah Khan in), and board size isn't explicitly restated afterward | Group into a single *"Board transition (2 Dec 2020)"* event and note that current director count is inferred (2 \- 1 \+ 1 \= 2), not directly verified from the latest filing. |
| 8 | S1014 (-310000) & S1129 (-22.6) | Negative profits (losses) in FY 2016-17 and FY 2019-20 | Valid accounting data, not corruptions. Keep negative bars/values distinct and label them clearly as net losses. |
| 9 | financial\_year: null | Expected on non-FY events (Incorporation, Share allotment, Loan \*, Director \*) | Map them to the timeline by filed date; only show "N/A" in FY columns if the UI expects a string. |
| 10 | S1205 | shareholders jumps from 2 (FY 2017-18) to 5 (FY 2022-23) with no intermediate Annual return or allotment rows in between | Add a brief note on the shareholding summary that intermediate filings aren't present in the feed. |

## **3\. Edge Cases for Empty, Broken, or Oversized Inputs**

* **Empty / missing data:** Handle null root, missing company, empty filings: \[\], or non-array filings with a clean empty state (and still render note if present).  
* **Malformed JSON / wrong types:** Wrap parsing in try/catch; coerce or guard non-numeric revenue/profit/amount\_inr (NaN, strings, Infinity) and unparseable dates so one bad row doesn't crash the whole page.  
* **Unknown unit values:** Fall back to raw display \+ "Unit unknown" badge instead of silently multiplying by 1\.  
* **Super-long payloads:**  
  * *Text:* Clamp long company names, notes, or lender strings with CSS truncation \+ expand toggle; escape HTML to prevent XSS.  
  * *Lists:* Cap initial timeline/table rows (e.g., show top/recent \+ "Show all N filings" or pagination) and aggregate dense multi-year series so mobile layout stays fast and scrollable without horizontal overflow.

Would you like to adjust any of those anomaly treatments (especially how we treat the S1239 FY 2023-24 unit discrepancy) before we plan the mobile layout?