import {
  CURRENCY_CODE,
  DEFAULT_SHIPPING_INR,
  FLAGSHIP_NAME,
  FLAGSHIP_PRICE_INR,
  FLAGSHIP_PRODUCT_ID,
  FLAGSHIP_SKU,
  formatInr,
} from '../config/commerce';
import {
  BetaevoProduct,
  CatalogItem,
  OrderItemSnapshot,
  ProductVariant,
  ProductVariantId,
} from '../types/app';

/**
 * Centralized uploaded photograph paths for BETAEVO — White / Chrome variant.
 */
export const OPEN_CASE_PHOTO_URL: string | null =
  '/assets/aistudio/photo_2026-12-20_13-32-10_edf20f6b.jpg';
export const CASE_AND_EARBUDS_PHOTO_URL: string | null =
  '/assets/aistudio/photo_2026-12-20_13-32-05_358901b7.jpg';
export const CLOSED_CASE_PHOTO_URL: string | null =
  '/assets/aistudio/photo_2026-12-20_13-32-32_69cb0531.jpg';
export const EARBUDS_MACRO_PHOTO_URL: string | null =
  '/assets/aistudio/photo_2026-12-20_13-32-23_e7d87d42.jpg';

/**
 * Centralized uploaded photograph paths for BETAEVO — Black variant.
 */
export const BLACK_STUDIO_PHOTO_URL =
  '/assets/aistudio/photo_2026-12-23_10-27-14_6b791dac.jpg';
export const BLACK_SPLASH_PHOTO_URL =
  '/assets/aistudio/photo_2026-12-23_10-27-17_ba81281f.jpg';
export const BLACK_LIFESTYLE_PHOTO_URL =
  '/assets/aistudio/photo_2026-12-23_10-27-10_da2b08ac.jpg';

/**
 * Centralized uploaded photograph paths for BETAEVO — Champagne Gold variant.
 */
export const CHAMPAGNE_GOLD_STUDIO_PHOTO_URL =
  '/assets/aistudio/photo_2026-12-23_13-48-07_888fd5a9.jpg';
export const CHAMPAGNE_GOLD_CASE_PHOTO_URL =
  '/assets/aistudio/photo_2026-12-23_13-48-02_71f94de2.jpg';

export const DEFAULT_VARIANT_ID: ProductVariantId = 'white-chrome';

