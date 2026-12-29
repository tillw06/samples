import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowLeft, Check, Upload, X } from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

export const REDUCED =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* Einblenden beim Scrollen ([data-reveal]), Startanimation ([data-hero]) und Kartenstapel ([data-stack]) */
export function usePageMotion(ref) {
  useEffect(() => {
    if (REDUCED) return
    const mm = gsap.matchMedia(ref)
    mm.add('all', () => {
      gsap.from('[data-hero]', { y: 44, opacity: 0, duration: 1, delay: 0.15, stagger: 0.12, ease: 'power3.out' })
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el.children, {
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          y: 36, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', clearProps: 'transform,opacity',
        })
      })
    })
    mm.add('(min-width: 900px) and (min-height: 640px)', () => {
      const cards = gsap.utils.toArray('[data-stack]')
      cards.slice(0, -1).forEach((card, i) => {
        gsap.fromTo(card, { scale: 1, filter: 'brightness(1) blur(0px)' }, {
          scale: 0.92, filter: 'brightness(0.8) blur(3px)', ease: 'none',
          scrollTrigger: { trigger: cards[i + 1], start: 'top 65%', end: 'top 110px', scrub: 0.6 },
        })
      })
    })
    const refresh = () => ScrollTrigger.refresh()
    document.fonts?.ready.then(refresh)
    window.addEventListener('load', refresh)
    return () => { window.removeEventListener('load', refresh); mm.revert() }
  }, [ref])
}

export function useScrolled(limit = 60) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > limit)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [limit])
  return scrolled
}

/* Mobiles Menü: Escape schließt, Hintergrund scrollt nicht mit */
export function useMenu() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const key = (e) => e.key === 'Escape' && setOpen(false)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', key)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', key) }
  }, [open])
  return [open, setOpen]
}

/* Zählt 0..n-1 im Kreis, steht bei reduzierter Bewegung still */
export function useCycle(n, ms) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (REDUCED) return
    const t = setInterval(() => setI((v) => (v + 1) % n), ms)
    return () => clearInterval(t)
  }, [n, ms])
  return [i, setI]
}

export function CountUp({ end, prefix = '', suffix = '', duration = 1600 }) {
  const [value, setValue] = useState(REDUCED ? end : 0)
  const ref = useRef(null)
  useEffect(() => {
    if (REDUCED) return
    let raf
    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      obs.disconnect()
      const start = performance.now()
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration)
        setValue(Math.round(end * (1 - Math.pow(1 - t, 3))))
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    obs.observe(ref.current)
    return () => { obs.disconnect(); cancelAnimationFrame(raf) }
  }, [end, duration])
  return <span ref={ref} className="tabular-nums">{prefix}{value}{suffix}</span>
}

/* Vorführ-Formular: zeigt den kompletten Ablauf, verschickt aber nichts */
export function DemoForm({ topicLabel, topics, topic, onTopic, message, onMessage, placeholder, fileHint, submit, doneTitle, doneText }) {
  const [state, setState] = useState('idle')
  const [files, setFiles] = useState([])
  const [note, setNote] = useState('')
  const done = useRef(null)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { if (state === 'sent') done.current?.focus() }, [state])

  const add = (list) => {
    const images = [...list].filter((f) => f.type.startsWith('image/'))
    const next = [...files, ...images]
    setNote(images.length < list.length ? 'Nur Bilddateien sind möglich.' : next.length > 5 ? 'Es sind höchstens 5 Bilder möglich.' : '')
    setFiles(next.slice(0, 5))
  }
  const send = (e) => {
    e.preventDefault()
    setState('sending')
    timer.current = setTimeout(() => setState('sent'), 1200)
  }

  if (state === 'sent')
    return (
      <div className="form-done" ref={done} tabIndex={-1} role="status">
        <span className="form-check"><Check size={30} strokeWidth={2.4} aria-hidden /></span>
        <h3>{doneTitle}</h3>
        <p>{doneText}</p>
        <p className="form-note">Das ist eine Demo-Website: Es wurde nichts verschickt und nichts gespeichert.</p>
        <button type="button" className="btn-plain" onClick={() => { setState('idle'); setFiles([]); onMessage('') }}>Formular noch einmal öffnen</button>
      </div>
    )

  return (
    <form className="form" onSubmit={send}>
      <label>Name<input name="name" autoComplete="name" required /></label>
      <label>E-Mail<input name="email" type="email" autoComplete="email" required /></label>
      <label>Telefon (freiwillig)<input name="tel" type="tel" autoComplete="tel" /></label>
      <label>{topicLabel}
        <select value={topic} onChange={(e) => onTopic(e.target.value)}>{topics.map((t) => <option key={t}>{t}</option>)}</select>
      </label>
      <label className="wide">Nachricht
        <textarea rows={5} required value={message} onChange={(e) => onMessage(e.target.value)} placeholder={placeholder} />
      </label>
      <div className="wide">
        <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files) }}>
          <Upload size={20} aria-hidden />
          <span>{fileHint}</span>
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        </label>
        {note && <p className="form-note" role="alert">{note}</p>}
        {files.length > 0 && (
          <ul className="files">
            {files.map((f, i) => (
              <li key={i}><span>{f.name}</span>
                <button type="button" aria-label={`${f.name} entfernen`} onClick={() => setFiles(files.filter((_, k) => k !== i))}><X size={16} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="wide form-end">
        <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Wird gesendet …' : submit}</button>
        <p className="form-note">Vorführung: Dieses Formular verschickt nichts.</p>
      </div>
    </form>
  )
}

export function LegalPage({ title, children }) {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    const before = document.title
    document.title = title
    return () => { document.title = before }
  }, [pathname, title])
  return (
    <main className="legal">
      <Link to="/" className="btn-plain"><ArrowLeft size={18} aria-hidden /> Zur Startseite</Link>
      <h1>{title}</h1>
      <p className="legal-note">Mustertext einer Demo-Website mit erfundenem Unternehmen. Vor einer echten Veröffentlichung durch geprüfte Angaben ersetzen.</p>
      {children}
    </main>
  )
}
