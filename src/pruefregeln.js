/* Prüfregeln für Formulare. Der Server prüft zusätzlich selbst (shared/). */
export const SONSTIGES = 'Sonstiges'
export const EIGEN = '_eigen' // werte['thema_eigen'] gehört zu „Sonstiges“ im Feld thema

const text = (v) => String(v ?? '').trim()

/* Liefert { feldId: 'Meldung' }. Leerzeichen gelten als leer, auch freiwillige Felder müssen stimmen, wenn etwas drinsteht. */
export function pruefe(felder, werte) {
  const fehler = {}
  for (const f of felder) {
    const roh = werte[f.id]
    if (f.typ === 'haken') { if (f.pflicht && roh !== true) fehler[f.id] = f.fehlt ?? 'Bitte zustimmen.'; continue }
    const mehrere = Array.isArray(roh)
    const wert = mehrere ? '' : text(roh)
    if (mehrere ? !roh.length : !wert) {
      if (f.pflicht) fehler[f.id] = f.fehlt ?? (['auswahl', 'mehrfach', 'liste'].includes(f.typ) ? 'Bitte etwas auswählen.' : f.typ === 'email' ? 'Bitte Ihre E-Mail-Adresse eintragen.' : f.typ === 'dateien' ? 'Bitte eine Datei auswählen.' : 'Bitte ausfüllen.')
      continue
    }
    if ((mehrere ? roh.includes(SONSTIGES) : wert === SONSTIGES) && text(werte[f.id + EIGEN]).length < 3) { fehler[f.id + EIGEN] = 'Bitte kurz beschreiben.'; continue }
    if (f.typ === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wert)) fehler[f.id] = 'Diese E-Mail-Adresse ist nicht vollständig.'
    if (f.typ === 'tel' && wert.replace(/\D/g, '').length < 6) fehler[f.id] = 'Diese Telefonnummer ist zu kurz.'
    if (f.typ === 'plz' && !/^\d{5}$/.test(wert)) fehler[f.id] = 'Bitte fünf Ziffern eintragen.'
    if (f.min && wert.length < f.min) fehler[f.id] = `Bitte mindestens ${f.min} Zeichen schreiben.`
  }
  return fehler
}
