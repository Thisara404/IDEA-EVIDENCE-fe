import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Validation Workspace',
  robots: { index: false, follow: false },
};

export default function ProjectsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
