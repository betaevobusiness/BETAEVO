import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  MapPin,
  RefreshCcw,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import {
  EXCHANGE_POLICY_TITLE,
  FLAGSHIP_PRICE_INR,
  formatInr,
  getPaymentLinkForAmount,
} from '../config/commerce';
import {
  getCartItemKey,
  getDisplayProductName,
  getOrderItemColour,
  getOrderItemImage,
  getProductVariant,
} from '../data/product';
import {
  COUPON_MESSAGES,
  getCouponDefinition,
  normalizeCouponCode,
} from '../lib/couponLogic';
import { commerceService } from '../services/commerceService';
import {
  CHECKOUT_PAYMENT_OPTIONS,
  CheckoutPaymentOptionId,
  CheckoutPriceCalculation,
  paymentService,
} from '../services/paymentService';
import {
  AppView,
  CartItem,
  DeliveryAddress,
  OrderRecord,
  PaymentMethodId,
  StoreSettingsRecord,
  UserProfile,
} from '../types/app';
import { ProductPhoto } from './ProductPhoto';

interface CheckoutViewProps {
  items: CartItem[];
  currentUser: UserProfile | null;
  storeSettings: StoreSettingsRecord;
  onNavigate: (view: AppView) => void;
  onRequireSignIn?: () => void;
  onOrderCreated: () => void;
  onOpenExchangePolicy: () => void;
}

