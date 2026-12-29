import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert, FileText, Loader2, Upload, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import {
  ANREDEN, ART_BESCHREIBUNG, ART_LABEL, BEWERBUNGSARTEN, EIGEN, FRAGEN, MAX_ANHAENGE, MAX_ANHANG_BYTES_GESAMT, POSITIONEN, SONSTIGES,
  ausbildungsStarts, formatBytes, frageAntwort, gueltigesGeburtsdatum,
} from '../../shared/bewerbung-config.js'
import { NAVI } from '../inhalt.js'
import { verarbeiteDatei } from '../dateien.js'
import { SeitenLink } from '../Uebergang.jsx'
import { DemoHinweis, Falle, sendeAn, zustellText } from '../bausteine/Demo.jsx'
import Footer from '../bausteine/Footer.jsx'
import Navigation from '../bausteine/Navigation.jsx'

const SCHRITTE = ['Stelle', 'Person', 'Fragen', 'Unterlagen', 'Prüfen']
const MIN_ANSCHREIBEN = 30
const PFLICHT = 'Bitte ausfüllen.'
const isoZuDe = (iso) => (iso ? iso.split('-').reverse().join('.') : '')
const leer = (v) => v === undefined || v === null || (Array.isArray(v) ? !v.length : !String(v).trim())
const PERSON = { anrede: '', vorname: '', nachname: '', geburtsdatum: '', strasse: '', plz: '', ort: '', telefon: '', email: '' }
const anfang = (art) => ({
  art: BEWERBUNGSARTEN.includes(art) ? art : 'vollzeit', position: '', eintrittModus: 'sofort', eintrittDatum: '', ausbildungsstart: '',
  person: PERSON, antworten: {}, anschreibenModus: 'upload', anschreibenText: '', anhaenge: [], datenschutz: false,
})
const BEISPIEL_ANTWORTEN = {
  abschluss: 'Abgeschlossene Berufsausbildung', beruf: 'Zimmerin', erfahrung: '5–10 Jahre', fuehrerschein: ['B'], gehalt: '3.400 € brutto im Monat',
  motivation: 'Ich repariere lieber alte Dachstühle, als neue zu montieren.', quelle: 'Website', stunden: '24', arbeitszeiten: 'Dienstag bis Donnerstag',
  schule: 'Regelschule Beispielstadt', schulabschluss: 'Realschulabschluss', abschlussjahr: '2027', praktika: 'Zwei Wochen Praktikum auf einer Baustelle.',
}

function eintrittText(f) {
  if (f.art === 'ausbildung') return f.ausbildungsstart
  return f.eintrittModus === 'sofort' ? 'Ab sofort' : f.eintrittDatum ? `Ab ${isoZuDe(f.eintrittDatum)}` : ''
}

function pruefeSchritt(schritt, f) {
  const e = {}
  if (schritt === 0) {
    if (!f.position) e.position = 'Bitte eine Stelle wählen.'
    if (f.art === 'ausbildung' ? !f.ausbildungsstart : f.eintrittModus === 'datum' && !f.eintrittDatum) e.eintritt = 'Bitte einen Beginn wählen.'
  }
  if (schritt === 1) {
    const p = f.person
    if (!p.anrede) e.anrede = 'Bitte wählen.'
    for (const k of ['vorname', 'nachname', 'strasse', 'ort']) if (!p[k].trim()) e[k] = PFLICHT
    if (!gueltigesGeburtsdatum(isoZuDe(p.geburtsdatum))) e.geburtsdatum = 'Bitte ein gültiges Geburtsdatum eintragen.'
    if (!/^\d{4,5}$/.test(p.plz.trim())) e.plz = 'Bitte die Postleitzahl prüfen.'
    if (p.telefon.replace(/\D/g, '').length < 5) e.telefon = 'Diese Telefonnummer ist zu kurz.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(p.email.trim())) e.email = 'Diese E-Mail-Adresse ist nicht vollständig.'
  }
  if (schritt === 2) for (const frage of FRAGEN[f.art]) {
    if (frage.required && leer(f.antworten[frage.id])) e[frage.id] = frage.options ? 'Bitte wählen.' : PFLICHT
    if (f.antworten[frage.id] === SONSTIGES && String(f.antworten[frage.id + EIGEN] ?? '').trim().length < 3) e[frage.id + EIGEN] = 'Bitte kurz beschreiben.'
  }
  if (schritt === 3) {
    if (f.anschreibenModus === 'upload' && !f.anhaenge.some((a) => a.kind === 'anschreiben')) e.anschreiben = 'Bitte ein Anschreiben auswählen oder „Hier schreiben“ nehmen.'
    if (f.anschreibenModus === 'text' && f.anschreibenText.trim().length < MIN_ANSCHREIBEN) e.anschreiben = `Bitte mindestens ${MIN_ANSCHREIBEN} Zeichen schreiben.`
  }
  if (schritt === 4 && !f.datenschutz) e.datenschutz = 'Bitte zustimmen.'
  return e
}

