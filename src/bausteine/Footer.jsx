import { DEMO_ZEILE, FIRMA } from '../inhalt.js'
import { SeitenLink } from '../Uebergang.jsx'
import { NaviLink } from './Navigation.jsx'

export default function Footer({ links }) {
  return (
    <footer className="auf-tief mt-auto">
      <div className="inhalt grid gap-9 pb-10 pt-14 md:grid-cols-[1.6fr_1fr_1fr] lg:pt-20">
        <div><p className="titel text-[clamp(2.4rem,6vw,4.6rem)]">{FIRMA.name}</p><p className="mt-3 max-w-sm text-leise">{FIRMA.zusatz}</p></div>
        <ul className="max-md:flex max-md:flex-wrap max-md:gap-x-6">{links.map(([name, ziel]) => <li key={ziel}><NaviLink href={ziel} className="inline-flex min-h-[44px] items-center underline-offset-4 hover:underline">{name}</NaviLink></li>)}</ul>
        <div>
          <address className="not-italic">{FIRMA.strasse}<br />{FIRMA.ort}</address>
          <a href={FIRMA.telefon.link} className="mt-1 inline-flex min-h-[44px] items-center font-semibold">{FIRMA.telefon.text}</a><br />
          <a href={`mailto:${FIRMA.email}`} className="inline-flex min-h-[44px] items-center">{FIRMA.email}</a>
        </div>
      </div>
      <div className="inhalt"><div className="flex flex-wrap items-center gap-x-6 border-t border-linie py-3">
        <p className="mr-auto py-2 font-semibold">{DEMO_ZEILE}</p>
        {[['Impressum', '/impressum'], ['Datenschutz', '/datenschutz']].map(([name, ziel]) => <SeitenLink key={ziel} to={ziel} className="inline-flex min-h-[44px] items-center underline underline-offset-4">{name}</SeitenLink>)}
      </div></div>
    </footer>
  )
}
