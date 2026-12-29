import { useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { ruhig, useSichtbar } from '../bewegung.js'

/* Bühne für die Signatur-Animation. Spielt einmal, wenn sie zu sehen ist, und bleibt dann als fertiges Bild stehen.
   Der kleine Knopf spielt sie noch einmal ab. children darf eine Funktion sein: (runde) => …, für useStufen.
   Klassen für den Inhalt (index.css): zeichnen (path mit pathLength="1"), schnur, abdruck.
   Zeiten über --warten und --dauer. Zusammen höchstens etwa sechs Sekunden. */
export function Buehne({ beschreibung, className = '', children }) {
  const ref = useRef(null)
  const da = useSichtbar(ref)
  const [runde, setRunde] = useState(0)
  useEffect(() => { if (da) setRunde(1) }, [da])
  return (
    <figure ref={ref} className={`relative ${runde ? '' : 'wartet'} ${className}`} data-signatur>
      <div key={runde} aria-hidden="true" className="h-full">{typeof children === 'function' ? children(runde) : children}</div>
      <figcaption className="sr-only">{beschreibung}</figcaption>
      {!ruhig() && <button type="button" onClick={() => setRunde((r) => r + 1)} aria-label="Animation noch einmal abspielen" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-flaeche/80 text-tinte opacity-70 transition-opacity hover:opacity-100 focus-visible:opacity-100"><RotateCcw size={18} aria-hidden="true" /></button>}
    </figure>
  )
}

