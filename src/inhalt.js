/* Alle Angaben zum Unternehmen an einer Stelle. Alles ist erfunden.
   Dieselben Angaben für PDF und Mail stehen in server/marke.ts und rechnung/server/firma.ts. */
import { ART_LABEL, BEWERBUNGSARTEN } from '../shared/bewerbung-config.js'

export const FIRMA = {
  name: 'Lohbrück Bau',
  zusatz: 'Umbau und Sanierung aus einer alten Gerberei',
  demo: true,
  telefon: { text: '030 23125 140', link: 'tel:+493023125140' },
  email: 'hallo@lohbrueck-bau.example',
  strasse: 'Am Gerbersteg 4',
  ort: '07806 Neustadt an der Orla',
}
export const DEMO_ZEILE = 'Demo-Projekt – fiktives Unternehmen'

export const NAVI = [
  ['Was kann bleiben?', '#bestand'],
  ['Leistungen', '#leistungen'],
  ['Gerberei', '#gerberei'],
  ['Karriere', '#karriere', BEWERBUNGSARTEN.map((art) => [ART_LABEL[art], `/bewerbung?art=${art}`])],
  ['Rechnungen', '/rechnung'],
]
