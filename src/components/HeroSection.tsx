import { lazy, Suspense, useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { getProductVariant, OPEN_CASE_PHOTO_URL } from '../data/product';
import { AppView, ProductVariantId } from '../types/app';
import { LineReveal, MagneticButton } from './MotionPrimitives';
import { ProductPhoto } from './ProductPhoto';

const Betaevo3DViewer = lazy(() =>
  import('./Betaevo3DViewer').then((m) => ({ default: m.Betaevo3DViewer })),
);

interface HeroSectionProps {
  ready: boolean;
  selectedVariantId: ProductVariantId;
  onNavigate: (view: AppView) => void;
}

export function HeroSection({
  ready,
  selectedVariantId,
  onNavigate,
}: HeroSectionProps) {
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const selectedVariant = getProductVariant(selectedVariantId);
  const isBlack = selectedVariant.variantId === 'black';

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const vh = Math.max(1, window.innerHeight);
        const ratio = Math.min(1, Math.max(0, window.scrollY / vh));
        if (heroCopyRef.current) {
          heroCopyRef.current.style.transform = `translate3d(0, ${(-ratio * 24).toFixed(1)}px, 0)`;
          heroCopyRef.current.style.opacity = String(Math.max(0.22, 1 - ratio * 0.8));
        }
        if (heroStageRef.current) {
          heroStageRef.current.style.transform = `translate3d(0, ${(ratio * 32).toFixed(1)}px, 0) scale(${(1 - ratio * 0.04).toFixed(3)})`;
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleExploreScroll = () => {
    const el = document.getElementById('product-showcase');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      onNavigate('product-detail');
    }
  };

  const handleScrollCue = () => {
    const el =
      document.getElementById('product-highlights') ||
      document.getElementById('product-showcase');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      onNavigate('product-detail');
    }
  };

  return (
    <section className="relative flex min-h-[100svh] flex-col justify-between overflow-x-clip bg-[#080B12] pt-[78px]">
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-8 px-5 pb-6 pt-8 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:pb-10">
        <div
          ref={heroCopyRef}
          className="relative z-10 flex flex-col items-start lg:col-span-5"
        >
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#F27C72]">
            BETAEVO · {selectedVariant.sku}
          </p>

          <h1 className="font-display font-display-tracking mt-5 text-[clamp(2.9rem,6vw,5.15rem)] font-extrabold leading-[0.98] text-[#F5EFE3]">
            <LineReveal lines={['SOUND.', 'REDEFINED.']} immediate />
          </h1>

          <p className="mt-5 max-w-md text-sm leading-relaxed text-[#A7ABB5] sm:text-base">
            {selectedVariant.tagline}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <MagneticButton
              type="button"
              onClick={handleExploreScroll}
              className="inline-flex h-12 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[#F27C72] px-7 text-sm font-semibold text-[#080B12] hover:bg-[#E56A60]"
            >
              Shop BE-001
            </MagneticButton>

            <button
              type="button"
              onClick={() => onNavigate('product-detail')}
              className="group inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#F5EFE3]/35 bg-transparent px-6 text-sm font-semibold text-[#F5EFE3] transition-colors hover:border-[#F5EFE3] hover:bg-[#151C2B]"
            >
              <span>View Details</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        <div
          ref={heroStageRef}
          className="relative h-[48vh] max-h-[740px] w-full sm:h-[56vh] lg:col-span-7 lg:h-[76vh]"
        >
          {isBlack ? (
            <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-[#303644]/60 bg-[#080B12]">
              <ProductPhoto
                key={selectedVariant.heroImageSrc}
                src={selectedVariant.heroImageSrc}
                kind="closed-case"
                alt="BETAEVO Wireless Earbuds in Black"
                priority
                imgClassName="h-full w-full object-cover"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B12]/55 via-transparent to-transparent"
                aria-hidden="true"
              />
              <span className="pointer-events-none absolute bottom-4 left-4 rounded-lg border border-[#303644] bg-[#080B12]/80 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F5EFE3] backdrop-blur-sm">
                Black Edition
              </span>
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-[#303644]/50 bg-[#080B12]">
                  <ProductPhoto
                    src={OPEN_CASE_PHOTO_URL}
                    kind="open-case"
                    alt="BETAEVO Wireless Earbuds in White / Chrome"
                    priority
                    imgClassName="h-full w-full object-cover"
                  />
                </div>
              }
            >
              <Betaevo3DViewer playIntro={ready} />
            </Suspense>
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1440px] px-5 pb-7 sm:px-8 lg:px-12 lg:pb-8">
        <div className="relative h-px w-full bg-[#303644]">
          <div className="absolute left-0 top-0 h-[2px] w-28 -translate-y-[0.5px] bg-[#F27C72] sm:w-40" />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#A7ABB5]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{selectedVariant.colourName}</span>
            <span aria-hidden="true" className="text-[#303644]">
              ·
            </span>
            <span>Open-Ear C-Bridge</span>
          </div>
          <button
            type="button"
            onClick={handleScrollCue}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#F5EFE3] transition-colors hover:text-[#F27C72]"
          >
            <span>Scroll</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
