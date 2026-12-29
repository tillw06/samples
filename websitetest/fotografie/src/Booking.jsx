import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const MONTHS_AHEAD = 3

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const sameDay = (a, b) => a.toDateString() === b.toDateString()
const longDate = (d) => d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1)
}
/* Bundesweite Feiertage plus die des Bundeslands (fixed: 'Tag.Monat', moving: Tage ab Ostersonntag) */
function isHoliday(d, { fixed = [], moving = [] }) {
  if (['1.1', '1.5', '3.10', '25.12', '26.12', ...fixed].includes(`${d.getDate()}.${d.getMonth() + 1}`)) return true
  const e = easter(d.getFullYear())
  return [-2, 1, 39, 50, ...moving].some((x) => sameDay(addDays(e, x), d))
}

/* Beispielbelegung: immer gleich für dasselbe Datum. Für den echten Betrieb durch Daten aus dem Terminsystem ersetzen. */
const noise = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
function slotsFor(d, hours) {
  const seed = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()
  const load = noise(seed) < 0.12 ? 1 : 0.2 + noise(seed + 7) * 0.4
  return (hours[d.getDay()] ?? []).map((time, i) => ({ time, taken: noise(seed * 3 + i * 17) < load }))
}

const STATE_LABEL = { off: 'nicht buchbar', full: 'ausgebucht', free: 'freie Termine' }

/* hours: buchbare Zeiten je Wochentag (0 = Sonntag). mark: Zusatz am gewählten Tag */
export default function Booking({ hours, holidays = {}, onBook, mark }) {
  const { first, last, next, stateOf } = useMemo(() => {
    const first = addDays(new Date(), 1)
    const last = new Date(first.getFullYear(), first.getMonth() + MONTHS_AHEAD + 1, 0)
    const stateOf = (d) => {
      const slots = slotsFor(d, hours)
      if (d < first || d > last || !slots.length || isHoliday(d, holidays)) return 'off'
      return slots.every((s) => s.taken) ? 'full' : 'free'
    }
    let next = first
    while (next < last && stateOf(next) !== 'free') next = addDays(next, 1)
    return { first, last, next, stateOf }
  }, [hours, holidays])
  const [month, setMonth] = useState(new Date(next.getFullYear(), next.getMonth(), 1))
  const [day, setDay] = useState(next)
  const [time, setTime] = useState(null)

  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const move = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))

  return (
    <div className="cal">
      <div className="cal-month">
        <div className="cal-head">
          <h3 aria-live="polite">{month.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h3>
          <button aria-label="Vorheriger Monat" disabled={month <= first} onClick={() => move(-1)}><ChevronLeft /></button>
          <button aria-label="Nächster Monat" disabled={new Date(month.getFullYear(), month.getMonth() + 1, 1) > last} onClick={() => move(1)}><ChevronRight /></button>
        </div>
        <div className="cal-grid cal-week" aria-hidden>{WEEKDAYS.map((w) => <span key={w}>{w}</span>)}</div>
        <div className="cal-grid" role="group" aria-label="Tag wählen">
          {Array.from({ length: count }, (_, i) => {
            const d = new Date(month.getFullYear(), month.getMonth(), i + 1)
            const state = stateOf(d)
            const active = sameDay(d, day)
            return (
              <button key={d.toDateString()} className={`cal-day is-${state}`} disabled={state !== 'free'} aria-pressed={active} aria-label={`${longDate(d)}, ${STATE_LABEL[state]}`} style={i ? undefined : { gridColumnStart: ((month.getDay() + 6) % 7) + 1 }} onClick={() => { setDay(d); setTime(null) }}>
                {i + 1}{active && mark}
              </button>
            )
          })}
        </div>
        <ul className="cal-key">
          <li><span className="cal-day is-free" />Frei</li>
          <li><span className="cal-day is-full" />Ausgebucht</li>
          <li><span className="cal-day is-off">7</span>Nicht buchbar</li>
        </ul>
      </div>
      <div className="cal-times">
        <h3 aria-live="polite">{longDate(day)}</h3>
        <div className="cal-slots" role="group" aria-label="Uhrzeit wählen">
          {slotsFor(day, hours).map(({ time: t, taken }) => (
            <button key={t} className={`cal-slot is-${taken ? 'full' : 'free'}`} disabled={taken} aria-pressed={t === time} aria-label={`${t} Uhr, ${taken ? 'belegt' : 'frei'}`} onClick={() => setTime(t)}>
              {t}{taken && <small>belegt</small>}
            </button>
          ))}
        </div>
        <div className="cal-end">
          <button className="btn" disabled={!time} onClick={() => onBook(`${longDate(day)} um ${time} Uhr`)}>{time ? `${time} Uhr anfragen` : 'Uhrzeit wählen'}</button>
          <p>Beispielkalender, keine echte Buchung.</p>
        </div>
      </div>
    </div>
  )
}

/* Setzt den Wunschtermin in die Nachricht, ohne schon Geschriebenes zu verlieren */
const LINE = /^Wunschtermin: .*$/m
export const withDate = (msg, when) => [msg.replace(LINE, '').trim(), `Wunschtermin: ${when}.`].filter(Boolean).join('\n')
export const keepDate = (msg, text) => [text.trim(), msg.match(LINE)?.[0]].filter(Boolean).join('\n')
