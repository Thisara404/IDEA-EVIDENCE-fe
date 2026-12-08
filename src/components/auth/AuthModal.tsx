'use client';

import { ArrowRight, Lock, X } from 'lucide-react';
import Script from 'next/script';
import React, { useEffect, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import loginArt from '../../img/login.jpg';
import signupArt from '../../img/signup.jpg';
import { api } from '../../lib/api';
import {
  validateEmail,
  validatePassword,
  validatePersonName,
} from '../../lib/validation';
import { BrandLogo } from '../BrandLogo';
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

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [industryBackground, setIndustryBackground] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setFieldErrors({});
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
          loginWithToken(res.accessToken, res.user, res.profile, {
            action: mode === 'signup' ? 'sign_up' : 'login',
            method: 'google',
          });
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
      shape: 'rectangular',
      // Match the English UI instead of following the browser's language.
      locale: 'en',
    });
  }, [gsiLoaded, mode, loginWithToken, showToast, onSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const nextFieldErrors: Record<string, string> = {};
    if (mode === 'signup') {
      const nameRes = validatePersonName(name);
      if (!nameRes.valid && nameRes.error) nextFieldErrors.name = nameRes.error;
    }
    const emailRes = validateEmail(email);
    if (!emailRes.valid && emailRes.error) nextFieldErrors.email = emailRes.error;

    const passRes = validatePassword(password, mode === 'signup');
    if (!passRes.valid && passRes.error) nextFieldErrors.password = passRes.error;

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await api.auth.login({ email, password });
        loginWithToken(res.accessToken, res.user, res.profile, {
          action: 'login',
          method: 'email',
        });
        showToast(`Welcome back, ${res.user.name}!`, 'verified');
      } else {
        const res = await api.auth.register({
          name,
          email,
          password,
          experienceMode: 'beginner',
          industryBackground,
        });
        loginWithToken(res.accessToken, res.user, res.profile, {
          action: 'sign_up',
          method: 'email',
        });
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
    <div className="prism-card grid w-full max-w-4xl overflow-hidden rounded-2xl md:h-[580px] md:grid-cols-12" style={{ boxShadow: 'var(--menu-shadow)' }}>
      {GOOGLE_CLIENT_ID && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={() => setGsiLoaded(true)}
        />
      )}

      {/* Left 5 cols: Bespoke Sign In / Sign Up artwork panel */}
      <div
        className="relative hidden h-full flex-col justify-between overflow-hidden p-6 md:col-span-5 md:flex"
        style={{ backgroundColor: '#090A0F' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artworkSrc}
          width={840}
          height={840}
          decoding="async"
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

        <div className="relative z-10">
          <BrandLogo size="md" variant="dark" className="text-white" />
        </div>

        <div className="relative z-10 space-y-2">
          <span className="inline-block rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-200 backdrop-blur-md">
            {mode === 'signup' ? 'Start Free Workspace' : 'Welcome Back'}
          </span>
          <h3 className="font-display text-[26px] font-medium leading-[1.15] text-white">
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
                className="rounded-lg p-1.5 text-mut transition hover:bg-[var(--bg-subtle)] hover:text-pri"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-3.5">
            <h2 className="text-lg font-semibold tracking-tight text-pri sm:text-xl">
              {mode === 'signup'
                ? 'Create your account'
                : 'Sign in to IdeaEvidence'}
            </h2>
            {reason ? (
              <div className="pill-brand mt-1.5 inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-[12.5px] font-semibold">
                <Lock className="h-3 w-3 shrink-0" />
                <span>{reason}</span>
              </div>
            ) : (
              <p className="mt-1 text-xs text-sec">
                {mode === 'signup'
                  ? 'Free IdeaEvidence Framework scorecard and AI validation coach.'
                  : 'Continue validating your startup ideas with real-world proof.'}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-center py-2">
          {/* Mobile compact brand banner (zero image network cost on cellular) */}
          <div
            className="relative mb-3 flex h-20 items-center justify-between overflow-hidden rounded-2xl border border-def px-4 md:hidden"
            style={{
              background:
                'radial-gradient(120% 140% at 0% 0%, rgba(99,102,241,0.32) 0%, rgba(16,185,129,0.16) 52%, #090A0F 100%)',
            }}
          >
            <BrandLogo size="sm" variant="dark" className="text-white" />
            <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
              {mode === 'signup' ? 'Free Scorecard' : 'Welcome Back'}
            </span>
          </div>

          {error && (
            <div className="pill-risk mb-3 rounded-xl p-2.5 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Google Sign-In (GIS). Shown only when a client id is configured: the server
              accepts nothing but a Google-signed ID token. */}
          {GOOGLE_CLIENT_ID && (
            <>
              <div className="flex flex-col items-center">
                <div
                  ref={googleBtnRef}
                  className="flex min-h-[42px] w-full items-center justify-center"
                />
              </div>

              <div className="my-3 flex items-center gap-3 text-[12.5px] text-mut">
                <div className="h-px flex-1 bg-[var(--border-default)]" />
                <span>or use email</span>
                <div className="h-px flex-1 bg-[var(--border-default)]" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
            {mode === 'signup' && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-sec">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => ({ ...prev, name: '' }));
                      }
                    }}
                    placeholder="Alex Founder"
                    className="input-field w-full rounded-xl px-3 py-2 text-sm"
                  />
                  {fieldErrors.name && (
                    <p className="mt-1 text-[11.5px] font-medium" style={{ color: 'var(--risk-fg)' }}>
                      {fieldErrors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-sec">
                    Business / Domain (Optional)
                  </label>
                  <input
                    type="text"
                    value={industryBackground}
                    onChange={(e) => setIndustryBackground(e.target.value)}
                    placeholder="e.g., Bakery, Retail, SaaS"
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
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }
                }}
                placeholder="you@example.com"
                className="input-field w-full rounded-xl px-3.5 py-2 text-sm"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-[11.5px] font-medium" style={{ color: 'var(--risk-fg)' }}>
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Password *
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }
                }}
                placeholder={
                  mode === 'signup' ? 'At least 6 characters' : '••••••••'
                }
                className="input-field w-full rounded-xl px-3.5 py-2 text-sm"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-[11.5px] font-medium" style={{ color: 'var(--risk-fg)' }}>
                  {fieldErrors.password}
                </p>
              )}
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

        <p className="pt-2 text-center text-[12.5px] text-mut">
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
        className="fixed inset-0 bg-black/70"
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
