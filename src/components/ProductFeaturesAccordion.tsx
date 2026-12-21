import { memo, useId, useMemo, useState } from 'react';
import {
  AudioWaveform,
  BatteryFull,
  Bluetooth,
  ChevronDown,
  Droplets,
  Gamepad2,
  Hand,
  Mic,
  Smartphone,
  Volume2,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ProductFeatureSpec, ProductFeatureSpecIcon } from '../types/app';

const SPEC_ICONS: Record<ProductFeatureSpecIcon, LucideIcon> = {
  bluetooth: Bluetooth,
  waveform: AudioWaveform,
  mic: Mic,
  zap: Zap,
  hand: Hand,
  volume: Volume2,
  battery: BatteryFull,
  droplets: Droplets,
  gamepad: Gamepad2,
  smartphone: Smartphone,
};

interface ProductFeaturesAccordionProps {
  features: ProductFeatureSpec[];
  surface?: 'card' | 'section';
  defaultOpen?: boolean;
  className?: string;
}

function isDisplayableSpec(
  item: ProductFeatureSpec,
): item is ProductFeatureSpec & { value: string } {
  return (
    item.status === 'confirmed' &&
    typeof item.value === 'string' &&
    item.value.trim().length > 0
  );
}

const SpecEntryCard = memo(function SpecEntryCard({
  item,
  cardBgClass,
  iconBgClass,
}: {
  item: ProductFeatureSpec & { value: string };
  cardBgClass: string;
  iconBgClass: string;
}) {
  const Icon = SPEC_ICONS[item.icon];
  return (
    <li
      className={`flex items-start gap-3.5 rounded-xl border border-[#303644] ${cardBgClass} px-4 py-3.5`}
    >
      <span
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#303644] ${iconBgClass} text-[#F27C72]`}
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" strokeWidth={1.85} />
      </span>
      <div className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#A7ABB5]">
          {item.title}
        </span>
        <span className="mt-0.5 block text-sm font-semibold leading-snug text-[#F5EFE3]">
          {item.value}
        </span>
      </div>
    </li>
  );
});

export const ProductFeaturesAccordion = memo(function ProductFeaturesAccordion({
  features,
  surface = 'card',
  defaultOpen = false,
  className = '',
}: ProductFeaturesAccordionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const triggerId = useId();
  const panelId = useId();

  const { leftItems, rightItems, hasAny } = useMemo(() => {
    const visible = features.filter(isDisplayableSpec);
    return {
      leftItems: visible.filter((item) => item.column === 'left'),
      rightItems: visible.filter((item) => item.column === 'right'),
      hasAny: visible.length > 0,
    };
  }, [features]);

  if (!hasAny) return null;

  const containerClass =
    surface === 'card'
      ? 'border-[#303644] bg-[#080B12]'
      : 'border-[#303644] bg-[#151C2B]';
  const cardBgClass = surface === 'card' ? 'bg-[#151C2B]' : 'bg-[#10182A]';
  const iconBgClass = surface === 'card' ? 'bg-[#10182A]' : 'bg-[#080B12]';

  return (
    <div
      className={`overflow-hidden rounded-xl border ${containerClass} ${className}`}
    >
      <button
        id={triggerId}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-[#151C2B]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#F27C72] sm:px-5"
      >
        <div className="min-w-0">
          <span className="block font-display text-xs font-bold uppercase tracking-[0.16em] text-[#F5EFE3] sm:text-[13px]">
            FEATURES &amp; SPECIFICATIONS
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-[#A7ABB5]">
            Explore the technical features of BETAEVO earbuds.
          </span>
        </div>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            isOpen
              ? 'border-[#F27C72]/50 bg-[#F27C72]/10 text-[#F27C72]'
              : 'border-[#303644] text-[#A7ABB5]'
          }`}
          aria-hidden="true"
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        aria-hidden={!isOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="grid grid-cols-1 gap-3 border-t border-[#303644]/80 p-4 sm:p-5 md:grid-cols-2">
            <ul className="flex flex-col gap-3">
              {leftItems.map((item) => (
                <SpecEntryCard
                  key={item.id}
                  item={item}
                  cardBgClass={cardBgClass}
                  iconBgClass={iconBgClass}
                />
              ))}
            </ul>
            <ul className="flex flex-col gap-3">
              {rightItems.map((item) => (
                <SpecEntryCard
                  key={item.id}
                  item={item}
                  cardBgClass={cardBgClass}
                  iconBgClass={iconBgClass}
                />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
});
