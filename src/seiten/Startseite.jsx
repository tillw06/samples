import { useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { ART_BESCHREIBUNG, ART_LABEL, BEWERBUNGSARTEN, MAX_ANHANG_BYTES_GESAMT, POSITIONEN, formatBytes } from '../../shared/bewerbung-config.js'
import { ANLIEGEN, BEGINN, MAX_KONTAKT_ANHAENGE } from '../../shared/kontakt-config.js'
import { NAVI } from '../inhalt.js'
import { useAnker, useSeitenBewegung } from '../bewegung.js'
import { verarbeiteDatei } from '../dateien.js'
import { SeitenLink } from '../Uebergang.jsx'
import Ablauf from '../bausteine/Ablauf.jsx'
import Bild from '../bausteine/Bild.jsx'
import { DemoHinweis, sendeAn, zustellText } from '../bausteine/Demo.jsx'
import Footer from '../bausteine/Footer.jsx'
import Formular from '../bausteine/Formular.jsx'
import { HausAnimiert, HausWaehlbar } from '../bausteine/Hausschnitt.jsx'
import Navigation from '../bausteine/Navigation.jsx'
import Titel from '../bausteine/Titel.jsx'

const BESTAND = {
  dach: { name: 'Dachstuhl', urteil: 'Bleibt meistens', text: 'Trockenes Holz trägt auch nach hundert Jahren. Feucht wird es zuerst an der Traufe, wo die Sparren aufliegen. Dann tauschen wir einzelne Enden und nicht den ganzen Dachstuhl.' },
  decke: { name: 'Balkendecken', urteil: 'Kommt darauf an', text: 'Durchhängende Balken sind oft gesund. Entscheidend sind die Köpfe in der Außenwand: Sind sie faul, setzen wir neue Enden an. Für eine neue Nutzung rechnen wir die Last neu.' },
  wand: { name: 'Außenwände', urteil: 'Bleiben meistens', text: 'Ziegel und Bruchstein halten, solange kein Wasser hineinläuft. Dichten Zementputz nehmen wir herunter, weil er die Feuchte einsperrt, und putzen mit Kalk.' },
  fenster: { name: 'Fenster', urteil: 'Kommt darauf an', text: 'Kastenfenster lassen sich oft aufarbeiten und innen abdichten. Einfach verglaste Flügel mit weichem Holz ersetzen wir.' },
  treppe: { name: 'Treppe', urteil: 'Muss oft weichen', text: 'Viele alte Treppen sind für eine neue Nutzung zu steil. Dann bauen wir eine neue. Gute Stufen heben wir auf, daraus wird zum Beispiel eine Bank.' },
  keller: { name: 'Gewölbekeller', urteil: 'Bleibt fast immer', text: 'Ein Gewölbe trägt, solange seine Seitenwände nicht ausweichen. Ganz trocken wird es selten. Als Lager oder Werkstatt reicht das, als Schlafzimmer nicht.' },
}

const LEISTUNGEN = [
  { bild: 'geruest', alt: 'Eingerüstetes Backsteinhaus', titel: 'Umbau und Sanierung', text: 'Aus Speicher, Schule oder Werkstatt wird etwas Neues. Wir planen die Statik und bauen selbst.' },
  { bild: 'dach', alt: 'Offener Dachstuhl aus dunklen Balken', titel: 'Dachstuhl und Holzbau', text: 'Balken anschuhen, Dachstühle ergänzen, Dachgeschosse ausbauen.' },
  { bild: 'mauer', alt: 'Hände setzen einen Ziegel auf eine Mauer', titel: 'Mauerwerk', text: 'Wände schließen, Stürze einziehen, Anbauten mauern. Alte Ziegel verwenden wir wieder, wenn sie fest sind.' },
  { bild: 'treppe', alt: 'Helle Treppe zwischen weißen Wänden', titel: 'Beton und Treppen', text: 'Decken, Fundamente und Treppen, wo der Bestand nicht reicht.' },
  { bild: 'putz', alt: 'Abgeplatzter Putz über altem Ziegelmauerwerk', titel: 'Untersuchung', text: 'Bohrkerne, Feuchtemessung, geöffnete Decken. Sie bekommen einen Bericht, auch wenn Sie danach nicht mit uns bauen.' },
]

const JAHRE = [
  [2003, 'Tragwerksplanerin Jana Reuther und Maurermeister Milan Vogt kaufen eine leere Gerberei an einer kleinen Brücke. Der Umbau ist ihr erster Auftrag.'],
  [2009, 'Nach mehreren Neubauten fällt die Entscheidung: Ab jetzt geht es vor allem um Häuser, die schon stehen.'],
  [2015, 'In der alten Trockenhalle eröffnet die Lehrwerkstatt.'],
  [2021, 'Wer hier arbeitet, kann Anteile am Unternehmen kaufen.'],
]

const SCHRITTE = [
  { titel: 'Ansehen', text: 'Wir gehen mit Ihnen durchs Haus. Ab jetzt haben Sie eine feste Ansprechperson, bis zur Übergabe.' },
  { titel: 'Untersuchen', text: 'Wir öffnen Decken und Wände an wenigen Stellen. Danach steht fest, was bleibt.' },
  { titel: 'Rechnen', text: 'Sie sehen jede Position mit Menge und Preis. Unsichere Posten sind als unsicher markiert.' },
  { titel: 'Bauen', text: 'Kommt beim Bauen etwas zum Vorschein, reden wir erst mit Ihnen und machen dann weiter.' },
]

const FELDER = [{
  felder: [
    { id: 'anliegen', label: 'Worum geht es?', typ: 'auswahl', pflicht: true, optionen: ANLIEGEN },
    { id: 'nachricht', label: 'Was haben Sie vor?', typ: 'lang', pflicht: true, min: 10, platzhalter: 'Baujahr, Zustand, gewünschte Nutzung' },
    { id: 'ort', label: 'Ort des Vorhabens', halb: true, auto: 'off' },
    { id: 'beginn', label: 'Gewünschter Beginn', typ: 'liste', halb: true, optionen: BEGINN, sonstiges: false },
    { id: 'anhaenge', label: 'Fotos oder Pläne', typ: 'dateien', hoechstens: MAX_KONTAKT_ANHAENGE, mb: 15, platzhalter: `Bilder oder PDF, höchstens ${MAX_KONTAKT_ANHAENGE} Dateien` },
    { id: 'name', label: 'Name', pflicht: true, min: 2 },
    { id: 'email', label: 'E-Mail', typ: 'email', pflicht: true, halb: true },
    { id: 'telefon', label: 'Telefon', typ: 'tel', halb: true },
    { id: 'datenschutz', label: 'Ich habe keine echten Daten eingetragen und bin einverstanden, dass diese Angaben für die Demo verschickt und gespeichert werden.', typ: 'haken', pflicht: true, fehlt: 'Bitte zustimmen.' },
  ],
}]
const BEISPIEL = { anliegen: 'Umbau oder Sanierung', nachricht: 'Ein Kornspeicher von etwa 1910 soll zwei Wohnungen bekommen. Das Dach ist dicht, im Erdgeschoss ist eine Wand feucht.', ort: 'Jena', beginn: 'In 6 bis 12 Monaten', name: 'Robin Beispiel', email: 'robin@example.com', telefon: '030 23125 142', datenschutz: true }

async function anfrageSenden({ anhaenge = [], anliegen_eigen, ...werte }, schutz) {
  const dateien = []
  for (const d of anhaenge) dateien.push(await verarbeiteDatei(d))
  const summe = dateien.reduce((s, d) => s + d.size, 0)
  if (summe > MAX_ANHANG_BYTES_GESAMT) throw new Error(`Die Dateien sind zusammen ${formatBytes(summe)} groß, erlaubt sind ${formatBytes(MAX_ANHANG_BYTES_GESAMT)}.`)
  return zustellText(await sendeAn('/api/kontakt', { ...werte, anliegenText: anliegen_eigen, anhaenge: dateien.map(({ name, type, data }) => ({ name, type, data })), ...schutz }))
}

export default function Startseite() {
  const wurzel = useRef(null)
  const [teil, setTeil] = useState('dach')
  const [werte, setWerte] = useState({})
  useSeitenBewegung(wurzel)
  useAnker()

  return (
    <div ref={wurzel} id="start" className="flex min-h-screen flex-col">
      <Navigation links={NAVI} />
      <main id="inhalt">
        <section className="inhalt grid items-center gap-8 pb-10 pt-28 lg:min-h-[min(100svh,56rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-32">
          <div>
            <h1 data-start className="titel text-[clamp(2.3rem,11vw,5rem)] lg:text-[clamp(3.2rem,4.9vw,4.6rem)]">Wir bauen um, <span className="akzentzeile">was schon steht.</span></h1>
            <p data-start className="mt-6 max-w-lg text-lg text-leise lg:text-xl">Umbau, Sanierung und Anbau rund um Neustadt an der Orla. Bevor wir etwas abreißen, untersuchen wir, ob es bleiben kann.</p>
            <div data-start className="mt-8 flex flex-wrap gap-3">
              <a href="#kontakt" className="knopf">Vorhaben beschreiben <ArrowRight size={18} aria-hidden="true" /></a>
              <a href="#bestand" className="knopf knopf-linie">Was kann bleiben?</a>
            </div>
          </div>
          <HausAnimiert />
        </section>

        <section id="bestand" className="abschnitt bg-flaeche">
          <div className="inhalt">
            <Titel zeile1="Was kann bleiben?" text="Tippen Sie auf ein Bauteil. Die Antworten sind Erfahrungswerte und ersetzen keine Untersuchung vor Ort." />
            <div className="mt-10 grid items-center gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <HausWaehlbar an={teil} setAn={setTeil} />
              <div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Bauteil wählen">
                  {Object.entries(BESTAND).map(([id, b]) => <button key={id} type="button" aria-pressed={id === teil} onClick={() => setTeil(id)} className={`min-h-[46px] rounded-knopf border-[1.5px] px-4 font-semibold transition-colors ${id === teil ? 'border-akzent bg-akzent text-akzent-schrift' : 'border-[color:var(--feld-linie)] hover:border-tinte'}`}>{b.name}</button>)}
                </div>
                <div aria-live="polite" className="mt-7 lg:min-h-[15rem]">
                  <div key={teil} className="erscheinen">
                    <h3 className="titel text-[clamp(1.9rem,3.4vw,2.8rem)]">{BESTAND[teil].urteil}</h3>
                    <p className="mt-4 max-w-lg text-lg text-leise">{BESTAND[teil].text}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="leistungen" className="abschnitt">
          <div className="inhalt">
            <Titel zeile1="Was wir selbst machen" />
            <ul data-rein className="mt-10 border-t-2 border-tinte">
              {LEISTUNGEN.map((l) => (
                <li key={l.titel} className="grid grid-cols-[6.5rem_1fr] items-center gap-5 border-b border-linie py-5 sm:grid-cols-[11rem_1fr] md:grid-cols-[14rem_1fr_1.2fr] md:gap-10">
                  <Bild name={l.bild} alt={l.alt} sizes="(min-width: 768px) 224px, 180px" className="aspect-square w-full rounded-feld object-cover md:aspect-[3/2]" />
                  <div className="md:contents"><h3 className="titel text-[1.45rem] md:text-[2rem]">{l.titel}</h3><p className="mt-2 text-leise md:mt-0 md:text-lg">{l.text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="gerberei" className="auf-tief">
          <Bild name="halle" alt="Leere Werkhalle, Licht fällt durch hohe Fenster" className="h-[27vh] max-h-[30rem] w-full md:h-[42vh] object-cover" />
          <div className="inhalt abschnitt grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
            <Titel zeile1="Angefangen hat es" zeile2="mit einer leeren Gerberei." text="Gerber brauchten Lohe, zerkleinerte Eichenrinde. Vor der Tür liegt eine Brücke. So kam der Name zustande. In dem Haus sitzen wir bis heute." />
            <ol className="grid gap-6">
              {JAHRE.map(([jahr, text]) => <li key={jahr} className="grid gap-x-8 gap-y-1 border-t border-linie pt-5 sm:grid-cols-[6rem_1fr]"><span className="titel text-3xl text-akzent-text">{jahr}</span><p className="text-lg">{text}</p></li>)}
            </ol>
          </div>
        </section>

        <section id="ablauf" className="abschnitt"><Ablauf schritte={SCHRITTE} kopf={<Titel zeile1="Erst öffnen, dann rechnen" />} /></section>

        <section id="karriere" className="abschnitt !pt-0">
          <div className="inhalt grid gap-8 lg:grid-cols-[1fr_1.35fr] lg:gap-14">
            <Bild name="werkstatt" alt="Werkzeugwand mit Sägen, Hobeln und Stechbeiteln" sizes="(min-width: 1024px) 40vw, 100vw" className="h-56 w-full rounded-karte object-cover lg:h-full" />
            <div>
              <Titel zeile1="Arbeiten bei uns" text="Fünf kurze Schritte. Aus Ihren Angaben und Unterlagen entsteht eine Bewerbungsmappe als PDF." />
              <ul className="mt-8 border-t-2 border-tinte">
                {BEWERBUNGSARTEN.map((art) => (
                  <li key={art} className="border-b border-linie">
                    <SeitenLink to={`/bewerbung?art=${art}`} className="group flex items-center gap-5 py-5">
                      <span className="mr-auto"><span className="titel-3 titel block group-hover:text-akzent-text">{ART_LABEL[art]}</span><span className="mt-1 block text-leise">{ART_BESCHREIBUNG[art]} {POSITIONEN[art].length} Möglichkeiten.</span></span>
                      <ArrowRight size={26} className="shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </SeitenLink>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="kontakt" className="abschnitt bg-flaeche">
          <div className="inhalt grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
            <Titel zeile1="Vorhaben beschreiben" text="Je genauer Sie das Haus beschreiben, desto besser sind unsere ersten Fragen. Aus Ihren Angaben entsteht ein PDF." />
            <Formular schritte={FELDER} werte={werte} setWerte={setWerte} onSenden={anfrageSenden} danke="Die Anfrage ist verschickt" oben={<DemoHinweis onBeispiel={() => setWerte((w) => ({ ...w, ...BEISPIEL }))} />} />
          </div>
        </section>
      </main>
      <Footer links={[...NAVI, ['Kontakt', '#kontakt']]} />
    </div>
  )
}
