import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Droplets, Fence, Leaf, Mail, MapPin, Menu, Phone, Scissors, Shovel, Sprout, Trees, X } from 'lucide-react'
import { CountUp, DemoForm, useCycle, useMenu, usePageMotion, useScrolled } from './lib.jsx'
import Booking, { withDate } from './Booking.jsx'

const NAV = [
  ['Gartenjahr', '#gartenjahr'],
  ['Ablauf', '#ablauf'],
  ['Leistungen', '#leistungen'],
  ['Termin', '#termin'],
  ['Kontakt', '#kontakt'],
]

/* Besichtigungen Montag bis Freitag, Feiertage in Hamburg */
const VISITS = ['8:00', '10:00', '12:00', '14:00', '15:30']
const HOURS = { 1: VISITS, 2: VISITS, 3: VISITS, 4: VISITS, 5: VISITS.slice(0, 3) }
const HOLIDAYS = { fixed: ['31.10'] }

const SERVICES = [
  { icon: Sprout, title: 'Gartenplanung', text: 'Aufmaß, Skizze und Pflanzplan. Sie sehen vor dem ersten Spatenstich, was wo wächst.' },
  { icon: Trees, title: 'Bepflanzung', text: 'Stauden, Gehölze und Hecken, passend zu Boden, Licht und der Zeit, die Sie haben.' },
  { icon: Shovel, title: 'Wege und Terrassen', text: 'Naturstein, Klinker oder Kies auf einem Unterbau, der auch nach dem Winter gerade liegt.' },
  { icon: Scissors, title: 'Schnitt und Pflege', text: 'Hecken, Obstbäume und Beete, einmalig oder in festen Terminen übers Jahr.' },
  { icon: Droplets, title: 'Bewässerung', text: 'Tropfschläuche und Regenwasserspeicher, damit der August Ihren Garten nicht ausdörrt.' },
  { icon: Fence, title: 'Zäune und Sichtschutz', text: 'Holz, Flechtwerk oder eine Hecke, die mit den Jahren dichter wird.' },
]

const MONTHS = [
  ['Jan', 'Januar', 'Planen und Obstbäume schneiden', 'An frostfreien Tagen schneiden wir Obstgehölze. Drinnen entstehen die Pläne fürs Frühjahr.'],
  ['Feb', 'Februar', 'Starke Schnitte erledigen', 'Hecken und Sträucher stark zurücknehmen, bevor ab März die Vogelbrut beginnt.'],
  ['Mär', 'März', 'Beete vorbereiten', 'Boden lockern, Kompost einarbeiten, Stauden teilen und erste Gehölze setzen.'],
  ['Apr', 'April', 'Stauden pflanzen', 'Der Boden ist warm und feucht. Neue Stauden wurzeln jetzt schnell an.'],
  ['Mai', 'Mai', 'Rasen und Kübel', 'Nach den Eisheiligen dürfen empfindliche Pflanzen raus. Rasen lässt sich gut säen.'],
  ['Jun', 'Juni', 'Hecken in Form bringen', 'Leichter Formschnitt, vorher schauen wir nach Nestern. Bewässerung einstellen.'],
  ['Jul', 'Juli', 'Wege und Terrassen bauen', 'Trockene Wochen sind gut für Unterbau, Pflaster und Mauern.'],
  ['Aug', 'August', 'Wässern und nachschneiden', 'Selten, dafür gründlich gießen. Verblühtes schneiden wir für die zweite Blüte.'],
  ['Sep', 'September', 'Neue Beete anlegen', 'Milder Boden und mehr Regen: die entspannteste Zeit, um einen Garten umzubauen.'],
  ['Okt', 'Oktober', 'Hecken und Zwiebeln setzen', 'Gehölze wurzeln noch vor dem Frost. Tulpen und Allium kommen in die Erde.'],
  ['Nov', 'November', 'Wurzelnackte Gehölze', 'Rosen, Hecken und Obstbäume sind jetzt günstiger und wachsen gut an.'],
  ['Dez', 'Dezember', 'Winterschutz', 'Kübel einpacken, Wasser abstellen, Laub als Decke auf die Beete legen.'],
]

