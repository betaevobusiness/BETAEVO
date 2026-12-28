import {
  DEFAULT_SHIPPING_INR,
  DEFAULT_TAX_RATE,
  EXCHANGE_POLICY_TERMS,
  EXCHANGE_WINDOW_DAYS,
  FLAGSHIP_PRICE_INR,
  SUPPORT_EMAIL_PLACEHOLDER,
  TOP100_COUPON,
} from '../config/commerce';
import {
  calculateCheckoutPricing,
  CheckoutPricingResult,
} from '../lib/couponLogic';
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

export type CheckoutPriceCalculation = CheckoutPricingResult;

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
  couponActive?: boolean;
  successfulRedemptions: number;
  maxSuccessfulOrders?: number;
  customerAlreadyRedeemed: boolean;
  shippingInr?: number;
  taxRate?: number;
}): CheckoutPriceCalculation {
  return calculateCheckoutPricing({
    quantity: params.quantity,
    couponCode: params.couponCode,
    couponActive: params.couponActive,
    successfulRedemptions: params.successfulRedemptions,
    maxSuccessfulOrders: params.maxSuccessfulOrders,
    customerAlreadyRedeemed: params.customerAlreadyRedeemed,
    shippingInr: params.shippingInr ?? DEFAULT_SHIPPING_INR,
    taxRate: params.taxRate ?? DEFAULT_TAX_RATE,
  });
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
    couponActive?: boolean;
    successfulRedemptions: number;
    maxSuccessfulOrders?: number;
    customerAlreadyRedeemed: boolean;
    shippingInr?: number;
    taxRate?: number;
  }): Promise<CheckoutPriceCalculation> {
    try {
      const token = await authService.getIdToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/checkout/calculate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          quantity: params.quantity,
          couponCode: params.couponCode || '',
          couponActive: params.couponActive !== false,
          successfulRedemptions: params.successfulRedemptions,
          ...(params.maxSuccessfulOrders !== undefined
            ? { maxSuccessfulOrders: params.maxSuccessfulOrders }
            : {}),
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
