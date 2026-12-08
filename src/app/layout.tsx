import type { Metadata, Viewport } from 'next';
import React from 'react';
// Fonts are bundled with the app (no runtime Google Fonts download), so they also work offline at demos.
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/fraunces/opsz.css';
import { Navbar } from '../components/Navbar';
import { GoogleAnalytics } from '../components/analytics/GoogleAnalytics';
import { AuthModal } from '../components/auth/AuthModal';
import { BottomRightFloatingStack } from '../components/layout/BottomRightFloatingStack';
import { RouteSilkBackdrop } from '../components/layout/RouteSilkBackdrop';
import { ConfirmProvider } from '../components/ui/ConfirmModal';
import { ToastProvider } from '../components/ui/ToastProvider';
import { TooltipLayer } from '../components/ui/TooltipLayer';
import { AppShellProvider } from '../context/AppShellContext';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import {
  buildJsonLd,
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_URL,
} from '../lib/seo';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F7FC' },
    { media: '(prefers-color-scheme: dark)', color: '#111110' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: 'business',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: DEFAULT_TITLE,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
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
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-[100dvh] antialiased"
      >
        <GoogleAnalytics />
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
                  <AuthModal />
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
