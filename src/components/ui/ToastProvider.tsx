'use client';

import { X } from 'lucide-react';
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

const TONE_ACCENT: Record<ToastTone, { dot: string; border: string }> = {
  brand: { dot: 'var(--brand-solid)', border: 'var(--brand-soft-bd)' },
  verified: { dot: 'var(--verified-solid)', border: 'var(--verified-bd)' },
  unverified: { dot: 'var(--unverified-solid)', border: 'var(--unverified-bd)' },
  risk: { dot: 'var(--risk-solid)', border: 'var(--risk-bd)' },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, tone: ToastTone = 'brand') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed left-1/2 top-[74px] z-[120] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col items-center gap-2 sm:left-auto sm:right-5 sm:w-auto sm:translate-x-0 sm:items-end"
      >
        {toasts.map((t) => {
          const accent = TONE_ACCENT[t.tone];
          return (
            <div
              key={t.id}
              role="status"
              className="prism-select-menu animate-in pointer-events-auto flex w-full items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13px] font-medium text-pri sm:w-auto"
              style={{ borderColor: accent.border }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: accent.dot }}
                />
                <span className="leading-snug">{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded-lg p-1 text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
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
