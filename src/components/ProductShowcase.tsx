import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Box,
  ChevronDown,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { formatInr } from '../config/commerce';
import {
  BETAEVO_PRODUCT,
  getProductVariant,
  PRODUCT_VARIANTS,
} from '../data/product';
import { AppView, ProductVariantId, UserProfile } from '../types/app';
import { ColourSelector } from './ColourSelector';
import { MagneticButton } from './MotionPrimitives';
import { ProductFeaturesAccordion } from './ProductFeaturesAccordion';
import { ProductPhoto } from './ProductPhoto';
import { ShareProductButton } from './ShareProductButton';

const ProductReviewsSection = lazy(() =>
  import('./ProductReviewsSection').then((m) => ({
    default: m.ProductReviewsSection,
  })),
);

interface ProductShowcaseProps {
  standalone?: boolean;
  currentUser?: UserProfile | null;
  selectedVariantId: ProductVariantId;
  onSelectVariant: (variantId: ProductVariantId) => void;
  onAddToCart: (qty: number, variantId: ProductVariantId) => void;
  onBuyNow: (qty: number, variantId: ProductVariantId) => void;
  onNavigate: (view: AppView) => void;
  onOpen3DViewer: () => void;
}

export function ProductShowcase({
  standalone = false,
  currentUser = null,
  selectedVariantId,
  onSelectVariant,
  onAddToCart,
  onBuyNow,
  onNavigate,
  onOpen3DViewer,
}: ProductShowcaseProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [boxOpen, setBoxOpen] = useState(false);

  const selectedVariant = getProductVariant(selectedVariantId);
  const has3DModel = selectedVariant.variantId === 'white-chrome';

  useEffect(() => {
    setSelectedIndex(0);
  }, [selectedVariantId]);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(
    null,
  );

  const media = selectedVariant.media;
  const activeMedia = media[selectedIndex] ?? media[0];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  return (
    <section
      id="product-showcase"
      className={`relative bg-[#10182A] text-[#F5EFE3] ${
        standalone ? 'pb-24 pt-28 sm:pt-32' : 'py-24 sm:py-32'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {standalone && (
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="mb-10 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#A7ABB5] transition-colors hover:text-[#F5EFE3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Products</span>
          </button>
        )}

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left: Product gallery */}
          <div className="lg:col-span-7">
            <div className="lg:sticky lg:top-28">
              <div
                className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#303644] bg-[#080B12] sm:aspect-[16/11]"
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setZoomOrigin(null)}
              >
                <ProductPhoto
                  key={activeMedia.id}
                  src={activeMedia.src}
                  kind={activeMedia.kind}
                  alt={activeMedia.alt}
                  priority={standalone}
                  className="h-full w-full"
                  imgClassName="h-full w-full object-cover transition-transform duration-300 ease-out"
                  style={
                    zoomOrigin
                      ? {
                          transform: 'scale(1.22)',
                          transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                        }
                      : undefined
                  }
                />
              </div>

              <div
                className={`mt-4 grid gap-3 sm:gap-4 ${
                  media.length === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-2 sm:grid-cols-4'
                }`}
              >
                {media.map((item, idx) => {
                  const isActive = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      aria-label={`View ${item.label} (${selectedVariant.colourName})`}
                      aria-pressed={isActive}
                      className={`group flex flex-col overflow-hidden rounded-xl border bg-[#151C2B] text-left transition-colors ${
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
                        className={`px-3 py-2.5 text-xs font-semibold ${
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
          </div>

          {/* Right: Purchase & detail card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#303644] bg-[#151C2B] p-6 sm:p-8 lg:p-9">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#F27C72]">
                    {BETAEVO_PRODUCT.category}
                  </p>
                  <span className="text-xs text-[#A7ABB5]">
                    · {selectedVariant.availabilityLabel}
                  </span>
                </div>
                <ShareProductButton
                  variantId={selectedVariant.variantId}
                  colourName={selectedVariant.colourName}
                  priceLabel={formatInr(BETAEVO_PRODUCT.unitPrice)}
                  surface="card"
                  compact
                />
              </div>

              <h2 className="font-display font-display-tracking mt-4 text-3xl font-extrabold leading-[1.06] text-[#F5EFE3] sm:text-4xl">
                {BETAEVO_PRODUCT.name}
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-[#A7ABB5] sm:text-[15px]">
                {selectedVariant.tagline}
              </p>

              {/* Price */}
              <div className="mt-6 border-y border-[#303644] py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7ABB5]">
                    Price
                  </span>
                  <span className="font-display text-2xl font-bold text-[#F5EFE3] tabular-nums sm:text-3xl">
                    {formatInr(BETAEVO_PRODUCT.unitPrice)}
                  </span>
                </div>
              </div>

              {/* Colour selection */}
              <ColourSelector
                variants={PRODUCT_VARIANTS}
                selectedVariantId={selectedVariantId}
                onSelect={onSelectVariant}
                surface="card"
                className="mt-6"
              />

              {/* Quantity selector */}
              <div className="mt-6 flex items-center justify-between gap-4">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7ABB5]">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-xl border border-[#303644] bg-[#080B12]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-10 w-10 items-center justify-center text-[#F5EFE3] transition-colors hover:text-[#F27C72]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[2.5rem] text-center font-mono text-sm font-medium text-[#F5EFE3] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-10 w-10 items-center justify-center text-[#F5EFE3] transition-colors hover:text-[#F27C72]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <MagneticButton
                  type="button"
                  onClick={() => onBuyNow(quantity, selectedVariantId)}
                  className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-[#F27C72] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#080B12] hover:bg-[#E56A60]"
                >
                  PRE BOOK
                </MagneticButton>
                <button
                  type="button"
                  onClick={() => onAddToCart(quantity, selectedVariantId)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#F5EFE3]/35 bg-[#080B12]/40 px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#F5EFE3] transition-colors hover:border-[#F5EFE3] hover:bg-[#10182A]"
                >
                  <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>ADD TO CART</span>
                </button>
              </div>

              {has3DModel && (
                <button
                  type="button"
                  onClick={onOpen3DViewer}
                  className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#303644] bg-[#080B12] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5EFE3] transition-colors hover:border-[#F27C72] hover:text-[#F27C72]"
                >
                  <Box className="h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>EXPLORE 3D MODEL</span>
                </button>
              )}

              {/* Collapsible Features & Specifications */}
              <ProductFeaturesAccordion
                features={BETAEVO_PRODUCT.featureSpecs}
                surface="card"
                className="mt-6"
              />

              {/* Expandable Box Contents */}
              <div className="mt-6 border-y border-[#303644]">
                <button
                  type="button"
                  onClick={() => setBoxOpen((v) => !v)}
                  aria-expanded={boxOpen}
                  className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-[#F5EFE3]"
                >
                  <span>In the Box</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#A7ABB5] transition-transform duration-200 ${
                      boxOpen ? 'rotate-180 text-[#F27C72]' : ''
                    }`}
                  />
                </button>
                {boxOpen && (
                  <ul className="space-y-2 border-t border-[#303644]/70 pb-5 pt-4 text-xs text-[#A7ABB5]">
                    {[
                      'BETAEVO Buds (Left & Right)',
                      selectedVariant.inTheBoxFinishLine,
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F27C72]"
                          aria-hidden="true"
                        />
                        <span className="text-[#F5EFE3]/90">{line}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>

        {standalone && (
          <Suspense
            fallback={
              <div className="mt-16 rounded-2xl border border-[#303644] bg-[#080B12] p-8 text-xs text-[#A7ABB5]">
                Loading reviews…
              </div>
            }
          >
            <ProductReviewsSection
              productId={BETAEVO_PRODUCT.id}
              currentUser={currentUser}
              onRequireLogin={() => onNavigate('login')}
            />
          </Suspense>
        )}
      </div>
    </section>
  );
}
