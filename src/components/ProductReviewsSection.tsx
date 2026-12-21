import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { commerceService } from '../services/commerceService';
import { OrderRecord, ReviewRecord, UserProfile } from '../types/app';

interface ProductReviewsSectionProps {
  productId: string;
  currentUser: UserProfile | null;
  onRequireLogin: () => void;
}

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({
  productId,
  currentUser,
  onRequireLogin,
}) => {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deliveredOrderId, setDeliveredOrderId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const list = await commerceService.listApprovedProductReviews(productId);
      setReviews(list);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    if (!currentUser) {
      setDeliveredOrderId(null);
      return;
    }
    let active = true;
    commerceService
      .listCustomerOrders(currentUser.id)
      .then((orders: OrderRecord[]) => {
        if (!active) return;
        const match = orders.find(
          (o) =>
            o.orderStatus === 'Delivered' &&
            o.items.some((i) => i.productId === productId),
        );
        setDeliveredOrderId(match?.id ?? null);
      })
      .catch(() => {
        if (active) setDeliveredOrderId(null);
      });
    return () => {
      active = false;
    };
  }, [currentUser, productId]);

  const stats = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return { average: 0, total: 0, distribution: [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: 0, pct: 0 })) };
    }
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const average = sum / total;
    const distribution = [5, 4, 3, 2, 1].map((stars) => {
      const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
      return { stars, count, pct: Math.round((count / total) * 100) };
    });
    return { average, total, distribution };
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireLogin();
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    if (comment.trim().length < 8) {
      setErrorMessage('Please write at least 8 characters in your review.');
      return;
    }

    setSubmitting(true);
    try {
      await commerceService.submitReview({
        user: currentUser,
        productId,
        rating,
        title,
        comment,
        feedback,
        verifiedOrderId: deliveredOrderId,
      });
      setTitle('');
      setComment('');
      setFeedback('');
      setRating(5);
      setShowForm(false);
      setStatusMessage('Thank you! Your review has been published.');
      await loadReviews();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to publish your review right now.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-16 border-t border-[#303644] pt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#F27C72]">
            Customer Reviews
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F5EFE3] sm:text-3xl">
            Ratings & Feedback
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!currentUser) {
              onRequireLogin();
              return;
            }
            setShowForm((prev) => !prev);
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-[#303644] bg-[#151C2B] px-4 py-2.5 text-xs font-semibold text-[#F5EFE3] transition hover:border-[#F27C72]/60"
        >
          <MessageSquarePlus className="h-4 w-4 text-[#F27C72]" />
          {showForm ? 'Cancel Review' : 'Write a Review'}
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Rating Summary */}
        <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-6 lg:col-span-4">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-5xl font-bold tabular-nums text-[#F5EFE3]">
              {stats.total > 0 ? stats.average.toFixed(1) : '—'}
            </span>
            <div>
              <div className="flex items-center gap-0.5 text-[#F27C72]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      stats.total > 0 && star <= Math.round(stats.average)
                        ? 'fill-[#F27C72]'
                        : 'text-[#303644]'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1 font-mono text-xs tabular-nums text-[#A7ABB5]">
                {stats.total} {stats.total === 1 ? 'review' : 'reviews'}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            {stats.distribution.map((row) => (
              <div key={row.stars} className="flex items-center gap-3 text-xs">
                <span className="w-8 font-mono tabular-nums text-[#A7ABB5]">
                  {row.stars} ★
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#080B12]">
                  <div
                    className="h-full rounded-full bg-[#F27C72] transition-all"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono tabular-nums text-[#A7ABB5]">
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Review Form & List */}
        <div className="space-y-4 lg:col-span-8">
          {statusMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#F27C72]/35 bg-[#10182A] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-[#F5EFE3]">
                  Share your experience
                </h3>
                {deliveredOrderId ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified Purchase ({deliveredOrderId})
                  </span>
                ) : (
                  <span className="text-[11px] text-[#A7ABB5]">
                    Verified-purchase badge is granted strictly for delivered orders.
                  </span>
                )}
              </div>

              <div className="mt-4">
                <p className="mb-1.5 text-xs uppercase tracking-wider text-[#A7ABB5]">
                  Rating
                </p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`Rate ${value} out of 5 stars`}
                      className="rounded-lg border border-[#303644] bg-[#080B12] p-2 transition hover:border-[#F27C72]"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          value <= rating
                            ? 'fill-[#F27C72] text-[#F27C72]'
                            : 'text-[#303644]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid gap-4">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Headline (optional)"
                  maxLength={140}
                  className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] placeholder-[#A7ABB5]/50 outline-none focus:border-[#F27C72]"
                />
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write your honest review…"
                  maxLength={2000}
                  className="w-full resize-none rounded-xl border border-[#303644] bg-[#080B12] px-4 py-3 text-sm text-[#F5EFE3] placeholder-[#A7ABB5]/50 outline-none focus:border-[#F27C72]"
                />
                <textarea
                  rows={2}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Optional product or service feedback for our team…"
                  maxLength={1500}
                  className="w-full resize-none rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] placeholder-[#A7ABB5]/50 outline-none focus:border-[#F27C72]"
                />
              </div>

              {errorMessage && (
                <p className="mt-3 text-xs text-[#F27C72]">{errorMessage}</p>
              )}

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-[#303644] px-4 py-2 text-xs text-[#A7ABB5] hover:text-[#F5EFE3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2 text-xs font-semibold text-[#080B12] transition hover:bg-[#E56A60] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Publish Review
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-[#303644] bg-[#10182A] py-12 text-sm text-[#A7ABB5]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#F27C72]" />
              Loading customer reviews…
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-8 text-center">
              <p className="font-display text-base font-medium text-[#F5EFE3]">
                No reviews yet
              </p>
              <p className="mt-1.5 text-sm text-[#A7ABB5]">
                Verified customer reviews will appear here once buyers share their experience with BETAEVO Wireless Earbuds.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-[#303644] bg-[#10182A] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#F5EFE3]">
                          {review.authorName}
                        </span>
                        {review.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                            <ShieldCheck className="h-3 w-3" />
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= review.rating
                                ? 'fill-[#F27C72] text-[#F27C72]'
                                : 'text-[#303644]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#A7ABB5]">
                      {new Date(review.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  {review.title && (
                    <h4 className="mt-3 text-sm font-semibold text-[#F5EFE3]">
                      {review.title}
                    </h4>
                  )}
                  <p className="mt-1.5 text-sm leading-relaxed text-[#A7ABB5]">
                    {review.comment}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
