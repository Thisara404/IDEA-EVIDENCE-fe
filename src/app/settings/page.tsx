'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect } from 'react';
import { SettingsTab } from '../../components/project/SettingsTab';
import { WorkspaceSkeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../context/AuthContext';

function SettingsContent() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return <WorkspaceSkeleton />;
  }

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
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="text-lg font-semibold tracking-tight text-pri sm:text-xl">
            Profile, Archived Workspaces &amp; Settings
          </h1>
        </div>
      </div>

      <SettingsTab initialSection={initialSection} />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
