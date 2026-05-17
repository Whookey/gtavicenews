/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#0a0a0a',
          deep: '#050505',
          card: '#111111',
        },
        neon: {
          yellow: '#FFD700',
          pink: '#FF2D78',
          purple: '#1a0a2e',
          cyan: '#00f0ff',
        },
        ink: {
          DEFAULT: '#f5f5f5',
          muted: '#a1a1aa',
          dim: '#6b6b76',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Impact', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'vice-gradient': 'linear-gradient(135deg, #1a0a2e 0%, #0a0a0a 50%, #2a0a2e 100%)',
        'neon-gradient': 'linear-gradient(90deg, #FFD700 0%, #FF2D78 100%)',
        'card-gradient': 'linear-gradient(180deg, rgba(255,45,120,0.08) 0%, rgba(10,10,10,0) 100%)',
        'grid-pattern':
          "linear-gradient(rgba(255,45,120,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,45,120,0.06) 1px, transparent 1px)",
      },
      boxShadow: {
        'neon-yellow': '0 0 12px rgba(255,215,0,0.6), 0 0 32px rgba(255,215,0,0.25)',
        'neon-pink': '0 0 12px rgba(255,45,120,0.6), 0 0 32px rgba(255,45,120,0.25)',
        'neon-soft': '0 0 24px rgba(255,45,120,0.15)',
        card: '0 8px 24px rgba(0,0,0,0.45)',
      },
      animation: {
        'pulse-neon': 'pulseNeon 2.4s ease-in-out infinite',
        'flicker': 'flicker 3.2s linear infinite',
        'ticker': 'ticker 40s linear infinite',
        'float-slow': 'float 8s ease-in-out infinite',
        'fade-up': 'fadeUp 0.8s ease-out forwards',
      },
      keyframes: {
        pulseNeon: {
          '0%, 100%': { textShadow: '0 0 8px rgba(255,215,0,0.7), 0 0 16px rgba(255,45,120,0.5)' },
          '50%': { textShadow: '0 0 16px rgba(255,215,0,0.9), 0 0 32px rgba(255,45,120,0.7)' },
        },
        flicker: {
          '0%, 19.999%, 22%, 62.999%, 64%, 64.999%, 70%, 100%': { opacity: '1' },
          '20%, 21.999%, 63%, 63.999%, 65%, 69.999%': { opacity: '0.6' },
        },
        ticker: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
