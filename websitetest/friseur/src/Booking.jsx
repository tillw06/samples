import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const MONTHS_AHEAD = 3
const WEEK_TIMES = ['9:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00']
const SATURDAY_TIMES = ['9:00', '10:00', '11:00', '12:00', '13:00', '14:00']

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const sameDay = (a, b) => a && b && a.toDateString() === b.toDateString()
const longDate = (d) => d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

/* Gesetzliche Feiertage in Nordrhein-Westfalen */
function isHoliday(d) {
  const y = d.getFullYear()
  if (['1.1', '1.5', '3.10', '1.11', '25.12', '26.12'].includes(`${d.getDate()}.${d.getMonth() + 1}`)) return true
  const a = y % 19, b = Math.floor(y / 100), c = y % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  const easter = new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1)
  return [-2, 1, 39, 50, 60].some((x) => sameDay(addDays(easter, x), d))
}

/* Beispielbelegung: immer gleich für dasselbe Datum. Für den echten Betrieb durch Daten aus dem Terminsystem ersetzen. */
const noise = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
function slotsFor(d) {
  const seed = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()
  const load = noise(seed) < 0.1 ? 1 : 0.2 + noise(seed + 7) * 0.4
  return (d.getDay() === 6 ? SATURDAY_TIMES : WEEK_TIMES).map((time, i) => ({ time, taken: noise(seed * 3 + i * 17) < load }))
}

function dayState(d, first, last) {
  if (d < first || d > last) return 'past'
  if (d.getDay() < 2 || isHoliday(d)) return 'closed'
  return slotsFor(d).every((s) => s.taken) ? 'full' : 'free'
}
const STATE_LABEL = { past: 'nicht buchbar', closed: 'geschlossen', full: 'ausgebucht', free: 'freie Termine' }

export default function Booking({ onBook }) {
  const { first, last, next } = useMemo(() => {
    const first = addDays(new Date(), 1)
    const last = new Date(first.getFullYear(), first.getMonth() + MONTHS_AHEAD + 1, 0)
    let next = first
    while (next < last && dayState(next, first, last) !== 'free') next = addDays(next, 1)
    return { first, last, next }
  }, [])
  const [month, setMonth] = useState(new Date(next.getFullYear(), next.getMonth(), 1))
  const [day, setDay] = useState(next)
  const [time, setTime] = useState(null)

  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const blanks = (month.getDay() + 6) % 7
  const move = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const canBack = month > first
  const canNext = new Date(month.getFullYear(), month.getMonth() + 1, 1) <= last
  const slots = slotsFor(day)
  const pick = (d) => { setDay(d); setTime(null) }

  return (
    <article className="grid border-[3px] border-ink bg-white lg:grid-cols-[1.25fr_1fr]">
      <div className="p-4 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-4xl sm:text-5xl" aria-live="polite">{month.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h3>
          <div className="flex gap-1">
            <button aria-label="Vorheriger Monat" disabled={!canBack} onClick={() => move(-1)} className="grid h-12 w-12 place-items-center transition-colors enabled:hover:bg-powder disabled:opacity-30"><ChevronLeft /></button>
            <button aria-label="Nächster Monat" disabled={!canNext} onClick={() => move(1)} className="grid h-12 w-12 place-items-center transition-colors enabled:hover:bg-powder disabled:opacity-30"><ChevronRight /></button>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-7 gap-1 text-center text-sm font-bold sm:gap-1.5" aria-hidden>{WEEKDAYS.map((w) => <span key={w}>{w}</span>)}</div>
        <div className="mt-2 grid grid-cols-7 gap-1 sm:gap-1.5" role="group" aria-label="Tag wählen">
          {Array.from({ length: count }, (_, i) => {
            const d = new Date(month.getFullYear(), month.getMonth(), i + 1)
            const state = dayState(d, first, last)
            const active = sameDay(d, day)
            return (
              <button key={d.toDateString()} disabled={state !== 'free'} aria-pressed={active} aria-label={`${longDate(d)}, ${STATE_LABEL[state]}`} onClick={() => pick(d)} style={i ? undefined : { gridColumnStart: blanks + 1 }}
                className={`h-11 text-lg font-bold tabular-nums transition-colors sm:h-14 sm:text-xl ${active ? 'bg-tomato text-white' : state === 'free' ? 'bg-powder hover:bg-ink hover:text-white' : state === 'full' ? 'day-full text-ink/60' : 'font-normal text-ink/50'}`}>{i + 1}</button>
            )
          })}
        </div>
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
          <li className="flex items-center gap-2"><span className="h-5 w-5 bg-powder" />Frei</li>
          <li className="flex items-center gap-2"><span className="day-full h-5 w-5" />Ausgebucht</li>
          <li className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center font-normal text-ink/50">7</span>Nicht buchbar</li>
        </ul>
      </div>
      <div className="flex flex-col border-t-[3px] border-ink p-4 sm:p-8 lg:border-l-[3px] lg:border-t-0">
        <h3 className="text-4xl sm:text-5xl" aria-live="polite">{longDate(day)}</h3>
        <div className="mt-6 grid grid-cols-3 gap-2" role="group" aria-label="Uhrzeit wählen">
          {slots.map(({ time: t, taken }) => (
            <button key={t} disabled={taken} aria-pressed={t === time} aria-label={`${t} Uhr, ${taken ? 'belegt' : 'frei'}`} onClick={() => setTime(t)} className={`min-h-[56px] font-bold leading-tight transition-colors ${t === time ? 'bg-tomato text-white' : taken ? 'day-full text-ink/65' : 'bg-powder hover:bg-ink hover:text-white'}`}>
              {t}{taken && <span className="block text-sm font-normal">belegt</span>}
            </button>
          ))}
        </div>
        <div className="mt-auto pt-6">
          <button className="btn w-full disabled:pointer-events-none disabled:bg-ink/10 disabled:text-ink/70" disabled={!time} onClick={() => onBook(`${longDate(day)} um ${time} Uhr`)}>{time ? `${time} Uhr anfragen` : 'Uhrzeit wählen'}</button>
          <p className="mt-3 text-sm">Beispielkalender, keine echte Buchung.</p>
        </div>
      </div>
    </article>
  )
}