/* Kleine Bausteine */
const Fehler = ({ id, children }) => (children ? <p className="fehler" id={id}><CircleAlert size={17} aria-hidden="true" />{children}</p> : null)
const hilfe = (id, fehler) => ({ 'aria-invalid': fehler ? true : undefined, 'aria-describedby': fehler ? `${id}-f` : undefined })

function Eingabe({ id, label, frei, breit, fehler, wert, setze, lang, ...rest }) {
  const Feld = lang ? 'textarea' : 'input'
  return (
    <div className={`feld ${breit || lang ? 'feld-breit' : ''}`}>
      <label className="feld-name" htmlFor={id}>{label}{frei && <span> (freiwillig)</span>}</label>
      <Feld id={id} value={wert ?? ''} onChange={(e) => setze(e.target.value)} maxLength={lang ? 3000 : 120} rows={lang ? 4 : undefined} {...rest} {...hilfe(id, fehler)} />
      <Fehler id={`${id}-f`}>{fehler}</Fehler>
    </div>
  )
}
function Wahl({ id, label, frei, optionen, wert, setze, fehler, mehrere }) {
  return (
    <fieldset className="feld feld-breit" aria-describedby={fehler ? `${id}-f` : undefined}>
      <legend className="feld-name mb-2">{label}{frei && <span> (freiwillig)</span>}</legend>
      <div className="wahl">{optionen.map((o) => {
        const [w, text] = Array.isArray(o) ? o : [o, o]
        return <label key={w}><input type={mehrere ? 'checkbox' : 'radio'} name={id} checked={mehrere ? (wert ?? []).includes(w) : wert === w} onChange={() => setze(w)} aria-invalid={fehler ? true : undefined} /><span>{text}</span></label>
      })}</div>
      <Fehler id={`${id}-f`}>{fehler}</Fehler>
    </fieldset>
  )
}
function Frage({ f, antworten, setze, fehler }) {
  const wert = antworten[f.id]
  if (f.type === 'multi') return <Wahl id={f.id} label={f.label} frei={!f.required} optionen={f.options} wert={wert} fehler={fehler[f.id]} mehrere setze={(o) => {
    const ohne = (wert ?? []).filter((x) => x !== 'Keinen')
    setze(f.id, o === 'Keinen' ? (wert?.includes(o) ? [] : [o]) : ohne.includes(o) ? ohne.filter((x) => x !== o) : [...ohne, o])
  }} />
  if (f.type !== 'select') return <Eingabe id={f.id} label={f.label} frei={!f.required} lang={f.type === 'textarea'} placeholder={f.placeholder} wert={wert} setze={(v) => setze(f.id, v)} fehler={fehler[f.id]} />
  return (
    <>
      <div className="feld">
        <label className="feld-name" htmlFor={f.id}>{f.label}{!f.required && <span> (freiwillig)</span>}</label>
        <select id={f.id} value={wert ?? ''} onChange={(e) => setze(f.id, e.target.value)} {...hilfe(f.id, fehler[f.id])}><option value="">Bitte wählen</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
        <Fehler id={`${f.id}-f`}>{fehler[f.id]}</Fehler>
      </div>
      {wert === SONSTIGES && <Eingabe id={f.id + EIGEN} label="Was genau?" wert={antworten[f.id + EIGEN]} setze={(v) => setze(f.id + EIGEN, v)} fehler={fehler[f.id + EIGEN]} />}
    </>
  )
}
function Ablage({ id, titel, text, mehrere, laedt, dateien, dazu, weg }) {
  return (
    <div className="feld feld-breit">
      <span className="feld-name" id={`${id}-n`}>{titel}</span>
      <label className="ablage" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); dazu(e.dataTransfer.files) }}>
        {laedt ? <Loader2 size={20} className="shrink-0 animate-spin" aria-hidden="true" /> : <Upload size={20} className="shrink-0" aria-hidden="true" />}
        <span>{laedt ? 'Wird vorbereitet …' : text}</span>
        <input id={id} type="file" multiple={mehrere} accept="application/pdf,image/*" className="sr-only" aria-labelledby={`${id}-n`} onChange={(e) => { dazu(e.target.files); e.target.value = '' }} />
      </label>
      {dateien.length > 0 && <ul>{dateien.map((d) => (
        <li key={d.id} className="flex items-center gap-3 border-b border-linie"><FileText size={18} className="shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{d.name}</span><span className="text-leise">{formatBytes(d.size)}</span><button type="button" className="grid h-11 w-11 shrink-0 place-items-center" aria-label={`${d.name} entfernen`} onClick={() => weg(d.id)}><X size={17} aria-hidden="true" /></button></li>
      ))}</ul>}
    </div>
  )
}
function Uebersicht({ titel, zeilen, bearbeiten }) {
  return (
    <section className="border-t-2 border-tinte pt-3">
      <div className="flex items-center justify-between gap-4"><h3 className="titel-3">{titel}</h3><button type="button" className="textlink" onClick={bearbeiten} aria-label={`${titel} ändern`}>Ändern</button></div>
      <dl className="mt-1 grid gap-x-6 gap-y-1 sm:grid-cols-[14rem_1fr]">{zeilen.map(([k, v]) => <div key={k} className="contents"><dt className="text-leise max-sm:mt-2">{k}</dt><dd className="whitespace-pre-line break-words">{v}</dd></div>)}</dl>
    </section>
  )
}

