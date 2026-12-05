import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/context/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)'],
        display: ['var(--font-display)'],
        mono: ['var(--font-mono)'],
      },
      // A roomier scale than Tailwind's default: small UI text is the most common size in the app.
      fontSize: {
        xs: ['13px', { lineHeight: '1.5' }],
        sm: ['14.5px', { lineHeight: '1.55' }],
        base: ['16px', { lineHeight: '1.6' }],
        lg: ['18px', { lineHeight: '1.5' }],
        xl: ['20px', { lineHeight: '1.4' }],
        '2xl': ['24px', { lineHeight: '1.3' }],
        '3xl': ['30px', { lineHeight: '1.2' }],
        '4xl': ['38px', { lineHeight: '1.12' }],
        '5xl': ['48px', { lineHeight: '1.06' }],
        '6xl': ['60px', { lineHeight: '1.02' }],
      },
      // Calmer corners than the old bubbly 24px cards.
      borderRadius: {
        md: '7px',
        lg: '9px',
        xl: '11px',
        '2xl': '14px',
        '3xl': '18px',
      },
    },
  },
  plugins: [],
};
export default config;
