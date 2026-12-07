import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import React from 'react';
import { Navbar } from '../components/Navbar';
import { LazyAuthModal } from '../components/auth/LazyAuthModal';
import { BottomRightFloatingStack } from '../components/layout/BottomRightFloatingStack';
import { RouteSilkBackdrop } from '../components/layout/RouteSilkBackdrop';
import { ConfirmProvider } from '../components/ui/ConfirmModal';
import { ToastProvider } from '../components/ui/ToastProvider';
import { TooltipLayer } from '../components/ui/TooltipLayer';
import { AppShellProvider } from '../context/AppShellContext';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import './globals.css';

// Self-hosted Latin variable subsets with automatic <link rel="preload"> and fallback metric overrides (CLS = 0, offline-safe).
const instrumentSans = localFont({
  src: '../../node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2',
  variable: '--font-sans-loaded',
  display: 'swap',
  weight: '400 700',
  preload: true,
  adjustFontFallback: 'Arial',
});

const fraunces = localFont({
  src: '../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2',
  variable: '--font-display-loaded',
  display: 'swap',
  weight: '100 900',
  preload: true,
  adjustFontFallback: 'Times New Roman',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export const metadata: Metadata = {
  applicationName: 'IdeaEvidence',
  title: 'IdeaEvidence | Validate your startup idea with real evidence',
  description:
    'Tell your idea to an AI coach, get an honest validation score, and turn assumptions into experiments and real-world evidence before you build.',
  openGraph: {
    title: 'IdeaEvidence | Validate your startup idea with real evidence',
    description:
      'Tell your idea to an AI coach, get an honest validation score, and turn assumptions into experiments and real-world evidence before you build.',
    siteName: 'IdeaEvidence',
    type: 'website',
  },
};

// Respect saved preference ('dark' | 'light'); otherwise default to the user's OS/device preference.
const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('idea_evidence_theme');
    var theme = saved === 'dark' || saved === 'light'
      ? saved
      : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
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
      data-theme="light"
      suppressHydrationWarning
      className={`${instrumentSans.variable} ${fraunces.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-[100dvh] antialiased"
      >
        <ThemeProvider>
          <ToastProvider>
            <ConfirmProvider>
              <AuthProvider>
                <AppShellProvider>
                  <RouteSilkBackdrop />
                  <div className="flex min-h-[100dvh] flex-col">
                    <Navbar />
                    <main className="flex-1">{children}</main>
                  </div>
                  <BottomRightFloatingStack />
                  <LazyAuthModal />
                  <TooltipLayer />
                </AppShellProvider>
              </AuthProvider>
            </ConfirmProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
