import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Home',
  robots: { index: false, follow: false },
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
