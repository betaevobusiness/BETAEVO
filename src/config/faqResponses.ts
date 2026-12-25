import {
  EXCHANGE_WINDOW_DAYS,
  FLAGSHIP_NAME,
  FLAGSHIP_PRICE_INR,
  formatInr,
  SUPPORT_EMAIL_PLACEHOLDER,
  SUPPORT_RESPONSE_SLA,
  TOP100_COUPON,
} from './commerce';

export interface PredefinedFaqEntry {
  id: string;
  category: string;
  question: string;
  answer: string;
  /** Keywords/phrases that reliably match this FAQ when the query is NOT personal or reporting an active issue. */
  phrases: string[];
  /** Require all groups in at least one entry to match for precision. */
  keywordGroups?: string[][];
}

/**
 * Editable predefined FAQ responses for BETAEVO Customer Support.
 * Add, update, or remove entries here to serve instant answers without calling the AI API.
 */
export const PREDEFINED_FAQS: PredefinedFaqEntry[] = [
  {
    id: 'product-price',
    category: 'Product Price',
    question: 'What is the product price?',
    answer: `${FLAGSHIP_NAME} are priced at ${formatInr(FLAGSHIP_PRICE_INR)}.`,
    phrases: [
      'product price',
      'what is the price',
      'how much',
      'price of',
      'cost of',
      'earbuds price',
      'mrp',
    ],
    keywordGroups: [['price'], ['cost']],
  },
  {
    id: 'product-info',
    category: 'Product Information',
    question: `Tell me about ${FLAGSHIP_NAME}.`,
    answer: `${FLAGSHIP_NAME} feature an open-ear C-bridge clip-on design with a USB-C charging case. Available in White / Chrome, Black, and Champagne Gold, priced at ${formatInr(FLAGSHIP_PRICE_INR)}.`,
    phrases: [
      'product information',
      'about the product',
      'about earbuds',
      'tell me about',
      'what is betaevo buds',
      'what is betaevo',
      'product details',
      'specs',
      'specification',
      'finish',
      'colour',
      'color',
    ],
  },
  {
    id: 'how-to-order',
    category: 'How to Place an Order',
    question: 'How do I place an order?',
    answer: `Open the ${FLAGSHIP_NAME} page, select your colour and quantity, and click Pre Book or Add to Cart. Sign in, enter or pick your delivery address, apply any eligible coupon code at checkout, and complete your order.`,
    phrases: [
      'how to place an order',
      'how do i place an order',
      'how to order',
      'how do i order',
      'how to buy',
      'how do i buy',
      'place an order',
    ],
  },
  {
    id: 'payment-info',
    category: 'Payment Information',
    question: 'How do I pay for my order?',
    answer:
      'Enter your delivery address and click Proceed to Payment to pay securely via UPI, cards, netbanking, or wallets. No extra step is needed after paying — card numbers and CVVs are never stored on this website.',
    phrases: [
      'payment information',
      'how do i pay',
      'how to pay',
      'payment method',
      'payment options',
      'upi',
      'netbanking',
      'wallet',
      'cash on delivery',
    ],
    keywordGroups: [['card'], ['cod']],
  },
  {
    id: 'top100-coupon',
    category: 'Coupon Code',
    question: 'How do I check a specific coupon code?',
    answer: `${TOP100_COUPON.code} provides ${formatInr(TOP100_COUPON.discountInr)} off at checkout while eligible slots remain (limited to ${TOP100_COUPON.maxSuccessfulOrders} successful paid orders, 1 per customer).`,
    phrases: ['top100', 'top 100'],
  },
  {
    id: 'general-coupon',
    category: 'Coupon Code',
    question: 'Do you accept coupon codes?',
    answer:
      'Yes. During checkout, enter your coupon code in the "Have a coupon code?" field and click APPLY to check eligibility.',
    phrases: [
      'coupon',
      'promo code',
      'discount code',
      'how do i use coupon',
      'offer code',
    ],
    keywordGroups: [['discount']],
  },
  {
    id: 'order-tracking',
    category: 'Order Tracking',
    question: 'How can I track my order?',
    answer:
      'You can track your order by visiting Profile → My Orders. Select your order to view its latest status and available tracking details.',
    phrases: [
      'how can i track',
      'how to track',
      'how do i track',
      'track my order',
      'order tracking',
      'where to track',
      'tracking link',
    ],
  },
  {
    id: 'exchange-policy',
    category: '15-Day Exchange Policy',
    question: 'What is the exchange policy?',
    answer: `BETAEVO offers a ${EXCHANGE_WINDOW_DAYS}-day exchange window from the date of delivery, subject to our exchange terms and conditions. Please visit My Orders to submit an exchange request.`,
    phrases: [
      'exchange policy',
      '15-day exchange',
      '15 day exchange',
      'return policy',
      'refund policy',
      'can i return',
      'can i get a refund',
    ],
    keywordGroups: [['refund'], ['return']],
  },
  {
    id: 'how-to-exchange',
    category: 'How to Request an Exchange',
    question: 'How do I request an exchange?',
    answer: `Go to Profile → My Orders, open your delivered order within ${EXCHANGE_WINDOW_DAYS} days of delivery, and click Request Exchange. Include the reason, description, and required photo/video evidence.`,
    phrases: [
      'how to request an exchange',
      'how do i request an exchange',
      'how to exchange',
      'how do i exchange',
      'submit an exchange',
      'when can i request an exchange',
      'request exchange',
    ],
  },
  {
    id: 'damaged-defective-info',
    category: 'Damaged or Defective Product',
    question: 'What should I do if a product arrives damaged or defective?',
    answer: `If an order arrives damaged, defective, or dysfunctional, submit an exchange request from Profile → My Orders within ${EXCHANGE_WINDOW_DAYS} days of delivery with clear photographs and video evidence for review.`,
    phrases: [
      'what if my product arrives damaged',
      'if a product is damaged',
      'damaged policy',
      'defective policy',
      'what to do if damaged',
      'evidence required',
    ],
  },
  {
    id: 'help-support',
    category: 'Help & Support',
    question: 'How can I reach BETAEVO support?',
    answer: `Visit Profile → Help & Support to raise a ticket, or email ${SUPPORT_EMAIL_PLACEHOLDER}. ${SUPPORT_RESPONSE_SLA}`,
    phrases: [
      'contact email',
      'support email',
      'support hours',
      'how to contact',
      'how do i contact',
      'how can i reach',
      'customer care',
      'help & support',
    ],
  },
];

