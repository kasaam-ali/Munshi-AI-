import React from 'react';

interface CurrencyAmountProps {
  amount: number | undefined | null;
  prefix?: string;
  className?: string;
  rsClassName?: string;
}

export const CurrencyAmount: React.FC<CurrencyAmountProps> = ({
  amount,
  prefix = '',
  className = '',
  rsClassName = '',
}) => {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const formatted = Math.round(safe).toLocaleString('en-PK');

  return (
    <span
      dir="ltr"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
      className={`inline-flex items-baseline font-semibold tracking-[-0.03em] tabular-nums ${className}`}
    >
      {prefix ? <span className="mr-0.5">{prefix}</span> : null}
      <span className={`text-[0.55em] font-medium text-[#7E8FA6] mr-1 ${rsClassName}`}>
        Rs.
      </span>
      <span>{formatted}</span>
    </span>
  );
};
