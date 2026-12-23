import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ShoppingBag } from 'lucide-react';
import { formatInr } from '../config/commerce';
import {
  BETAEVO_PRODUCT,
  getProductVariant,
  OPEN_CASE_PHOTO_URL,
  PRODUCT_VARIANTS,
} from '../data/product';
import { AppView, ProductVariantId } from '../types/app';
import { ColourSelector } from './ColourSelector';
import { ExchangeNotice } from './ExchangeNotice';
import { LineReveal, MagneticButton } from './MotionPrimitives';
import { MoreFromBetaevo } from './MoreFromBetaevo';
import { ProductBenefitsSection } from './ProductBenefitsSection';
import { ProductFeaturesAccordion } from './ProductFeaturesAccordion';
import { ProductPhoto } from './ProductPhoto';

const Betaevo3DViewer = lazy(() =>
  import('./Betaevo3DViewer').then((m) => ({ default: m.Betaevo3DViewer })),
);

interface PublicLandingPageProps {
  ready: boolean;
  selectedVariantId: ProductVariantId;
  onSelectVariant: (variantId: ProductVariantId) => void;
  onAddToCart: (qty: number, variantId: ProductVariantId) => void;
  onBuyNow: (qty: number, variantId: ProductVariantId) => void;
  onNavigate: (view: AppView) => void;
  onOpenExchangePolicy?: () => void;
}

