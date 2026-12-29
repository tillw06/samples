import { LegalPage } from '../lib.jsx'
import credits from '../credits.json'

export default function Impressum() {
  return (
    <LegalPage title="Impressum">
      <h2>Anbieter</h2>
      <p>Immergrund Gartenbau<br />Beispielstraße 12<br />22765 Hamburg</p>
      <h2>Kontakt</h2>
      <p>Telefon: 040 66969 120<br />E-Mail: hallo@immergrund.example</p>
      <h2>Vertretungsberechtigt</h2>
      <p>Name der vertretungsberechtigten Person ergänzen</p>
      <h2>Umsatzsteuer-ID und Registereintrag</h2>
      <p>Angaben ergänzen, falls vorhanden</p>
      <h2>Bildnachweis</h2>
      <p>Fotos über Unsplash: {credits.join(', ')}. Die Bilder zeigen keine Arbeiten oder Personen des Unternehmens.</p>
    </LegalPage>
  )
}
