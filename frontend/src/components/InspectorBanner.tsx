import React from 'react';
import { Cpu, FileSpreadsheet, Check } from 'lucide-react';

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
    <div className="rounded-xl border border-[#2A2927] bg-[#141413] p-4 text-xs text-[#E5E2D9]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-wide text-[#E7F5EF]">
          <Cpu strokeWidth={1.75} className="h-3.5 w-3.5 text-[#0F6E4F]" aria-hidden="true" />
          {loopType} LOOP / {title}
        </span>
        {typeof sheetsSynced === 'boolean' && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] ${
              sheetsSynced
                ? 'border-[#0F6E4F]/50 bg-[#0F6E4F]/20 text-[#E7F5EF]'
                : 'border-[#2A2927] bg-[#2A2927] text-[#E5E2D9]'
            }`}
          >
            <FileSpreadsheet strokeWidth={1.75} className="h-3 w-3" aria-hidden="true" />
            {sheetsSynced ? 'Google Sheets Synced' : 'Local DB Committed'}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {checks.map((c, idx) => (
          <span
            key={idx}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2927] bg-[#2A2927]/70 px-2 py-0.5 font-mono text-[11px] text-[#FAF9F5]"
          >
            <Check strokeWidth={1.75} className="h-3 w-3 text-[#0F6E4F]" aria-hidden="true" />
            {c}
          </span>
        ))}
      </div>
    </div>
  );
};
