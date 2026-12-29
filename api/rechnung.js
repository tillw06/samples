/* POST /api/rechnung (Vercel-Funktion). Die eigentliche Prüfung steht in rechnung/server/api.ts. */
import { POST } from './_lib/rechnung.mjs'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ ok: false, meldung: 'Methode nicht erlaubt.' })
  }
  let body = ''
  try {
    // Vercel wirft hier selbst einen Fehler, wenn kein gültiges JSON ankommt
    body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? null)
  } catch {
    // leer lassen, POST() beantwortet das als ungültige Anfrage
  }
  const headers = Object.fromEntries(['origin', 'host', 'x-forwarded-host', 'x-forwarded-for'].filter((n) => req.headers[n]).map((n) => [n, String(req.headers[n])]))
  const antwort = await POST(new Request('http://localhost/api/rechnung', { method: 'POST', headers, body }))
  res.setHeader('Cache-Control', 'no-store')
  return res.status(antwort.status).json(await antwort.json())
}
