/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Poppins"', "sans-serif"]
      },
      colors: {
        emerald: {
          50: "#eef8fa",
          100: "#d6f0f4",
          200: "#aee0e8",
          300: "#75cad7",
          400: "#35b8cb",
          500: "#13a2b7",
          600: "#13a2b7",
          700: "#0c5d69",
          800: "#094852",
          900: "#07363e"
        }
      }
    }
  },
  plugins: []
};
