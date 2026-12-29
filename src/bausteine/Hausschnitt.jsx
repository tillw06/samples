import { Buehne } from './Signatur.jsx'

/* Schnitt durch ein altes Haus. Jedes Bauteil hat Linien, volle Flächen (angeschnitten) und eine Trefferfläche zum Anklicken. */
const balken = (y) => Array.from({ length: 9 }, (_, i) => `M${176 + i * 34} ${y}h16v16h-16z`).join('')
export const TEILE = {
  keller: { linien: 'M130 470V566H158V540A162 62 0 0 1 482 540V566H510V470M158 566H482', treffer: 'M130 474H510V570H130z' },
  wand: { linien: 'M130 226V470M158 246V470M482 246V470M510 226V470', voll: 'M130 226h28v244h-28zM482 226h28v244h-28z', treffer: 'M112 226h64v244h-64zM464 226h64v244h-64z' },
  decke: { linien: 'M158 246H482M158 226H482M158 366H372M158 346H372M448 366H482M448 346H482', voll: balken(228) + 'M176 348h16v16h-16zM210 348h16v16h-16zM244 348h16v16h-16zM278 348h16v16h-16zM312 348h16v16h-16zM346 348h16v16h-16z', treffer: 'M176 214H464V258H176zM176 336H372V378H176z' },
  dach: { linien: 'M100 238L320 62L540 238M126 238L320 84L514 238M216 160H424M226 172H414M320 62V160', treffer: 'M100 212L320 50L540 212L464 212H176z' },
  fenster: { linien: 'M196 268h56v62h-56zM224 268v62M196 288h56M290 268h56v62h-56zM318 268v62M290 288h56M196 392h56v78M196 392v78M224 392v78', treffer: 'M188 260h166v76H188zM188 384h72v84h-72z' },
  treppe: { linien: 'M296 470h20v-17h20v-17h20v-17h20v-17h20v-18h20v-18h20v-20h12M306 470L448 352', treffer: 'M290 468L380 380L460 340V468z' },
}
const NAMEN = Object.keys(TEILE)

export function HausAnimiert() {
  return (
    <Buehne beschreibung="Eine Schlagschnur schnellt auf den Putz und hinterlässt eine blaue Linie. Darüber und darunter entsteht der Schnitt durch ein altes Haus." className="w-full">
      <svg viewBox="30 40 580 540" className="block w-full" fill="none" strokeLinecap="square" strokeLinejoin="miter">
        {NAMEN.map((n, i) => <path key={n} pathLength="1" className="zeichnen" d={TEILE[n].linien} stroke="var(--tinte)" strokeWidth="2.5" style={{ '--warten': `${1.5 + i * 0.32}s`, '--dauer': '1.5s' }} />)}
        <path className="abdruck" d="M36 470H604" stroke="var(--akzent)" strokeWidth="7" />
        <path className="schnur" d="M36 470Q320 330 604 470" stroke="#B57A0C" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
    </Buehne>
  )
}

/* Nur Verstärkung für Maus und Finger: Die Auswahl selbst läuft über die Knöpfe daneben */
export function HausWaehlbar({ an, setAn }) {
  return (
    <svg viewBox="30 40 580 540" className="block w-full" fill="none" aria-hidden="true">
      <path d="M36 470H604" stroke="var(--feld-linie)" strokeWidth="3" />
      {[...NAMEN.filter((n) => n !== an), an].map((n) => (
        <g key={n} className="bauteil" data-an={n === an || undefined} onClick={() => setAn(n)}>
          <path className="treffer" d={TEILE[n].treffer} />
          {TEILE[n].voll && <path className="voll" d={TEILE[n].voll} fill="var(--linie)" />}
          <path className="linien" d={TEILE[n].linien} stroke="var(--tinte)" strokeWidth="2.5" />
        </g>
      ))}
    </svg>
  )
}
