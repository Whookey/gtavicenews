import type { Config } from 'tailwindcss';

/**
 * Tailwind is wired to the CSS custom properties in globals.css rather than
 * carrying its own palette. One source of truth means a token change lands
 * everywhere at once, and — because the properties are what switch under
 * [data-theme] — every utility built from them is theme-aware for free.
 */
const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg:            'var(--bg)',
        'bg-subtle':   'var(--bg-subtle)',
        'bg-sunken':   'var(--bg-sunken)',
        surface:       'var(--surface)',
        border:        'var(--border)',
        'border-strong': 'var(--border-strong)',
        ink:     'var(--ink)',
        'ink-2': 'var(--ink-2)',
        'ink-3': 'var(--ink-3)',
        accent:  'var(--accent)',
        'accent-hover': 'var(--accent-hover)',
        'accent-wash':  'var(--accent-wash)',
        confirmed: 'var(--confirmed)',
        reported:  'var(--reported)',
        rumor:     'var(--rumor)',
        analysis:  'var(--analysis)',
      },
      fontFamily: {
        sans:  ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      fontSize: {
        'step--1': 'var(--step--1)',
        'step-0':  'var(--step-0)',
        'step-1':  'var(--step-1)',
        'step-2':  'var(--step-2)',
        'step-3':  'var(--step-3)',
        'step-4':  'var(--step-4)',
        'step-5':  'var(--step-5)',
      },
      borderRadius: {
        DEFAULT: 'var(--radius)',
        sm: 'var(--radius-sm)',
      },
      maxWidth: {
        measure: 'var(--measure)',
      },
    },
  },
  plugins: [],
};

export default config;
