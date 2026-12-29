import { useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, Check, CircleAlert, Upload, X } from 'lucide-react'
import { EIGEN, SONSTIGES, pruefe } from '../pruefregeln.js'
import { SeitenLink } from '../Uebergang.jsx'
import { Falle } from './Demo.jsx'

const AUTO = { name: 'name', email: 'email', tel: 'tel', telefon: 'tel', strasse: 'street-address', plz: 'postal-code', ort: 'address-level2' }

function Fehler({ id, children }) {
  return children ? <p className="fehler" id={id}><CircleAlert size={17} aria-hidden="true" />{children}</p> : null
}

/* Ein Feld. typ: text, email, tel, plz, datum, lang (mehrzeilig), auswahl (eins), mehrfach, liste (Aufklappliste), dateien, haken.
   Auswahl, Mehrfach und Liste bekommen von selbst „Sonstiges“ mit eigenem Textfeld, außer bei sonstiges: false. */
function Feld({ f, werte, setze, fehler }) {
  const id = useId()
  const wert = werte[f.id]
  const mitSonst = ['auswahl', 'mehrfach', 'liste'].includes(f.typ) && f.sonstiges !== false
  const optionen = mitSonst ? [...f.optionen.filter((o) => o !== SONSTIGES), SONSTIGES] : f.optionen
  const sonstOffen = mitSonst && (Array.isArray(wert) ? wert.includes(SONSTIGES) : wert === SONSTIGES)
  const meldung = fehler[f.id]
  const hilfe = { 'aria-invalid': meldung ? true : undefined, 'aria-describedby': meldung ? `${id}-f` : undefined }
  const name = <>{f.label}{!f.pflicht && <span> (freiwillig)</span>}</>
  const eigen = sonstOffen && (
    <div className="feld erscheinen">
      <label className="feld-name" htmlFor={`${id}-e`}>{f.eigenLabel ?? 'Was genau?'}</label>
      <input id={`${id}-e`} value={werte[f.id + EIGEN] ?? ''} onChange={(e) => setze({ [f.id + EIGEN]: e.target.value })} aria-invalid={fehler[f.id + EIGEN] ? true : undefined} aria-describedby={fehler[f.id + EIGEN] ? `${id}-ef` : undefined} maxLength={300} />
      <Fehler id={`${id}-ef`}>{fehler[f.id + EIGEN]}</Fehler>
    </div>
  )
  const breite = f.halb ? '' : 'feld-breit'

  if (f.typ === 'auswahl' || f.typ === 'mehrfach') {
    const mehrfach = f.typ === 'mehrfach'
    const an = (o) => (mehrfach ? (wert ?? []).includes(o) : wert === o)
    const klick = (o) => setze({ [f.id]: mehrfach ? (an(o) ? wert.filter((x) => x !== o) : [...(wert ?? []), o]) : o })
    return (
      <div className={`grid gap-3 ${breite}`}>
        <fieldset className="feld" aria-describedby={hilfe['aria-describedby']} data-auswahl>
          <legend className="feld-name mb-2">{name}</legend>
          <div className="wahl">{optionen.map((o) => <label key={o}><input type={mehrfach ? 'checkbox' : 'radio'} name={id} checked={an(o)} onChange={() => klick(o)} aria-invalid={hilfe['aria-invalid']} /><span>{o}</span></label>)}</div>
          <Fehler id={`${id}-f`}>{meldung}</Fehler>
        </fieldset>
        {eigen}
      </div>
    )
  }
  if (f.typ === 'liste') return (
    <div className={`grid gap-3 ${breite}`} data-auswahl>
      <div className="feld"><label className="feld-name" htmlFor={id}>{name}</label>
        <select id={id} value={wert ?? ''} onChange={(e) => setze({ [f.id]: e.target.value })} {...hilfe}><option value="">Bitte wählen</option>{optionen.map((o) => <option key={o}>{o}</option>)}</select>
        <Fehler id={`${id}-f`}>{meldung}</Fehler></div>
      {eigen}
    </div>
  )
  if (f.typ === 'dateien') return <Dateien f={f} id={id} name={name} dateien={wert ?? []} setze={(d) => setze({ [f.id]: d })} meldung={meldung} hilfe={hilfe} />
  if (f.typ === 'haken') return (
    <div className="feld feld-breit">
      <label className="haken"><input type="checkbox" checked={wert === true} onChange={(e) => setze({ [f.id]: e.target.checked })} {...hilfe} /><span>{f.label}</span></label>
      <Fehler id={`${id}-f`}>{meldung}</Fehler>
    </div>
  )
  const gemeinsam = { id, value: wert ?? '', onChange: (e) => setze({ [f.id]: e.target.value }), placeholder: f.platzhalter, ...hilfe }
  return (
    <div className={`feld ${breite}`}>
      <label className="feld-name" htmlFor={id}>{name}</label>
      {f.typ === 'lang'
        ? <textarea rows={4} maxLength={3000} {...gemeinsam} />
        : <input type={{ email: 'email', tel: 'tel', datum: 'date' }[f.typ] ?? 'text'} inputMode={f.typ === 'plz' ? 'numeric' : undefined} autoComplete={f.auto ?? AUTO[f.id] ?? AUTO[f.typ]} maxLength={160} {...gemeinsam} />}
      <Fehler id={`${id}-f`}>{meldung}</Fehler>
    </div>
  )
}

