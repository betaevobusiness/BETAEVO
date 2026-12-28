import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_SHIPPING_INR,
  DEFAULT_TAX_RATE,
  EXCHANGE_WINDOW_DAYS,
  safeHttpsUrl,
  SUPPORT_EMAIL_PLACEHOLDER,
  TOP100_COUPON,
} from '../config/commerce';
import {
  COUPON_MESSAGES,
  getCouponDefinition,
  isVerifiedPaidCouponOrder,
  normalizeCouponCode,
  normalizeEmail,
} from '../lib/couponLogic';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  AuditLogRecord,
  ChatMessage,
  CouponRecord,
  CouponRedemptionRecord,
  DeliveryAddress,
  ExchangeEvidenceFile,
  ExchangeRecord,
  ExchangeStatus,
  OrderRecord,
  OrderStatus,
  PaymentMethodId,
  PaymentStatus,
  PrivateNoteRecord,
  ReviewRecord,
  StoreSettingsRecord,
  SupportTicketRecord,
  TicketPriority,
  TicketStatus,
  UserProfile,
} from '../types/app';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function makeShortId(prefix: string): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 8)
    .toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

interface PublicCacheEntry<T> {
  value: T;
  expiresAt: number;
}

const publicCache = new Map<string, PublicCacheEntry<unknown>>();
const publicInflight = new Map<string, Promise<unknown>>();

function cachedPublicRead<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const hit = publicCache.get(key) as PublicCacheEntry<T> | undefined;
  if (hit && hit.expiresAt > now) {
    return Promise.resolve(hit.value);
  }
  const existingPromise = publicInflight.get(key) as Promise<T> | undefined;
  if (existingPromise) {
    return existingPromise;
  }
  const promise = loader()
    .then((result) => {
      publicCache.set(key, { value: result, expiresAt: Date.now() + ttlMs });
      return result;
    })
    .finally(() => {
      publicInflight.delete(key);
    });
  publicInflight.set(key, promise);
  return promise;
}

function invalidatePublicCache(prefix: string): void {
  for (const key of publicCache.keys()) {
    if (key.startsWith(prefix)) publicCache.delete(key);
  }
}

