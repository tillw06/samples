import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Menu, Pause, Play, X } from 'lucide-react'
import { CountUp, DemoForm, REDUCED, useCycle, useMenu, usePageMotion, useScrolled } from './lib.jsx'
import Booking, { withDate } from './Booking.jsx'

const NAV = [['Bilder', '#bilder'], ['Leistungen', '#leistungen'], ['Ablauf', '#ablauf'], ['Termin', '#termin'], ['Kontakt', '#kontakt']]

/* Dienstag bis Samstag, Feiertage in Berlin */
const TIMES = ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30']
const HOURS = { 2: TIMES, 3: TIMES, 4: TIMES, 5: TIMES, 6: TIMES.slice(0, 4) }
const HOLIDAYS = { fixed: ['8.3'] }

const SLIDES = [
  { img: 'portrait', alt: 'Frau mit langem dunklem Haar vor Schwarz', pos: '46% 40%' },
  { img: 'wiese', alt: 'Hochzeitspaar auf einer Wiese am Abend', pos: '50% 50%' },
  { img: 'kante', alt: 'Dunkle Gebäudekanten vor grauem Himmel', pos: '60% 50%' },
  { img: 'neugeboren', alt: 'Neugeborenes liegt vor seiner Mutter am Fenster', pos: '50% 50%' },
  { img: 'stahl', alt: 'Geschwungene Metallfassade im Gegenlicht', pos: '50% 50%' },
]

const SHOTS = [
  { img: 'mantel', kind: 'Porträt', alt: 'Person mit dunklem Mantel und hellem Kragen vor dunklem Grund', r: 1.5 },
  { img: 'schleier', kind: 'Hochzeit', alt: 'Paar unter einem Brautschleier', r: 1.5 },
  { img: 'beton', kind: 'Architektur', alt: 'Betonfassade mit Balkonen im Abendlicht', r: 1.5 },
  { img: 'familie', kind: 'Familie', alt: 'Eltern halten ihr Neugeborenes am Fenster', r: 1.5 },
  { img: 'gegenlicht', kind: 'Porträt', alt: 'Profil im Gegenlicht, nur die Kontur leuchtet', r: 1.5 },
  { img: 'paar', kind: 'Hochzeit', alt: 'Brautpaar mit Strauß an einem hellen Vorhang', r: 1.5 },
  { img: 'business', kind: 'Porträt', alt: 'Frau im dunklen Blazer an einem Geländer', r: 1.5 },
  { img: 'wiese', kind: 'Hochzeit', alt: 'Hochzeitspaar auf einer Wiese am Abend', r: 0.667 },
  { img: 'neugeboren', kind: 'Familie', alt: 'Neugeborenes liegt vor seiner Mutter am Fenster', r: 0.666 },
  { img: 'stahl', kind: 'Architektur', alt: 'Geschwungene Metallfassade im Gegenlicht', r: 0.666 },
]
const KINDS = ['Alle', 'Porträt', 'Hochzeit', 'Familie', 'Architektur']

const SERVICES = [
  { title: 'Porträt', img: 'mantel', text: 'Eine Person, ein Fenster, viel Zeit. Im Studio oder dort, wo Sie sich wohlfühlen.', price: 'ab 240 €' },
  { title: 'Hochzeit', img: 'paar', text: 'Vom ersten Knopf bis zur Tanzfläche. Wir stehen daneben, nicht davor.', price: 'ab 1.450 €' },
  { title: 'Familie', img: 'familie', text: 'Zu Hause, auf dem Boden, mit Krümeln. So, wie es gerade wirklich ist.', price: 'ab 290 €' },
  { title: 'Business', img: 'business', text: 'Porträts für Team und Website, die nicht nach Passbild aussehen.', price: 'ab 180 €' },
  { title: 'Architektur', img: 'beton', text: 'Gebäude und Räume zur richtigen Stunde, entzerrt und druckfertig.', price: 'ab 420 €' },
  { title: 'Bildbearbeitung', img: 'gegenlicht', text: 'Farbe, Kontrast, Retusche. Haut bleibt Haut.', price: 'ab 15 € je Bild' },
]

