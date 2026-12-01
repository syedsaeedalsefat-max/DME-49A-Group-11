/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        marine: {
          base: '#0B1220',
          panel: '#0F1B2E',
          inner: '#122035',
        },
        brass: {
          DEFAULT: '#D97706',
          light: '#F59E0B',
        },
        status: {
          nominal: '#22C55E',
          warning: '#EAB308',
          critical: '#DC2626',
        },
        teal: {
          accent: '#14B8A6',
        },
        ink: {
          primary: '#E2E8F0',
          muted: '#94A3B8',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      keyframes: {
        borderShake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-2px)' },
          '40%': { transform: 'translateX(2px)' },
          '60%': { transform: 'translateX(-1.5px)' },
          '80%': { transform: 'translateX(1.5px)' },
        },
      },
      animation: {
        'border-shake': 'borderShake 0.45s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
