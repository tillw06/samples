/* Weicher Wechsel zwischen Seiten: Die neue Seite gleitet über die alte, die Navigation bleibt stehen.
   Seiten werden erst bei Bedarf geladen, aber schon beim Zeigen auf den Link, damit nichts leer aufblitzt. */
import { Suspense, lazy, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ruhig } from './bewegung.js'

const lager = new Map()

/* seite('/preise', () => import('./seiten/Preise.jsx')) ergibt eine Komponente für <Route element> */
export function seite(pfad, holen) {
  const eintrag = { fertig: null }
  eintrag.laden = () => holen().then((m) => { eintrag.fertig = m.default; return m })
  lager.set(pfad, eintrag)
  const Spaeter = lazy(eintrag.laden)
  return function Seite() {
    // Einmal beim Öffnen festgelegt: Ein späterer Wechsel würde ausgefüllte Formulare leeren
    const [Inhalt] = useState(() => eintrag.fertig ?? Spaeter)
    return <Suspense fallback={<div className="min-h-screen bg-grund" />}><Inhalt /></Suspense>
  }
}

export function SeitenLink({ to, onClick, ...rest }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [pfad, anker] = to.replace(/\?[^#]*/, '').split('#')
  const vorladen = () => lager.get(pfad)?.laden().catch(() => {})

  const klick = async (e) => {
    const neuerTab = e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey
    if (neuerTab || ruhig() || pathname === pfad || !document.startViewTransition) return onClick?.(e)
    e.preventDefault()
    // Bei langsamer Leitung nicht warten lassen, dann geht es ohne Vorladen weiter
    await Promise.race([vorladen(), new Promise((r) => setTimeout(r, 600))])

    const html = document.documentElement
    html.dataset.uebergang = pfad === '/' ? 'zurueck' : 'vor'
    const uebergang = document.startViewTransition(() => {
      flushSync(() => { onClick?.(e); navigate(to) })
      const ziel = anker && document.getElementById(anker)
      if (ziel) ziel.scrollIntoView({ behavior: 'instant' })
      else window.scrollTo({ top: 0, behavior: 'instant' })
    })
    uebergang.ready.catch(() => {})
    uebergang.finished.catch(() => {}).finally(() => { delete html.dataset.uebergang })
  }

  return <Link to={to} onPointerEnter={vorladen} onPointerDown={vorladen} onFocus={vorladen} onClick={klick} {...rest} />
}
