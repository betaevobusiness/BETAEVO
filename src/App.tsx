import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_SHIPPING_INR,
  DEFAULT_TAX_RATE,
  EXCHANGE_WINDOW_DAYS,
  FLAGSHIP_PRICE_INR,
  SUPPORT_EMAIL_PLACEHOLDER,
} from './config/commerce';
import { BETAEVO_PRODUCT } from './data/product';
import { authService } from './services/authService';
import { commerceService } from './services/commerceService';
import {
  AppView,
  CartItem,
  PolicyDoc,
  StoreSettingsRecord,
  UserProfile,
} from './types/app';
import { scrollController } from './utils/scrollController';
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
      .map((entry) => ({
        productId: entry.productId,
        sku: typeof entry.sku === 'string' ? entry.sku : BETAEVO_PRODUCT.sku,
        name: typeof entry.name === 'string' ? entry.name : BETAEVO_PRODUCT.name,
        finishLabel:
          typeof entry.finishLabel === 'string'
            ? entry.finishLabel
            : BETAEVO_PRODUCT.finishLabel,
        unitPrice: FLAGSHIP_PRICE_INR,
        pricePlaceholderLabel: BETAEVO_PRODUCT.pricePlaceholderLabel,
        quantity: Math.min(
          MAX_ITEM_QTY,
          Math.max(1, Number(entry.quantity) || 1),
        ),
        imageSrc: typeof entry.imageSrc === 'string' ? entry.imageSrc : null,
        imageKind:
          entry.imageKind === 'earbuds-macro'
            ? 'earbuds-macro'
            : entry.imageKind === 'closed-case'
              ? 'closed-case'
              : 'open-case',
      }));
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [accountTab, setAccountTab] = useState<AccountTab>('profile');
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyDoc | null>(null);
  const [exchangePolicyOpen, setExchangePolicyOpen] = useState(false);
  const [storeSettings, setStoreSettings] =
    useState<StoreSettingsRecord>(DEFAULT_SETTINGS);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => readInitialCart());
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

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
    if (cartOpen || menuOpen || activePolicy || exchangePolicyOpen) {
      scrollController.stop();
    } else {
      scrollController.start();
    }
  }, [cartOpen, menuOpen, activePolicy, exchangePolicyOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage errors
    }
  }, [cartItems]);

  const handleNavigate = useCallback((view: AppView) => {
    setActiveView(view);
    setCartOpen(false);
    setActivePolicy(null);
    if (view === 'account') {
      setAccountTab('profile');
    }
    scrollController.scrollToTop(true);
  }, []);

  const handleOpenSupport = useCallback(() => {
    if (currentUser) {
      setAccountTab('support');
      setActiveView('account');
      scrollController.scrollToTop(true);
    } else {
      setActiveView('contact');
      scrollController.scrollToTop(true);
    }
  }, [currentUser]);

  const addProductToCart = useCallback((qty: number) => {
    const safeQty = Math.min(MAX_ITEM_QTY, Math.max(1, qty));
    setCartItems((prev) => {
      const existing = prev.find((i) => i.productId === BETAEVO_PRODUCT.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === BETAEVO_PRODUCT.id
            ? { ...i, quantity: Math.min(MAX_ITEM_QTY, i.quantity + safeQty) }
            : i,
        );
      }
      return [
        ...prev,
        {
          productId: BETAEVO_PRODUCT.id,
          sku: BETAEVO_PRODUCT.sku,
          name: BETAEVO_PRODUCT.name,
          finishLabel: BETAEVO_PRODUCT.finishLabel,
          unitPrice: FLAGSHIP_PRICE_INR,
          pricePlaceholderLabel: BETAEVO_PRODUCT.pricePlaceholderLabel,
          quantity: safeQty,
          imageSrc: BETAEVO_PRODUCT.media[0].src,
          imageKind: BETAEVO_PRODUCT.media[0].kind,
        },
      ];
    });
  }, []);

  const handleAddToCart = useCallback(
    (qty: number) => {
      addProductToCart(qty);
      setCartOpen(true);
    },
    [addProductToCart],
  );

  const handleBuyNow = useCallback(
    (qty: number) => {
      addProductToCart(qty);
      handleNavigate('checkout');
    },
    [addProductToCart, handleNavigate],
  );

  const handleUpdateQty = useCallback((productId: string, nextQty: number) => {
    const clamped = Math.min(MAX_ITEM_QTY, Math.max(1, nextQty));
    setCartItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity: clamped } : item,
      ),
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const handleOrderCreated = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleSignOut = useCallback(async () => {
    await authService.signOut();
    setCartOpen(false);
    setActivePolicy(null);
    setMenuOpen(false);
    setActiveView('home');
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
          onNavigate={handleNavigate}
          onOpenCart={() => setCartOpen(true)}
          onMenuOpenChange={setMenuOpen}
        />

        <main>
          {activeView === 'home' &&
            (!currentUser ? (
              <PublicLandingPage
                ready
                onNavigate={handleNavigate}
                onOpenExchangePolicy={() => setExchangePolicyOpen(true)}
              />
            ) : (
              <Suspense fallback={<ViewFallback />}>
                <HeroSection ready onNavigate={handleNavigate} />
                <ProductBenefitsSection
                  bgClass="bg-[#080B12]"
                  cardBgClass="bg-[#151C2B]"
                />
                <ProductShowcase
                  currentUser={currentUser}
                  onAddToCart={handleAddToCart}
                  onBuyNow={handleBuyNow}
                  onNavigate={handleNavigate}
                  onOpenExchangePolicy={() => setExchangePolicyOpen(true)}
                />
                <MoreFromBetaevo
                  bgClass="bg-[#080B12]"
                  onNavigate={handleNavigate}
                />
              </Suspense>
            ))}

          {activeView === 'products' && (
            <Suspense fallback={<ViewFallback />}>
              <MoreFromBetaevo
                standalone
                bgClass="bg-[#080B12]"
                onNavigate={handleNavigate}
              />
            </Suspense>
          )}

          {activeView === 'product-detail' && (
            <Suspense fallback={<ViewFallback />}>
              <ProductShowcase
                standalone
                currentUser={currentUser}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onNavigate={handleNavigate}
                onOpenExchangePolicy={() => setExchangePolicyOpen(true)}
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
            <InfoModal doc={activePolicy} onClose={() => setActivePolicy(null)} />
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
