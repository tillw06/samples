import plugin from 'tailwindcss/plugin'

/* Farben, Rundungen und Schriften kommen aus src/stil.css. Hier muss normalerweise nichts geändert werden. */
const farbe = (name) => `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`
const farben = ['grund', 'flaeche', 'tinte', 'leise', 'linie', 'akzent', 'akzent-dunkel', 'akzent-schrift', 'akzent-text', 'tief', 'tief-flaeche', 'tief-schrift']

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(farben.map((f) => [f, farbe(f)])),
      borderRadius: { karte: 'var(--radius-karte)', feld: 'var(--radius-feld)', knopf: 'var(--radius-knopf)' },
      boxShadow: { karte: 'var(--schatten)' },
      fontFamily: { titel: 'var(--schrift-titel)', text: 'var(--schrift-text)', zier: 'var(--schrift-zier)' },
    },
  },
  // hoch: für Karten, die beim Scrollen stehen bleiben. Als eigene Variante, denn unter screens würde sie max-md und Co. abschalten
  plugins: [plugin(({ addVariant }) => addVariant('hoch', '@media (min-width: 900px) and (min-height: 640px)'))],
}
