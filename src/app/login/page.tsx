'use client';

import { ArrowRight, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';

export default function LoginPage() {
  const { loginWithToken } = useAuth();
  const router = useRouter();

  const [googleEmail, setGoogleEmail] = useState('founder@gmail.com');
  const [googleName, setGoogleName] = useState('Alex Founder');
  const [showGoogleChooser, setShowGoogleChooser] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleContinue = async (e?: React.FormEvent) => {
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
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Google Sign-In failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.auth.login({ email, password });
      loginWithToken(res.accessToken, res.user, res.profile);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
            IE
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Turn your idea into a validated business
          </h1>
          <p className="mt-1.5 text-xs text-slate-500">
            Sign in with Google to start your free AI-guided validation journey
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Primary Entry: Google OAuth First */}
        <div className="mt-7 space-y-3">
          {!showGoogleChooser ? (
            <button
              type="button"
              onClick={() => setShowGoogleChooser(true)}
              className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-xs transition hover:bg-slate-50"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.74-.06-1.47-.19-2.18H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.06Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.17-4.23 1.17-3.26 0-6.02-2.2-7-5.16H1.01v3.14C3.03 21.14 7.21 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5 14c-.25-.74-.39-1.53-.39-2.35 0-.82.14-1.61.39-2.35V6.16H1.01C.37 7.44 0 8.88 0 10.4c0 1.52.37 2.96 1.01 4.24L5 14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.5-3.5C18.07 1.14 15.3 0 12 0 7.21 0 3.03 2.86 1.01 6.86L5 10c.98-2.96 3.74-5.25 7-5.25Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          ) : (
            <form
              onSubmit={handleGoogleContinue}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Google OAuth Account
                </span>
                <span className="text-[11px] text-slate-400">One-Click OAuth</span>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  Google Email
                </label>
                <input
                  type="email"
                  required
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <span>
                  {submitting ? 'Authenticating...' : 'Sign in with Google'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
        </div>

        {/* Optional Email Fallback */}
        <div className="mt-6 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setShowEmailForm(!showEmailForm)}
            className="flex w-full items-center justify-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-700"
          >
            <span>Or use email & password</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {showEmailForm && (
            <form onSubmit={handleEmailLogin} className="mt-4 space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Sign In
              </button>
              <p className="text-center text-[11px] text-slate-500">
                Need an email account?{' '}
                <Link href="/register" className="font-semibold text-slate-900 underline">
                  Register here
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
