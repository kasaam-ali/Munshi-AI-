/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        urdu: ['"Noto Nastaliq Urdu"', 'serif'],
      },
      colors: {
        brand: {
          emerald: '#047857',
          emeraldHover: '#065F46',
          emeraldLight: '#ECFDF5',
          slateBg: '#F8FAFC',
          crimson: '#DC2626',
          amber: '#D97706',
        },
      },
    },
  },
  plugins: [],
};
