import { LegalPage } from '../lib.jsx'
import credits from '../credits.json'

export default function Impressum() {
  return (
    <LegalPage title="Impressum">
      <h2>Anbieter</h2>
      <p>Steckwerk Technikhandel<br />Beispielstraße 78<br />60316 Frankfurt am Main</p>
      <h2>Kontakt</h2>
      <p>Telefon: 069 90009 178<br />E-Mail: hallo@steckwerk.example</p>
      <h2>Vertretungsberechtigt</h2>
      <p>Name der vertretungsberechtigten Person ergänzen</p>
      <h2>Umsatzsteuer-ID und Registereintrag</h2>
      <p>Angaben ergänzen, falls vorhanden</p>
      <h2>Bildnachweis</h2>
      <p>Fotos über Unsplash: {credits.join(', ')}. Die Bilder zeigen keine Arbeiten oder Personen des Unternehmens.</p>
    </LegalPage>
  )
}
