import { useEffect } from 'react'
import { RechnungForm } from '../../rechnung/components/RechnungForm'
import { ECKEN, FARBEN } from '../../rechnung/einstellungen'
import { NAVI } from '../inhalt.js'
import Footer from '../bausteine/Footer.jsx'
import Navigation from '../bausteine/Navigation.jsx'

const design = { '--tinte': FARBEN.tinte, '--grau': FARBEN.grau, '--linie': FARBEN.linie, '--rand': FARBEN.rand, '--grund': FARBEN.grund, '--akzent': FARBEN.akzent, '--knopf': FARBEN.knopf, '--radius': ECKEN }

export default function Rechnung() {
  useEffect(() => {
    const vorher = document.title
    document.title = 'Rechnung schreiben | Lohbrück Bau'
    return () => { document.title = vorher }
  }, [])
  return (
    <div className="flex min-h-screen flex-col">
      <Navigation links={NAVI} />
      <main id="inhalt" className="pt-28 lg:pt-36">
        <div className="mx-auto max-w-[64rem] px-[clamp(1rem,4vw,2rem)]">
          <h1 className="text-[clamp(2.4rem,6vw,4.4rem)]">Rechnung schreiben</h1>
          <p className="mt-5 max-w-2xl text-lg text-leise">So schreibt das Büro Rechnungen, Abschläge und Schlussrechnungen. Beim Senden entsteht ein PDF mit E-Rechnung, dann gehen zwei Mails raus und das PDF kommt in Google Drive.</p>
        </div>
        <div className="rechnung !pt-8" style={design}><RechnungForm /></div>
      </main>
      <Footer links={NAVI} />
    </div>
  )
}
