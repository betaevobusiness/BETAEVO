import { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { FLAGSHIP_NAME } from '../config/commerce';
import { ProductVariantId } from '../types/app';

interface ShareProductButtonProps {
  variantId: ProductVariantId;
  colourName: string;
  priceLabel: string;
  surface?: 'card' | 'section';
  compact?: boolean;
  className?: string;
}

function buildShareUrl(variantId: ProductVariantId): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('colour', variantId);
  return url.toString();
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ShareProductButton({
  variantId,
  colourName,
  priceLabel,
  surface = 'card',
  compact = false,
  className = '',
}: ShareProductButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'shared'>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const flashStatus = (next: 'copied' | 'shared') => {
    setStatus(next);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
    }, 2400);
  };

  const handleShare = async () => {
    const url = buildShareUrl(variantId);
    const shareTitle = `${FLAGSHIP_NAME} — ${colourName}`;
    const shareText = `Check out ${FLAGSHIP_NAME} in ${colourName} (${priceLabel}).`;

    // Prefer native share sheet on touch/mobile devices or supporting browsers
    const canUseNativeShare =
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      (window.matchMedia?.('(pointer: coarse)').matches ||
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

    if (canUseNativeShare) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url,
        });
        flashStatus('shared');
        return;
      } catch (err) {
        // User dismissed the share sheet — do nothing
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    const copied = await copyTextToClipboard(url);
    if (copied) {
      flashStatus('copied');
    } else if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url,
        });
        flashStatus('shared');
      } catch {
        // Silent cancel
      }
    }
  };

  const isDone = status !== 'idle';
  const idleBg =
    surface === 'card'
      ? 'bg-[#080B12] hover:border-[#F27C72] hover:text-[#F27C72]'
      : 'bg-[#151C2B] hover:border-[#F27C72] hover:text-[#F27C72]';

  const label =
    status === 'copied'
      ? 'Link copied'
      : status === 'shared'
        ? 'Shared'
        : 'Share';

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      aria-label={`Share ${FLAGSHIP_NAME} in ${colourName}`}
      aria-live="polite"
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
        compact ? 'h-9 px-3' : 'h-11 px-4 uppercase tracking-[0.12em]'
      } ${
        isDone
          ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-300'
          : `border-[#303644] text-[#F5EFE3] ${idleBg}`
      } ${className}`}
    >
      {isDone ? (
        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
      ) : (
        <Share2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      )}
      <span>{label}</span>
    </button>
  );
}
