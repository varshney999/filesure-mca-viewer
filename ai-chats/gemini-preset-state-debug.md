In the App.tsx \+ DataIngestionBar.tsx wiring from the last turn, switching from **Broken JSON** to **Sample** *should* clear the error and update the textarea in one render because both textarea (value={rawJson}) and AuditBanner (output.status / output.parseError) are derived from the same rawJson state.  
If yours is still getting stuck, it is almost always one of these state-flow bugs in your local copy:

1. **A second/copied error or parseError state that isn't reset on preset switch**  
   * *Symptom:* rawJson updates, output.status becomes 'ok', but the banner still shows the old error.  
   * *Fix:* Delete any separate useState for JSON errors and read output.status / output.parseError directly from normalizeFilings(...).  
2. **A local draft state inside DataIngestionBar (or defaultValue instead of value)**  
   * *Symptom:* The banner clears, or activePreset highlights Sample, but the \<textarea\> still displays the broken JSON.  
   * *Fix:* Make sure the \<textarea\> uses value={rawJson} (not defaultValue) and doesn't copy rawJson into an unsynced local buffer.  
3. **A guard or useEffect syncing in the wrong direction**  
   * *Symptom:* Clicking **Sample** updates activePreset (or doesn't) while an effect overwrites rawJson back to the previous string, or an early if (activePreset \=== preset) return blocks recovery after a custom edit.  
   * *Fix:* Keep applyPreset writing rawJson directly—don't mirror rawJson and activePreset in separate useEffect hooks.  
4. **Stale useMemo / useCallback dependencies around rawJson**  
   * *Symptom:* setRawJson runs, but output still reflects the previous parse result.  
   * *Fix:* Ensure useMemo(() \=\> normalizeFilings(rawJson, { s1239Mode }), \[rawJson, s1239Mode\]) depends on the state variable rawJson itself, not a ref or outer snapshot.  
5. **File-upload fileError left behind**  
   * *Symptom:* A smaller red fileError message stays visible under the bar after switching presets.  
   * *Fix:* Clear fileError inside applyPreset (already there in the snippet above, easy to miss if refactored).

### **30-Second Check**

Log or inspect two things right after clicking **Sample**: rawJson.slice(0, 40\) in DataIngestionBar and output.status in App. Whichever one stays 'broken' / 'invalid\_json' tells you whether the break is in the **setter/editor binding** or the **memoized normalizer input**.