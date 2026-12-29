import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BatteryCharging, Cable, HardDrive, Laptop, Mail, MapPin, Menu, Phone, Plug, Recycle, Smartphone, Tv, Volume2, Wifi, Wrench, X } from 'lucide-react'
import { CountUp, DemoForm, useCycle, useMenu, usePageMotion } from './lib.jsx'
import Booking, { keepDate, withDate } from './Booking.jsx'

const NAV = [['Sortiment', '#sortiment'], ['Reparatur', '#reparatur'], ['Service', '#service'], ['Termin', '#termin'], ['Kontakt', '#kontakt']]

/* Termine Montag bis Samstag, Feiertage in Hessen */
const TIMES = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00']
const BOOKABLE = { 1: TIMES, 2: TIMES, 3: TIMES, 4: TIMES, 5: TIMES, 6: TIMES.slice(0, 6) }
const HOLIDAYS = { moving: [60] }

const RANGE = [
  { title: 'Kopfhörer und Audio', text: 'Probehören im Laden, so lange Sie wollen.', img: 'kopfhoerer', alt: 'Blaue Bügelkopfhörer auf hellem Grund', cls: 'md:col-span-2 md:row-span-2', tall: true },
  { title: 'Fernseher', text: 'Größe und Sitzabstand rechnen wir mit Ihnen aus.', img: 'tv', alt: 'Fernseher auf weißem Sideboard neben einer Pflanze', cls: 'md:col-span-2' },
  { title: 'Monitore und Rechner', text: 'Fürs Büro, fürs Studium, fürs Spielen.', img: 'arbeitsplatz', alt: 'Monitor auf weißem Schreibtisch', cls: '' },
  { title: 'Smart Home', text: 'Nur Geräte, die auch zusammen funktionieren.', img: 'smarthome', alt: 'Lautsprecher und Sensoren auf einer Fensterbank', cls: '' },
]

const SERVICES = [
  { icon: Wifi, title: 'WLAN zu Hause', text: 'Wir messen aus, wo es hakt, und stellen Router und Verstärker richtig auf.' },
  { icon: HardDrive, title: 'Daten retten und umziehen', text: 'Vom alten auf das neue Gerät, mit Kontakten, Fotos und Passwörtern.' },
  { icon: Tv, title: 'Liefern und aufhängen', text: 'Fernseher an die Wand, Kabel versteckt, Sender sortiert.' },
  { icon: Cable, title: 'Kabel und Adapter', text: 'Bringen Sie beide Enden mit. Wir haben das Stück dazwischen.' },
  { icon: Recycle, title: 'Altgeräte annehmen', text: 'Wir löschen den Speicher und geben das Gerät fachgerecht weiter.' },
  { icon: Plug, title: 'Leihgeräte', text: 'Während der Reparatur bekommen Sie Ersatz, damit Sie erreichbar bleiben.' },
]

const STEPS = [
  { title: 'Bringen Sie es vorbei', text: 'Ohne Termin. Wir schauen direkt am Tresen drauf und sagen, ob sich eine Reparatur lohnt.', img: 'smartphone', alt: 'Geöffnetes Smartphone mit Schraubendreher auf blauer Matte', cls: 'bg-signal' },
  { title: 'Wir nennen den Preis zuerst', text: 'Sie bekommen einen Festpreis per Nachricht. Erst nach Ihrem Ja wird geschraubt.', img: 'laptop', alt: 'Hände reparieren die Platine eines Laptops', cls: 'bg-plate' },
  { title: 'Abholen und testen', text: 'Wir prüfen gemeinsam, ob alles läuft. Das ausgebaute Teil zeigen wir Ihnen auf Wunsch.', img: 'reparatur', alt: 'Techniker lötet an einer Platine in der Werkstatt', cls: 'bg-ink text-white' },
]

/* Öffnungszeiten: Tag 0 = Sonntag */
const HOURS = { 1: [10, 19], 2: [10, 19], 3: [10, 19], 4: [10, 19], 5: [10, 19], 6: [10, 16] }
function useOpen() {
  const calc = () => {
    const d = new Date()
    const h = d.getHours() + d.getMinutes() / 60
    const t = HOURS[d.getDay()]
    if (t && h >= t[0] && h < t[1]) return { open: true, text: `Bis ${t[1]} Uhr geöffnet` }
    if (t && h < t[0]) return { open: false, text: `Öffnet heute um ${t[0]} Uhr` }
    const next = (d.getDay() + 1) % 7
    return { open: false, text: HOURS[next] ? `Öffnet morgen um ${HOURS[next][0]} Uhr` : 'Öffnet Montag um 10 Uhr' }
  }
  const [s, setS] = useState(calc)
  useEffect(() => { const t = setInterval(() => setS(calc()), 60000); return () => clearInterval(t) }, [])
  return s
}

