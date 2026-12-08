import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Create Free Account',
  description:
    'Create a free IdeaEvidence account to score your idea and log real-world customer evidence.',
  alternates: {
    canonical: '/register',
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