function Dateien({ f, id, name, dateien, setze, meldung, hilfe }) {
  const [hinweis, setHinweis] = useState('')
  const { hoechstens = 5, mb = 8 } = f
  const dazu = (liste) => {
    const passt = [...liste].filter((d) => (d.type.startsWith('image/') || d.type === 'application/pdf') && d.size <= mb * 1048576)
    const alle = [...dateien, ...passt]
    setHinweis(passt.length < liste.length ? `Möglich sind Bilder und PDF bis ${mb} MB.` : alle.length > hoechstens ? `Möglich sind höchstens ${hoechstens} Dateien.` : '')
    setze(alle.slice(0, hoechstens))
  }
  return (
    <div className="feld feld-breit">
      <span className="feld-name" id={`${id}-n`}>{name}</span>
      <label className="ablage" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); dazu(e.dataTransfer.files) }}>
        <Upload size={20} className="shrink-0" aria-hidden="true" /><span>{f.platzhalter ?? `Auswählen oder hierher ziehen, höchstens ${hoechstens}`}</span>
        <input type="file" multiple accept="image/*,application/pdf" className="sr-only" aria-labelledby={`${id}-n`} onChange={(e) => { dazu(e.target.files); e.target.value = '' }} {...hilfe} />
      </label>
      {hinweis && <p role="status">{hinweis}</p>}
      <Fehler id={`${id}-f`}>{meldung}</Fehler>
      {dateien.length > 0 && <ul>{dateien.map((d, i) => <li key={i} className="flex items-center justify-between gap-3"><span className="truncate">{d.name}</span><button type="button" className="grid h-11 w-11 shrink-0 place-items-center" aria-label={`${d.name} entfernen`} onClick={() => setze(dateien.filter((_, k) => k !== i))}><X size={17} aria-hidden="true" /></button></li>)}</ul>}
    </div>
  )
}

/* schritte   [{ titel, felder }]. Bei einem Schritt ein normales Formular, bei mehreren mit „Weiter“ und Fortschritt.
              Weiter geht es erst, wenn alle Pflichtfelder des Schritts stimmen.
   werte, setWerte  liegen außen, damit Kalender und Berater etwas eintragen können
   oben       steht über den Feldern, z. B. der gewählte Termin
   onSenden   async (werte, { firma_url, ausfuellzeitMs }) => Text für die Danke-Ansicht. Wirft sie einen Fehler, bleibt alles stehen
              und der Besucher sieht die Meldung. „Danke“ erscheint nur, wenn wirklich gesendet wurde. */
