import { useState } from 'react';
import {
  AlertCircle,
  Instagram,
  Linkedin,
  Youtube,
} from 'lucide-react';
import {
  safeHttpsUrl,
  SUPPORT_EMAIL_PLACEHOLDER,
  SUPPORT_RESPONSE_SLA,
} from '../config/commerce';
import {
  CUSTOMER_REVIEWS,
  POLICY_DOCS,
  SOCIAL_LINKS,
} from '../data/siteConfig';
import { inquiryService } from '../services/inquiryService';
import { AppView, PolicyDoc, SocialLinkItem } from '../types/app';
import { BrandLockup } from './BrandMark';

interface FooterProps {
  isLoggedIn: boolean;
  supportEmail?: string;
  onNavigate: (view: AppView) => void;
  onOpenPolicy: (doc: PolicyDoc) => void;
  onOpenExchangePolicy?: () => void;
  onOpenSupport?: () => void;
}

function FacebookIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function renderSocialIcon(id: SocialLinkItem['id']) {
  switch (id) {
    case 'instagram':
      return <Instagram className="h-4 w-4" strokeWidth={1.8} />;
    case 'facebook':
      return <FacebookIcon className="h-4 w-4" />;
    case 'youtube':
      return <Youtube className="h-4 w-4" strokeWidth={1.8} />;
    case 'linkedin':
      return <Linkedin className="h-4 w-4" strokeWidth={1.8} />;
  }
}