export function CheckoutView({
  items,
  currentUser,
  storeSettings,
  onNavigate,
  onRequireSignIn,
  onOrderCreated,
  onOpenExchangePolicy,
}: CheckoutViewProps) {
  const [savedAddresses, setSavedAddresses] = useState<DeliveryAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('NEW');
  const [saveToBook, setSaveToBook] = useState(true);

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [mobile, setMobile] = useState(currentUser?.phone || '');
  const [houseNo, setHouseNo] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [country, setCountry] = useState('India');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCode, setAppliedCode] = useState('');
  const [priceCalc, setPriceCalc] = useState<CheckoutPriceCalculation | null>(
    null,
  );
  const [couponBusy, setCouponBusy] = useState(false);
  const skipNextAutoRecomputeRef = useRef(false);

  const paymentMethod: PaymentMethodId = 'razorpay';
  const [selectedPayOption, setSelectedPayOption] =
    useState<CheckoutPaymentOptionId>('upi');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: string;
    items: OrderRecord['items'];
    shippingAddress: OrderRecord['shippingAddress'];
    subtotalInr: number;
    couponCode: string | null;
    discountInr: number;
    shippingInr: number;
    taxInr: number;
    finalAmountInr: number;
    paymentLink: string | null;
  } | null>(null);

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0);

  const recomputePrice = useCallback(
    async (codeToApply: string, forceRefresh = false) => {
      const qty = Math.max(1, totalQty);
      const normalized = normalizeCouponCode(codeToApply);
      const couponDef = getCouponDefinition(normalized);
      const [couponStatus, alreadyUsed] = couponDef
        ? await Promise.all([
            commerceService.getCouponStatus(couponDef.code, { forceRefresh }),
            currentUser
              ? commerceService.hasUserRedeemedCoupon(
                  currentUser.id,
                  couponDef.code,
                )
              : Promise.resolve(false),
          ])
        : [
            {
              active: false,
              successfulRedemptions: 0,
              maxSuccessfulOrders: undefined,
            },
            false,
          ];
      const result = await paymentService.calculateCheckout({
        quantity: qty,
        couponCode: normalized,
        couponActive: couponStatus.active,
        successfulRedemptions: couponStatus.successfulRedemptions,
        maxSuccessfulOrders: couponStatus.maxSuccessfulOrders,
        customerAlreadyRedeemed: alreadyUsed,
        shippingInr: storeSettings.shippingInr,
        taxRate: storeSettings.taxRate,
      });
      setPriceCalc(result);
      return result;
    },
    [
      totalQty,
      currentUser,
      storeSettings.shippingInr,
      storeSettings.taxRate,
    ],
  );

  // If the customer returns after cancelling or failing payment, inform them
  // their promo code is still available. Never trust URL query params as proof of payment.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const status = (params.get('payment') || '').toLowerCase();
      if (status === 'cancelled' || status === 'canceled' || status === 'failed') {
        setError(COUPON_MESSAGES.paymentNotCompleted);
      }
    } catch {
      // Ignore malformed URLs
    }
  }, []);

  useEffect(() => {
    if (skipNextAutoRecomputeRef.current) {
      skipNextAutoRecomputeRef.current = false;
      return;
    }
    if (totalQty > 0) {
      void recomputePrice(appliedCode).catch(() => {
        // Retain last valid calculation when backend is temporarily unreachable
      });
    }
  }, [totalQty, appliedCode, recomputePrice]);

  useEffect(() => {
    if (!currentUser) {
      setSavedAddresses([]);
      setSelectedAddressId('NEW');
      return;
    }
    setFullName((prev) => prev || currentUser.fullName);
    setMobile((prev) => prev || currentUser.phone || '');
    commerceService
      .listAddresses(currentUser.id)
      .then((list) => {
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def.id);
      })
      .catch(() => {
        setSavedAddresses([]);
      });
  }, [currentUser]);

  const handleApplyCoupon = async () => {
    setError(null);
    setCouponBusy(true);
    try {
      const code = normalizeCouponCode(couponInput);
      const res = await recomputePrice(code, true);
      if (res.couponStatus === 'applied') {
        setAppliedCode(res.appliedCouponCode || code);
      } else {
        if (appliedCode !== '') {
          skipNextAutoRecomputeRef.current = true;
        }
        setAppliedCode('');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not verify coupon right now.',
      );
    } finally {
      setCouponBusy(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponInput('');
    setAppliedCode('');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError('Your shopping bag is currently empty.');
      return;
    }
    if (!currentUser) {
      setError('Please sign in to place your order and save your delivery details.');
      return;
    }

    let snapshotAddress: OrderRecord['shippingAddress'];
    if (selectedAddressId !== 'NEW') {
      const picked = savedAddresses.find((a) => a.id === selectedAddressId);
      if (!picked) {
        setError('Please choose a valid delivery address.');
        return;
      }
      snapshotAddress = {
        fullName: picked.fullName,
        mobile: picked.mobile,
        houseNo: picked.houseNo,
        street: picked.street,
        landmark: picked.landmark,
        city: picked.city,
        state: picked.state,
        pinCode: picked.pinCode,
        country: picked.country,
      };
    } else {
      if (
        !fullName.trim() ||
        !mobile.trim() ||
        !houseNo.trim() ||
        !street.trim() ||
        !city.trim() ||
        !state.trim() ||
        !pinCode.trim()
      ) {
        setError('Please fill in all required delivery address fields.');
        return;
      }
      snapshotAddress = {
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        houseNo: houseNo.trim(),
        street: street.trim(),
        landmark: landmark.trim(),
        city: city.trim(),
        state: state.trim(),
        pinCode: pinCode.trim(),
        country: country.trim() || 'India',
      };
    }

    if (snapshotAddress.fullName.length < 1 || snapshotAddress.fullName.length > 120) {
      setError('Please enter a valid full name (1–120 characters).');
      return;
    }
    if (snapshotAddress.mobile.length < 6 || snapshotAddress.mobile.length > 24) {
      setError('Please enter a valid mobile number (6–24 characters).');
      return;
    }
    if (snapshotAddress.pinCode.length < 4 || snapshotAddress.pinCode.length > 20) {
      setError('Please enter a valid PIN code (4–20 characters).');
      return;
    }
    if (snapshotAddress.country.length < 2 || snapshotAddress.country.length > 80) {
      setError('Please enter a valid country name.');
      return;
    }
    if (!currentUser.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(currentUser.email.trim())) {
      setError('Your account needs a valid email address before placing an order.');
      return;
    }

    setBusy(true);
    try {
      const finalCalc = await recomputePrice(appliedCode, true);

      // Never silently charge full price if a previously applied promo code became unavailable.
      if (appliedCode && finalCalc.couponStatus !== 'applied') {
        setAppliedCode('');
        setError(
          finalCalc.couponMessage || COUPON_MESSAGES.invalidOrExpired,
        );
        return;
      }

      if (selectedAddressId === 'NEW' && saveToBook) {
        await commerceService
          .saveAddress(currentUser.id, {
            ...snapshotAddress,
            isDefault: savedAddresses.length === 0,
          })
          .catch(() => {
            // Non-blocking save to address book
          });
      }

      const orderItems: OrderRecord['items'] = items.map((i) => {
        const variant = getProductVariant(i.variantId);
        return {
          productId: i.productId,
          variantId: variant.variantId,
          colourName: i.colourName || variant.colourName,
          sku: i.sku || variant.sku,
          name: i.name,
          finishLabel: i.finishLabel || variant.finishLabel,
          quantity: i.quantity,
          unitPriceInr: FLAGSHIP_PRICE_INR,
          imageSrc: i.imageSrc || variant.thumbnailSrc,
        };
      });

      const orderId = await commerceService.createOrder({
        user: currentUser,
        customerPhone: snapshotAddress.mobile,
        shippingAddress: snapshotAddress,
        items: orderItems,
        subtotalInr: finalCalc.subtotalInr,
        couponCode: finalCalc.appliedCouponCode,
        discountInr: finalCalc.discountInr,
        shippingInr: finalCalc.shippingInr,
        taxInr: finalCalc.taxInr,
        finalAmountInr: finalCalc.finalAmountInr,
        paymentMethod,
      });

      const paymentLink = getPaymentLinkForAmount(
        finalCalc.finalAmountInr,
        finalCalc.appliedCouponCode,
      );

      setConfirmedOrder({
        id: orderId,
        items: orderItems,
        shippingAddress: snapshotAddress,
        subtotalInr: finalCalc.subtotalInr,
        couponCode: finalCalc.appliedCouponCode,
        discountInr: finalCalc.discountInr,
        shippingInr: finalCalc.shippingInr,
        taxInr: finalCalc.taxInr,
        finalAmountInr: finalCalc.finalAmountInr,
        paymentLink,
      });
      onOrderCreated();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to continue to payment right now. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  if (confirmedOrder) {
    return (
      <section className="mx-auto min-h-[82vh] max-w-3xl px-5 pb-24 pt-32 text-[#F5EFE3]">
        <div className="rounded-2xl border border-emerald-500/35 bg-[#10182A] p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-emerald-300">
                Ready for Payment · {confirmedOrder.id}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#F5EFE3]">
                {confirmedOrder.paymentLink
                  ? `Complete Payment — ${formatInr(confirmedOrder.finalAmountInr)}`
                  : confirmedOrder.id}
              </h1>
            </div>
          </div>

          {confirmedOrder.paymentLink ? (
            <div className="mt-5 rounded-xl border border-[#F27C72]/45 bg-[#F27C72]/10 p-5">
              <p className="text-sm font-semibold text-[#F5EFE3]">
                Pay securely to confirm your order
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#A7ABB5]">
                Click below to pay via UPI, credit/debit card, netbanking, or wallet. No extra step is needed after paying — once your payment is verified, your order moves to confirmed status in My Orders.
                {confirmedOrder.couponCode ? (
                  <>
                    {' '}
                    Your promo code <span className="font-mono text-[#F5EFE3]">{confirmedOrder.couponCode}</span> is only redeemed after payment succeeds; if payment is cancelled or fails, you can try again with the same code.
                  </>
                ) : null}
              </p>
              <a
                href={confirmedOrder.paymentLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F27C72] px-6 text-sm font-semibold text-[#080B12] transition-colors hover:bg-[#E56A60] sm:w-auto"
              >
                <span>Pay {formatInr(confirmedOrder.finalAmountInr)} Securely</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-[#F27C72]/40 bg-[#F27C72]/10 p-4 text-xs leading-relaxed text-[#F5EFE3]">
              <p className="font-semibold text-[#F27C72]">
                Payment Link Pending
              </p>
              <p className="mt-1 text-[#A7ABB5]">
                Our team will share a secure payment link matching your exact total of {formatInr(confirmedOrder.finalAmountInr)} shortly.
                {confirmedOrder.couponCode ? (
                  <>
                    {' '}
                    Your promo code <span className="font-mono text-[#F5EFE3]">{confirmedOrder.couponCode}</span> is only redeemed after payment succeeds.
                  </>
                ) : null}
              </p>
            </div>
          )}

          {confirmedOrder.items.length > 0 && (
            <div className="mt-6 rounded-xl border border-[#303644] bg-[#080B12]/60 p-4 text-xs">
              <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                Ordered Item{confirmedOrder.items.length > 1 ? 's' : ''}
              </p>
              <ul className="mt-3 divide-y divide-[#303644]/70">
                {confirmedOrder.items.map((item) => {
                  const colour = getOrderItemColour(item);
                  const imgSrc = getOrderItemImage(item);
                  const displayName = getDisplayProductName(item.name);
                  return (
                    <li
                      key={`${item.productId}::${item.variantId || colour}::${item.sku}`}
                      className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-[#303644] bg-[#151C2B]">
                        <ProductPhoto
                          src={imgSrc}
                          kind="open-case"
                          alt={`${displayName} — ${colour}`}
                          imgClassName="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-sm font-semibold text-[#F5EFE3]">
                          {displayName}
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
          )}

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#303644] bg-[#080B12]/60 p-4 text-xs">
              <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                Delivery Address Snapshot
              </p>
              <p className="mt-2 leading-relaxed text-[#F5EFE3]">
                {confirmedOrder.shippingAddress.fullName}
                <br />
                {confirmedOrder.shippingAddress.houseNo},{' '}
                {confirmedOrder.shippingAddress.street}
                {confirmedOrder.shippingAddress.landmark
                  ? `, ${confirmedOrder.shippingAddress.landmark}`
                  : ''}
                <br />
                {confirmedOrder.shippingAddress.city},{' '}
                {confirmedOrder.shippingAddress.state} —{' '}
                {confirmedOrder.shippingAddress.pinCode}
                <br />
                Mobile: {confirmedOrder.shippingAddress.mobile}
              </p>
            </div>

            <div className="rounded-xl border border-[#303644] bg-[#080B12]/60 p-4 text-xs">
              <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                Order Breakdown
              </p>
              <dl className="mt-2 space-y-1.5 text-[#A7ABB5]">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd className="font-mono text-[#F5EFE3]">
                    {formatInr(confirmedOrder.subtotalInr)}
                  </dd>
                </div>
                {confirmedOrder.discountInr > 0 && (
                  <div className="flex justify-between text-[#F27C72]">
                    <dt>Coupon ({confirmedOrder.couponCode})</dt>
                    <dd className="font-mono">
                      -{formatInr(confirmedOrder.discountInr)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt>Shipping</dt>
                  <dd className="font-mono text-[#F5EFE3]">
                    {confirmedOrder.shippingInr > 0
                      ? formatInr(confirmedOrder.shippingInr)
                      : 'Free'}
                  </dd>
                </div>
                {confirmedOrder.taxInr > 0 && (
                  <div className="flex justify-between">
                    <dt>Tax</dt>
                    <dd className="font-mono text-[#F5EFE3]">
                      {formatInr(confirmedOrder.taxInr)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#303644] pt-2 font-semibold text-[#F5EFE3]">
                  <dt>Total Payable</dt>
                  <dd className="font-mono">
                    {formatInr(confirmedOrder.finalAmountInr)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#303644] pt-5">
            <button
              type="button"
              onClick={onOpenExchangePolicy}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A7ABB5] underline underline-offset-4 hover:text-[#F27C72]"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              {EXCHANGE_POLICY_TITLE}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="rounded-lg bg-[#F27C72] px-5 py-2.5 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60]"
            >
              View in My Orders
            </button>
          </div>
        </div>
      </section>
    );
  }

  const displaySubtotal =
    priceCalc?.subtotalInr ?? totalQty * FLAGSHIP_PRICE_INR;
  const displayDiscount = priceCalc?.discountInr ?? 0;
  const displayShipping = priceCalc?.shippingInr ?? storeSettings.shippingInr;
  const displayTax = priceCalc?.taxInr ?? 0;
  const displayFinal =
    priceCalc?.finalAmountInr ??
    Math.max(0, displaySubtotal - displayDiscount) + displayShipping + displayTax;

  return (
    <section className="min-h-[85svh] bg-[#080B12] pb-28 pt-32 text-[#F5EFE3] sm:pt-36">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <button
          type="button"
          onClick={() => onNavigate('product-detail')}
          className="mb-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#A7ABB5] transition-colors hover:text-[#F5EFE3]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to BETAEVO Buds</span>
        </button>

        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#F27C72]">
            Checkout
          </p>
          <h1 className="font-display font-display-tracking mt-3 text-3xl font-extrabold text-[#F5EFE3] sm:text-5xl">
            Complete Your Order
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#A7ABB5]">
            No card numbers or CVVs are collected on this website. Enter your delivery details and complete payment securely on the next step.
          </p>
        </div>

        {!currentUser && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F27C72]/40 bg-[#10182A] p-5">
            <p className="text-sm text-[#F5EFE3]">
              Sign in to link this order to your account and use saved addresses.
            </p>
            <button
              type="button"
              onClick={() =>
                onRequireSignIn ? onRequireSignIn() : onNavigate('login')
              }
              className="rounded-lg bg-[#F27C72] px-5 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#E56A60]"
            >
              Sign In
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmitOrder}
          noValidate
          className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          <div className="space-y-6 lg:col-span-7">
            {/* Delivery Address */}
            <div className="rounded-2xl border border-[#303644] bg-[#151C2B] p-6 sm:p-8">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#F27C72]" />
                <h2 className="font-display text-lg font-bold text-[#F5EFE3]">
                  Delivery Address
                </h2>
              </div>

              {savedAddresses.length > 0 && (
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {savedAddresses.map((addr) => {
                    const active = selectedAddressId === addr.id;
                    return (
                      <label
                        key={addr.id}
                        className={`cursor-pointer rounded-xl border p-4 text-xs transition ${
                          active
                            ? 'border-[#F27C72] bg-[#10182A]'
                            : 'border-[#303644] bg-[#080B12] hover:border-[#F5EFE3]/35'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="savedAddr"
                            checked={active}
                            onChange={() => setSelectedAddressId(addr.id)}
                            className="accent-[#F27C72]"
                          />
                          <span className="font-semibold text-[#F5EFE3]">
                            {addr.fullName}
                          </span>
                          {addr.isDefault && (
                            <span className="ml-auto font-mono text-[10px] text-[#F27C72]">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-2 pl-5 leading-relaxed text-[#A7ABB5]">
                          {addr.houseNo}, {addr.street}, {addr.city}, {addr.state} — {addr.pinCode}
                        </p>
                      </label>
                    );
                  })}
                  <label
                    className={`cursor-pointer rounded-xl border p-4 text-xs transition ${
                      selectedAddressId === 'NEW'
                        ? 'border-[#F27C72] bg-[#10182A]'
                        : 'border-[#303644] bg-[#080B12] hover:border-[#F5EFE3]/35'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="savedAddr"
                        checked={selectedAddressId === 'NEW'}
                        onChange={() => setSelectedAddressId('NEW')}
                        className="accent-[#F27C72]"
                      />
                      <span className="font-semibold text-[#F5EFE3]">
                        Use a new delivery address
                      </span>
                    </div>
                  </label>
                </div>
              )}

              {selectedAddressId === 'NEW' && (
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    placeholder="Full name *"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-11 rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] focus:border-[#F27C72] focus:outline-none"
                  />
                  <input
                    placeholder="Mobile number *"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="h-11 rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] focus:border-[#F27C72] focus:outline-none"
                  />
                  <input
                    placeholder="Flat / House No. *"
                    value={houseNo}
                    onChange={(e) => setHouseNo(e.target.value)}
                    className="h-11 rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] focus:border-[#F27C72] focus:outline-none"
                  />
                  <input
                    placeholder="Street / Area *"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className="h-11 rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] focus:border-[#F27C72] focus:outline-none"
                  />
                  <input
                    placeholder="Landmark (optional)"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    className="h-11 rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] focus:border-[#F27C72] focus:outline-none sm:col-span-2"
                  />
                  <input
                    placeholder="City *"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="h-11 rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] focus:border-[#F27C72] focus:outline-none"
                  />
                  <input
                    placeholder="State *"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="h-11 rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] focus:border-[#F27C72] focus:outline-none"
                  />
                  <input
                    placeholder="PIN Code *"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    className="h-11 rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] focus:border-[#F27C72] focus:outline-none"
                  />
                  <input
                    placeholder="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="h-11 rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] focus:border-[#F27C72] focus:outline-none"
                  />
                  {currentUser && (
                    <label className="flex items-center gap-2 text-xs text-[#A7ABB5] sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={saveToBook}
                        onChange={(e) => setSaveToBook(e.target.checked)}
                        className="accent-[#F27C72]"
                      />
                      Save this address to My Addresses for future orders
                    </label>
                  )}
                </div>
              )}
            </div>

            {/* Payment Method Selector */}
            <div className="rounded-2xl border border-[#303644] bg-[#151C2B] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Lock className="h-4 w-4 text-[#F27C72]" />
                  <h2 className="font-display text-lg font-bold text-[#F5EFE3]">
                    Payment Method
                  </h2>
                </div>
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                  Secure Checkout
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {CHECKOUT_PAYMENT_OPTIONS.map((option) => {
                  const selected = selectedPayOption === option.id;
                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-colors ${
                        selected
                          ? 'border-[#F27C72] bg-[#10182A]'
                          : 'border-[#303644] bg-[#080B12] hover:border-[#F5EFE3]/35'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentOption"
                        value={option.id}
                        checked={selected}
                        onChange={() => setSelectedPayOption(option.id)}
                        className="mt-1 accent-[#F27C72]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#F5EFE3]">
                          {option.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[#A7ABB5]">
                          {option.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right sticky order summary */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#303644] bg-[#10182A] p-6 sm:p-8 lg:sticky lg:top-28">
              <h2 className="font-display text-lg font-bold text-[#F5EFE3]">
                Order Summary
              </h2>

              {items.length === 0 ? (
                <div className="mt-6 rounded-xl border border-[#303644] bg-[#080B12] p-5 text-center text-xs text-[#A7ABB5]">
                  Your bag is empty. Add BETAEVO Buds to proceed.
                </div>
              ) : (
                <ul className="mt-6 divide-y divide-[#303644]">
                  {items.map((item) => {
                    const variant = getProductVariant(item.variantId);
                    const colour = item.colourName || variant.colourName;
                    const displayName = getDisplayProductName(item.name);
                    return (
                      <li
                        key={getCartItemKey(item)}
                        className="flex items-center gap-4 py-4 first:pt-0"
                      >
                        <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-[#303644] bg-[#080B12]">
                          <ProductPhoto
                            src={item.imageSrc || variant.thumbnailSrc}
                            kind={item.imageKind}
                            alt={`${displayName} — ${colour}`}
                            imgClassName="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex-1">
                          <p className="font-display text-sm font-bold text-[#F5EFE3]">
                            {displayName}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#F5EFE3]/90">
                            <span
                              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-[#F5EFE3]/25"
                              style={{
                                background: `linear-gradient(135deg, ${variant.swatchColors[0]} 50%, ${variant.swatchColors[1]} 50%)`,
                              }}
                              aria-hidden="true"
                            />
                            <span>{colour}</span>
                          </p>
                          <p className="mt-0.5 text-xs text-[#A7ABB5]">
                            Qty {item.quantity} · {formatInr(FLAGSHIP_PRICE_INR)} each
                          </p>
                        </div>
                        <span className="font-mono text-xs text-[#F5EFE3] tabular-nums">
                          {formatInr(FLAGSHIP_PRICE_INR * item.quantity)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Coupon Input */}
              <div className="mt-6 border-t border-[#303644] pt-5">
                <label
                  htmlFor="checkout-coupon"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#A7ABB5]"
                >
                  <Tag className="h-3.5 w-3.5 text-[#F27C72]" />
                  Have a coupon code?
                </label>
                <div className="mt-2.5 flex gap-2">
                  <input
                    id="checkout-coupon"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 rounded-xl border border-[#303644] bg-[#080B12] px-3.5 py-2 text-xs uppercase text-[#F5EFE3] placeholder:normal-case placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                  />
                  {appliedCode ? (
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="rounded-xl border border-[#303644] px-3.5 py-2 text-xs text-[#A7ABB5] hover:text-[#F5EFE3]"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleApplyCoupon()}
                      disabled={couponBusy}
                      className="rounded-xl border border-[#F27C72]/50 bg-[#F27C72]/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#F27C72] hover:bg-[#F27C72]/20 disabled:opacity-50"
                    >
                      {couponBusy ? 'Checking…' : 'APPLY'}
                    </button>
                  )}
                </div>
                {priceCalc?.couponMessage && (
                  <p
                    className={`mt-2 text-[11px] ${
                      priceCalc.couponStatus === 'applied'
                        ? 'text-emerald-300'
                        : 'text-[#F27C72]'
                    }`}
                  >
                    {priceCalc.couponMessage}
                  </p>
                )}
              </div>

              <dl className="mt-6 space-y-2.5 border-t border-[#303644] pt-5 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-[#A7ABB5]">Subtotal</dt>
                  <dd className="font-mono text-[#F5EFE3] tabular-nums">
                    {formatInr(displaySubtotal)}
                  </dd>
                </div>
                {displayDiscount > 0 && (
                  <div className="flex items-center justify-between text-[#F27C72]">
                    <dt>Coupon ({priceCalc?.appliedCouponCode})</dt>
                    <dd className="font-mono tabular-nums">
                      -{formatInr(displayDiscount)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <dt className="text-[#A7ABB5]">Shipping</dt>
                  <dd className="font-mono text-[#F5EFE3]">
                    {displayShipping > 0 ? formatInr(displayShipping) : 'Free'}
                  </dd>
                </div>
                {displayTax > 0 && (
                  <div className="flex items-center justify-between">
                    <dt className="text-[#A7ABB5]">Tax</dt>
                    <dd className="font-mono text-[#F5EFE3]">
                      {formatInr(displayTax)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-[#303644] pt-3 text-sm font-bold text-[#F5EFE3]">
                  <dt>Total</dt>
                  <dd className="font-mono tabular-nums">
                    {formatInr(displayFinal)}
                  </dd>
                </div>
              </dl>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={onOpenExchangePolicy}
                  className="text-left text-[11px] font-medium text-[#A7ABB5] underline underline-offset-4 transition-colors hover:text-[#F27C72]"
                >
                  {EXCHANGE_POLICY_TITLE}
                </button>
              </div>

              {error && (
                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F27C72]/50 bg-[#080B12] px-4 py-3 text-xs text-[#F27C72]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F27C72] px-6 text-sm font-semibold text-[#080B12] transition-colors hover:bg-[#E56A60] disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? 'Preparing Payment…' : 'Proceed to Payment'}
              </button>

              <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#A7ABB5]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#F27C72]" />
                <span>Secure online payment link opens on the next step</span>
              </p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
