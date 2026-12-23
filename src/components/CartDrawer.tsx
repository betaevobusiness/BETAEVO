import { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatInr } from '../config/commerce';
import {
  getCartItemKey,
  getProductVariant,
  PRODUCT_VARIANTS,
} from '../data/product';
import { AppView, CartItem, ProductVariantId } from '../types/app';
import { ProductPhoto } from './ProductPhoto';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (
    productId: string,
    variantId: ProductVariantId,
    nextQty: number,
  ) => void;
  onChangeItemVariant: (
    productId: string,
    fromVariantId: ProductVariantId,
    toVariantId: ProductVariantId,
  ) => void;
  onRemoveItem: (productId: string, variantId: ProductVariantId) => void;
  onNavigate: (view: AppView) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onChangeItemVariant,
  onRemoveItem,
  onNavigate,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const hasPricedItems =
    items.length > 0 && items.every((item) => item.unitPrice !== null);
  const subtotal = hasPricedItems
    ? items.reduce(
        (sum, item) => sum + (item.unitPrice ?? 0) * item.quantity,
        0,
      )
    : null;
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        className="absolute inset-0 bg-[#05070D]/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#303644] bg-[#080B12] text-[#F5EFE3]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#303644] px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#F27C72]" />
            <h2 className="font-display text-base font-bold text-[#F5EFE3]">
              Shopping Bag
            </h2>
            <span className="font-mono text-xs text-[#A7ABB5] tabular-nums">
              ({totalCount})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#303644] bg-[#151C2B] text-[#F5EFE3] transition-colors hover:border-[#F5EFE3]/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#303644] bg-[#151C2B] text-[#A7ABB5]">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <p className="font-display mt-5 text-lg font-bold text-[#F5EFE3]">
                Your bag is empty
              </p>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#A7ABB5]">
                Add BETAEVO Wireless Earbuds to get started.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('product-detail');
                }}
                className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-[#F27C72] px-6 text-xs font-semibold text-[#080B12] transition-colors hover:bg-[#E56A60]"
              >
                Explore BE-001
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#303644]">
              {items.map((item) => {
                const itemKey = getCartItemKey(item);
                const variant = getProductVariant(item.variantId);
                return (
                  <li key={itemKey} className="flex gap-4 py-5 first:pt-0">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#303644] bg-[#151C2B]">
                      <ProductPhoto
                        src={item.imageSrc || variant.thumbnailSrc}
                        kind={item.imageKind}
                        alt={`${item.name} — ${item.colourName || variant.colourName}`}
                        imgClassName="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-[#F5EFE3]">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() =>
                              onRemoveItem(item.productId, item.variantId)
                            }
                            aria-label={`Remove ${item.name} (${item.colourName || variant.colourName})`}
                            className="text-[#A7ABB5] transition-colors hover:text-[#F27C72]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#F5EFE3]/90">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-[#F5EFE3]/25"
                            style={{
                              background: `linear-gradient(135deg, ${variant.swatchColors[0]} 50%, ${variant.swatchColors[1]} 50%)`,
                            }}
                            aria-hidden="true"
                          />
                          <span>{item.colourName || variant.colourName}</span>
                        </p>
                        <p className="mt-1 font-mono text-xs text-[#F5EFE3]/90 tabular-nums">
                          {formatInr(item.unitPrice * item.quantity)}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {PRODUCT_VARIANTS.map((opt) => {
                          const isSelected = opt.variantId === item.variantId;
                          return (
                            <button
                              key={opt.variantId}
                              type="button"
                              onClick={() =>
                                onChangeItemVariant(
                                  item.productId,
                                  item.variantId,
                                  opt.variantId,
                                )
                              }
                              aria-pressed={isSelected}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors ${
                                isSelected
                                  ? 'border-[#F27C72] bg-[#F27C72]/10 text-[#F5EFE3]'
                                  : 'border-[#303644] bg-[#151C2B] text-[#A7ABB5] hover:border-[#F5EFE3]/40 hover:text-[#F5EFE3]'
                              }`}
                            >
                              <span
                                className="inline-block h-2 w-2 rounded-full border border-[#F5EFE3]/20"
                                style={{
                                  background: `linear-gradient(135deg, ${opt.swatchColors[0]} 50%, ${opt.swatchColors[1]} 50%)`,
                                }}
                                aria-hidden="true"
                              />
                              <span>{opt.colourName}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg border border-[#303644] bg-[#151C2B]">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(
                                item.productId,
                                item.variantId,
                                Math.max(1, item.quantity - 1),
                              )
                            }
                            aria-label={`Decrease quantity for ${item.name} (${item.colourName || variant.colourName})`}
                            className="flex h-8 w-8 items-center justify-center text-[#F5EFE3] transition-colors hover:text-[#F27C72]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[2rem] text-center font-mono text-xs font-medium text-[#F5EFE3] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(
                                item.productId,
                                item.variantId,
                                Math.min(10, item.quantity + 1),
                              )
                            }
                            aria-label={`Increase quantity for ${item.name} (${item.colourName || variant.colourName})`}
                            className="flex h-8 w-8 items-center justify-center text-[#F5EFE3] transition-colors hover:text-[#F27C72]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="font-mono text-[10px] text-[#A7ABB5]">
                          {item.sku}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#303644] bg-[#10182A] px-6 py-5">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7ABB5]">
                Subtotal
              </span>
              <span className="font-display text-base font-bold text-[#F5EFE3] tabular-nums">
                {subtotal !== null ? formatInr(subtotal) : '—'}
              </span>
            </div>
            <p className="mt-2 text-xs text-[#A7ABB5]">
              Apply <span className="font-mono text-[#F5EFE3]">TOP100</span> at checkout for ₹400 off (first 100 paid orders).
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('checkout');
              }}
              className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#F27C72] px-6 text-sm font-semibold text-[#080B12] transition-colors hover:bg-[#E56A60]"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