const STEPS = [
  { title: 'Wir reden über das Bild, bevor es eins gibt', text: 'Wofür ist es? Wo hängt es später? Danach schlagen wir Ort, Uhrzeit und Kleidung vor.', img: 'arbeit', alt: 'Fotograf mit Kamera vor dunklem Hintergrund' },
  { title: 'Wir kommen früher und bleiben ruhig', text: 'Das Licht steht, bevor Sie da sind. Niemand muss lächeln, niemand muss posieren.', img: 'schleier', alt: 'Paar unter einem Brautschleier' },
  { title: 'Sie wählen aus, wir arbeiten aus', text: 'Alle guten Bilder kommen in eine private Galerie. Ihre Auswahl bearbeiten wir einzeln.', img: 'gegenlicht', alt: 'Profil im Gegenlicht, nur die Kontur leuchtet' },
]

function Wax({ id }) {
  return (
    <svg key={id} viewBox="0 0 100 80" preserveAspectRatio="none" className="pointer-events-none absolute -inset-x-2 -inset-y-2.5 z-10 h-[calc(100%+20px)] w-[calc(100%+16px)]" aria-hidden>
      <path pathLength="1" className="wax" d="M18 12C50 0 94 6 95 38C96 70 60 78 34 75C8 72 0 52 5 32C9 16 34 6 66 9" fill="none" stroke="#FF7A3D" strokeWidth="3.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function Navbar() {
  const scrolled = useScrolled(200)
  const [open, setOpen] = useMenu()
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled || open ? 'bg-room' : 'bg-gradient-to-b from-black/70 to-transparent'}`}>
      <nav aria-label="Hauptmenü" className="wrap flex h-[4.5rem] items-center justify-between">
        <a href="#start" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center text-xl font-semibold tracking-tight">Lichtgang</a>
        <div className="hidden gap-8 md:flex">{NAV.map(([l, h]) => <a key={h} href={h} className="py-2.5 decoration-wax decoration-2 underline-offset-8 hover:underline">{l}</a>)}</div>
        <button className="-mr-2 grid h-12 w-12 place-items-center md:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Menü schließen' : 'Menü öffnen'} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </nav>
      {open && (
        <div id="menu" className="wrap fadein flex h-[calc(100dvh-4.5rem)] flex-col justify-end gap-2 overflow-auto pb-12 md:hidden">
          {NAV.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)} className="py-2 text-5xl tracking-tight">{l}</a>)}
          <a href="tel:+493023125156" className="mt-8 text-lg text-dim">030 23125 156</a>
        </div>
      )}
    </header>
  )
}

function Hero() {
  const [i, setI] = useState(0)
  const [run, setRun] = useState(!REDUCED)
  useEffect(() => {
    if (!run) return
    const t = setInterval(() => setI((v) => (v + 1) % SLIDES.length), 5200)
    return () => clearInterval(t)
  }, [run])
  return (
    <section id="start" className="relative flex h-[100svh] min-h-[600px] flex-col justify-end overflow-hidden">
      {SLIDES.map((s, k) => (
        <div key={s.img} className="absolute inset-0 transition-opacity duration-[1400ms]" style={{ opacity: k === i ? 1 : 0 }} aria-hidden={k !== i}>
          <img src={`/img/${s.img}.webp`} alt={k === i ? s.alt : ''} width="1900" height="1266" fetchPriority={k ? 'low' : 'high'} className="h-full w-full object-cover" style={{ objectPosition: s.pos, animation: k === i ? 'push 6.5s ease-out' : 'none' }} />
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10" />
      <div className="wrap relative pb-6">
        <h1 data-hero className="max-w-[11ch] text-[clamp(3rem,9vw,8.6rem)] leading-[.94]">Wir warten auf das Licht.</h1>
        <div data-hero className="mb-9 mt-5 flex flex-wrap items-center justify-between gap-5">
          <p className="max-w-md text-lg">Porträts, Hochzeiten und Architektur aus Berlin.</p>
          <a href="#termin" className="btn">Termin anfragen</a>
        </div>
        <div data-hero className="flex items-center gap-3 sm:gap-5" role="group" aria-label="Startbild wählen">
          {SLIDES.map((s, k) => (
            <button key={s.img} aria-pressed={k === i} aria-label={`Bild ${k + 1}: ${s.alt}`} onClick={() => { setI(k); setRun(false) }} className="relative min-w-0 flex-1 sm:max-w-[9.5rem]">
              <img src={`/img/${s.img}.webp`} alt="" width="150" height="100" className={`aspect-square w-full object-cover sm:aspect-[3/2] transition-opacity ${k === i ? '' : 'opacity-60 hover:opacity-100'}`} />
              {k === i && <Wax id={i} />}
            </button>
          ))}
          <button onClick={() => setRun(!run)} aria-label={run ? 'Bildfolge anhalten' : 'Bildfolge starten'} className="grid h-11 w-11 shrink-0 place-items-center sm:ml-auto">{run ? <Pause size={20} /> : <Play size={20} />}</button>
        </div>
      </div>
    </section>
  )
}

/* Blende zum Ausprobieren: offene Blende = große, weiche Lichtpunkte */
const STOPS = ['1,8', '2,8', '4', '5,6', '8', '11', '16']
const STOP_TEXT = ['Nur die Augen sind scharf, alles andere wird zu Farbe.', 'Das Gesicht ist scharf, der Hintergrund bleibt weich.', 'Zwei Menschen nebeneinander, beide scharf.', 'Die kleine Gruppe am Tisch.', 'Mensch und Ort zählen gleich viel.', 'Das Gebäude von der Ecke bis zur Kante.', 'Alles scharf, Lichter werden zu Sternen.']
const LIGHTS = [[8, 30, '#FFC58A'], [19, 62, '#FF9C63'], [28, 22, '#FFE3BE'], [38, 70, '#FFC58A'], [66, 24, '#FF9C63'], [75, 60, '#FFE3BE'], [84, 30, '#FFC58A'], [94, 66, '#FF9C63'], [58, 80, '#FFE3BE'], [12, 84, '#FFC58A']]

function Aperture() {
  const [f, setF] = useState(0)
  const open = 1 - f / 6
  const R = 14 + open * 58
  const blades = Array.from({ length: 7 }, (_, i) => (i * 360) / 7)
  return (
    <article className="bg-sheet lg:col-span-2">
      <div className="relative h-72 overflow-hidden bg-[#070808] sm:h-96" aria-hidden>
        {LIGHTS.map(([x, y, c], i) => (
          <span key={i} className="absolute rounded-full transition-all duration-700" style={{ left: `${x}%`, top: `${y}%`, width: 8 + open * (64 + (i % 3) * 26), height: 8 + open * (64 + (i % 3) * 26), background: c, opacity: 0.95 - open * 0.55, filter: `blur(${open * 3}px)`, transform: 'translate(-50%,-50%)' }}>
            <i className="absolute inset-0 m-auto h-[2px] w-14 -translate-x-[23px] transition-opacity duration-700" style={{ background: c, opacity: f === 6 ? 0.9 : 0 }} /><i className="absolute inset-0 m-auto h-14 w-[2px] -translate-y-[23px] transition-opacity duration-700" style={{ background: c, opacity: f === 6 ? 0.9 : 0 }} />
          </span>
        ))}
        <svg viewBox="-110 -110 220 220" className="absolute left-1/2 top-1/2 h-[86%] -translate-x-1/2 -translate-y-1/2">
          <defs><clipPath id="ring"><circle r="92" /></clipPath></defs>
          <circle r="104" fill="#17191A" stroke="#4A5053" strokeWidth="1.5" />
          <g clipPath="url(#ring)">
            <circle r="92" fill="#F6E4CB" />
            {blades.map((a) => <g key={a} transform={`rotate(${a})`}><path d="M-200 0H200V200H-200Z" fill="#23272A" stroke="#5A6164" strokeWidth="1.2" style={{ transform: `translateY(${R}px) rotate(${10 + f * 3}deg)`, transition: 'transform .7s cubic-bezier(.3,0,.2,1)' }} /></g>)}
          </g>
        </svg>
      </div>
      <div className="grid gap-x-10 gap-y-4 p-6 sm:p-9 lg:grid-cols-2">
        <div><h3 className="text-3xl">Drehen Sie an der Blende</h3><label className="mt-4 block text-dim">Blende<input className="range" type="range" min="0" max="6" value={f} onChange={(e) => setF(+e.target.value)} aria-valuetext={`f ${STOPS[f]}`} /></label></div>
        <div className="flex items-baseline gap-5" aria-live="polite"><span className="w-[2.6em] shrink-0 text-5xl tracking-tight text-wax">f {STOPS[f]}</span><p key={f} className="fadein min-h-[5rem]">{STOP_TEXT[f]}</p></div>
      </div>
    </article>
  )
}

const DAY = [[2, 'Trauung und Gruppenbild'], [4, 'Sektempfang und Paarbilder'], [6, 'Kaffee und Reden'], [8, 'Abendessen'], [10, 'Tanzfläche'], [12, 'Bis das Licht ausgeht']]

function WeddingDay() {
  const [h, setH] = useState(6)
  return (
    <article className="flex flex-col bg-sheet p-6 sm:p-9">
      <h3 className="text-3xl">Wie lang ist Ihr Tag?</h3>
      <label className="mt-4 block text-dim">{h} Stunden, rund {h * 50} fertige Bilder<input className="range" type="range" min="2" max="12" step="2" value={h} onChange={(e) => setH(+e.target.value)} aria-valuetext={`${h} Stunden`} /></label>
      <ol className="mt-4 grid flex-1 content-between gap-3">
        {DAY.map(([n, t]) => <li key={n} className={`relative w-fit px-2 py-1 transition-opacity duration-300 ${n <= h ? '' : 'opacity-60'}`}>{t}{n === h && <Wax id={h} />}</li>)}
      </ol>
    </article>
  )
}

const DELIVERY = [
  { t: 'Private Galerie', d: 'Alle Bilder online, mit Passwort. Familie und Freunde laden selbst herunter.' },
  { t: 'Abzüge auf Baumwollpapier', d: 'Matt, schwer, in einer Schachtel, die man gern aufmacht.' },
  { t: 'Leinenbuch', d: 'Wir gestalten, Sie streichen und tauschen, bis die Reihenfolge stimmt.' },
]
function Delivery() {
  const [a, setA] = useCycle(3, 4000)
  return (
    <article className="grid gap-8 bg-chalk p-6 text-room sm:p-9 lg:col-span-3 lg:grid-cols-[1fr_1.5fr] lg:items-center">
      <h3 className="text-3xl sm:text-4xl">Was Sie am Ende in der Hand haben</h3>
      <ul className="grid gap-px bg-room/25 sm:grid-cols-3">
        {DELIVERY.map((x, i) => (
          <li key={x.t} className="bg-chalk"><button onClick={() => setA(i)} aria-pressed={i === a} className="h-full w-full p-5 text-left transition-colors duration-500" style={{ background: i === a ? '#0D0E0E' : undefined, color: i === a ? '#EDEFEF' : undefined }}><span className="block text-xl font-semibold leading-tight">{x.t}</span><span className="mt-2 block">{x.d}</span></button></li>
        ))}
      </ul>
    </article>
  )
}

function Gallery() {
  const [kind, setKind] = useState('Alle')
  const [at, setAt] = useState(null)
  const dlg = useRef(null)
  const list = SHOTS.filter((s) => kind === 'Alle' || s.kind === kind)
  const show = (i) => { setAt(i); dlg.current.showModal() }
  const go = (d) => setAt((v) => (v + d + list.length) % list.length)
  return (
    <section id="bilder" className="wrap py-20 lg:py-32">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <h2 className="h2">Vom Kontaktbogen</h2>
        <div className="-mx-2 flex flex-wrap" role="group" aria-label="Bilder filtern">
          {KINDS.map((k) => <button key={k} aria-pressed={k === kind} onClick={() => setKind(k)} className={`min-h-[44px] px-3 decoration-wax decoration-[3px] underline-offset-8 ${k === kind ? 'underline' : 'text-dim hover:text-chalk'}`}>{k}</button>)}
        </div>
      </div>
      <div className="mt-10 columns-2 gap-3 sm:gap-4 lg:columns-4">
        {list.map((s, i) => (
          <button key={s.img + kind} onClick={() => show(i)} aria-label={`${s.alt}, groß ansehen`} className="fadein group mb-3 block w-full break-inside-avoid overflow-hidden sm:mb-4">
            <img src={`/img/${s.img}.webp`} alt="" loading="lazy" width="600" height={Math.round(600 * s.r)} className="h-auto w-full transition-transform duration-700 group-hover:scale-[1.04]" />
          </button>
        ))}
      </div>
      <dialog ref={dlg} aria-label="Bild in groß" onClose={() => setAt(null)} onClick={(e) => e.target === dlg.current && dlg.current.close()} onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }} className="m-auto max-h-none max-w-none bg-transparent text-chalk">
        {at !== null && list[at] && (
          <figure className="grid justify-items-center gap-3">
            <img key={at} src={`/img/${list[at].img}.webp`} alt={list[at].alt} className="fadein max-h-[78svh] max-w-[92vw] object-contain" />
            <figcaption className="flex w-full items-center justify-between gap-3"><span>{list[at].kind}</span>
              <span className="flex"><button className="grid h-12 w-12 place-items-center" aria-label="Vorheriges Bild" onClick={() => go(-1)}><ArrowLeft /></button><button className="grid h-12 w-12 place-items-center" aria-label="Nächstes Bild" onClick={() => go(1)}><ArrowRight /></button><button className="grid h-12 w-12 place-items-center" aria-label="Schließen" onClick={() => dlg.current.close()}><X /></button></span>
            </figcaption>
          </figure>
        )}
      </dialog>
    </section>
  )
}

function Services({ onPick }) {
  const [a, setA] = useState(0)
  return (
    <section id="leistungen" className="wrap grid gap-10 border-t border-line py-20 lg:grid-cols-[1fr_1.35fr] lg:gap-16 lg:py-32">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h2 className="h2">Was wir fotografieren</h2>
        <div className="relative mt-8 hidden aspect-[4/5] overflow-hidden lg:block" aria-hidden>{SERVICES.map((s, i) => <img key={s.img} src={`/img/${s.img}.webp`} alt="" loading="lazy" width="1200" height="1500" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500" style={{ opacity: i === a ? 1 : 0 }} />)}</div>
      </div>
      <ul className="self-end">
        {SERVICES.map((s, i) => (
          <li key={s.title} className="border-b border-line first:border-t">
            <button onMouseEnter={() => setA(i)} onFocus={() => setA(i)} onClick={() => onPick(s.title)} className="group grid w-full gap-x-8 gap-y-2 py-6 text-left sm:grid-cols-[1.1fr_1.3fr] lg:py-8">
              <span className="flex flex-col"><span className="text-3xl tracking-tight transition-transform duration-300 group-hover:translate-x-2 lg:text-[2.6rem] lg:leading-none">{s.title}</span></span>
              <span><span className="block">{s.text}</span><span className="mt-1 block text-wax">{s.price}, Beispielpreis</span></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function App() {
  const root = useRef(null)
  const [topic, setTopic] = useState('Porträt')
  const [msg, setMsg] = useState('')
  usePageMotion(root)
  const book = (when) => { setMsg((m) => withDate(m, when)); document.getElementById('kontakt').scrollIntoView() }
  const pick = (t) => { setTopic(t); document.getElementById('kontakt').scrollIntoView() }
  return (
    <div ref={root}>
      <Navbar />
      <main>
        <Hero />
        <Gallery />

        <section className="wrap pb-20 lg:pb-32">
          <h2 className="h2 max-w-[16ch]">Ein bisschen Technik, viel Geduld</h2>
          <div data-reveal className="mt-10 grid gap-4 lg:grid-cols-3"><Aperture /><WeddingDay /><Delivery /></div>
        </section>

        <Services onPick={pick} />

        <section aria-label="In Zahlen" className="wrap grid gap-12 border-t border-line py-20 sm:grid-cols-3 lg:py-28">
          {[[14, 'Tage bis zur fertigen Galerie'], [2, 'Kameras auf jeder Hochzeit, falls eine ausfällt'], [10, 'Jahre bewahren wir Ihre Dateien auf']].map(([n, t], i) => (
            <p key={t} className={i === 1 ? 'sm:mt-16' : i === 2 ? 'sm:mt-32' : ''}><span className="block text-[clamp(5rem,13vw,12rem)] font-[350] leading-[.85] tracking-[-.06em]"><CountUp end={n} /></span><span className="mt-4 block max-w-[15rem] text-lg text-dim">{t}</span></p>
          ))}
        </section>

        <section id="ablauf" className="wrap pb-20 lg:pb-32">
          <h2 className="h2">So läuft es ab</h2>
          <div className="mt-10 grid gap-4">
            {STEPS.map((s, i) => (
              <article key={s.title} data-stack className="grid bg-sheet tall:sticky tall:top-24 lg:min-h-[calc(100svh-9rem)] lg:grid-cols-[1fr_1.5fr]">
                <img src={`/img/${s.img}.webp`} alt={s.alt} loading="lazy" width="1200" height="1800" className="h-80 w-full object-cover object-[50%_30%] sm:h-[28rem] lg:h-full lg:max-h-[calc(100svh-9rem)]" />
                <div className="flex flex-col gap-8 p-6 sm:p-10 lg:gap-14 lg:p-14"><p className="relative grid h-16 w-20 place-items-center text-3xl" aria-hidden>{i + 1}<Wax id={i} /></p><div><h3 className="max-w-[18ch] text-4xl lg:text-6xl">{s.title}</h3><p className="mt-5 max-w-lg text-lg text-dim">{s.text}</p></div></div>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-chalk py-20 text-room lg:py-28">
          <div className="wrap">
            <h2 className="h2 max-w-[18ch]">Drei Dinge, die immer gelten</h2>
            <dl data-reveal className="mt-12 grid gap-10 md:grid-cols-3">
              {[['Ihre Bilder gehören zu Ihnen', 'Wir zeigen nichts öffentlich, bevor Sie zugestimmt haben.'], ['Schlechtes Licht kostet nichts', 'Wenn das Wetter nicht mitspielt, verschieben wir ohne Aufpreis.'], ['Keine Stundenuhr', 'Wenn es noch zehn Minuten braucht, bleiben wir zehn Minuten.']].map(([t, d]) => <div key={t}><dt className="text-2xl font-semibold leading-tight tracking-tight">{t}</dt><dd className="mt-3 max-w-sm text-lg">{d}</dd></div>)}
            </dl>
          </div>
        </section>

        <section id="termin" className="wrap pt-20 lg:pt-32">
          <h2 className="h2 max-w-[16ch]">Wann haben Sie Zeit?</h2>
          <p className="mt-5 max-w-xl text-lg text-dim">Für Porträts und Kennenlerngespräche. Bei Hochzeiten schreiben Sie uns das Datum am besten direkt ins Formular.</p>
          <div className="mt-10"><Booking hours={HOURS} holidays={HOLIDAYS} onBook={book} mark={<Wax id="tag" />} /></div>
        </section>

        <section id="kontakt" className="wrap grid gap-12 py-20 lg:grid-cols-[1fr_1.2fr] lg:py-32">
          <div>
            <h2 className="h2">Was sollen wir festhalten?</h2>
            <p className="mt-8 grid justify-items-start text-xl"><a className="py-2 underline decoration-line underline-offset-8 hover:decoration-wax" href="mailto:hallo@lichtgang.example">hallo@lichtgang.example</a><a className="py-2 underline decoration-line underline-offset-8 hover:decoration-wax" href="tel:+493023125156">030 23125 156</a><span className="mt-4 text-dim">Beispielstraße 56, 10997 Berlin<br />Termine nach Absprache</span></p>
          </div>
          <div className="bg-sheet p-6 sm:p-10">
            <DemoForm topicLabel="Worum geht es?" topics={SERVICES.map((s) => s.title)} topic={topic} onTopic={setTopic} message={msg} onMessage={setMsg}
              placeholder="Anlass, Datum und Ort" fileHint="Bilder, die Ihnen gefallen, auswählen oder hierher ziehen, höchstens 5" submit="Anfrage senden" doneTitle="Danke, wir haben ein Bild im Kopf." doneText="Im echten Betrieb würden wir jetzt einen Termin zum Kennenlernen vorschlagen." />
          </div>
        </section>
      </main>

      <footer className="wrap border-t border-line pb-6 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-8"><p className="text-[clamp(3rem,9vw,8rem)] font-[450] leading-none tracking-[-.05em]">Lichtgang</p><ul className="flex flex-wrap gap-x-7">{NAV.map(([l, h]) => <li key={h}><a href={h} className="inline-flex min-h-[44px] items-center underline-offset-8 hover:underline">{l}</a></li>)}</ul></div>
        <div className="mt-12 flex flex-wrap gap-x-6 text-dim"><p className="mr-auto py-2.5">Demo-Website, erfundenes Unternehmen</p><Link className="py-2.5 underline underline-offset-4" to="/impressum">Impressum</Link><Link className="py-2.5 underline underline-offset-4" to="/datenschutz">Datenschutz</Link></div>
      </footer>
    </div>
  )
}
