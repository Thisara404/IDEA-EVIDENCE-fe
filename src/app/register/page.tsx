'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect } from 'react';
import { AuthCard } from '../../components/auth/AuthModal';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [user, loading, router]);

  return (
    <div className="mx-auto flex min-h-[84vh] max-w-5xl items-center justify-center px-4 py-10">
      <AuthCard
        initialMode="signup"
        onSuccess={() => router.push('/dashboard')}
      />
    </div>
  );
}
