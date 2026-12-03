'use client';

import { ArrowRight, ChevronDown, Lock, X } from 'lucide-react';
import Script from 'next/script';
import React, { useEffect, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import loginArt from '../../img/login.png';
import signupArt from '../../img/signup.png';
import { api } from '../../lib/api';
import { PrismLogo } from '../ui/PrismLogo';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useToast } from '../ui/ToastProvider';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, any>,
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';

interface AuthCardProps {
  initialMode?: 'login' | 'signup';
  reason?: string;
  onSuccess?: () => void;
  onClose?: () => void;
}

export function AuthCard({
  initialMode = 'login',
  reason,
  onSuccess,
  onClose,
}: AuthCardProps) {
  const { loginWithToken } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [gsiLoaded, setGsiLoaded] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const [showGoogleChooser, setShowGoogleChooser] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('founder@gmail.com');
  const [googleName, setGoogleName] = useState('Alex Founder');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [industryBackground, setIndustryBackground] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const ready =
      gsiLoaded ||
      (typeof window !== 'undefined' && Boolean(window.google?.accounts?.id));
    if (!ready || !googleBtnRef.current || !window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async (response: { credential: string }) => {
        setError('');
        setSubmitting(true);
        try {
          const res = await api.auth.googleLogin({
            idToken: response.credential,
          });
          loginWithToken(res.accessToken, res.user, res.profile);
          showToast(`Welcome back, ${res.user.name}!`, 'verified');
          onSuccess?.();
        } catch (err: any) {
          setError(err.message || 'Google Sign-In failed');
        } finally {
          setSubmitting(false);
        }
      },
    });

    googleBtnRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(googleBtnRef.current, {
      theme: 'outline',
      size: 'large',
      width: '320',
      text: mode === 'signup' ? 'signup_with' : 'continue_with',
      shape: 'pill',
    });
  }, [gsiLoaded, mode, loginWithToken, showToast, onSuccess]);

  const handleDemoGoogleContinue = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.auth.googleLogin({
        email: googleEmail,
        name: googleName,
        googleId: `google_${googleEmail}`,
      });
      loginWithToken(res.accessToken, res.user, res.profile);
      showToast(`Signed in as ${res.user.name}`, 'verified');
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || 'Google Sign-In failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await api.auth.login({ email, password });
        loginWithToken(res.accessToken, res.user, res.profile);
        showToast(`Welcome back, ${res.user.name}!`, 'verified');
      } else {
        const res = await api.auth.register({
          name,
          email,
          password,
          experienceMode: 'beginner',
          industryBackground,
        });
        loginWithToken(res.accessToken, res.user, res.profile);
        showToast(`Account created — welcome, ${res.user.name}!`, 'verified');
      }
      onSuccess?.();
    } catch (err: any) {
      setError(
        err.message ||
          (mode === 'login' ? 'Sign in failed' : 'Registration failed'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const artworkSrc = mode === 'signup' ? signupArt.src : loginArt.src;

  return (
    <div className="prism-card animate-in grid w-full max-w-4xl overflow-hidden rounded-3xl shadow-2xl md:h-[580px] md:grid-cols-12">
      {GOOGLE_CLIENT_ID && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={() => setGsiLoaded(true)}
        />
      )}

      {/* Left 5 cols: Bespoke Obsidian Prism Artwork */}
      <div
        className="relative hidden h-full flex-col justify-between overflow-hidden p-6 md:col-span-5 md:flex"
        style={{ backgroundColor: '#090A0F' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artworkSrc}
          alt={
            mode === 'signup'
              ? 'IdeaEvidence Create Account Artwork'
              : 'IdeaEvidence Sign In Artwork'
          }
          className="absolute inset-0 h-full w-full object-cover opacity-95 transition-opacity duration-300"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(9,10,15,0.42) 0%, rgba(9,10,15,0.12) 45%, rgba(9,10,15,0.88) 100%)',
          }}
        />

        <div className="relative z-10 flex items-center gap-2.5">
          <span className="btn-brand flex h-8 w-8 items-center justify-center rounded-xl">
            <PrismLogo size={16} />
          </span>
          <span className="text-sm font-bold tracking-tight text-white">
            IdeaEvidence
          </span>
        </div>

        <div className="relative z-10 space-y-2">
          <span className="inline-block rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-200 backdrop-blur-md">
            {mode === 'signup' ? 'Start Free Workspace' : 'Welcome Back'}
          </span>
          <h3 className="text-lg font-bold leading-snug text-white">
            {mode === 'signup'
              ? 'Build evidence-backed conviction from day one.'
              : 'Turn raw assumptions into verified customer proof.'}
          </h3>
          <p className="text-xs leading-relaxed text-slate-300">
            Score readiness out of 100%, map high-risk assumptions, and log real-world signals.
          </p>
        </div>
      </div>

      {/* Right 7 cols: Sign In / Sign Up Interactive Form (fixed matching height) */}
      <div className="flex h-full flex-col justify-between overflow-y-auto p-6 sm:p-7 md:col-span-7">
        <div>
          <div className="flex items-center justify-between gap-3">
            <SegmentedControl
              value={mode}
              onChange={(v) => {
                setMode(v as 'login' | 'signup');
                setError('');
              }}
              options={[
                { value: 'login', label: 'Sign In' },
                { value: 'signup', label: 'Sign Up' },
              ]}
            />

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close authentication modal"
                className="rounded-lg p-1.5 text-mut transition hover:bg-white/10 hover:text-pri"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-3.5">
            <h2 className="text-lg font-bold tracking-tight text-pri sm:text-xl">
              {mode === 'signup'
                ? 'Create your Founder Account'
                : 'Sign in to IdeaEvidence'}
            </h2>
            {reason ? (
              <div className="pill-brand mt-1.5 inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-[11px] font-semibold">
                <Lock className="h-3 w-3 shrink-0" />
                <span>{reason}</span>
              </div>
            ) : (
              <p className="mt-1 text-xs text-sec">
                {mode === 'signup'
                  ? 'Free 100% validation scorecard & AI discovery coach.'
                  : 'Continue validating your startup ideas with real-world proof.'}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-center py-2">
          {/* Mobile compact artwork strip */}
          <div
            className="relative mb-3 h-24 overflow-hidden rounded-2xl border border-def md:hidden"
            style={{ backgroundColor: '#090A0F' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artworkSrc}
              alt="IdeaEvidence Prism Visual"
              className="h-full w-full object-cover"
            />
          </div>

          {error && (
            <div className="pill-risk mb-3 rounded-xl p-2.5 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Google OAuth Sign-In */}
          <div>
            {GOOGLE_CLIENT_ID ? (
              <div className="flex flex-col items-center">
                <div
                  ref={googleBtnRef}
                  className="flex min-h-[42px] w-full items-center justify-center"
                />
              </div>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowGoogleChooser((prev) => !prev)}
                className="btn-ghost flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Continue with Google</span>
                <ChevronDown className="h-3.5 w-3.5 text-mut" />
              </button>
            )}

            {!GOOGLE_CLIENT_ID && showGoogleChooser && (
              <form
                onSubmit={handleDemoGoogleContinue}
                className="subtle-bg animate-in mt-2 space-y-2 rounded-2xl border border-def p-3"
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={googleName}
                    onChange={(e) => setGoogleName(e.target.value)}
                    placeholder="Full name"
                    className="input-field w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                  <input
                    type="email"
                    required
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    placeholder="founder@gmail.com"
                    className="input-field w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-brand w-full rounded-xl py-1.5 text-xs font-semibold"
                >
                  {submitting ? 'Signing in...' : 'Sign in as Google Account'}
                </button>
              </form>
            )}
          </div>

          <div className="my-3 flex items-center gap-3 text-[11px] text-mut">
            <div className="h-px flex-1 bg-[var(--border-default)]" />
            <span>or use email</span>
            <div className="h-px flex-1 bg-[var(--border-default)]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            {mode === 'signup' && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-sec">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Founder"
                    className="input-field w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-sec">
                    Domain (Optional)
                  </label>
                  <input
                    type="text"
                    value={industryBackground}
                    onChange={(e) => setIndustryBackground(e.target.value)}
                    placeholder="e.g., B2B SaaS"
                    className="input-field w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="founder@startup.io"
                className="input-field w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={mode === 'signup' ? 6 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'signup' ? 'At least 6 characters' : '••••••••'
                }
                className="input-field w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-brand mt-1 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold disabled:opacity-60"
            >
              <span>
                {submitting
                  ? mode === 'signup'
                    ? 'Creating account...'
                    : 'Signing in...'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Sign In'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        <p className="pt-2 text-center text-[11px] text-mut">
          {mode === 'login' ? (
            <>
              New to IdeaEvidence?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className="font-semibold underline hover:text-pri"
              >
                Create a free account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className="font-semibold underline hover:text-pri"
              >
                Sign in instead
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export function AuthModal() {
  const { authModalMode, authModalReason, closeAuthModal } = useAppShell();

  useEffect(() => {
    if (!authModalMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalMode, closeAuthModal]);

  if (!authModalMode) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-md"
        onClick={closeAuthModal}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={authModalMode === 'signup' ? 'Sign Up' : 'Sign In'}
        className="relative z-10 max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-3xl"
      >
        <AuthCard
          initialMode={authModalMode}
          reason={authModalReason}
          onSuccess={closeAuthModal}
          onClose={closeAuthModal}
        />
      </div>
    </div>
  );
}
