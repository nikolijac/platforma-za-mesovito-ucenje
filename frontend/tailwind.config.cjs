/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d6ff',
          300: '#a3b8ff',
          400: '#7b91ff',
          500: '#725cad', // #725CAD
          600: '#5a4a8a',
          700: '#4a3d6f',
          800: '#3f345c',
          900: '#372e4e',
          950: '#0b1d51', // #0B1D51
        },
        secondary: {
          50: '#f0fdff',
          100: '#ccf7ff',
          200: '#99eeff',
          300: '#66e0ff',
          400: '#33cdff',
          500: '#8ccdeb', // #8CCDEB
          600: '#66b8e0',
          700: '#4fa3d4',
          800: '#388ec8',
          900: '#2179bc',
        },
        accent: {
          50: '#fffbf0',
          100: '#fff6d6',
          200: '#ffecad',
          300: '#ffe3a9', // #FFE3A9
          400: '#ffd475',
          500: '#ffc54d',
          600: '#ffb324',
          700: '#e69a00',
          800: '#b37700',
          900: '#805400',
        },
        neutral: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0', // #E2E8F0
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569', // #475569
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a', // #0F172A
          950: '#020617',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'bounce-gentle': 'bounceGentle 0.6s ease-in-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        bounceGentle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
      },
    },
  },
  plugins: [],
}