const PLACES = [
  { name: 'Viel Sonne', plants: 'Lavendel, Fetthenne, Steppensalbei', tip: 'Braucht wenig Wasser, sobald es eingewachsen ist.', light: 3 },
  { name: 'Halbschatten', plants: 'Storchschnabel, Akelei, Waldgeißbart', tip: 'Schließt schnell Lücken und unterdrückt Unkraut.', light: 2 },
  { name: 'Schatten', plants: 'Farn, Funkie, Elfenblume', tip: 'Bringt Ruhe unter Bäume und an Nordwände.', light: 1 },
]

const STEPS = [
  { title: 'Wir gehen durch Ihren Garten', text: 'Beim ersten Termin messen wir auf, prüfen den Boden und hören zu. Wo sitzen Sie abends? Was nervt? Was soll bleiben?', img: 'stufen', alt: 'Trittsteine führen zu Stufen in einem dicht bewachsenen Garten', list: ['Aufmaß und Bodenprobe', 'Licht und Wasserlauf ansehen'], cls: 'bg-mist text-ink' },
  { title: 'Sie bekommen Plan und Preis', text: 'Ein Pflanzplan zum Anfassen und ein Angebot, in dem jede Position einzeln steht. Was Ihnen zu viel ist, streichen wir.', img: 'terrasse', alt: 'Steinterrasse mit geschwungenen Stufen und geschnittenen Hecken', list: ['Pflanzplan mit allen Arten', 'Angebot nach Positionen'], cls: 'bg-clay text-white' },
  { title: 'Wir bauen und bleiben dran', text: 'Dasselbe Team legt an und pflegt. Im ersten Jahr schauen wir regelmäßig, was angewachsen ist, und ersetzen, was es nicht geschafft hat.', img: 'haende', alt: 'Hände setzen eine Pflanze in dunkle Erde', list: ['Ein festes Team', 'Nachschau im ersten Jahr'], cls: 'bg-moss text-paper' },
]

function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-xl">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-moss text-paper"><Leaf size={19} aria-hidden /></span>
      Immergrund
    </span>
  )
}

function Navbar() {
  const scrolled = useScrolled()
  const [open, setOpen] = useMenu()
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6">
      <nav aria-label="Hauptmenü" className={`mx-auto flex max-w-6xl items-center justify-between rounded-full py-2 pl-3 pr-2 transition-all duration-300 ${scrolled || open ? 'bg-white shadow-[0_8px_30px_rgb(28_40_27/.14)]' : ''}`}>
        <a href="#start" className="flex min-h-[44px] items-center" onClick={() => setOpen(false)}><Logo /></a>
        <div className="hidden items-center gap-7 font-medium lg:flex">
          {NAV.filter(([, h]) => h !== '#termin').map(([l, h]) => <a key={h} href={h} className="py-2 underline-offset-8 hover:underline">{l}</a>)}
          <a href="#termin" className="btn !min-h-[44px] !py-2">Termin anfragen</a>
        </div>
        <button className="grid h-11 w-11 place-items-center rounded-full bg-moss text-paper lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Menü schließen' : 'Menü öffnen'} onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>
      {open && (
        <div id="menu" className="fadein mt-2 grid gap-1 rounded-3xl bg-moss p-6 font-display text-3xl text-paper lg:hidden">
          {NAV.map(([l, h]) => <a key={h} href={h} className="py-2" onClick={() => setOpen(false)}>{l}</a>)}
          <a href="tel:+494066969120" className="mt-4 font-body text-lg font-semibold">040 66969 120</a>
        </div>
      )}
    </header>
  )
}

