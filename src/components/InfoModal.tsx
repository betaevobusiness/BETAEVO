import { useEffect } from 'react';
import { X } from 'lucide-react';
import { EXCHANGE_POLICY_TITLE } from '../config/commerce';
import { PolicyDoc } from '../types/app';

interface InfoModalProps {
  doc: PolicyDoc | null;
  onClose: () => void;
  onOpenExchangePolicy?: () => void;
}

export function InfoModal({
  doc,
  onClose,
  onOpenExchangePolicy,
}: InfoModalProps) {
  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, onClose]);

  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
    >
      <div
        className="absolute inset-0 bg-[#05070D]/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#303644] bg-[#10182A] p-6 text-[#F5EFE3] sm:p-9">
        <div className="flex items-start justify-between gap-4 border-b border-[#303644] pb-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F27C72]">
              Policy &amp; Support
            </p>
            <h2
              id="policy-modal-title"
              className="font-display mt-2 text-2xl font-extrabold text-[#F5EFE3]"
            >
              {doc.title}
            </h2>
            <p className="mt-1.5 text-xs text-[#A7ABB5]">{doc.updatedLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#303644] bg-[#151C2B] text-[#F5EFE3] transition-colors hover:border-[#F5EFE3]/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {doc.sections.map((sec) => (
            <div key={sec.heading}>
              <h3 className="font-display text-sm font-bold text-[#F5EFE3]">
                {sec.heading}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A7ABB5]">
                {sec.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#303644] pt-5">
          {doc.id === 'terms' && onOpenExchangePolicy && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenExchangePolicy();
              }}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#F27C72]/45 bg-[#F27C72]/10 px-5 text-xs font-semibold text-[#F27C72] transition-colors hover:bg-[#F27C72]/20"
            >
              Read {EXCHANGE_POLICY_TITLE}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-[#303644] bg-[#151C2B] px-6 text-xs font-semibold text-[#F5EFE3] transition-colors hover:border-[#F5EFE3]/45"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
