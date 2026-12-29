import bilder from '../bilder.json'
import { DEMO_ZEILE, FIRMA } from '../inhalt.js'
import Rechtstext, { Fehlt } from './Rechtstext.jsx'

const urheber = [...new Set(Object.values(bilder).map((b) => b.von).filter(Boolean))].sort()

export default function Impressum() {
  return (
    <Rechtstext titel="Impressum">
      <h2>Das Unternehmen gibt es nicht</h2>
      <p>{DEMO_ZEILE}. {FIRMA.name}, Anschrift, Personen, Geschichte und Stellen sind erfunden. Telefonnummer und Mailadressen führen nirgendwohin.</p>
      <h2>Betreiber dieser Demo</h2>
      <p><Fehlt>Name, Anschrift und E-Mail des Betreibers ergänzen</Fehlt></p>
      <h2>Bildnachweis</h2>
      <p>{urheber.join(', ')}. Die Fotos zeigen keine Arbeiten, Räume oder Personen des Unternehmens. Logo und Zeichnungen sind eigens für diese Demo entstanden.</p>
      <h2>Schriften und Symbole</h2>
      <p>Bricolage Grotesque, Instrument Sans und Noto Sans (SIL Open Font License), Lucide (ISC-Lizenz).</p>
    </Rechtstext>
  )
}
