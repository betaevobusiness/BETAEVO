import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  MessageCircle,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { SUPPORT_EMAIL_PLACEHOLDER, TOP100_COUPON } from '../config/commerce';
import {
  matchPredefinedFaq,
  QUICK_FAQ_PROMPTS,
} from '../config/faqResponses';
import { getOrderItemColour } from '../data/product';
import { authService } from '../services/authService';
import { commerceService } from '../services/commerceService';
import {
  ChatMessage,
  OrderRecord,
  TicketPriority,
  UserProfile,
} from '../types/app';

interface SupportChatbotProps {
  currentUser: UserProfile | null;
  embedded?: boolean;
  onRequireLogin?: () => void;
  onTicketCreated?: (ticketId: string) => void;
}

const ESCALATION_CONFIRMATION_MESSAGE =
  'Thank you for bringing this to our attention. Our support team will review your concern and connect with you within 24 hours through a call.';

export const SupportChatbot: React.FC<SupportChatbotProps> = ({
  currentUser,
  embedded = false,
  onRequireLogin,
  onTicketCreated,
}) => {
  const [open, setOpen] = useState(embedded);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hi, how can I help with BE-001, TOP100, your order, or our 15-day exchange policy?',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [escalatedTicketId, setEscalatedTicketId] = useState<string | null>(
    null,
  );
  const [needsSignInForEscalation, setNeedsSignInForEscalation] =
    useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length <= 1 && !sending) return;
    if (listRef.current) {
      listRef.current.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, open, sending]);

  const sendMessage = async (textRaw: string) => {
    const trimmed = textRaw.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextConversation = [...messages, userMsg];
    setInput('');
    setError(null);

    // 1. Check predefined FAQ responses first (instant, zero AI API calls)
    const faqHit = matchPredefinedFaq(trimmed);
    if (faqHit) {
      setMessages([
        ...nextConversation,
        {
          role: 'assistant',
          text: faqHit.answer,
          timestamp: new Date().toISOString(),
        },
      ]);
      return;
    }

    // 2. Customer-specific, complex, or escalation query -> backend AI flow
    setMessages(nextConversation);
    setSending(true);

    try {
      const [token, couponStatus, orders] = await Promise.all([
        authService.getIdToken().catch(() => null),
        commerceService.getTop100CouponStatus().catch(() => ({
          maxSuccessfulOrders: TOP100_COUPON.maxSuccessfulOrders,
          successfulRedemptions: 0,
        })),
        currentUser
          ? commerceService
              .listCustomerOrders(currentUser.id)
              .catch(() => [] as OrderRecord[])
          : Promise.resolve([] as OrderRecord[]),
      ]);

      const remaining = Math.max(
        0,
        couponStatus.maxSuccessfulOrders - couponStatus.successfulRedemptions,
      );

      const orderSummary = orders.slice(0, 5).map((o) => ({
        id: o.id,
        itemsSummary: o.items
          .map((item) => `${getOrderItemColour(item)} x${item.quantity}`)
          .join(', '),
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        finalAmountInr: o.finalAmountInr,
        couponCode: o.couponCode,
        deliveredAt: o.deliveredAt,
        exchangeDeadlineAt: o.exchangeDeadlineAt,
      }));

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messages: nextConversation.slice(-14).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          customerContext: {
            signedIn: Boolean(currentUser),
            top100Remaining: remaining,
            top100Max:
              couponStatus.maxSuccessfulOrders ||
              TOP100_COUPON.maxSuccessfulOrders,
            ownOrders: orderSummary,
          },
        }),
      });

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) {
        setMessages([
          ...nextConversation,
          {
            role: 'assistant',
            text: `For questions beyond instant FAQs, please raise a ticket in Profile → Help & Support or email ${SUPPORT_EMAIL_PLACEHOLDER}. Our support team aims to respond within 24 hours.`,
            timestamp: new Date().toISOString(),
          },
        ]);
        return;
      }

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        shouldEscalate?: boolean;
        issueCategory?: string;
        summary?: string;
        priority?: TicketPriority;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error || 'Support assistant is temporarily unavailable.',
        );
      }

      const assistantReply =
        data.reply ||
        'I can help with BETAEVO orders, pricing, and our 15-day exchange policy.';

      const updatedMessages: ChatMessage[] = [
        ...nextConversation,
        {
          role: 'assistant',
          text: assistantReply,
          timestamp: new Date().toISOString(),
        },
      ];
      setMessages(updatedMessages);

      if (data.shouldEscalate) {
        if (!currentUser) {
          setNeedsSignInForEscalation(true);
        } else {
          try {
            const ticketId = await commerceService.createSupportTicket({
              user: currentUser,
              source: 'AI_ESCALATION',
              category: data.issueCategory || 'Customer Support Escalation',
              summary:
                data.summary ||
                `Escalated chat concern: ${trimmed.slice(0, 180)}`,
              messages: updatedMessages,
              orderId: orders[0]?.id ?? null,
              priority: data.priority || 'High',
            });
            setEscalatedTicketId(ticketId);
            setNeedsSignInForEscalation(false);
            setMessages((prev) => [
              ...prev,
              {
                role: 'assistant',
                text: ESCALATION_CONFIRMATION_MESSAGE,
                timestamp: new Date().toISOString(),
              },
            ]);
            onTicketCreated?.(ticketId);
          } catch {
            setError(
              'Unable to create a ticket automatically. Please submit one in Help & Support.',
            );
          }
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach BETAEVO support right now.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const panel = (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-[#303644] bg-[#10182A] text-[#F5EFE3] shadow-2xl ${
        embedded
          ? 'h-[480px] w-full'
          : 'h-[500px] w-[356px] max-w-[calc(100vw-2rem)]'
      }`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#303644] bg-[#080B12] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F27C72]/40 bg-[#F27C72]/10 text-[#F27C72]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-[#F5EFE3]">
              BETAEVO Support
            </p>
            <p className="text-[10px] text-[#A7ABB5]">
              Instant FAQ &amp; order help
            </p>
          </div>
        </div>
        {!embedded && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close support chat"
            className="rounded-lg border border-[#303644] p-1.5 text-[#A7ABB5] transition hover:text-[#F5EFE3]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.map((msg, idx) => (
          <div
            key={`${msg.timestamp}-${idx}`}
            className={`flex ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#F27C72] font-medium text-[#080B12]'
                  : 'border border-[#303644] bg-[#151C2B] text-[#F5EFE3]'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[#303644] bg-[#151C2B] px-3.5 py-2.5 text-xs text-[#A7ABB5]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F27C72]" />
              Checking…
            </div>
          </div>
        )}

        {escalatedTicketId && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-300">
            Support Ticket Created:{' '}
            <span className="font-mono font-semibold">{escalatedTicketId}</span>
          </div>
        )}

        {needsSignInForEscalation && (
          <div className="flex items-start gap-2 rounded-xl border border-[#F27C72]/40 bg-[#F27C72]/10 p-3 text-[11px] text-[#F5EFE3]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F27C72]" />
            <div>
              <p>Sign in so we can create a ticket linked to your account.</p>
              {onRequireLogin && (
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="mt-2 rounded-md bg-[#F27C72] px-3 py-1 text-[11px] font-semibold text-[#080B12]"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-[#F27C72]/45 bg-[#F27C72]/10 px-3 py-2 text-[11px] text-[#F5EFE3]">
            {error}
          </div>
        )}

        {messages.length <= 1 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {QUICK_FAQ_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="rounded-lg border border-[#303644] bg-[#080B12] px-2.5 py-1.5 text-left text-[11px] text-[#A7ABB5] transition hover:border-[#F27C72]/50 hover:text-[#F5EFE3]"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[#303644] bg-[#080B12] p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about price, TOP100, exchanges…"
          disabled={sending}
          className="flex-1 rounded-xl border border-[#303644] bg-[#10182A] px-3.5 py-2 text-xs text-[#F5EFE3] placeholder-[#A7ABB5]/50 outline-none focus:border-[#F27C72]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F27C72] text-[#080B12] transition hover:bg-[#E56A60] disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );

  if (embedded) return panel;

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        panel
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open BETAEVO support chat"
          className="group flex items-center gap-2.5 rounded-full border border-[#F27C72]/40 bg-[#10182A] px-4 py-3 text-sm font-medium text-[#F5EFE3] shadow-2xl transition hover:border-[#F27C72] hover:bg-[#151C2B]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F27C72] text-[#080B12]">
            <MessageCircle className="h-4 w-4" />
          </span>
          <span className="hidden sm:inline">Support</span>
        </button>
      )}
    </div>
  );
};
