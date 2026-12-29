import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, MapPin, Menu, Phone, X } from 'lucide-react'
import Booking from './Booking.jsx'
import { CountUp, DemoForm, useCycle, useMenu, usePageMotion } from './lib.jsx'

const NAV = [['Termin', '#termin'], ['Preise', '#preise'], ['Ablauf', '#ablauf'], ['Kontakt', '#kontakt']]

/* p = Preise in Euro für kurz, mittel, lang. Eine einzelne Zahl gilt für jede Länge. */
const PRICES = [
  { name: 'Waschen, schneiden, föhnen', text: 'Mit Beratung vor dem Spiegel, bevor die Schere rauskommt.', p: [42, 54, 66] },
  { name: 'Trockenschnitt', text: 'Für Locken und alle, die sofort sehen wollen, wie es fällt.', p: [34, 44, 54] },
  { name: 'Farbe, ein Ton', text: 'Ansatz bis Spitzen, inklusive Pflege.', p: [58, 74, 92] },
  { name: 'Strähnen und Balayage', text: 'Freihand oder mit Folie, je nach Haar und Ziel.', p: [95, 135, 175] },
  { name: 'Hochstecken', text: 'Für Hochzeit, Abiball oder einfach Samstag.', p: [55, 70, 85] },
  { name: 'Kinder bis 12 Jahre', text: 'Waschen und schneiden, Pausen inklusive.', p: 24 },
  { name: 'Bart', text: 'Konturen, Länge, heißes Tuch.', p: 24 },
]
const LENGTHS = [['Kurz', 'bis zum Kinn'], ['Mittel', 'bis zur Schulter'], ['Lang', 'über die Schulter']]

const LOOKS = [
  { img: 'locken', pos: '50% 66%', title: 'Locken', text: 'Trocken geschnitten, Strang für Strang.', alt: 'Frau mit weit ausgebreiteten dunklen Locken' },
  { img: 'kurz', title: 'Kurz', text: 'Textur oben, sauber an den Seiten.', alt: 'Person mit Brille und kurzem, strubbeligem Haar' },
  { img: 'wellen', title: 'Blond', text: 'Mehrere Töne, damit es nicht flach wirkt.', alt: 'Lange blonde Wellen von hinten' },
]

const STEPS = [
  { title: 'Erst reden', text: 'Zehn Minuten vor dem Spiegel, ohne Umhang. Wie viel Zeit haben Sie morgens? Was hat beim letzten Mal gestört?', img: 'portrait', alt: 'Frau mit kurzen dunklen Locken vor gelber Wand', cls: 'bg-powder text-ink' },
  { title: 'Dann schneiden', text: 'Wir erklären, was wir tun, und fragen nach, bevor es richtig kurz wird. Stopp sagen geht immer.', img: 'schnitt', alt: 'Nasses dunkles Haar wird mit Schere geschnitten', cls: 'bg-tomato text-white on-tomato' },
  { title: 'Selbst können', text: 'Beim Föhnen zeigen wir jeden Griff. Zu Hause soll es genauso aussehen, ohne zwanzig Produkte.', img: 'bart', alt: 'Mann mit Bart beim Nachschneiden', cls: 'bg-ink text-white on-ink' },
]

function Navbar() {
  const [open, setOpen] = useMenu()
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b-[3px] border-ink bg-white">
      <nav aria-label="Hauptmenü" className="flex h-16 items-stretch">
        <a href="#start" className="poster flex items-center px-[clamp(1.25rem,3.5vw,4rem)] text-4xl" onClick={() => setOpen(false)}>Strähne</a>
        <div className="ml-auto hidden md:flex">
          {NAV.slice(1).map(([l, h]) => <a key={h} href={h} className="flex items-center px-5 font-semibold transition-colors hover:bg-powder">{l}</a>)}
          <a href="#termin" className="flex items-center bg-tomato px-8 font-bold text-white transition-colors hover:bg-ink">Termin wählen</a>
        </div>
        <button className="ml-auto grid w-16 place-items-center bg-tomato text-white md:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Menü schließen' : 'Menü öffnen'} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </nav>
      {open && (
        <div id="menu" className="on-tomato fadein flex h-[calc(100dvh-4rem)] flex-col justify-center overflow-auto bg-tomato px-6 text-white md:hidden">
          {NAV.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)} className="poster py-2 text-7xl">{l}</a>)}
          <a href="tel:+492214710134" className="mt-8 text-xl font-bold">0221 4710 134</a>
        </div>
      )}
    </header>
  )
}

