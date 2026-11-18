/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          midnight: '#071A2B',
          ocean: '#0B2538',
          aqua: '#00D6C9',
          cyan: '#29C9FF',
          blue: '#1479D5',
          softWhite: '#F7FBFF',
          lightBg: '#EFF7FA',
          textGrey: '#8297A8',
          coral: '#FF665C',
        },
        navy: {
          950: '#040F1A',
          900: '#071A2B',
          800: '#0B2538',
          700: '#13354E',
          600: '#1D4968',
          500: '#2A638B',
        },
        aqua: {
          50: '#E6FCFA',
          100: '#C2F8F4',
          200: '#8CF2EA',
          300: '#4CE9DE',
          400: '#00D6C9',
          500: '#00B8AD',
          600: '#00948B',
        },
        cyan: {
          400: '#29C9FF',
          500: '#00B4F0',
          600: '#0090C5',
        },
        water: {
          blue: '#1479D5',
          light: '#2B8EEA',
          dark: '#0D5EA8',
        },
        status: {
          operational: '#10B981',
          degraded: '#F59E0B',
          unavailable: '#FF665C',
          maintenance: '#8B5CF6',
          unknown: '#8297A8',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'monospace'],
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'ripple': 'ripple 3s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        ripple: {
          '0%': { transform: 'scale(0.8)', opacity: '1' },
          '100%': { transform: 'scale(2.2)', opacity: '0' },
        }
      }
    },
  },
  plugins: [],
}
