/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        tapri: {
          bg: '#fcf9f3',
          surface: '#ffffff',
          primary: '#b84a28',
          primaryDark: '#973312',
          lena: '#2c694d',
          lenaBg: '#e6efea',
          dena: '#943330',
          denaBg: '#f9eceb',
          muted: '#8c7d70',
          border: '#e8dfd3',
        }
      }
    },
  },
  plugins: [],
};
