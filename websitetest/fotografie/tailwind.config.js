/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    screens: { tall: { raw: '(min-width: 900px) and (min-height: 640px)' } },
    colors: { room: '#0D0E0E', sheet: '#17191A', line: '#34383A', chalk: '#EDEFEF', dim: '#A3A9AB', wax: '#FF7A3D' },
    fontFamily: { body: ['"Schibsted Grotesk Variable"', 'system-ui', 'sans-serif'] },
  } },
}
