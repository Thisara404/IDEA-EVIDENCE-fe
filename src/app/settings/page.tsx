'use client';

import { ArrowLeft } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';

const SettingsTab = dynamic(
  () =>
    import('../../components/project/SettingsTab').then((m) => m.SettingsTab),
  {
    loading: () => (
      <div className="space-y-4">
        <div className="skeleton h-32 rounded-2xl border border-def" />
        <div className="skeleton h-56 rounded-2xl border border-def" />
      </div>
    ),
  },
);

function SettingsContent() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  const rawSection = searchParams.get('section');
  const initialSection: 'profile' | 'archived' | 'appearance' =
    rawSection === 'archived'
      ? 'archived'
      : rawSection === 'appearance'
        ? 'appearance'
        : 'profile';

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-def pb-4">
        <div>
          <Link
            href="/dashboard"
            className="mb-1 inline-flex items-center gap-1.5 text-xs font-medium text-mut transition hover:text-pri"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <h1 className="text-lg font-semibold tracking-tight text-pri sm:text-xl">
            Profile, Archived Workspaces &amp; Settings
          </h1>
        </div>
      </div>

      {loading || !user ? (
        <div className="space-y-4">
          <div className="skeleton h-32 rounded-2xl border border-def" />
          <div className="skeleton h-56 rounded-2xl border border-def" />
        </div>
      ) : (
        <SettingsTab initialSection={initialSection} />
      )}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
          <h1 className="text-lg font-semibold tracking-tight text-pri sm:text-xl">
            Profile, Archived Workspaces &amp; Settings
          </h1>
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
