import { z } from 'zod'
import {
  ANREDEN,
  BEWERBUNGSARTEN,
  EIGEN,
  ERLAUBTE_DATEITYPEN,
  FRAGEN,
  MAX_ANHAENGE,
  MAX_ANHANG_BYTES_GESAMT,
  POSITIONEN,
  SONSTIGES,
  base64Bytes,
  gueltigesGeburtsdatum,
} from './bewerbung-config.js'

z.config(z.locales.de())

const text = (max, { required = false } = {}) => {
  const s = z.string().trim().max(max)
  return required ? s.min(1, 'Pflichtfeld') : s.optional().default('')
}

export const anhangSchema = z.object({
  kind: z.enum(['anschreiben', 'lebenslauf', 'zeugnis']),
  name: z.string().trim().min(1).max(160),
  type: z.enum(ERLAUBTE_DATEITYPEN),
  data: z.string().regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Ungültige Datei'),
})

export const bewerbungSchema = z
  .object({
    art: z.enum(BEWERBUNGSARTEN),
    position: text(120, { required: true }),
    eintritt: text(60, { required: true }),
    person: z.object({
      anrede: z.enum(ANREDEN),
      vorname: text(80, { required: true }),
      nachname: text(80, { required: true }),
      geburtsdatum: z
        .string()
        .trim()
        .regex(/^\d{2}\.\d{2}\.\d{4}$/, 'Bitte ein gültiges Geburtsdatum angeben.')
        .refine(gueltigesGeburtsdatum, 'Bitte ein gültiges Geburtsdatum angeben.'),
      strasse: text(120, { required: true }),
      plz: z.string().trim().regex(/^\d{4,5}$/, 'PLZ ungültig'),
      ort: text(80, { required: true }),
      telefon: z.string().trim().min(5).max(40),
      email: z.email('E-Mail ungültig').max(160),
    }),
    antworten: z.record(z.string(), z.union([z.string().trim().max(3000), z.array(z.string().max(40)).max(10)])),
    anschreibenText: text(8000),
    anhaenge: z.array(anhangSchema).max(MAX_ANHAENGE),
    datenschutz: z.literal(true, { error: 'Bitte stimmen Sie zu.' }),
  })
  .superRefine((b, ctx) => {
    if (!POSITIONEN[b.art].includes(b.position)) {
      ctx.addIssue({ code: 'custom', path: ['position'], message: 'Unbekannte Position' })
    }

    for (const frage of FRAGEN[b.art]) {
      const v = b.antworten[frage.id]
      const leer = v === undefined || (Array.isArray(v) ? v.length === 0 : !v.trim())
      if (frage.required && leer) {
        ctx.addIssue({ code: 'custom', path: ['antworten', frage.id], message: `${frage.label}: Pflichtfeld` })
      }
      const eigen = b.antworten[frage.id + EIGEN]
      if (v === SONSTIGES ? typeof eigen !== 'string' || eigen.trim().length < 3 : eigen) {
        ctx.addIssue({ code: 'custom', path: ['antworten', frage.id + EIGEN], message: `${frage.label}: Bitte kurz beschreiben.` })
      }
      if (!leer && frage.options) {
        const werte = Array.isArray(v) ? v : [v]
        if (werte.some((w) => !frage.options.includes(w))) {
          ctx.addIssue({ code: 'custom', path: ['antworten', frage.id], message: `${frage.label}: ungültige Auswahl` })
        }
      }
    }
    const bekannt = new Set(FRAGEN[b.art].flatMap((f) => (f.options?.includes(SONSTIGES) ? [f.id, f.id + EIGEN] : [f.id])))
    for (const key of Object.keys(b.antworten)) {
      if (!bekannt.has(key)) {
        ctx.addIssue({ code: 'custom', path: ['antworten', key], message: 'Unbekanntes Feld' })
      }
    }

    const hatAnschreiben = b.anschreibenText.length >= 30 || b.anhaenge.some((a) => a.kind === 'anschreiben')
    if (!hatAnschreiben) {
      ctx.addIssue({
        code: 'custom',
        path: ['anschreibenText'],
        message: 'Bitte ein Anschreiben hochladen oder mindestens ein paar Sätze schreiben.',
      })
    }

    const gesamt = b.anhaenge.reduce((sum, a) => sum + base64Bytes(a.data), 0)
    if (gesamt > MAX_ANHANG_BYTES_GESAMT) {
      ctx.addIssue({ code: 'custom', path: ['anhaenge'], message: 'Die Anhänge sind insgesamt zu groß.' })
    }
  })

/** @typedef {import('zod').infer<typeof bewerbungSchema>} Bewerbung */
