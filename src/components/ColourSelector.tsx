import { Check } from 'lucide-react';
import { ProductVariant, ProductVariantId } from '../types/app';
import { ProductPhoto } from './ProductPhoto';

interface ColourSelectorProps {
  variants: ProductVariant[];
  selectedVariantId: ProductVariantId;
  onSelect: (variantId: ProductVariantId) => void;
  surface?: 'card' | 'section';
  className?: string;
}

export function ColourSelector({
  variants,
  selectedVariantId,
  onSelect,
  surface = 'card',
  className = '',
}: ColourSelectorProps) {
  const active =
    variants.find((v) => v.variantId === selectedVariantId) ?? variants[0];
  const inactiveBg = surface === 'card' ? 'bg-[#080B12]' : 'bg-[#151C2B]';

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A7ABB5]">
          SELECT COLOUR
        </span>
        <span className="text-xs font-semibold text-[#F5EFE3]">
          {active.colourName}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Select colour"
        className="mt-3 grid grid-cols-1 gap-2.5"
      >
        {variants.map((variant) => {
          const isSelected = variant.variantId === selectedVariantId;
          const swatchStyle =
            variant.swatchColors.length >= 2
              ? {
                  background: `linear-gradient(135deg, ${variant.swatchColors[0]} 50%, ${variant.swatchColors[1]} 50%)`,
                }
              : { backgroundColor: variant.swatchColors[0] || '#181B22' };

          return (
            <button
              key={variant.variantId}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(variant.variantId)}
              className={`group flex min-w-0 items-center gap-3 rounded-xl border p-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F27C72] focus-visible:ring-offset-2 focus-visible:ring-offset-[#10182A] ${
                isSelected
                  ? 'border-[#F27C72] bg-[#F27C72]/[0.08] shadow-[0_0_0_1px_rgba(242,124,114,0.28)]'
                  : `${inactiveBg} border-[#303644] hover:border-[#F5EFE3]/45`
              }`}
            >
              <div className="h-10 w-11 shrink-0 overflow-hidden rounded-lg border border-[#303644] bg-[#080B12]">
                <ProductPhoto
                  src={variant.thumbnailSrc}
                  kind={variant.media[0]?.kind || 'open-case'}
                  alt={`${variant.colourName} thumbnail`}
                  width={88}
                  height={80}
                  imgClassName="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full border border-[#F5EFE3]/25"
                    style={swatchStyle}
                    aria-hidden="true"
                  />
                  <span
                    className={`truncate text-xs font-semibold sm:text-[13px] ${
                      isSelected ? 'text-[#F5EFE3]' : 'text-[#F5EFE3]/85'
                    }`}
                  >
                    {variant.colourName}
                  </span>
                </div>
              </div>

              {isSelected && (
                <span
                  className="mr-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F27C72] text-[#080B12]"
                  aria-hidden="true"
                >
                  <Check className="h-3 w-3" strokeWidth={2.75} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
