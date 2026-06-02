/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  prefix: 'qb-',
  theme: {
    extend: {
      fontFamily: {
        'inter': ['Inter', 'sans-serif'],
      },
      colors: {
        'p-text': '#303030',
        'p-border': '#e3e3e3',
        'p-border-secondary': '#ebebeb',
        'p-bg-surface': '#ffffff',
        'p-bg-subtle': '#f3f3f3',
      },
      borderRadius: {
        'card': '12px',
        't-card': '12px 12px 0 0',
        'b-card': '0 0 12px 12px',
      },
      spacing: {
        '200': '8px',
        '300': '12px',
      },
      boxShadow: {
        'card': '0px 1px 0px 0px rgba(26,26,26,0.07)',
        'table': '1px 0px 0px 0px inset rgba(0,0,0,0.13), -1px 0px 0px 0px inset rgba(0,0,0,0.13), 0px -1px 0px 0px inset rgba(0,0,0,0.17), 0px 1px 0px 0px inset rgba(204,204,204,0.5)',
      }
    },
  },
  plugins: [],
}
