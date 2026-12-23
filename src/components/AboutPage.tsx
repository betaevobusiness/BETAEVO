import { ArrowRight } from 'lucide-react';
import { AppView } from '../types/app';
import { BrandMark } from './BrandMark';
import { MagneticButton } from './MotionPrimitives';

interface AboutPageProps {
  onNavigate: (view: AppView) => void;
}

const PILLARS = [
  {
    title: 'Design',
    body: 'Available in White / Chrome, Black, and Champagne Gold with sculpted open-ear C-bridge earbuds.',
  },
  {
    title: 'Clarity',
    body: 'Verified specifications, pricing, and policies published plainly with no inflated claims.',
  },
  {
    title: 'Support',
    body: '15-day exchange policy from delivery and responsive ticket support within 24 hours.',
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="bg-[#080B12] text-[#F5EFE3]">
      <section className="pb-20 pt-32 sm:pt-36">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#F27C72]">
              About BETAEVO
            </p>
            <h1 className="font-display font-display-tracking mt-4 text-[clamp(2.5rem,5.2vw,4.3rem)] font-extrabold leading-[1.02] text-[#F5EFE3]">
              Focused on one product.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A7ABB5]">
              BETAEVO is a consumer audio brand built around BETAEVO Buds —
              compact open-ear hardware available in White / Chrome, Black, and
              Champagne Gold for clean everyday listening.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <MagneticButton
                type="button"
                onClick={() => onNavigate('product-detail')}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#F27C72] px-7 text-sm font-semibold text-[#080B12] hover:bg-[#E56A60]"
              >
                <span>View BETAEVO Buds</span>
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex h-12 items-center rounded-xl border border-[#F5EFE3]/35 bg-transparent px-6 text-sm font-semibold text-[#F5EFE3] transition-colors hover:border-[#F5EFE3] hover:bg-[#151C2B]"
              >
                Contact Us
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl border border-[#303644] bg-[#151C2B] p-10 text-center">
              <BrandMark className="h-20 w-auto text-[#F5EFE3]" />
              <p className="font-display mt-6 text-sm font-bold tracking-[0.28em] text-[#F5EFE3]">
                BETAEVO
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[#303644]/60 bg-[#10182A] py-20 sm:py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {PILLARS.map((pillar) => (
              <article
                key={pillar.title}
                className="flex flex-col rounded-2xl border border-[#303644] bg-[#151C2B] p-6"
              >
                <h2 className="font-display text-lg font-bold text-[#F5EFE3]">
                  {pillar.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A7ABB5]">
                  {pillar.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
