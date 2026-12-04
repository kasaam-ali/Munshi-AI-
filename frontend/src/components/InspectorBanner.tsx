import React from 'react';
import { Cpu, FileSpreadsheet, Check } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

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
  const { t } = useLanguage();

  return (
    <div className="rounded-2xl border border-[#163668] bg-[#0A1E3F] p-4 text-xs text-[#E2E8F0] shadow-[0_12px_32px_-16px_rgba(10,30,63,0.3)]">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-wide text-[#E8F7F0]">
          <Cpu strokeWidth={1.75} className="h-3.5 w-3.5 text-[#10D475]" aria-hidden="true" />
          {loopType} LOOP / {title}
        </span>
        {typeof sheetsSynced === 'boolean' && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 font-mono text-[11px] ${
              sheetsSynced
                ? 'border-[#10D475]/40 bg-[#009B52]/20 text-[#E8F7F0]'
                : 'border-white/10 bg-[#163668] text-[#E2E8F0]'
            }`}
          >
            <FileSpreadsheet strokeWidth={1.75} className="h-3 w-3 text-[#10D475]" aria-hidden="true" />
            {sheetsSynced ? t.googleSheetsSynced : t.localDbCommitted}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {checks.map((c, idx) => (
          <span
            key={idx}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#163668]/80 px-2.5 py-1 font-mono text-[11px] text-[#F4F7FB]"
          >
            <Check strokeWidth={1.75} className="h-3 w-3 text-[#10D475]" aria-hidden="true" />
            {c}
          </span>
        ))}
      </div>
    </div>
  );
};
