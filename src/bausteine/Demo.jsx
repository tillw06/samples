/* Hinweis über jedem Formular und das versteckte Feld gegen Spam */
export function DemoHinweis({ onBeispiel }) {
  return (
    <div className="demo-hinweis">
      <p><strong>Demo: Bitte keine echten Daten eingeben.</strong> Alles landet in unserem Testpostfach und in einem Test-Ordner. Sie bekommen keine Mail.</p>
      <button type="button" onClick={onBeispiel}>Beispieldaten einsetzen</button>
    </div>
  )
}

export const Falle = ({ feld }) => (
  <div className="falle" aria-hidden="true"><label>Nicht ausfüllen<input ref={feld} type="text" name="firma_url" tabIndex={-1} autoComplete="off" /></label></div>
)

export const zustellText = ({ bestaetigung, drive }) =>
  `Das PDF ${drive ? 'liegt in unserem Testpostfach und in Google Drive' : 'liegt in unserem Testpostfach. Die Ablage in Google Drive hat nicht geklappt'}. ${bestaetigung ? 'Auch die Bestätigung, die sonst an Sie ginge, ist dort angekommen.' : 'Die Bestätigung, die sonst an Sie ginge, ließ sich nicht verschicken.'} An die eingetragene Adresse ging nichts.`

/** Schickt JSON an die eigene Schnittstelle. Wirft einen Fehler mit der Meldung vom Server. */
export async function sendeAn(pfad, daten) {
  const res = await fetch(pfad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten) }).catch(() => { throw new Error('Keine Antwort vom Server. Bitte prüfen Sie die Internetverbindung.') })
  const antwort = await res.json().catch(() => ({}))
  if (!res.ok || !antwort.ok) throw new Error(antwort.error || 'Das Senden hat nicht geklappt.')
  return antwort
}