/* Pflanzplan, der sich beim Laden selbst zeichnet */
function PlantPlan() {
  const plants = [[92, 96, 34, '#7FA05A'], [150, 74, 22, '#A94E29'], [66, 160, 24, '#A94E29'], [124, 150, 28, '#2C4A2A'], [300, 250, 40, '#7FA05A'], [246, 288, 22, '#2C4A2A'], [350, 192, 24, '#A94E29'], [70, 290, 30, '#7FA05A']]
  return (
    <svg viewBox="0 0 420 360" className="h-auto w-full" role="img" aria-label="Pflanzplan mit Weg, Terrasse und Beeten">
      <rect width="420" height="360" rx="18" fill="#fff" />
      <g stroke="#D8E3CB">{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${i * 32 + 18} 14V346`} />)}{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M14 ${i * 32 + 20}H406`} />)}</g>
      <g fill="none" stroke="#1C281B" strokeWidth="2" strokeLinecap="round">
        <path pathLength="1" className="draw" d="M200 346C190 280 250 250 222 190S180 110 236 100" />
        <path pathLength="1" className="draw" d="M236 346C228 292 288 256 258 184S228 128 262 118" />
        <path pathLength="1" className="draw" d="M236 28H392V128H236Z" fill="#F0F4EA" />
        <path pathLength="1" className="draw" d="M288 28V128M340 28V128M236 78H392" strokeWidth="1" />
      </g>
      {plants.map(([x, y, r, c], i) => (
        <g key={i} className="fadein" style={{ animationDelay: `${1 + i * 0.13}s`, animationFillMode: 'backwards' }}>
          <circle cx={x} cy={y} r={r} fill={c} fillOpacity=".2" stroke={c} strokeWidth="2" />
          {[0, 60, 120].map((a) => <path key={a} d={`M${x - r * 0.62} ${y}H${x + r * 0.62}`} stroke={c} strokeWidth="1.4" transform={`rotate(${a} ${x} ${y})`} />)}
        </g>
      ))}
      <g fontSize="15" fill="#1C281B" fontWeight="600"><text x="250" y="60">Terrasse</text><text x="30" y="226">Staudenbeet</text><text x="310" y="322">Felsenbirne</text></g>
    </svg>
  )
}

function Hero() {
  return (
    <section id="start" className="relative pt-28 sm:pt-32">
      <div className="wrap grid items-end gap-x-12 gap-y-6 pb-10 lg:grid-cols-[1.5fr_1fr] lg:pb-14">
        <h1 data-hero className="text-[clamp(2.7rem,7.4vw,6.4rem)] leading-[.98]">Gärten, die mit Ihnen älter werden.</h1>
        <div data-hero className="max-w-md lg:pb-3">
          <p className="text-lg">Immergrund plant, baut und pflegt Gärten in Hamburg. Vom Reihenhausbeet bis zum alten Obstgarten.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#termin" className="btn">Termin anfragen <ArrowRight size={18} aria-hidden /></a>
            <a href="tel:+494066969120" className="btn btn-line">040 66969 120</a>
          </div>
        </div>
      </div>
      <div className="relative">
        <img src="/img/hero.webp" alt="Kiesweg durch einen dicht eingewachsenen Garten mit Bank" width="1900" height="1425" fetchPriority="high" className="h-[58svh] min-h-[360px] w-full object-cover object-[50%_60%]" />
        <div className="absolute -bottom-20 right-[-3.5rem] w-[min(74vw,430px)] rotate-[-3deg] rounded-[18px] shadow-[0_24px_60px_rgb(20_30_18/.35)] sm:right-[5vw]"><PlantPlan /></div>
      </div>
    </section>
  )
}

function YearPlanner() {
  const [m, setM] = useState(() => new Date().getMonth())
  const [, name, title, text] = MONTHS[m]
  return (
    <article className="rounded-[28px] bg-white p-6 sm:p-9 lg:col-span-2">
      <h3 className="text-2xl sm:text-3xl">Was steht wann an?</h3>
      <p className="mt-2 max-w-lg">Wählen Sie einen Monat. Dann sehen Sie, wofür er im Garten gut ist.</p>
      <div className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-12" role="group" aria-label="Monat wählen">
        {MONTHS.map(([s, full], i) => (
          <button key={s} aria-label={full} aria-pressed={i === m} onClick={() => setM(i)} className={`min-h-[48px] rounded-2xl font-semibold transition-colors ${i === m ? 'bg-moss text-paper' : 'bg-paper hover:bg-mist'}`}>{s}</button>
        ))}
      </div>
      <div key={m} className="fadein mt-6 grid gap-x-8 gap-y-2 border-t border-mist pt-6 sm:min-h-[8.5rem] sm:grid-cols-[1fr_1.4fr]" aria-live="polite">
        <p className="font-display text-2xl text-clay">{name}</p>
        <div><p className="text-lg font-bold">{title}</p><p>{text}</p></div>
      </div>
    </article>
  )
}

const LEAVES = [[12, 0, 5.2, 26, 34], [26, 2.1, 6, 18, -26], [39, 0.9, 5.6, 30, 40], [52, 3.2, 6.4, 20, -30], [64, 1.5, 5.4, 26, 22], [77, 2.7, 6.2, 22, -38], [88, 0.4, 5.8, 17, 18]]
const LEAF_STATES = ['Schneiden', 'Pflanzen', 'Wässern', 'Eingewachsen']

