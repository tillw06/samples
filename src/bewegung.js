import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export const ruhig = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* Die gesamte Bewegung einer Seite. Alles läuft genau einmal:
   [data-start]  Kopfbereich beim Laden
   [data-rein]   Kinder erscheinen beim Hinscrollen. Sparsam einsetzen, zwei bis drei Gruppen je Seite
   [data-stapel] Karten legen sich übereinander (nur auf großen Bildschirmen) */
export function useSeitenBewegung(ref) {
  useEffect(() => {
    if (ruhig()) return
    const mm = gsap.matchMedia(ref)
    mm.add('all', () => {
      gsap.from('[data-start]', { y: 40, opacity: 0, duration: 0.9, delay: 0.1, stagger: 0.1, ease: 'power3.out', clearProps: 'transform,opacity' })
      gsap.utils.toArray('[data-rein]').forEach((el) => {
        gsap.from(el.children, {
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          y: 32, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity',
        })
      })
    })
    mm.add('(min-width: 900px) and (min-height: 640px)', () => {
      const karten = gsap.utils.toArray('[data-stapel]')
      karten.slice(0, -1).forEach((karte, i) => {
        gsap.fromTo(karte, { scale: 1, filter: 'brightness(1)' }, {
          scale: 0.94, filter: 'brightness(.85)', ease: 'none',
          scrollTrigger: { trigger: karten[i + 1], start: 'top 65%', end: 'top 110px', scrub: 0.6 },
        })
      })
    })
    const neu = () => ScrollTrigger.refresh()
    document.fonts?.ready.then(neu)
    window.addEventListener('load', neu)
    return () => { window.removeEventListener('load', neu); mm.revert() }
  }, [ref])
}

/* Ankunft über /#abschnitt von einer Unterseite */
export function useAnker() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [hash])
}

export function useGescrollt(ab = 60) {
  const [ja, setJa] = useState(false)
  useEffect(() => {
    const an = () => setJa(window.scrollY > ab)
    an()
    window.addEventListener('scroll', an, { passive: true })
    return () => window.removeEventListener('scroll', an)
  }, [ab])
  return ja
}

/* Wird einmal true, sobald das Element zu sehen ist */
export function useSichtbar(ref, schwelle = 0.35) {
  const [da, setDa] = useState(false)
  useEffect(() => {
    const wache = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setDa(true); wache.disconnect() } }, { threshold: schwelle })
    wache.observe(ref.current)
    return () => wache.disconnect()
  }, [ref, schwelle])
  return da
}

/* Handymenü: Escape schließt, der Rest der Seite ist so lange gesperrt, danach geht der Fokus zurück zum Knopf */
export function useMenue() {
  const [offen, setOffen] = useState(false)
  const knopf = useRef(null)
  const zu = useCallback(() => setOffen(false), [])
  useEffect(() => {
    if (!offen) return
    const taste = (e) => { if (e.key === 'Escape') { setOffen(false); knopf.current?.focus() } }
    const breit = window.matchMedia('(min-width: 1024px)')
    const rest = document.querySelectorAll('main, footer')
    rest.forEach((e) => { e.inert = true })
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', taste)
    breit.addEventListener('change', zu)
    return () => {
      rest.forEach((e) => { e.inert = false })
      document.body.style.overflow = ''
      window.removeEventListener('keydown', taste)
      breit.removeEventListener('change', zu)
    }
  }, [offen, zu])
  return { offen, setOffen, zu, knopf }
}

/* Zählt 0, 1, 2 … bis zum letzten Zustand und bleibt dort stehen. Startet neu, wenn sich runde ändert. */
export function useStufen(anzahl, ms, runde = 1) {
  const [i, setI] = useState(anzahl - 1)
  useEffect(() => {
    if (!runde || ruhig()) return
    setI(0)
    let n = 0
    const t = setInterval(() => { n += 1; setI(n); if (n >= anzahl - 1) clearInterval(t) }, ms)
    return () => clearInterval(t)
  }, [anzahl, ms, runde])
  return i
}
