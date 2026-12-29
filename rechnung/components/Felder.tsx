"use client";
import type { InputHTMLAttributes, ReactNode } from "react";

export const feldId = (pfad: string) => `f-${pfad}`;

type Rahmen = { pfad: string; label: string; fehler?: string; hinweis?: ReactNode; breite?: string; optional?: boolean };

const beschreibung = (p: Rahmen) => [p.fehler && `${feldId(p.pfad)}-fehler`, p.hinweis && `${feldId(p.pfad)}-hinweis`].filter(Boolean).join(" ") || undefined;

function Huelle({ pfad, label, fehler, hinweis, breite = "halb", optional, children }: Rahmen & { children: ReactNode }) {
  const id = feldId(pfad);
  return (
    <div className={`feld ${breite}`}>
      <label htmlFor={id}>
        {label}
        {optional && <span className="optional"> (freiwillig)</span>}
      </label>
      {children}
      {hinweis && <p id={`${id}-hinweis`} className="hinweis">{hinweis}</p>}
      {fehler && <p id={`${id}-fehler`} className="fehler">{fehler}</p>}
    </div>
  );
}

export function Eingabe({ pfad, label, fehler, hinweis, breite, optional, wert, setze, ...rest }: Rahmen & { wert: string; setze: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const r = { pfad, label, fehler, hinweis, breite, optional };
  return (
    <Huelle {...r}>
      <input id={feldId(pfad)} name={pfad} value={wert} onChange={(e) => setze(e.target.value)} aria-invalid={fehler ? true : undefined} aria-describedby={beschreibung(r)} autoComplete="off" {...rest} />
    </Huelle>
  );
}

export function Textfeld({ wert, setze, ...r }: Rahmen & { wert: string; setze: (v: string) => void }) {
  return (
    <Huelle {...r}>
      <textarea id={feldId(r.pfad)} name={r.pfad} rows={3} value={wert} onChange={(e) => setze(e.target.value)} aria-invalid={r.fehler ? true : undefined} aria-describedby={beschreibung(r)} />
    </Huelle>
  );
}

export function Liste<T extends string>({ wert, setze, werte, ...r }: Rahmen & { wert: T; setze: (v: T) => void; werte: readonly (readonly [T, string])[] }) {
  return (
    <Huelle {...r}>
      <select id={feldId(r.pfad)} name={r.pfad} value={wert} onChange={(e) => setze(e.target.value as T)} aria-invalid={r.fehler ? true : undefined} aria-describedby={beschreibung(r)}>
        {werte.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
    </Huelle>
  );
}

export function Wahl<T extends string>({ pfad, legende, wert, setze, werte, fehler }: { pfad: string; legende: string; wert: T; setze: (v: T) => void; werte: readonly { id: T; name: string; text?: string }[]; fehler?: string }) {
  return (
    <fieldset className="feld voll wahlgruppe" aria-describedby={fehler ? `${feldId(pfad)}-fehler` : undefined}>
      <legend>{legende}</legend>
      <div className="wahlen">
        {werte.map((w, i) => (
          <label key={w.id} data-an={w.id === wert || undefined}>
            <input id={i === 0 ? feldId(pfad) : undefined} type="radio" name={pfad} value={w.id} checked={w.id === wert} onChange={() => setze(w.id)} />
            <span>
              {w.name}
              {w.text && <small>{w.text}</small>}
            </span>
          </label>
        ))}
      </div>
      {fehler && <p id={`${feldId(pfad)}-fehler`} className="fehler">{fehler}</p>}
    </fieldset>
  );
}
