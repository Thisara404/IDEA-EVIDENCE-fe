import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Idea Assessment',
  robots: { index: false, follow: false },
};

export default function AssessmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
