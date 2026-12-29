/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    screens: { tall: { raw: '(min-width: 900px) and (min-height: 640px)' } },
    colors: { paper: '#F0F4EA', moss: '#2C4A2A', deep: '#1A2E1A', leaf: '#7FA05A', mist: '#D8E3CB', clay: '#A94E29', ink: '#1C281B' },
    fontFamily: { display: ['"Young Serif"', 'Georgia', 'serif'], body: ['"Hanken Grotesk Variable"', 'system-ui', 'sans-serif'] },
  } },
}
