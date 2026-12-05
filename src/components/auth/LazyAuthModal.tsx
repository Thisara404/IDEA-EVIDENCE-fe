'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import { useAppShell } from '../../context/AppShellContext';

const AuthModal = dynamic(
  () => import('./AuthModal').then((m) => m.AuthModal),
  { ssr: false },
);

export function LazyAuthModal() {
  const { authModalMode } = useAppShell();
  if (!authModalMode) return null;
  return <AuthModal />;
}