function OpenState() {
  const s = useOpen()
  return <span className="inline-flex items-center gap-2.5 font-semibold"><span className={`h-3 w-3 rounded-[3px] ${s.open ? 'bg-[#1E8E4E]' : 'bg-[#C2571A]'}`} aria-hidden />{s.text}</span>
}

function Logo() {
  return (
    <span className="wide-type flex items-center gap-2.5 text-xl">
      <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden><rect width="36" height="36" rx="7" fill="#FFD500" /><path d="M13 7v8M23 7v8M9 15h18v4a9 9 0 0 1-18 0zM18 28v5" fill="none" stroke="#14171A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      Steckwerk
    </span>
  )
}

function Navbar() {
  const [open, setOpen] = useMenu()
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-ink/15 bg-case">
      <nav aria-label="Hauptmenü" className="wrap flex h-16 items-center gap-8">
        <a href="#start" className="flex min-h-[44px] items-center" onClick={() => setOpen(false)}><Logo /></a>
        <div className="hidden gap-1 lg:flex">{NAV.map(([l, h]) => <a key={h} href={h} className="rounded-lg px-4 py-2.5 font-semibold transition-colors hover:bg-ink hover:text-white">{l}</a>)}</div>
        <div className="ml-auto hidden sm:block"><OpenState /></div>
        <button className="ml-auto grid h-11 w-11 place-items-center rounded-lg bg-ink text-white sm:ml-0 lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Menü schließen' : 'Menü öffnen'} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
      </nav>
      {open && (
        <div id="menu" className="wrap fadein grid gap-2 border-t border-ink/15 bg-case pb-6 pt-3 lg:hidden">
          {NAV.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)} className="wide-type flex items-center justify-between rounded-lg bg-plate px-5 py-4 text-2xl">{l}<ArrowRight size={22} aria-hidden /></a>)}
          <p className="pt-3"><OpenState /></p>
        </div>
      )}
    </header>
  )
}

/* Produkt mit Bezugslinien. x/y = Punkt auf der Tastatur in Prozent */
const SPECS = [
  { x: 5.5, y: 13, t: '87 Tasten', d: 'ohne Ziffernblock, mehr Platz für die Maus', side: 'top', at: 5.5 },
  { x: 38, y: 58, t: 'Wechselbare Schalter', d: 'leise, weich oder mit Klick', side: 'bottom', at: 25 },
  { x: 75, y: 60, t: 'Probetippen', d: 'steht im Laden, einfach hingehen', side: 'bottom', at: 75 },
]

