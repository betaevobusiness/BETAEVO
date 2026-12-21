import React, { useEffect } from 'react';
import { RefreshCcw, ShieldCheck, X } from 'lucide-react';
import {
  EXCHANGE_POLICY_TERMS,
  EXCHANGE_POLICY_TITLE,
  SUPPORT_RESPONSE_SLA,
} from '../config/commerce';

interface ExchangePolicyModalProps {
  open: boolean;
  onClose: () => void;
  exchangeWindowDays?: number;
  policyNote?: string;
  supportEmail?: string;
}

export const ExchangePolicyModal: React.FC<ExchangePolicyModalProps> = ({
  open,
  onClose,
  exchangeWindowDays = 15,
  policyNote,
  supportEmail,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exchange-policy-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#303644] bg-[#10182A] text-[#F5EFE3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#303644] bg-[#080B12]/70 px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F27C72]/35 bg-[#F27C72]/10 text-[#F27C72]">
              <RefreshCcw className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="exchange-policy-title"
                className="font-display text-lg font-semibold tracking-tight text-[#F5EFE3] sm:text-xl"
              >
                {EXCHANGE_POLICY_TITLE}
              </h2>
              <p className="mt-1 text-xs text-[#A7ABB5]">
                Valid for {exchangeWindowDays} days from actual delivery date — strictly an exchange policy, not a return or refund policy.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close exchange policy"
            className="rounded-lg border border-[#303644] p-2 text-[#A7ABB5] transition hover:border-[#F27C72]/60 hover:text-[#F5EFE3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          <div className="mb-5 rounded-xl border border-[#303644] bg-[#151C2B] p-4 text-sm text-[#A7ABB5]">
            <div className="flex items-center gap-2 font-medium text-[#F5EFE3]">
              <ShieldCheck className="h-4 w-4 text-[#F27C72]" />
              <span>Important Eligibility Notice</span>
            </div>
            <p className="mt-1.5 leading-relaxed">
              The {exchangeWindowDays}-day exchange period is calculated from your confirmed{' '}
              <span className="font-medium text-[#F5EFE3]">delivery date</span>, not the order placement date.
              Damaged, defective, or dysfunctional items must be supported with clear photos and video evidence.
            </p>
          </div>

          <ol className="space-y-3">
            {EXCHANGE_POLICY_TERMS.map((term, index) => {
              const displayTerm =
                exchangeWindowDays !== 15
                  ? term.replace(/15 days/g, `${exchangeWindowDays} days`).replace(/15-day/g, `${exchangeWindowDays}-day`)
                  : term;
              return (
                <li
                  key={index}
                  className="flex gap-3 rounded-xl border border-[#303644]/70 bg-[#080B12]/45 px-4 py-3 text-sm leading-relaxed text-[#A7ABB5]"
                >
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#F27C72]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{displayTerm}</span>
                </li>
              );
            })}
          </ol>

          {policyNote && policyNote.trim().length > 0 && (
            <div className="mt-5 rounded-xl border border-[#F27C72]/30 bg-[#F27C72]/5 p-4 text-sm text-[#F5EFE3]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F27C72]">
                Additional Note
              </p>
              <p className="mt-1.5 leading-relaxed text-[#A7ABB5]">{policyNote}</p>
            </div>
          )}

          <p className="mt-5 text-xs text-[#A7ABB5]">
            {SUPPORT_RESPONSE_SLA}
            {supportEmail ? ` Contact: ${supportEmail}` : ''}
          </p>
        </div>

        <div className="flex justify-end border-t border-[#303644] bg-[#080B12]/70 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#F27C72] px-5 py-2 text-sm font-semibold text-[#080B12] transition hover:bg-[#E56A60]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
