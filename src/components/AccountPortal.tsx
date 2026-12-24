import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  Eye,
  HelpCircle,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  RefreshCcw,
  ShieldCheck,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  FAQ_ITEMS,
  FLAGSHIP_PRODUCT_ID,
  formatInr,
  getPaymentLinkForAmount,
  safeHttpsUrl,
  SUPPORT_EMAIL_PLACEHOLDER,
  SUPPORT_RESPONSE_SLA,
} from '../config/commerce';
import {
  getDisplayProductName,
  getOrderItemColour,
  getOrderItemImage,
} from '../data/product';
import { authService } from '../services/authService';
import { commerceService } from '../services/commerceService';
import {
  DeliveryAddress,
  ExchangeRecord,
  OrderRecord,
  ReviewRecord,
  StoreSettingsRecord,
  SupportTicketRecord,
  UserProfile,
} from '../types/app';
import { EvidenceViewerModal } from './EvidenceViewerModal';
import { ExchangeRequestModal } from './ExchangeRequestModal';
import { ProductPhoto } from './ProductPhoto';
import { SupportChatbot } from './SupportChatbot';

export type AccountTab =
  | 'profile'
  | 'orders'
  | 'addresses'
  | 'exchanges'
  | 'support'
  | 'reviews';

interface AccountPortalProps {
  currentUser: UserProfile;
  initialTab?: AccountTab;
  storeSettings: StoreSettingsRecord;
  onUserUpdated: (next: Partial<UserProfile>) => void;
  onLogout: () => Promise<void>;
  onOpenPolicy: () => void;
  onBrowseProducts: () => void;
}

const EMPTY_ADDRESS: Omit<
  DeliveryAddress,
  'id' | 'userId' | 'createdAt' | 'updatedAt'
