/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14110f',      // page background — dark charcoal
        surface: '#1f1a17',  // cards / panels
        surface2: '#2a231d', // raised surfaces, inputs
        line: '#3a3128',     // borders
        gold: '#c9a227',     // accents
        golddark: '#8f7419',
        cream: '#e8e0d0',    // primary text
        muted: '#a89c88',    // secondary text
        danger: '#c05a48',
        ok: '#7fb069',
      },
      fontFamily: {
        display: ['Cinzel', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
