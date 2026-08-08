/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // ===== Brand accent (Nepal-inspired saffron) =====
        saffron: {
          DEFAULT: '#E85D04',
          light: '#FB8B24',
          dark: '#C2410C',
        },

        // ===== Deep navy environment =====
        base: '#07111F',
        panel: '#0B1628',
        'panel-2': '#101D32',
        line: '#16243A',

        // Legacy token names kept so existing pages stay consistent
        navy: {
          DEFAULT: '#14243C',
          light: '#1C3050',
          dark: '#0A1626',
        },
        surface: '#0B1628',
        border: '#16243A',

        ink: {
          DEFAULT: '#E7EEF9',
          light: '#B4C3D7',
          muted: '#8194AC',
        },

        // Semantic colours tuned for dark backgrounds
        success: '#34D399',
        warning: '#FBBF24',
        danger: '#F87171',
        info: '#60A5FA',
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Noto Sans Devanagari',
          'sans-serif',
        ],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        card: '0.875rem',
        control: '0.625rem',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(0 0 0 / 0.25), 0 1px 3px 0 rgb(0 0 0 / 0.2)',
        'card-hover':
          '0 8px 24px -8px rgb(0 0 0 / 0.5), 0 2px 6px -2px rgb(0 0 0 / 0.35)',
        'card-lg': '0 24px 48px -24px rgb(0 0 0 / 0.65)',
        glow: '0 0 0 1px rgb(232 93 4 / 0.25), 0 8px 32px -12px rgb(232 93 4 / 0.45)',
      },
      transitionDuration: {
        DEFAULT: '200ms',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'page-in': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'page-out': {
          '0%': { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(-6px)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'trace-line': {
          '0%': { transform: 'scaleY(0)' },
          '100%': { transform: 'scaleY(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.25s ease-out',
        'slide-up': 'slide-up 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
        'scale-in': 'scale-in 0.2s ease-out',
        'page-in': 'page-in 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
        'page-out': 'page-out 0.18s ease-in',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
}
