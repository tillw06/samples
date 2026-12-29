/* Bewerbung: gemeinsame Konfiguration für Formular, Schnittstelle und Versand.
   Stellen und Fragen werden ausschließlich hier gepflegt. */

export const BEWERBUNGSARTEN = /** @type {const} */ (['vollzeit', 'teilzeit', 'ausbildung'])

export const ART_LABEL = {
  vollzeit: 'Vollzeit',
  teilzeit: 'Teilzeit',
  ausbildung: 'Ausbildung',
}

export const ART_BESCHREIBUNG = {
  vollzeit: 'Auf der Baustelle, in der Werkstatt oder in der Planung.',
  teilzeit: 'Mit festen Tagen, die zu Ihrem Alltag passen.',
  ausbildung: 'Lernen in der eigenen Lehrwerkstatt und an echten Häusern.',
}

/* Erfundene Stellen eines erfundenen Unternehmens */
export const POSITIONEN = {
  vollzeit: [
    'Maurer (m/w/d)',
    'Zimmerer (m/w/d)',
    'Beton- und Stahlbetonbauer (m/w/d)',
    'Bauleitung Umbau (m/w/d)',
    'Tragwerksplanung (m/w/d)',
    'Initiativbewerbung',
  ],
  teilzeit: [
    'Bauzeichner (m/w/d)',
    'Büro und Rechnungswesen (m/w/d)',
    'Werkstatt und Materiallager (m/w/d)',
    'Initiativbewerbung',
  ],
  ausbildung: [
    'Maurer (m/w/d)',
    'Zimmerer (m/w/d)',
    'Bauzeichner (m/w/d)',
    'Duales Studium Bauingenieurwesen (m/w/d)',
  ],
}

export const ANREDEN = /** @type {const} */ (['Herr', 'Frau', 'Divers', 'Keine Angabe'])

const FUEHRERSCHEIN = {
  id: 'fuehrerschein',
  label: 'Führerschein',
  type: 'multi',
  options: ['B', 'BE', 'C1', 'C1E', 'C', 'CE', 'Keinen'],
}

const MOTIVATION = {
  id: 'motivation',
  label: 'Warum möchten Sie zu uns?',
  type: 'textarea',
  required: true,
  placeholder: 'Zwei, drei Sätze reichen.',
}

const QUELLE = {
  id: 'quelle',
  label: 'Wie haben Sie von uns gehört?',
  type: 'select',
  options: ['Website', 'Social Media', 'Jobportal', 'Agentur für Arbeit', 'Empfehlung', 'Zeitung', 'Sonstiges'],
}

const BERUFSERFAHRUNG = [
  {
    id: 'abschluss',
    label: 'Höchster Abschluss',
    type: 'select',
    required: true,
    options: [
      'Ohne Abschluss',
      'Hauptschulabschluss',
      'Realschulabschluss',
      'Abitur / Fachabitur',
      'Abgeschlossene Berufsausbildung',
      'Meister / Techniker / Polier',
      'Studium (Bachelor / Master / Diplom)',
    ],
  },
  { id: 'beruf', label: 'Erlernter Beruf', type: 'text', placeholder: 'z. B. Zimmerin, Bauzeichner' },
  {
    id: 'erfahrung',
    label: 'Berufserfahrung',
    type: 'select',
    required: true,
    options: ['Keine', 'Unter 2 Jahre', '2–5 Jahre', '5–10 Jahre', 'Über 10 Jahre'],
  },
  FUEHRERSCHEIN,
  { id: 'gehalt', label: 'Gehaltsvorstellung', type: 'text', placeholder: 'z. B. 3.400 € brutto im Monat' },
]

/* Fragebogen je Bewerbungsart (Schritt 3 im Formular) */
export const FRAGEN = {
  vollzeit: [...BERUFSERFAHRUNG, MOTIVATION, QUELLE],
  teilzeit: [
    { id: 'stunden', label: 'Gewünschte Wochenstunden', type: 'text', required: true, placeholder: 'z. B. 20' },
    { id: 'arbeitszeiten', label: 'Welche Tage passen Ihnen?', type: 'text', placeholder: 'z. B. Dienstag bis Donnerstag' },
    ...BERUFSERFAHRUNG,
    MOTIVATION,
    QUELLE,
  ],
  ausbildung: [
    { id: 'schule', label: 'Aktuelle bzw. zuletzt besuchte Schule', type: 'text', required: true },
    {
      id: 'schulabschluss',
      label: '(Angestrebter) Schulabschluss',
      type: 'select',
      required: true,
      options: ['Hauptschulabschluss', 'Realschulabschluss', 'Fachhochschulreife', 'Abitur', 'Sonstiges'],
    },
    { id: 'abschlussjahr', label: 'Jahr des Schulabschlusses', type: 'text', required: true, placeholder: 'z. B. 2027' },
    {
      id: 'praktika',
      label: 'Was haben Sie schon gebaut oder ausprobiert?',
      type: 'textarea',
      placeholder: 'Praktikum, Ferienjob, selbst Gebautes',
    },
    FUEHRERSCHEIN,
    MOTIVATION,
    QUELLE,
  ],
}

/* Ausbildungsbeginn: die nächsten beiden Termine zum 1. August */
export function ausbildungsStarts(now = new Date()) {
  const first = now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear()
  return [`August ${first}`, `August ${first + 1}`]
}

/* Unterlagen */
export const ANHANG_ARTEN = {
  anschreiben: 'Anschreiben',
  lebenslauf: 'Lebenslauf',
  zeugnis: 'Zeugnis / Nachweis',
}

export const ERLAUBTE_DATEITYPEN = /** @type {const} */ (['application/pdf', 'image/jpeg', 'image/png'])
export const MAX_ANHAENGE = 6
/* Vercel-Funktionen nehmen max. 4,5 MB Request-Body an; Base64 vergrößert um ~33 %. */
export const MAX_ANHANG_BYTES_GESAMT = 2 * 1024 * 1024

export function base64Bytes(b64) {
  const len = b64.length
  if (!len) return 0
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0
  return Math.floor((len * 3) / 4) - padding
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

/* „Sonstiges“ bekommt ein eigenes Textfeld. Der Text steht in antworten[id + EIGEN]. */
export const SONSTIGES = 'Sonstiges'
export const EIGEN = '_eigen'
export const frageAntwort = (frage, antworten) => {
  const eigen = String(antworten[frage.id + EIGEN] ?? '').trim()
  return antworten[frage.id] === SONSTIGES && eigen ? `${SONSTIGES}: ${eigen}` : antwortText(antworten[frage.id])
}

/* Formatiert eine Antwort für PDF und E-Mail */
export function antwortText(value) {
  if (Array.isArray(value)) return value.length ? value.join(', ') : '–'
  return value && String(value).trim() ? String(value).trim() : '–'
}

/** TT.MM.JJJJ: existierendes Datum, nicht in der Zukunft, ab 1930 */
export function gueltigesGeburtsdatum(de) {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(de || '')
  if (!m) return false
  const [, d, mo, y] = m.map(Number)
  const dt = new Date(Date.UTC(y, mo - 1, d))
  return dt.getUTCDate() === d && dt.getUTCMonth() === mo - 1 && y >= 1930 && dt.getTime() <= Date.now()
}