export const PRODUCT_VARIANTS: ProductVariant[] = [
  {
    variantId: 'white-chrome',
    colourName: 'White / Chrome',
    finishLabel: 'White / Chrome',
    sku: `${FLAGSHIP_SKU}-WC`,
    swatchColors: ['#ECEBE5', '#C5C7C9'],
    thumbnailSrc: OPEN_CASE_PHOTO_URL || '',
    heroImageSrc: OPEN_CASE_PHOTO_URL || '',
    availabilityLabel: 'In stock',
    tagline:
      'Pearl-white lid, mirror-chrome chassis, and open-ear C-bridge earbuds.',
    caseFinishSpec: 'Pearl-white lid · Mirror-chrome lower body',
    inTheBoxFinishLine: 'White / Chrome charging case',
    media: [
      {
        id: 'wc-open-case',
        label: 'Open case',
        alt: 'BETAEVO Buds in White / Chrome seated inside the open pearl-white and mirror-chrome charging case next to the closed case on dark stone',
        kind: 'open-case',
        src: OPEN_CASE_PHOTO_URL,
      },
      {
        id: 'wc-case-and-earbuds',
        label: 'Full set',
        alt: 'BETAEVO White / Chrome closed and open charging cases displaying charging pins and left-right wells with both curved C-bridge earbuds in the foreground',
        kind: 'open-case',
        src: CASE_AND_EARBUDS_PHOTO_URL,
      },
      {
        id: 'wc-closed-case',
        label: 'Charging case',
        alt: 'BETAEVO White / Chrome closed pearl-white and mirror-chrome charging case displaying the geometric BE monogram',
        kind: 'closed-case',
        src: CLOSED_CASE_PHOTO_URL,
      },
      {
        id: 'wc-earbuds-macro',
        label: 'Earbuds detail',
        alt: 'Close-up of the BETAEVO White / Chrome curved C-bridge wireless earbuds with mirror-chrome housings and pearl-white arches',
        kind: 'earbuds-macro',
        src: EARBUDS_MACRO_PHOTO_URL,
      },
    ],
  },
  {
    variantId: 'black',
    colourName: 'Black',
    finishLabel: 'Black',
    sku: `${FLAGSHIP_SKU}-BK`,
    swatchColors: ['#181B22', '#4B505B'],
    thumbnailSrc: BLACK_STUDIO_PHOTO_URL,
    heroImageSrc: BLACK_SPLASH_PHOTO_URL,
    availabilityLabel: 'In stock',
    tagline:
      'Glossy dark finish with metallic sheen and open-ear C-bridge earbuds.',
    caseFinishSpec: 'Glossy dark finish · Metallic black accents',
    inTheBoxFinishLine: 'Black charging case',
    media: [
      {
        id: 'bk-studio',
        label: 'Studio view',
        alt: 'BETAEVO Buds in Black with charging case resting on dark stone beside both curved C-bridge earbuds',
        kind: 'open-case',
        src: BLACK_STUDIO_PHOTO_URL,
      },
      {
        id: 'bk-splash',
        label: 'Dark edition',
        alt: 'BETAEVO Buds in Black on dark marble pedestal surrounded by water splash',
        kind: 'closed-case',
        src: BLACK_SPLASH_PHOTO_URL,
      },
      {
        id: 'bk-lifestyle',
        label: 'Lifestyle',
        alt: 'BETAEVO Buds in Black charging case and earbuds placed on a travertine tray outdoors',
        kind: 'earbuds-macro',
        src: BLACK_LIFESTYLE_PHOTO_URL,
      },
    ],
  },
  {
    variantId: 'champagne-gold',
    colourName: 'Champagne Gold',
    finishLabel: 'Champagne Gold',
    sku: `${FLAGSHIP_SKU}-CG`,
    swatchColors: ['#C9B6A6', '#E5B499'],
    thumbnailSrc: CHAMPAGNE_GOLD_STUDIO_PHOTO_URL,
    heroImageSrc: CHAMPAGNE_GOLD_STUDIO_PHOTO_URL,
    availabilityLabel: 'In stock',
    tagline:
      'Brushed champagne lid, warm rose-gold metallic chassis, and open-ear C-bridge earbuds.',
    caseFinishSpec: 'Brushed champagne lid · Mirror rose-gold lower body',
    inTheBoxFinishLine: 'Champagne Gold charging case',
    media: [
      {
        id: 'cg-studio',
        label: 'Studio view',
        alt: 'BETAEVO Buds in Champagne Gold showing the brushed champagne and mirror rose-gold charging case with both curved C-bridge earbuds on marble',
        kind: 'open-case',
        src: CHAMPAGNE_GOLD_STUDIO_PHOTO_URL,
      },
      {
        id: 'cg-case',
        label: 'Charging case',
        alt: 'BETAEVO Buds in Champagne Gold closed charging case showing the brushed metallic lid with BE monogram and glossy dark accent band',
        kind: 'closed-case',
        src: CHAMPAGNE_GOLD_CASE_PHOTO_URL,
      },
    ],
  },
];

export function getProductVariant(variantId?: string | null): ProductVariant {
  return (
    PRODUCT_VARIANTS.find((v) => v.variantId === variantId) ??
    PRODUCT_VARIANTS[0]
  );
}

export function getOrderItemColour(item?: OrderItemSnapshot | null): string {
  if (!item) return PRODUCT_VARIANTS[0].colourName;
  if (item.colourName && item.colourName.trim()) return item.colourName;
  if (item.variantId === 'black') return 'Black';
  if (item.variantId === 'champagne-gold') return 'Champagne Gold';
  if (item.variantId === 'white-chrome') return 'White / Chrome';
  if (item.finishLabel && item.finishLabel.trim()) return item.finishLabel;
  return PRODUCT_VARIANTS[0].colourName;
}

/**
 * Standardizes legacy stored product names (e.g. "BETAEVO Wireless Earbuds", "BE-001")
 * to the canonical customer-facing display name without mutating stored records.
 */
export function getDisplayProductName(rawName?: string | null): string {
  if (!rawName || !rawName.trim()) return FLAGSHIP_NAME;
  const normalized = rawName.trim().toLowerCase();
  if (
    normalized === 'betaevo wireless earbuds' ||
    normalized === 'betaevo earbuds' ||
    normalized === 'be-001' ||
    normalized === 'be-001 product' ||
    normalized.includes('betaevo wireless earbuds')
  ) {
    return FLAGSHIP_NAME;
  }
  return rawName.trim();
}

export function getOrderItemImage(item?: OrderItemSnapshot | null): string | null {
  if (item?.imageSrc) return item.imageSrc;
  const finishLower = item?.finishLabel?.toLowerCase() || '';
  const variant = getProductVariant(
    item?.variantId ||
      (finishLower.includes('champagne') || finishLower.includes('gold')
        ? 'champagne-gold'
        : finishLower.includes('black')
          ? 'black'
          : 'white-chrome'),
  );
  return variant.thumbnailSrc || OPEN_CASE_PHOTO_URL;
}

