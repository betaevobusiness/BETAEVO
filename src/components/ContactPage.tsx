import { useState } from 'react';
import { AlertCircle, Mail, MapPin, Phone } from 'lucide-react';
import { inquiryService } from '../services/inquiryService';
import { MagneticButton } from './MotionPrimitives';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await inquiryService.submitContactForm({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setNotice(result.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="min-h-[85svh] bg-[#080B12] pb-28 pt-32 text-[#F5EFE3] sm:pt-40">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#F27C72]">
            Contact Us
          </p>
          <h1 className="font-display font-display-tracking mt-4 text-[clamp(2.4rem,5vw,4rem)] font-extrabold leading-[1.03] text-[#F5EFE3]">
            Contact BETAEVO
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#A7ABB5] sm:text-base">
            Questions about BETAEVO Buds orders, exchanges, or support.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left info card */}
          <div className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-2xl border border-[#303644] bg-[#10182A] p-7 sm:p-9">
              <div>
                <h2 className="font-display text-xl font-bold text-[#F5EFE3]">
                  Direct Channels
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A7ABB5]">
                  Published only once confirmed prior to store activation.
                </p>

                <dl className="mt-8 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#303644] bg-[#151C2B] text-[#F27C72]">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7ABB5]">
                        Email
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-[#F5EFE3]">
                        To be confirmed at launch
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#303644] bg-[#151C2B] text-[#F27C72]">
                      <Phone className="h-4 w-4" />
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7ABB5]">
                        Phone
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-[#F5EFE3]">
                        To be confirmed at launch
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#303644] bg-[#151C2B] text-[#F27C72]">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7ABB5]">
                        Studio &amp; Dispatch
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-[#F5EFE3]">
                        Location details to be published
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="mt-10 border-t border-[#303644] pt-5 text-xs text-[#A7ABB5]">
                Inquiry delivery backend is currently staged and not yet active.
              </div>
            </div>
          </div>

          {/* Right inquiry form panel */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-[#303644] bg-[#151C2B] p-7 sm:p-9"
            >
              <h2 className="font-display text-xl font-bold text-[#F5EFE3]">
                Send an Inquiry
              </h2>

              <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#A7ABB5]"
                  >
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="mt-2 h-11 w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#A7ABB5]"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-2 h-11 w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#A7ABB5]"
                >
                  Subject (optional)
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Product question, partnership, press..."
                  className="mt-2 h-11 w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                />
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#A7ABB5]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="mt-2 w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 py-3 text-sm text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                />
              </div>

              {error && (
                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F27C72]/50 bg-[#080B12] px-4 py-3 text-xs text-[#F27C72]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {notice && (
                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#303644] bg-[#10182A] px-4 py-3 text-xs leading-relaxed text-[#F5EFE3]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F27C72]" />
                  <span>{notice}</span>
                </div>
              )}

              <div className="mt-7">
                <MagneticButton
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-[#F27C72] px-7 text-sm font-semibold text-[#080B12] hover:bg-[#E56A60] disabled:opacity-60"
                >
                  {submitting ? 'Checking...' : 'Submit Inquiry'}
                </MagneticButton>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
