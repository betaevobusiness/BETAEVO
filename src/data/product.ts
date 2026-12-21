import {
  CURRENCY_CODE,
  DEFAULT_SHIPPING_INR,
  FLAGSHIP_NAME,
  FLAGSHIP_PRICE_INR,
  FLAGSHIP_PRODUCT_ID,
  FLAGSHIP_SKU,
  formatInr,
} from '../config/commerce';
import { BetaevoProduct, CatalogItem } from '../types/app';

/**
 * Centralized uploaded photograph paths for BETAEVO.
 */
export const OPEN_CASE_PHOTO_URL: string | null =
  '/assets/aistudio/photo_2026-12-20_13-32-10_edf20f6b.jpg';
export const CASE_AND_EARBUDS_PHOTO_URL: string | null =
  '/assets/aistudio/photo_2026-12-20_13-32-05_358901b7.jpg';
export const CLOSED_CASE_PHOTO_URL: string | null =
  '/assets/aistudio/photo_2026-12-20_13-32-32_69cb0531.jpg';
export const EARBUDS_MACRO_PHOTO_URL: string | null =
  '/assets/aistudio/photo_2026-12-20_13-32-23_e7d87d42.jpg';

export const BETAEVO_PRODUCT: BetaevoProduct = {
  id: FLAGSHIP_PRODUCT_ID,
  sku: FLAGSHIP_SKU,
  name: FLAGSHIP_NAME,
  category: 'Wireless Audio',
  tagline:
    'Pearl-white lid, mirror-chrome chassis, and open-ear C-bridge earbuds.',
  overview:
    'Compact metallic charging case with contoured clip-on earbuds. 15-day exchange policy from delivery.',
  finishLabel: 'Pearl White / Mirror Chrome',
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
  media: [
    {
      id: 'open-case',
      label: 'Open case',
      alt: 'BETAEVO Wireless Earbuds seated inside the open pearl-white and mirror-chrome charging case next to the closed case on dark stone',
      kind: 'open-case',
      src: OPEN_CASE_PHOTO_URL,
    },
    {
      id: 'case-and-earbuds',
      label: 'Full set',
      alt: 'BETAEVO closed and open charging cases displaying charging pins and left-right wells with both curved C-bridge earbuds in the foreground',
      kind: 'open-case',
      src: CASE_AND_EARBUDS_PHOTO_URL,
    },
    {
      id: 'closed-case',
      label: 'Charging case',
      alt: 'BETAEVO closed pearl-white and mirror-chrome charging case displaying the geometric BE monogram',
      kind: 'closed-case',
      src: CLOSED_CASE_PHOTO_URL,
    },
    {
      id: 'earbuds-macro',
      label: 'Earbuds detail',
      alt: 'Close-up of the BETAEVO curved C-bridge wireless earbuds with mirror-chrome housings and pearl-white arches',
      kind: 'earbuds-macro',
      src: EARBUDS_MACRO_PHOTO_URL,
    },
  ],
  specs: [
    {
      label: 'Form factor',
      value: 'Open-ear C-bridge clip-on',
    },
    {
      label: 'Case finish',
      value: 'Pearl-white lid · Mirror-chrome lower body',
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
    'BETAEVO Wireless Earbuds (Left & Right)',
    'Pearl-white & mirror-chrome charging case',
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
    subtitle: 'Pearl White / Mirror Chrome · Open-Ear C-Bridge',
    status: 'AVAILABLE',
    badgeLabel: 'BE-001',
    priceLabel: formatInr(FLAGSHIP_PRICE_INR),
    imageSrc: OPEN_CASE_PHOTO_URL,
    imageKind: 'open-case',
    imageAlt: BETAEVO_PRODUCT.media[0].alt,
    productId: BETAEVO_PRODUCT.id,
  },
];
