import { useRef, useState } from 'react';
import {
  BROKEN_PAYLOAD_JSON,
  createLongPayloadJson,
  EMPTY_PAYLOAD_JSON,
  SAMPLE_PAYLOAD,
} from '../data/presets';

export interface DataIngestionBarProps {
  rawJson: string;
  onRawJsonChange: (nextJson: string) => void;
  activePreset: 'sample' | 'empty' | 'broken' | 'long' | 'custom';
  onActivePresetChange: (preset: 'sample' | 'empty' | 'broken' | 'long' | 'custom') => void;
}

export function DataIngestionBar({
  rawJson,
  onRawJsonChange,
  activePreset,
  onActivePresetChange,
}: DataIngestionBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const applyPreset = (preset: 'sample' | 'empty' | 'broken' | 'long') => {
    setFileError(null);
    onActivePresetChange(preset);
    if (preset === 'sample') {
      onRawJsonChange(JSON.stringify(SAMPLE_PAYLOAD, null, 2));
    } else if (preset === 'empty') {
      onRawJsonChange(EMPTY_PAYLOAD_JSON);
    } else if (preset === 'broken') {
      onRawJsonChange(BROKEN_PAYLOAD_JSON);
    } else {
      onRawJsonChange(createLongPayloadJson(360));
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileError(null);
    try {
      const text = await file.text();
      onActivePresetChange('custom');
      onRawJsonChange(text);
      setExpanded(true);
    } catch {
      setFileError('Could not read the selected file.');
    } finally {
      event.target.value = '';
    }
  };

  return (
    <section
      aria-label="JSON data input and test presets"
      className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:px-5"
    >
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-slate-500">Presets:</span>
          {(
            [
              ['sample', 'Sample (Tarangini)'],
              ['empty', 'Empty'],
              ['broken', 'Broken JSON'],
              ['long', '360+ Filings'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={activePreset === key}
              onClick={() => applyPreset(key)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                activePreset === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            Upload JSON
          </button>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            {expanded ? 'Hide Editor' : 'Paste / Edit JSON'}
          </button>
        </div>
      </div>

      {fileError && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
          {fileError}
        </p>
      )}

      {expanded && (
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Raw JSON payload ({rawJson.length.toLocaleString('en-IN')} chars)</span>
            <button
              type="button"
              onClick={() => {
                try {
                  const formatted = JSON.stringify(JSON.parse(rawJson), null, 2);
                  onRawJsonChange(formatted);
                } catch {
                  // Leave unparseable text intact; AuditBanner displays parseError
                }
              }}
              className="font-medium text-slate-700 underline hover:text-slate-900"
            >
              Format JSON
            </button>
          </div>
          <textarea
            value={rawJson}
            onChange={(e) => {
              onActivePresetChange('custom');
              onRawJsonChange(e.target.value);
            }}
            rows={10}
            spellCheck={false}
            aria-label="JSON payload editor"
            className="w-full rounded-xl border border-slate-300 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-slate-600 focus:outline-none"
          />
        </div>
      )}
    </section>
  );
}
