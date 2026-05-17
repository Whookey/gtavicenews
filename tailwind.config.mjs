/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#120b11',
          deep: '#080509',
          card: '#1b1118',
        },
        neon: {
          yellow: '#ffc857',
          pink: '#ff5c8a',
          purple: '#35142e',
          cyan: '#5ff7db',
        },
        ink: {
          DEFAULT: '#fff4ea',
          muted: '#d2bfb6',
          dim: '#8f7c78',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Impact', 'sans-serif'],
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      backgroundImage: {
        'vice-gradient': 'linear-gradient(145deg, #10070d 0%, #25112b 24%, #4e1d47 52%, #a73c5b 78%, #ffb067 100%)',
        'neon-gradient': 'linear-gradient(90deg, #ffc857 0%, #ff7b54 28%, #ff5c8a 70%, #5ff7db 100%)',
        'card-gradient': 'linear-gradient(180deg, rgba(255,92,138,0.16) 0%, rgba(18,11,17,0) 100%)',
        'grid-pattern':
          "linear-gradient(rgba(255,184,107,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,92,138,0.06) 1px, transparent 1px)",
      },
      boxShadow: {
        'neon-yellow': '0 0 18px rgba(255,200,87,0.45), 0 0 36px rgba(255,176,103,0.18)',
        'neon-pink': '0 0 18px rgba(255,92,138,0.4), 0 0 34px rgba(255,92,138,0.18)',
        'neon-soft': '0 0 30px rgba(255,92,138,0.12)',
        card: '0 14px 36px rgba(0,0,0,0.45)',
      },
      animation: {
        'pulse-neon': 'pulseNeon 2.4s ease-in-out infinite',
        'flicker': 'flicker 3.2s linear infinite',
        'ticker': 'ticker 40s linear infinite',
        'float-slow': 'float 8s ease-in-out infinite',
        'fade-up': 'fadeUp 0.8s ease-out forwards',
        'sun-drift': 'sunDrift 10s ease-in-out infinite',
      },
      keyframes: {
        pulseNeon: {
          '0%, 100%': { textShadow: '0 0 8px rgba(255,200,87,0.6), 0 0 18px rgba(255,92,138,0.36)' },
          '50%': { textShadow: '0 0 16px rgba(255,200,87,0.9), 0 0 34px rgba(255,92,138,0.62)' },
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
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
