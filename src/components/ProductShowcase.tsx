import { lazy, Suspense, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Minus,
  Plus,
  RefreshCcw,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { formatInr, TOP100_COUPON } from '../config/commerce';
import { BETAEVO_PRODUCT } from '../data/product';
import { commerceService } from '../services/commerceService';
import { AppView, UserProfile } from '../types/app';
import { MagneticButton } from './MotionPrimitives';
import { ProductPhoto } from './ProductPhoto';

const ProductReviewsSection = lazy(() =>
  import('./ProductReviewsSection').then((m) => ({
    default: m.ProductReviewsSection,
  })),
);

interface ProductShowcaseProps {
  standalone?: boolean;
  currentUser?: UserProfile | null;
  onAddToCart: (qty: number) => void;
  onBuyNow: (qty: number) => void;
  onNavigate: (view: AppView) => void;
  onOpenExchangePolicy?: () => void;
}

export function ProductShowcase({
  standalone = false,
  currentUser = null,
  onAddToCart,
  onBuyNow,
  onNavigate,
  onOpenExchangePolicy,
}: ProductShowcaseProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [specsOpen, setSpecsOpen] = useState(true);
  const [boxOpen, setBoxOpen] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [showCouponCheck, setShowCouponCheck] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const handleCheckCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCheckingCoupon(true);
    try {
      if (code !== TOP100_COUPON.code) {
        setCouponFeedback(`"${code}" is not a valid promo code.`);
        return;
      }
      const status = await commerceService.getTop100CouponStatus();
      const remaining = Math.max(
        0,
        status.maxSuccessfulOrders - status.successfulRedemptions,
      );
      if (remaining === 0) {
        setCouponFeedback('TOP100 has reached its 100 paid-order limit.');
        return;
      }
      if (currentUser) {
        const used = await commerceService.hasUserRedeemedTop100(currentUser.id);
        if (used) {
          setCouponFeedback(
            'Your account has already redeemed TOP100 on a previous paid order.',
          );
          return;
        }
      }
      setCouponFeedback(
        `TOP100 is eligible! Save ${formatInr(TOP100_COUPON.discountInr)} at checkout (${formatInr(BETAEVO_PRODUCT.unitPrice - TOP100_COUPON.discountInr)} subtotal). ${remaining} of ${status.maxSuccessfulOrders} paid-order slots remaining.`,
      );
    } catch {
      setCouponFeedback('Unable to check coupon availability right now.');
    } finally {
      setCheckingCoupon(false);
    }
  };

  const media = BETAEVO_PRODUCT.media;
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

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                {media.map((item, idx) => {
                  const isActive = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      aria-label={`View ${item.label}`}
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
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#F27C72]">
                  {BETAEVO_PRODUCT.category}
                </p>
                <span className="font-mono text-xs text-[#A7ABB5] tabular-nums">
                  {BETAEVO_PRODUCT.sku}
                </span>
              </div>

              <h2 className="font-display font-display-tracking mt-4 text-3xl font-extrabold leading-[1.06] text-[#F5EFE3] sm:text-4xl">
                {BETAEVO_PRODUCT.name}
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-[#A7ABB5] sm:text-[15px]">
                {BETAEVO_PRODUCT.tagline}
              </p>

              {/* Price, Availability & 15-Day Exchange */}
              <div className="mt-7 border-y border-[#303644] py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7ABB5]">
                    Price
                  </span>
                  <span className="font-display text-2xl font-bold text-[#F5EFE3] tabular-nums">
                    {formatInr(BETAEVO_PRODUCT.unitPrice)}
                  </span>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-4 text-xs text-[#A7ABB5]">
                  <span>Status</span>
                  <span className="text-[#F5EFE3]">
                    {BETAEVO_PRODUCT.availabilityLabel}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#303644]/80 bg-[#080B12]/70 px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#F5EFE3]">
                    <RefreshCcw className="h-3.5 w-3.5 text-[#F27C72]" />
                    15-Day Exchange Available
                  </span>
                  {onOpenExchangePolicy && (
                    <button
                      type="button"
                      onClick={onOpenExchangePolicy}
                      className="font-medium text-[#F27C72] underline underline-offset-4 transition hover:opacity-80"
                    >
                      View Exchange Policy &amp; Terms
                    </button>
                  )}
                </div>

                {/* Coupon Checker */}
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setShowCouponCheck((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A7ABB5] transition hover:text-[#F5EFE3]"
                  >
                    <Tag className="h-3.5 w-3.5 text-[#F27C72]" />
                    Have a coupon code?
                  </button>
                  {showCouponCheck && (
                    <div className="mt-2.5 space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Enter code (e.g. TOP100)"
                          className="flex-1 rounded-lg border border-[#303644] bg-[#080B12] px-3 py-2 text-xs uppercase text-[#F5EFE3] placeholder:normal-case placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCheckCoupon()}
                          disabled={checkingCoupon}
                          className="rounded-lg border border-[#F27C72]/50 bg-[#F27C72]/10 px-3.5 py-2 text-xs font-semibold text-[#F27C72] hover:bg-[#F27C72]/20 disabled:opacity-50"
                        >
                          {checkingCoupon ? 'Checking…' : 'Check'}
                        </button>
                      </div>
                      {couponFeedback && (
                        <p className="text-[11px] leading-relaxed text-[#A7ABB5]">
                          {couponFeedback}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Finish */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-[0.14em] text-[#A7ABB5]">
                    Finish
                  </span>
                  <span className="font-medium text-[#F5EFE3]">
                    {BETAEVO_PRODUCT.finishLabel}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  {BETAEVO_PRODUCT.finishSwatches.map((swatch) => (
                    <span
                      key={swatch.label}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#303644] bg-[#080B12] px-3 py-2 text-xs text-[#F5EFE3]"
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-[#303644]"
                        style={{ backgroundColor: swatch.colorHex }}
                        aria-hidden="true"
                      />
                      <span>{swatch.label}</span>
                    </span>
                  ))}
                </div>
              </div>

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
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <MagneticButton
                  type="button"
                  onClick={() => onAddToCart(quantity)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#F27C72] px-6 text-sm font-semibold text-[#080B12] hover:bg-[#E56A60]"
                >
                  <ShoppingBag className="h-4 w-4" strokeWidth={2} />
                  <span>Add to Cart</span>
                </MagneticButton>
                <button
                  type="button"
                  onClick={() => onBuyNow(quantity)}
                  className="inline-flex h-12 flex-1 items-center justify-center rounded-xl border border-[#F5EFE3]/35 bg-transparent px-6 text-sm font-semibold text-[#F5EFE3] transition-colors hover:border-[#F5EFE3] hover:bg-[#10182A]"
                >
                  Buy Now
                </button>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[#A7ABB5]">
                Use code <span className="font-mono text-[#F5EFE3]">TOP100</span> for ₹400 off (first 100 paid orders).
              </p>

              {/* Expandable Specifications */}
              <div className="mt-8 border-t border-[#303644]">
                <button
                  type="button"
                  onClick={() => setSpecsOpen((v) => !v)}
                  aria-expanded={specsOpen}
                  className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-[#F5EFE3]"
                >
                  <span>Specifications</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#A7ABB5] transition-transform duration-200 ${
                      specsOpen ? 'rotate-180 text-[#F27C72]' : ''
                    }`}
                  />
                </button>
                {specsOpen && (
                  <dl className="divide-y divide-[#303644]/70 border-t border-[#303644]/70 pb-4">
                    {BETAEVO_PRODUCT.specs.map((row) => (
                      <div
                        key={row.label}
                        className="flex flex-col justify-between gap-1 py-3 text-xs sm:flex-row sm:items-baseline sm:gap-4"
                      >
                        <dt className="text-[#A7ABB5]">{row.label}</dt>
                        <dd className="font-medium text-[#F5EFE3] sm:text-right">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              {/* Expandable Box Contents */}
              <div className="border-y border-[#303644]">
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
                    {BETAEVO_PRODUCT.inTheBox.map((line) => (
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