> = {
  fullName: '',
  mobile: '',
  houseNo: '',
  street: '',
  landmark: '',
  city: '',
  state: '',
  pinCode: '',
  country: 'India',
  isDefault: false,
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function isOrderExchangeEligible(order: OrderRecord): {
  eligible: boolean;
  reason: string;
} {
  if (order.orderStatus !== 'Delivered') {
    return {
      eligible: false,
      reason: 'Available once your order is delivered.',
    };
  }
  if (!order.exchangeDeadlineAt) {
    return {
      eligible: false,
      reason: 'Delivery confirmation date pending.',
    };
  }
  const deadline = new Date(order.exchangeDeadlineAt);
  if (Date.now() > deadline.getTime()) {
    return {
      eligible: false,
      reason: `Exchange window closed on ${formatDate(order.exchangeDeadlineAt)}.`,
    };
  }
  return {
    eligible: true,
    reason: `Eligible for exchange until ${formatDate(order.exchangeDeadlineAt)}.`,
  };
}

export const AccountPortal: React.FC<AccountPortalProps> = ({
  currentUser,
  initialTab = 'profile',
  storeSettings,
  onUserUpdated,
  onLogout,
  onOpenPolicy,
  onBrowseProducts,
}) => {
  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [exchanges, setExchanges] = useState<ExchangeRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Profile form state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(currentUser.fullName);
  const [profilePhone, setProfilePhone] = useState(currentUser.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form state
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Order detail & exchange modal state
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [exchangeOrder, setExchangeOrder] = useState<OrderRecord | null>(null);
  const [viewerExchange, setViewerExchange] = useState<ExchangeRecord | null>(
    null,
  );

  // Address form state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);

  // Support ticket form & FAQ
  const [ticketCategory, setTicketCategory] = useState('Order Inquiry');
  const [ticketOrderId, setTicketOrderId] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketPhone, setTicketPhone] = useState(currentUser.phone || '');
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setProfileName(currentUser.fullName);
    setProfilePhone(currentUser.phone || '');
    setTicketPhone(currentUser.phone || '');
  }, [currentUser.fullName, currentUser.phone]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ord, addr, exc, tkt, rev] = await Promise.all([
        commerceService.listCustomerOrders(currentUser.id).catch(() => []),
        commerceService.listAddresses(currentUser.id).catch(() => []),
        commerceService.listCustomerExchanges(currentUser.id).catch(() => []),
        commerceService.listCustomerTickets(currentUser.id).catch(() => []),
        commerceService.listCustomerReviews(currentUser.id).catch(() => []),
      ]);
      setOrders(ord);
      setAddresses(addr);
      setExchanges(exc);
      setTickets(tkt);
      setReviews(rev);
    } finally {
      setLoading(false);
    }
  }, [currentUser.id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setBanner(null);
    const res = await authService.updateCustomerProfile(
      profileName,
      profilePhone,
    );
    setSavingProfile(false);
    if (res.ok) {
      onUserUpdated({
        fullName: profileName.trim(),
        phone: profilePhone.trim(),
      });
      setEditingProfile(false);
      showToast('success', res.message);
    } else {
      showToast('error', res.message);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('error', 'New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    setBanner(null);
    const res = await authService.changePassword(currentPassword, newPassword);
    setSavingPassword(false);
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordForm(false);
      showToast('success', res.message);
    } else {
      showToast('error', res.message);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !addressForm.fullName.trim() ||
      !addressForm.mobile.trim() ||
      !addressForm.houseNo.trim() ||
      !addressForm.street.trim() ||
      !addressForm.city.trim() ||
      !addressForm.state.trim() ||
      !addressForm.pinCode.trim()
    ) {
      showToast('error', 'Please complete all required address fields.');
      return;
    }
    setSavingAddress(true);
    setBanner(null);
    try {
      await commerceService.saveAddress(
        currentUser.id,
        addressForm,
        editingAddressId || undefined,
      );
      setShowAddressForm(false);
      setEditingAddressId(null);
      setAddressForm(EMPTY_ADDRESS);
      const nextAddresses = await commerceService.listAddresses(currentUser.id);
      setAddresses(nextAddresses);
      showToast(
        'success',
        editingAddressId
          ? 'Delivery address updated.'
          : 'New delivery address saved.',
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to save address.',
      );
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    setBanner(null);
    try {
      await commerceService.deleteAddress(currentUser.id, id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('success', 'Address removed.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to remove address.',
      );
    }
  };

  const handleSetDefaultAddress = async (addr: DeliveryAddress) => {
    try {
      await commerceService.saveAddress(
        currentUser.id,
        {
          fullName: addr.fullName,
          mobile: addr.mobile,
          houseNo: addr.houseNo,
          street: addr.street,
          landmark: addr.landmark,
          city: addr.city,
          state: addr.state,
          pinCode: addr.pinCode,
          country: addr.country,
          isDefault: true,
        },
        addr.id,
      );
      const nextAddresses = await commerceService.listAddresses(currentUser.id);
      setAddresses(nextAddresses);
      showToast('success', 'Default delivery address updated.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to update default address.',
      );
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ticketMessage.trim().length < 10) {
      showToast('error', 'Please describe your request in at least 10 characters.');
      return;
    }
    setSubmittingTicket(true);
    setBanner(null);
    try {
      const id = await commerceService.createSupportTicket({
        user: currentUser,
        source: 'SUPPORT_FORM',
        category: ticketCategory,
        summary: ticketMessage.trim().slice(0, 200),
        messages: [
          {
            role: 'user',
            text: ticketMessage.trim(),
            timestamp: new Date().toISOString(),
          },
        ],
        orderId: ticketOrderId || null,
        priority: 'Medium',
        customerPhone: ticketPhone,
      });
      setTicketMessage('');
      setTicketOrderId('');
      const updated = await commerceService.listCustomerTickets(currentUser.id);
      setTickets(updated);
      showToast(
        'success',
        `Support ticket ${id} submitted. ${SUPPORT_RESPONSE_SLA}`,
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to submit support ticket.',
      );
    } finally {
      setSubmittingTicket(false);
    }
  };

  const deliveredBe001Order = orders.find(
    (o) =>
      o.orderStatus === 'Delivered' &&
      o.items.some((i) => i.productId === FLAGSHIP_PRODUCT_ID),
  );

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewComment.trim().length < 8) {
      showToast('error', 'Please enter at least 8 characters in your review.');
      return;
    }
    setSubmittingReview(true);
    setBanner(null);
    try {
      await commerceService.submitReview({
        user: currentUser,
        productId: FLAGSHIP_PRODUCT_ID,
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
        feedback: reviewFeedback,
        verifiedOrderId: deliveredBe001Order?.id ?? null,
      });
      setReviewTitle('');
      setReviewComment('');
      setReviewFeedback('');
      setReviewRating(5);
      const updated = await commerceService.listCustomerReviews(currentUser.id);
      setReviews(updated);
      showToast('success', 'Thank you! Your review has been saved.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to submit review.',
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const hasPassword = authService.hasPasswordProvider();
  const supportEmailDisplay =
    storeSettings.supportEmail || SUPPORT_EMAIL_PLACEHOLDER;

  const tabs: { id: AccountTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
    {
      id: 'orders',
      label: 'My Orders',
      icon: <Package className="h-4 w-4" />,
      count: orders.length,
    },
    {
      id: 'addresses',
      label: 'My Addresses',
      icon: <MapPin className="h-4 w-4" />,
      count: addresses.length,
    },
    {
      id: 'exchanges',
      label: 'Exchange History',
      icon: <RefreshCcw className="h-4 w-4" />,
      count: exchanges.length,
    },
    {
      id: 'support',
      label: 'Help & Support',
      icon: <HelpCircle className="h-4 w-4" />,
      count: tickets.length,
    },
    {
      id: 'reviews',
      label: 'Reviews & Feedback',
      icon: <Star className="h-4 w-4" />,
      count: reviews.length,
    },
  ];

  return (
    <section className="mx-auto min-h-[75vh] max-w-7xl px-4 pb-24 pt-28 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#303644] pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#F27C72]">
            My Account
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F5EFE3]">
            {currentUser.fullName}
          </h1>
          <p className="mt-1 text-sm text-[#A7ABB5]">{currentUser.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="inline-flex items-center gap-2 rounded-lg border border-[#303644] bg-[#151C2B] px-4 py-2 text-xs font-medium text-[#A7ABB5] transition hover:border-[#F27C72]/60 hover:text-[#F5EFE3]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {banner && (
        <div
          className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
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
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-current opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Navigation */}
        <aside className="lg:col-span-3">
          <nav className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                    active
                      ? 'border-[#F27C72]/60 bg-[#F27C72]/12 text-[#F5EFE3]'
                      : 'border-[#303644]/70 bg-[#10182A] text-[#A7ABB5] hover:border-[#303644] hover:text-[#F5EFE3]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={active ? 'text-[#F27C72]' : 'text-[#A7ABB5]'}>
                      {tab.icon}
                    </span>
                    {tab.label}
                  </span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span className="rounded-full bg-[#080B12] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#A7ABB5]">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Panel Content */}
        <div className="lg:col-span-9">
          {loading && activeTab !== 'profile' ? (
            <div className="flex items-center justify-center rounded-2xl border border-[#303644] bg-[#10182A] py-20 text-sm text-[#A7ABB5]">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#F27C72]" />
              Loading your account data…
            </div>
          ) : (
            <>
              {/* A. MY PROFILE */}
              {activeTab === 'profile' && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#303644] pb-4">
                      <h2 className="font-display text-lg font-semibold text-[#F5EFE3]">
                        Profile Details
                      </h2>
                      {!editingProfile && (
                        <button
                          type="button"
                          onClick={() => setEditingProfile(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-1.5 text-xs font-medium text-[#F5EFE3] transition hover:border-[#F27C72]/60"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-[#F27C72]" />
                          Edit Profile
                        </button>
                      )}
                    </div>

                    {editingProfile ? (
                      <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className="mb-1.5 block text-xs uppercase tracking-wider text-[#A7ABB5]">
                              Full Name
                            </label>
                            <input
                              type="text"
                              value={profileName}
                              onChange={(e) => setProfileName(e.target.value)}
                              className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                            />
                          </div>
                          <div>
                            <label className="mb-1.5 block text-xs uppercase tracking-wider text-[#A7ABB5]">
                              Phone Number
                            </label>
                            <input
                              type="tel"
                              value={profilePhone}
                              onChange={(e) => setProfilePhone(e.target.value)}
                              placeholder="+91 98765 43210"
                              className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProfile(false);
                              setProfileName(currentUser.fullName);
                              setProfilePhone(currentUser.phone || '');
                            }}
                            className="rounded-lg border border-[#303644] px-4 py-2 text-xs text-[#A7ABB5]"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={savingProfile}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60] disabled:opacity-50"
                          >
                            {savingProfile && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            Save Changes
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                            Full Name
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#F5EFE3]">
                            {currentUser.fullName}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                            Email Address
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#F5EFE3]">
                            {currentUser.email}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                            Phone Number
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#F5EFE3]">
                            {currentUser.phone || 'Not added yet'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Security / Change Password */}
                  <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Lock className="h-5 w-5 text-[#F27C72]" />
                        <div>
                          <h3 className="font-display text-base font-semibold text-[#F5EFE3]">
                            Password & Security
                          </h3>
                          <p className="text-xs text-[#A7ABB5]">
                            {hasPassword
                              ? 'Update your account password anytime.'
                              : 'You signed in with Google. Password management is handled by your Google account.'}
                          </p>
                        </div>
                      </div>
                      {hasPassword && (
                        <button
                          type="button"
                          onClick={() => setShowPasswordForm((p) => !p)}
                          className="rounded-lg border border-[#303644] bg-[#151C2B] px-3.5 py-2 text-xs font-medium text-[#F5EFE3] hover:border-[#F27C72]/60"
                        >
                          {showPasswordForm ? 'Close' : 'Change Password'}
                        </button>
                      )}
                    </div>

                    {showPasswordForm && hasPassword && (
                      <form
                        onSubmit={handleChangePassword}
                        className="mt-5 grid grid-cols-1 gap-4 border-t border-[#303644] pt-5 sm:grid-cols-3"
                      >
                        <input
                          type="password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Current password"
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="New password"
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm new password"
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <div className="sm:col-span-3 flex justify-end">
                          <button
                            type="submit"
                            disabled={savingPassword}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60] disabled:opacity-50"
                          >
                            {savingPassword && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            Update Password
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* B. MY ORDERS */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-12 text-center">
                      <Package className="mx-auto h-8 w-8 text-[#F27C72]/80" />
                      <h3 className="mt-4 font-display text-lg font-semibold text-[#F5EFE3]">
                        No orders yet
                      </h3>
                      <p className="mt-1.5 text-sm text-[#A7ABB5]">
                        Once you place an order for BETAEVO Buds, you can track delivery and manage exchanges right here.
                      </p>
                      <button
                        type="button"
                        onClick={onBrowseProducts}
                        className="mt-5 rounded-lg bg-[#F27C72] px-5 py-2.5 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60]"
                      >
                        Explore BETAEVO Buds
                      </button>
                    </div>
                  ) : (
                    orders.map((order) => {
                      const eligibility = isOrderExchangeEligible(order);
                      const firstItem = order.items[0];
                      const itemsSummary = order.items
                        .map(
                          (item) =>
                            `${getOrderItemColour(item)} × ${item.quantity}`,
                        )
                        .join(' · ');
                      return (
                        <div
                          key={order.id}
                          className="rounded-2xl border border-[#303644] bg-[#10182A] p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                              <div className="hidden h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-[#303644] bg-[#151C2B] sm:block">
                                <ProductPhoto
                                  src={getOrderItemImage(firstItem)}
                                  kind="open-case"
                                  alt={`${getDisplayProductName(firstItem?.name)} — ${getOrderItemColour(firstItem)}`}
                                  imgClassName="h-full w-full object-cover"
                                />
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <span className="font-mono text-sm font-semibold text-[#F5EFE3]">
                                    {order.id}
                                  </span>
                                  <span className="rounded-full border border-[#303644] bg-[#151C2B] px-2.5 py-0.5 text-[11px] font-medium text-[#F5EFE3]">
                                    {order.orderStatus}
                                  </span>
                                  <span className="rounded-full border border-[#F27C72]/30 bg-[#F27C72]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#F27C72]">
                                    Payment: {order.paymentStatus.replace(/_/g, ' ')}
                                  </span>
                                </div>
                                <p className="mt-1.5 text-xs text-[#A7ABB5]">
                                  Placed on {formatDate(order.createdAt)} ·{' '}
                                  {getDisplayProductName(firstItem?.name)}
                                </p>
                                <p className="mt-0.5 text-xs text-[#F5EFE3]/90">
                                  Colour: {itemsSummary}
                                </p>
                                {order.orderStatus === 'Delivered' && (
                                  <p className="mt-1 text-xs text-emerald-300">
                                    {eligibility.reason}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="text-right">
                              <p className="font-display text-lg font-bold tabular-nums text-[#F5EFE3]">
                                {formatInr(order.finalAmountInr)}
                              </p>
                              {order.couponCode && (
                                <p className="font-mono text-[11px] text-[#F27C72]">
                                  Coupon {order.couponCode} (-{formatInr(order.discountInr)})
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#303644]/80 pt-4">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#303644] bg-[#151C2B] px-3.5 py-2 text-xs font-medium text-[#F5EFE3] hover:border-[#F27C72]/60"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View Order Details
                            </button>
                            <button
                              type="button"
                              disabled={!eligibility.eligible}
                              onClick={() => setExchangeOrder(order)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F27C72] px-3.5 py-2 text-xs font-semibold text-[#080B12] transition hover:bg-[#E56A60] disabled:cursor-not-allowed disabled:bg-[#303644] disabled:text-[#A7ABB5]"
                            >
                              <RefreshCcw className="h-3.5 w-3.5" />
                              Request Exchange
                            </button>
                            <button
                              type="button"
                              onClick={onOpenPolicy}
                              className="ml-auto text-xs text-[#A7ABB5] underline underline-offset-4 hover:text-[#F27C72]"
                            >
                              15-Day Exchange Policy
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* C. MY ADDRESSES */}
              {activeTab === 'addresses' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-[#F5EFE3]">
                        Saved Delivery Addresses
                      </h2>
                      <p className="text-xs text-[#A7ABB5]">
                        Each order preserves an immutable snapshot of the address chosen at checkout.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddressId(null);
                        setAddressForm({
                          ...EMPTY_ADDRESS,
                          fullName: currentUser.fullName,
                          mobile: currentUser.phone || '',
                          isDefault: addresses.length === 0,
                        });
                        setShowAddressForm(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F27C72] px-4 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60]"
                    >
                      <Plus className="h-4 w-4" />
                      Add Address
                    </button>
                  </div>

                  {showAddressForm && (
                    <form
                      onSubmit={handleSaveAddress}
                      className="rounded-2xl border border-[#F27C72]/35 bg-[#10182A] p-6"
                    >
                      <h3 className="mb-4 font-display text-base font-semibold text-[#F5EFE3]">
                        {editingAddressId ? 'Edit Address' : 'New Delivery Address'}
                      </h3>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <input
                          required
                          placeholder="Full name *"
                          value={addressForm.fullName}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, fullName: e.target.value }))
                          }
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <input
                          required
                          placeholder="Mobile number *"
                          value={addressForm.mobile}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, mobile: e.target.value }))
                          }
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <input
                          required
                          placeholder="Flat / House No. *"
                          value={addressForm.houseNo}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, houseNo: e.target.value }))
                          }
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <input
                          required
                          placeholder="Street / Area *"
                          value={addressForm.street}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, street: e.target.value }))
                          }
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <input
                          placeholder="Landmark (optional)"
                          value={addressForm.landmark}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, landmark: e.target.value }))
                          }
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <input
                          required
                          placeholder="City *"
                          value={addressForm.city}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, city: e.target.value }))
                          }
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <input
                          required
                          placeholder="State *"
                          value={addressForm.state}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, state: e.target.value }))
                          }
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                        <input
                          required
                          placeholder="PIN Code *"
                          value={addressForm.pinCode}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, pinCode: e.target.value }))
                          }
                          className="rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                        />
                      </div>
                      <label className="mt-4 flex items-center gap-2 text-xs text-[#A7ABB5]">
                        <input
                          type="checkbox"
                          checked={addressForm.isDefault}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, isDefault: e.target.checked }))
                          }
                          className="accent-[#F27C72]"
                        />
                        Set as default delivery address
                      </label>
                      <div className="mt-5 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddressForm(false);
                            setEditingAddressId(null);
                          }}
                          className="rounded-lg border border-[#303644] px-4 py-2 text-xs text-[#A7ABB5]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingAddress}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60] disabled:opacity-50"
                        >
                          {savingAddress && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          )}
                          Save Address
                        </button>
                      </div>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-10 text-center text-sm text-[#A7ABB5]">
                      No saved delivery addresses yet. Add one to make checkout effortless.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {addresses.map((addr) => (
                        <div
                          key={addr.id}
                          className="flex flex-col justify-between rounded-2xl border border-[#303644] bg-[#10182A] p-5"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-[#F5EFE3]">
                                {addr.fullName}
                              </p>
                              {addr.isDefault && (
                                <span className="rounded-full border border-[#F27C72]/40 bg-[#F27C72]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#F27C72]">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-xs leading-relaxed text-[#A7ABB5]">
                              {addr.houseNo}, {addr.street}
                              {addr.landmark ? `, ${addr.landmark}` : ''}
                              <br />
                              {addr.city}, {addr.state} — {addr.pinCode}
                              <br />
                              {addr.country} · Mobile: {addr.mobile}
                            </p>
                          </div>
                          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#303644]/80 pt-3 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAddressId(addr.id);
                                setAddressForm({
                                  fullName: addr.fullName,
                                  mobile: addr.mobile,
                                  houseNo: addr.houseNo,
                                  street: addr.street,
                                  landmark: addr.landmark,
                                  city: addr.city,
                                  state: addr.state,
                                  pinCode: addr.pinCode,
                                  country: addr.country,
                                  isDefault: addr.isDefault,
                                });
                                setShowAddressForm(true);
                              }}
                              className="text-[#F5EFE3] hover:text-[#F27C72]"
                            >
                              Edit
                            </button>
                            {!addr.isDefault && (
                              <button
                                type="button"
                                onClick={() => void handleSetDefaultAddress(addr)}
                                className="text-[#A7ABB5] hover:text-[#F5EFE3]"
                              >
                                Set Default
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteAddress(addr.id)}
                              className="ml-auto inline-flex items-center gap-1 text-[#A7ABB5] hover:text-[#F27C72]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* D. EXCHANGE HISTORY */}
              {activeTab === 'exchanges' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-[#F5EFE3]">
                      Exchange Requests
                    </h2>
                    <button
                      type="button"
                      onClick={onOpenPolicy}
                      className="text-xs font-medium text-[#F27C72] underline underline-offset-4"
                    >
                      15-Day Exchange Policy & Terms
                    </button>
                  </div>

                  {exchanges.length === 0 ? (
                    <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-10 text-center text-sm text-[#A7ABB5]">
                      You have not submitted any exchange requests. Eligible delivered orders can request an exchange within 15 days of delivery from My Orders.
                    </div>
                  ) : (
                    exchanges.map((exc) => (
                      <div
                        key={exc.id}
                        className="rounded-2xl border border-[#303644] bg-[#10182A] p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-semibold text-[#F5EFE3]">
                                {exc.id}
                              </span>
                              <span className="rounded-full border border-[#F27C72]/35 bg-[#F27C72]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#F27C72]">
                                {exc.status}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#A7ABB5]">
                              Order {exc.orderId} · {exc.productName} · Submitted{' '}
                              {formatDate(exc.createdAt)}
                            </p>
                          </div>
                          {exc.evidenceFiles.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setViewerExchange(exc)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-1.5 text-xs font-medium text-[#F5EFE3] hover:border-[#F27C72]/60"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#F27C72]" />
                              View Evidence ({exc.evidenceFiles.length})
                            </button>
                          )}
                        </div>

                        <div className="mt-3 rounded-xl border border-[#303644]/70 bg-[#080B12]/50 p-3.5 text-xs">
                          <p className="font-semibold text-[#F5EFE3]">
                            Reason: {exc.reason}
                          </p>
                          <p className="mt-1 text-[#A7ABB5]">{exc.description}</p>
                        </div>

                        {exc.rejectionReason && (
                          <div className="mt-3 rounded-xl border border-[#F27C72]/45 bg-[#F27C72]/10 p-3.5 text-xs">
                            <p className="font-semibold text-[#F27C72]">
                              Rejection Reason
                            </p>
                            <p className="mt-1 text-[#F5EFE3]">
                              {exc.rejectionReason}
                            </p>
                          </div>
                        )}

                        {exc.adminResponse && (
                          <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
                            <p className="font-semibold text-emerald-300">
                              BETAEVO Team Response
                            </p>
                            <p className="mt-1 text-[#F5EFE3]">
                              {exc.adminResponse}
                            </p>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* E. HELP & SUPPORT */}
              {activeTab === 'support' && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-6">
                    <h2 className="font-display text-lg font-semibold text-[#F5EFE3]">
                      Help & Support
                    </h2>
                    <p className="mt-1.5 text-sm text-[#A7ABB5]">
                      {SUPPORT_RESPONSE_SLA} Direct contact:{' '}
                      <span className="font-mono text-[#F5EFE3]">
                        {supportEmailDisplay}
                      </span>
                    </p>
                  </div>

                  {/* Embedded AI Support Chatbot */}
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-[#F5EFE3]">
                      <MessageSquare className="h-4 w-4 text-[#F27C72]" />
                      Instant Support Assistant
                    </h3>
                    <SupportChatbot
                      currentUser={currentUser}
                      embedded
                      onTicketCreated={async () => {
                        const updated = await commerceService.listCustomerTickets(
                          currentUser.id,
                        );
                        setTickets(updated);
                      }}
                    />
                  </div>

                  {/* Raise a Support Ticket */}
                  <form
                    onSubmit={handleCreateTicket}
                    className="rounded-2xl border border-[#303644] bg-[#10182A] p-6"
                  >
                    <h3 className="font-display text-base font-semibold text-[#F5EFE3]">
                      Raise a Support Ticket
                    </h3>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <select
                        value={ticketCategory}
                        onChange={(e) => setTicketCategory(e.target.value)}
                        className="rounded-xl border border-[#303644] bg-[#080B12] px-3.5 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                      >
                        <option>Order Inquiry</option>
                        <option>Exchange Assistance</option>
                        <option>Payment Issue</option>
                        <option>Product Question</option>
                        <option>Other</option>
                      </select>
                      <select
                        value={ticketOrderId}
                        onChange={(e) => setTicketOrderId(e.target.value)}
                        className="rounded-xl border border-[#303644] bg-[#080B12] px-3.5 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                      >
                        <option value="">Link an order (optional)</option>
                        {orders.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.id} ({o.orderStatus})
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        value={ticketPhone}
                        onChange={(e) => setTicketPhone(e.target.value)}
                        placeholder="Callback phone number"
                        className="rounded-xl border border-[#303644] bg-[#080B12] px-3.5 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                      />
                    </div>
                    <textarea
                      rows={4}
                      value={ticketMessage}
                      onChange={(e) => setTicketMessage(e.target.value)}
                      placeholder="Describe how our support team can help you…"
                      className="mt-4 w-full resize-none rounded-xl border border-[#303644] bg-[#080B12] px-4 py-3 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                    />
                    <div className="mt-4 flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingTicket}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60] disabled:opacity-50"
                      >
                        {submittingTicket && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Submit Ticket
                      </button>
                    </div>
                  </form>

                  {/* Previous Tickets */}
                  <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-6">
                    <h3 className="font-display text-base font-semibold text-[#F5EFE3]">
                      Your Support Tickets
                    </h3>
                    {tickets.length === 0 ? (
                      <p className="mt-3 text-xs text-[#A7ABB5]">
                        No support tickets submitted yet.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {tickets.map((t) => (
                          <div
                            key={t.id}
                            className="rounded-xl border border-[#303644]/70 bg-[#080B12]/50 p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-[#F5EFE3]">
                                  {t.id}
                                </span>
                                <span className="rounded-full border border-[#303644] bg-[#151C2B] px-2 py-0.5 text-[10px] text-[#A7ABB5]">
                                  {t.source === 'AI_ESCALATION'
                                    ? 'AI Escalation'
                                    : 'Support Form'}
                                </span>
                              </div>
                              <span className="rounded-full border border-[#F27C72]/35 bg-[#F27C72]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#F27C72]">
                                {t.status}
                              </span>
                            </div>
                            <p className="mt-2 text-xs text-[#F5EFE3]">
                              {t.summary}
                            </p>
                            {t.resolution && (
                              <p className="mt-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                                Resolution: {t.resolution}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* FAQs */}
                  <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-6">
                    <h3 className="font-display text-base font-semibold text-[#F5EFE3]">
                      Frequently Asked Questions
                    </h3>
                    <div className="mt-4 divide-y divide-[#303644]/80">
                      {FAQ_ITEMS.map((faq, idx) => {
                        const isOpen = openFaqIdx === idx;
                        return (
                          <div key={faq.question} className="py-3">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenFaqIdx(isOpen ? null : idx)
                              }
                              className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-[#F5EFE3]"
                            >
                              <span>{faq.question}</span>
                              {isOpen ? (
                                <ChevronUp className="h-4 w-4 shrink-0 text-[#F27C72]" />
                              ) : (
                                <ChevronDown className="h-4 w-4 shrink-0 text-[#A7ABB5]" />
                              )}
                            </button>
                            {isOpen && (
                              <p className="mt-2 text-xs leading-relaxed text-[#A7ABB5]">
                                {faq.answer}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* F. REVIEWS & FEEDBACK */}
              {activeTab === 'reviews' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSubmitReview}
                    className="rounded-2xl border border-[#303644] bg-[#10182A] p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-semibold text-[#F5EFE3]">
                        Rate BETAEVO Buds
                      </h2>
                      {deliveredBe001Order && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-300">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Verified Purchase Eligible
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setReviewRating(value)}
                          className="rounded-lg border border-[#303644] bg-[#080B12] p-2"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              value <= reviewRating
                                ? 'fill-[#F27C72] text-[#F27C72]'
                                : 'text-[#303644]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <div className="mt-4 space-y-3">
                      <input
                        placeholder="Title (optional)"
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                      />
                      <textarea
                        rows={3}
                        placeholder="Share your written review…"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        className="w-full resize-none rounded-xl border border-[#303644] bg-[#080B12] px-4 py-3 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                      />
                      <textarea
                        rows={2}
                        placeholder="Optional feedback for BETAEVO…"
                        value={reviewFeedback}
                        onChange={(e) => setReviewFeedback(e.target.value)}
                        className="w-full resize-none rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none focus:border-[#F27C72]"
                      />
                    </div>
                    <div className="mt-4 flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60] disabled:opacity-50"
                      >
                        {submittingReview && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Submit Review
                      </button>
                    </div>
                  </form>

                  <div className="space-y-3">
                    {reviews.length === 0 ? (
                      <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-8 text-center text-sm text-[#A7ABB5]">
                        You have not submitted any reviews yet.
                      </div>
                    ) : (
                      reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-2xl border border-[#303644] bg-[#10182A] p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    className={`h-3.5 w-3.5 ${
                                      s <= rev.rating
                                        ? 'fill-[#F27C72] text-[#F27C72]'
                                        : 'text-[#303644]'
                                    }`}
                                  />
                                ))}
                              </div>
                              {rev.verifiedPurchase && (
                                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                                  Verified Purchase
                                </span>
                              )}
                              <span className="rounded-full border border-[#303644] bg-[#080B12] px-2 py-0.5 text-[10px] text-[#A7ABB5]">
                                {rev.status}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-[#A7ABB5]">
                              {formatDate(rev.createdAt)}
                            </span>
                          </div>
                          {rev.title && (
                            <p className="mt-2 text-sm font-semibold text-[#F5EFE3]">
                              {rev.title}
                            </p>
                          )}
                          <p className="mt-1 text-xs leading-relaxed text-[#A7ABB5]">
                            {rev.comment}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#303644] bg-[#10182A] text-[#F5EFE3]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#303644] bg-[#080B12]/70 px-6 py-4">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Order Details
                </h3>
                <p className="font-mono text-xs text-[#A7ABB5]">
                  {selectedOrder.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg border border-[#303644] p-1.5 text-[#A7ABB5] hover:text-[#F5EFE3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-5 overflow-y-auto px-6 py-5 text-xs">
              {selectedOrder.paymentStatus === 'PENDING_PAYMENT' &&
                (() => {
                  const link = getPaymentLinkForAmount(
                    selectedOrder.finalAmountInr,
                    selectedOrder.couponCode || null,
                  );
                  if (!link) return null;
                  return (
                    <div className="rounded-xl border border-[#F27C72]/45 bg-[#F27C72]/10 p-4">
                      <p className="text-sm font-semibold text-[#F5EFE3]">
                        Payment Pending — {formatInr(selectedOrder.finalAmountInr)}
                      </p>
                      <p className="mt-1 text-xs text-[#A7ABB5]">
                        Finish paying securely via UPI, card, netbanking, or wallet. Status updates to Paid once confirmed.
                      </p>
                      <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#F27C72] px-5 text-xs font-semibold text-[#080B12] transition-colors hover:bg-[#E56A60]"
                      >
                        <span>Pay {formatInr(selectedOrder.finalAmountInr)} Securely</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    </div>
                  );
                })()}
              <div className="rounded-xl border border-[#303644] bg-[#080B12]/50 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                  Items Ordered
                </p>
                <ul className="mt-3 divide-y divide-[#303644]/70">
                  {selectedOrder.items.map((item, idx) => {
                    const colour = getOrderItemColour(item);
                    return (
                      <li
                        key={`${item.productId}-${item.variantId || colour}-${idx}`}
                        className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-[#303644] bg-[#151C2B]">
                          <ProductPhoto
                            src={getOrderItemImage(item)}
                            kind="open-case"
                            alt={`${getDisplayProductName(item.name)} — ${colour}`}
                            imgClassName="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-sm font-semibold text-[#F5EFE3]">
                            {getDisplayProductName(item.name)}
                          </p>
                          <p className="mt-0.5 text-[#A7ABB5]">
                            Colour:{' '}
                            <span className="font-medium text-[#F5EFE3]">
                              {colour}
                            </span>{' '}
                            · Qty {item.quantity}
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#303644] bg-[#080B12]/50 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                    Delivery Address Snapshot
                  </p>
                  <p className="mt-2 leading-relaxed text-[#F5EFE3]">
                    {selectedOrder.shippingAddress.fullName}
                    <br />
                    {selectedOrder.shippingAddress.houseNo},{' '}
                    {selectedOrder.shippingAddress.street}
                    {selectedOrder.shippingAddress.landmark
                      ? `, ${selectedOrder.shippingAddress.landmark}`
                      : ''}
                    <br />
                    {selectedOrder.shippingAddress.city},{' '}
                    {selectedOrder.shippingAddress.state} —{' '}
                    {selectedOrder.shippingAddress.pinCode}
                    <br />
                    {selectedOrder.shippingAddress.country} ·{' '}
                    {selectedOrder.shippingAddress.mobile}
                  </p>
                </div>
                <div className="rounded-xl border border-[#303644] bg-[#080B12]/50 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                    Payment & Breakdown
                  </p>
                  <div className="mt-2 space-y-1.5 text-[#A7ABB5]">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-mono text-[#F5EFE3]">
                        {formatInr(selectedOrder.subtotalInr)}
                      </span>
                    </div>
                    {selectedOrder.discountInr > 0 && (
                      <div className="flex justify-between text-[#F27C72]">
                        <span>Coupon ({selectedOrder.couponCode})</span>
                        <span className="font-mono">
                          -{formatInr(selectedOrder.discountInr)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span className="font-mono text-[#F5EFE3]">
                        {selectedOrder.shippingInr > 0
                          ? formatInr(selectedOrder.shippingInr)
                          : 'Free'}
                      </span>
                    </div>
                    {selectedOrder.taxInr > 0 && (
                      <div className="flex justify-between">
                        <span>Tax</span>
                        <span className="font-mono text-[#F5EFE3]">
                          {formatInr(selectedOrder.taxInr)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#303644] pt-1.5 font-semibold text-[#F5EFE3]">
                      <span>Total</span>
                      <span className="font-mono">
                        {formatInr(selectedOrder.finalAmountInr)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#303644] bg-[#080B12]/50 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                  Tracking & Exchange Eligibility
                </p>
                <p className="mt-2 text-[#F5EFE3]">
                  Tracking:{' '}
                  {selectedOrder.trackingNumber
                    ? selectedOrder.trackingNumber
                    : 'Tracking pending dispatch'}
                </p>
                {(() => {
                  const safeTrackingHref = safeHttpsUrl(selectedOrder.trackingUrl);
                  if (!safeTrackingHref) return null;
                  return (
                    <a
                      href={safeTrackingHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-[#F27C72] underline"
                    >
                      Open tracking link
                    </a>
                  );
                })()}
                <p className="mt-2 text-[#A7ABB5]">
                  {isOrderExchangeEligible(selectedOrder).reason}
                </p>
              </div>

              <div>
                <p className="mb-2 text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                  Order Timeline
                </p>
                <div className="space-y-2">
                  {selectedOrder.timeline.map((entry, idx) => (
                    <div
                      key={`${entry.timestamp}-${idx}`}
                      className="flex items-start justify-between gap-3 rounded-lg border border-[#303644]/60 bg-[#080B12]/40 px-3 py-2"
                    >
                      <div>
                        <p className="font-semibold text-[#F5EFE3]">
                          {entry.status}
                        </p>
                        <p className="text-[#A7ABB5]">{entry.note}</p>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-[#A7ABB5]">
                        {formatDate(entry.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exchange Request Modal */}
      <ExchangeRequestModal
        open={Boolean(exchangeOrder)}
        onClose={() => setExchangeOrder(null)}
        order={exchangeOrder}
        user={currentUser}
        onOpenPolicy={onOpenPolicy}
        onSubmitted={async (exchangeId) => {
          showToast(
            'success',
            `Exchange request ${exchangeId} submitted. Track updates in Exchange History.`,
          );
          await loadAll();
          setActiveTab('exchanges');
        }}
      />

      {/* Evidence Viewer Modal */}
      <EvidenceViewerModal
        open={Boolean(viewerExchange)}
        onClose={() => setViewerExchange(null)}
        files={viewerExchange?.evidenceFiles || []}
        exchangeId={viewerExchange?.id || ''}
      />
    </section>
  );
};
