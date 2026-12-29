import { z } from 'zod'
import { ANLIEGEN, BEGINN, MAX_KONTAKT_ANHAENGE } from './kontakt-config.js'
import { ERLAUBTE_DATEITYPEN, MAX_ANHANG_BYTES_GESAMT, base64Bytes } from './bewerbung-config.js'

z.config(z.locales.de())


const frei = (max) => z.string().trim().max(max).optional().default('')

export const kontaktSchema = z
  .object({
    anliegen: z.enum(ANLIEGEN, { error: 'Bitte wählen.' }),
    anliegenText: frei(120),
    name: z.string().trim().min(2, 'Bitte einen Namen angeben.').max(100),
    email: z.string().trim().pipe(z.email('Bitte eine gültige E-Mail-Adresse angeben.').max(160)),
    telefon: frei(40),
    ort: frei(100),
    beginn: z.union([z.enum(BEGINN), z.literal('')]).optional().default(''),
    nachricht: z.string().trim().min(10, 'Bitte beschreiben Sie Ihr Vorhaben kurz.').max(4000),
    anhaenge: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(160),
          type: z.enum(ERLAUBTE_DATEITYPEN),
          data: z.string().regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Ungültige Datei'),
        })
      )
      .max(MAX_KONTAKT_ANHAENGE),
    datenschutz: z.literal(true, { error: 'Bitte stimmen Sie zu.' }),
  })
  .superRefine((k, ctx) => {
    if (k.anliegen === 'Sonstiges' && k.anliegenText.length < 3) ctx.addIssue({ code: 'custom', path: ['anliegenText'], message: 'Bitte kurz sagen, worum es geht.' })
    if (k.anhaenge.reduce((s, a) => s + base64Bytes(a.data), 0) > MAX_ANHANG_BYTES_GESAMT) ctx.addIssue({ code: 'custom', path: ['anhaenge'], message: 'Die Anhänge sind zusammen zu groß.' })
  })
