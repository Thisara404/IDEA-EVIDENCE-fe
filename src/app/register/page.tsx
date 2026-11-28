'use client';

import { FlaskConical, GraduationCap, Sliders } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api, ExperienceMode } from '../../lib/api';

export default function RegisterPage() {
  const { loginWithToken } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [experienceMode, setExperienceMode] = useState<ExperienceMode>('beginner');
  const [industryBackground, setIndustryBackground] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.auth.register({
        name,
        email,
        password,
        experienceMode,
        industryBackground,
      });
      loginWithToken(res.accessToken, res.user, res.profile);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-xl flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <FlaskConical className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Create your Founder Validation Account
            </h1>
            <p className="text-xs text-slate-500">
              Choose your preferred guidance depth—you can switch modes anytime (FR-002)
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Your Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@startup.io"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Background / Domain (Optional)
              </label>
              <input
                type="text"
                value={industryBackground}
                onChange={(e) => setIndustryBackground(e.target.value)}
                placeholder="e.g., Software engineering, Retail, Student"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Section 4.1: Select Beginner or Advanced mode */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Select Your Validation Experience Mode (FR-002)
            </label>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setExperienceMode('beginner')}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                  experienceMode === 'beginner'
                    ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <GraduationCap className="h-4 w-4 text-indigo-600" />
                  <span className="text-sm">Beginner Guided Mode</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Step-by-step validation coach with plain-English questions, examples,
                  and practical tasks. No startup jargon required.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setExperienceMode('advanced')}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                  experienceMode === 'advanced'
                    ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <Sliders className="h-4 w-4 text-indigo-600" />
                  <span className="text-sm">Advanced Founder Mode</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Full sidebar access, structured DFV hypothesis matrix, configurable
                  metrics, provenance filters, and audit history.
                </p>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Creating workspace...' : 'Create Account & Start Validating'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
