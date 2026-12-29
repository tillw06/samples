/* Beantwortet /api/… auch bei „npm run dev“ und „npm run preview“, wie Vercel es online tut.
   Nach Änderungen an server/ oder rechnung/server/ neu starten. */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseEnv } from 'node:util'

const NAMEN = ['COMPOSIO_API_KEY', 'COMPOSIO_USER_ID', 'DEMO_POSTFACH', 'TRIGGER_SECRET_KEY', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'PROBELAUF', 'RECHNUNG_PROBELAUF']
const ausDatei = new Set()

/** .env bei jeder Anfrage frisch lesen, dann gelten Änderungen sofort. Werte aus der Shell haben Vorrang. */
function umgebungLaden() {
  for (const name of ausDatei) delete process.env[name]
  ausDatei.clear()
  if (!existsSync('.env')) return
  const werte = parseEnv(readFileSync('.env', 'utf8'))
  for (const name of NAMEN) {
    if (!werte[name] || process.env[name] !== undefined) continue
    process.env[name] = werte[name]
    ausDatei.add(name)
  }
}

async function antworten(req, res, next) {
  const name = /^\/api\/(bewerbung|kontakt|rechnung)\/?(\?|$)/.exec(req.url ?? '')?.[1]
  if (!name) return next()
  res.status = (code) => { res.statusCode = code; return res }
  res.json = (daten) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(daten)) }
  try {
    umgebungLaden()
    const teile = []
    for await (const teil of req) teile.push(teil)
    req.body = Buffer.concat(teile).toString('utf8')
    const { default: handler } = await import(pathToFileURL(resolve(`api/${name}.js`)).href)
    await handler(req, res)
  } catch (err) {
    console.error(`[${name}]`, err)
    res.status(500).json({ ok: false, error: 'Interner Fehler.', meldung: 'Interner Fehler.' })
  }
}

export const apiLokal = () => ({
  name: 'api-lokal',
  configureServer: (server) => void server.middlewares.use(antworten),
  configurePreviewServer: (server) => void server.middlewares.use(antworten),
})
