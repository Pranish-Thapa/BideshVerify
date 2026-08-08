/** @type {import('tailwindcss').Config} */

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // =====================================================================
        // COLOR SYSTEM — premium dark security/fintech platform
        //   • GREEN  = primary action / trust     (#19C982)
        //   • BLUE   = technology / navigation     (#2388D9)
        //   • TEAL   = secondary accent            (#16A6A3)
        //   • Orange is reserved for warnings only (never primary UI)
        // =====================================================================

        // ----- Blue: technology / navigation -----
        brand: {
          50: '#E9F3FC',
          100: '#CFE6F8',
          200: '#A6D0F1',
          300: '#6FB2E6',
          400: '#3D95DC',
          DEFAULT: '#2388D9',
          500: '#2388D9',
          600: '#1C6FB4',
          light: '#3AA0EC',
          bright: '#3AA0EC',
          700: '#10283D',
          800: '#0C2033',
          900: '#061321',
        },

        // ----- Green: primary action / trust -----
        trust: {
          50: '#DCFBEE',
          100: '#B6F4D9',
          200: '#7FE9BC',
          300: '#43D89C',
          DEFAULT: '#19C982',
          500: '#19C982',
          600: '#12A86B',
          bright: '#2BE29A',
          700: '#0E7D52',
        },

        // ----- Teal: secondary accent -----
        teal: {
          50: '#DBF6F5',
          100: '#B4ECEA',
          200: '#78DAD7',
          DEFAULT: '#16A6A3',
          500: '#16A6A3',
          600: '#118583',
          bright: '#2AC4C0',
          700: '#0C605F',
        },

        // ----- Deep navy environment -----
        base: '#061321', // primary background
        panel: '#0C2033', // surface
        'panel-2': '#10283D', // elevated surface
        secondary: '#091A2B', // secondary background
        line: 'rgba(255,255,255,0.08)',

        navy: {
          DEFAULT: '#0C2033',
          light: '#10283D',
          dark: '#061321',
        },
        surface: '#0C2033',
        elevated: '#10283D',
        border: 'rgba(255,255,255,0.08)',

        ink: {
          DEFAULT: '#F4F8FC', // text primary
          light: '#A9BACB', // text secondary
          muted: '#71869A', // muted text
        },

        // Light-mode surfaces (used by printable report/table views)
        canvas: '#F5F9FC',
        'text-strong': '#0B1B2A',
        'text-soft': '#4A5D70',
        hairline: '#D8E4EC',

        /**
         * DEPRECATED ALIAS.
         * `saffron` is referenced across many existing components. It now
         * resolves to the technology BLUE accent so legacy call sites pick up
         * the new identity without a mass rename. Prefer `brand` (blue) or
         * `trust` (green) in new code. Real orange lives in `accent` and is
         * reserved for warnings only.
         */
        saffron: {
          DEFAULT: '#2388D9',
          light: '#3AA0EC',
          dark: '#1C6FB4',
        },

        // Warning-only orange accent
        accent: {
          DEFAULT: '#F59E0B',
          light: '#FBBF24',
          dark: '#B45309',
        },

        // Semantic risk colours
        success: '#19C982',
        warning: '#F5A524',
        danger: '#F04438',
        critical: '#D92D20',
        info: '#2388D9',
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
        card: '0 1px 2px 0 rgb(2 8 16 / 0.4), 0 1px 3px 0 rgb(2 8 16 / 0.3)',
        'card-hover':
          '0 14px 34px -12px rgb(2 8 16 / 0.6), 0 3px 8px -3px rgb(2 8 16 / 0.45)',
        'card-lg': '0 30px 60px -28px rgb(2 8 16 / 0.75)',
        glow: '0 0 0 1px rgb(35 136 217 / 0.3), 0 10px 36px -14px rgb(35 136 217 / 0.5)',
        'glow-trust':
          '0 0 0 1px rgb(25 201 130 / 0.3), 0 10px 36px -14px rgb(25 201 130 / 0.5)',
      },
      transitionDuration: {
        DEFAULT: '200ms',
      },
    },
  },
  plugins: [],
}
