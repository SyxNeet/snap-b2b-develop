/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  prefix: 'w2-', // Prefix cho tất cả classes
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#1a1a1a',
          header: '#2d2d2d',
          text: '#00ff88',
          error: '#ff6b6b',
          accent: '#00ccff',
        }
      },
      animation: {
        'cursor-blink': 'blink 1s infinite',
      },
      keyframes: {
        blink: {
          '0%, 50%': { opacity: '1' },
          '51%, 100%': { opacity: '0' },
        }
      }
    },
  },
  plugins: [],
}

