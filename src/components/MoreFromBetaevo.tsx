import { ArrowUpRight } from 'lucide-react';
import { getProductVariant, PRODUCT_CATALOG } from '../data/product';
import { AppView, ProductVariantId } from '../types/app';
import { ProductPhoto } from './ProductPhoto';

interface MoreFromBetaevoProps {
  standalone?: boolean;
  bgClass?: string;
  selectedVariantId?: ProductVariantId;
  onNavigate: (view: AppView) => void;
}

export function MoreFromBetaevo({
  standalone = false,
  bgClass = 'bg-[#080B12]',
  selectedVariantId,
  onNavigate,
}: MoreFromBetaevoProps) {
  const availableItems = PRODUCT_CATALOG.filter(
    (item) => item.status === 'AVAILABLE',
  );
  const activeVariant = getProductVariant(selectedVariantId);

  if (availableItems.length === 0) return null;

  return (
    <section
      id="products-lineup"
      className={`${bgClass} border-t border-[#303644]/60 text-[#F5EFE3] ${
        standalone ? 'min-h-[80svh] pb-28 pt-32 sm:pt-36' : 'py-20 sm:py-24'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 className="font-display font-display-tracking text-3xl font-extrabold leading-[1.05] text-[#F5EFE3] sm:text-5xl">
            {standalone ? 'BETAEVO Wireless Earbuds' : 'The Product'}
          </h2>
          {standalone && (
            <span className="font-mono text-xs text-[#A7ABB5] tabular-nums">
              {activeVariant.sku}
            </span>
          )}
        </div>

        <div
          className={`mt-10 grid gap-6 ${
            availableItems.length === 1
              ? 'grid-cols-1'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {availableItems.map((item) => {
            const displayImageSrc =
              item.productId === 'betaevo-wireless-earbuds'
                ? activeVariant.thumbnailSrc
                : item.imageSrc;
            const displayImageAlt =
              item.productId === 'betaevo-wireless-earbuds'
                ? activeVariant.media[0]?.alt || item.imageAlt
                : item.imageAlt;
            const displaySku =
              item.productId === 'betaevo-wireless-earbuds'
                ? activeVariant.sku
                : item.sku;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate('product-detail')}
                className={`group overflow-hidden rounded-2xl border border-[#303644] bg-[#151C2B] text-left transition-colors hover:border-[#F27C72] ${
                  availableItems.length === 1
                    ? 'grid grid-cols-1 items-center md:grid-cols-12'
                    : 'flex h-full flex-col'
                }`}
              >
                <div
                  className={`relative aspect-[16/10] w-full overflow-hidden bg-[#080B12] ${
                    availableItems.length === 1 ? 'md:col-span-7' : ''
                  }`}
                >
                  {item.imageKind && (
                    <ProductPhoto
                      key={displayImageSrc || item.id}
                      src={displayImageSrc}
                      kind={item.imageKind}
                      alt={displayImageAlt}
                      priority={standalone}
                      imgClassName="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  )}
                </div>

                <div
                  className={`flex flex-col justify-between p-6 sm:p-8 ${
                    availableItems.length === 1 ? 'md:col-span-5 md:p-10' : 'flex-1'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#F27C72] tabular-nums">
                        {displaySku}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-[#A7ABB5] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F27C72]" />
                    </div>
                    <h3 className="font-display mt-3 text-2xl font-bold text-[#F5EFE3] sm:text-3xl">
                      {item.name}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#A7ABB5]">
                      {item.subtitle}
                    </p>
                  </div>

                  <div className="mt-8 flex items-center justify-between border-t border-[#303644] pt-5">
                    <span className="font-display text-2xl font-bold text-[#F5EFE3] tabular-nums">
                      {item.priceLabel}
                    </span>
                    <span className="text-sm font-semibold text-[#F27C72]">
                      View Product →
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