export const commerceService = {
  // ---------------- AUDIT LOGGING ----------------
  async logAdminAction(
    actor: UserProfile,
    action: string,
    targetType: string,
    targetId: string,
    details: string,
  ): Promise<void> {
    const id = makeShortId('LOG');
    const path = `auditLogs/${id}`;
    try {
      await setDoc(doc(db, 'auditLogs', id), {
        actorUid: actor.id,
        actorEmail: actor.email,
        action: action.slice(0, 120),
        targetType: targetType.slice(0, 60),
        targetId: targetId.slice(0, 128),
        details: details.slice(0, 1000),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async listAuditLogs(): Promise<AuditLogRecord[]> {
    try {
      const q = query(
        collection(db, 'auditLogs'),
        orderBy('createdAt', 'desc'),
        limit(120),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          actorUid: String(data.actorUid || ''),
          actorEmail: String(data.actorEmail || ''),
          action: String(data.action || ''),
          targetType: String(data.targetType || ''),
          targetId: String(data.targetId || ''),
          details: String(data.details || ''),
          createdAt: tsToIso(data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'auditLogs');
    }
  },

  // ---------------- STORE SETTINGS ----------------
  async getStoreSettings(): Promise<StoreSettingsRecord> {
    return cachedPublicRead('settings:store', 60_000, async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'store'));
        if (!snap.exists()) {
          return {
            supportEmail: SUPPORT_EMAIL_PLACEHOLDER,
            shippingInr: DEFAULT_SHIPPING_INR,
            taxRate: DEFAULT_TAX_RATE,
            exchangeWindowDays: EXCHANGE_WINDOW_DAYS,
            exchangePolicyNote: '',
            razorpayEnabled: false,
            updatedAt: new Date().toISOString(),
          };
        }
        const d = snap.data();
        return {
          supportEmail: String(d.supportEmail || SUPPORT_EMAIL_PLACEHOLDER),
          shippingInr: Number(d.shippingInr) || 0,
          taxRate: Number(d.taxRate) || 0,
          exchangeWindowDays:
            Number(d.exchangeWindowDays) || EXCHANGE_WINDOW_DAYS,
          exchangePolicyNote: String(d.exchangePolicyNote || ''),
          razorpayEnabled: Boolean(d.razorpayEnabled),
          updatedAt: tsToIso(d.updatedAt),
        };
      } catch {
        return {
          supportEmail: SUPPORT_EMAIL_PLACEHOLDER,
          shippingInr: DEFAULT_SHIPPING_INR,
          taxRate: DEFAULT_TAX_RATE,
          exchangeWindowDays: EXCHANGE_WINDOW_DAYS,
          exchangePolicyNote: '',
          razorpayEnabled: false,
          updatedAt: new Date().toISOString(),
        };
      }
    });
  },

  async saveStoreSettings(
    actor: UserProfile,
    next: Omit<StoreSettingsRecord, 'updatedAt'>,
  ): Promise<void> {
    invalidatePublicCache('settings:store');
    try {
      await setDoc(doc(db, 'settings', 'store'), {
        supportEmail: next.supportEmail.trim().slice(0, 254),
        shippingInr: Math.max(0, Math.min(2000, Number(next.shippingInr) || 0)),
        taxRate: Math.max(0, Math.min(0.3, Number(next.taxRate) || 0)),
        exchangeWindowDays: Math.max(
          1,
          Math.min(60, Math.round(Number(next.exchangeWindowDays) || 15)),
        ),
        exchangePolicyNote: (next.exchangePolicyNote || '').slice(0, 2000),
        razorpayEnabled: Boolean(next.razorpayEnabled),
        updatedAt: serverTimestamp(),
      });
      await this.logAdminAction(
        actor,
        'Updated Store Settings',
        'settings',
        'store',
        `Support email: ${next.supportEmail}, Shipping: ₹${next.shippingInr}`,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/store');
    }
  },

  // ---------------- ADDRESSES ----------------
  async listAddresses(userId: string): Promise<DeliveryAddress[]> {
    const path = `users/${userId}/addresses`;
    try {
      const q = query(collection(db, 'users', userId, 'addresses'), limit(25));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId || userId),
          fullName: String(data.fullName || ''),
          mobile: String(data.mobile || ''),
          houseNo: String(data.houseNo || ''),
          street: String(data.street || ''),
          landmark: String(data.landmark || ''),
          city: String(data.city || ''),
          state: String(data.state || ''),
          pinCode: String(data.pinCode || ''),
          country: String(data.country || 'India'),
          isDefault: Boolean(data.isDefault),
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        };
      });
      return list.sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async saveAddress(
    userId: string,
    address: Omit<DeliveryAddress, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ): Promise<string> {
    const id = existingId || makeShortId('ADDR');
    const colRef = collection(db, 'users', userId, 'addresses');
    const path = `${colRef.path}/${id}`;
    try {
      if (address.isDefault) {
        const existingSnap = await getDocs(query(colRef, limit(25)));
        const batch = writeBatch(db);
        existingSnap.docs.forEach((d) => {
          if (d.id !== id && d.data().isDefault) {
            batch.update(d.ref, {
              isDefault: false,
              updatedAt: serverTimestamp(),
            });
          }
        });
        await batch.commit();
      }

      const payload = {
        userId,
        fullName: address.fullName.trim().slice(0, 120),
        mobile: address.mobile.trim().slice(0, 24),
        houseNo: address.houseNo.trim().slice(0, 120),
        street: address.street.trim().slice(0, 200),
        landmark: (address.landmark || '').trim().slice(0, 160),
        city: address.city.trim().slice(0, 100),
        state: address.state.trim().slice(0, 100),
        pinCode: address.pinCode.trim().slice(0, 20),
        country: address.country.trim().slice(0, 80) || 'India',
        isDefault: Boolean(address.isDefault),
        updatedAt: serverTimestamp(),
      };

      if (existingId) {
        await updateDoc(doc(colRef, id), payload);
      } else {
        await setDoc(doc(colRef, id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteAddress(userId: string, addressId: string): Promise<void> {
    const path = `users/${userId}/addresses/${addressId}`;
    try {
      await deleteDoc(doc(db, 'users', userId, 'addresses', addressId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // ---------------- COUPONS (TOP100 & TOP SPECIAL) ----------------
  async getCouponStatus(
    code: string,
    options?: {
      forceRefresh?: boolean;
    },
  ): Promise<CouponRecord> {
    const def = getCouponDefinition(code);
    if (!def) {
      return {
        code: normalizeCouponCode(code),
        discountInr: 0,
        maxSuccessfulOrders: 1,
        successfulRedemptions: 0,
        perCustomerLimit: 1,
        active: false,
        updatedAt: new Date().toISOString(),
      };
    }

    const cacheKey = `coupon:${def.docKey}`;
    const loadCoupon = async (): Promise<CouponRecord> => {
      try {
        const snap = await getDoc(doc(db, 'coupons', def.docKey));
        if (!snap.exists()) {
          return {
            code: def.code,
            discountInr: def.discountInr,
            maxSuccessfulOrders: def.maxSuccessfulOrders,
            successfulRedemptions: 0,
            perCustomerLimit: def.perCustomerLimit,
            active: true,
            updatedAt: new Date().toISOString(),
          };
        }
        const d = snap.data();
        return {
          code: String(d.code || def.code),
          discountInr: Number(d.discountInr) || def.discountInr,
          maxSuccessfulOrders:
            Number(d.maxSuccessfulOrders) || def.maxSuccessfulOrders,
          successfulRedemptions: Number(d.successfulRedemptions) || 0,
          perCustomerLimit: Number(d.perCustomerLimit) || def.perCustomerLimit,
          active: Boolean(d.active),
          updatedAt: tsToIso(d.updatedAt),
        };
      } catch {
        return {
          code: def.code,
          discountInr: def.discountInr,
          maxSuccessfulOrders: def.maxSuccessfulOrders,
          successfulRedemptions: 0,
          perCustomerLimit: def.perCustomerLimit,
          active: true,
          updatedAt: new Date().toISOString(),
        };
      }
    };

    if (options?.forceRefresh) {
      invalidatePublicCache(cacheKey);
      const fresh = await loadCoupon();
      publicCache.set(cacheKey, {
        value: fresh,
        expiresAt: Date.now() + 20_000,
      });
      return fresh;
    }

    return cachedPublicRead(cacheKey, 20_000, loadCoupon);
  },

  async getTop100CouponStatus(options?: {
    forceRefresh?: boolean;
  }): Promise<CouponRecord> {
    return this.getCouponStatus(TOP100_COUPON.code, options);
  },

  async hasUserRedeemedCoupon(userId: string, code: string): Promise<boolean> {
    const def = getCouponDefinition(code);
    if (!userId || !def) return false;
    try {
      const claimSnap = await getDoc(
        doc(db, 'couponUserClaims', `${def.docKey}_${userId}`),
      );
      if (claimSnap.exists()) return true;
    } catch {
      // Continue to verify via the user's own paid orders.
    }

    try {
      // Check ONLY verified PAID orders belonging to this user.
      // Pending, initiated, failed, and cancelled orders NEVER block coupons.
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', userId),
        limit(50),
      );
      const snap = await getDocs(q);
      return snap.docs.some((d) => isVerifiedPaidCouponOrder(d.data(), def.code));
    } catch {
      return false;
    }
  },

  async hasUserRedeemedTop100(userId: string): Promise<boolean> {
    return this.hasUserRedeemedCoupon(userId, TOP100_COUPON.code);
  },

  async hasEmailRedeemedCouponAdmin(
    email: string,
    code: string,
    excludeOrderId?: string,
  ): Promise<boolean> {
    const def = getCouponDefinition(code);
    const normalized = normalizeEmail(email);
    if (!normalized || !def) return false;
    const redemptions = await this.listCouponRedemptions();
    return redemptions.some(
      (r) =>
        normalizeCouponCode(r.couponCode) === def.code &&
        normalizeEmail(r.customerEmail) === normalized &&
        (!excludeOrderId || r.orderId !== excludeOrderId),
    );
  },

  async hasEmailRedeemedTop100Admin(
    email: string,
    excludeOrderId?: string,
  ): Promise<boolean> {
    return this.hasEmailRedeemedCouponAdmin(
      email,
      TOP100_COUPON.code,
      excludeOrderId,
    );
  },

  async adminSetCouponActive(
    actor: UserProfile,
    code: string,
    active: boolean,
  ): Promise<void> {
    const def = getCouponDefinition(code);
    if (!def) throw new Error(COUPON_MESSAGES.invalidOrExpired);
    const couponRef = doc(db, 'coupons', def.docKey);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(couponRef);
        if (snap.exists()) {
          tx.update(couponRef, {
            active: Boolean(active),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(couponRef, {
            code: def.code,
            discountInr: def.discountInr,
            maxSuccessfulOrders: def.maxSuccessfulOrders,
            successfulRedemptions: 0,
            perCustomerLimit: def.perCustomerLimit,
            active: Boolean(active),
            updatedAt: serverTimestamp(),
          });
        }
      });
      invalidatePublicCache(`coupon:${def.docKey}`);
      await this.logAdminAction(
        actor,
        active ? `Activated Coupon (${def.code})` : `Paused Coupon (${def.code})`,
        'coupon',
        def.docKey,
        `Set ${def.code} active=${active}.`,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `coupons/${def.docKey}`);
    }
  },

  async listCouponRedemptions(): Promise<CouponRedemptionRecord[]> {
    try {
      const q = query(
        collection(db, 'couponRedemptions'),
        orderBy('redeemedAt', 'desc'),
        limit(120),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          couponCode: String(data.couponCode || ''),
          orderId: String(data.orderId || ''),
          userId: String(data.userId || ''),
          customerEmail: String(data.customerEmail || ''),
          discountInr: Number(data.discountInr) || 0,
          paymentReference: data.paymentReference
            ? String(data.paymentReference)
            : null,
          redeemedAt: tsToIso(data.redeemedAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'couponRedemptions');
    }
  },

  // ---------------- ORDERS ----------------
  async createOrder(params: {
    user: UserProfile;
    customerPhone: string;
    shippingAddress: OrderRecord['shippingAddress'];
    items: OrderRecord['items'];
    subtotalInr: number;
    couponCode: string | null;
    discountInr: number;
    shippingInr: number;
    taxInr: number;
    finalAmountInr: number;
    paymentMethod: PaymentMethodId;
    paymentReference?: string | null;
  }): Promise<string> {
    const orderId = makeShortId('BEORD');
    const path = `orders/${orderId}`;
    const nowIso = new Date().toISOString();
    const cleanRef =
      typeof params.paymentReference === 'string' &&
      params.paymentReference.trim()
        ? params.paymentReference.trim().slice(0, 160)
        : null;
    const normalizedEmail = normalizeEmail(params.user.email);
    const sanitizedAddress: OrderRecord['shippingAddress'] = {
      fullName: params.shippingAddress.fullName.trim().slice(0, 120),
      mobile: params.shippingAddress.mobile.trim().slice(0, 24),
      houseNo: params.shippingAddress.houseNo.trim().slice(0, 120),
      street: params.shippingAddress.street.trim().slice(0, 200),
      landmark: (params.shippingAddress.landmark || '').trim().slice(0, 160),
      city: params.shippingAddress.city.trim().slice(0, 100),
      state: params.shippingAddress.state.trim().slice(0, 100),
      pinCode: params.shippingAddress.pinCode.trim().slice(0, 20),
      country: params.shippingAddress.country.trim().slice(0, 80) || 'India',
    };
    const sanitizedPhone = (params.customerPhone || sanitizedAddress.mobile)
      .trim()
      .slice(0, 30);
    const sanitizedItems = params.items.map((item) => ({
      productId: String(item.productId || '').slice(0, 120),
      variantId: item.variantId,
      colourName: String(item.colourName || '').slice(0, 60),
      sku: String(item.sku || '').slice(0, 60),
      name: String(item.name || '').slice(0, 160),
      finishLabel: String(item.finishLabel || '').slice(0, 120),
      quantity: Math.min(10, Math.max(1, Math.floor(Number(item.quantity) || 1))),
      unitPriceInr: item.unitPriceInr,
      imageSrc: String(item.imageSrc || '').slice(0, 300),
    }));

    try {
      await setDoc(doc(db, 'orders', orderId), {
        userId: params.user.id,
        customerName: sanitizedAddress.fullName,
        customerEmail: normalizedEmail,
        customerPhone: sanitizedPhone,
        items: sanitizedItems,
        shippingAddress: sanitizedAddress,
        subtotalInr: params.subtotalInr,
        couponCode: params.couponCode,
        discountInr: params.discountInr,
        shippingInr: params.shippingInr,
        taxInr: params.taxInr,
        finalAmountInr: params.finalAmountInr,
        paymentMethod: params.paymentMethod,
        paymentStatus: 'PENDING_PAYMENT' as PaymentStatus,
        paymentReference: cleanRef,
        paidAt: null,
        orderStatus: 'Order Placed' as OrderStatus,
        trackingNumber: null,
        trackingUrl: null,
        deliveredAt: null,
        exchangeDeadlineAt: null,
        timeline: [
          {
            status: 'Order Placed',
            note: cleanRef
              ? `Payment reference ${cleanRef} submitted — awaiting verification.`
              : 'Order created. Payment pending verification.',
            timestamp: nowIso,
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return orderId;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      console.error(
        'Order creation rejected:',
        JSON.stringify({
          code,
          hasCoupon: Boolean(params.couponCode),
          couponCode: params.couponCode,
          subtotalInr: params.subtotalInr,
          discountInr: params.discountInr,
          shippingInr: params.shippingInr,
          taxInr: params.taxInr,
          finalAmountInr: params.finalAmountInr,
          itemCount: sanitizedItems.length,
          variantIds: sanitizedItems.map((i) => i.variantId),
          mobileLen: sanitizedAddress.mobile.length,
          pinLen: sanitizedAddress.pinCode.length,
          countryLen: sanitizedAddress.country.length,
          hasEmail: Boolean(normalizedEmail),
        }),
      );
      const orderCouponDef = getCouponDefinition(params.couponCode);
      if (code === 'permission-denied' && orderCouponDef) {
        const [alreadyRedeemed, status] = await Promise.all([
          this.hasUserRedeemedCoupon(params.user.id, orderCouponDef.code),
          this.getCouponStatus(orderCouponDef.code, { forceRefresh: true }),
        ]);
        if (alreadyRedeemed) {
          throw new Error(COUPON_MESSAGES.alreadyUsed);
        }
        if (
          !status.active ||
          status.successfulRedemptions >= status.maxSuccessfulOrders
        ) {
          throw new Error(COUPON_MESSAGES.invalidOrExpired);
        }
      }
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  mapOrderDoc(id: string, d: Record<string, unknown>): OrderRecord {
    return {
      id,
      userId: String(d.userId || ''),
      customerName: String(d.customerName || ''),
      customerEmail: String(d.customerEmail || ''),
      customerPhone: String(d.customerPhone || ''),
      items: Array.isArray(d.items) ? (d.items as OrderRecord['items']) : [],
      shippingAddress: (d.shippingAddress || {}) as OrderRecord['shippingAddress'],
      subtotalInr: Number(d.subtotalInr) || 0,
      couponCode: d.couponCode ? String(d.couponCode) : null,
      discountInr: Number(d.discountInr) || 0,
      shippingInr: Number(d.shippingInr) || 0,
      taxInr: Number(d.taxInr) || 0,
      finalAmountInr: Number(d.finalAmountInr) || 0,
      paymentMethod: (d.paymentMethod as PaymentMethodId) || 'razorpay',
      paymentStatus: (d.paymentStatus as PaymentStatus) || 'PENDING_PAYMENT',
      paymentReference: d.paymentReference ? String(d.paymentReference) : null,
      paidAt: d.paidAt ? String(d.paidAt) : null,
      orderStatus: (d.orderStatus as OrderStatus) || 'Order Placed',
      trackingNumber: d.trackingNumber ? String(d.trackingNumber) : null,
      trackingUrl: d.trackingUrl ? String(d.trackingUrl) : null,
      deliveredAt: d.deliveredAt ? String(d.deliveredAt) : null,
      exchangeDeadlineAt: d.exchangeDeadlineAt
        ? String(d.exchangeDeadlineAt)
        : null,
      timeline: Array.isArray(d.timeline)
        ? (d.timeline as OrderRecord['timeline'])
        : [],
      createdAt: tsToIso(d.createdAt),
      updatedAt: tsToIso(d.updatedAt),
    };
  },

  async listCustomerOrders(userId: string): Promise<OrderRecord[]> {
    try {
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', userId),
        limit(50),
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => this.mapOrderDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  },

  async listAllOrdersAdmin(): Promise<OrderRecord[]> {
    try {
      const q = query(collection(db, 'orders'), limit(200));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => this.mapOrderDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  },

  async adminUpdateOrder(
    actor: UserProfile,
    order: OrderRecord,
    updates: {
      orderStatus: OrderStatus;
      paymentStatus: PaymentStatus;
      paymentReference?: string;
      trackingNumber?: string;
      trackingUrl?: string;
      timelineNote?: string;
    },
  ): Promise<void> {
    const nowIso = new Date().toISOString();
    const orderRef = doc(db, 'orders', order.id);

    const becameDelivered =
      updates.orderStatus === 'Delivered' && !order.deliveredAt;
    const deliveredAt = becameDelivered ? nowIso : order.deliveredAt;
    const exchangeDeadlineAt = deliveredAt
      ? order.exchangeDeadlineAt || addDaysIso(deliveredAt, EXCHANGE_WINDOW_DAYS)
      : null;

    const becamePaid =
      updates.paymentStatus === 'PAID' && order.paymentStatus !== 'PAID';
    const paidAt = becamePaid ? nowIso : order.paidAt;

    const nextTimeline = [
      ...order.timeline.slice(-45),
      {
        status: updates.orderStatus,
        note:
          updates.timelineNote?.trim() ||
          `Updated to ${updates.orderStatus} (Payment: ${updates.paymentStatus}).`,
        timestamp: nowIso,
      },
    ];

    const rawTrackingUrl = updates.trackingUrl?.trim() ?? '';
    let sanitizedTrackingUrl: string | null = order.trackingUrl
      ? safeHttpsUrl(order.trackingUrl)
      : null;
    if (updates.trackingUrl !== undefined) {
      if (rawTrackingUrl.length === 0) {
        sanitizedTrackingUrl = null;
      } else {
        const checked = safeHttpsUrl(rawTrackingUrl);
        if (!checked) {
          throw new Error('Tracking URL must be a valid https:// link.');
        }
        sanitizedTrackingUrl = checked;
      }
    }

    const resolvedPaymentRef =
      updates.paymentReference?.trim().slice(0, 160) ||
      order.paymentReference ||
      null;
    const normalizedCustomerEmail = normalizeEmail(order.customerEmail);

    const orderCouponDef = getCouponDefinition(order.couponCode);

    try {
      if (becamePaid && orderCouponDef) {
        // Secondary email check prevents the same email redeeming the same coupon across accounts
        const emailAlreadyRedeemed = await this.hasEmailRedeemedCouponAdmin(
          normalizedCustomerEmail,
          orderCouponDef.code,
          order.id,
        );
        if (emailAlreadyRedeemed) {
          throw new Error(COUPON_MESSAGES.alreadyUsed);
        }

        // Atomic, idempotent transaction ensures the coupon is redeemed ONLY when
        // payment is confirmed PAID, within its order cap, 1 per customer.
        await runTransaction(db, async (tx) => {
          const couponRef = doc(db, 'coupons', orderCouponDef.docKey);
          const redemptionRef = doc(
            db,
            'couponRedemptions',
            `${orderCouponDef.docKey}_${order.id}`,
          );
          const userClaimRef = doc(
            db,
            'couponUserClaims',
            `${orderCouponDef.docKey}_${order.userId}`,
          );

          const [couponSnap, redemptionSnap, userClaimSnap] = await Promise.all([
            tx.get(couponRef),
            tx.get(redemptionRef),
            tx.get(userClaimRef),
          ]);

          const currentCount = couponSnap.exists()
            ? Number(couponSnap.data().successfulRedemptions) || 0
            : 0;
          const maxOrders = couponSnap.exists()
            ? Number(couponSnap.data().maxSuccessfulOrders) ||
              orderCouponDef.maxSuccessfulOrders
            : orderCouponDef.maxSuccessfulOrders;
          const isCouponActive = couponSnap.exists()
            ? Boolean(couponSnap.data().active)
            : true;

          if (!redemptionSnap.exists()) {
            if (!isCouponActive) {
              throw new Error(COUPON_MESSAGES.invalidOrExpired);
            }
            if (currentCount >= maxOrders) {
              throw new Error(
                `${orderCouponDef.code} has already reached its ${maxOrders} successful-order limit.`,
              );
            }
            if (userClaimSnap.exists()) {
              throw new Error(COUPON_MESSAGES.alreadyUsed);
            }

            if (couponSnap.exists()) {
              tx.update(couponRef, {
                successfulRedemptions: currentCount + 1,
                updatedAt: serverTimestamp(),
              });
            } else {
              tx.set(couponRef, {
                code: orderCouponDef.code,
                discountInr: orderCouponDef.discountInr,
                maxSuccessfulOrders: orderCouponDef.maxSuccessfulOrders,
                successfulRedemptions: 1,
                perCustomerLimit: orderCouponDef.perCustomerLimit,
                active: true,
                updatedAt: serverTimestamp(),
              });
            }

            const redemptionPayload = {
              couponCode: orderCouponDef.code,
              orderId: order.id,
              userId: order.userId,
              customerEmail: normalizedCustomerEmail,
              discountInr: order.discountInr,
              paymentReference: resolvedPaymentRef,
              redeemedAt: serverTimestamp(),
            };

            tx.set(redemptionRef, redemptionPayload);
            tx.set(userClaimRef, redemptionPayload);
          }

          tx.update(orderRef, {
            orderStatus: updates.orderStatus,
            paymentStatus: updates.paymentStatus,
            paymentReference: resolvedPaymentRef,
            paidAt,
            trackingNumber:
              updates.trackingNumber?.trim() || order.trackingNumber || null,
            trackingUrl: sanitizedTrackingUrl,
            deliveredAt,
            exchangeDeadlineAt,
            timeline: nextTimeline,
            updatedAt: serverTimestamp(),
          });
        });

        invalidatePublicCache(`coupon:${orderCouponDef.docKey}`);
      } else {
        await updateDoc(orderRef, {
          orderStatus: updates.orderStatus,
          paymentStatus: updates.paymentStatus,
          paymentReference: resolvedPaymentRef,
          paidAt,
          trackingNumber:
            updates.trackingNumber?.trim() || order.trackingNumber || null,
          trackingUrl: sanitizedTrackingUrl,
          deliveredAt,
          exchangeDeadlineAt,
          timeline: nextTimeline,
          updatedAt: serverTimestamp(),
        });
      }

      await this.logAdminAction(
        actor,
        'Updated Order',
        'order',
        order.id,
        `Status: ${updates.orderStatus}, Payment: ${updates.paymentStatus}${
          updates.trackingNumber ? `, Tracking: ${updates.trackingNumber}` : ''
        }`,
      );
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('TOP100') ||
          error.message.includes('TOP SPECIAL') ||
          error.message === COUPON_MESSAGES.alreadyUsed ||
          error.message === COUPON_MESSAGES.invalidOrExpired)
      ) {
        throw error;
      }
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  },

  // ---------------- EXCHANGES ----------------
  async submitExchangeRequest(params: {
    user: UserProfile;
    order: OrderRecord;
    reason: string;
    description: string;
    evidenceFiles: ExchangeEvidenceFile[];
  }): Promise<string> {
    if (params.order.orderStatus !== 'Delivered') {
      throw new Error('Exchange requests are only eligible for delivered orders.');
    }
    if (
      !params.order.exchangeDeadlineAt ||
      Date.now() > new Date(params.order.exchangeDeadlineAt).getTime()
    ) {
      throw new Error(
        'The 15-day exchange window from delivery has closed for this order.',
      );
    }

    const exchangeId = makeShortId('BEEX');
    const nowIso = new Date().toISOString();
    const firstItem = params.order.items[0];
    const batch = writeBatch(db);

    batch.set(doc(db, 'exchanges', exchangeId), {
      orderId: params.order.id,
      userId: params.user.id,
      customerName: params.order.customerName,
      customerEmail: params.order.customerEmail,
      customerPhone: params.order.customerPhone || '',
      productId: firstItem?.productId || 'betaevo-wireless-earbuds',
      productName: firstItem?.name || 'BETAEVO Buds',
      quantity: firstItem?.quantity || 1,
      orderDate: params.order.createdAt,
      deliveredAt: params.order.deliveredAt || nowIso,
      exchangeDeadlineAt: params.order.exchangeDeadlineAt,
      shippingAddress: params.order.shippingAddress,
      reason: params.reason.slice(0, 160),
      description: params.description.trim().slice(0, 2000),
      evidenceFiles: params.evidenceFiles.slice(0, 10),
      status: 'Exchange Request Submitted' as ExchangeStatus,
      rejectionReason: null,
      adminResponse: null,
      history: [
        {
          status: 'Exchange Request Submitted',
          note: `Customer submitted request: ${params.reason}`,
          timestamp: nowIso,
          actor: 'customer',
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'orders', params.order.id), {
      orderStatus: 'Exchange Requested',
      timeline: [
        ...params.order.timeline.slice(-45),
        {
          status: 'Exchange Requested',
          note: `Exchange request ${exchangeId} submitted.`,
          timestamp: nowIso,
        },
      ],
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return exchangeId;
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `exchanges/${exchangeId}`,
      );
    }
  },

  mapExchangeDoc(id: string, d: Record<string, unknown>): ExchangeRecord {
    return {
      id,
      orderId: String(d.orderId || ''),
      userId: String(d.userId || ''),
      customerName: String(d.customerName || ''),
      customerEmail: String(d.customerEmail || ''),
      customerPhone: String(d.customerPhone || ''),
      productId: String(d.productId || ''),
      productName: String(d.productName || ''),
      quantity: Number(d.quantity) || 1,
      orderDate: String(d.orderDate || ''),
      deliveredAt: String(d.deliveredAt || ''),
      exchangeDeadlineAt: String(d.exchangeDeadlineAt || ''),
      shippingAddress: (d.shippingAddress || {}) as ExchangeRecord['shippingAddress'],
      reason: String(d.reason || ''),
      description: String(d.description || ''),
      evidenceFiles: Array.isArray(d.evidenceFiles)
        ? (d.evidenceFiles as ExchangeEvidenceFile[])
        : [],
      status: (d.status as ExchangeStatus) || 'Exchange Request Submitted',
      rejectionReason: d.rejectionReason ? String(d.rejectionReason) : null,
      adminResponse: d.adminResponse ? String(d.adminResponse) : null,
      history: Array.isArray(d.history)
        ? (d.history as ExchangeRecord['history'])
        : [],
      createdAt: tsToIso(d.createdAt),
      updatedAt: tsToIso(d.updatedAt),
    };
  },

  async listCustomerExchanges(userId: string): Promise<ExchangeRecord[]> {
    try {
      const q = query(
        collection(db, 'exchanges'),
        where('userId', '==', userId),
        limit(50),
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => this.mapExchangeDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'exchanges');
    }
  },

  async listAllExchangesAdmin(): Promise<ExchangeRecord[]> {
    try {
      const q = query(collection(db, 'exchanges'), limit(200));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => this.mapExchangeDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'exchanges');
    }
  },

  async adminUpdateExchange(
    actor: UserProfile,
    exchange: ExchangeRecord,
    params: {
      status: ExchangeStatus;
      rejectionReason?: string;
      adminResponse?: string;
    },
  ): Promise<void> {
    if (
      params.status === 'Rejected' &&
      (!params.rejectionReason || params.rejectionReason.trim().length < 5)
    ) {
      throw new Error(
        'A mandatory rejection reason (at least 5 characters) is required when rejecting an exchange.',
      );
    }

    const nowIso = new Date().toISOString();
    const noteText =
      params.status === 'Rejected'
        ? `Rejected: ${params.rejectionReason!.trim()}`
        : params.adminResponse?.trim() || `Status updated to ${params.status}`;

    try {
      await updateDoc(doc(db, 'exchanges', exchange.id), {
        status: params.status,
        rejectionReason:
          params.status === 'Rejected'
            ? params.rejectionReason!.trim().slice(0, 1000)
            : exchange.rejectionReason || null,
        adminResponse: params.adminResponse?.trim()
          ? params.adminResponse.trim().slice(0, 1000)
          : exchange.adminResponse || null,
        history: [
          ...exchange.history.slice(-45),
          {
            status: params.status,
            note: noteText.slice(0, 500),
            timestamp: nowIso,
            actor: 'admin',
          },
        ],
        updatedAt: serverTimestamp(),
      });

      // Mirror key statuses onto parent order
      const mappedOrderStatus: OrderStatus | null =
        params.status === 'Approved'
          ? 'Exchange Approved'
          : params.status === 'Rejected'
            ? 'Exchange Rejected'
            : params.status === 'Exchange Completed'
              ? 'Exchange Completed'
              : null;

      if (mappedOrderStatus) {
        const orderRef = doc(db, 'orders', exchange.orderId);
        const orderSnap = await getDoc(orderRef);
        if (orderSnap.exists()) {
          const prevTimeline = Array.isArray(orderSnap.data().timeline)
            ? orderSnap.data().timeline
            : [];
          await updateDoc(orderRef, {
            orderStatus: mappedOrderStatus,
            timeline: [
              ...prevTimeline.slice(-45),
              {
                status: mappedOrderStatus,
                note: noteText.slice(0, 400),
                timestamp: nowIso,
              },
            ],
            updatedAt: serverTimestamp(),
          });
        }
      }

      await this.logAdminAction(
        actor,
        `Exchange ${params.status}`,
        'exchange',
        exchange.id,
        noteText,
      );
    } catch (error) {
      if (error instanceof Error && error.message.includes('rejection reason')) {
        throw error;
      }
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `exchanges/${exchange.id}`,
      );
    }
  },

  async listPrivateNotes(
    parentCollection: 'exchanges' | 'supportTickets',
    parentId: string,
  ): Promise<PrivateNoteRecord[]> {
    const path = `${parentCollection}/${parentId}/privateNotes`;
    try {
      const q = query(
        collection(db, parentCollection, parentId, 'privateNotes'),
        orderBy('createdAt', 'desc'),
        limit(50),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorUid: String(data.authorUid || ''),
          authorEmail: String(data.authorEmail || ''),
          note: String(data.note || ''),
          createdAt: tsToIso(data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async addPrivateNote(
    actor: UserProfile,
    parentCollection: 'exchanges' | 'supportTickets',
    parentId: string,
    note: string,
  ): Promise<void> {
    const id = makeShortId('NOTE');
    const path = `${parentCollection}/${parentId}/privateNotes/${id}`;
    try {
      await setDoc(doc(db, parentCollection, parentId, 'privateNotes', id), {
        authorUid: actor.id,
        authorEmail: actor.email,
        note: note.trim().slice(0, 2000),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  // ---------------- REVIEWS ----------------
  mapReviewDoc(id: string, d: Record<string, unknown>): ReviewRecord {
    return {
      id,
      productId: String(d.productId || ''),
      userId: String(d.userId || ''),
      authorName: String(d.authorName || 'Customer'),
      rating: Math.min(5, Math.max(1, Number(d.rating) || 5)),
      title: String(d.title || ''),
      comment: String(d.comment || ''),
      feedback: String(d.feedback || ''),
      orderId: d.orderId ? String(d.orderId) : null,
      verifiedPurchase: Boolean(d.verifiedPurchase),
      status: (d.status as ReviewRecord['status']) || 'Approved',
      createdAt: tsToIso(d.createdAt),
      updatedAt: tsToIso(d.updatedAt),
    };
  },

  async listApprovedProductReviews(productId: string): Promise<ReviewRecord[]> {
    return cachedPublicRead(`reviews:${productId}`, 30_000, async () => {
      try {
        const q = query(
          collection(db, 'reviews'),
          where('status', '==', 'Approved'),
          limit(100),
        );
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => this.mapReviewDoc(d.id, d.data()))
          .filter((r) => r.productId === productId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      } catch {
        return [];
      }
    });
  },

  async listCustomerReviews(userId: string): Promise<ReviewRecord[]> {
    try {
      const q = query(
        collection(db, 'reviews'),
        where('userId', '==', userId),
        limit(50),
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => this.mapReviewDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'reviews');
    }
  },

  async listAllReviewsAdmin(): Promise<ReviewRecord[]> {
    try {
      const q = query(collection(db, 'reviews'), limit(200));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => this.mapReviewDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'reviews');
    }
  },

  async submitReview(params: {
    user: UserProfile;
    productId: string;
    rating: number;
    title: string;
    comment: string;
    feedback: string;
    verifiedOrderId?: string | null;
  }): Promise<string> {
    const id = makeShortId('REV');
    try {
      await setDoc(doc(db, 'reviews', id), {
        productId: params.productId.slice(0, 120),
        userId: params.user.id,
        authorName: params.user.fullName.slice(0, 120),
        rating: Math.min(5, Math.max(1, Math.round(params.rating))),
        title: params.title.trim().slice(0, 140),
        comment: params.comment.trim().slice(0, 2000),
        feedback: params.feedback.trim().slice(0, 1500),
        orderId: params.verifiedOrderId || null,
        verifiedPurchase: Boolean(params.verifiedOrderId),
        status: 'Approved',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      invalidatePublicCache('reviews:');
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
    }
  },

  async adminModerateReview(
    actor: UserProfile,
    reviewId: string,
    status: ReviewRecord['status'],
  ): Promise<void> {
    try {
      await updateDoc(doc(db, 'reviews', reviewId), {
        status,
        updatedAt: serverTimestamp(),
      });
      invalidatePublicCache('reviews:');
      await this.logAdminAction(
        actor,
        `Moderated Review (${status})`,
        'review',
        reviewId,
        `Set review visibility status to ${status}.`,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
    }
  },

  // ---------------- SUPPORT TICKETS & AI ESCALATIONS ----------------
  mapTicketDoc(id: string, d: Record<string, unknown>): SupportTicketRecord {
    return {
      id,
      userId: String(d.userId || ''),
      customerName: String(d.customerName || ''),
      customerEmail: String(d.customerEmail || ''),
      customerPhone: String(d.customerPhone || ''),
      orderId: d.orderId ? String(d.orderId) : null,
      source: (d.source as SupportTicketRecord['source']) || 'SUPPORT_FORM',
      category: String(d.category || 'General'),
      summary: String(d.summary || ''),
      messages: Array.isArray(d.messages) ? (d.messages as ChatMessage[]) : [],
      priority: (d.priority as TicketPriority) || 'Medium',
      status: (d.status as TicketStatus) || 'New',
      contactedCustomer: Boolean(d.contactedCustomer),
      resolution: d.resolution ? String(d.resolution) : null,
      createdAt: tsToIso(d.createdAt),
      updatedAt: tsToIso(d.updatedAt),
    };
  },

  async createSupportTicket(params: {
    user: UserProfile;
    source: 'AI_ESCALATION' | 'SUPPORT_FORM';
    category: string;
    summary: string;
    messages: ChatMessage[];
    orderId?: string | null;
    priority?: TicketPriority;
    customerPhone?: string;
  }): Promise<string> {
    const id = makeShortId('TKT');
    try {
      await setDoc(doc(db, 'supportTickets', id), {
        userId: params.user.id,
        customerName: params.user.fullName.slice(0, 120),
        customerEmail: params.user.email.slice(0, 254),
        customerPhone: (params.customerPhone || params.user.phone || '').slice(
          0,
          30,
        ),
        orderId: params.orderId || null,
        source: params.source,
        category: params.category.slice(0, 120),
        summary: params.summary.slice(0, 600),
        messages: params.messages.slice(-55),
        priority: params.priority || 'Medium',
        status: 'New' as TicketStatus,
        contactedCustomer: false,
        resolution: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `supportTickets/${id}`,
      );
    }
  },

  async listCustomerTickets(userId: string): Promise<SupportTicketRecord[]> {
    try {
      const q = query(
        collection(db, 'supportTickets'),
        where('userId', '==', userId),
        limit(50),
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => this.mapTicketDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'supportTickets');
    }
  },

  async listAllTicketsAdmin(): Promise<SupportTicketRecord[]> {
    try {
      const q = query(collection(db, 'supportTickets'), limit(200));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => this.mapTicketDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'supportTickets');
    }
  },

  async adminUpdateTicket(
    actor: UserProfile,
    ticketId: string,
    updates: {
      priority: TicketPriority;
      status: TicketStatus;
      contactedCustomer: boolean;
      resolution: string;
    },
  ): Promise<void> {
    try {
      await updateDoc(doc(db, 'supportTickets', ticketId), {
        priority: updates.priority,
        status: updates.status,
        contactedCustomer: updates.contactedCustomer,
        resolution: updates.resolution.trim()
          ? updates.resolution.trim().slice(0, 1500)
          : null,
        updatedAt: serverTimestamp(),
      });
      await this.logAdminAction(
        actor,
        `Updated Ticket (${updates.status})`,
        'supportTicket',
        ticketId,
        `Priority: ${updates.priority}, Contacted: ${updates.contactedCustomer}`,
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `supportTickets/${ticketId}`,
      );
    }
  },

  // ---------------- CUSTOMERS (ADMIN) ----------------
  async listAllCustomersAdmin(): Promise<UserProfile[]> {
    try {
      const q = query(collection(db, 'users'), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          fullName: String(data.fullName || ''),
          email: String(data.email || ''),
          phone: String(data.phone || ''),
          photoURL: data.photoURL ? String(data.photoURL) : null,
          createdAt: tsToIso(data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  },
};
