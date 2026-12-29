import { useRef } from 'react'
import { useSichtbar } from '../bewegung.js'
import Bild from './Bild.jsx'

/* schritte: { titel, text, bild?, alt?, punkte? }
   stapel Karten legen sich beim Scrollen übereinander. Eindrucksvoll, aber lang: nur mit guten Fotos
   zeile  drei bis vier Spalten, die Linie zeichnet sich einmal. Kurz, der Normalfall */
export default function Ablauf({ art = 'zeile', kopf, schritte }) {
  const ref = useRef(null)
  const da = useSichtbar(ref, 0.2)
  if (art === 'stapel') return (
    <div className="inhalt">
      {kopf}
      <ol className="mt-10 grid gap-4 lg:gap-8" ref={ref}>
        {schritte.map((s, i) => (
          <li key={s.titel} data-stapel className={`grid overflow-hidden rounded-karte shadow-karte hoch:sticky hoch:top-24 md:min-h-[26rem] md:grid-cols-[1.25fr_1fr] ${['bg-flaeche', 'auf-akzent', 'auf-tief'][i % 3]}`}>
            <div className="flex flex-col justify-between gap-5 p-7 sm:p-10 lg:p-14">
              <span className="titel text-5xl leading-none text-akzent-text lg:text-8xl" aria-hidden="true">{i + 1}</span>
              <div><h3 className="titel text-[1.7rem] sm:text-4xl lg:text-5xl">{s.titel}</h3><p className="mt-3 max-w-lg text-lg text-leise">{s.text}</p>{s.punkte && <ul className="mt-4 flex flex-wrap gap-2">{s.punkte.map((p) => <li key={p} className="rounded-knopf border border-current px-4 py-1">{p}</li>)}</ul>}</div>
            </div>
            <Bild name={s.bild} alt={s.alt} sizes="(min-width: 768px) 45vw, 100vw" className="h-40 w-full object-cover md:h-full" />
          </li>
        ))}
      </ol>
    </div>
  )
  return (
    <div className="inhalt">
      {kopf}
      <ol ref={ref} className="relative mt-10 grid gap-7 md:auto-cols-fr md:grid-flow-col md:gap-10 lg:mt-14">
        <span aria-hidden="true" className={`absolute bg-akzent-text transition-transform duration-[1400ms] ease-out max-md:bottom-6 max-md:left-[1.45rem] max-md:top-6 max-md:w-0.5 max-md:origin-top md:left-0 md:right-0 md:top-[1.45rem] md:h-0.5 md:origin-left ${da ? 'scale-100' : 'max-md:scale-y-0 md:scale-x-0'}`} />
        {schritte.map((s, i) => (
          <li key={s.titel} className="relative grid grid-cols-[auto_1fr] gap-5 md:block">
            <span className="titel relative grid h-12 w-12 place-items-center rounded-full bg-akzent text-lg leading-none text-akzent-schrift shadow-[0_0_0_8px_var(--grund)]" aria-hidden="true">{i + 1}</span>
            <div className="pt-2 md:pt-6"><h3 className="titel-3">{s.titel}</h3><p className="mt-2 max-w-sm text-leise">{s.text}</p></div>
          </li>
        ))}
      </ol>
    </div>
  )
}