function Hero() {
  return (
    <section id="start" className="wrap relative flex flex-col pt-24 lg:min-h-[100svh] lg:pt-28">
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[1.7fr_1fr] lg:items-end">
        <h1 data-hero className="text-[clamp(2.35rem,6.3vw,6rem)] leading-[.98]">Technik, die Ihnen jemand erklärt.</h1>
        <div data-hero className="lg:pb-2">
          <p className="max-w-md text-lg">Steckwerk ist Laden und Werkstatt in Frankfurt. Ausprobieren, mitnehmen, einrichten lassen. Und reparieren, wenn etwas kaputtgeht.</p>
          <div className="mt-6 flex flex-wrap gap-3"><a href="#sortiment" className="btn">Sortiment ansehen</a><a href="#reparatur" className="btn btn-dark">Gerät reparieren</a></div>
        </div>
      </div>
      <figure data-hero className="mt-12 flex-1 pb-14 lg:mt-14 lg:flex lg:items-center lg:pb-10">
        <div className="relative mx-auto w-full max-w-[min(100%,calc((100svh-30rem)*2.59))] min-w-[min(100%,46rem)] lg:mb-28 lg:mt-20">
          <img src="/img/tastatur-frei.webp" alt="Weiße mechanische Tastatur mit dunklen Tasten, Esc und Enter in Gelb" width="1612" height="622" fetchPriority="high" className="w-full drop-shadow-[0_28px_26px_rgb(20_23_26/.35)]" />
          {SPECS.map((s) => (
            <div key={s.t} className="absolute hidden lg:block" style={{ left: `${s.at}%`, [s.side]: '-6.6rem' }}>
              <p className="pl-4 leading-snug"><strong className="block text-lg">{s.t}</strong><span className="block w-56">{s.d}</span></p>
            </div>
          ))}
          <svg className="pointer-events-none absolute inset-x-0 -top-[6.6rem] hidden h-[calc(100%+13.2rem)] w-full overflow-visible lg:block" aria-hidden>
            {SPECS.map((s) => (
              <g key={s.t}>
                <line className="lead" pathLength="1" x1={`${s.at}%`} x2={`${s.at}%`} y1={s.side === 'top' ? '0%' : '100%'} y2={s.side === 'top' ? '30%' : '66%'} stroke="#14171A" strokeWidth="2" />
                <circle cx={`${s.at}%`} cy={s.side === 'top' ? '30%' : '66%'} r="7" fill="#FFD500" stroke="#14171A" strokeWidth="2.5" />
              </g>
            ))}
          </svg>
        </div>
        <figcaption className="mt-6 grid gap-3 sm:grid-cols-3 lg:hidden">{SPECS.map((s) => <p key={s.t} className="border-l-4 border-signal pl-4"><strong className="block">{s.t}</strong>{s.d}</p>)}</figcaption>
      </figure>
    </section>
  )
}

const DEVICES = {
  Smartphone: { icon: Smartphone, issues: { 'Display gebrochen': 'Wir tauschen das Display. Ihre Daten bleiben auf dem Gerät.', 'Akku hält nicht': 'Meist genügt ein neuer Akku. Das lohnt sich oft noch nach Jahren.', 'Lädt nicht mehr': 'Oft ist nur die Buchse verstaubt. Das reinigen wir direkt am Tresen.' } },
  Laptop: { icon: Laptop, issues: { 'Wird sehr heiß': 'Lüfter reinigen, Wärmeleitpaste erneuern. Danach ist er leiser und schneller.', 'Ist zu langsam': 'Größerer Speicher oder eine schnelle SSD bringt mehr als jedes Aufräumen.', 'Flüssigkeit drin': 'Sofort ausschalten, nicht laden, so schnell wie möglich vorbeibringen.' } },
  Kopfhörer: { icon: Volume2, issues: { 'Eine Seite stumm': 'Häufig ein Kabelbruch am Stecker. Das löten wir neu.', 'Polster kaputt': 'Ersatzpolster gibt es für viele Modelle. Wir bestellen und tauschen.', 'Koppelt nicht': 'Bringen Sie auch das Handy mit. Meist ist es eine Einstellung.' } },
}

const OTHER = 'Sonstiges'

function Diagnose({ onAsk }) {
  const [dev, setDev] = useState('Smartphone')
  const [iss, setIss] = useState('Display gebrochen')
  const [own, setOwn] = useState('')
  const D = DEVICES[dev]
  const other = iss === OTHER
  const missing = other && !own.trim()
  return (
    <article className="rounded-2xl bg-plate p-5 sm:p-8 lg:col-span-2">
      <h3 className="text-2xl sm:text-3xl">Was ist kaputt?</h3>
      <div className="mt-6 grid grid-cols-3 gap-2" role="group" aria-label="Gerät wählen">
        {Object.entries(DEVICES).map(([n, { icon: I, issues }]) => <button key={n} aria-pressed={n === dev} onClick={() => { setDev(n); setIss(Object.keys(issues)[0]) }} className={`grid min-w-0 justify-items-center gap-2 rounded-lg px-1 py-4 text-[.92rem] font-semibold transition-colors sm:text-base ${n === dev ? 'bg-ink text-signal' : 'bg-case hover:bg-ink/15'}`}><I size={26} aria-hidden />{n}</button>)}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4" role="group" aria-label="Problem wählen">
        {[...Object.keys(D.issues), OTHER].map((x) => <button key={x} aria-pressed={x === iss} onClick={() => setIss(x)} className={`min-h-[48px] rounded-lg border-2 px-3 font-semibold transition-colors ${x === iss ? 'border-ink bg-signal' : 'border-ink/20 hover:border-ink'}`}>{x}</button>)}
      </div>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-5 border-t-2 border-ink pt-5">
        {other ? (
          <label className="fadein grid flex-1 basis-full gap-2 font-semibold">Was ist mit dem Gerät los?
            <textarea rows={3} value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Zum Beispiel: Geht nach dem Einschalten sofort wieder aus" className="w-full resize-y rounded-lg border-2 border-ink/50 bg-white px-4 py-3 text-base font-normal placeholder:text-steel" />
          </label>
        ) : (
          <p key={dev + iss} className="fadein min-h-[3.4rem] max-w-md flex-1 basis-64 text-lg" aria-live="polite">{D.issues[iss]}</p>
        )}
        <button className="btn disabled:pointer-events-none disabled:bg-ink/10 disabled:text-ink/70 disabled:shadow-none" disabled={missing} onClick={() => onAsk(other ? `${dev}: ${own.trim()}` : `${dev}: ${iss}. `)}>{missing ? 'Problem kurz beschreiben' : 'Reparatur anfragen'}</button>
      </div>
    </article>
  )
}

