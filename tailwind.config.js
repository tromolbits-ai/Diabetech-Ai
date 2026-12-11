/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#060d1a',
          900: '#0a192f',
          800: '#0f2942',
          700: '#163b5c',
          600: '#1e4e79',
        },
        cyanbrand: {
          50: '#ecfeff',
          100: '#cffafe',
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
        },
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(15, 41, 66, 0.06), 0 2px 8px -2px rgba(15, 41, 66, 0.04)',
        card: '0 8px 30px rgba(10, 25, 47, 0.06)',
        glow: '0 0 24px rgba(6, 182, 212, 0.25)',
      },
    },
  },
  plugins: [],
};
