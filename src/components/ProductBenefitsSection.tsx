import { memo } from 'react';
import {
  AudioWaveform,
  BatteryFull,
  Ear,
  Mic,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface ProductBenefit {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const PRODUCT_BENEFITS: readonly ProductBenefit[] = [
  {
    id: 'immersive-sound',
    title: 'Immersive Sound Experience',
    description: 'Powerful bass and crystal-clear audio.',
    icon: AudioWaveform,
  },
  {
    id: 'active-noise-cancellation',
    title: 'Active Noise Cancellation',
    description: 'Enjoy a more focused listening experience.',
    icon: VolumeX,
  },
  {
    id: 'extended-battery-life',
    title: 'Extended Battery Life',
    description: 'More listening, fewer charging breaks.',
    icon: BatteryFull,
  },
  {
    id: 'clear-calling-technology',
    title: 'Clear Calling Technology',
    description: 'Clearer conversations with noise reduction.',
    icon: Mic,
  },
  {
    id: 'ergonomic-comfort',
    title: 'Ergonomic Comfort',
    description: 'Designed for a comfortable everyday fit.',
    icon: Ear,
  },
  {
    id: 'type-c-fast-charging',
    title: 'Type-C Fast Charging',
    description: 'Convenient and efficient charging.',
    icon: Zap,
  },
] as const;

interface ProductBenefitsSectionProps {
  bgClass?: string;
  cardBgClass?: string;
}

export const ProductBenefitsSection = memo(function ProductBenefitsSection({
  bgClass = 'bg-[#10182A]',
  cardBgClass = 'bg-[#151C2B]',
}: ProductBenefitsSectionProps) {
  return (
    <section
      id="product-highlights"
      aria-labelledby="product-highlights-heading"
      className={`relative border-t border-[#303644]/60 ${bgClass} py-20 text-[#F5EFE3] sm:py-24`}
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl">
          <h2
            id="product-highlights-heading"
            className="font-display font-display-tracking text-2xl font-extrabold uppercase leading-[1.1] text-[#F5EFE3] sm:text-4xl"
          >
            SIX REASONS TO EXPERIENCE BETAEVO
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A7ABB5] sm:text-base">
            Designed to make everyday listening more immersive, convenient and
            comfortable.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {PRODUCT_BENEFITS.map(({ id, title, description, icon: Icon }) => (
            <article
              key={id}
              className={`group rounded-xl border border-[#303644] ${cardBgClass} p-6 transition-colors duration-200 hover:border-[#F27C72]/50 sm:p-7`}
            >
              <div
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F27C72]/25 bg-[#F27C72]/10 text-[#F27C72] transition-colors duration-200 group-hover:border-[#F27C72]/50"
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="font-display mt-5 text-base font-bold text-[#F5EFE3] sm:text-lg">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A7ABB5]">
                {description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
});
