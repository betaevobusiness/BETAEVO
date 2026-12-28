import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Loader2,
  Lock,
  MessageSquareWarning,
  Package,
  RefreshCcw,
  Search,
  Settings,
  ShieldAlert,
  Star,
  Tag,
  Users,
  X,
} from 'lucide-react';
import {
  EXCHANGE_STATUS_LIST,
  FLAGSHIP_NAME,
  FLAGSHIP_PRICE_INR,
  formatInr,
  ORDER_STATUS_LIST,
  safeHttpsUrl,
  TICKET_PRIORITY_LIST,
  TICKET_STATUS_LIST,
  TOP100_COUPON,
  TOP_SPECIAL_COUPON,
} from '../config/commerce';
import {
  getDisplayProductName,
  getOrderItemColour,
  getOrderItemImage,
} from '../data/product';
import { getCouponDefinition } from '../lib/couponLogic';
import { commerceService } from '../services/commerceService';
import { paymentService, PublicCommerceConfig } from '../services/paymentService';
import {
  AuditLogRecord,
  CouponRecord,
  CouponRedemptionRecord,
  ExchangeRecord,
  ExchangeStatus,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  PrivateNoteRecord,
  ReviewRecord,
  StoreSettingsRecord,
  SupportTicketRecord,
  TicketPriority,
  TicketStatus,
  UserProfile,
} from '../types/app';
import { EvidenceViewerModal } from './EvidenceViewerModal';
import { ProductPhoto } from './ProductPhoto';

type AdminSection =
  | 'dashboard'
  | 'paid-orders'
  | 'unpaid-orders'
  | 'exchanges'
  | 'customers'
  | 'products'
  | 'coupons'
  | 'payments'
  | 'reviews'
  | 'support'
  | 'escalations'
  | 'settings'
  | 'audit';