const TRACES = ['M0 40H70L100 70H190L215 95V130', 'M0 90H50L85 125H150', 'M0 200H60L95 165H150', 'M400 50H330L300 80H262V130', 'M400 120H350L330 145H290', 'M400 215H340L305 180H290', 'M190 260V225L200 210', 'M250 260V230L240 210']
const BOARD_STATES = ['Prüfen', 'Messen', 'Löten', 'Läuft wieder']

function Board() {
  const [s] = useCycle(BOARD_STATES.length, 2300)
  return (
    <article className="on-dark flex flex-col overflow-hidden rounded-2xl bg-board text-white">
      <svg viewBox="0 0 400 260" className="w-full" aria-hidden>
        {TRACES.map((d, i) => <path key={i} d={d} fill="none" stroke="#3F7A68" strokeWidth="4" strokeLinejoin="round" />)}
        {[[70, 40], [50, 90], [60, 200], [330, 50], [350, 120], [340, 215]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" fill="#12382F" stroke="#D5B35B" strokeWidth="4" />)}
        {TRACES.map((d, i) => <circle key={'p' + i} r="5.5" fill="#FFD500" className="pulse-dot" style={{ offsetPath: `path('${d}')`, animationDuration: `${2.2 + (i % 3) * 0.6}s`, animationDelay: `${i * 0.37}s` }} />)}
        <g fill="#D5B35B">{[150, 172, 194, 216, 238, 260, 280].map((x) => <g key={x}><rect x={x} y="122" width="8" height="12" /><rect x={x} y="206" width="8" height="12" /></g>)}</g>
        <rect x="142" y="130" width="154" height="80" rx="6" fill="#0B1512" /><circle cx="156" cy="144" r="4" fill="#3F7A68" />
        <text key={s} x="219" y="177" textAnchor="middle" fontSize="20" fontWeight="700" fill="#FFD500" className="fadein">{BOARD_STATES[s]}</text>
      </svg>
      <div className="flex-1 p-6 sm:p-8"><h3 className="text-2xl">Werkstatt im Haus</h3><p className="mt-2 text-white/85">Wir schicken nichts weg. Repariert wird zehn Schritte hinter dem Tresen.</p></div>
    </article>
  )
}

const SETUP = [['Auspacken und laden', BatteryCharging], ['Updates einspielen', Wifi], ['Daten umziehen', HardDrive], ['Alles einmal erklären', Wrench]]
function Setup() {
  const [n] = useCycle(4, 1900)
  return (
    <article className="grid gap-8 rounded-2xl bg-ink p-6 text-white sm:p-8 lg:col-span-3 lg:grid-cols-[1fr_2fr] lg:items-center">
      <div><h3 className="text-2xl sm:text-3xl">Fertig eingerichtet nach Hause</h3><p className="mt-3 text-white/85">Bei jedem neuen Gerät dabei. Sie warten beim Kaffee oder holen es später ab.</p></div>
      <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SETUP.map(([t, I], i) => <li key={t} className={`flex min-h-[8.5rem] flex-col justify-between gap-4 rounded-xl p-4 transition-colors duration-500 ${i <= n ? 'bg-signal text-ink' : 'bg-white/10'}`}><I size={26} aria-hidden /><span className="font-semibold leading-tight">{t}</span></li>)}
      </ol>
    </article>
  )
}

export default function App() {
  const root = useRef(null)
  const [topic, setTopic] = useState('Reparatur')
  const [msg, setMsg] = useState('')
  usePageMotion(root)
  const book = (when) => { setMsg((m) => withDate(m, when)); document.getElementById('kontakt').scrollIntoView() }
  const ask = (t) => { setTopic('Reparatur'); setMsg((m) => keepDate(m, t)); document.getElementById('kontakt').scrollIntoView() }
  return (
    <div ref={root}>
      <Navbar />
      <main>
        <Hero />

        <section id="sortiment" className="bg-plate py-16 lg:py-24">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-6"><h2 className="h2 max-w-[17ch]">Alles eingeschaltet, alles zum Anfassen</h2><p className="max-w-sm text-lg">Wir führen lieber wenige Geräte, die wir selbst kennen.</p></div>
            <ul data-reveal className="mt-10 grid gap-4 md:grid-cols-4 md:grid-rows-[repeat(2,19rem)]">
              {RANGE.map((r) => (
                <li key={r.title} className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl bg-case ${r.cls}`}>
                  <div className="min-h-0 flex-1 overflow-hidden"><img src={`/img/${r.img}.webp`} alt={r.alt} loading="lazy" width="1900" height="1266" className={`h-56 w-full object-cover transition-transform duration-700 group-hover:scale-105 md:h-full ${r.tall ? 'object-[62%_50%]' : ''}`} /></div>
                  <div className="p-5"><h3 className={r.tall ? 'text-2xl lg:text-4xl' : 'text-xl'}>{r.title}</h3><p className="mt-1.5">{r.text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="reparatur" className="wrap py-16 lg:py-28">
          <h2 className="h2 max-w-[18ch]">Kaputt heißt nicht gleich neu</h2>
          <div data-reveal className="mt-10 grid gap-4 lg:grid-cols-3"><Diagnose onAsk={ask} /><Board /><Setup /></div>
        </section>

        <section className="wrap pb-16 lg:pb-28">
          <h2 className="h2">Drei Schritte zur Reparatur</h2>
          <div className="mt-10 grid gap-5">
            {STEPS.map((s, i) => (
              <article key={s.title} data-stack className={`grid overflow-hidden rounded-2xl tall:sticky tall:top-24 md:grid-cols-[auto_1fr_1.1fr] lg:min-h-[440px] ${s.cls}`}>
                <p className="wide-type px-6 pt-6 text-7xl md:w-40 md:px-9 md:pt-9 lg:w-56 lg:text-[11rem] lg:leading-[.8]" aria-hidden>{i + 1}</p>
                <div className="flex flex-col p-6 md:p-9 md:pt-10"><h3 className="text-3xl lg:text-4xl">{s.title}</h3><p className="mt-4 max-w-md text-lg">{s.text}</p></div>
                <img src={`/img/${s.img}.webp`} alt={s.alt} loading="lazy" width="1900" height="1266" className="h-60 w-full object-cover md:h-full" />
              </article>
            ))}
          </div>
        </section>

        <section aria-label="In Zahlen" className="bg-signal">
          <div className="wrap grid gap-8 py-14 md:grid-cols-3 lg:py-20">
            {[[24, ' Std.', 'bis zum Kostenvoranschlag'], [30, ' Tage', 'umtauschen, auch ausgepackt'], [12, ' Monate', 'Garantie auf jede Reparatur']].map(([n, s, t]) => <p key={t} className="border-t-4 border-ink pt-4 text-lg font-semibold"><span className="wide-type block whitespace-nowrap text-4xl xl:text-6xl"><CountUp end={n} suffix={s} /></span><span className="mt-3 block">{t}</span></p>)}
          </div>
        </section>

        <section id="service" className="on-dark bg-ink py-16 text-white lg:py-28">
          <div className="wrap">
            <h2 className="h2 max-w-[16ch]">Was wir sonst noch machen</h2>
            <ul className="mt-12 grid gap-px overflow-hidden rounded-2xl bg-white/20 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICES.map(({ icon: I, title, text }) => <li key={title} className="group bg-ink p-6 transition-colors hover:bg-[#22272B] sm:p-8"><span className="grid h-12 w-12 place-items-center rounded-lg bg-signal text-ink transition-transform duration-300 group-hover:translate-x-1"><I size={24} aria-hidden /></span><h3 className="mt-8 text-xl">{title}</h3><p className="mt-2 text-white/85">{text}</p></li>)}
            </ul>
          </div>
        </section>

        <section className="wrap py-16 lg:py-24">
          <h2 className="h2">Fair, auch wenn es nichts zu verkaufen gibt</h2>
          <dl data-reveal className="mt-10 grid gap-4 md:grid-cols-3">
            {[['Ehrliche Auskunft', 'Lohnt sich die Reparatur nicht, sagen wir das. Die Prüfung kostet dann nichts.'], ['Keine Provision', 'Im Laden verdient niemand mehr, wenn Sie das teurere Gerät nehmen.'], ['Ihre Daten bleiben privat', 'Wir öffnen nur, was für die Reparatur nötig ist, und fragen vorher.']].map(([t, d]) => <div key={t} className="rounded-2xl border-2 border-ink p-6"><dt className="text-xl font-bold">{t}</dt><dd className="mt-2">{d}</dd></div>)}
          </dl>
        </section>

        <section id="termin" className="wrap pb-16 lg:pb-28">
          <h2 className="h2 max-w-[18ch]">Termin ohne Warten</h2>
          <p className="mt-5 max-w-xl text-lg">Sie können jederzeit einfach vorbeikommen. Mit Termin nehmen wir uns sofort Zeit, für Beratung oder Reparatur.</p>
          <div className="mt-10"><Booking hours={BOOKABLE} holidays={HOLIDAYS} onBook={book} /></div>
        </section>

        <section id="kontakt" className="bg-plate py-16 lg:py-28">
          <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <h2 className="h2">Fragen kostet nichts</h2>
              <ul className="mt-8 grid gap-2 text-lg font-semibold">
                <li><a className="inline-flex min-h-[44px] items-center gap-3" href="tel:+496990009178"><Phone size={21} aria-hidden /> 069 90009 178</a></li>
                <li><a className="inline-flex min-h-[44px] items-center gap-3" href="mailto:hallo@steckwerk.example"><Mail size={21} aria-hidden /> hallo@steckwerk.example</a></li>
                <li className="flex min-h-[44px] items-center gap-3"><MapPin size={21} className="shrink-0" aria-hidden /> Beispielstraße 78, 60316 Frankfurt</li>
              </ul>
              <table className="mt-8 w-full max-w-sm text-left"><caption className="pb-2 text-left"><OpenState /></caption><tbody>{[['Montag bis Freitag', '10 bis 19 Uhr'], ['Samstag', '10 bis 16 Uhr'], ['Sonntag', 'geschlossen']].map(([a, b]) => <tr key={a} className="border-t border-ink/25"><th scope="row" className="py-3 font-normal">{a}</th><td className="py-3 text-right font-semibold">{b}</td></tr>)}</tbody></table>
            </div>
            <div className="self-start rounded-2xl bg-case p-5 sm:p-9">
              <DemoForm topicLabel="Worum geht es?" topics={['Reparatur', 'Beratung zum Kauf', 'Einrichtung', 'Lieferung und Montage', 'Etwas anderes']} topic={topic} onTopic={setTopic} message={msg} onMessage={setMsg}
                placeholder="Gerät, Modell und was passiert ist" fileHint="Fotos vom Gerät auswählen oder hierher ziehen, höchstens 5" submit="Anfrage senden" doneTitle="Ist angekommen." doneText="Im echten Betrieb würden wir uns innerhalb eines Werktags melden." />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-8 border-signal bg-case">
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-10"><Logo /><ul className="flex flex-wrap gap-x-7 font-semibold">{NAV.map(([l, h]) => <li key={h}><a href={h} className="inline-flex min-h-[44px] items-center underline-offset-4 hover:underline">{l}</a></li>)}</ul></div>
        <div className="wrap flex flex-wrap gap-x-6 pb-5"><p className="mr-auto py-2.5">Demo-Website, erfundenes Unternehmen</p><Link className="py-2.5 underline underline-offset-4" to="/impressum">Impressum</Link><Link className="py-2.5 underline underline-offset-4" to="/datenschutz">Datenschutz</Link></div>
      </footer>
    </div>
  )
}
