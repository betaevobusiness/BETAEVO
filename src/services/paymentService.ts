import {
  DEFAULT_SHIPPING_INR,
  DEFAULT_TAX_RATE,
  EXCHANGE_POLICY_TERMS,
  EXCHANGE_WINDOW_DAYS,
  FLAGSHIP_PRICE_INR,
  SUPPORT_EMAIL_PLACEHOLDER,
  TOP100_COUPON,
} from '../config/commerce';
import { ServiceResult } from '../types/app';
import { authService } from './authService';

export type CheckoutPaymentOptionId =
  | 'upi'
  | 'card'
  | 'netbanking'
  | 'wallets';

export interface CheckoutPaymentOption {
  id: CheckoutPaymentOptionId;
  label: string;
  description: string;
}

export const CHECKOUT_PAYMENT_OPTIONS: CheckoutPaymentOption[] = [
  {
    id: 'upi',
    label: 'UPI',
    description: 'Google Pay, PhonePe, Paytm, BHIM & other UPI apps',
  },
  {
    id: 'card',
    label: 'Credit / Debit Card',
    description: 'Visa, Mastercard, RuPay & Maestro cards',
  },
  {
    id: 'netbanking',
    label: 'Netbanking',
    description: 'Pay directly through major Indian banks',
  },
  {
    id: 'wallets',
    label: 'Wallets',
    description: 'Popular digital wallets',
  },
];

export interface CheckoutPriceCalculation {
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
  couponStatus: 'none' | 'applied' | 'exhausted' | 'already_used' | 'invalid';
  couponMessage: string;
}

export interface PublicCommerceConfig {
  flagshipPriceInr: number;
  top100Code: string;
  top100DiscountInr: number;
  top100MaxSuccessfulOrders: number;
  exchangeWindowDays: number;
  supportEmail: string;
  razorpayConfigured: boolean;
}

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  return ct.toLowerCase().includes('application/json');
}

