import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'AI Validation Coach',
  robots: { index: false, follow: false },
};

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