export function PublicLandingPage({
  ready,
  selectedVariantId,
  onSelectVariant,
  onAddToCart,
  onBuyNow,
  onNavigate,
  onOpenExchangePolicy,
}: PublicLandingPageProps) {
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);

  const selectedVariant = getProductVariant(selectedVariantId);
  const variantMedia = selectedVariant.media;
  const isBlack = selectedVariant.variantId === 'black';

  // Reset gallery index cleanly whenever the customer switches colour
  useEffect(() => {
    setSelectedMediaIdx(0);
  }, [selectedVariantId]);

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

  const scrollToFeatured = () => {
    const el = document.getElementById('featured-product');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      onNavigate('product-detail');
    }
  };

  const activeMedia = variantMedia[selectedMediaIdx] ?? variantMedia[0];

  return (
    <div className="bg-[#080B12] text-[#F5EFE3]">
      {/* Hero */}
      <section className="relative flex min-h-[100svh] flex-col justify-between overflow-x-clip bg-[#080B12] pt-[78px]">
        <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-8 px-5 pb-6 pt-8 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:pb-10">
          <div
            ref={heroCopyRef}
            className="relative z-10 flex flex-col items-start lg:col-span-5"
          >
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#F27C72]">
              BETAEVO · {selectedVariant.sku}
            </p>

            <h1 className="font-display font-display-tracking mt-5 text-[clamp(3rem,6.4vw,5.4rem)] font-extrabold leading-[0.96] text-[#F5EFE3]">
              <LineReveal lines={['SOUND.', 'REDEFINED.']} immediate />
            </h1>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#A7ABB5] sm:text-base">
              {selectedVariant.tagline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <MagneticButton
                type="button"
                onClick={scrollToFeatured}
                className="inline-flex h-12 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[#F27C72] px-7 text-xs font-semibold uppercase tracking-[0.12em] text-[#080B12] hover:bg-[#E56A60]"
              >
                Explore BE-001
              </MagneticButton>

              <button
                type="button"
                onClick={() => onNavigate('product-detail')}
                className="group inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#F5EFE3]/35 bg-transparent px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#F5EFE3] transition-colors hover:border-[#F5EFE3] hover:bg-[#151C2B]"
              >
                <span>Shop Earbuds</span>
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
              onClick={scrollToFeatured}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#F5EFE3] transition-colors hover:text-[#F27C72]"
            >
              <span>Scroll</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Featured Product */}
      <section
        id="featured-product"
        className="border-t border-[#303644]/60 bg-[#10182A] py-20 sm:py-28"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-[#303644] bg-[#080B12]">
                <div className="aspect-[16/10] w-full">
                  <ProductPhoto
                    key={activeMedia.id}
                    src={activeMedia.src}
                    kind={activeMedia.kind}
                    alt={activeMedia.alt}
                    imgClassName="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                  />
                </div>
              </div>

              <div
                className={`mt-4 grid gap-3 sm:gap-4 ${
                  variantMedia.length === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-2 sm:grid-cols-4'
                }`}
              >
                {variantMedia.map((item, idx) => {
                  const isActive = idx === selectedMediaIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedMediaIdx(idx)}
                      aria-label={`View ${item.label} (${selectedVariant.colourName})`}
                      aria-pressed={isActive}
                      className={`group overflow-hidden rounded-xl border bg-[#151C2B] text-left transition-colors ${
                        isActive
                          ? 'border-[#F27C72]'
                          : 'border-[#303644] hover:border-[#F5EFE3]/40'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#080B12]">
                        <ProductPhoto
                          src={item.src}
                          kind={item.kind}
                          alt={item.alt}
                          imgClassName="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <span
                        className={`block truncate px-3 py-2 text-xs font-semibold ${
                          isActive ? 'text-[#F27C72]' : 'text-[#A7ABB5]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-[#F27C72] tabular-nums">
                  {selectedVariant.sku}
                </span>
                <span className="text-xs text-[#A7ABB5]">
                  {selectedVariant.availabilityLabel}
                </span>
              </div>

              <h2 className="font-display font-display-tracking mt-4 text-3xl font-extrabold leading-[1.06] text-[#F5EFE3] sm:text-5xl">
                {BETAEVO_PRODUCT.name}
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-[#A7ABB5] sm:text-base">
                {selectedVariant.tagline}
              </p>

              {/* Price */}
              <div className="mt-6 flex flex-wrap items-baseline gap-3">
                <p className="font-display text-3xl font-bold text-[#F5EFE3] tabular-nums sm:text-4xl">
                  {formatInr(BETAEVO_PRODUCT.unitPrice)}
                </p>
                <span className="text-xs text-[#A7ABB5]">
                  Use <span className="font-mono text-[#F5EFE3]">TOP100</span> for ₹400 off
                </span>
              </div>

              {/* SELECT COLOUR */}
              <ColourSelector
                variants={PRODUCT_VARIANTS}
                selectedVariantId={selectedVariantId}
                onSelect={onSelectVariant}
                surface="section"
                className="mt-6 border-t border-[#303644] pt-6"
              />

              {/* Direct Purchase Buttons */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <MagneticButton
                  type="button"
                  onClick={() => onBuyNow(1, selectedVariantId)}
                  className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#F27C72] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#080B12] hover:bg-[#E56A60]"
                >
                  BUY NOW
                </MagneticButton>

                <button
                  type="button"
                  onClick={() => onAddToCart(1, selectedVariantId)}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#F5EFE3]/35 bg-[#080B12]/40 px-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#F5EFE3] transition-colors hover:border-[#F5EFE3] hover:bg-[#151C2B]"
                >
                  <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>ADD TO CART</span>
                </button>
              </div>

              {/* Prominent Clickable 15-Day Exchange Notice */}
              <ExchangeNotice
                onClick={onOpenExchangePolicy}
                surface="section"
                className="mt-4"
              />

              <ProductFeaturesAccordion
                features={BETAEVO_PRODUCT.featureSpecs}
                surface="section"
                className="mt-6"
              />

              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[#303644] pt-5">
                <button
                  type="button"
                  onClick={() => onNavigate('product-detail')}
                  className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#F5EFE3] transition-colors hover:text-[#F27C72]"
                >
                  <span>Full Product Details</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="ml-auto text-xs font-medium text-[#A7ABB5] underline underline-offset-4 transition-colors hover:text-[#F5EFE3]"
                >
                  Create Account
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ProductBenefitsSection
        bgClass="bg-[#080B12]"
        cardBgClass="bg-[#151C2B]"
      />

      <MoreFromBetaevo
        bgClass="bg-[#10182A]"
        selectedVariantId={selectedVariantId}
        onNavigate={onNavigate}
      />
    </div>
  );
}