export function Footer({
  isLoggedIn,
  supportEmail = SUPPORT_EMAIL_PLACEHOLDER,
  onNavigate,
  onOpenPolicy,
  onOpenExchangePolicy,
  onOpenSupport,
}: FooterProps) {
  const [fbName, setFbName] = useState('');
  const [fbEmail, setFbEmail] = useState('');
  const [fbMessage, setFbMessage] = useState('');
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbNotice, setFbNotice] = useState<string | null>(null);
  const [fbBusy, setFbBusy] = useState(false);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbError(null);
    setFbNotice(null);

    if (!fbName.trim() || !fbMessage.trim()) {
      setFbError('Please provide your name and feedback message.');
      return;
    }
    if (
      fbEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fbEmail.trim())
    ) {
      setFbError('Please enter a valid email address.');
      return;
    }

    setFbBusy(true);
    try {
      const result = await inquiryService.submitFeedback({
        name: fbName.trim(),
        email: fbEmail.trim() || undefined,
        message: fbMessage.trim(),
      });
      setFbNotice(result.message);
    } finally {
      setFbBusy(false);
    }
  };

  return (
    <footer className="border-t border-[#303644] bg-[#05070D] text-[#F5EFE3]">
      <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12">
        {/* Top row: Brand & Customer Reviews / Feedback */}
        <div className="grid grid-cols-1 gap-12 border-b border-[#303644] pb-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-[#F5EFE3] transition-opacity hover:opacity-80"
              aria-label="BETAEVO Home"
            >
              <BrandLockup
                markClassName="h-6 w-auto"
                textClassName="font-display text-sm font-bold tracking-[0.26em]"
              />
            </button>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#A7ABB5]">
              Wireless audio in pearl white and mirror chrome.
            </p>

            {/* Social Media */}
            <div className="mt-8">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F27C72]">
                Social Channels
              </h3>
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {SOCIAL_LINKS.map((item) => {
                  const safeSocialHref = safeHttpsUrl(item.url);
                  if (safeSocialHref) {
                    return (
                      <li key={item.id}>
                        <a
                          href={safeSocialHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-lg border border-[#303644] bg-[#10182A] px-3.5 py-2 text-xs font-medium text-[#F5EFE3] transition-colors hover:border-[#F27C72] hover:text-[#F27C72]"
                        >
                          {renderSocialIcon(item.id)}
                          <span>{item.label}</span>
                        </a>
                      </li>
                    );
                  }
                  return (
                    <li
                      key={item.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#303644] bg-[#080B12] px-3.5 py-2 text-xs text-[#A7ABB5]"
                    >
                      {renderSocialIcon(item.id)}
                      <span>{item.label}</span>
                      <span className="text-[#A7ABB5]/55">· Soon</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Customer Reviews & Feedback */}
          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              <div className="rounded-2xl border border-[#303644] bg-[#080B12] p-6">
                <h3 className="font-display text-base font-bold text-[#F5EFE3]">
                  Customer Reviews
                </h3>
                {CUSTOMER_REVIEWS.length === 0 ? (
                  <p className="mt-3 text-xs leading-relaxed text-[#A7ABB5]">
                    No verified customer reviews have been published yet.
                    Reviews will appear here following retail launch and
                    confirmed deliveries.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-4">
                    {CUSTOMER_REVIEWS.map((rev) => (
                      <li key={rev.id} className="border-t border-[#303644] pt-3">
                        <p className="text-xs font-semibold text-[#F5EFE3]">
                          {rev.authorName}
                        </p>
                        <p className="mt-1 text-xs text-[#A7ABB5]">
                          {rev.comment}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <form
                onSubmit={handleFeedbackSubmit}
                noValidate
                className="rounded-2xl border border-[#303644] bg-[#080B12] p-6"
              >
                <h3 className="font-display text-base font-bold text-[#F5EFE3]">
                  Share Feedback
                </h3>
                <div className="mt-4 space-y-3">
                  <input
                    type="text"
                    value={fbName}
                    onChange={(e) => setFbName(e.target.value)}
                    placeholder="Your name"
                    aria-label="Your name"
                    className="h-10 w-full rounded-xl border border-[#303644] bg-[#10182A] px-3.5 text-xs text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                  />
                  <input
                    type="email"
                    value={fbEmail}
                    onChange={(e) => setFbEmail(e.target.value)}
                    placeholder="Email (optional)"
                    aria-label="Email optional"
                    className="h-10 w-full rounded-xl border border-[#303644] bg-[#10182A] px-3.5 text-xs text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    value={fbMessage}
                    onChange={(e) => setFbMessage(e.target.value)}
                    placeholder="Share your thoughts on BETAEVO..."
                    aria-label="Feedback message"
                    className="w-full rounded-xl border border-[#303644] bg-[#10182A] px-3.5 py-2.5 text-xs text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                  />
                </div>

                {fbError && (
                  <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-[#F27C72]">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{fbError}</span>
                  </p>
                )}

                {fbNotice && (
                  <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-[#F5EFE3]">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F27C72]" />
                    <span>{fbNotice}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={fbBusy}
                  className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl border border-[#F5EFE3]/30 bg-transparent px-4 text-xs font-semibold text-[#F5EFE3] transition-colors hover:border-[#F27C72] hover:bg-[#151C2B] disabled:opacity-60"
                >
                  {fbBusy ? 'Checking...' : 'Submit Feedback'}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Middle row: Navigation & Policies */}
        <div className="grid grid-cols-2 gap-10 border-b border-[#303644] py-12 sm:grid-cols-3">
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F27C72]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A7ABB5]">
              {[
                { label: 'Home', view: 'home' as AppView },
                { label: 'Products', view: 'products' as AppView },
                { label: 'About Us', view: 'about' as AppView },
                { label: 'Contact Us', view: 'contact' as AppView },
                {
                  label: 'My Account',
                  view: (isLoggedIn ? 'account' : 'login') as AppView,
                },
              ].map((link) => (
                <li key={link.label}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.view)}
                    className="transition-colors hover:text-[#F5EFE3]"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F27C72]">
              Policies &amp; Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A7ABB5]">
              {onOpenExchangePolicy && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenExchangePolicy}
                    className="text-left font-medium text-[#F27C72] transition-opacity hover:opacity-80"
                  >
                    15-Day Exchange Policy
                  </button>
                </li>
              )}
              {onOpenSupport && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="text-left transition-colors hover:text-[#F5EFE3]"
                  >
                    Help &amp; Support
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicy(POLICY_DOCS.privacy)}
                  className="text-left transition-colors hover:text-[#F5EFE3]"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicy(POLICY_DOCS.terms)}
                  className="text-left transition-colors hover:text-[#F5EFE3]"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicy(POLICY_DOCS.shipping)}
                  className="text-left transition-colors hover:text-[#F5EFE3]"
                >
                  Shipping &amp; Delivery
                </button>
              </li>
            </ul>
            <p className="mt-4 text-[11px] leading-relaxed text-[#A7ABB5]">
              {SUPPORT_RESPONSE_SLA}
              <br />
              <span className="font-mono text-[#F5EFE3]">{supportEmail}</span>
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F27C72]">
              Flagship Model
            </h3>
            <p className="mt-4 text-sm font-medium text-[#F5EFE3]">
              BETAEVO Wireless Earbuds
            </p>
            <p className="mt-1 font-mono text-xs text-[#A7ABB5] tabular-nums">
              BE-001 · Pre-launch preview
            </p>
            <button
              type="button"
              onClick={() => onNavigate('product-detail')}
              className="mt-4 text-xs font-semibold text-[#F27C72] transition-opacity hover:opacity-80"
            >
              View product details →
            </button>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="flex flex-col items-start justify-between gap-3 pt-8 text-xs text-[#A7ABB5] sm:flex-row sm:items-center">
          <p>© 2026 BETAEVO. All rights reserved.</p>
          <p className="font-mono text-[11px] tabular-nums">BE-001</p>
        </div>
      </div>
    </footer>
  );
}
