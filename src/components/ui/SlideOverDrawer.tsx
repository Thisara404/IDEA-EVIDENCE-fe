'use client';

import { X } from 'lucide-react';
import React, { useEffect } from 'react';

interface SlideOverDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function SlideOverDrawer({
  open,
  onClose,
  title,
  subtitle,
  headerRight,
  children,
  maxWidthClass = 'max-w-lg',
}: SlideOverDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm sm:p-3"
      onClick={onClose}
    >
      <div
        className={`prism-card animate-in flex h-full w-full flex-col overflow-hidden sm:rounded-3xl ${maxWidthClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-def px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-pri">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-mut">{subtitle}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {headerRight}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-xl p-1.5 text-mut transition hover:text-pri"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
