import type { Metadata } from 'next';
import React from 'react';
// Fonts are bundled with the app (no runtime Google Fonts download), so they also work offline at demos.
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/fraunces/opsz.css';
import { Navbar } from '../components/Navbar';
import { AuthModal } from '../components/auth/AuthModal';
import { BottomRightFloatingStack } from '../components/layout/BottomRightFloatingStack';
import { RouteSilkBackdrop } from '../components/layout/RouteSilkBackdrop';
import { ConfirmProvider } from '../components/ui/ConfirmModal';
import { ToastProvider } from '../components/ui/ToastProvider';
import { TooltipLayer } from '../components/ui/TooltipLayer';
import { AppShellProvider } from '../context/AppShellContext';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import './globals.css';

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
    <html lang="en" data-theme="light" suppressHydrationWarning>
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
                <AppShellProvider>
                  <RouteSilkBackdrop />
                  <div className="flex min-h-screen flex-col">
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
