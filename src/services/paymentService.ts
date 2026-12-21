import {
  DEFAULT_SHIPPING_INR,
  DEFAULT_TAX_RATE,
  EXCHANGE_POLICY_TERMS,
  EXCHANGE_WINDOW_DAYS,
  SUPPORT_EMAIL_PLACEHOLDER,
  TOP100_COUPON,
} from '../config/commerce';
import { PaymentMethodId, ServiceResult } from '../types/app';
import { authService } from './authService';

export interface PaymentGatewayOption {
  id: PaymentMethodId;
  label: string;
  description: string;
}

export const PAYMENT_GATEWAYS: PaymentGatewayOption[] = [
  {
    id: 'razorpay',
    label: 'Razorpay',
    description:
      'Primary planned gateway — UPI, cards, netbanking & wallets (integration pending)',
  },
  {
    id: 'stripe',
    label: 'Stripe',
    description: 'Alternative hosted global checkout (pending activation)',
  },
  {
    id: 'cashfree',
    label: 'Cashfree',
    description: 'Alternative hosted domestic checkout (pending activation)',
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

export const paymentService = {
  async getPublicConfig(): Promise<PublicCommerceConfig> {
    try {
      const res = await fetch('/api/config/public');
      if (res.ok) return (await res.json()) as PublicCommerceConfig;
    } catch {
      // Fallback to safe defaults when server status is unreachable
    }
    return {
      flagshipPriceInr: 1499,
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
    if (!res.ok) {
      throw new Error('Unable to calculate checkout total right now.');
    }
    return (await res.json()) as CheckoutPriceCalculation;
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

    const res = await fetch('/api/payments/razorpay/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ orderId, amountInr }),
    });
    const data = (await res.json().catch(() => ({}))) as Partial<ServiceResult>;
    return {
      ok: Boolean(res.ok && data.ok),
      configured: Boolean(data.configured),
      message:
        data.message ||
        'Razorpay payment gateway integration is pending activation.',
    };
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
    const res = await fetch('/api/payments/razorpay/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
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
  },

  getDefaultExchangePolicyTerms(): string[] {
    return EXCHANGE_POLICY_TERMS;
  },
};
