import {
  EXCHANGE_STATUS_LIST,
  ORDER_STATUS_LIST,
  TICKET_PRIORITY_LIST,
  TICKET_STATUS_LIST,
} from '../config/commerce';

export type AppView =
  | 'home'
  | 'products'
  | 'product-detail'
  | 'about'
  | 'contact'
  | 'login'
  | 'signup'
  | 'account'
  | 'checkout'
  | 'admin';

export type ProductStatus = 'AVAILABLE' | 'LAUNCHING_SOON';
export type StudioPhotoKind = 'open-case' | 'closed-case' | 'earbuds-macro';
export type ProductVariantId = 'white-chrome' | 'black' | 'champagne-gold';
export type OrderStatus = (typeof ORDER_STATUS_LIST)[number];
export type ExchangeStatus = (typeof EXCHANGE_STATUS_LIST)[number];
export type TicketStatus = (typeof TICKET_STATUS_LIST)[number];
export type TicketPriority = (typeof TICKET_PRIORITY_LIST)[number];
export type PaymentStatus =
  | 'PENDING_PAYMENT'
  | 'PAYMENT_INITIATED'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED';

export interface ProductMediaItem {
  id: string;
  label: string;
  alt: string;
  kind: StudioPhotoKind;
  src: string | null;
}

export interface ProductSpecRow {
  label: string;
  value: string;
}

export type ProductFeatureSpecIcon =
  | 'bluetooth'
  | 'waveform'
  | 'mic'
  | 'zap'
  | 'hand'
  | 'volume'
  | 'battery'
  | 'droplets'
  | 'gamepad'
  | 'smartphone';

export type ProductFeatureSpecStatus = 'confirmed' | 'unconfirmed' | 'hidden';

export interface ProductFeatureSpec {
  id: string;
  title: string;
  value: string | null;
  icon: ProductFeatureSpecIcon;
  column: 'left' | 'right';
  status: ProductFeatureSpecStatus;
}

export interface ProductVariant {
  variantId: ProductVariantId;
  colourName: string;
  finishLabel: string;
  sku: string;
  swatchColors: string[];
  thumbnailSrc: string;
  heroImageSrc: string;
  availabilityLabel: string;
  media: ProductMediaItem[];
  inTheBoxFinishLine: string;
  caseFinishSpec: string;
  tagline: string;
}

export interface BetaevoProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  tagline: string;
  overview: string;
  defaultVariantId: ProductVariantId;
  variants: ProductVariant[];
  finishLabel: string;
  finishSwatches: { label: string; colorHex: string }[];
  unitPrice: number;
  currency: string;
  pricePlaceholderLabel: string;
  availabilityLabel: string;
  shippingLabel: string;
  shippingFee: number;
  media: ProductMediaItem[];
  specs: ProductSpecRow[];
  featureSpecs: ProductFeatureSpec[];
  inTheBox: string[];
}

export interface CatalogItem {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  status: ProductStatus;
  badgeLabel: string;
  priceLabel: string;
  imageSrc: string | null;
  imageKind: StudioPhotoKind | null;
  imageAlt: string;
  productId?: string;
}

export interface CartItem {
  productId: string;
  variantId: ProductVariantId;
  colourName: string;
  sku: string;
  name: string;
  finishLabel: string;
  unitPrice: number;
  pricePlaceholderLabel: string;
  quantity: number;
  imageSrc: string | null;
  imageKind: StudioPhotoKind;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  photoURL?: string | null;
  isAdmin?: boolean;
  createdAt?: string;
}

export interface DeliveryAddress {
  id: string;
  userId: string;
  fullName: string;
  mobile: string;
  houseNo: string;
  street: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderTimelineEntry {
  status: string;
  note: string;
  timestamp: string;
}

export interface OrderItemSnapshot {
  productId: string;
  variantId?: ProductVariantId;
  colourName?: string;
  sku: string;
  name: string;
  finishLabel: string;
  quantity: number;
  unitPriceInr: number;
  imageSrc: string | null;
}

export interface OrderRecord {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItemSnapshot[];
  shippingAddress: Omit<DeliveryAddress, 'id' | 'userId' | 'isDefault' | 'createdAt' | 'updatedAt'>;
  subtotalInr: number;
  couponCode: string | null;
  discountInr: number;
  shippingInr: number;
  taxInr: number;
  finalAmountInr: number;
  paymentMethod: PaymentMethodId;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
  paidAt: string | null;
  orderStatus: OrderStatus;
  trackingNumber: string | null;
  trackingUrl: string | null;
  deliveredAt: string | null;
  exchangeDeadlineAt: string | null;
  timeline: OrderTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface ExchangeEvidenceFile {
  fileId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'video';
}

export interface ExchangeHistoryEntry {
  status: ExchangeStatus;
  note: string;
  timestamp: string;
  actor: 'customer' | 'admin';
}

export interface ExchangeRecord {
  id: string;
  orderId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productId: string;
  productName: string;
  quantity: number;
  orderDate: string;
  deliveredAt: string;
  exchangeDeadlineAt: string;
  shippingAddress: Omit<DeliveryAddress, 'id' | 'userId' | 'isDefault' | 'createdAt' | 'updatedAt'>;
  reason: string;
  description: string;
  evidenceFiles: ExchangeEvidenceFile[];
  status: ExchangeStatus;
  rejectionReason: string | null;
  adminResponse: string | null;
  history: ExchangeHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PrivateNoteRecord {
  id: string;
  authorUid: string;
  authorEmail: string;
  note: string;
  createdAt: string;
}

export interface ReviewRecord {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  feedback: string;
  orderId: string | null;
  verifiedPurchase: boolean;
  status: 'Pending' | 'Approved' | 'Hidden';
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface SupportTicketRecord {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderId: string | null;
  source: 'AI_ESCALATION' | 'SUPPORT_FORM';
  category: string;
  summary: string;
  messages: ChatMessage[];
  priority: TicketPriority;
  status: TicketStatus;
  contactedCustomer: boolean;
  resolution: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CouponRecord {
  code: string;
  discountInr: number;
  maxSuccessfulOrders: number;
  successfulRedemptions: number;
  perCustomerLimit: number;
  active: boolean;
  updatedAt: string;
}

export interface CouponRedemptionRecord {
  id: string;
  couponCode: string;
  orderId: string;
  userId: string;
  customerEmail: string;
  discountInr: number;
  paymentReference: string | null;
  redeemedAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface StoreSettingsRecord {
  supportEmail: string;
  shippingInr: number;
  taxRate: number;
  exchangeWindowDays: number;
  exchangePolicyNote: string;
  razorpayEnabled: boolean;
  updatedAt: string;
}

export interface ReviewItem {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  dateLabel: string;
  verifiedPurchase: boolean;
}

export interface SocialLinkItem {
  id: 'instagram' | 'facebook' | 'youtube';
  label: string;
  url: string | null;
}

export interface PolicyDoc {
  id: 'privacy' | 'terms' | 'refund' | 'shipping' | 'support';
  title: string;
  updatedLabel: string;
  sections: { heading: string; body: string }[];
}

export type PaymentMethodId = 'razorpay' | 'stripe' | 'cashfree';

export interface ServiceResult {
  ok: boolean;
  configured: boolean;
  message: string;
}
