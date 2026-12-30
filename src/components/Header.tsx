import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Menu,
  Moon,
  Shield,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AppView } from '../types/app';
import { ThemeMode } from '../utils/theme';
import { BrandLockup } from './BrandMark';

interface HeaderProps {
  activeView: AppView;
  cartCount: number;
  isLoggedIn: boolean;
  isAdmin?: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (view: AppView) => void;
  onBack?: () => void;
  onOpenCart: () => void;
  onMenuOpenChange?: (open: boolean) => void;
}

const NAV_ITEMS: { id: AppView; label: string; activeMatch: AppView[] }[] = [
  { id: 'home', label: 'Home', activeMatch: ['home'] },
  {
    id: 'products',
    label: 'Products',
    activeMatch: ['products', 'product-detail'],
  },
  { id: 'about', label: 'About Us', activeMatch: ['about'] },
  { id: 'contact', label: 'Contact Us', activeMatch: ['contact'] },
];

export function Header({
  activeView,
  cartCount,
  isLoggedIn,
  isAdmin = false,
  theme,
  onToggleTheme,
  onNavigate,
  onBack,
  onOpenCart,
  onMenuOpenChange,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    onMenuOpenChange?.(menuOpen);
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, onMenuOpenChange]);

  const isTransparent = activeView === 'home' && !scrolled && !menuOpen;

  const isAccountActive =
    activeView === 'account' ||
    activeView === 'login' ||
    activeView === 'signup';

  const handleNav = (view: AppView) => {
    setMenuOpen(false);
    onNavigate(view);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 h-[74px] transition-colors duration-200 md:h-[78px] ${
          menuOpen
            ? 'border-b border-[#303644] bg-[#05070D]'
            : isTransparent
              ? 'border-b border-transparent bg-transparent'
              : 'border-b border-[#303644] bg-[#080B12]/95'
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-5 sm:gap-6 sm:px-8 lg:px-12">
          {/* Left: Back Button (non-home) + Brand Lockup */}
          <div className="flex shrink-0 items-center gap-3">
            {activeView !== 'home' && onBack && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onBack();
                }}
                aria-label="Go back"
                title="Go back"
                className="hidden h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#303644] bg-[#10182A] px-2.5 text-[13px] font-semibold text-[#F5EFE3] transition-colors hover:border-[#F27C72] hover:text-[#F27C72] sm:inline-flex lg:px-3"
              >
                <ArrowLeft className="h-[16px] w-[16px]" strokeWidth={2} />
                <span className="hidden lg:inline">Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="shrink-0 whitespace-nowrap text-[#F5EFE3] transition-opacity hover:opacity-80"
              aria-label="BETAEVO Home"
            >
              <BrandLockup
                markClassName="h-[19px] w-auto sm:h-[21px]"
                textClassName="font-display text-[13px] font-bold tracking-[0.24em] sm:text-sm"
              />
            </button>
          </div>

          {/* Center (desktop): Home, Products, About Us, Contact Us */}
          <nav aria-label="Primary" className="hidden items-center gap-5 md:flex lg:gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive = item.activeMatch.includes(activeView);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative shrink-0 whitespace-nowrap py-1.5 text-[13px] font-semibold transition-colors ${
                    isActive
                      ? 'text-[#F5EFE3]'
                      : 'text-[#A7ABB5] hover:text-[#F5EFE3]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-[2px] origin-left bg-[#F27C72] transition-transform duration-200 ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>

          {/* Right: Theme Toggle + Login / Sign Up (public) OR Account / Shopping Bag (signed in) */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              title={
                theme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#303644] bg-[#10182A] text-[#F5EFE3] transition-colors hover:border-[#F27C72] hover:text-[#F27C72]"
            >
              {theme === 'dark' ? (
                <Sun className="h-[17px] w-[17px]" strokeWidth={1.85} />
              ) : (
                <Moon className="h-[17px] w-[17px]" strokeWidth={1.85} />
              )}
            </button>

            {!isLoggedIn ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  className={`hidden h-10 shrink-0 items-center justify-center rounded-lg border px-4 text-[13px] font-semibold transition-colors sm:inline-flex ${
                    activeView === 'login'
                      ? 'border-[#F27C72] bg-[#151C2B] text-[#F27C72]'
                      : 'border-[#303644] bg-transparent text-[#F5EFE3] hover:border-[#F5EFE3]/55 hover:bg-[#151C2B]'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('signup')}
                  className={`hidden h-10 shrink-0 items-center justify-center rounded-lg px-4 text-[13px] font-semibold transition-colors sm:inline-flex ${
                    activeView === 'signup'
                      ? 'bg-[#E56A60] text-[#080B12]'
                      : 'bg-[#F27C72] text-[#080B12] hover:bg-[#E56A60]'
                  }`}
                >
                  Sign Up
                </button>
                {cartCount > 0 && (
                  <button
                    type="button"
                    onClick={onOpenCart}
                    aria-label={`Shopping bag with ${cartCount} items`}
                    className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#303644] bg-[#10182A] text-[#F5EFE3] transition-colors hover:bg-[#151C2B]"
                  >
                    <ShoppingBag className="h-[17px] w-[17px]" strokeWidth={1.85} />
                    <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-md bg-[#F27C72] px-1 font-mono text-[10px] font-medium text-[#080B12] tabular-nums">
                      {cartCount}
                    </span>
                  </button>
                )}
              </>
            ) : (
              <>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    aria-label="Admin Portal"
                    className={`hidden h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors sm:inline-flex ${
                      activeView === 'admin'
                        ? 'border-[#F27C72] bg-[#F27C72] text-[#080B12]'
                        : 'border-[#F27C72]/45 bg-[#10182A] text-[#F27C72] hover:bg-[#F27C72]/15'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    <span>Admin</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleNav('account')}
                  aria-label="My Account"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    isAccountActive
                      ? 'border-[#F27C72] bg-[#F27C72] text-[#080B12]'
                      : 'border-[#303644] bg-[#10182A] text-[#F5EFE3] hover:bg-[#151C2B]'
                  }`}
                >
                  <User className="h-[17px] w-[17px]" strokeWidth={1.85} />
                </button>

                <button
                  type="button"
                  onClick={onOpenCart}
                  aria-label={`Shopping bag with ${cartCount} items`}
                  className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#303644] bg-[#10182A] text-[#F5EFE3] transition-colors hover:bg-[#151C2B]"
                >
                  <ShoppingBag className="h-[17px] w-[17px]" strokeWidth={1.85} />
                  {cartCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-md bg-[#F27C72] px-1 font-mono text-[10px] font-medium text-[#080B12] tabular-nums">
                      {cartCount}
                    </span>
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#303644] bg-[#10182A] text-[#F5EFE3] transition-colors hover:bg-[#151C2B] md:hidden"
            >
              {menuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.85} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.85} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile full-screen midnight overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-[#05070D] px-6 pb-10 pt-28 text-[#F5EFE3]"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div>
            <ul className="divide-y divide-[#303644] border-y border-[#303644]">
              {[
                { num: '01', label: 'Home', action: () => handleNav('home') },
                {
                  num: '02',
                  label: 'Products',
                  action: () => handleNav('products'),
                },
                {
                  num: '03',
                  label: 'About Us',
                  action: () => handleNav('about'),
                },
                {
                  num: '04',
                  label: 'Contact Us',
                  action: () => handleNav('contact'),
                },
                ...(isLoggedIn
                  ? [
                      {
                        num: '05',
                        label: 'My Account',
                        action: () => handleNav('account'),
                      },
                      {
                        num: '06',
                        label: `Shopping Bag (${cartCount})`,
                        action: () => {
                          setMenuOpen(false);
                          onOpenCart();
                        },
                      },
                      ...(isAdmin
                        ? [
                            {
                              num: '07',
                              label: 'Admin Portal',
                              action: () => handleNav('admin'),
                            },
                          ]
                        : []),
                    ]
                  : []),
              ].map((entry, idx) => (
                <li
                  key={entry.num}
                  className="menu-link-stagger"
                  style={{ animationDelay: `${idx * 45}ms` }}
                >
                  <button
                    type="button"
                    onClick={entry.action}
                    className="flex w-full items-center justify-between py-5 text-left"
                  >
                    <span className="flex items-baseline gap-5">
                      <span className="font-mono text-xs text-[#F27C72] tabular-nums">
                        {entry.num}
                      </span>
                      <span className="font-display text-3xl font-bold tracking-[-0.025em] text-[#F5EFE3]">
                        {entry.label}
                      </span>
                    </span>
                    <ArrowUpRight className="h-5 w-5 text-[#A7ABB5]" />
                  </button>
                </li>
              ))}
            </ul>

            {!isLoggedIn && (
              <div className="mt-8 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-[#F5EFE3]/35 bg-transparent text-sm font-semibold text-[#F5EFE3] transition-colors hover:bg-[#151C2B]"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('signup')}
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-[#F27C72] text-sm font-semibold text-[#080B12] transition-colors hover:bg-[#E56A60]"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between gap-4 text-xs text-[#A7ABB5]">
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 rounded-lg border border-[#303644] bg-[#10182A] px-3 py-2 text-xs font-semibold text-[#F5EFE3] transition-colors hover:border-[#F27C72]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#F27C72]" />
                  <span>Light Theme</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#F27C72]" />
                  <span>Dark Theme</span>
                </>
              )}
            </button>
            <span className="text-[#F5EFE3]/80">BETAEVO Buds</span>
          </div>
        </div>
      )}
    </>
  );
}