export function getCartItemKey(item: {
  productId: string;
  variantId?: ProductVariantId;
}): string {
  return `${item.productId}::${item.variantId || DEFAULT_VARIANT_ID}`;
}

export const BETAEVO_PRODUCT: BetaevoProduct = {
  id: FLAGSHIP_PRODUCT_ID,
  sku: FLAGSHIP_SKU,
  name: FLAGSHIP_NAME,
  category: 'Wireless Audio',
  tagline: PRODUCT_VARIANTS[0].tagline,
  overview:
    'Compact metallic charging case with contoured open-ear clip-on earbuds engineered for everyday comfort.',
  defaultVariantId: DEFAULT_VARIANT_ID,
  variants: PRODUCT_VARIANTS,
  finishLabel: 'White / Chrome',
  finishSwatches: [
    { label: 'Pearl White', colorHex: '#ECEBE5' },
    { label: 'Mirror Chrome', colorHex: '#C5C7C9' },
  ],
  unitPrice: FLAGSHIP_PRICE_INR,
  currency: CURRENCY_CODE,
  pricePlaceholderLabel: formatInr(FLAGSHIP_PRICE_INR),
  availabilityLabel: 'In stock',
  shippingLabel:
    DEFAULT_SHIPPING_INR === 0
      ? 'Free standard shipping'
      : formatInr(DEFAULT_SHIPPING_INR),
  shippingFee: DEFAULT_SHIPPING_INR,
  media: PRODUCT_VARIANTS[0].media,
  specs: [
    {
      label: 'Form factor',
      value: 'Open-ear C-bridge clip-on',
    },
    {
      label: 'Available colours',
      value: 'White / Chrome · Black · Champagne Gold',
    },
    {
      label: 'Charging port',
      value: 'USB-C',
    },
  ],
  featureSpecs: [
    // Left column
    {
      id: 'bluetooth-version',
      title: 'Bluetooth Version',
      value: 'Bluetooth 5.3 / 5.4',
      icon: 'bluetooth',
      column: 'left',
      status: 'confirmed',
    },
    {
      id: 'noise-cancellation',
      title: 'Noise Cancellation',
      value: 'ANC / ENC',
      icon: 'waveform',
      column: 'left',
      status: 'confirmed',
    },
    {
      id: 'microphone',
      title: 'Microphone',
      value: 'Quad Mic',
      icon: 'mic',
      column: 'left',
      status: 'confirmed',
    },
    {
      id: 'fast-charging',
      title: 'Fast Charging',
      value: 'Type-C',
      icon: 'zap',
      column: 'left',
      status: 'confirmed',
    },
    {
      id: 'smart-controls',
      title: 'Smart Controls',
      value: 'Touch Control',
      icon: 'hand',
      column: 'left',
      status: 'confirmed',
    },
    // Right column
    {
      id: 'sound-quality',
      title: 'Sound Quality',
      value: 'HD Audio',
      icon: 'volume',
      column: 'right',
      status: 'confirmed',
    },
    {
      id: 'battery-life',
      title: 'Battery Life',
      value: null, // Unconfirmed: set verified duration and change status to 'confirmed' when ready
      icon: 'battery',
      column: 'right',
      status: 'unconfirmed',
    },
    {
      id: 'water-resistance',
      title: 'Water Resistance',
      value: 'IPX5 / IPX4',
      icon: 'droplets',
      column: 'right',
      status: 'confirmed',
    },
    {
      id: 'gaming-mode',
      title: 'Gaming Mode',
      value: 'Low Latency',
      icon: 'gamepad',
      column: 'right',
      status: 'confirmed',
    },
    {
      id: 'compatibility',
      title: 'Compatibility',
      value: 'Android & iOS',
      icon: 'smartphone',
      column: 'right',
      status: 'confirmed',
    },
  ],
  inTheBox: [
    'BETAEVO Buds (Left & Right)',
    'Matching BETAEVO charging case',
  ],
};

/**
 * Modular product catalog. Additional products can be appended here in future releases.
 */
export const PRODUCT_CATALOG: CatalogItem[] = [
  {
    id: BETAEVO_PRODUCT.id,
    sku: BETAEVO_PRODUCT.sku,
    name: BETAEVO_PRODUCT.name,
    subtitle: 'White / Chrome, Black & Champagne Gold · Open-Ear C-Bridge',
    status: 'AVAILABLE',
    badgeLabel: '',
    priceLabel: formatInr(FLAGSHIP_PRICE_INR),
    imageSrc: OPEN_CASE_PHOTO_URL,
    imageKind: 'open-case',
    imageAlt: BETAEVO_PRODUCT.media[0].alt,
    productId: BETAEVO_PRODUCT.id,
  },
];
