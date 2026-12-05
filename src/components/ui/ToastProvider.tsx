'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';

export type ToastTone = 'brand' | 'verified' | 'unverified' | 'risk';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

// Solid ink toast with a small status dot, so it stays readable over any content.
const TONE_DOT: Record<ToastTone, string> = {
  brand: 'var(--brand-start)',
  verified: 'var(--verified-solid)',
  unverified: 'var(--unverified-solid)',
  risk: 'var(--risk-solid)',
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, tone: ToastTone = 'brand') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 px-4"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto animate-in flex max-w-md items-center gap-2.5 rounded-full px-4 py-2.5 text-[13.5px] font-medium shadow-xl"
            style={{ backgroundColor: 'var(--ink)', color: 'var(--on-ink)' }}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: TONE_DOT[t.tone] }}
            />
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}
