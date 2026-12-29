import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { FIRMA, NAVI } from '../inhalt.js'
import { SeitenLink } from '../Uebergang.jsx'
import Footer from '../bausteine/Footer.jsx'
import Navigation from '../bausteine/Navigation.jsx'

/* Markiert Angaben, die vor der Veröffentlichung ergänzt werden müssen. Das Prüfskript zählt sie. */
export const Fehlt = ({ children }) => <mark className="fehlt" data-fehlt>{children}</mark>

export default function Rechtstext({ titel, children }) {
  useEffect(() => {
    const vorher = document.title
    document.title = `${titel} | ${FIRMA.name}`
    return () => { document.title = vorher }
  }, [titel])
  return (
    <div className="flex min-h-screen flex-col">
      <Navigation links={NAVI} />
      <main id="inhalt" className="inhalt pb-20 pt-32 lg:pt-40">
        <div className="rechtstext">
          <SeitenLink to="/" className="textlink"><ArrowLeft size={18} aria-hidden="true" /> Zur Startseite</SeitenLink>
          <h1 className="mt-5 text-[clamp(2.3rem,6vw,4rem)]">{titel}</h1>
          <p className="mt-6 rounded-feld border-[1.5px] border-current p-4">Mustertext einer Demo-Website mit erfundenem Unternehmen. Für eine echte Website bitte rechtlich prüfen lassen.</p>
          {children}
        </div>
      </main>
      <Footer links={NAVI} />
    </div>
  )
}
