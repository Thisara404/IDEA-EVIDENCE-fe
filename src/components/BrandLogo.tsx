'use client';
import type { CSSProperties } from 'react';
import { useId } from 'react';

type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  variant?: 'auto' | 'dark' | 'light';
  className?: string;
};

const SIZES = {
  sm: { icon: 24, text: 'text-sm' },
  md: { icon: 30, text: 'text-[15px]' },
  lg: { icon: 38, text: 'text-lg' },
};

const PALETTE_OVERRIDES: Record<'dark' | 'light', Record<string, string>> = {
  dark: {
    '--logo-left-top': '#5A4DF2',
    '--logo-left-mid': '#3C7DF1',
    '--logo-left-bot': '#5540F5',
    '--logo-bottom-a': '#645FF0',
    '--logo-bottom-b': '#5248E8',
    '--logo-green-top': '#13B77B',
    '--logo-green-bot': '#0CAC7E',
    '--logo-check-main-a': '#FFFFFF',
    '--logo-check-main-b': '#E5EEFF',
    '--logo-check-fold-a': '#CBD3EE',
    '--logo-check-fold-b': '#9098C8',
  },
  light: {
    '--logo-left-top': '#6462F3',
    '--logo-left-mid': '#6462F3',
    '--logo-left-bot': '#5745FB',
    '--logo-bottom-a': '#5445FA',
    '--logo-bottom-b': '#483CEB',
    '--logo-green-top': '#15B881',
    '--logo-green-bot': '#16B781',
    '--logo-check-main-a': '#5A48FA',
    '--logo-check-main-b': '#4736EE',
    '--logo-check-fold-a': '#706CF6',
    '--logo-check-fold-b': '#5F58F3',
  },
};

export function BrandLogo({
  size = 'md',
  showWordmark = true,
  variant = 'auto',
  className = '',
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const { icon, text } = SIZES[size];
  const colorClass = /\btext-/.test(className) ? '' : 'text-[var(--text-primary)]';
  const effectiveVariant =
    variant !== 'auto' ? variant : /\btext-white\b/.test(className) ? 'dark' : 'auto';
  const styleVars =
    effectiveVariant === 'auto'
      ? undefined
      : (PALETTE_OVERRIDES[effectiveVariant] as CSSProperties);

  return (
    <span
      style={styleVars}
      className={`inline-flex items-center gap-2.5 select-none ${colorClass} ${className}`}
    >
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={`ie-bottom-${uid}`} x1="10" y1="70" x2="90" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--logo-bottom-a, #5445FA)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--logo-bottom-b, #483CEB)' }} />
          </linearGradient>
          <linearGradient id={`ie-check-fold-${uid}`} x1="31.4" y1="50.5" x2="50.5" y2="77.6" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--logo-check-fold-a, #706CF6)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--logo-check-fold-b, #5F58F3)' }} />
          </linearGradient>
          <linearGradient id={`ie-check-main-${uid}`} x1="36.7" y1="77.6" x2="94.6" y2="26.5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--logo-check-main-a, #5A48FA)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--logo-check-main-b, #4736EE)' }} />
          </linearGradient>
        </defs>

        {/* Left Wing — Upper Indigo Facet */}
        <path d="M48.6 4 L15.5 27 L33 39.9 Z" style={{ fill: 'var(--logo-left-top, #6462F3)' }} />

        {/* Left Wing — Mid Inner Facet (crystal blue highlight on dark, seamless indigo on light) */}
        <path d="M15.5 27 L33 39.9 L22.9 63.3 Z" style={{ fill: 'var(--logo-left-mid, #6462F3)' }} />

        {/* Left Wing — Lower Vivid Violet Facet */}
        <path d="M15.5 27 L22.9 63.3 L4 73 Z" style={{ fill: 'var(--logo-left-bot, #5745FB)' }} />

        {/* Bottom Base Facets */}
        <path d="M22.9 68.9 L5.4 77.6 L48.6 96 Z" fill={`url(#ie-bottom-${uid})`} />
        <path d="M77.1 68.9 L94.6 77.6 L51.4 96 Z" fill={`url(#ie-bottom-${uid})`} />

        {/* Right Verified Mint/Emerald Facets */}
        <path d="M51.4 4 L84.5 27 L67.1 40.3 Z" style={{ fill: 'var(--logo-green-top, #15B881)' }} />
        <path d="M88.6 43 L96 73 L77.1 63.3 L75 58.5 Z" style={{ fill: 'var(--logo-green-bot, #16B781)' }} />

        {/* 3D Origami Rising Proof Checkmark */}
        <path d="M36.7 50.5 L50.5 77.6 L31.4 61.5 Z" fill={`url(#ie-check-fold-${uid})`} />
        <path d="M36.7 50.5 L49.8 60.6 L94.6 26.5 L50.5 77.6 Z" fill={`url(#ie-check-main-${uid})`} />
      </svg>

      {showWordmark && (
        <span className={`${text} tracking-[-0.025em] leading-none text-current`}>
          <strong className="font-bold">Idea</strong>
          <span className="font-normal opacity-90">Evidence</span>
        </span>
      )}
    </span>
  );
}
