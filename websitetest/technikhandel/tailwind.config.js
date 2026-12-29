/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    screens: { tall: { raw: '(min-width: 900px) and (min-height: 640px)' } },
    colors: { case: '#E3E5E6', plate: '#F4F5F5', signal: '#FFD500', ink: '#14171A', steel: '#565D63', board: '#12382F' },
    fontFamily: { body: ['"Archivo Variable"', 'system-ui', 'sans-serif'] },
  } },
}
