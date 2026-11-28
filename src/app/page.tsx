'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [ideaInput, setIdeaInput] = useState('');

  const handleStartFromPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined' && ideaInput.trim()) {
      sessionStorage.setItem('pending_idea_prompt', ideaInput.trim());
    }
    if (user) {
      router.push('/dashboard');
    } else {
      router.push('/login');
    }
  };

  return (
    <div className="mx-auto flex min-h-[84vh] max-w-4xl flex-col items-center justify-center px-4 py-12 text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-medium text-slate-600">
        <span>Free Evidence-Based Startup Validation Platform</span>
      </div>

      <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
        Turn your idea into a business
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-base text-slate-500">
        Describe what you want to build. Our AI validation coach will ask a few
        quick adaptive questions and build your step-by-step validation roadmap.
      </p>

      {/* Lovable-Style Minimalist AI Prompt Box */}
      <form
        onSubmit={handleStartFromPrompt}
        className="mt-8 w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-3 shadow-lg transition focus-within:border-slate-400"
      >
        <textarea
          rows={3}
          value={ideaInput}
          onChange={(e) => setIdeaInput(e.target.value)}
          placeholder="Describe your idea in plain words... (e.g., An app that helps freelancers automate client invoicing and follow-ups)"
          className="w-full resize-none rounded-2xl px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-2 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              'Freelancer client & invoicing tool',
              'Healthy office lunch delivery',
              'Local tutor marketplace',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setIdeaInput(sample)}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200"
              >
                {sample}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <span>Get started</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>

      <div className="mt-6 flex items-center gap-4 text-xs text-slate-500">
        <Link href={user ? '/dashboard' : '/login'} className="hover:text-slate-900 underline">
          {user ? 'Go to my workspace' : 'I already have an account'}
        </Link>
        <span>·</span>
        <span>100% Free MVP · Evidence over AI opinion</span>
      </div>
    </div>
  );
}
