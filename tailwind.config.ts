import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#08131a',
          deep: '#04090e',
          card: '#0f1b24',
        },
        neon: {
          yellow: '#ffd37a',
          pink: '#ff7d66',
          purple: '#123044',
          cyan: '#5df2ff',
        },
        ink: {
          DEFAULT: '#f5efe6',
          muted: '#c5d0d7',
          dim: '#73828d',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Impact', 'sans-serif'],
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      backgroundImage: {
        'vice-gradient': 'linear-gradient(145deg, #061018 0%, #102434 28%, #125667 58%, #ff7d66 84%, #ffd37a 100%)',
        'neon-gradient': 'linear-gradient(90deg, #ffd37a 0%, #ff7d66 48%, #5df2ff 100%)',
        'card-gradient': 'linear-gradient(180deg, rgba(255,125,102,0.16) 0%, rgba(8,19,26,0) 100%)',
        'grid-pattern':
          "linear-gradient(rgba(93,242,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,125,102,0.06) 1px, transparent 1px)",
      },
      boxShadow: {
        'neon-yellow': '0 0 18px rgba(255,211,122,0.42), 0 0 36px rgba(255,125,102,0.14)',
        'neon-pink': '0 0 18px rgba(255,125,102,0.36), 0 0 34px rgba(255,125,102,0.16)',
        'neon-soft': '0 0 30px rgba(93,242,255,0.1)',
        card: '0 14px 36px rgba(0,0,0,0.45)',
      },
      animation: {
        'pulse-neon': 'pulseNeon 2.4s ease-in-out infinite',
        flicker: 'flicker 3.2s linear infinite',
        ticker: 'ticker 40s linear infinite',
        'float-slow': 'float 8s ease-in-out infinite',
        'fade-up': 'fadeUp 0.8s ease-out forwards',
        'sun-drift': 'sunDrift 10s ease-in-out infinite',
        'live-pulse': 'livePulse 1.6s ease-in-out infinite',
      },
      keyframes: {
        pulseNeon: {
          '0%, 100%': { textShadow: '0 0 8px rgba(255,211,122,0.55), 0 0 18px rgba(255,125,102,0.28)' },
          '50%': { textShadow: '0 0 16px rgba(255,211,122,0.84), 0 0 34px rgba(93,242,255,0.34)' },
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
        sunDrift: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(0, -12px, 0) scale(1.04)' },
        },
        livePulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.55', transform: 'scale(1.25)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};

export default config;
