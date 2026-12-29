import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { apiLokal } from './scripts/api-lokal.mjs'

const port = 5217

// Beide Hauptschriften sofort laden, sonst springt der Text beim ersten Aufruf
const schriftenVorladen = {
  name: 'schriften-vorladen',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (_, { bundle }) => Object.keys(bundle ?? {})
      .filter((datei) => /(grotesque|sans)-latin-wght-normal.*\.woff2$/.test(datei))
      .map((datei) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${datei}`, crossorigin: '' }, injectTo: 'head' })),
  },
}

export default defineConfig({
  plugins: [react(), apiLokal(), schriftenVorladen],
  server: { port, strictPort: true },
  preview: { port, strictPort: true },
})
