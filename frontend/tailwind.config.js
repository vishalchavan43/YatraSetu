/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f2f6fa',
          100: '#e2ebf4',
          200: '#c7d9ec',
          600: '#234a78',
          700: '#1b3a60',
          800: '#142c49',
          900: '#0f2137',
          950: '#091524',
        },
        saffron: {
          50: '#fff8f1',
          100: '#feecdc',
          200: '#fcd5b5',
          500: '#e07222',
          600: '#c95c12',
          700: '#a6480c',
          800: '#853a0e',
        },
        sand: {
          50: '#fcfaf7',
          100: '#f6f2eb',
          200: '#ece5d8',
          300: '#dcd2bf',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'Noto Sans Devanagari',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
