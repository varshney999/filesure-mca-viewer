Rules locked. Here is the simplest mobile-first, responsive single-page layout and component breakdown for the FileSure MCA filings viewer—no code.

## **1\. Single-Page Layout (Mobile → Desktop)**

A single vertical stack on mobile (1 column, generous tap targets, horizontal scroll only on the filings table if needed) that expands into a clean 12-column bento/grid on desktop without adding extra routes or modals:

> 1. **Top Utility & Input Bar**  
   * Company header (Tarangini Packaging Private Limited, mock-data disclaimer pill, audit count badge).  
   * Collapsible or compact **JSON Input Drawer/Strip**: paste/upload JSON \+ one-click test presets (Sample, Empty, Broken, Long).  
> 2. **Audit Alert Strip (Conditional)**  
   * Concise banner summarizing active data flags (S1239 unit anomaly, S1081 merged duplicate, S1166/S1171 revision, S1190/S1102 date order, missing FY 2020-21) with anchor jumps to the affected section.  
> 3. **KPI Row (2×2 grid on mobile → 4 across on desktop)**  
   * Latest Revenue (₹ Lakhs, normalized), Latest Profit/Loss (₹ Lakhs, normalized), Active Shareholders (with missing-years note), Capital / Charge Snapshot (₹ Lakhs, normalized).  
   * Every card shows a subtle sub-label for the FY/filing source and original unit on hover/tap.  
> 4. **Revenue & Profit Chart Card**  
   * Header controls: unit-anomaly toggle (As filed vs Possible ₹8.91 Cr for S1239) \+ legend noting normalized ₹ Lakhs and **missing FY 2020-21 gap**.  
   * Primary bar/line chart (mobile-height capped, responsive tooltip showing raw filed unit \+ S1171 vs S1166 revision diff).  
> 5. **Story Timeline \+ Filings Ledger (1 column on mobile → 2 columns on desktop: \~5 cols timeline, \~7 cols ledger)**  
   * **Timeline:** Chronological feed of incorporation, board shifts (2020-12-02 grouped), share allotments, loans (with the S1190/S1102 repayment-before-registration warning pinned to the loan pair), and FY revisions.  
   * **Filings Ledger:** Search/form filter chips \+ compact table/cards showing id, normalized ₹ Lakhs, original unit, S1081 dual-date badge (29/10/2019 & 2019-10-29), and expandable row details.

## **2\. Component Breakdown**

| Component | Responsibility | Locked Rules & Edge Cases Handled |
| :---- | :---- | :---- |
| DataIngestionBar | JSON paste, file upload, preset triggers, parse error banner | Catches malformed JSON, non-object roots, and huge payloads (shows truncation/cap notice). |
| NormalizerEngine (pure module) | Validates, deduplicates, reconciles revisions, converts units | Merges S1081 (retaining both dates); selects S1171 over S1166 \+ stores diff; normalizes rupees/lakhs/crores to ₹ Lakhs; flags S1190/S1102 chronology; preserves null FYs. |
| AuditBanner | Surfaces high-signal data warnings & jump links | Hidden when clean; surfaces amber S1239 warning and active anomaly counts. |
| KpiGrid | 4 summary cards with hover/tap provenance | Displays normalized ₹ Lakhs; reveals original unit & revision/gap caveats on focus/hover. |
| FinancialChart | Responsive revenue/profit series with gap handling | Leaves FY 2020-21 disconnected; switches S1239 between As filed (8.91L) and Possible ₹8.91 Cr (891L); shows S1166 diff in tooltip. |
| FilingTimeline | Vertical story feed for non-FY & milestone events | Flags repayment-before-registration on S1190/S1102; groups same-day director changes; caps or paginates long lists. |
| FilingsLedger | Filterable table (desktop) / stacked cards (mobile) | Renders S1081 merged badge with both dates, Revised pill on S1171, raw unit tooltips, and safe text clamping. |
| EmptyOrErrorState | Fallback view for \[\], missing company, or fatal parse errors | Keeps page chrome intact and lets users immediately load a preset or re-upload. |

## **3\. Quick Review Check**

* **Mobile clarity:** Charts, KPIs, and timeline stay readable at 360px–390px with no side-by-side table squeezing.  
* **CA/owner trust:** Normalization is reversible in tooltips/toggles, and every reconciliation (S1081, S1166/S1171, S1239, S1190/S1102) is visible without digging.

Ready whenever you want—which stack do you want to build this in (e.g., plain HTML/JS, React \+ Vite, or Next.js)?