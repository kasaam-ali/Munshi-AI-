/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        urdu: ['"Noto Naskh Arabic"', 'serif'],
      },
      colors: {
        ledger: {
          canvas: '#F6F5F0',
          sidebar: '#EFECE4',
          surface: '#FFFFFF',
          hover: '#FAF9F5',
          border: '#E5E2D9',
          ink: '#141413',
          inkHover: '#2A2927',
          muted: '#6B6860',
          forest: '#0F6E4F',
          forestTint: '#E7F5EF',
          ochre: '#B45309',
          ochreTint: '#FEF7E6',
          crimson: '#C81E1E',
          crimsonTint: '#FDF2F2',
        },
      },
    },
  },
  plugins: [],
};
