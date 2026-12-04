import React from 'react';
import { Cpu, FileSpreadsheet } from 'lucide-react';

interface InspectorBannerProps {
  loopType: 'INNER' | 'OUTER';
  title: string;
  checks: string[];
  sheetsSynced?: boolean;
}

export const InspectorBanner: React.FC<InspectorBannerProps> = ({
  loopType,
  title,
  checks,
  sheetsSynced,
}) => {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-3.5 text-xs text-slate-200 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
          <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          {loopType} LOOP • {title}
        </span>
        {typeof sheetsSynced === 'boolean' && (
          <span
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] ${
              sheetsSynced
                ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                : 'bg-slate-800 text-slate-300 border border-slate-700'
            }`}
          >
            <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
            {sheetsSynced ? 'Google Sheets Synced' : 'Local DB Committed'}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {checks.map((c, idx) => (
          <span
            key={idx}
            className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-200"
          >
            ✓ {c}
          </span>
        ))}
      </div>
    </div>
  );
};
