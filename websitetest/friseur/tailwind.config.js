/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    screens: { tall: { raw: '(min-width: 900px) and (min-height: 640px)' } },
    colors: { tomato: '#D63A22', powder: '#BDD4E7', ink: '#1A1A1E' },
    fontFamily: { display: ['"Big Shoulders Display Variable"', 'Impact', 'sans-serif'], body: ['"Albert Sans Variable"', 'system-ui', 'sans-serif'] },
  } },
}
