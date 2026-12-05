import type { Metadata } from 'next';
import React from 'react';
// Fonts are bundled with the app (no runtime Google Fonts download), so they also work offline at demos.
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/fraunces/opsz.css';
import { Navbar } from '../components/Navbar';
import { AuthModal } from '../components/auth/AuthModal';
import { BottomRightFloatingStack } from '../components/layout/BottomRightFloatingStack';
import { ConfirmProvider } from '../components/ui/ConfirmModal';
import { ToastProvider } from '../components/ui/ToastProvider';
import { TooltipLayer } from '../components/ui/TooltipLayer';
import { AppShellProvider } from '../context/AppShellContext';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'IdeaEvidence — Validate your startup idea with real evidence',
  description:
    'Tell your idea to an AI coach, get an honest CLARITY-X score, and turn assumptions into experiments and real-world evidence before you build.',
};

// Light is the default; a saved preference ("dark" or "light") always wins.
const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('idea_evidence_theme');
    document.documentElement.setAttribute('data-theme', saved === 'dark' ? 'dark' : 'light');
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
