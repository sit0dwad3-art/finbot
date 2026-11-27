/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg:       '#0a0a0a',
        surface:  '#1a1a2e',
        border:   '#2d2d4e',
        accent:   '#6c63ff',
        positive: '#00d4aa',
        negative: '#ff4757',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
