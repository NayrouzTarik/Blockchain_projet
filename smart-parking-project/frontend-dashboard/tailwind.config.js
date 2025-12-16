/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
        success: '#22c55e',
        warning: '#eab308',
        danger: '#ef4444',
        parking: {
          available: '#22c55e',
          reserved: '#eab308',
          occupied: '#3b82f6',
          malgare: '#ef4444'
        },
        charging: {
          available: '#22c55e',
          charging: '#3b82f6',
          maintenance: '#f97316'
        }
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}
