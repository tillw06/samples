/* Überschrift eines Abschnitts. zeile2 ist die Akzentzeile: gut für zwei bis drei Überschriften je Seite, nicht für jede. */
export default function Titel({ zeile1, zeile2, text, className = '', textKlasse = '' }) {
  return (
    <div className={className}>
      <h2 className="titel-2 max-w-[20ch]">{zeile1}{zeile2 && <> <span className="akzentzeile">{zeile2}</span></>}</h2>
      {text && <p className={`mt-5 max-w-xl text-lg text-leise ${textKlasse}`}>{text}</p>}
    </div>
  )
}
