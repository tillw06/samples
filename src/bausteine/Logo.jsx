import { FIRMA } from '../inhalt.js'

/* Brückenbogen unter gespannter Schnur. Dieselbe Zeichnung wie in public/favicon.svg und server/logo.tsx. */
export default function Logo() {
  return (
    <span className="titel flex items-center gap-2.5 text-xl leading-none">
      <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true" fill="none"><rect width="36" height="36" rx="8" fill="var(--akzent)" /><path d="M7 28.5V26a11 11 0 0 1 22 0v2.5" stroke="#fff" strokeWidth="4" /><path d="M4.5 10.5h27" stroke="var(--lohe)" strokeWidth="2.4" /></svg>
      {FIRMA.name}
    </span>
  )
}
