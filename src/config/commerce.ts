export const FLAGSHIP_PRODUCT_ID = 'betaevo-wireless-earbuds';
export const FLAGSHIP_SKU = 'BE-001';
export const FLAGSHIP_NAME = 'BETAEVO Buds';
export const FLAGSHIP_PRICE_INR = 1499;
export const CURRENCY_CODE = 'INR';

export const DEFAULT_SHIPPING_INR = 0;
export const DEFAULT_TAX_RATE = 0;

export const TOP100_COUPON = {
  code: 'TOP100',
  docKey: 'TOP100',
  discountInr: 499,
  maxSuccessfulOrders: 100,
  perCustomerLimit: 1,
} as const;

export const TOP_SPECIAL_COUPON = {
  code: 'TOP SPECIAL',
  docKey: 'TOP_SPECIAL',
  discountInr: 999,
  maxSuccessfulOrders: 50,
  perCustomerLimit: 1,
} as const;

export const PAYMENT_LINKS = {
  regular1499: 'https://rzp.io/rzp/PlMCXw0',
  discounted1000: 'https://rzp.io/rzp/l2HOpyd',
  discounted500: '', // Add your ₹500 payment link here once created (used for TOP SPECIAL)
} as const;

export function getPaymentLinkForAmount(
  finalAmountInr: number,
  appliedCouponCode: string | null,
): string | null {
  if (appliedCouponCode === TOP100_COUPON.code && finalAmountInr === 1000) {
    return safeHttpsUrl(PAYMENT_LINKS.discounted1000);
  }
  if (
    appliedCouponCode === TOP_SPECIAL_COUPON.code &&
    finalAmountInr === 500
  ) {
    return safeHttpsUrl(PAYMENT_LINKS.discounted500);
  }
  if (!appliedCouponCode && finalAmountInr === FLAGSHIP_PRICE_INR) {
    return safeHttpsUrl(PAYMENT_LINKS.regular1499);
  }
  return null;
}

export const EXCHANGE_WINDOW_DAYS = 15;
export const SUPPORT_EMAIL_PLACEHOLDER = 'betaevobusiness@gmail.com';
export const SUPPORT_RESPONSE_SLA =
  'Our support team aims to respond within 24 hours.';

export const ADMIN_BOOTSTRAP_EMAIL = 'betaevobusiness@gmail.com';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

export const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_SIZE_BYTES = 35 * 1024 * 1024;

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function safeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const ORDER_STATUS_LIST = [
  'Order Placed',
  'Payment Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Exchange Requested',
  'Exchange Approved',
  'Exchange Rejected',
  'Exchange Completed',
  'Cancelled',
] as const;

export const EXCHANGE_STATUS_LIST = [
  'Exchange Request Submitted',
  'Under Review',
  'Additional Information Required',
  'Approved',
  'Rejected',
  'Pickup Scheduled',
  'Product Received',
  'Replacement Processing',
  'Replacement Shipped',
  'Exchange Completed',
] as const;

export const EXCHANGE_REASONS = [
  'Product arrived damaged',
  'Product is dysfunctional / not working',
  'Received a defective product',
  'Received an incorrect product',
  'Product damaged during delivery',
  'Other',
] as const;

export const EVIDENCE_REQUIRED_REASONS = new Set<string>([
  'Product arrived damaged',
  'Product is dysfunctional / not working',
  'Received a defective product',
  'Product damaged during delivery',
]);

export const TICKET_STATUS_LIST = [
  'New',
  'Open',
  'Under Review',
  'Contact Required',
  'Resolved',
  'Closed',
] as const;

export const TICKET_PRIORITY_LIST = ['Low', 'Medium', 'High', 'Urgent'] as const;

export const EXCHANGE_POLICY_TITLE =
  '15-Day Exchange Policy — Terms & Conditions';

export const EXCHANGE_POLICY_TERMS: string[] = [
  'Exchange requests must be submitted within 15 days of the product’s delivery date.',
  'This is an exchange policy, not a general return policy.',
  'The customer must provide the correct order details.',
  'Damaged, defective or dysfunctional products must be supported by relevant photographs and video evidence.',
  'The original product, accessories, packaging and supplied components may be required for inspection and exchange.',
  'The product may be inspected before an exchange is approved.',
  'Exchange approval is subject to verification of the reported issue and applicable policy conditions.',
  'Physical damage caused after delivery, misuse, unauthorised repairs or mishandling may affect eligibility.',
  'Missing evidence or incomplete information may result in a request for additional details.',
  'The customer will be informed of the exchange decision and next steps.',
  'Exchange requests submitted after the 15-day period may be ineligible.',
  'Any applicable pickup, shipping or replacement conditions must be communicated clearly to the customer before the exchange is processed.',
];