export default function Bewerbung() {
  const [suche, setSuche] = useSearchParams()
  const artImLink = suche.get('art')
  const [f, setF] = useState(() => anfang(artImLink))
  const [schritt, setSchritt] = useState(0)
  const [erreicht, setErreicht] = useState(0)
  const [fehler, setFehler] = useState({})
  const [dateiFehler, setDateiFehler] = useState('')
  const [laedt, setLaedt] = useState({})
  const [stand, setStand] = useState('bereit') // bereit, sendet, fertig, fehler
  const [text, setText] = useState('')
  const geoeffnet = useRef(Date.now())
  const falle = useRef(null)
  const formular = useRef(null)
  const kopf = useRef(null)
  const fertig = useRef(null)
  // Aktueller Stand der Anhänge: gleichzeitige Uploads lesen hier, nicht aus einem alten Render
  const anhaenge = useRef(f.anhaenge)
  anhaenge.current = f.anhaenge
  const beschaeftigt = Object.values(laedt).some((n) => n > 0)
  const termine = useMemo(() => ausbildungsStarts(), [])
  const letzter = schritt === SCHRITTE.length - 1

  useEffect(() => {
    const vorher = document.title
    document.title = 'Bewerbung | Lohbrück Bau'
    return () => { document.title = vorher }
  }, [])
  // Wechsel der Art über das Menü oder die Auswahl
  useEffect(() => {
    if (!BEWERBUNGSARTEN.includes(artImLink) || artImLink === f.art) return
    setF((a) => ({ ...a, art: artImLink, position: POSITIONEN[artImLink].includes(a.position) ? a.position : '', antworten: {} }))
    setSchritt(0)
    setErreicht(0)
    setFehler({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artImLink])
  useEffect(() => { if (stand === 'fertig') { fertig.current.focus({ preventScroll: true }); window.scrollTo({ top: 0 }) } }, [stand])

  const setze = (neu) => setF((a) => ({ ...a, ...neu }))
  const setzePerson = (k, v) => setF((a) => ({ ...a, person: { ...a.person, [k]: v } }))
  const setzeAntwort = (k, v) => setF((a) => ({ ...a, antworten: { ...a.antworten, [k]: v } }))
  const geheZu = (n) => {
    setSchritt(n)
    setFehler({})
    requestAnimationFrame(() => { kopf.current?.focus({ preventScroll: true }); formular.current?.scrollIntoView() })
  }
  const zeigeFehler = (e) => {
    setFehler(e)
    requestAnimationFrame(() => formular.current?.querySelector('[aria-invalid=true]')?.focus())
  }
  const weiter = () => {
    const e = pruefeSchritt(schritt, f)
    if (Object.keys(e).length) return zeigeFehler(e)
    setErreicht((m) => Math.max(m, schritt + 1))
    geheZu(schritt + 1)
  }

  const beispiel = () => {
    const bekannt = new Set(FRAGEN[f.art].map((x) => x.id))
    setze({
      position: POSITIONEN[f.art][1], ausbildungsstart: termine[0],
      person: { anrede: 'Keine Angabe', vorname: 'Mika', nachname: 'Beispiel', geburtsdatum: f.art === 'ausbildung' ? '2010-09-02' : '1994-03-14', strasse: 'Beispielgasse 3', plz: '07743', ort: 'Jena', telefon: '030 23125 141', email: 'mika@example.com' },
      antworten: Object.fromEntries(Object.entries(BEISPIEL_ANTWORTEN).filter(([k]) => bekannt.has(k))),
      anschreibenModus: 'text', anschreibenText: 'Guten Tag,\n\nich arbeite gern an alten Häusern, bei denen man erst nach dem Öffnen der Decke sieht, was zu tun ist. Ich freue mich auf ein Gespräch.',
    })
    setFehler({})
  }

  const dazu = async (liste, kind) => {
    setDateiFehler('')
    const gewaehlt = [...(liste ?? [])]
    if (!gewaehlt.length) return
    const zaehle = (d) => setLaedt((l) => ({ ...l, [kind]: (l[kind] ?? 0) + d }))
    zaehle(1)
    try {
      const neu = []
      for (const datei of kind === 'zeugnis' ? gewaehlt : gewaehlt.slice(0, 1)) neu.push({ ...(await verarbeiteDatei(datei)), kind, id: crypto.randomUUID() })
      const alle = [...(kind === 'zeugnis' ? anhaenge.current : anhaenge.current.filter((a) => a.kind !== kind)), ...neu]
      if (alle.length > MAX_ANHAENGE) throw new Error(`Möglich sind höchstens ${MAX_ANHAENGE} Dateien.`)
      const summe = alle.reduce((s, a) => s + a.size, 0)
      if (summe > MAX_ANHANG_BYTES_GESAMT) throw new Error(`Die Dateien wären zusammen ${formatBytes(summe)} groß, erlaubt sind ${formatBytes(MAX_ANHANG_BYTES_GESAMT)}.`)
      anhaenge.current = alle
      setze({ anhaenge: alle })
      if (kind === 'anschreiben') setFehler((e) => ({ ...e, anschreiben: undefined }))
    } catch (grund) {
      setDateiFehler(grund.message)
    } finally {
      zaehle(-1)
    }
  }
  const weg = (id) => setF((a) => ({ ...a, anhaenge: a.anhaenge.filter((x) => x.id !== id) }))

  const senden = async (e) => {
    e.preventDefault()
    if (stand === 'sendet' || beschaeftigt) return
    if (!letzter) return weiter()
    for (const s of [4, 0, 1, 2, 3]) {
      const neu = pruefeSchritt(s, f)
      if (Object.keys(neu).length) { if (s !== 4) geheZu(s); return zeigeFehler(neu) }
    }
    setStand('sendet')
    try {
      const eigenErlaubt = (k) => !k.endsWith(EIGEN) || f.antworten[k.slice(0, -EIGEN.length)] === SONSTIGES
      const ergebnis = await sendeAn('/api/bewerbung', {
        art: f.art, position: f.position, eintritt: eintrittText(f),
        person: { ...f.person, geburtsdatum: isoZuDe(f.person.geburtsdatum) },
        antworten: Object.fromEntries(Object.entries(f.antworten).filter(([k, v]) => !leer(v) && eigenErlaubt(k))),
        anschreibenText: f.anschreibenModus === 'text' ? f.anschreibenText : '',
        anhaenge: f.anhaenge.filter((a) => f.anschreibenModus === 'upload' || a.kind !== 'anschreiben').map(({ kind, name, type, data }) => ({ kind, name, type, data })),
        datenschutz: true, firma_url: falle.current?.value ?? '', ausfuellzeitMs: Date.now() - geoeffnet.current,
      })
      setText(zustellText(ergebnis))
      setStand('fertig')
    } catch (grund) {
      setText(grund.message)
      setStand('fehler')
    }
  }

  const dateien = (kind) => f.anhaenge.filter((a) => a.kind === kind)
  const person = (k, label, mehr) => <Eingabe id={k} label={label} wert={f.person[k]} setze={(v) => setzePerson(k, v)} fehler={fehler[k]} {...mehr} />
  const anzahl = Object.values(fehler).filter(Boolean).length

  return (
    <div className="flex min-h-screen flex-col">
      <Navigation links={NAVI} />
      <main id="inhalt" className="inhalt pb-20 pt-28 lg:pt-36">
        {stand === 'fertig' ? (
          <div ref={fertig} tabIndex={-1} role="status" className="erscheinen grid min-h-[50vh] content-center justify-items-start gap-5">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-akzent text-akzent-schrift"><Check size={30} aria-hidden="true" /></span>
            <h1 className="text-[clamp(2.2rem,5vw,3.8rem)]">Die Bewerbung ist verschickt</h1>
            <p className="max-w-2xl text-lg">{text}</p>
            <SeitenLink to="/" className="knopf">Zur Startseite</SeitenLink>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1fr_1.9fr] lg:gap-16">
            <div className="lg:sticky lg:top-32 lg:self-start">
              <h1 className="text-[clamp(2.4rem,5.4vw,4.2rem)]">Bewerben: {ART_LABEL[f.art]}</h1>
              <p className="mt-4 max-w-md text-lg text-leise">{ART_BESCHREIBUNG[f.art]}</p>
              <ol className="mt-8 flex gap-2 lg:grid lg:gap-0">
                {SCHRITTE.map((name, i) => (
                  <li key={name} className="flex-1">
                    <button type="button" disabled={i > erreicht || i === schritt} aria-current={i === schritt ? 'step' : undefined} aria-label={`Schritt ${i + 1}: ${name}`} onClick={() => geheZu(i)} className={`flex min-h-[44px] w-full items-center gap-3 border-t-4 font-semibold lg:border-l-4 lg:border-t-0 lg:pl-4 ${i <= schritt ? 'border-akzent' : 'border-linie text-leise'}`}>
                      <span className="tabular-nums">{i + 1}</span><span className="hidden lg:inline">{name}</span>{i < schritt && <Check size={17} aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <form ref={formular} className="formular scroll-mt-28 rounded-karte bg-flaeche p-5 sm:p-9" noValidate onSubmit={senden} data-formular>
              <DemoHinweis onBeispiel={beispiel} />
              <Falle feld={falle} />
              <h2 ref={kopf} tabIndex={-1} className="titel-3">{['Welche Stelle?', 'Über Sie', 'Ein paar Fragen', 'Ihre Unterlagen', 'Alles richtig?'][schritt]}</h2>

              <div key={schritt} className={letzter ? 'grid gap-7' : 'formular-felder'}>
                {schritt === 0 && <>
                  <Wahl id="art" label="Art" optionen={BEWERBUNGSARTEN.map((a) => [a, ART_LABEL[a]])} wert={f.art} setze={(art) => setSuche({ art }, { replace: true })} />
                  <Wahl id="position" label={f.art === 'ausbildung' ? 'Ausbildungsberuf' : 'Stelle'} optionen={POSITIONEN[f.art]} wert={f.position} setze={(position) => setze({ position })} fehler={fehler.position} />
                  {f.art === 'ausbildung'
                    ? <Wahl id="eintritt" label="Beginn" optionen={termine} wert={f.ausbildungsstart} setze={(ausbildungsstart) => setze({ ausbildungsstart })} fehler={fehler.eintritt} />
                    : <Wahl id="eintritt" label="Beginn" optionen={[['sofort', 'Ab sofort'], ['datum', 'Ab einem Datum']]} wert={f.eintrittModus} setze={(eintrittModus) => setze({ eintrittModus })} />}
                  {f.art !== 'ausbildung' && f.eintrittModus === 'datum' && <Eingabe id="eintrittDatum" label="Datum" type="date" wert={f.eintrittDatum} setze={(eintrittDatum) => setze({ eintrittDatum })} fehler={fehler.eintritt} />}
                </>}
                {schritt === 1 && <>
                  <Wahl id="anrede" label="Anrede" optionen={ANREDEN} wert={f.person.anrede} setze={(v) => setzePerson('anrede', v)} fehler={fehler.anrede} />
                  {person('vorname', 'Vorname', { autoComplete: 'given-name', maxLength: 80 })}
                  {person('nachname', 'Nachname', { autoComplete: 'family-name', maxLength: 80 })}
                  {person('geburtsdatum', 'Geburtsdatum', { type: 'date', autoComplete: 'bday' })}
                  {person('strasse', 'Straße und Hausnummer', { autoComplete: 'street-address' })}
                  {person('plz', 'Postleitzahl', { autoComplete: 'postal-code', inputMode: 'numeric', maxLength: 5 })}
                  {person('ort', 'Ort', { autoComplete: 'address-level2', maxLength: 80 })}
                  {person('telefon', 'Telefon', { type: 'tel', autoComplete: 'tel', maxLength: 40 })}
                  {person('email', 'E-Mail', { type: 'email', autoComplete: 'email' })}
                </>}
                {schritt === 2 && FRAGEN[f.art].map((x) => <Frage key={x.id} f={x} antworten={f.antworten} setze={setzeAntwort} fehler={fehler} />)}
                {schritt === 3 && <>
                  <Wahl id="anschreibenModus" label="Anschreiben" optionen={[['upload', 'Datei auswählen'], ['text', 'Hier schreiben']]} wert={f.anschreibenModus} setze={(anschreibenModus) => { setze({ anschreibenModus }); setFehler({}) }} />
                  {f.anschreibenModus === 'upload'
                    ? <div className="feld-breit"><Ablage id="anschreiben" titel="Datei mit dem Anschreiben" text="PDF, JPG oder PNG" laedt={laedt.anschreiben > 0} dateien={dateien('anschreiben')} dazu={(l) => dazu(l, 'anschreiben')} weg={weg} /><Fehler>{fehler.anschreiben}</Fehler></div>
                    : <Eingabe id="anschreibenText" label="Ihr Anschreiben" lang rows={9} maxLength={8000} wert={f.anschreibenText} setze={(anschreibenText) => setze({ anschreibenText })} fehler={fehler.anschreiben} />}
                  <Ablage id="lebenslauf" titel="Lebenslauf (freiwillig)" text="PDF, JPG oder PNG" laedt={laedt.lebenslauf > 0} dateien={dateien('lebenslauf')} dazu={(l) => dazu(l, 'lebenslauf')} weg={weg} />
                  <Ablage id="zeugnis" titel="Zeugnisse und Nachweise (freiwillig)" text={`Mehrere möglich, zusammen höchstens ${formatBytes(MAX_ANHANG_BYTES_GESAMT)}`} mehrere laedt={laedt.zeugnis > 0} dateien={dateien('zeugnis')} dazu={(l) => dazu(l, 'zeugnis')} weg={weg} />
                  {dateiFehler && <div role="alert" className="feld-breit"><Fehler>{dateiFehler}</Fehler></div>}
                </>}
                {letzter && <>
                  <Uebersicht titel="Stelle" bearbeiten={() => geheZu(0)} zeilen={[['Art', ART_LABEL[f.art]], ['Stelle', f.position], ['Beginn', eintrittText(f)]]} />
                  <Uebersicht titel="Person" bearbeiten={() => geheZu(1)} zeilen={[['Name', `${f.person.vorname} ${f.person.nachname}`], ['Geburtsdatum', isoZuDe(f.person.geburtsdatum)], ['Anschrift', `${f.person.strasse}\n${f.person.plz} ${f.person.ort}`], ['Telefon', f.person.telefon], ['E-Mail', f.person.email]]} />
                  <Uebersicht titel="Fragen" bearbeiten={() => geheZu(2)} zeilen={FRAGEN[f.art].map((x) => [x.label, frageAntwort(x, f.antworten)])} />
                  <Uebersicht titel="Unterlagen" bearbeiten={() => geheZu(3)} zeilen={[['Anschreiben', f.anschreibenModus === 'text' ? 'Hier geschrieben' : dateien('anschreiben').map((a) => a.name).join('\n')], ['Lebenslauf', dateien('lebenslauf').map((a) => a.name).join('\n') || '–'], ['Zeugnisse', dateien('zeugnis').map((a) => a.name).join('\n') || '–']]} />
                  <div className="feld">
                    <label className="haken"><input type="checkbox" checked={f.datenschutz} onChange={(e) => setze({ datenschutz: e.target.checked })} {...hilfe('datenschutz', fehler.datenschutz)} /><span>Ich habe keine echten Daten eingetragen und bin einverstanden, dass diese Angaben für die Demo verschickt und gespeichert werden. Mehr dazu unter <SeitenLink to="/datenschutz" className="underline underline-offset-4">Datenschutz</SeitenLink>.</span></label>
                    <Fehler id="datenschutz-f">{fehler.datenschutz}</Fehler>
                  </div>
                </>}
              </div>

              <div role="status">{anzahl > 0 && <p className="font-semibold">{anzahl === 1 ? 'Eine Angabe fehlt noch oder stimmt nicht.' : `${anzahl} Angaben fehlen noch oder stimmen nicht.`}</p>}</div>
              {stand === 'fehler' && letzter && <p role="alert" className="rounded-feld border-[1.5px] border-current p-4"><strong>{text}</strong> Ihre Angaben sind noch da.</p>}
              <div className="flex flex-wrap gap-3">
                {schritt > 0 && <button type="button" className="knopf knopf-linie" onClick={() => geheZu(schritt - 1)}><ArrowLeft size={18} aria-hidden="true" />Zurück</button>}
                {/* Eigene Schlüssel, sonst löst ein Doppelklick auf „Weiter“ gleich das Absenden aus */}
                {letzter
                  ? <button key="senden" className="knopf" aria-disabled={stand === 'sendet'}>{stand === 'sendet' ? 'Wird gesendet …' : 'Bewerbung senden'}</button>
                  : <button key="weiter" className="knopf" aria-disabled={beschaeftigt}>Weiter <ArrowRight size={18} aria-hidden="true" /></button>}
              </div>
            </form>
          </div>
        )}
      </main>
      <Footer links={NAVI} />
    </div>
  )
}
