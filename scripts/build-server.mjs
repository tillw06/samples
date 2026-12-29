/* Bündelt den Server-Teil zu api/_lib/*.mjs. npm-Pakete bleiben extern: Vercel lädt sie aus node_modules (react-pdf braucht seine Datendateien).
   Läuft automatisch vor „npm run dev“ und „npm run build“. */
import { build } from 'esbuild'

await build({
  entryPoints: { 'bewerbung-senden': 'server/bewerbung-senden.ts', 'kontakt-senden': 'server/kontakt-senden.ts', rechnung: 'rechnung/server/api.ts' },
  outdir: 'api/_lib',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  packages: 'external',
  charset: 'utf8',
  jsx: 'automatic',
  loader: { '.ttf': 'dataurl' },
  banner: { js: '// Automatisch erzeugt, nicht von Hand bearbeiten (npm run build:server)' },
  logLevel: 'warning',
})
console.log('✓ api/_lib gebaut')
