/** @type {import('tailwindcss').Config} */

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // =====================================================================
        // COLOR SYSTEM — Semi-Light Slate Air (Option D)
        //   • BLUE   = technology / navigation     (#3D95E8)
        //   • TEAL   = secondary positive action    (#18B89A)
        //   • SLATE  = page background              (#1C2B3A)
        //   • TEXT   = near-white                   (#EEF4FA)
        //   • Orange is reserved for warnings only (never primary UI)
        // =====================================================================

        // ----- Blue: technology / navigation -----
        brand: {
          50: '#EAF3FF',
          100: '#D6E8FF',
          200: '#A9CFFF',
          300: '#7AB4F5',
          400: '#3D95E8',
          DEFAULT: '#3D95E8',
          500: '#3D95E8',
          600: '#2B7FD4',
          light: '#5AA6F0',
          bright: '#5AA6F0',
          700: '#1F66B0',
          800: '#16324F',
          900: '#0B1F3A',
        },

        // ----- Green: primary action / trust -----
        trust: {
          50: '#E0F7EF',
          100: '#C2EFDF',
          200: '#8ADFC0',
          300: '#4BC99C',
          DEFAULT: '#18B89A',
          500: '#18B89A',
          600: '#0F9A80',
          bright: '#2AC4A6',
          700: '#0C7A66',
        },

        // ----- Teal: secondary accent -----
        teal: {
          50: '#E0F7F3',
          100: '#C2EFE7',
          200: '#8ADFD1',
          DEFAULT: '#18B89A',
          500: '#18B89A',
          600: '#0F9A80',
          bright: '#2AC4A6',
          700: '#0C7A66',
        },

        // ----- Semi-light slate environment -----
        base: '#1C2B3A', // primary background
        panel: '#263A50', // surface
        'panel-2': '#22364B', // elevated surface
        secondary: '#182634', // secondary background
        line: 'rgba(255,255,255,0.10)',

        navy: {
          DEFAULT: '#263A50',
          light: '#2C4259',
          dark: '#1C2B3A',
        },
        surface: '#263A50',
        elevated: '#2C4259',
        border: 'rgba(255,255,255,0.10)',

        ink: {
          DEFAULT: '#EEF4FA', // text primary
          light: '#B8C7D8', // text secondary
          muted: '#8FA2B8', // muted text
        },

        // Light-mode surfaces (used by printable report/table views)
        canvas: '#F5F9FC',
        'text-strong': '#0B1B2A',
        'text-soft': '#4A5D70',
        hairline: '#D8E4EC',

        /**
         * DEPRECATED ALIAS.
         * `saffron` resolves to the technology BLUE accent so legacy call
         * sites pick up the identity without a mass rename.
         */
        saffron: {
          DEFAULT: '#3D95E8',
          light: '#5AA6F0',
          dark: '#2B7FD4',
        },

        // Warning-only orange accent
        accent: {
          DEFAULT: '#F59E0B',
          light: '#FBBF24',
          dark: '#B45309',
        },

        // Semantic risk colours
        success: '#18B89A',
        warning: '#F5A524',
        danger: '#F04438',
        critical: '#D92D20',
        info: '#3D95E8',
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
        /* Signature display face — headlines and large numerals. */
        display: [
          '"Space Grotesk"',
          'Inter',
          'system-ui',
          'Segoe UI',
          'Roboto',
          'Noto Sans Devanagari',
          'sans-serif',
        ],
        /* Data / numerals — score readouts, licence numbers, figures. */
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        card: '1rem',
        control: '0.625rem',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(2 8 16 / 0.35), 0 1px 3px 0 rgb(2 8 16 / 0.28)',
        'card-hover':
          '0 14px 34px -12px rgb(2 8 16 / 0.5), 0 3px 8px -3px rgb(2 8 16 / 0.4)',
        'card-lg': '0 30px 60px -28px rgb(2 8 16 / 0.6)',
        glow: '0 0 0 1px rgb(61 149 232 / 0.3), 0 10px 36px -14px rgb(61 149 232 / 0.45)',
        'glow-trust':
          '0 0 0 1px rgb(24 184 154 / 0.3), 0 10px 36px -14px rgb(24 184 154 / 0.45)',
      },
      transitionDuration: {
        DEFAULT: '200ms',
      },
    },
  },
  plugins: [],
}