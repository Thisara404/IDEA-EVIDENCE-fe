import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import React from 'react';
import { Navbar } from '../components/Navbar';
import { AuthModal } from '../components/auth/AuthModal';
import { BottomRightFloatingStack } from '../components/layout/BottomRightFloatingStack';
import { RouteSilkBackdrop } from '../components/layout/RouteSilkBackdrop';
import { ConfirmProvider } from '../components/ui/ConfirmModal';
import { ToastProvider } from '../components/ui/ToastProvider';
import { AppShellProvider } from '../context/AppShellContext';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'IdeaEvidence — Startup Idea Validation Platform',
  description:
    'Move from assumptions to real-world evidence with structured validation scorecards, guided experiments, and evidence-backed decisions.',
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('idea_evidence_theme');
    document.documentElement.setAttribute('data-theme', saved === 'light' ? 'light' : 'dark');
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={inter.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen antialiased"
      >
        <ThemeProvider>
          <ToastProvider>
            <ConfirmProvider>
              <AuthProvider>
                <RouteSilkBackdrop />
                <AppShellProvider>
                  <div className="flex min-h-screen flex-col">
                    <Navbar />
                    <main className="flex-1">{children}</main>
                  </div>
                  <BottomRightFloatingStack />
                  <AuthModal />
                </AppShellProvider>
              </AuthProvider>
            </ConfirmProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
