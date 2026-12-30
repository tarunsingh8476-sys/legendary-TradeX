/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        elevated: '0 10px 30px -12px rgba(15, 23, 42, 0.12), 0 1px 3px rgba(15, 23, 42, 0.04)',
        'elevated-hover': '0 18px 40px -14px rgba(79, 70, 229, 0.18), 0 4px 12px rgba(15, 23, 42, 0.06)',
        hero: '0 22px 50px -16px rgba(30, 27, 75, 0.42)',
      },
    },
  },
  plugins: [],
};
