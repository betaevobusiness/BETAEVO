import { ChevronRight, RefreshCw } from 'lucide-react';

interface ExchangeNoticeProps {
  onClick?: () => void;
  surface?: 'card' | 'section';
  compact?: boolean;
  className?: string;
}

export function ExchangeNotice({
  onClick,
  surface = 'card',
  compact = false,
  className = '',
}: ExchangeNoticeProps) {
  const bgClass =
    surface === 'card'
      ? 'bg-[#080B12]/70 hover:bg-[#080B12]'
      : 'bg-[#151C2B] hover:bg-[#192235]';

  const content = (
    <>
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F27C72]/30 bg-[#F27C72]/10 text-[#F27C72]">
        <RefreshCw className="h-4 w-4" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5EFE3]">
          <span>15-DAY EXCHANGE</span>
        </span>
        <span
          className={`mt-0.5 block leading-relaxed text-[#A7ABB5] ${
            compact ? 'text-[11px]' : 'text-xs'
          }`}
        >
          Eligible exchange requests can be submitted within 15 days of product
          delivery.
        </span>
      </span>
      {onClick && (
        <span className="mt-1 inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-[#F27C72]">
          <span className="hidden sm:inline">Terms</span>
          <ChevronRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      )}
    </>
  );

  if (!onClick) {
    return (
      <div
        className={`flex items-start gap-3 rounded-xl border border-[#303644] px-3.5 py-3 ${bgClass} ${className}`}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="View 15-Day Exchange Policy and Terms"
      className={`group flex w-full items-start gap-3 rounded-xl border border-[#303644] px-3.5 py-3 transition-colors hover:border-[#F27C72]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F27C72] ${bgClass} ${className}`}
    >
      {content}
    </button>
  );
}