/**
 * Terms that indicate the customer wants live account/order data,
 * is reporting an active problem, or needs human escalation.
 * These MUST bypass static FAQs and route through the backend AI / escalation flow.
 */
const PERSONAL_OR_ESCALATION_PATTERNS = [
  /\bmy order status\b/i,
  /\bwhere is my order\b/i,
  /\bstatus of my order\b/i,
  /\bwhen will my order\b/i,
  /\bcheck my order\b/i,
  /\bbeord[-_]/i,
  /\bbeex[-_]/i,
  /\bnot working\b/i,
  /\bbroken\b/i,
  /\bstopped working\b/i,
  /\barrived damaged\b/i,
  /\bgot damaged\b/i,
  /\breceived damaged\b/i,
  /\breceived (a )?defective\b/i,
  /\bwrong (item|product|order)\b/i,
  /\bincorrect (item|product|order)\b/i,
  /\bmissing (item|part|earbud|case|cable)\b/i,
  /\bpayment failed\b/i,
  /\bcharged twice\b/i,
  /\bdouble charged\b/i,
  /\bmoney deducted\b/i,
  /\bbilling\b/i,
  /\bspeak to\b/i,
  /\btalk to\b/i,
  /\bhuman\b/i,
  /\bagent\b/i,
  /\bcall me\b/i,
  /\bescalat/i,
  /\bcomplain/i,
  /\bneed help from your support team\b/i,
  /\bhelp from (your )?team\b/i,
  /\bdisappointed\b/i,
  /\bangry\b/i,
  /\bunacceptable\b/i,
  /\balready submitted\b/i,
  /\bexchange status\b/i,
];

function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchPredefinedFaq(query: string): PredefinedFaqEntry | null {
  const cleaned = normalizeQuery(query);
  if (!cleaned || cleaned.length > 180) return null;

  // Never short-circuit personal lookups, active defect reports, or escalations.
  for (const pattern of PERSONAL_OR_ESCALATION_PATTERNS) {
    if (pattern.test(query)) return null;
  }

  for (const entry of PREDEFINED_FAQS) {
    if (entry.phrases.some((phrase) => cleaned.includes(phrase))) {
      return entry;
    }
  }

  for (const entry of PREDEFINED_FAQS) {
    if (
      entry.keywordGroups?.some((group) =>
        group.every((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(cleaned)),
      )
    ) {
      return entry;
    }
  }

  return null;
}

export const QUICK_FAQ_PROMPTS = [
  'What is the product price?',
  'What is the exchange policy?',
  'How can I track my order?',
  'How do I place an order?',
  'I need help from your support team',
] as const;
