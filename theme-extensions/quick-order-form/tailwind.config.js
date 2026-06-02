/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      screens: {
        // => @media (min-width: 490px)
        xs: "490px",
      },
    },
  },
  plugins: [],
  // Removed all built-in @tailwind base for HTML tags
  corePlugins: {
    preflight: false,
  },
  // Add a custom prefix to all of Tailwind’s generated utility classes.
  prefix: "sb2b__tw-",
};
