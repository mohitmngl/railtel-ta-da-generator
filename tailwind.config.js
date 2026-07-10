/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // RailTel brand-inspired palette — professional government PSU feel
        brand: {
          50: '#eef4ff',
          100: '#d9e6ff',
          200: '#bcd7ff',
          300: '#8dbeff',
          400: '#5a9fff',
          500: '#3385ff',
          600: '#1a6ef3',
          700: '#1257d4',
          800: '#0f45aa',
          900: '#0d3a85',
          950: '#072352',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
