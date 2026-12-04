/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        urdu: ['"Noto Naskh Arabic"', 'serif'],
      },
      colors: {
        ledger: {
          canvas: '#F4F7FB',
          surface: '#FFFFFF',
          hover: '#F8FAFC',
          navy: '#0A1E3F',
          navyHover: '#163668',
          secondary: '#4E607A',
          muted: '#7E8FA6',
          emerald: '#009B52',
          emeraldTint: '#E8F7F0',
          emeraldBorder: '#BCEAD5',
          emeraldGlow: '#10D475',
          amber: '#D97706',
          amberTint: '#FFF9EB',
          amberBorder: '#FDE68A',
          crimson: '#DC2626',
          crimsonTint: '#FEF2F2',
          crimsonBorder: '#FECACA',
        },
      },
    },
  },
  plugins: [],
};
