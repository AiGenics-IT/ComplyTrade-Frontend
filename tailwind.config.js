/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    // extend: {
    //   colors: {
    //     primary: 'var(--primary-color)',
    //     secondary: 'var(--secondary-color)',
    //     tertiary: 'var(--tertiary-color)',
    //     background: 'var(--background-color)',
    //     textPrimary: 'var(--primary-text-color)',
    //     textSecondary: 'var(--secondary-text-color)',
    //     textTertiary: 'var(--tertiary-text-color)',
    //   }
    // },
    extend: {
      colors: {
        primary: 'rgb(var(--primary-color) / <alpha-value>)',
        secondary: 'rgb(var(--secondary-color) / <alpha-value>)',
        tertiary: 'rgb(var(--tertiary-color) / <alpha-value>)',
        background: 'rgb(var(--background-color) / <alpha-value>)',

        textPrimary: 'rgb(var(--primary-text-color) / <alpha-value>)',
        textSecondary: 'rgb(var(--secondary-text-color) / <alpha-value>)',
        textTertiary: 'rgb(var(--tertiary-text-color) / <alpha-value>)',
      },
    },
  },
  plugins: [],
}