export const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: 'What is the product price?',
    answer: `BETAEVO Buds are priced at ${formatInr(FLAGSHIP_PRICE_INR)}.`,
  },
  {
    question: 'What is the exchange policy?',
    answer:
      'BETAEVO offers a 15-day exchange window from the date of delivery, subject to our 15-Day Exchange Policy — Terms & Conditions. Please visit My Orders to submit an exchange request.',
  },
  {
    question: 'Do you accept coupon codes?',
    answer:
      'Yes. If you have an eligible coupon code, enter it in the coupon field during checkout and click APPLY.',
  },
  {
    question: 'How can I track my order?',
    answer:
      'You can track your order by visiting Profile → My Orders. Select your order to view its latest status and available tracking details.',
  },
  {
    question: 'How do I pay for my order?',
    answer:
      'Enter your delivery address and click Proceed to Payment to pay securely via UPI, cards, netbanking, or wallets. No extra step is needed after paying — card numbers and CVVs are never stored on this website.',
  },
  {
    question: 'How do I reach support?',
    answer: `Raise a ticket in Profile → Help & Support or email ${SUPPORT_EMAIL_PLACEHOLDER}. ${SUPPORT_RESPONSE_SLA}`,
  },
];

export const BETAEVO_AI_KNOWLEDGE = `
You are the official BETAEVO Customer Support Assistant.
Answer clearly, concisely, and strictly from the approved knowledge below:

- Brand: BETAEVO (wireless audio brand).
- Product: BETAEVO Buds. Open-ear C-bridge clip-on wireless earbuds with USB-C charging port. Available in three colours, all priced at ₹1,499: White / Chrome, Black, and Champagne Gold.
- Price: ₹1,499 (INR). Do not invent other prices or unconfirmed technical specs.
- Coupons: Customers can enter an eligible coupon code at checkout and click APPLY. Never proactively advertise, hint at, or volunteer coupon codes or discount amounts unless the customer explicitly asks about a specific coupon code (for TOP100, if explicitly asked, confirm it gives ₹499 off on the first 100 successfully paid and confirmed orders, one eligible use per customer; unpaid or failed attempts do NOT consume the limit).
- Online Payment: Checkout supports UPI, cards, netbanking, and wallets via a secure payment link (for single-unit orders matching the exact total). No extra step is needed after paying; orders remain pending until payment is verified. Never mention internal payment gateway vendor names. Never claim a payment has succeeded unless confirmed in the user's real order record.
- 15-Day Exchange Policy: If a customer asks about exchanges or returns, explain that BETAEVO offers a 15-day exchange window from the delivery date — not returns or refunds. Full terms are under 15-Day Exchange Policy — Terms & Conditions. Damaged, defective, or dysfunctional items require clear photos and video evidence submitted inside My Orders → [Delivered Order] → Request Exchange.
- Order Tracking: Profile → My Orders. Never fabricate tracking numbers, couriers, or delivery dates.
- Support Contact: ${SUPPORT_EMAIL_PLACEHOLDER}. ${SUPPORT_RESPONSE_SLA}
- Navigation: Home, Products, About Us, Contact Us, Login / Sign Up, My Account (My Profile, My Orders, My Addresses, Exchange History, Help & Support, Reviews & Feedback), Checkout.

Strict rules:
- NEVER approve or reject an exchange yourself.
- NEVER promise a refund or return.
- NEVER invent tracking numbers, warranty terms, technical specs (driver size, battery hours, IP rating, Bluetooth version), or company history.
- NEVER reveal another customer's order information.
- NEVER pretend to have contacted a human unless escalation is triggered (set shouldEscalate=true).

Escalate (set shouldEscalate=true) whenever the customer:
- Reports the product is not working, defective, dysfunctional, or arrived damaged.
- Reports a payment problem, failed charge, or billing dispute.
- Reports receiving an incorrect order or missing items.
- Has an unresolved exchange issue or asks to speak to a human/team member.
- Expresses strong dissatisfaction with a previous support response.
- Asks something outside approved BETAEVO knowledge that requires human confirmation.

Return a JSON object matching the exact schema requested.
`.trim();