function LeafFall() {
  const [s] = useCycle(LEAF_STATES.length, 2400)
  return (
    <article className="flex flex-col overflow-hidden rounded-[28px] bg-mist">
      <div className="relative h-64 overflow-hidden" aria-hidden>
        <svg viewBox="0 0 400 70" className="absolute inset-x-0 top-0 w-full">
          <path d="M-10 14C90 34 180 8 270 26S380 30 410 18" fill="none" stroke="#5A4431" strokeWidth="9" strokeLinecap="round" />
          <path d="M120 22C140 40 150 44 172 52M262 24C280 42 300 44 316 58" fill="none" stroke="#5A4431" strokeWidth="4" strokeLinecap="round" />
          {[[40, 30, 20], [96, 32, -30], [172, 54, 10], [214, 26, 40], [316, 60, -20], [356, 34, 30]].map(([x, y, r], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${r})`} d="M0 0C-12 8-12 22 0 32C12 22 12 8 0 0Z" fill={i % 2 ? '#2C4A2A' : '#7FA05A'} />)}
        </svg>
        {LEAVES.map(([left, delay, dur, size, dx], i) => (
          <svg key={i} viewBox="0 0 24 34" className="falls absolute top-8" style={{ left: `${left}%`, width: size, '--dx': `${dx}px`, '--rot': `${dx * 6}deg`, animation: `drift ${dur}s ease-in ${delay}s infinite backwards` }}>
            <path d="M12 1C1 9 1 23 12 32C23 23 23 9 12 1Z" fill={i % 3 === 0 ? '#A94E29' : '#7FA05A'} /><path d="M12 5V33" stroke="#1A2E1A" strokeOpacity=".5" strokeWidth="1.4" />
          </svg>
        ))}
        <svg viewBox="0 0 400 34" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-9 w-full"><path d={'M0 34V20' + Array.from({ length: 40 }, (_, i) => `L${i * 10 + 5} ${i % 3 ? 6 : 1}L${i * 10 + 10} 22`).join('') + 'V34Z'} fill="#2C4A2A" /></svg>
      </div>
      <div className="flex-1 bg-moss p-6 text-paper sm:p-8">
        <h3 className="text-2xl">Pflege, die man kaum merkt</h3>
        <p className="mt-2 opacity-90">Wir kommen in festen Abständen. Sie müssen an nichts denken.</p>
        <p key={s} className="fadein mt-4 font-semibold text-[#C5DDA8]">Gerade dran: {LEAF_STATES[s]}</p>
      </div>
    </article>
  )
}

function PlaceStack() {
  const [active, setActive] = useCycle(PLACES.length, 4200)
  return (
    <article className="grid gap-8 rounded-[28px] bg-white p-6 sm:p-9 lg:col-span-3 lg:grid-cols-[1fr_1.3fr] lg:items-center">
      <div>
        <h3 className="text-2xl sm:text-3xl">Der Standort entscheidet</h3>
        <p className="mt-2 max-w-md">Wir pflanzen, was an der Stelle von allein gut wächst. Das spart Wasser, Dünger und Ärger.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {PLACES.map((p, i) => <button key={p.name} aria-pressed={i === active} onClick={() => setActive(i)} className={`min-h-[44px] rounded-full px-5 font-semibold transition-colors ${i === active ? 'bg-moss text-paper' : 'bg-paper hover:bg-mist'}`}>{p.name}</button>)}
        </div>
      </div>
      <div className="relative h-56 sm:h-48">
        {PLACES.map((p, i) => {
          const o = (i - active + PLACES.length) % PLACES.length
          return (
            <div key={p.name} aria-hidden={o !== 0} className="absolute inset-x-0 top-0 h-44 rounded-3xl border border-mist p-5 transition-all duration-700 sm:h-40 sm:p-6" style={{ transform: `translateY(${o * 16}px) scale(${1 - o * 0.05})`, zIndex: 3 - o, background: ['#F0F4EA', '#D8E3CB', '#BCCFA9'][o] }}>
              <div className={o ? 'opacity-0' : 'transition-opacity duration-500'}>
                <p className="flex items-center justify-between font-display text-xl">{p.plants}</p>
                <p className="mt-2">{p.tip}</p>
                <p className="mt-3 flex items-center gap-1.5" ><span className="mr-2 text-sm font-semibold">Licht</span>{[1, 2, 3].map((n) => <span key={n} className={`h-3 w-8 rounded-full ${n <= p.light ? 'bg-clay' : 'bg-ink/15'}`} />)}</p>
              </div>
            </div>
          )
        })}
      </div>
    </article>
  )
}

function Contact({ msg, setMsg }) {
  const [topic, setTopic] = useState('Garten neu anlegen')
  return (
    <section id="kontakt" className="py-20 lg:py-32">
      <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.35fr]">
        <div>
          <h2 className="h2">Erzählen Sie uns von Ihrem Garten.</h2>
          <p className="mt-5 max-w-md text-lg">Ein paar Sätze und zwei, drei Fotos reichen für den Anfang.</p>
          <ul className="mt-8 grid gap-4 text-lg font-semibold">
            <li><a className="flex min-h-[44px] items-center gap-3" href="tel:+494066969120"><Phone size={20} className="text-clay" aria-hidden /> 040 66969 120</a></li>
            <li><a className="flex min-h-[44px] items-center gap-3" href="mailto:hallo@immergrund.example"><Mail size={20} className="text-clay" aria-hidden /> hallo@immergrund.example</a></li>
            <li className="flex min-h-[44px] items-center gap-3"><MapPin size={20} className="shrink-0 text-clay" aria-hidden /> Beispielstraße 12, 22765 Hamburg</li>
          </ul>
          <img src="/img/allium.webp" alt="Lila Zierlauch in einem grünen Beet" loading="lazy" width="1900" height="1268" className="mt-10 hidden aspect-[3/2] w-full rounded-[28px] object-cover lg:block" />
        </div>
        <div className="self-start rounded-[28px] bg-mist p-6 sm:p-10">
          <DemoForm topicLabel="Worum geht es?" topics={['Garten neu anlegen', 'Weg oder Terrasse', 'Laufende Pflege', 'Baum oder Hecke', 'Etwas anderes']} topic={topic} onTopic={setTopic} message={msg} onMessage={setMsg}
            placeholder="Größe, Lage und was Sie sich wünschen" fileHint="Fotos vom Garten auswählen oder hierher ziehen, höchstens 5" submit="Anfrage senden" doneTitle="Danke, das hilft uns weiter." doneText="Im echten Betrieb würden wir uns jetzt mit einem Terminvorschlag melden." />
        </div>
      </div>
    </section>
  )
}

export default function App() {
  const root = useRef(null)
  const [msg, setMsg] = useState('')
  const book = (when) => { setMsg((m) => withDate(m, when)); document.getElementById('kontakt').scrollIntoView() }
  usePageMotion(root)
  return (
    <div ref={root}>
      <Navbar />
      <main>
        <Hero />

        <section id="gartenjahr" className="wrap pb-20 pt-40 lg:pb-32 lg:pt-44">
          <h2 className="h2 max-w-3xl">Ein Garten ist nie fertig. Das ist das Schöne daran.</h2>
          <div data-reveal className="mt-12 grid gap-5 lg:grid-cols-3"><YearPlanner /><LeafFall /><PlaceStack /></div>
        </section>

        <section aria-label="In Zahlen" className="bg-clay text-white">
          <div className="wrap grid gap-10 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:items-end lg:py-20">
            {[[12, ' Monate', 'schauen wir nach jeder Neuanlage, ob alles angewachsen ist.'], [1, ' Team', 'plant, baut und pflegt.'], [48, ' Std.', 'bis zur ersten Antwort.']].map(([n, s, t], i) => (
              <p key={s} className="text-lg"><span className={`num block leading-none ${i ? 'text-5xl lg:text-6xl' : 'text-6xl lg:text-8xl'}`}><CountUp end={n} suffix={s} /></span><span className="mt-3 block max-w-xs">{t}</span></p>
            ))}
          </div>
        </section>

        <section id="ablauf" className="wrap py-20 lg:py-32">
          <h2 className="h2 max-w-3xl">So wird aus Rasen ein Garten</h2>
          <div className="mt-12 grid gap-6 lg:gap-10">
            {STEPS.map((s, i) => (
              <article key={s.title} data-stack className={`grid overflow-hidden rounded-[32px] tall:sticky tall:top-24 lg:min-h-[480px] lg:grid-cols-[1.2fr_1fr] ${s.cls}`}>
                <div className="flex flex-col gap-6 p-7 sm:p-12 lg:gap-9">
                  <p className="num text-6xl lg:text-8xl" aria-hidden>{i + 1}</p>
                  <div><h3 className="text-3xl sm:text-4xl">{s.title}</h3><p className="mt-4 max-w-lg text-lg">{s.text}</p>
                    <ul className="mt-5 flex flex-wrap gap-2">{s.list.map((l) => <li key={l} className="rounded-full border border-current px-4 py-1.5 font-medium">{l}</li>)}</ul></div>
                </div>
                <img src={`/img/${s.img}.webp`} alt={s.alt} loading="lazy" width="1200" height="900" className="h-64 w-full object-cover lg:h-full" />
              </article>
            ))}
          </div>
        </section>

        <section id="leistungen" className="bg-deep py-20 text-paper lg:py-32">
          <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.7fr]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className="h2">Was wir machen</h2>
              <img src="/img/gaertner.webp" alt="Gärtner mit Werkzeug zwischen hohen Stauden" loading="lazy" width="1900" height="1266" className="mt-8 aspect-[4/3] w-full rounded-[28px] object-cover" />
            </div>
            <ul className="grid gap-px self-start bg-paper/20 sm:grid-cols-2">
              {SERVICES.map(({ icon: I, title, text }) => (
                <li key={title} className="group bg-deep py-8 sm:p-8"><I size={30} strokeWidth={1.7} className="text-[#A9C98A] transition-transform duration-300 group-hover:-translate-y-1" aria-hidden /><h3 className="mt-5 text-2xl">{title}</h3><p className="mt-2 text-paper/80">{text}</p></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="wrap grid items-center gap-10 pt-20 lg:grid-cols-[1fr_1.1fr] lg:pt-32">
          <img src="/img/hecke.webp" alt="Heckenschere an einer dichten grünen Hecke" loading="lazy" width="1900" height="1266" className="aspect-[4/3] w-full rounded-[28px] object-cover" />
          <div>
            <h2 className="h2">Worauf Sie sich verlassen können</h2>
            <dl data-reveal className="mt-8 divide-y divide-ink/20 border-y border-ink/20">
              {[['Der Preis steht vorher fest', 'Ändert sich etwas, rufen wir an, bevor es Geld kostet.'], ['Anwachsen ist unsere Sache', 'Was im ersten Jahr eingeht, ersetzen wir.'], ['Wir räumen auf', 'Schnittgut, Erde und Verpackung nehmen wir mit.']].map(([t, d]) => (
                <div key={t} className="py-5"><dt className="font-display text-xl">{t}</dt><dd className="mt-1">{d}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section id="termin" className="wrap pt-20 lg:pt-32">
          <h2 className="h2 max-w-3xl">Wann dürfen wir vorbeikommen?</h2>
          <p className="mt-5 max-w-xl text-lg">Für den ersten Rundgang durch Ihren Garten planen wir eine Stunde ein. Tag und Uhrzeit wählen, der Rest folgt im Formular.</p>
          <div className="mt-10"><Booking hours={HOURS} holidays={HOLIDAYS} onBook={book} /></div>
        </section>

        <Contact msg={msg} setMsg={setMsg} />
      </main>

      <footer className="bg-moss text-paper">
        <div className="wrap grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div><p className="font-display text-4xl">Immergrund</p><p className="mt-3 max-w-xs">Gartenbau in Hamburg. Geplant, gebaut und gepflegt von einem Team.</p></div>
          <ul className="grid content-start">{NAV.map(([l, h]) => <li key={h}><a className="inline-flex min-h-[44px] items-center underline-offset-4 hover:underline" href={h}>{l}</a></li>)}</ul>
          <p>Montag bis Freitag<br />7 bis 16 Uhr<br /><br />Beispielstraße 12<br />22765 Hamburg</p>
        </div>
        <div className="wrap flex flex-wrap items-center gap-x-6 border-t border-paper/25 py-4"><p className="mr-auto py-2">Demo-Website, erfundenes Unternehmen</p><Link className="py-2.5 underline underline-offset-4" to="/impressum">Impressum</Link><Link className="py-2.5 underline underline-offset-4" to="/datenschutz">Datenschutz</Link></div>
      </footer>
    </div>
  )
}
