export const COUPON_TOP100_CODE = 'TOP100';
export const COUPON_TOP_SPECIAL_CODE = 'TOP SPECIAL';
export const COUPON_FLAGSHIP_PRICE_INR = 1499;
export const COUPON_TOP100_DISCOUNT_INR = 499;
export const COUPON_TOP100_MAX_SUCCESSFUL_ORDERS = 100;
export const COUPON_TOP_SPECIAL_DISCOUNT_INR = 999;
export const COUPON_TOP_SPECIAL_MAX_SUCCESSFUL_ORDERS = 50;

export interface CouponDefinition {
  code: string;
  docKey: string;
  discountInr: number;
  maxSuccessfulOrders: number;
  perCustomerLimit: number;
  label: string;
}

export const COUPON_CATALOG: Record<string, CouponDefinition> = {
  [COUPON_TOP100_CODE]: {
    code: COUPON_TOP100_CODE,
    docKey: 'TOP100',
    discountInr: COUPON_TOP100_DISCOUNT_INR,
    maxSuccessfulOrders: COUPON_TOP100_MAX_SUCCESSFUL_ORDERS,
    perCustomerLimit: 1,
    label: 'Launch Coupon',
  },
  [COUPON_TOP_SPECIAL_CODE]: {
    code: COUPON_TOP_SPECIAL_CODE,
    docKey: 'TOP_SPECIAL',
    discountInr: COUPON_TOP_SPECIAL_DISCOUNT_INR,
    maxSuccessfulOrders: COUPON_TOP_SPECIAL_MAX_SUCCESSFUL_ORDERS,
    perCustomerLimit: 1,
    label: 'Special Discount Coupon',
  },
};

export function formatCouponAppliedMessage(discountInr: number): string {
  return `Promo code applied successfully! You saved ₹${discountInr}.`;
}

export const COUPON_MESSAGES = {
  applied: formatCouponAppliedMessage(COUPON_TOP100_DISCOUNT_INR),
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

/**
 * Normalizes coupon code: trims outer whitespace, collapses internal runs of
 * whitespace to a single space, and uppercases. Preserves the required space
 * in "TOP SPECIAL" so "TOPSPECIAL" does not match.
 */
export function normalizeCouponCode(code: string | null | undefined): string {
  return (code || '').trim().replace(/\s+/g, ' ').toUpperCase().slice(0, 40);
}

export function getCouponDefinition(
  code: string | null | undefined,
): CouponDefinition | null {
  const normalized = normalizeCouponCode(code);
  if (!normalized) return null;
  return COUPON_CATALOG[normalized] ?? null;
}

export function getCouponDocKey(
  code: string | null | undefined,
): string | null {
  return getCouponDefinition(code)?.docKey ?? null;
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
  const couponDef = getCouponDefinition(rawCode);
  const successfulRedemptions = Math.max(
    0,
    Math.floor(Number(input.successfulRedemptions) || 0),
  );
  const maxSuccessfulOrders = Math.max(
    1,
    Math.floor(
      Number(input.maxSuccessfulOrders) ||
        couponDef?.maxSuccessfulOrders ||
        COUPON_TOP100_MAX_SUCCESSFUL_ORDERS,
    ),
  );
  const couponActive = input.couponActive !== false;

  let appliedCouponCode: string | null = null;
  let discountInr = 0;
  let couponStatus: CouponEvaluationStatus = 'none';
  let couponMessage = '';

  if (rawCode) {
    if (!couponDef || !couponActive) {
      couponStatus = 'invalid';
      couponMessage = COUPON_MESSAGES.invalidOrExpired;
    } else if (input.customerAlreadyRedeemed) {
      couponStatus = 'already_used';
      couponMessage = COUPON_MESSAGES.alreadyUsed;
    } else if (successfulRedemptions >= maxSuccessfulOrders) {
      couponStatus = 'exhausted';
      couponMessage = COUPON_MESSAGES.invalidOrExpired;
    } else {
      appliedCouponCode = couponDef.code;
      discountInr = couponDef.discountInr;
      couponStatus = 'applied';
      couponMessage = formatCouponAppliedMessage(couponDef.discountInr);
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
 * of the given coupon. Unpaid, pending, initiated, failed, and cancelled orders NEVER count.
 */
export function isVerifiedPaidCouponOrder(
  order: {
    paymentStatus?: string | null;
    couponCode?: string | null;
  },
  expectedCode: string,
): boolean {
  const expectedNormalized = normalizeCouponCode(expectedCode);
  return (
    order.paymentStatus === 'PAID' &&
    Boolean(expectedNormalized) &&
    normalizeCouponCode(order.couponCode) === expectedNormalized
  );
}

/**
 * Checks whether an order record represents a completed, verified redemption
 * of TOP100. Unpaid, pending, initiated, failed, and cancelled orders NEVER count.
 */
export function isVerifiedPaidTop100Order(order: {
  paymentStatus?: string | null;
  couponCode?: string | null;
}): boolean {
  return isVerifiedPaidCouponOrder(order, COUPON_TOP100_CODE);
}
