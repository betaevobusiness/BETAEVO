import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  DEFAULT_SHIPPING_INR,
  DEFAULT_TAX_RATE,
  EXCHANGE_WINDOW_DAYS,
  FLAGSHIP_PRICE_INR,
  SUPPORT_EMAIL_PLACEHOLDER,
} from './config/commerce';
import {
  BETAEVO_PRODUCT,
  DEFAULT_VARIANT_ID,
  getCartItemKey,
  getProductVariant,
} from './data/product';
import { authService } from './services/authService';
import { commerceService } from './services/commerceService';
import {
  AppView,
  CartItem,
  PolicyDoc,
  ProductVariantId,
  StoreSettingsRecord,
  UserProfile,
} from './types/app';
import { scrollController } from './utils/scrollController';
import {
  applyTheme,
  persistTheme,
  readStoredTheme,
  ThemeMode,
} from './utils/theme';
import type { AccountTab } from './components/AccountPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PublicLandingPage } from './components/PublicLandingPage';

// Lazy-load secondary routes, heavy portals, and overlays so initial paint is instant
const AboutPage = lazy(() =>
  import('./components/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const AccountPortal = lazy(() =>
  import('./components/AccountPortal').then((m) => ({
    default: m.AccountPortal,
  })),
);
const AdminPortal = lazy(() =>
  import('./components/AdminPortal').then((m) => ({ default: m.AdminPortal })),
);
const AuthViews = lazy(() =>
  import('./components/AuthViews').then((m) => ({ default: m.AuthViews })),
);
const ProductBenefitsSection = lazy(() =>
  import('./components/ProductBenefitsSection').then((m) => ({
    default: m.ProductBenefitsSection,
  })),
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer })),
);
const CheckoutView = lazy(() =>
  import('./components/CheckoutView').then((m) => ({
    default: m.CheckoutView,
  })),
);
const ContactPage = lazy(() =>
  import('./components/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const ExchangePolicyModal = lazy(() =>
  import('./components/ExchangePolicyModal').then((m) => ({
    default: m.ExchangePolicyModal,
  })),
);
const HeroSection = lazy(() =>
  import('./components/HeroSection').then((m) => ({ default: m.HeroSection })),
);
const InfoModal = lazy(() =>
  import('./components/InfoModal').then((m) => ({ default: m.InfoModal })),
);
const ModelViewerModal = lazy(() =>
  import('./components/ModelViewerModal').then((m) => ({
    default: m.ModelViewerModal,
  })),
);
const MoreFromBetaevo = lazy(() =>
  import('./components/MoreFromBetaevo').then((m) => ({
    default: m.MoreFromBetaevo,
  })),
);
const ProductShowcase = lazy(() =>
  import('./components/ProductShowcase').then((m) => ({
    default: m.ProductShowcase,
  })),
);
const ProductStory = lazy(() =>
  import('./components/ProductStory').then((m) => ({
    default: m.ProductStory,
  })),
);
const SupportChatbot = lazy(() =>
  import('./components/SupportChatbot').then((m) => ({
    default: m.SupportChatbot,
  })),
);

const CART_STORAGE_KEY = 'betaevo_cart_v1';
const MAX_ITEM_QTY = 10;

const DEFAULT_SETTINGS: StoreSettingsRecord = {
  supportEmail: SUPPORT_EMAIL_PLACEHOLDER,
  shippingInr: DEFAULT_SHIPPING_INR,
  taxRate: DEFAULT_TAX_RATE,
  exchangeWindowDays: EXCHANGE_WINDOW_DAYS,
  exchangePolicyNote: '',
  razorpayEnabled: false,
  updatedAt: new Date().toISOString(),
};

function ViewFallback() {
  return (
    <div
      className="flex min-h-[60svh] items-center justify-center bg-[#080B12] px-6 pt-24 text-xs text-[#A7ABB5]"
      aria-busy="true"
    >
      Loading…
    </div>
  );
}

function readInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.productId === 'string')
      .map((entry) => {
        const finishLower =
          typeof entry.finishLabel === 'string'
            ? entry.finishLabel.toLowerCase()
            : '';
        const inferredVariantId: ProductVariantId =
          entry.variantId === 'champagne-gold' ||
          finishLower.includes('champagne') ||
          finishLower.includes('gold')
            ? 'champagne-gold'
            : entry.variantId === 'black' || finishLower.includes('black')
              ? 'black'
              : DEFAULT_VARIANT_ID;
        const variant = getProductVariant(inferredVariantId);
        return {
          productId: entry.productId,
          variantId: variant.variantId,
          colourName:
            typeof entry.colourName === 'string' && entry.colourName.trim()
              ? entry.colourName
              : variant.colourName,
          sku: typeof entry.sku === 'string' ? entry.sku : variant.sku,
          name:
            typeof entry.name === 'string' ? entry.name : BETAEVO_PRODUCT.name,
          finishLabel:
            typeof entry.finishLabel === 'string'
              ? entry.finishLabel
              : variant.finishLabel,
          unitPrice: FLAGSHIP_PRICE_INR,
          pricePlaceholderLabel: BETAEVO_PRODUCT.pricePlaceholderLabel,
          quantity: Math.min(
            MAX_ITEM_QTY,
            Math.max(1, Number(entry.quantity) || 1),
          ),
          imageSrc:
            typeof entry.imageSrc === 'string'
              ? entry.imageSrc
              : variant.thumbnailSrc,
          imageKind:
            entry.imageKind === 'earbuds-macro'
              ? 'earbuds-macro'
              : entry.imageKind === 'closed-case'
                ? 'closed-case'
                : 'open-case',
        };
      });
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const activeViewRef = useRef<AppView>('home');
  const viewHistoryRef = useRef<AppView[]>([]);
  const [accountTab, setAccountTab] = useState<AccountTab>('profile');
  const [theme, setTheme] = useState<ThemeMode>(() => readStoredTheme());
  const [selectedVariantId, setSelectedVariantId] = useState<ProductVariantId>(
    () => {
      try {
        const param = new URLSearchParams(window.location.search)
          .get('colour')
          ?.toLowerCase();
        if (
          param === 'black' ||
          param === 'white-chrome' ||
          param === 'champagne-gold'
        ) {
          return param;
        }
      } catch {
        // Ignore URL parsing errors
      }
      return DEFAULT_VARIANT_ID;
    },
  );
  const [returnToCheckout, setReturnToCheckout] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyDoc | null>(null);
  const [exchangePolicyOpen, setExchangePolicyOpen] = useState(false);
  const [modelViewerOpen, setModelViewerOpen] = useState(false);
  const [storeSettings, setStoreSettings] =
    useState<StoreSettingsRecord>(DEFAULT_SETTINGS);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => readInitialCart());
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    applyTheme(theme);
    persistTheme(theme);
  }, [theme]);

  useEffect(() => {
    const activeVariant = getProductVariant(selectedVariantId);
    const metaByView: Record<
      AppView,
      { title: string; description: string; indexable: boolean }
    > = {
      home: {
        title: 'BETAEVO Buds – Open-Ear Clip-On Wireless Earbuds India',
        description:
          'Shop BETAEVO Buds open-ear C-bridge clip-on wireless earbuds in White / Chrome, Black & Champagne Gold at ₹1,499 with ANC/ENC, quad mic & free shipping.',
        indexable: true,
      },
      products: {
        title: 'Shop BETAEVO Buds – All Colours | BETAEVO India',
        description:
          'Explore BETAEVO Buds in White / Chrome, Black & Champagne Gold. Open-ear C-bridge wireless earbuds with Bluetooth 5.3/5.4, quad mic & Type-C fast charging.',
        indexable: true,
      },
      'product-detail': {
        title: `BETAEVO Buds (${activeVariant.colourName}) – ₹1,499 | Open-Ear Earbuds`,
        description: `Buy BETAEVO Buds in ${activeVariant.colourName} at ₹1,499. Open-ear C-bridge clip-on earbuds with ANC/ENC, quad mic, IPX5/IPX4 water resistance & free shipping.`,
        indexable: true,
      },
      about: {
        title: 'About BETAEVO – Wireless Audio Engineered in India',
        description:
          'Learn about BETAEVO and our mission to craft stylish, comfortable open-ear C-bridge clip-on wireless earbuds for everyday audio.',
        indexable: true,
      },
      contact: {
        title: 'Contact BETAEVO Support – Help & Orders',
        description:
          'Reach BETAEVO customer support for orders, product questions, or our 15-day exchange policy.',
        indexable: true,
      },
      checkout: {
        title: 'Secure Checkout | BETAEVO',
        description: 'Complete your BETAEVO Buds order securely.',
        indexable: false,
      },
      account: {
        title: 'My Account | BETAEVO',
        description: 'Manage your BETAEVO orders, addresses, and exchanges.',
        indexable: false,
      },
      admin: {
        title: 'Admin Portal | BETAEVO',
        description: 'BETAEVO operations portal.',
        indexable: false,
      },
      login: {
        title: 'Sign In | BETAEVO',
        description: 'Sign in to your BETAEVO account to track orders.',
        indexable: false,
      },
      signup: {
        title: 'Create Account | BETAEVO',
        description: 'Create a BETAEVO account for fast checkout and tracking.',
        indexable: false,
      },
    };
    const meta = metaByView[activeView];
    document.title = meta.title;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', meta.description);
    setMeta('meta[property="og:title"]', meta.title);
    setMeta('meta[property="og:description"]', meta.description);
    setMeta('meta[name="twitter:title"]', meta.title);
    setMeta('meta[name="twitter:description"]', meta.description);
    setMeta(
      'meta[name="robots"]',
      meta.indexable
        ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        : 'noindex, nofollow',
    );
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl && window.location.hostname.includes('betaevo.com')) {
      canonicalEl.setAttribute('href', canonicalUrl);
      setMeta('meta[property="og:url"]', canonicalUrl);
      setMeta('meta[name="twitter:url"]', canonicalUrl);
    }
  }, [activeView, selectedVariantId]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    const unsubscribe = authService.subscribeToAuth((user) => {
      setCurrentUser(user);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    commerceService
      .getStoreSettings()
      .then((s) => setStoreSettings(s))
      .catch(() => {
        // Keep safe defaults
      });
  }, []);

  useEffect(() => {
    scrollController.init();
    return () => {
      scrollController.destroy();
    };
  }, []);

  useEffect(() => {
    if (
      cartOpen ||
      menuOpen ||
      activePolicy ||
      exchangePolicyOpen ||
      modelViewerOpen
    ) {
      scrollController.stop();
    } else {
      scrollController.start();
    }
  }, [cartOpen, menuOpen, activePolicy, exchangePolicyOpen, modelViewerOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage errors
    }
  }, [cartItems]);

  useEffect(() => {
    activeViewRef.current = activeView;
  }, [activeView]);

  useEffect(() => {
    try {
      const currentState = window.history.state as { betaevoView?: AppView } | null;
      if (!currentState?.betaevoView) {
        window.history.replaceState(
          { ...currentState, betaevoView: activeViewRef.current },
          '',
          window.location.href,
        );
      }
    } catch {
      // Ignore history API restrictions
    }

    const onPopState = (event: PopStateEvent) => {
      const state = event.state as { betaevoView?: AppView } | null;
      const targetView: AppView = state?.betaevoView || 'home';
      const stack = viewHistoryRef.current;
      if (stack.length > 0 && stack[stack.length - 1] === targetView) {
        stack.pop();
      } else {
        const idx = stack.lastIndexOf(targetView);
        if (idx >= 0) {
          stack.splice(idx);
        }
      }
      setActiveView(targetView);
      setCartOpen(false);
      setActivePolicy(null);
      setMenuOpen(false);
      scrollController.scrollToTop(true);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushView = useCallback((view: AppView) => {
    const prev = activeViewRef.current;
    if (prev !== view) {
      viewHistoryRef.current.push(prev);
      if (viewHistoryRef.current.length > 40) {
        viewHistoryRef.current.shift();
      }
      try {
        window.history.pushState(
          { betaevoView: view },
          '',
          window.location.href,
        );
      } catch {
        // Ignore history API restrictions
      }
    }
    setActiveView(view);
  }, []);

  const handleNavigate = useCallback(
    (view: AppView) => {
      if (view !== 'login' && view !== 'signup' && view !== 'checkout') {
        setReturnToCheckout(false);
      }
      pushView(view);
      setCartOpen(false);
      setActivePolicy(null);
      if (view === 'account') {
        setAccountTab('profile');
      }
      scrollController.scrollToTop(true);
    },
    [pushView],
  );

  const handleGoBack = useCallback(() => {
    setCartOpen(false);
    setActivePolicy(null);
    setMenuOpen(false);
    const stack = viewHistoryRef.current;
    if (stack.length > 0) {
      const prev = stack.pop()!;
      setActiveView(prev);
      try {
        window.history.replaceState(
          { betaevoView: prev },
          '',
          window.location.href,
        );
      } catch {
        // Ignore history API restrictions
      }
    } else if (activeViewRef.current !== 'home') {
      setActiveView('home');
      try {
        window.history.replaceState(
          { betaevoView: 'home' },
          '',
          window.location.href,
        );
      } catch {
        // Ignore history API restrictions
      }
    }
    scrollController.scrollToTop(true);
  }, []);

  const handleRequestSignInForCheckout = useCallback(() => {
    setReturnToCheckout(true);
    setCartOpen(false);
    setActivePolicy(null);
    pushView('login');
    scrollController.scrollToTop(true);
  }, [pushView]);

  const handleAuthSuccess = useCallback(() => {
    setCartOpen(false);
    setActivePolicy(null);
    if (returnToCheckout) {
      setReturnToCheckout(false);
      pushView('checkout');
    } else {
      pushView('home');
    }
    scrollController.scrollToTop(true);
  }, [returnToCheckout, pushView]);

  const handleOpenSupport = useCallback(() => {
    if (currentUser) {
      setAccountTab('support');
      pushView('account');
      scrollController.scrollToTop(true);
    } else {
      pushView('contact');
      scrollController.scrollToTop(true);
    }
  }, [currentUser, pushView]);

  const addProductToCart = useCallback(
    (qty: number, variantId?: ProductVariantId) => {
      const safeQty = Math.min(MAX_ITEM_QTY, Math.max(1, qty));
      const variant = getProductVariant(variantId ?? selectedVariantId);
      const targetKey = getCartItemKey({
        productId: BETAEVO_PRODUCT.id,
        variantId: variant.variantId,
      });
      setCartItems((prev) => {
        const existing = prev.find((i) => getCartItemKey(i) === targetKey);
        if (existing) {
          return prev.map((i) =>
            getCartItemKey(i) === targetKey
              ? {
                  ...i,
                  quantity: Math.min(MAX_ITEM_QTY, i.quantity + safeQty),
                }
              : i,
          );
        }
        return [
          ...prev,
          {
            productId: BETAEVO_PRODUCT.id,
            variantId: variant.variantId,
            colourName: variant.colourName,
            sku: variant.sku,
            name: BETAEVO_PRODUCT.name,
            finishLabel: variant.finishLabel,
            unitPrice: FLAGSHIP_PRICE_INR,
            pricePlaceholderLabel: BETAEVO_PRODUCT.pricePlaceholderLabel,
            quantity: safeQty,
            imageSrc: variant.thumbnailSrc,
            imageKind: variant.media[0]?.kind || 'open-case',
          },
        ];
      });
    },
    [selectedVariantId],
  );

  const handleAddToCart = useCallback(
    (qty: number, variantId?: ProductVariantId) => {
      const resolvedVariantId = variantId ?? selectedVariantId;
      setSelectedVariantId(resolvedVariantId);
      addProductToCart(qty, resolvedVariantId);
      setCartOpen(true);
    },
    [addProductToCart, selectedVariantId],
  );

  const handleBuyNow = useCallback(
    (qty: number, variantId?: ProductVariantId) => {
      const resolvedVariantId = variantId ?? selectedVariantId;
      setSelectedVariantId(resolvedVariantId);
      addProductToCart(qty, resolvedVariantId);
      setCartOpen(false);
      setActivePolicy(null);
      if (!currentUser) {
        setReturnToCheckout(true);
        pushView('login');
      } else {
        setReturnToCheckout(false);
        pushView('checkout');
      }
      scrollController.scrollToTop(true);
    },
    [addProductToCart, currentUser, selectedVariantId, pushView],
  );

  const handleUpdateQty = useCallback(
    (productId: string, variantId: ProductVariantId, nextQty: number) => {
      const clamped = Math.min(MAX_ITEM_QTY, Math.max(1, nextQty));
      const targetKey = getCartItemKey({ productId, variantId });
      setCartItems((prev) =>
        prev.map((item) =>
          getCartItemKey(item) === targetKey
            ? { ...item, quantity: clamped }
            : item,
        ),
      );
    },
    [],
  );

  const handleChangeItemVariant = useCallback(
    (
      productId: string,
      fromVariantId: ProductVariantId,
      toVariantId: ProductVariantId,
    ) => {
      if (fromVariantId === toVariantId) return;
      const fromKey = getCartItemKey({ productId, variantId: fromVariantId });
      const toKey = getCartItemKey({ productId, variantId: toVariantId });
      const nextVariant = getProductVariant(toVariantId);

      setCartItems((prev) => {
        const source = prev.find((i) => getCartItemKey(i) === fromKey);
        if (!source) return prev;
        const target = prev.find((i) => getCartItemKey(i) === toKey);
        if (target) {
          return prev
            .filter((i) => getCartItemKey(i) !== fromKey)
            .map((i) =>
              getCartItemKey(i) === toKey
                ? {
                    ...i,
                    quantity: Math.min(
                      MAX_ITEM_QTY,
                      i.quantity + source.quantity,
                    ),
                  }
                : i,
            );
        }
        return prev.map((i) =>
          getCartItemKey(i) === fromKey
            ? {
                ...i,
                variantId: nextVariant.variantId,
                colourName: nextVariant.colourName,
                finishLabel: nextVariant.finishLabel,
                sku: nextVariant.sku,
                imageSrc: nextVariant.thumbnailSrc,
                imageKind: nextVariant.media[0]?.kind || 'open-case',
              }
            : i,
        );
      });
    },
    [],
  );

  const handleRemoveItem = useCallback(
    (productId: string, variantId: ProductVariantId) => {
      const targetKey = getCartItemKey({ productId, variantId });
      setCartItems((prev) =>
        prev.filter((item) => getCartItemKey(item) !== targetKey),
      );
    },
    [],
  );

  const handleOrderCreated = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleSignOut = useCallback(async () => {
    await authService.signOut();
    setReturnToCheckout(false);
    setCartOpen(false);
    setActivePolicy(null);
    setMenuOpen(false);
    viewHistoryRef.current = [];
    setActiveView('home');
    try {
      window.history.replaceState(
        { betaevoView: 'home' },
        '',
        window.location.href,
      );
    } catch {
      // Ignore history API restrictions
    }
    scrollController.scrollToTop(true);
  }, []);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const authMode: 'login' | 'signup' | 'account' =
    activeView === 'account' && currentUser
      ? 'account'
      : activeView === 'signup'
        ? 'signup'
        : 'login';

  return (
    <ErrorBoundary>
      <div className="min-h-[100svh] overflow-x-clip bg-[#080B12] text-[#F5EFE3]">
        <Header
          activeView={activeView}
          cartCount={cartCount}
          isLoggedIn={Boolean(currentUser)}
          isAdmin={Boolean(currentUser?.isAdmin)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onNavigate={handleNavigate}
          onBack={handleGoBack}
          onOpenCart={() => setCartOpen(true)}
          onMenuOpenChange={setMenuOpen}
        />

        <main>
          {activeView !== 'home' && (
            <div className="border-b border-[#303644]/60 bg-[#080B12] px-5 pt-[74px] sm:hidden">
              <div className="flex h-11 items-center">
                <button
                  type="button"
                  onClick={handleGoBack}
                  aria-label="Go back"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#303644] bg-[#10182A] px-3 py-1.5 text-xs font-semibold text-[#F5EFE3] transition-colors hover:border-[#F27C72] hover:text-[#F27C72]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Back</span>
                </button>
              </div>
            </div>
          )}
          {activeView === 'home' &&
            (!currentUser ? (
              <PublicLandingPage
                selectedVariantId={selectedVariantId}
                onSelectVariant={setSelectedVariantId}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onNavigate={handleNavigate}
                onOpen3DViewer={() => setModelViewerOpen(true)}
              />
            ) : (
              <Suspense fallback={<ViewFallback />}>
                <HeroSection
                  selectedVariantId={selectedVariantId}
                  onNavigate={handleNavigate}
                  onOpen3DViewer={() => setModelViewerOpen(true)}
                />
                <ProductBenefitsSection
                  bgClass="bg-[#080B12]"
                  cardBgClass="bg-[#151C2B]"
                />
                <ProductShowcase
                  currentUser={currentUser}
                  selectedVariantId={selectedVariantId}
                  onSelectVariant={setSelectedVariantId}
                  onAddToCart={handleAddToCart}
                  onBuyNow={handleBuyNow}
                  onNavigate={handleNavigate}
                  onOpen3DViewer={() => setModelViewerOpen(true)}
                />
                <MoreFromBetaevo
                  bgClass="bg-[#080B12]"
                  selectedVariantId={selectedVariantId}
                  onNavigate={handleNavigate}
                />
              </Suspense>
            ))}

          {activeView === 'products' && (
            <Suspense fallback={<ViewFallback />}>
              <MoreFromBetaevo
                standalone
                bgClass="bg-[#080B12]"
                selectedVariantId={selectedVariantId}
                onNavigate={handleNavigate}
              />
            </Suspense>
          )}

          {activeView === 'product-detail' && (
            <Suspense fallback={<ViewFallback />}>
              <ProductShowcase
                standalone
                currentUser={currentUser}
                selectedVariantId={selectedVariantId}
                onSelectVariant={setSelectedVariantId}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onNavigate={handleNavigate}
                onOpen3DViewer={() => setModelViewerOpen(true)}
              />
              <ProductStory />
            </Suspense>
          )}

          {activeView === 'about' && (
            <Suspense fallback={<ViewFallback />}>
              <AboutPage onNavigate={handleNavigate} />
            </Suspense>
          )}

          {activeView === 'contact' && (
            <Suspense fallback={<ViewFallback />}>
              <ContactPage />
            </Suspense>
          )}

          {activeView === 'account' && currentUser && (
            <Suspense fallback={<ViewFallback />}>
              <AccountPortal
                currentUser={currentUser}
                initialTab={accountTab}
                storeSettings={storeSettings}
                onUserUpdated={(next) =>
                  setCurrentUser((prev) => (prev ? { ...prev, ...next } : prev))
                }
                onLogout={handleSignOut}
                onOpenPolicy={() => setExchangePolicyOpen(true)}
                onBrowseProducts={() => handleNavigate('product-detail')}
              />
            </Suspense>
          )}

          {(activeView === 'login' ||
            activeView === 'signup' ||
            (activeView === 'account' && !currentUser)) && (
            <Suspense fallback={<ViewFallback />}>
              <AuthViews
                mode={authMode}
                currentUser={currentUser}
                cartCount={cartCount}
                onNavigate={handleNavigate}
                onAuthSuccess={handleAuthSuccess}
                onSignOut={handleSignOut}
              />
            </Suspense>
          )}

          {activeView === 'checkout' && (
            <Suspense fallback={<ViewFallback />}>
              <CheckoutView
                items={cartItems}
                currentUser={currentUser}
                storeSettings={storeSettings}
                onNavigate={handleNavigate}
                onRequireSignIn={handleRequestSignInForCheckout}
                onOrderCreated={handleOrderCreated}
                onOpenExchangePolicy={() => setExchangePolicyOpen(true)}
              />
            </Suspense>
          )}

          {activeView === 'admin' && (
            <Suspense fallback={<ViewFallback />}>
              <AdminPortal
                currentUser={currentUser}
                onSettingsUpdated={setStoreSettings}
                onExit={() => handleNavigate('home')}
              />
            </Suspense>
          )}
        </main>

        <Footer
          isLoggedIn={Boolean(currentUser)}
          supportEmail={storeSettings.supportEmail}
          onNavigate={handleNavigate}
          onOpenPolicy={setActivePolicy}
          onOpenExchangePolicy={() => setExchangePolicyOpen(true)}
          onOpenSupport={handleOpenSupport}
        />

        {cartOpen && (
          <Suspense fallback={null}>
            <CartDrawer
              open={cartOpen}
              items={cartItems}
              onClose={() => setCartOpen(false)}
              onUpdateQty={handleUpdateQty}
              onChangeItemVariant={handleChangeItemVariant}
              onRemoveItem={handleRemoveItem}
              onNavigate={handleNavigate}
            />
          </Suspense>
        )}

        {exchangePolicyOpen && (
          <Suspense fallback={null}>
            <ExchangePolicyModal
              open={exchangePolicyOpen}
              onClose={() => setExchangePolicyOpen(false)}
              exchangeWindowDays={storeSettings.exchangeWindowDays}
              policyNote={storeSettings.exchangePolicyNote}
              supportEmail={storeSettings.supportEmail}
            />
          </Suspense>
        )}

        {activePolicy && (
          <Suspense fallback={null}>
            <InfoModal
              doc={activePolicy}
              onClose={() => setActivePolicy(null)}
              onOpenExchangePolicy={() => setExchangePolicyOpen(true)}
            />
          </Suspense>
        )}

        {modelViewerOpen && (
          <Suspense fallback={null}>
            <ModelViewerModal
              open={modelViewerOpen}
              onClose={() => setModelViewerOpen(false)}
            />
          </Suspense>
        )}

        {activeView !== 'admin' && (
          <Suspense fallback={null}>
            <SupportChatbot
              currentUser={currentUser}
              onRequireLogin={() => handleNavigate('login')}
            />
          </Suspense>
        )}
      </div>
    </ErrorBoundary>
  );
}
