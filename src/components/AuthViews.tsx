import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  ShoppingBag,
  User,
} from 'lucide-react';
import { authService } from '../services/authService';
import { AppView, UserProfile } from '../types/app';
import { BrandMark } from './BrandMark';

interface AuthViewsProps {
  mode: 'login' | 'signup' | 'account';
  currentUser: UserProfile | null;
  cartCount: number;
  onNavigate: (view: AppView) => void;
  onAuthSuccess?: () => void;
  onSignOut: () => void;
}

function GoogleMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
      />
    </svg>
  );
}

export function AuthViews({
  mode,
  currentUser,
  cartCount,
  onNavigate,
  onAuthSuccess,
  onSignOut,
}: AuthViewsProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const resetMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your name.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setBusy(true);
      try {
        const res = await authService.signUpWithEmail(
          fullName.trim(),
          email.trim(),
          password,
        );
        if (!res.ok) {
          setError(res.message);
        } else {
          if (onAuthSuccess) {
            onAuthSuccess();
          } else {
            onNavigate('home');
          }
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setBusy(true);
    try {
      const res = await authService.signInWithEmail(email.trim(), password);
      if (!res.ok) {
        setError(res.message);
      } else {
        if (onAuthSuccess) {
          onAuthSuccess();
        } else {
          onNavigate('home');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    resetMessages();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter your email address first to send a password reset link.');
      return;
    }

    setBusy(true);
    try {
      const res = await authService.requestPasswordReset(email.trim());
      if (res.ok) {
        setSuccess(res.message);
      } else {
        setError(res.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    setBusy(true);
    try {
      const res = await authService.signInWithGoogle();
      if (!res.ok) {
        setError(res.message);
      } else {
        if (onAuthSuccess) {
          onAuthSuccess();
        } else {
          onNavigate('home');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'account' && currentUser) {
    return (
      <section className="min-h-[85svh] bg-[#080B12] pb-24 pt-32 text-[#F5EFE3] sm:pt-40">
        <div className="mx-auto max-w-2xl px-5 sm:px-8">
          <div className="rounded-2xl border border-[#303644] bg-[#151C2B] p-8 sm:p-10">
            <div className="flex items-center gap-4">
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.fullName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-xl border border-[#303644] object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#303644] bg-[#080B12] text-[#F27C72]">
                  <User className="h-6 w-6" />
                </div>
              )}
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F27C72]">
                  My Account
                </p>
                <h1 className="font-display mt-0.5 text-2xl font-bold text-[#F5EFE3]">
                  {currentUser.fullName}
                </h1>
              </div>
            </div>

            <dl className="mt-8 divide-y divide-[#303644] border-y border-[#303644] text-sm">
              <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-center">
                <dt className="text-[#A7ABB5]">Email</dt>
                <dd className="font-medium text-[#F5EFE3]">
                  {currentUser.email}
                </dd>
              </div>
              <div className="flex items-center justify-between py-4">
                <dt className="text-[#A7ABB5]">Items in local bag</dt>
                <dd className="font-mono text-[#F5EFE3] tabular-nums">
                  {cartCount}
                </dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('checkout')}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F27C72] px-6 text-sm font-semibold text-[#080B12] transition-colors hover:bg-[#E56A60]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Go to Checkout</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#303644] bg-[#080B12] px-5 text-sm font-semibold text-[#F5EFE3] transition-colors hover:border-[#F27C72] hover:text-[#F27C72]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const isSignUp = mode === 'signup';

  return (
    <section className="min-h-[85svh] bg-[#080B12] pb-24 pt-32 text-[#F5EFE3] sm:pt-40">
      <div className="mx-auto max-w-md px-5 sm:px-6">
        <div className="rounded-2xl border border-[#303644] bg-[#151C2B] p-7 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <BrandMark className="h-9 w-auto text-[#F5EFE3]" />
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#F27C72]">
              BETAEVO Account
            </p>
            <h1 className="font-display font-display-tracking mt-2 text-2xl font-extrabold text-[#F5EFE3] sm:text-3xl">
              {isSignUp ? 'Create Account' : 'Login'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#A7ABB5]">
              {isSignUp
                ? 'Create your BETAEVO account to access your personalized experience.'
                : 'Sign in to enter your authenticated BETAEVO homepage.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
            {isSignUp && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#A7ABB5]"
                >
                  Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-2 h-11 w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#A7ABB5]"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-2 h-11 w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#A7ABB5]"
                >
                  Password
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    disabled={busy}
                    className="text-xs font-medium text-[#F27C72] transition-opacity hover:underline disabled:opacity-60"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignUp ? 'Minimum 6 characters' : '••••••••'}
                className="mt-2 h-11 w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
              />
            </div>

            {isSignUp && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#A7ABB5]"
                >
                  Confirm Password
                </label>
                <input
                  id="auth-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="mt-2 h-11 w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 text-sm text-[#F5EFE3] placeholder:text-[#A7ABB5]/55 focus:border-[#F27C72] focus:outline-none"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#F27C72]/50 bg-[#080B12] px-4 py-3 text-xs leading-relaxed text-[#F27C72]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#303644] bg-[#10182A] px-4 py-3 text-xs leading-relaxed text-[#F5EFE3]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F27C72]" />
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F27C72] px-6 text-sm font-semibold text-[#080B12] transition-colors hover:bg-[#E56A60] disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Please wait...</span>
                </>
              ) : isSignUp ? (
                'Create Account'
              ) : (
                'Login'
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.14em] text-[#A7ABB5]">
            <span className="h-px flex-1 bg-[#303644]" aria-hidden="true" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#303644]" aria-hidden="true" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[#F5EFE3]/30 bg-transparent px-5 text-sm font-semibold text-[#F5EFE3] transition-colors hover:border-[#F5EFE3] hover:bg-[#10182A] disabled:opacity-60"
          >
            <GoogleMark />
            <span>Continue with Google</span>
          </button>

          <p className="mt-6 text-center text-xs text-[#A7ABB5]">
            {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
            <button
              type="button"
              onClick={() => {
                resetMessages();
                onNavigate(isSignUp ? 'login' : 'signup');
              }}
              className="font-semibold text-[#F27C72] hover:underline"
            >
              {isSignUp ? 'Login' : 'Sign Up'}
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