function Hero() {
  return (
    <section id="start" className="on-tomato relative grid bg-tomato pt-16 lg:min-h-[100svh] lg:grid-cols-[1.08fr_1fr]">
      <div className="wrap relative z-20 flex flex-col justify-between gap-10 pb-10 pt-10 text-white lg:pb-14 lg:pt-14">
        <h1 className="text-[clamp(4.9rem,25vw,8rem)] sm:text-[clamp(8rem,20vw,10rem)] lg:text-[min(14vw,26svh)] lg:leading-[.84]">
          <span data-hero className="block">Haare,</span>
          <span data-hero className="block">die mit-</span>
          <span data-hero className="block">machen.</span>
        </h1>
        <div data-hero className="flex flex-wrap items-end gap-x-10 gap-y-6">
          <p className="max-w-xs text-lg font-medium">Schnitt, Farbe und Locken in Köln. So geschnitten, dass es auch am dritten Morgen noch sitzt.</p>
          <a href="#termin" className="btn">Termin wählen</a>
        </div>
      </div>
      <div className="relative min-h-[88vw] overflow-hidden bg-powder lg:min-h-0">
        <img src="/img/hero.webp" alt="Frau mit kinnlangem rotem Bob vor blauem Wasser" width="1900" height="1266" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-[52%_50%]" />
      </div>
      <svg className="pointer-events-none absolute left-[52%] top-0 z-10 hidden h-full w-40 -translate-x-1/2 lg:block" viewBox="0 0 160 900" preserveAspectRatio="none" aria-hidden>
        {[0, 1, 2].map((i) => <path key={i} pathLength="1" className="strand" style={{ animationDelay: `${0.5 + i * 0.18}s` }} d={`M${52 + i * 24} -10C${150 + i * 14} 200 ${-40 + i * 20} 420 ${66 + i * 22} 620S${120 + i * 10} 800 ${50 + i * 26} 920`} fill="none" stroke={['#fff', '#1A1A1E', '#BDD4E7'][i]} strokeWidth="9" />)}
      </svg>
    </section>
  )
}

const HAIR = [[14, 0, 4.4, 40], [25, 1.7, 5, 28], [36, 0.8, 4.7, 46], [48, 2.6, 5.4, 34], [59, 1.2, 4.6, 42], [70, 3.1, 5.2, 30], [82, 0.4, 4.9, 38]]
const HAIR_STATES = ['Spitzen ab', 'Stufen rein', 'Pony kürzen', 'Fertig']

function HairFall() {
  const [s] = useCycle(HAIR_STATES.length, 2300)
  return (
    <article className="flex flex-col bg-powder">
      <div className="relative h-60 overflow-hidden" aria-hidden>
        <svg viewBox="0 0 240 90" className="absolute left-1/2 top-3 z-10 h-24 -translate-x-1/2">
          <g style={{ transformOrigin: '120px 45px', transform: 'rotate(16deg)', animation: 'snip-a 2.4s ease-in-out infinite' }}><path d="M120 45L232 38L120 52Z" fill="#1A1A1E" /><path d="M120 45L62 66" stroke="#1A1A1E" strokeWidth="9" /><ellipse cx="40" cy="73" rx="24" ry="13" fill="none" stroke="#D63A22" strokeWidth="9" transform="rotate(-18 40 73)" /></g>
          <g style={{ transformOrigin: '120px 45px', transform: 'rotate(-16deg)', animation: 'snip-b 2.4s ease-in-out infinite' }}><path d="M120 45L232 52L120 38Z" fill="#1A1A1E" /><path d="M120 45L62 24" stroke="#1A1A1E" strokeWidth="9" /><ellipse cx="40" cy="17" rx="24" ry="13" fill="none" stroke="#D63A22" strokeWidth="9" transform="rotate(18 40 17)" /></g>
          <circle cx="120" cy="45" r="5" fill="#fff" />
        </svg>
        {HAIR.map(([l, d, dur, w], i) => (
          <svg key={i} viewBox="0 0 50 24" className="falls absolute top-16" style={{ left: `${l}%`, width: w, '--dx': `${i % 2 ? 22 : -18}px`, '--rot': `${i % 2 ? 140 : -110}deg`, '--fall': '170px', animation: `drift ${dur}s ease-in ${d}s infinite backwards` }}>
            <path d="M3 18C14 2 32 2 47 14M6 21C18 8 32 8 44 18" fill="none" stroke={i % 3 ? '#8E2413' : '#D63A22'} strokeWidth="3.4" strokeLinecap="round" />
          </svg>
        ))}
      </div>
      <div className="flex-1 border-t-[3px] border-ink p-6 sm:p-8"><h3 className="text-5xl">Ab damit</h3><p className="mt-3">Trocken oder nass, Schere oder Maschine. Wir nehmen, was Ihr Haar braucht.</p><p key={s} className="fadein mt-3 font-bold">{HAIR_STATES[s]}</p></div>
    </article>
  )
}

