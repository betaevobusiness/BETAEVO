export const COUPON_TOP100_CODE = 'TOP100';
export const COUPON_FLAGSHIP_PRICE_INR = 1499;
export const COUPON_TOP100_DISCOUNT_INR = 499;
export const COUPON_TOP100_MAX_SUCCESSFUL_ORDERS = 100;

export const COUPON_MESSAGES = {
  applied: `Promo code applied successfully! You saved ₹${COUPON_TOP100_DISCOUNT_INR}.`,
  alreadyUsed: 'You have already used this promo code.',
  invalidOrExpired: 'Invalid or expired promo code.',
  paymentNotCompleted:
    'Payment was not completed. Your promo code is still available. You can try again.',
} as const;

export type CouponEvaluationStatus =
  | 'none'
  | 'applied'
  | 'exhausted'
  | 'already_used'
  | 'invalid';

export interface CheckoutPricingInput {
  quantity: number;
  couponCode?: string | null;
  couponActive?: boolean;
  successfulRedemptions: number;
  maxSuccessfulOrders?: number;
  customerAlreadyRedeemed: boolean;
  shippingInr?: number;
  taxRate?: number;
}

export interface CheckoutPricingResult {
  unitPriceInr: number;
  quantity: number;
  subtotalInr: number;
  appliedCouponCode: string | null;
  discountInr: number;
  discountedSubtotalInr: number;
  shippingInr: number;
  taxRate: number;
  taxInr: number;
  finalAmountInr: number;
  couponStatus: CouponEvaluationStatus;
  couponMessage: string;
}

export function normalizeEmail(email: string | null | undefined): string {
  return (email || '').trim().toLowerCase().slice(0, 254);
}

export function normalizeCouponCode(code: string | null | undefined): string {
  return (code || '').trim().toUpperCase().slice(0, 40);
}

/**
 * Pure, deterministic checkout pricing and promo code eligibility evaluator.
 * Never consumes or permanently redeems a coupon — eligibility checks ONLY
 * consider verified successful redemptions passed in by the caller.
 */
export function calculateCheckoutPricing(
  input: CheckoutPricingInput,
): CheckoutPricingResult {
  const rawQty = Number(input.quantity);
  const quantity = Number.isFinite(rawQty)
    ? Math.min(10, Math.max(1, Math.floor(rawQty)))
    : 1;

  const subtotalInr = COUPON_FLAGSHIP_PRICE_INR * quantity;
  const rawCode = normalizeCouponCode(input.couponCode);
  const successfulRedemptions = Math.max(
    0,
    Math.floor(Number(input.successfulRedemptions) || 0),
  );
  const maxSuccessfulOrders = Math.max(
    1,
    Math.floor(
      Number(input.maxSuccessfulOrders) || COUPON_TOP100_MAX_SUCCESSFUL_ORDERS,
    ),
  );
  const couponActive = input.couponActive !== false;

  let appliedCouponCode: string | null = null;
  let discountInr = 0;
  let couponStatus: CouponEvaluationStatus = 'none';
  let couponMessage = '';

  if (rawCode) {
    if (rawCode !== COUPON_TOP100_CODE || !couponActive) {
      couponStatus = 'invalid';
      couponMessage = COUPON_MESSAGES.invalidOrExpired;
    } else if (input.customerAlreadyRedeemed) {
      couponStatus = 'already_used';
      couponMessage = COUPON_MESSAGES.alreadyUsed;
    } else if (successfulRedemptions >= maxSuccessfulOrders) {
      couponStatus = 'exhausted';
      couponMessage = COUPON_MESSAGES.invalidOrExpired;
    } else {
      appliedCouponCode = COUPON_TOP100_CODE;
      discountInr = COUPON_TOP100_DISCOUNT_INR;
      couponStatus = 'applied';
      couponMessage = COUPON_MESSAGES.applied;
    }
  }

  const rawShipping = Number(input.shippingInr ?? 0);
  const shippingInr =
    Number.isFinite(rawShipping) && rawShipping >= 0
      ? Math.min(2000, Math.round(rawShipping))
      : 0;

  const rawTax = Number(input.taxRate ?? 0);
  const taxRate =
    Number.isFinite(rawTax) && rawTax >= 0 && rawTax <= 0.3 ? rawTax : 0;

  const discountedSubtotalInr = Math.max(0, subtotalInr - discountInr);
  const taxInr = Math.round(discountedSubtotalInr * taxRate);
  const finalAmountInr = discountedSubtotalInr + shippingInr + taxInr;

  return {
    unitPriceInr: COUPON_FLAGSHIP_PRICE_INR,
    quantity,
    subtotalInr,
    appliedCouponCode,
    discountInr,
    discountedSubtotalInr,
    shippingInr,
    taxRate,
    taxInr,
    finalAmountInr,
    couponStatus,
    couponMessage,
  };
}

/**
 * Checks whether an order record represents a completed, verified redemption
 * of TOP100. Unpaid, pending, initiated, failed, and cancelled orders NEVER count.
 */
export function isVerifiedPaidTop100Order(order: {
  paymentStatus?: string | null;
  couponCode?: string | null;
}): boolean {
  return (
    order.paymentStatus === 'PAID' &&
    normalizeCouponCode(order.couponCode) === COUPON_TOP100_CODE
  );
}
