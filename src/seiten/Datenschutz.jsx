import Rechtstext, { Fehlt } from './Rechtstext.jsx'

/* Beschreibt genau das, was diese Demo tut. Kommt ein Dienst dazu, hier ergänzen. */
export default function Datenschutz() {
  return (
    <Rechtstext titel="Datenschutz">
      <h2>Bitte keine echten Daten</h2>
      <p>Diese Website ist eine Vorführung. Tragen Sie in die Formulare nur erfundene Angaben ein. Der Knopf „Beispieldaten einsetzen“ füllt sie für Sie aus.</p>
      <h2>Verantwortlich</h2>
      <p><Fehlt>Name, Anschrift und E-Mail des Betreibers ergänzen</Fehlt></p>
      <h2>Was beim Absenden passiert</h2>
      <p>Bewerbung, Anfrage und Rechnung verschicken wirklich etwas: Aus Ihren Angaben und Dateien entsteht ein PDF. Es geht per E-Mail an ein Testpostfach des Betreibers und wird in dessen Google Drive abgelegt. An die eingetragenen Adressen wird nichts verschickt. Grundlage ist Ihre Einwilligung (Art. 6 Abs. 1 Buchst. a DSGVO), die Sie jederzeit widerrufen können.</p>
      <p>Daran sind diese Dienste beteiligt:</p>
      <ul className="list-disc pl-6">
        <li>Vercel liefert die Website aus und nimmt die Formulare entgegen.</li>
        <li>Composio verbindet die Website mit dem Google-Konto.</li>
        <li>Google (Gmail und Drive) verschickt und speichert die Mails und PDFs.</li>
        <li>Trigger.dev verarbeitet Rechnungen und zeigt den Versandstatus an.</li>
        <li>Upstash zählt die Sendungen.</li>
      </ul>
      <p>Diese Anbieter können Daten auch in den USA verarbeiten. <Fehlt>Speicherdauer im Testpostfach und in Google Drive ergänzen</Fehlt></p>
      <h2>Schutz vor Missbrauch</h2>
      <p>Damit niemand massenhaft sendet, zählen wir Sendungen je Anschluss. Gespeichert wird nur ein Prüfwert Ihrer IP-Adresse, nicht die Adresse selbst. Er wird nach 10 Minuten gelöscht.</p>
      <h2>Speicher im Browser</h2>
      <p>Die Rechnungsseite merkt sich in Ihrem Browser Absender, benutzte Rechnungsnummern, verschickte Abschläge und eine zufällige Kennung gegen doppelten Versand. Cookies und Statistik-Dienste gibt es nicht.</p>
      <h2>Aufruf der Website</h2>
      <p>Vercel verarbeitet beim Aufruf technische Daten wie IP-Adresse und Uhrzeit. Schriften und Bilder liegen auf demselben Server, dafür wird kein weiterer Anbieter angefragt.</p>
      <h2>Ihre Rechte</h2>
      <p>Sie können Auskunft, Berichtigung, Löschung, Einschränkung und Übertragung Ihrer Daten verlangen, der Verarbeitung widersprechen und sich bei einer Datenschutz-Aufsichtsbehörde beschweren.</p>
    </Rechtstext>
  )
}
