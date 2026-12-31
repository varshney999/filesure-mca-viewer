In your current App.tsx \+ FilingsLedger.tsx setup, typing in the search box does **not** re-run normalizeFilings (because query lives inside FilingsLedger), so the sluggishness comes from **DOM/render work inside FilingsLedger and App on every keystroke**, plus a subtle **JSON-editor overhead** if the editor is open.

## **1\. Where the Bottlenecks Are**

1. **Duplicate DOM trees for mobile and desktop (FilingsLedger.tsx)**  
   * Every filtered row renders **both** a mobile \<li\> card (with multiple nested divs and badges) **and** a desktop \<tr\> (with 7 cells), only hiding one via md:hidden / hidden md:block. At 200–360 rows, that is 400–720 complex React nodes mounted on every keystroke.  
2. **Un-indexed string allocation inside filtered**  
   * Every change to query rebuilds a fresh array of strings (\[f.id, f.form, ...f.flags\].join(' ').toLowerCase()) for every row instead of searching a precomputed lowercase index.  
3. **Keystroke-coupled App re-renders & giant \<textarea\>**  
   * If Paste / Edit JSON is expanded while using the 360-filing preset (createLongPayloadJson(360) is a multi-hundred-KB pretty-printed string), any parent/layout churn alongside a huge controlled \<textarea\> can stall typing. Also, FinancialChart and FilingTimeline aren't memoized if App re-renders for unrelated state.  
4. **Row-level Intl.NumberFormat / badge work**  
   * Calling formatMoneyCell and flagLabel repeatedly per row adds avoidable allocation pressure during fast typing.

## **2\. How to Keep Typing Snappy (Ordered by Impact)**

1. **Debounce the search filter (100–150 ms) while keeping the \<input\> controlled**  
   * Keep query for instant input feedback, and filter against deferredQuery (via React useDeferredValue(query) or a short debounced value) so React can keep the caret responsive.  
   * *Verify:* Type "L20" quickly in the 360+ preset; the input updates immediately while the list settles without dropped characters.  
2. **Precompute a searchText index per filing (outside the keystroke loop)**  
   * Map filings once into { filing, searchText } in a useMemo keyed only on filings, so query changes only run .includes().  
   * *Verify:* Confirm filtered matches the same rows for IDs, FYs, lenders, and flags.  
3. **Render only the active viewport layout (or virtualize / paginate)**  
   * Either track a simple isDesktop match (or window.matchMedia('(min-width: 768px)')) so only mobile cards *or* desktop rows mount, **and** default the ledger to a smaller page size (e.g., 50 rows with "Show all" / "Load more"), or use @tanstack/react-virtual for large feeds.  
   * *Verify:* Inspect DOM node count in DevTools Elements—it should drop by roughly half (or to \~50 rows) on the 360+ preset.  
4. **Memoize sibling sections in App.tsx and keep the JSON editor lazy**  
   * Wrap FinancialChart and FilingTimeline in React.memo (or keep rawJson updates isolated from ledger filtering), and avoid mounting the huge pretty-printed \<textarea\> until the user expands it (or show a char-count guard on huge strings).  
   * *Verify:* Open React Profiler during a 5-character search; FinancialChart and FilingTimeline should show zero re-renders.