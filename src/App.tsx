import { useMemo, useState } from 'react';
import { AuditBanner } from './components/AuditBanner';
import { DataIngestionBar } from './components/DataIngestionBar';
import { FilingTimeline } from './components/FilingTimeline';
import { FinancialChart } from './components/FinancialChart';
import { FilingsLedger } from './components/FilingsLedger';
import { KpiGrid } from './components/KpiGrid';
import { SAMPLE_PAYLOAD } from './data/presets';
import type { S1239Mode } from './engine/normalizer.types';
import { normalizeFilings } from './engine/normalizerEngine';

export function App() {
  const [rawJson, setRawJson] = useState<string>(() => JSON.stringify(SAMPLE_PAYLOAD, null, 2));
  const [activePreset, setActivePreset] = useState<'sample' | 'empty' | 'broken' | 'long' | 'custom'>(
    'sample',
  );
  const [s1239Mode, setS1239Mode] = useState<S1239Mode>('as_filed');

  const output = useMemo(
    () => normalizeFilings(rawJson, { s1239Mode }),
    [rawJson, s1239Mode],
  );

  const hasS1239Anomaly = output.auditFlags.some((f) => f.code === 'UNIT_ANOMALY_S1239');

  const jumpToSection = (sectionId: 'chart' | 'timeline' | 'ledger') => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6">
        <DataIngestionBar
          rawJson={rawJson}
          onRawJsonChange={setRawJson}
          activePreset={activePreset}
          onActivePresetChange={setActivePreset}
        />

        <AuditBanner
          output={output}
          s1239Mode={s1239Mode}
          onS1239ModeChange={setS1239Mode}
          onJumpToSection={jumpToSection}
        />

        {output.status === 'ok' && (
          <>
            <KpiGrid
              kpis={output.kpis}
              s1239Mode={s1239Mode}
              hasS1239Anomaly={hasS1239Anomaly}
            />

            <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <FinancialChart
                  series={output.chartSeries}
                  s1239Mode={s1239Mode}
                  onS1239ModeChange={setS1239Mode}
                />
              </div>
              <div className="lg:col-span-5">
                <FilingTimeline
                  items={output.timeline}
                  ledger={output.ledger}
                  totalCount={output.counts.normalizedFilings}
                />
              </div>
            </div>

            <FilingsLedger
              filings={output.ledger}
              totalNormalizedCount={output.counts.normalizedFilings}
              rawCount={output.counts.rawFilings}
            />
          </>
        )}
      </main>
    </div>
  );
}

export default App;