export default function Formular({ schritte, werte, setWerte, oben, onSenden, knopf = 'Anfrage senden', danke = 'Vielen Dank!' }) {
  const [nr, setNr] = useState(0)
  const [versucht, setVersucht] = useState(false)
  const [stand, setStand] = useState('bereit') // bereit, sendet, fertig, fehler
  const [text, setText] = useState('')
  const geoeffnet = useRef(Date.now())
  const falle = useRef(null)
  const formular = useRef(null)
  const fertig = useRef(null)
  const kopf = useRef(null)
  const { felder, titel } = schritte[nr]
  const letzter = nr === schritte.length - 1
  const fehler = versucht ? pruefe(felder, werte) : {}
  const offen = Object.keys(fehler).length
  const setze = (neu) => setWerte((w) => ({ ...w, ...neu }))
  const springe = (n) => { setNr(n); setVersucht(false); requestAnimationFrame(() => kopf.current?.focus()) }
  useEffect(() => { if (stand === 'fertig') fertig.current?.focus() }, [stand])

  const weiter = async (e) => {
    e.preventDefault()
    if (stand === 'sendet') return
    if (Object.keys(pruefe(felder, werte)).length) {
      setVersucht(true)
      requestAnimationFrame(() => formular.current.querySelector('[aria-invalid=true]')?.focus())
      return
    }
    if (!letzter) return springe(nr + 1)
    setStand('sendet')
    try {
      setText(await onSenden(werte, { firma_url: falle.current?.value ?? '', ausfuellzeitMs: Date.now() - geoeffnet.current }))
      setStand('fertig')
    } catch (grund) {
      setText(grund.message)
      setStand('fehler')
    }
  }

  if (stand === 'fertig') return (
    <div ref={fertig} tabIndex={-1} role="status" className="erscheinen grid min-h-[20rem] content-center justify-items-start gap-4">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-akzent text-akzent-schrift"><Check size={30} aria-hidden="true" /></span>
      <h3 className="titel-3">{danke}</h3>
      <p className="max-w-xl">{text}</p>
      <button type="button" className="textlink" onClick={() => { setStand('bereit'); setNr(0); setVersucht(false); setWerte({}); geoeffnet.current = Date.now() }}>Neue Anfrage</button>
    </div>
  )

  return (
    <form ref={formular} className="formular" noValidate onSubmit={weiter} data-formular>
      {schritte.length > 1 && (
        <div>
          <p className="text-leise">Schritt {nr + 1} von {schritte.length}</p>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">{schritte.map((s, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= nr ? 'bg-akzent' : 'bg-linie'}`} />)}</div>
        </div>
      )}
      {titel && <h3 ref={kopf} tabIndex={-1} className="titel-3">{titel}</h3>}
      {oben}
      <Falle feld={falle} />
      <div className="formular-felder" key={nr}>{felder.map((f) => <Feld key={f.id} f={f} werte={werte} setze={setze} fehler={fehler} />)}</div>
      <div role="status">{offen > 0 && <p className="font-semibold">{offen === 1 ? 'Eine Angabe fehlt noch oder stimmt nicht.' : `${offen} Angaben fehlen noch oder stimmen nicht.`}</p>}</div>
      {stand === 'fehler' && <p role="alert" className="rounded-feld border-[1.5px] border-current p-4"><strong>{text}</strong> Ihre Angaben sind noch da.</p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {nr > 0 && <button type="button" className="knopf knopf-linie" onClick={() => springe(nr - 1)}><ArrowLeft size={18} aria-hidden="true" />Zurück</button>}
        <button className="knopf" aria-disabled={stand === 'sendet'}>{stand === 'sendet' ? 'Wird gesendet …' : letzter ? knopf : 'Weiter'}</button>
      </div>
      {letzter && <p className="text-[.95rem] text-leise">Wie wir mit Ihren Angaben umgehen, steht in der <SeitenLink to="/datenschutz" className="underline underline-offset-4">Datenschutzerklärung</SeitenLink>.</p>}
    </form>
  )
}
