'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type PrismTheme = 'dark' | 'light';
export type ThemePreference = 'system' | 'dark' | 'light';

interface ThemeContextValue {
  theme: PrismTheme;
  preference: ThemePreference;
  setTheme: (theme: PrismTheme) => void;
  setPreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = 'idea_evidence_theme';

function getSystemTheme(): PrismTheme {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [theme, setThemeState] = useState<PrismTheme>('light');

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      saved = null;
    }

    const pref: ThemePreference =
      saved === 'dark' || saved === 'light' ? saved : 'system';
    const resolved: PrismTheme = pref === 'system' ? getSystemTheme() : pref;

    setPreferenceState(pref);
    setThemeState(resolved);
    document.documentElement.setAttribute('data-theme', resolved);
  }, []);

  // Follow device theme changes in real time while set to 'system' default.
  useEffect(() => {
    if (preference !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const applySystem = () => {
      const next: PrismTheme = mq.matches ? 'dark' : 'light';
      setThemeState(next);
      document.documentElement.setAttribute('data-theme', next);
    };
    applySystem();
    if (mq.addEventListener) {
      mq.addEventListener('change', applySystem);
      return () => mq.removeEventListener('change', applySystem);
    }
    mq.addListener(applySystem);
    return () => mq.removeListener(applySystem);
  }, [preference]);

  const setPreference = (nextPref: ThemePreference) => {
    setPreferenceState(nextPref);
    const resolved: PrismTheme =
      nextPref === 'system' ? getSystemTheme() : nextPref;
    setThemeState(resolved);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', resolved);
    }
    try {
      if (nextPref === 'system') {
        localStorage.setItem(STORAGE_KEY, 'system');
      } else {
        localStorage.setItem(STORAGE_KEY, nextPref);
      }
    } catch {
      // ignore storage errors
    }
  };

  const setTheme = (next: PrismTheme) => {
    setPreference(next);
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider
      value={{ theme, preference, setTheme, setPreference, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
