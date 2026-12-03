'use client';

import { usePathname } from 'next/navigation';
import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { SilkFabricBackground } from '../SilkFabricBackground';

export function RouteSilkBackdrop() {
  const pathname = usePathname();
  const { user } = useAuth();

  const isAuthPage = pathname === '/login' || pathname === '/register';
  const isSignedOutLanding =
    !user && (pathname === '/' || pathname === '/dashboard');

  const variant = isAuthPage || isSignedOutLanding ? 'hero' : 'workspace';

  return <SilkFabricBackground variant={variant} />;
}