function Looks() {
  const [a, setA] = useCycle(LOOKS.length, 3800)
  return (
    <article className="on-ink relative min-h-[26rem] overflow-hidden bg-ink text-white">
      {LOOKS.map((l, i) => <img key={l.img} src={`/img/${l.img}.webp`} alt={i === a ? l.alt : ''} aria-hidden={i !== a} loading="lazy" width="1200" height="1600" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: l.pos ?? '50% 25%', clipPath: i === a ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)', zIndex: i === a ? 1 : 0, transition: i === a ? 'clip-path .7s cubic-bezier(.3,0,.2,1)' : 'clip-path 0s .7s' }} />)}
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end">
        <div className="flex-1 bg-ink p-5"><h3 className="text-4xl">{LOOKS[a].title}</h3><p className="mt-1">{LOOKS[a].text}</p></div>
        <div className="grid">{LOOKS.map((l, i) => <button key={l.img} aria-label={`${l.title} zeigen`} aria-pressed={i === a} onClick={() => setA(i)} className={`poster h-12 w-12 text-2xl ${i === a ? 'bg-tomato' : 'bg-white text-ink'}`}>{i + 1}</button>)}</div>
      </div>
    </article>
  )
}

function Prices() {
  return (
    <section id="preise" className="wrap on-ink bg-ink py-20 text-white lg:py-28">
      <h2 className="h2">Was es kostet</h2>
      <p className="mt-6 max-w-xl text-lg">Kurze Haare brauchen weniger Zeit als lange. Deshalb richtet sich der Preis nach der Haarlänge und ist für alle gleich.</p>
      <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-2">
        {LENGTHS.map(([l, d]) => <div key={l} className="flex gap-2"><dt className="font-bold">{l}:</dt><dd>{d}</dd></div>)}
      </dl>
      <ul className="mt-10 border-t-[3px] border-white">
        {PRICES.map((x) => (
          <li key={x.name} className="grid gap-x-8 gap-y-4 border-b border-white/35 py-6 lg:grid-cols-[1fr_minmax(26rem,.85fr)] lg:items-center">
            <div><h3 className="text-4xl sm:text-5xl">{x.name}</h3><p className="mt-2 max-w-md">{x.text}</p></div>
            {Array.isArray(x.p) ? (
              <dl className="grid grid-cols-3 gap-2">
                {x.p.map((n, i) => <div key={i}><dt className="text-sm font-semibold">{LENGTHS[i][0]}</dt><dd className="poster whitespace-nowrap text-[2.6rem] tabular-nums sm:text-6xl">{n} €</dd></div>)}
              </dl>
            ) : (
              <dl><dt className="text-sm font-semibold">Jede Länge</dt><dd className="poster whitespace-nowrap text-[2.6rem] tabular-nums sm:text-6xl">{x.p} €</dd></dl>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-6">Beispielpreise, inklusive Mehrwertsteuer.</p>
    </section>
  )
}

export default function App() {
  const root = useRef(null)
  const [topic, setTopic] = useState('Schnitt')
  const [msg, setMsg] = useState('')
  usePageMotion(root)
  const book = (when) => {
    setMsg(`Ich hätte gern einen Termin am ${when}.`)
    document.getElementById('kontakt').scrollIntoView()
  }
  return (
    <div ref={root}>
      <Navbar />
      <main>
        <Hero />

        <section id="termin" className="wrap py-20 lg:py-28">
          <h2 className="h2">Termin wählen</h2>
          <p className="mt-4 max-w-xl text-lg">Tag antippen, Uhrzeit antippen, fertig. Der Termin steht dann schon im Formular.</p>
          <div data-reveal className="mt-10 grid gap-5 lg:grid-cols-2"><div className="lg:col-span-2"><Booking onBook={book} /></div><HairFall /><Looks /></div>
        </section>

        <section aria-label="In Zahlen" className="grid bg-powder md:grid-cols-3">
          {[[10, 'Minuten Beratung vor jedem Schnitt'], [14, 'Tage Zeit, falls wir nachschneiden sollen'], [5, 'Tage die Woche, Dienstag bis Samstag']].map(([n, t]) => (
            <p key={t} className="wrap flex items-center gap-5 border-ink py-8 text-lg font-semibold leading-snug max-md:border-b-[3px] md:py-14 md:[&:not(:last-child)]:border-r-[3px]"><span className="poster text-8xl text-ink lg:text-[9rem]"><CountUp end={n} /></span><span className="max-w-[12rem]">{t}</span></p>
          ))}
        </section>

        <section id="ablauf">
          {STEPS.map((s, i) => (
            <article key={s.title} data-stack className={`grid origin-top tall:sticky tall:top-16 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-2 ${s.cls}`}>
              <div className={`wrap flex flex-col justify-center py-14 lg:justify-start lg:pt-20 ${i % 2 ? 'lg:order-2' : ''}`}><h2 className="text-[clamp(4.5rem,13vw,8rem)] lg:text-[min(10.4vw,12rem)]">{s.title}</h2><p className="mt-6 max-w-md text-xl font-medium">{s.text}</p></div>
              <div className="relative min-h-[90vw] sm:min-h-[60vw] lg:min-h-0"><img src={`/img/${s.img}.webp`} alt={s.alt} loading="lazy" width="1200" height="1600" className="absolute inset-0 h-full w-full object-cover object-[50%_30%]" /></div>
            </article>
          ))}
        </section>

        <div className="relative z-10"><Prices /></div>

        <section className="grid lg:grid-cols-[1.2fr_1fr]">
          <img src="/img/farbe.webp" alt="Strähnen werden mit Pinsel und Folie gefärbt" loading="lazy" width="1900" height="1266" className="h-full min-h-[18rem] w-full object-cover" />
          <div className="wrap py-16 lg:py-24">
            <h2 className="text-[clamp(3rem,6vw,5.5rem)]">Versprochen</h2>
            <dl data-reveal className="mt-8 grid gap-7">
              {[['Passt etwas nicht, schneiden wir nach', 'Zwei Wochen lang, ohne Diskussion und ohne Rechnung.'], ['Der Preis steht vor dem Schnitt fest', 'Kommt etwas dazu, fragen wir zuerst.'], ['Kein Verkaufsgespräch', 'Wir empfehlen ein Produkt nur, wenn Sie danach fragen.']].map(([t, d]) => <div key={t} className="border-l-[6px] border-tomato pl-5"><dt className="text-xl font-bold leading-snug">{t}</dt><dd className="mt-1">{d}</dd></div>)}
            </dl>
          </div>
        </section>

        <section id="kontakt" className="grid scroll-mt-16 bg-powder lg:grid-cols-[1fr_1.2fr]">
          <div className="wrap py-16 lg:py-24">
            <h2 className="h2">Kommen Sie rum</h2>
            <ul className="mt-8 grid gap-3 text-lg font-semibold">
              <li><a className="inline-flex min-h-[44px] items-center gap-3" href="tel:+492214710134"><Phone size={21} aria-hidden /> 0221 4710 134</a></li>
              <li><a className="inline-flex min-h-[44px] items-center gap-3" href="mailto:hallo@straehne.example"><Mail size={21} aria-hidden /> hallo@straehne.example</a></li>
              <li className="flex min-h-[44px] items-center gap-3"><MapPin size={21} className="shrink-0" aria-hidden /> Beispielstraße 34, 50672 Köln</li>
            </ul>
            <p className="mt-6 text-lg">Dienstag bis Freitag 9 bis 19 Uhr<br />Samstag 9 bis 15 Uhr</p>
            <img src="/img/salon.webp" alt="Heller Salon mit schwarzen Stühlen vor Spiegeln" loading="lazy" width="1900" height="1266" className="mt-10 aspect-[3/2] w-full border-[3px] border-ink object-cover" />
          </div>
          <div className="wrap bg-white py-16 max-lg:border-t-[3px] max-lg:border-ink lg:border-l-[3px] lg:border-t-[3px] lg:border-ink lg:py-24">
            <DemoForm topicLabel="Was soll gemacht werden?" topics={['Schnitt', 'Farbe', 'Strähnen oder Balayage', 'Locken', 'Bart', 'Hochstecken']} topic={topic} onTopic={setTopic} message={msg} onMessage={setMsg}
              placeholder="Wunschtermin und was Sie vorhaben" fileHint="Bild vom Wunschschnitt auswählen oder hierher ziehen, höchstens 5" submit="Termin anfragen" doneTitle="Alles klar!" doneText="Im echten Betrieb würden wir den Termin jetzt bestätigen." />
          </div>
        </section>
      </main>

      <footer className="wrap on-tomato overflow-hidden bg-tomato pt-14 text-white">
        <div className="flex flex-wrap justify-between gap-8 text-lg font-semibold">
          <p>Beispielstraße 34<br />50672 Köln</p>
          <ul className="flex flex-wrap gap-x-7">{NAV.map(([l, h]) => <li key={h}><a href={h} className="inline-flex min-h-[44px] items-center underline-offset-4 hover:underline">{l}</a></li>)}</ul>
        </div>
        <p className="poster mt-10 text-[27vw] leading-[.8]" aria-hidden>Strähne</p>
        <div className="mt-6 flex flex-wrap gap-x-6 border-t-[3px] border-white py-4"><p className="mr-auto py-2.5">Demo-Website, erfundenes Unternehmen</p><Link className="py-2.5 underline underline-offset-4" to="/impressum">Impressum</Link><Link className="py-2.5 underline underline-offset-4" to="/datenschutz">Datenschutz</Link></div>
      </footer>
    </div>
  )
}
