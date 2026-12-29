import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Menu, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { FIRMA } from '../inhalt.js'
import { useGescrollt, useMenue } from '../bewegung.js'
import { SeitenLink } from '../Uebergang.jsx'
import Logo from './Logo.jsx'

/* Links zu Abschnitten funktionieren auch von Unterseiten aus */
export function NaviLink({ href, children, ...rest }) {
  const { pathname } = useLocation()
  if (href.startsWith('#') && pathname === '/') return <a href={href} {...rest}>{children}</a>
  return <SeitenLink to={href.startsWith('#') ? `/${href}` : href} {...rest}>{children}</SeitenLink>
}

function Untermenue({ name, ziel, punkte }) {
  const [offen, setOffen] = useState(false)
  const huelle = useRef(null)
  const knopf = useRef(null)
  useEffect(() => {
    if (!offen) return
    const klick = (e) => !huelle.current.contains(e.target) && setOffen(false)
    const taste = (e) => { if (e.key === 'Escape') { setOffen(false); knopf.current.focus() } }
    document.addEventListener('pointerdown', klick)
    document.addEventListener('keydown', taste)
    return () => { document.removeEventListener('pointerdown', klick); document.removeEventListener('keydown', taste) }
  }, [offen])
  const zu = () => setOffen(false)
  return (
    <div ref={huelle} className="relative" onBlur={(e) => { if (e.relatedTarget && !huelle.current.contains(e.relatedTarget)) zu() }}>
      <button ref={knopf} type="button" className="flex min-h-[44px] items-center gap-1.5" aria-expanded={offen} aria-controls="untermenue" onClick={() => setOffen(!offen)}>
        {name}<ChevronDown size={17} className={`transition-transform ${offen ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {offen && (
        <ul id="untermenue" className="erscheinen absolute right-0 top-full mt-2 w-60 rounded-karte bg-flaeche p-2 shadow-karte">
          <li><NaviLink href={ziel} className="flex min-h-[44px] items-center rounded-feld px-3 hover:bg-grund" onClick={zu}>Arbeiten bei uns</NaviLink></li>
          {punkte.map(([n, z]) => <li key={z}><NaviLink href={z} className="flex min-h-[44px] items-center rounded-feld px-3 hover:bg-grund" onClick={zu}>Bewerben: {n}</NaviLink></li>)}
        </ul>
      )}
    </div>
  )
}

export default function Navigation({ links, knopf = ['Vorhaben beschreiben', '#kontakt'] }) {
  const gescrollt = useGescrollt(10)
  const { offen, setOffen, zu, knopf: menueKnopf } = useMenue()
  return (
    <header className="navigation fixed inset-x-0 top-0 z-50">
      <a href="#inhalt" className="sprung">Zum Inhalt springen</a>
      <nav aria-label="Hauptmenü" className={`inhalt flex h-[4.5rem] !max-w-none items-center justify-between gap-6 bg-grund transition-shadow duration-300 ${gescrollt || offen ? 'shadow-[0_1.5px_0_var(--akzent)]' : ''}`}>
        <NaviLink href="#start" className="flex min-h-[44px] items-center" onClick={zu}><Logo /></NaviLink>
        <div className="hidden items-center gap-6 font-medium lg:flex">
          {links.map(([name, ziel, punkte]) => punkte
            ? <Untermenue key={ziel} name={name} ziel={ziel} punkte={punkte} />
            : <NaviLink key={ziel} href={ziel} className="py-2.5 decoration-2 underline-offset-8 hover:underline">{name}</NaviLink>)}
          <NaviLink href={knopf[1]} className="knopf !min-h-[44px] !px-5 !py-2">{knopf[0]}</NaviLink>
        </div>
        <button ref={menueKnopf} className="grid h-12 w-12 shrink-0 place-items-center rounded-knopf bg-akzent text-akzent-schrift lg:hidden" aria-expanded={offen} aria-controls="menue" aria-label={offen ? 'Menü schließen' : 'Menü öffnen'} onClick={() => setOffen(!offen)}>
          {offen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </nav>
      {offen && (
        <div id="menue" className="auf-tief erscheinen grid max-h-[calc(100dvh-4.5rem)] gap-1 overflow-auto rounded-b-karte p-6 shadow-karte lg:hidden">
          {links.map(([name, ziel, punkte]) => (
            <div key={ziel}>
              <NaviLink href={ziel} className="titel flex min-h-[48px] items-center text-3xl" onClick={zu}>{name}</NaviLink>
              {punkte && <div className="flex flex-wrap gap-x-5">{punkte.map(([n, z]) => <NaviLink key={z} href={z} className="inline-flex min-h-[44px] items-center underline underline-offset-4" onClick={zu}>{n}</NaviLink>)}</div>}
            </div>
          ))}
          <NaviLink href={knopf[1]} className="knopf mt-4" onClick={zu}>{knopf[0]}</NaviLink>
          <a href={FIRMA.telefon.link} className="mt-2 flex min-h-[44px] items-center justify-center font-semibold">{FIRMA.telefon.text}</a>
        </div>
      )}
    </header>
  )
}