interface AdminPortalProps {
  currentUser: UserProfile | null;
  onSettingsUpdated: (next: StoreSettingsRecord) => void;
  onExit: () => void;
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  currentUser,
  onSettingsUpdated,
  onExit,
}) => {
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [exchanges, setExchanges] = useState<ExchangeRecord[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [coupon, setCoupon] = useState<CouponRecord | null>(null);
  const [specialCoupon, setSpecialCoupon] = useState<CouponRecord | null>(null);
  const [togglingCoupon, setTogglingCoupon] = useState<string | null>(null);
  const [redemptions, setRedemptions] = useState<CouponRedemptionRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [settings, setSettings] = useState<StoreSettingsRecord | null>(null);
  const [publicConfig, setPublicConfig] = useState<PublicCommerceConfig | null>(
    null,
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [exchangeFilter, setExchangeFilter] = useState<string>('ALL');
  const [orderFilter, setOrderFilter] = useState<string>('ALL');

  // Selected detail drawers
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] =
    useState<OrderStatus>('Order Placed');
  const [paymentStatusDraft, setPaymentStatusDraft] =
    useState<PaymentStatus>('PENDING_PAYMENT');
  const [paymentRefDraft, setPaymentRefDraft] = useState('');
  const [trackingNoDraft, setTrackingNoDraft] = useState('');
  const [trackingUrlDraft, setTrackingUrlDraft] = useState('');
  const [orderNoteDraft, setOrderNoteDraft] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  const [selectedExchange, setSelectedExchange] =
    useState<ExchangeRecord | null>(null);
  const [exchangeStatusDraft, setExchangeStatusDraft] =
    useState<ExchangeStatus>('Exchange Request Submitted');
  const [rejectionReasonDraft, setRejectionReasonDraft] = useState('');
  const [adminResponseDraft, setAdminResponseDraft] = useState('');
  const [exchangePrivateNotes, setExchangePrivateNotes] = useState<
    PrivateNoteRecord[]
  >([]);
  const [newExchangeNote, setNewExchangeNote] = useState('');
  const [savingExchange, setSavingExchange] = useState(false);
  const [viewerFiles, setViewerFiles] = useState<ExchangeRecord | null>(null);

  const [selectedTicket, setSelectedTicket] =
    useState<SupportTicketRecord | null>(null);
  const [ticketPriorityDraft, setTicketPriorityDraft] =
    useState<TicketPriority>('Medium');
  const [ticketStatusDraft, setTicketStatusDraft] =
    useState<TicketStatus>('New');
  const [ticketContactedDraft, setTicketContactedDraft] = useState(false);
  const [ticketResolutionDraft, setTicketResolutionDraft] = useState('');
  const [ticketPrivateNotes, setTicketPrivateNotes] = useState<
    PrivateNoteRecord[]
  >([]);
  const [newTicketNote, setNewTicketNote] = useState('');
  const [savingTicket, setSavingTicket] = useState(false);

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettingsRecord | null>(
    null,
  );
  const [savingSettings, setSavingSettings] = useState(false);

  const loadData = useCallback(async () => {
    if (!currentUser?.isAdmin) return;
    setLoading(true);
    try {
      const [ord, exc, cust, cpn, spCpn, red, rev, tkt, logs, stg, pub] =
        await Promise.all([
          commerceService.listAllOrdersAdmin().catch(() => []),
          commerceService.listAllExchangesAdmin().catch(() => []),
          commerceService.listAllCustomersAdmin().catch(() => []),
          commerceService.getCouponStatus(TOP100_COUPON.code).catch(() => null),
          commerceService.getCouponStatus(TOP_SPECIAL_COUPON.code).catch(() => null),
          commerceService.listCouponRedemptions().catch(() => []),
          commerceService.listAllReviewsAdmin().catch(() => []),
          commerceService.listAllTicketsAdmin().catch(() => []),
          commerceService.listAuditLogs().catch(() => []),
          commerceService.getStoreSettings(),
          paymentService.getPublicConfig(),
        ]);
      setOrders(ord);
      setExchanges(exc);
      setCustomers(cust);
      setCoupon(cpn);
      setSpecialCoupon(spCpn);
      setRedemptions(red);
      setReviews(rev);
      setTickets(tkt);
      setAuditLogs(logs);
      setSettings(stg);
      setSettingsDraft(stg);
      setPublicConfig(pub);
    } finally {
      setLoading(false);
    }
  }, [currentUser?.isAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.paymentStatus === 'PAID');
    const unpaidOrders = orders.filter((o) => o.paymentStatus !== 'PAID');
    const revenue = paidOrders.reduce((s, o) => s + o.finalAmountInr, 0);
    const pendingPayment = unpaidOrders.length;
    const openExchanges = exchanges.filter(
      (e) => !['Rejected', 'Exchange Completed'].includes(e.status),
    ).length;
    const aiEscalations = tickets.filter(
      (t) =>
        t.source === 'AI_ESCALATION' &&
        !['Resolved', 'Closed'].includes(t.status),
    ).length;
    const openTickets = tickets.filter(
      (t) =>
        t.source === 'SUPPORT_FORM' &&
        !['Resolved', 'Closed'].includes(t.status),
    ).length;
    return {
      totalOrders: orders.length,
      paidCount: paidOrders.length,
      unpaidCount: unpaidOrders.length,
      pendingPayment,
      revenue,
      openExchanges,
      aiEscalations,
      openTickets,
      customers: customers.length,
      approvedReviews: reviews.filter((r) => r.status === 'Approved').length,
      top100Used: coupon?.successfulRedemptions ?? 0,
      top100Max:
        coupon?.maxSuccessfulOrders ?? TOP100_COUPON.maxSuccessfulOrders,
      top100Active: coupon ? coupon.active : true,
      topSpecialUsed: specialCoupon?.successfulRedemptions ?? 0,
      topSpecialMax:
        specialCoupon?.maxSuccessfulOrders ??
        TOP_SPECIAL_COUPON.maxSuccessfulOrders,
      topSpecialActive: specialCoupon ? specialCoupon.active : true,
    };
  }, [orders, exchanges, tickets, customers, reviews, coupon, specialCoupon]);

  if (!currentUser?.isAdmin) {
    return (
      <section className="mx-auto flex min-h-[75vh] max-w-xl flex-col items-center justify-center px-6 py-32 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F27C72]/40 bg-[#F27C72]/10 text-[#F27C72]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold text-[#F5EFE3]">
          Admin Access Restricted
        </h1>
        <p className="mt-2 text-sm text-[#A7ABB5]">
          This portal is strictly restricted to verified BETAEVO administrators.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="mt-6 rounded-lg bg-[#F27C72] px-5 py-2.5 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60]"
        >
          Return to Storefront
        </button>
      </section>
    );
  }

  const openOrderDrawer = (
    order: OrderRecord,
    opts?: { prefillPaid?: boolean },
  ) => {
    setSelectedOrder(order);
    if (opts?.prefillPaid) {
      setPaymentStatusDraft('PAID');
      setOrderStatusDraft(
        order.orderStatus === 'Order Placed'
          ? 'Payment Confirmed'
          : order.orderStatus,
      );
    } else {
      setOrderStatusDraft(order.orderStatus);
      setPaymentStatusDraft(order.paymentStatus);
    }
    setPaymentRefDraft(order.paymentReference || '');
    setTrackingNoDraft(order.trackingNumber || '');
    setTrackingUrlDraft(order.trackingUrl || '');
    setOrderNoteDraft('');
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    setBanner(null);
    const trimmedTrackingUrl = trackingUrlDraft.trim();
    if (trimmedTrackingUrl && !safeHttpsUrl(trimmedTrackingUrl)) {
      setBanner({
        type: 'error',
        text: 'Tracking URL must be a valid https:// link.',
      });
      setSavingOrder(false);
      return;
    }
    try {
      await commerceService.adminUpdateOrder(currentUser, selectedOrder, {
        orderStatus: orderStatusDraft,
        paymentStatus: paymentStatusDraft,
        paymentReference: paymentRefDraft,
        trackingNumber: trackingNoDraft,
        trackingUrl: trimmedTrackingUrl,
        timelineNote: orderNoteDraft,
      });
      await loadData();
      setSelectedOrder(null);
      setBanner({
        type: 'success',
        text: `Order ${selectedOrder.id} updated successfully.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update order.',
      });
    } finally {
      setSavingOrder(false);
    }
  };

  const openExchangeDrawer = async (exc: ExchangeRecord) => {
    setSelectedExchange(exc);
    setExchangeStatusDraft(exc.status);
    setRejectionReasonDraft(exc.rejectionReason || '');
    setAdminResponseDraft(exc.adminResponse || '');
    setNewExchangeNote('');
    const notes = await commerceService
      .listPrivateNotes('exchanges', exc.id)
      .catch(() => []);
    setExchangePrivateNotes(notes);
  };

  const handleSaveExchange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExchange) return;
    if (
      exchangeStatusDraft === 'Rejected' &&
      rejectionReasonDraft.trim().length < 5
    ) {
      setBanner({
        type: 'error',
        text: 'Please provide a clear rejection reason (at least 5 characters) visible to the customer.',
      });
      return;
    }
    setSavingExchange(true);
    setBanner(null);
    try {
      await commerceService.adminUpdateExchange(currentUser, selectedExchange, {
        status: exchangeStatusDraft,
        rejectionReason: rejectionReasonDraft,
        adminResponse: adminResponseDraft,
      });
      await loadData();
      setSelectedExchange(null);
      setBanner({
        type: 'success',
        text: `Exchange ${selectedExchange.id} updated to ${exchangeStatusDraft}.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update exchange.',
      });
    } finally {
      setSavingExchange(false);
    }
  };

  const handleAddExchangeNote = async () => {
    if (!selectedExchange || !newExchangeNote.trim()) return;
    try {
      await commerceService.addPrivateNote(
        currentUser,
        'exchanges',
        selectedExchange.id,
        newExchangeNote,
      );
      setNewExchangeNote('');
      const notes = await commerceService.listPrivateNotes(
        'exchanges',
        selectedExchange.id,
      );
      setExchangePrivateNotes(notes);
      setBanner({ type: 'success', text: 'Private internal note saved.' });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save note.',
      });
    }
  };

  const openTicketDrawer = async (ticket: SupportTicketRecord) => {
    setSelectedTicket(ticket);
    setTicketPriorityDraft(ticket.priority);
    setTicketStatusDraft(ticket.status);
    setTicketContactedDraft(ticket.contactedCustomer);
    setTicketResolutionDraft(ticket.resolution || '');
    setNewTicketNote('');
    const notes = await commerceService
      .listPrivateNotes('supportTickets', ticket.id)
      .catch(() => []);
    setTicketPrivateNotes(notes);
  };

  const handleSaveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSavingTicket(true);
    setBanner(null);
    try {
      await commerceService.adminUpdateTicket(currentUser, selectedTicket.id, {
        priority: ticketPriorityDraft,
        status: ticketStatusDraft,
        contactedCustomer: ticketContactedDraft,
        resolution: ticketResolutionDraft,
      });
      await loadData();
      setSelectedTicket(null);
      setBanner({
        type: 'success',
        text: `Ticket ${selectedTicket.id} updated.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update ticket.',
      });
    } finally {
      setSavingTicket(false);
    }
  };

  const handleAddTicketNote = async () => {
    if (!selectedTicket || !newTicketNote.trim()) return;
    try {
      await commerceService.addPrivateNote(
        currentUser,
        'supportTickets',
        selectedTicket.id,
        newTicketNote,
      );
      setNewTicketNote('');
      const notes = await commerceService.listPrivateNotes(
        'supportTickets',
        selectedTicket.id,
      );
      setTicketPrivateNotes(notes);
      setBanner({ type: 'success', text: 'Private internal note saved.' });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save note.',
      });
    }
  };

  const handleModerateReview = async (
    reviewId: string,
    status: ReviewRecord['status'],
  ) => {
    try {
      await commerceService.adminModerateReview(currentUser, reviewId, status);
      await loadData();
      setBanner({ type: 'success', text: `Review set to ${status}.` });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to moderate review.',
      });
    }
  };

  const handleToggleCoupon = async (code: string, nextActive: boolean) => {
    setTogglingCoupon(code);
    setBanner(null);
    try {
      await commerceService.adminSetCouponActive(currentUser, code, nextActive);
      await loadData();
      setBanner({
        type: 'success',
        text: `Coupon "${code}" ${nextActive ? 'activated' : 'paused'}.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update coupon.',
      });
    } finally {
      setTogglingCoupon(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    setSavingSettings(true);
    setBanner(null);
    try {
      await commerceService.saveStoreSettings(currentUser, {
        supportEmail: settingsDraft.supportEmail,
        shippingInr: settingsDraft.shippingInr,
        taxRate: settingsDraft.taxRate,
        exchangeWindowDays: settingsDraft.exchangeWindowDays,
        exchangePolicyNote: settingsDraft.exchangePolicyNote,
        razorpayEnabled: settingsDraft.razorpayEnabled,
      });
      const updated = await commerceService.getStoreSettings();
      setSettings(updated);
      setSettingsDraft(updated);
      onSettingsUpdated(updated);
      setBanner({ type: 'success', text: 'Store settings saved.' });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const navItems: {
    id: AdminSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'paid-orders', label: 'Paid Orders (To Ship)', icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" />, badge: metrics.paidCount },
    { id: 'unpaid-orders', label: 'Unpaid / Pending', icon: <Package className="h-4 w-4 text-amber-300" />, badge: metrics.unpaidCount },
    { id: 'exchanges', label: 'Exchanges', icon: <RefreshCcw className="h-4 w-4" />, badge: metrics.openExchanges },
    { id: 'customers', label: 'Customers', icon: <Users className="h-4 w-4" />, badge: metrics.customers },
    { id: 'products', label: 'Products', icon: <Package className="h-4 w-4" /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag className="h-4 w-4" /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'reviews', label: 'Reviews & Feedback', icon: <Star className="h-4 w-4" /> },
    { id: 'support', label: 'Help & Support', icon: <HelpCircle className="h-4 w-4" />, badge: metrics.openTickets },
    { id: 'escalations', label: 'AI Escalations', icon: <MessageSquareWarning className="h-4 w-4" />, badge: metrics.aiEscalations },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
    { id: 'audit', label: 'Admin Activity / Audit Log', icon: <FileText className="h-4 w-4" /> },
  ];

  const qLower = searchQuery.trim().toLowerCase();
  const matchesOrderSearch = (o: OrderRecord) => {
    if (orderFilter !== 'ALL' && o.orderStatus !== orderFilter) return false;
    if (!qLower) return true;
    return (
      o.id.toLowerCase().includes(qLower) ||
      o.customerName.toLowerCase().includes(qLower) ||
      o.customerEmail.toLowerCase().includes(qLower) ||
      (o.customerPhone || '').toLowerCase().includes(qLower) ||
      (o.shippingAddress?.pinCode || '').toLowerCase().includes(qLower) ||
      (o.paymentReference || '').toLowerCase().includes(qLower)
    );
  };
  const paidFilteredOrders = orders
    .filter((o) => o.paymentStatus === 'PAID')
    .filter(matchesOrderSearch);
  const unpaidFilteredOrders = orders
    .filter((o) => o.paymentStatus !== 'PAID')
    .filter(matchesOrderSearch);

  const filteredExchanges = exchanges.filter((e) => {
    if (exchangeFilter !== 'ALL' && e.status !== exchangeFilter) return false;
    if (!qLower) return true;
    return (
      e.id.toLowerCase().includes(qLower) ||
      e.orderId.toLowerCase().includes(qLower) ||
      e.customerEmail.toLowerCase().includes(qLower)
    );
  });

  const supportTickets = tickets.filter((t) => t.source === 'SUPPORT_FORM');
  const escalationTickets = tickets.filter((t) => t.source === 'AI_ESCALATION');

  return (
    <section className="mx-auto min-h-[82vh] max-w-[1440px] px-4 pb-24 pt-24 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#303644] pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#F27C72]">
            BETAEVO Admin Portal
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#F5EFE3] sm:text-3xl">
            Operations Control Center
          </h1>
          <p className="mt-1 text-xs text-[#A7ABB5]">
            Signed in as {currentUser.email}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadData()}
            className="rounded-lg border border-[#303644] bg-[#151C2B] px-3.5 py-2 text-xs font-medium text-[#F5EFE3] hover:border-[#F27C72]/60"
          >
            Refresh Data
          </button>
          <button
            type="button"
            onClick={onExit}
            className="rounded-lg border border-[#303644] px-3.5 py-2 text-xs text-[#A7ABB5] hover:text-[#F5EFE3]"
          >
            Back to Storefront
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            banner.type === 'success'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border-[#F27C72]/50 bg-[#F27C72]/10 text-[#F5EFE3]'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#F27C72]" />
            )}
            <span>{banner.text}</span>
          </div>
          <button type="button" onClick={() => setBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 12-item Admin Sidebar */}
        <aside className="lg:col-span-3 xl:col-span-2">
          <nav className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setSearchQuery('');
                  }}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition ${
                    active
                      ? 'border-[#F27C72]/60 bg-[#F27C72]/12 text-[#F5EFE3]'
                      : 'border-[#303644]/60 bg-[#10182A] text-[#A7ABB5] hover:text-[#F5EFE3]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={active ? 'text-[#F27C72]' : ''}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="rounded-full bg-[#080B12] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#F5EFE3]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 xl:col-span-10">
          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-[#303644] bg-[#10182A] py-24 text-sm text-[#A7ABB5]">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#F27C72]" />
              Loading live BETAEVO records…
            </div>
          ) : (
            <>
              {/* 1. DASHBOARD */}
              {section === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {[
                      { label: 'Total Orders', value: metrics.totalOrders },
                      { label: 'Paid Orders', value: metrics.paidCount },
                      { label: 'Pending Payment', value: metrics.pendingPayment },
                      { label: 'Confirmed Revenue', value: formatInr(metrics.revenue) },
                      { label: 'Active Exchanges', value: metrics.openExchanges },
                      { label: 'AI Escalations', value: metrics.aiEscalations },
                      { label: 'Open Support Tickets', value: metrics.openTickets },
                      {
                        label: 'TOP100 Redemptions',
                        value: `${metrics.top100Used} / ${metrics.top100Max}`,
                      },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className="rounded-2xl border border-[#303644] bg-[#10182A] p-5"
                      >
                        <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                          {kpi.label}
                        </p>
                        <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#F5EFE3]">
                          {kpi.value}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-5">
                    <h2 className="font-display text-base font-semibold text-[#F5EFE3]">
                      Gateway & Store Status
                    </h2>
                    <p className="mt-2 text-xs text-[#A7ABB5]">
                      Razorpay credentials:{' '}
                      <span className="font-semibold text-[#F5EFE3]">
                        {publicConfig?.razorpayConfigured
                          ? 'Configured on server'
                          : 'Pending Activation (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET not set)'}
                      </span>
                      {' · '}Support Email:{' '}
                      <span className="font-mono text-[#F5EFE3]">
                        {settings?.supportEmail}
                      </span>
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#303644]/70 pt-3 text-xs">
                      <span className="text-[#A7ABB5]">Active Coupons:</span>
                      <button
                        type="button"
                        onClick={() => setSection('coupons')}
                        className="rounded-lg border border-[#303644] bg-[#080B12] px-2.5 py-1 font-mono text-[11px] text-[#F5EFE3] hover:border-[#F27C72]/60"
                      >
                        {TOP100_COUPON.code}: {metrics.top100Used}/{metrics.top100Max}{' '}
                        <span className={metrics.top100Active ? 'text-emerald-300' : 'text-amber-200'}>
                          ({metrics.top100Active ? 'Active' : 'Paused'})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection('coupons')}
                        className="rounded-lg border border-[#303644] bg-[#080B12] px-2.5 py-1 font-mono text-[11px] text-[#F5EFE3] hover:border-[#F27C72]/60"
                      >
                        {TOP_SPECIAL_COUPON.code}: {metrics.topSpecialUsed}/{metrics.topSpecialMax}{' '}
                        <span className={metrics.topSpecialActive ? 'text-emerald-300' : 'text-amber-200'}>
                          ({metrics.topSpecialActive ? 'Active' : 'Paused'})
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. PAID ORDERS (READY TO SHIP) */}
              {section === 'paid-orders' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs">
                    <p className="font-semibold text-emerald-300">
                      Verified Paid Customers — Ship Products Only to This List
                    </p>
                    <p className="mt-1 text-[#A7ABB5]">
                      Every order shown here has confirmed payment (<span className="font-mono text-[#F5EFE3]">PAID</span>). Unpaid / incomplete checkouts are kept separately under <button type="button" onClick={() => setSection('unpaid-orders')} className="underline text-[#F5EFE3] hover:text-[#F27C72]">Unpaid / Pending</button>.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#A7ABB5]" />
                      <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search order ID, name, phone, email, pincode, or ref…"
                        className="w-full rounded-xl border border-[#303644] bg-[#10182A] py-2 pl-9 pr-4 text-xs text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                      />
                    </div>
                    <select
                      value={orderFilter}
                      onChange={(e) => setOrderFilter(e.target.value)}
                      className="rounded-xl border border-[#303644] bg-[#10182A] px-3.5 py-2 text-xs text-[#F5EFE3]"
                    >
                      <option value="ALL">All Shipping Statuses</option>
                      {ORDER_STATUS_LIST.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-emerald-500/30 bg-[#10182A]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#303644] bg-[#080B12]/70 text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                        <tr>
                          <th className="px-4 py-3">Order &amp; Items</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Delivery Address</th>
                          <th className="px-4 py-3">Amount / Ref</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#303644]/60">
                        {paidFilteredOrders.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-10 text-center text-[#A7ABB5]">
                              No paid orders yet. Once you verify a payment under Unpaid / Pending and mark it Paid, it appears here ready to ship.
                            </td>
                          </tr>
                        ) : (
                          paidFilteredOrders.map((o) => (
                            <tr key={o.id} className="hover:bg-[#151C2B]/50">
                              <td className="px-4 py-3 font-mono font-medium text-[#F5EFE3]">
                                <span className="block">{o.id}</span>
                                <span className="mt-0.5 block font-sans text-[11px] font-normal text-[#A7ABB5]">
                                  {o.items
                                    .map(
                                      (item) =>
                                        `${getOrderItemColour(item)} × ${item.quantity}`,
                                    )
                                    .join(', ')}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#F5EFE3]">{o.customerName}</p>
                                <p className="text-[11px] text-[#A7ABB5]">{o.customerPhone || o.shippingAddress.mobile}</p>
                                <p className="text-[11px] text-[#A7ABB5]">{o.customerEmail}</p>
                              </td>
                              <td className="max-w-[230px] px-4 py-3 text-[11px] leading-relaxed text-[#A7ABB5]">
                                {o.shippingAddress.houseNo}, {o.shippingAddress.street}
                                {o.shippingAddress.landmark ? `, ${o.shippingAddress.landmark}` : ''},{' '}
                                {o.shippingAddress.city}, {o.shippingAddress.state} —{' '}
                                <span className="font-mono text-[#F5EFE3]">{o.shippingAddress.pinCode}</span>
                              </td>
                              <td className="px-4 py-3 font-mono tabular-nums text-[#F5EFE3]">
                                <span className="text-emerald-300">{formatInr(o.finalAmountInr)}</span>
                                {o.couponCode && (
                                  <span className="block text-[10px] text-[#F27C72]">
                                    {o.couponCode}
                                  </span>
                                )}
                                {o.paymentReference && (
                                  <span className="block text-[10px] text-[#A7ABB5]">
                                    {o.paymentReference}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span className="inline-block rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                  {o.orderStatus}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-mono text-[#A7ABB5]">
                                {fmtDate(o.createdAt)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => openOrderDrawer(o)}
                                  className="rounded-lg border border-emerald-500/35 bg-[#151C2B] px-3 py-1.5 text-[11px] font-medium text-[#F5EFE3] hover:border-emerald-400"
                                >
                                  Manage
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 2B. UNPAID / PENDING CHECKOUTS */}
              {section === 'unpaid-orders' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-amber-400/35 bg-amber-400/10 p-4 text-xs">
                    <p className="font-semibold text-amber-200">
                      Unpaid / Pending Payment — Do NOT Ship Yet
                    </p>
                    <p className="mt-1 text-[#A7ABB5]">
                      These customers reached checkout and opened the payment step, but payment has not been verified yet. Match their email, phone, or amount in your payment dashboard, then click <span className="font-semibold text-[#F5EFE3]">Mark Paid</span> to move them into <button type="button" onClick={() => setSection('paid-orders')} className="underline text-[#F5EFE3] hover:text-[#F27C72]">Paid Orders (To Ship)</button>.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#A7ABB5]" />
                      <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search order ID, name, phone, email, or pincode…"
                        className="w-full rounded-xl border border-[#303644] bg-[#10182A] py-2 pl-9 pr-4 text-xs text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-[#303644] bg-[#10182A]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#303644] bg-[#080B12]/70 text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                        <tr>
                          <th className="px-4 py-3">Order &amp; Items</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Amount</th>
                          <th className="px-4 py-3">Payment Status</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#303644]/60">
                        {unpaidFilteredOrders.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-10 text-center text-[#A7ABB5]">
                              No unpaid or pending checkouts right now.
                            </td>
                          </tr>
                        ) : (
                          unpaidFilteredOrders.map((o) => (
                            <tr key={o.id} className="hover:bg-[#151C2B]/50">
                              <td className="px-4 py-3 font-mono font-medium text-[#F5EFE3]">
                                <span className="block">{o.id}</span>
                                <span className="mt-0.5 block font-sans text-[11px] font-normal text-[#A7ABB5]">
                                  {o.items
                                    .map(
                                      (item) =>
                                        `${getOrderItemColour(item)} × ${item.quantity}`,
                                    )
                                    .join(', ')}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <p className="text-[#F5EFE3]">{o.customerName}</p>
                                <p className="text-[11px] text-[#A7ABB5]">{o.customerPhone || o.shippingAddress.mobile}</p>
                                <p className="text-[11px] text-[#A7ABB5]">{o.customerEmail}</p>
                              </td>
                              <td className="px-4 py-3 font-mono tabular-nums text-[#F5EFE3]">
                                {formatInr(o.finalAmountInr)}
                                {o.couponCode && (
                                  <span className="block text-[10px] text-[#F27C72]">
                                    {o.couponCode}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span className="inline-block rounded-full border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                                  {o.paymentStatus}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-mono text-[#A7ABB5]">
                                {fmtDate(o.createdAt)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openOrderDrawer(o, { prefillPaid: true })}
                                    className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/30"
                                  >
                                    Mark Paid
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openOrderDrawer(o)}
                                    className="rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-1.5 text-[11px] font-medium text-[#F5EFE3] hover:border-[#F27C72]/60"
                                  >
                                    Details
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. EXCHANGES */}
              {section === 'exchanges' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#A7ABB5]" />
                      <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search exchange ID, order ID, or email…"
                        className="w-full rounded-xl border border-[#303644] bg-[#10182A] py-2 pl-9 pr-4 text-xs text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                      />
                    </div>
                    <select
                      value={exchangeFilter}
                      onChange={(e) => setExchangeFilter(e.target.value)}
                      className="rounded-xl border border-[#303644] bg-[#10182A] px-3.5 py-2 text-xs text-[#F5EFE3]"
                    >
                      <option value="ALL">All Exchange Statuses</option>
                      {EXCHANGE_STATUS_LIST.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-[#303644] bg-[#10182A]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#303644] bg-[#080B12]/70 text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                        <tr>
                          <th className="px-4 py-3">Exchange ID</th>
                          <th className="px-4 py-3">Order</th>
                          <th className="px-4 py-3">Reason</th>
                          <th className="px-4 py-3">Evidence</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#303644]/60">
                        {filteredExchanges.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-10 text-center text-[#A7ABB5]">
                              No exchange requests found.
                            </td>
                          </tr>
                        ) : (
                          filteredExchanges.map((exc) => (
                            <tr key={exc.id} className="hover:bg-[#151C2B]/50">
                              <td className="px-4 py-3 font-mono font-medium text-[#F5EFE3]">
                                {exc.id}
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-mono text-[#F5EFE3]">{exc.orderId}</p>
                                <p className="text-[11px] text-[#A7ABB5]">{exc.customerEmail}</p>
                              </td>
                              <td className="px-4 py-3 text-[#A7ABB5]">{exc.reason}</td>
                              <td className="px-4 py-3">
                                {exc.evidenceFiles.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => setViewerFiles(exc)}
                                    className="inline-flex items-center gap-1 rounded-md border border-[#F27C72]/40 bg-[#F27C72]/10 px-2 py-1 text-[11px] text-[#F27C72]"
                                  >
                                    <Eye className="h-3 w-3" />
                                    {exc.evidenceFiles.length} files
                                  </button>
                                ) : (
                                  <span className="text-[#A7ABB5]">None</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-[#F5EFE3]">{exc.status}</td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => void openExchangeDrawer(exc)}
                                  className="rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-1.5 text-[11px] font-medium text-[#F5EFE3] hover:border-[#F27C72]/60"
                                >
                                  Review
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 4. CUSTOMERS */}
              {section === 'customers' && (
                <div className="overflow-x-auto rounded-2xl border border-[#303644] bg-[#10182A]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#303644] bg-[#080B12]/70 text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                      <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Phone</th>
                        <th className="px-4 py-3">Orders</th>
                        <th className="px-4 py-3">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#303644]/60">
                      {customers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center text-[#A7ABB5]">
                            No verified customer profiles synced yet.
                          </td>
                        </tr>
                      ) : (
                        customers.map((c) => (
                          <tr key={c.id}>
                            <td className="px-4 py-3 font-medium text-[#F5EFE3]">{c.fullName}</td>
                            <td className="px-4 py-3 text-[#A7ABB5]">{c.email}</td>
                            <td className="px-4 py-3 text-[#A7ABB5]">{c.phone || '—'}</td>
                            <td className="px-4 py-3 font-mono text-[#F5EFE3]">
                              {orders.filter((o) => o.userId === c.id).length}
                            </td>
                            <td className="px-4 py-3 font-mono text-[#A7ABB5]">
                              {fmtDate(c.createdAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 5. PRODUCTS */}
              {section === 'products' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#F27C72]/35 bg-[#10182A] p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          ACTIVE FLAGSHIP
                        </span>
                        <h3 className="mt-2 font-display text-xl font-bold text-[#F5EFE3]">
                          {FLAGSHIP_NAME}
                        </h3>
                        <p className="text-xs text-[#A7ABB5]">
                          White / Chrome · Black · Champagne Gold · Centralized pricing configuration
                        </p>
                      </div>
                      <p className="font-display text-3xl font-bold tabular-nums text-[#F5EFE3]">
                        {formatInr(FLAGSHIP_PRICE_INR)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. COUPONS (TOP100 & TOP SPECIAL) */}
              {section === 'coupons' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {[
                      {
                        code: TOP100_COUPON.code,
                        label: 'Launch Coupon',
                        discountInr: TOP100_COUPON.discountInr,
                        finalPriceInr:
                          FLAGSHIP_PRICE_INR - TOP100_COUPON.discountInr,
                        used: metrics.top100Used,
                        max: metrics.top100Max,
                        active: metrics.top100Active,
                      },
                      {
                        code: TOP_SPECIAL_COUPON.code,
                        label: 'Special Discount Coupon',
                        discountInr: TOP_SPECIAL_COUPON.discountInr,
                        finalPriceInr:
                          FLAGSHIP_PRICE_INR - TOP_SPECIAL_COUPON.discountInr,
                        used: metrics.topSpecialUsed,
                        max: metrics.topSpecialMax,
                        active: metrics.topSpecialActive,
                      },
                    ].map((c) => (
                      <div
                        key={c.code}
                        className="rounded-2xl border border-[#303644] bg-[#10182A] p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-mono text-xs uppercase tracking-wider text-[#F27C72]">
                                {c.label}
                              </p>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  c.active
                                    ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                                    : 'border border-amber-400/35 bg-amber-400/10 text-amber-200'
                                }`}
                              >
                                {c.active ? 'Active' : 'Paused'}
                              </span>
                            </div>
                            <h3 className="mt-1 font-display text-2xl font-bold text-[#F5EFE3]">
                              {c.code}
                            </h3>
                            <p className="mt-1 text-xs text-[#A7ABB5]">
                              {formatInr(c.discountInr)} off (final{' '}
                              {formatInr(c.finalPriceInr)}) · 1 use per customer ·
                              Capped at {c.max} paid orders
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-display text-3xl font-bold tabular-nums text-[#F5EFE3]">
                              {c.used} / {c.max}
                            </p>
                            <p className="text-xs text-emerald-300">
                              {Math.max(0, c.max - c.used)} remaining
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#080B12]">
                          <div
                            className="h-full rounded-full bg-[#F27C72]"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round((c.used / Math.max(1, c.max)) * 100),
                              )}%`,
                            }}
                          />
                        </div>
                        <div className="mt-4 flex justify-end">
                          <button
                            type="button"
                            disabled={togglingCoupon === c.code}
                            onClick={() =>
                              void handleToggleCoupon(c.code, !c.active)
                            }
                            className="rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-1.5 text-[11px] font-medium text-[#F5EFE3] hover:border-[#F27C72]/60 disabled:opacity-50"
                          >
                            {togglingCoupon === c.code
                              ? 'Updating…'
                              : c.active
                                ? 'Pause Coupon'
                                : 'Activate Coupon'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-[#303644] bg-[#10182A]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#303644] bg-[#080B12]/70 text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                        <tr>
                          <th className="px-4 py-3">Coupon</th>
                          <th className="px-4 py-3">Order ID</th>
                          <th className="px-4 py-3">Customer Email</th>
                          <th className="px-4 py-3">Payment Ref</th>
                          <th className="px-4 py-3">Discount</th>
                          <th className="px-4 py-3">Confirmed At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#303644]/60">
                        {redemptions.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-8 text-center text-[#A7ABB5]">
                              No paid orders have redeemed a coupon yet.
                            </td>
                          </tr>
                        ) : (
                          redemptions.map((r) => (
                            <tr key={r.id}>
                              <td className="px-4 py-3 font-mono text-[#F27C72]">
                                {r.couponCode}
                              </td>
                              <td className="px-4 py-3 font-mono text-[#F5EFE3]">{r.orderId}</td>
                              <td className="px-4 py-3 text-[#A7ABB5]">{r.customerEmail}</td>
                              <td className="px-4 py-3 font-mono text-[#A7ABB5]">
                                {r.paymentReference || '—'}
                              </td>
                              <td className="px-4 py-3 font-mono text-[#F27C72]">
                                -{formatInr(r.discountInr)}
                              </td>
                              <td className="px-4 py-3 font-mono text-[#A7ABB5]">
                                {fmtDate(r.redeemedAt)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 7. PAYMENTS */}
              {section === 'payments' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#F27C72]/35 bg-[#10182A] p-5 text-xs">
                    <p className="font-semibold text-[#F5EFE3]">
                      Razorpay Gateway Status:{' '}
                      <span className="text-[#F27C72]">
                        {publicConfig?.razorpayConfigured
                          ? 'Active (server keys detected)'
                          : 'Pending Activation'}
                      </span>
                    </p>
                    <p className="mt-1 text-[#A7ABB5]">
                      No card numbers or CVVs are stored on this website. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment variables when ready to collect live payments.
                    </p>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-[#303644] bg-[#10182A]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#303644] bg-[#080B12]/70 text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                        <tr>
                          <th className="px-4 py-3">Order ID</th>
                          <th className="px-4 py-3">Method</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Reference</th>
                          <th className="px-4 py-3">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#303644]/60">
                        {orders.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-[#A7ABB5]">
                              No payment records yet.
                            </td>
                          </tr>
                        ) : (
                          orders.map((o) => (
                            <tr key={o.id}>
                              <td className="px-4 py-3 font-mono text-[#F5EFE3]">{o.id}</td>
                              <td className="px-4 py-3 uppercase text-[#A7ABB5]">{o.paymentMethod}</td>
                              <td className="px-4 py-3 text-[#F5EFE3]">{o.paymentStatus}</td>
                              <td className="px-4 py-3 font-mono text-[#A7ABB5]">
                                {o.paymentReference || '—'}
                              </td>
                              <td className="px-4 py-3 font-mono text-[#F5EFE3]">
                                {formatInr(o.finalAmountInr)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 8. REVIEWS & FEEDBACK */}
              {section === 'reviews' && (
                <div className="space-y-3">
                  {reviews.length === 0 ? (
                    <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-10 text-center text-xs text-[#A7ABB5]">
                      No customer reviews submitted yet.
                    </div>
                  ) : (
                    reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-2xl border border-[#303644] bg-[#10182A] p-5 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-[#F5EFE3]">
                              {rev.authorName} · {rev.rating}/5 ★{' '}
                              {rev.verifiedPurchase && (
                                <span className="ml-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                                  Verified Purchase
                                </span>
                              )}
                            </p>
                            <p className="mt-1 text-[#A7ABB5]">{rev.comment}</p>
                            {rev.feedback && (
                              <p className="mt-2 rounded-lg border border-[#303644] bg-[#080B12]/50 p-2 text-[#A7ABB5]">
                                Feedback: {rev.feedback}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-[#080B12] px-2.5 py-1 text-[10px] text-[#F5EFE3]">
                              {rev.status}
                            </span>
                            {rev.status !== 'Approved' && (
                              <button
                                type="button"
                                onClick={() => void handleModerateReview(rev.id, 'Approved')}
                                className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-[11px] font-medium text-emerald-300"
                              >
                                Approve
                              </button>
                            )}
                            {rev.status !== 'Hidden' && (
                              <button
                                type="button"
                                onClick={() => void handleModerateReview(rev.id, 'Hidden')}
                                className="rounded-lg border border-[#303644] px-3 py-1.5 text-[11px] text-[#A7ABB5] hover:text-[#F27C72]"
                              >
                                Hide
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 9. HELP & SUPPORT & 10. AI ESCALATIONS */}
              {(section === 'support' || section === 'escalations') && (
                <div className="space-y-4">
                  <div className="overflow-x-auto rounded-2xl border border-[#303644] bg-[#10182A]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#303644] bg-[#080B12]/70 text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                        <tr>
                          <th className="px-4 py-3">Ticket ID</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Summary</th>
                          <th className="px-4 py-3">Priority</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#303644]/60">
                        {(section === 'escalations'
                          ? escalationTickets
                          : supportTickets
                        ).length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-10 text-center text-[#A7ABB5]">
                              {section === 'escalations'
                                ? 'No AI escalations at the moment.'
                                : 'No direct support tickets yet.'}
                            </td>
                          </tr>
                        ) : (
                          (section === 'escalations'
                            ? escalationTickets
                            : supportTickets
                          ).map((t) => (
                            <tr key={t.id} className="hover:bg-[#151C2B]/50">
                              <td className="px-4 py-3 font-mono font-medium text-[#F5EFE3]">
                                {t.id}
                              </td>
                              <td className="px-4 py-3">
                                <p className="text-[#F5EFE3]">{t.customerName}</p>
                                <p className="text-[11px] text-[#A7ABB5]">{t.customerEmail}</p>
                              </td>
                              <td className="max-w-xs truncate px-4 py-3 text-[#A7ABB5]">
                                {t.summary}
                              </td>
                              <td className="px-4 py-3 text-[#F27C72]">{t.priority}</td>
                              <td className="px-4 py-3 text-[#F5EFE3]">
                                {t.status}
                                {t.contactedCustomer && (
                                  <span className="block text-[10px] text-emerald-300">
                                    Contacted
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => void openTicketDrawer(t)}
                                  className="rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-1.5 text-[11px] font-medium text-[#F5EFE3] hover:border-[#F27C72]/60"
                                >
                                  Open
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 11. SETTINGS */}
              {section === 'settings' && settingsDraft && (
                <form
                  onSubmit={handleSaveSettings}
                  className="max-w-2xl space-y-4 rounded-2xl border border-[#303644] bg-[#10182A] p-6 text-xs"
                >
                  <h2 className="font-display text-lg font-semibold text-[#F5EFE3]">
                    Store & Policy Settings
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block uppercase tracking-wider text-[#A7ABB5]">
                        Support Email
                      </label>
                      <input
                        value={settingsDraft.supportEmail}
                        onChange={(e) =>
                          setSettingsDraft((p) =>
                            p ? { ...p, supportEmail: e.target.value } : p,
                          )
                        }
                        className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-3.5 py-2.5 text-[#F5EFE3]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block uppercase tracking-wider text-[#A7ABB5]">
                        Shipping Fee (INR)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={settingsDraft.shippingInr}
                        onChange={(e) =>
                          setSettingsDraft((p) =>
                            p ? { ...p, shippingInr: Number(e.target.value) } : p,
                          )
                        }
                        className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-3.5 py-2.5 text-[#F5EFE3]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block uppercase tracking-wider text-[#A7ABB5]">
                        Tax Rate (e.g. 0 or 0.18)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        max={0.3}
                        value={settingsDraft.taxRate}
                        onChange={(e) =>
                          setSettingsDraft((p) =>
                            p ? { ...p, taxRate: Number(e.target.value) } : p,
                          )
                        }
                        className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-3.5 py-2.5 text-[#F5EFE3]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block uppercase tracking-wider text-[#A7ABB5]">
                        Exchange Window (Days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={settingsDraft.exchangeWindowDays}
                        onChange={(e) =>
                          setSettingsDraft((p) =>
                            p
                              ? { ...p, exchangeWindowDays: Number(e.target.value) }
                              : p,
                          )
                        }
                        className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-3.5 py-2.5 text-[#F5EFE3]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block uppercase tracking-wider text-[#A7ABB5]">
                      Additional Exchange Policy Note
                    </label>
                    <textarea
                      rows={3}
                      value={settingsDraft.exchangePolicyNote}
                      onChange={(e) =>
                        setSettingsDraft((p) =>
                          p ? { ...p, exchangePolicyNote: e.target.value } : p,
                        )
                      }
                      className="w-full resize-none rounded-xl border border-[#303644] bg-[#080B12] px-3.5 py-2.5 text-[#F5EFE3]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2.5 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60] disabled:opacity-50"
                  >
                    {savingSettings && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Save Settings
                  </button>
                </form>
              )}

              {/* 12. AUDIT LOG */}
              {section === 'audit' && (
                <div className="overflow-x-auto rounded-2xl border border-[#303644] bg-[#10182A]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#303644] bg-[#080B12]/70 text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                      <tr>
                        <th className="px-4 py-3">Time</th>
                        <th className="px-4 py-3">Admin</th>
                        <th className="px-4 py-3">Action</th>
                        <th className="px-4 py-3">Target</th>
                        <th className="px-4 py-3">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#303644]/60">
                      {auditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center text-[#A7ABB5]">
                            No admin audit entries recorded yet.
                          </td>
                        </tr>
                      ) : (
                        auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="px-4 py-3 font-mono text-[#A7ABB5]">
                              {fmtDate(log.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-[#A7ABB5]">{log.actorEmail}</td>
                            <td className="px-4 py-3 font-medium text-[#F5EFE3]">{log.action}</td>
                            <td className="px-4 py-3 font-mono text-[#F27C72]">
                              {log.targetType}/{log.targetId}
                            </td>
                            <td className="px-4 py-3 text-[#A7ABB5]">{log.details}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ORDER MANAGEMENT MODAL */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedOrder(null)}
        >
          <form
            onSubmit={handleSaveOrder}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#303644] bg-[#10182A] text-[#F5EFE3]"
          >
            <div className="flex items-center justify-between border-b border-[#303644] bg-[#080B12] px-6 py-4">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Manage Order {selectedOrder.id}
                </h3>
                <p className="text-xs text-[#A7ABB5]">{selectedOrder.customerEmail}</p>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="h-4 w-4 text-[#A7ABB5]" />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto px-6 py-5 text-xs">
              <div className="rounded-xl border border-[#303644] bg-[#080B12]/60 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                  Ordered Item{selectedOrder.items.length > 1 ? 's' : ''}
                </p>
                <ul className="mt-3 divide-y divide-[#303644]/70">
                  {selectedOrder.items.map((item, idx) => {
                    const colour = getOrderItemColour(item);
                    return (
                      <li
                        key={`${item.productId}-${item.variantId || colour}-${idx}`}
                        className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg border border-[#303644] bg-[#151C2B]">
                          <ProductPhoto
                            src={getOrderItemImage(item)}
                            kind="open-case"
                            alt={`${getDisplayProductName(item.name)} — ${colour}`}
                            imgClassName="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-xs font-semibold text-[#F5EFE3]">
                            {getDisplayProductName(item.name)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#A7ABB5]">
                            Colour:{' '}
                            <span className="font-medium text-[#F5EFE3]">
                              {colour}
                            </span>{' '}
                            · Qty {item.quantity} ·{' '}
                            {formatInr(item.unitPriceInr)} each
                          </p>
                        </div>
                        <span className="font-mono text-xs text-[#F5EFE3] tabular-nums">
                          {formatInr(item.unitPriceInr * item.quantity)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="rounded-xl border border-[#303644] bg-[#080B12]/60 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                  Immutable Delivery Address
                </p>
                <p className="mt-1.5 leading-relaxed text-[#F5EFE3]">
                  {selectedOrder.shippingAddress.fullName} · {selectedOrder.shippingAddress.mobile}
                  <br />
                  {selectedOrder.shippingAddress.houseNo}, {selectedOrder.shippingAddress.street}
                  {selectedOrder.shippingAddress.landmark ? `, ${selectedOrder.shippingAddress.landmark}` : ''}
                  <br />
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} — {selectedOrder.shippingAddress.pinCode}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[#A7ABB5]">Order Status</label>
                  <select
                    value={orderStatusDraft}
                    onChange={(e) => setOrderStatusDraft(e.target.value as OrderStatus)}
                    className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                  >
                    {ORDER_STATUS_LIST.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[#A7ABB5]">Payment Status</label>
                  <select
                    value={paymentStatusDraft}
                    onChange={(e) => setPaymentStatusDraft(e.target.value as PaymentStatus)}
                    className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                  >
                    <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                    <option value="PAYMENT_INITIATED">PAYMENT_INITIATED</option>
                    <option value="PAID">PAID</option>
                    <option value="FAILED">FAILED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
                <input
                  placeholder="Payment Reference ID"
                  value={paymentRefDraft}
                  onChange={(e) => setPaymentRefDraft(e.target.value)}
                  className="rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                />
                <input
                  placeholder="Tracking Number"
                  value={trackingNoDraft}
                  onChange={(e) => setTrackingNoDraft(e.target.value)}
                  className="rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                />
                <input
                  placeholder="Tracking URL (https://...)"
                  value={trackingUrlDraft}
                  onChange={(e) => setTrackingUrlDraft(e.target.value)}
                  className="sm:col-span-2 rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                />
                <input
                  placeholder="Timeline update note (visible to customer)"
                  value={orderNoteDraft}
                  onChange={(e) => setOrderNoteDraft(e.target.value)}
                  className="sm:col-span-2 rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                />
              </div>
              {(() => {
                const orderCouponDef = getCouponDefinition(
                  selectedOrder.couponCode,
                );
                if (!orderCouponDef) return null;
                return (
                  <p className="rounded-lg border border-[#F27C72]/35 bg-[#F27C72]/10 p-2.5 text-[#F5EFE3]">
                    Marking payment as <span className="font-semibold">PAID</span>{' '}
                    atomically checks and redeems{' '}
                    <span className="font-mono font-semibold">
                      {orderCouponDef.code}
                    </span>{' '}
                    (max {orderCouponDef.maxSuccessfulOrders} paid orders, 1 per
                    customer).
                  </p>
                );
              })()}
            </div>
            <div className="flex justify-end gap-2 border-t border-[#303644] bg-[#080B12] px-6 py-4">
              <button type="button" onClick={() => setSelectedOrder(null)} className="rounded-lg border border-[#303644] px-4 py-2 text-xs text-[#A7ABB5]">
                Cancel
              </button>
              <button type="submit" disabled={savingOrder} className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2 text-xs font-semibold text-[#080B12]">
                {savingOrder && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Order Update
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EXCHANGE REVIEW MODAL */}
      {selectedExchange && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedExchange(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#303644] bg-[#10182A] text-[#F5EFE3]"
          >
            <div className="flex items-center justify-between border-b border-[#303644] bg-[#080B12] px-6 py-4">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Exchange Review · {selectedExchange.id}
                </h3>
                <p className="text-xs text-[#A7ABB5]">
                  Order {selectedExchange.orderId} · Delivered {fmtDate(selectedExchange.deliveredAt)}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedExchange(null)}>
                <X className="h-4 w-4 text-[#A7ABB5]" />
              </button>
            </div>
            <div className="space-y-5 overflow-y-auto px-6 py-5 text-xs">
              <div className="rounded-xl border border-[#303644] bg-[#080B12]/60 p-4">
                <p className="font-semibold text-[#F5EFE3]">{selectedExchange.reason}</p>
                <p className="mt-1.5 text-[#A7ABB5]">{selectedExchange.description}</p>
                {selectedExchange.evidenceFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setViewerFiles(selectedExchange)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#F27C72]/15 px-3 py-1.5 font-medium text-[#F27C72]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect {selectedExchange.evidenceFiles.length} Private Evidence File(s)
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveExchange} className="space-y-3">
                <div>
                  <label className="mb-1 block text-[#A7ABB5]">Decision / Status</label>
                  <select
                    value={exchangeStatusDraft}
                    onChange={(e) => setExchangeStatusDraft(e.target.value as ExchangeStatus)}
                    className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                  >
                    {EXCHANGE_STATUS_LIST.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                {exchangeStatusDraft === 'Rejected' && (
                  <div>
                    <label className="mb-1 block font-semibold text-[#F27C72]">
                      Mandatory Rejection Reason (visible to customer)
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={rejectionReasonDraft}
                      onChange={(e) => setRejectionReasonDraft(e.target.value)}
                      className="w-full rounded-xl border border-[#F27C72]/60 bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-[#A7ABB5]">
                    Customer-Visible Response
                  </label>
                  <textarea
                    rows={2}
                    value={adminResponseDraft}
                    onChange={(e) => setAdminResponseDraft(e.target.value)}
                    placeholder="Instructions, pickup info, or clarification request…"
                    className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                  />
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={savingExchange} className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2 font-semibold text-[#080B12]">
                    {savingExchange && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Update Exchange Status
                  </button>
                </div>
              </form>

              {/* Isolated Private Admin Notes */}
              <div className="rounded-xl border border-[#303644] bg-[#080B12]/70 p-4">
                <p className="flex items-center gap-1.5 font-semibold text-[#F5EFE3]">
                  <Lock className="h-3.5 w-3.5 text-[#F27C72]" />
                  Private Internal Notes (Admin Only)
                </p>
                <div className="mt-2 flex gap-2">
                  <input
                    value={newExchangeNote}
                    onChange={(e) => setNewExchangeNote(e.target.value)}
                    placeholder="Add internal review note (hidden from customer)…"
                    className="flex-1 rounded-lg border border-[#303644] bg-[#10182A] px-3 py-2 text-[#F5EFE3]"
                  />
                  <button type="button" onClick={() => void handleAddExchangeNote()} className="rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-2 font-medium text-[#F5EFE3]">
                    Add Note
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {exchangePrivateNotes.map((n) => (
                    <div key={n.id} className="rounded-lg border border-[#303644]/60 bg-[#10182A] p-2.5">
                      <p className="text-[#F5EFE3]">{n.note}</p>
                      <p className="mt-1 font-mono text-[10px] text-[#A7ABB5]">
                        {n.authorEmail} · {fmtDate(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TICKET / AI ESCALATION MODAL */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedTicket(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#303644] bg-[#10182A] text-[#F5EFE3]"
          >
            <div className="flex items-center justify-between border-b border-[#303644] bg-[#080B12] px-6 py-4">
              <div>
                <h3 className="font-display text-base font-semibold">
                  {selectedTicket.source === 'AI_ESCALATION' ? 'AI Escalation' : 'Support Ticket'} · {selectedTicket.id}
                </h3>
                <p className="text-xs text-[#A7ABB5]">
                  {selectedTicket.customerName} ({selectedTicket.customerEmail} · {selectedTicket.customerPhone || 'No phone'})
                </p>
              </div>
              <button type="button" onClick={() => setSelectedTicket(null)}>
                <X className="h-4 w-4 text-[#A7ABB5]" />
              </button>
            </div>
            <div className="space-y-5 overflow-y-auto px-6 py-5 text-xs">
              <div className="rounded-xl border border-[#303644] bg-[#080B12]/60 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#F27C72]">Summary</p>
                <p className="mt-1 text-[#F5EFE3]">{selectedTicket.summary}</p>
              </div>
              <div className="space-y-2 rounded-xl border border-[#303644] bg-[#080B12]/40 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">Transcript</p>
                {selectedTicket.messages.map((m, idx) => (
                  <div key={idx} className={`rounded-lg p-2.5 ${m.role === 'user' ? 'bg-[#151C2B] text-[#F5EFE3]' : 'border border-[#303644]/60 bg-[#080B12] text-[#A7ABB5]'}`}>
                    <span className="font-mono text-[10px] uppercase text-[#F27C72]">{m.role}</span>
                    <p className="mt-0.5">{m.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSaveTicket} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    value={ticketPriorityDraft}
                    onChange={(e) => setTicketPriorityDraft(e.target.value as TicketPriority)}
                    className="rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                  >
                    {TICKET_PRIORITY_LIST.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  <select
                    value={ticketStatusDraft}
                    onChange={(e) => setTicketStatusDraft(e.target.value as TicketStatus)}
                    className="rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                  >
                    {TICKET_STATUS_LIST.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-[#A7ABB5]">
                  <input
                    type="checkbox"
                    checked={ticketContactedDraft}
                    onChange={(e) => setTicketContactedDraft(e.target.checked)}
                    className="accent-[#F27C72]"
                  />
                  Mark customer as contacted
                </label>
                <textarea
                  rows={2}
                  value={ticketResolutionDraft}
                  onChange={(e) => setTicketResolutionDraft(e.target.value)}
                  placeholder="Customer-visible resolution note…"
                  className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-3 py-2 text-[#F5EFE3]"
                />
                <div className="flex justify-end">
                  <button type="submit" disabled={savingTicket} className="rounded-lg bg-[#F27C72] px-5 py-2 font-semibold text-[#080B12]">
                    {savingTicket ? 'Saving…' : 'Save Ticket Update'}
                  </button>
                </div>
              </form>
              <div className="rounded-xl border border-[#303644] bg-[#080B12]/70 p-4">
                <p className="flex items-center gap-1.5 font-semibold text-[#F5EFE3]">
                  <Lock className="h-3.5 w-3.5 text-[#F27C72]" />
                  Private Internal Notes (Admin Only)
                </p>
                <div className="mt-2 flex gap-2">
                  <input
                    value={newTicketNote}
                    onChange={(e) => setNewTicketNote(e.target.value)}
                    placeholder="Add internal follow-up note…"
                    className="flex-1 rounded-lg border border-[#303644] bg-[#10182A] px-3 py-2 text-[#F5EFE3]"
                  />
                  <button type="button" onClick={() => void handleAddTicketNote()} className="rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-2 font-medium text-[#F5EFE3]">
                    Add Note
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {ticketPrivateNotes.map((n) => (
                    <div key={n.id} className="rounded-lg border border-[#303644]/60 bg-[#10182A] p-2.5">
                      <p className="text-[#F5EFE3]">{n.note}</p>
                      <p className="mt-1 font-mono text-[10px] text-[#A7ABB5]">
                        {n.authorEmail} · {fmtDate(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <EvidenceViewerModal
        open={Boolean(viewerFiles)}
        onClose={() => setViewerFiles(null)}
        files={viewerFiles?.evidenceFiles || []}
        exchangeId={viewerFiles?.id || ''}
      />
    </section>
  );
};