function calculateCheckoutLocally(params: {
  quantity: number;
  couponCode?: string;
  successfulRedemptions: number;
  customerAlreadyRedeemed: boolean;
  shippingInr?: number;
  taxRate?: number;
}): CheckoutPriceCalculation {
  const rawQty = Number(params.quantity);
  const quantity = Number.isFinite(rawQty)
    ? Math.min(10, Math.max(1, Math.floor(rawQty)))
    : 1;

  const subtotalInr = FLAGSHIP_PRICE_INR * quantity;
  const rawCode = (params.couponCode || '').trim().toUpperCase().slice(0, 40);
  const successfulRedemptions = Math.max(
    0,
    Math.floor(Number(params.successfulRedemptions) || 0),
  );

  let appliedCouponCode: string | null = null;
  let discountInr = 0;
  let couponStatus: CheckoutPriceCalculation['couponStatus'] = 'none';
  let couponMessage = '';

  if (rawCode) {
    if (rawCode !== TOP100_COUPON.code) {
      couponStatus = 'invalid';
      couponMessage = `Coupon "${rawCode}" is not valid.`;
    } else if (successfulRedemptions >= TOP100_COUPON.maxSuccessfulOrders) {
      couponStatus = 'exhausted';
      couponMessage =
        'This coupon has reached its usage limit and is no longer available.';
    } else if (params.customerAlreadyRedeemed) {
      couponStatus = 'already_used';
      couponMessage = 'TOP100 is limited to one eligible use per customer.';
    } else {
      appliedCouponCode = TOP100_COUPON.code;
      discountInr = TOP100_COUPON.discountInr;
      couponStatus = 'applied';
      couponMessage = `TOP100 applied — ₹${TOP100_COUPON.discountInr} discount added.`;
    }
  }

  const rawShipping = params.shippingInr ?? DEFAULT_SHIPPING_INR;
  const shippingInr =
    Number.isFinite(rawShipping) && rawShipping >= 0
      ? Math.min(2000, Math.round(rawShipping))
      : 0;
  const rawTax = params.taxRate ?? DEFAULT_TAX_RATE;
  const taxRate =
    Number.isFinite(rawTax) && rawTax >= 0 && rawTax <= 0.3 ? rawTax : 0;

  const discountedSubtotalInr = Math.max(0, subtotalInr - discountInr);
  const taxInr = Math.round(discountedSubtotalInr * taxRate);
  const finalAmountInr = discountedSubtotalInr + shippingInr + taxInr;

  return {
    unitPriceInr: FLAGSHIP_PRICE_INR,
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

export const paymentService = {
  async getPublicConfig(): Promise<PublicCommerceConfig> {
    try {
      const res = await fetch('/api/config/public');
      if (res.ok && isJsonResponse(res)) {
        return (await res.json()) as PublicCommerceConfig;
      }
    } catch {
      // Fallback to safe defaults when running on static hosting or offline
    }
    return {
      flagshipPriceInr: FLAGSHIP_PRICE_INR,
      top100Code: TOP100_COUPON.code,
      top100DiscountInr: TOP100_COUPON.discountInr,
      top100MaxSuccessfulOrders: TOP100_COUPON.maxSuccessfulOrders,
      exchangeWindowDays: EXCHANGE_WINDOW_DAYS,
      supportEmail: SUPPORT_EMAIL_PLACEHOLDER,
      razorpayConfigured: false,
    };
  },

  async calculateCheckout(params: {
    quantity: number;
    couponCode?: string;
    successfulRedemptions: number;
    customerAlreadyRedeemed: boolean;
    shippingInr?: number;
    taxRate?: number;
  }): Promise<CheckoutPriceCalculation> {
    try {
      const res = await fetch('/api/checkout/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: params.quantity,
          couponCode: params.couponCode || '',
          successfulRedemptions: params.successfulRedemptions,
          customerAlreadyRedeemed: params.customerAlreadyRedeemed,
          shippingInr: params.shippingInr ?? DEFAULT_SHIPPING_INR,
          taxRate: params.taxRate ?? DEFAULT_TAX_RATE,
        }),
      });
      if (res.ok && isJsonResponse(res)) {
        return (await res.json()) as CheckoutPriceCalculation;
      }
    } catch {
      // Fall back to deterministic client calculation on static hosting
    }
    return calculateCheckoutLocally(params);
  },

  async createRazorpayOrder(orderId: string, amountInr: number): Promise<ServiceResult> {
    const token = await authService.getIdToken();
    if (!token) {
      return {
        ok: false,
        configured: false,
        message: 'Please sign in before initiating payment.',
      };
    }

    try {
      const res = await fetch('/api/payments/razorpay/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId, amountInr }),
      });
      if (!isJsonResponse(res)) {
        return {
          ok: false,
          configured: false,
          message:
            'Online payment collection is pending activation. Your order has been saved with Pending Payment status; no payment was collected.',
        };
      }
      const data = (await res.json().catch(() => ({}))) as Partial<ServiceResult>;
      return {
        ok: Boolean(res.ok && data.ok),
        configured: Boolean(data.configured),
        message:
          data.message || 'Online payment integration is pending activation.',
      };
    } catch {
      return {
        ok: false,
        configured: false,
        message:
          'Online payment collection is pending activation. Your order has been saved with Pending Payment status; no payment was collected.',
      };
    }
  },

  async verifyRazorpaySignature(payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<ServiceResult> {
    const token = await authService.getIdToken();
    if (!token) {
      return { ok: false, configured: false, message: 'Authentication required.' };
    }
    try {
      const res = await fetch('/api/payments/razorpay/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!isJsonResponse(res)) {
        return {
          ok: false,
          configured: false,
          message: 'Payment verification server is not active on static hosting.',
        };
      }
      const data = (await res.json().catch(() => ({}))) as Partial<ServiceResult>;
      return {
        ok: Boolean(res.ok && data.ok),
        configured: Boolean(data.configured),
        message:
          data.message ||
          (res.ok
            ? 'Payment verification completed.'
            : 'Unable to verify payment right now.'),
      };
    } catch {
      return {
        ok: false,
        configured: false,
        message: 'Unable to reach payment verification server right now.',
      };
    }
  },

  getDefaultExchangePolicyTerms(): string[] {
    return EXCHANGE_POLICY_TERMS;
  },
};
