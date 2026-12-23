import { PolicyDoc, ReviewItem, SocialLinkItem } from '../types/app';

export const CUSTOMER_REVIEWS: ReviewItem[] = [];

export const SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/betaevo?jplx=MWlucGNicHc3ZWYzdQ%3D%3D&utm_source=qr',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/share/18jY31R6AS/?mibextid=wwXIfr',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    url: 'https://youtube.com/@betaevobuds?si=ikGAqso5DgagSecn',
  },
];

export const POLICY_DOCS: Record<PolicyDoc['id'], PolicyDoc> = {
  privacy: {
    id: 'privacy',
    title: 'Privacy Policy',
    updatedLabel: 'Pre-launch draft · Subject to update prior to checkout launch',
    sections: [
      {
        heading: 'Information Scope',
        body: 'During this pre-launch preview, the shopping bag is stored exclusively in your browser using local storage (betaevo_cart_v1). No payment card details or passwords are stored on this site.',
      },
      {
        heading: 'Inquiry & Feedback Submissions',
        body: 'Contact and feedback forms are currently staged awaiting backend integration. Once live, submitted details will be used solely to respond to your request or improve BETAEVO products.',
      },
      {
        heading: 'Updates Before Launch',
        body: 'Full statutory privacy disclosures, data retention timelines, and controller contact details will be published prior to enabling user accounts and online orders.',
      },
    ],
  },
  terms: {
    id: 'terms',
    title: 'Terms and Conditions',
    updatedLabel: 'Pre-launch draft · Subject to update prior to checkout launch',
    sections: [
      {
        heading: 'Pre-Launch Preview Status',
        body: 'All product previews displayed on BETAEVO represent hardware design references for BETAEVO Buds. Final pricing, technical specifications, and retail availability will be confirmed at launch.',
      },
      {
        heading: 'Orders & Pricing',
        body: 'Placing an item in the local shopping bag does not constitute a purchase order, reservation, or price commitment. Payments remain inactive until official gateway activation.',
      },
      {
        heading: '15-Day Exchange Policy — Terms & Conditions',
        body: 'BETAEVO offers a 15-day exchange window from the product delivery date (not a general return policy). Damaged, defective, or dysfunctional products require relevant photographs and video evidence submitted through My Orders. Use the button below to read all eligibility conditions.',
      },
      {
        heading: 'Intellectual Property',
        body: 'The BETAEVO wordmark, broken-stem BE monogram, industrial design geometry, and site content remain the property of BETAEVO.',
      },
    ],
  },
  refund: {
    id: 'refund',
    title: 'Refund and Cancellation Policy',
    updatedLabel: 'Pending retail launch confirmation',
    sections: [
      {
        heading: 'Online Orders Inactive',
        body: 'Because live payment processing has not yet been activated, no charges can be made and no refund transactions apply during the preview phase.',
      },
      {
        heading: 'Launch Policy',
        body: 'Exact cancellation windows, inspection requirements, and refund processing timelines will be published here prior to opening orders for BETAEVO Buds.',
      },
    ],
  },
  shipping: {
    id: 'shipping',
    title: 'Shipping and Delivery Policy',
    updatedLabel: 'Pending retail launch confirmation',
    sections: [
      {
        heading: 'Fulfillment Regions & Rates',
        body: 'Shipping fees, dispatch timelines, and serviceable delivery zones will be confirmed and displayed clearly at checkout once BETAEVO opens retail ordering.',
      },
      {
        heading: 'Order Tracking',
        body: 'Courier partners and tracking notifications will be communicated directly upon order confirmation at launch.',
      },
    ],
  },
  support: {
    id: 'support',
    title: 'Contact and Support',
    updatedLabel: 'Support channels pending confirmation',
    sections: [
      {
        heading: 'Direct Support Desk',
        body: 'Dedicated support email addresses, business hours, and service response windows will be published here ahead of retail launch.',
      },
      {
        heading: 'Pre-Launch Inquiries',
        body: 'You may visit the Contact Us page to review the staged inquiry form. Backend delivery is pending activation so submitted messages are not yet transmitted.',
      },
    ],
  },
};
