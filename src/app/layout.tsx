import type { Metadata } from 'next';
import React from 'react';
import { Navbar } from '../components/Navbar';
import { AuthProvider } from '../context/AuthContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'IdeaEvidence — Startup Idea Validation Platform',
  description:
    'Move from assumptions to real-world evidence with guided AI discovery, curated validation frameworks, structured experiments, and evidence-backed decisions.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-white text-slate-900 antialiased"
      >
        <AuthProvider>
          <Navbar />
          <main>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
