"use client";
import { useRealtimeRun } from "@trigger.dev/react-hooks";
import { useEffect, useRef, useState } from "react";
import { ANFANG, SCHRITTE, type Fortschritt, type Stand } from "../trigger/status";

export type Lauf = { runId: string; token: string; nummer: string; kunde: string; firma: string };
export type Ende = { ok: boolean; fortschritt: Fortschritt };

const ABGEBROCHEN = ["FAILED", "CRASHED", "SYSTEM_FAILURE", "CANCELED", "EXPIRED", "TIMED_OUT"];
const WARTET = ["QUEUED", "PENDING_VERSION", "DEQUEUED", "DELAYED"];
const STAND: Record<Stand, string> = { offen: "wartet", laeuft: "läuft …", fertig: "erledigt", fehler: "hat nicht geklappt", unklar: "unklar" };

function meldung(status: string, f: Fortschritt): string {
  if (f.kunde === "unklar") return "Die Verbindung brach beim Senden an den Kunden ab. Die Mail kann trotzdem angekommen sein.";
  if (f.kunde === "fertig") {
    const offen = [f.firma !== "fertig" && "die Kopie an das Unternehmen", f.drive !== "fertig" && "die Ablage in Google Drive"].filter(Boolean).join(" und ");
    return `Die Rechnung ist verschickt. Es fehlt noch: ${offen}. „Erneut versuchen“ holt nur das Fehlende nach, solange Sie nichts ändern.`;
  }
  if (status === "EXPIRED") return "Trigger.dev hat den Auftrag nicht rechtzeitig gestartet. Es wurde nichts verschickt.";
  if (f.pdf === "fehler") return "Das PDF ließ sich nicht erstellen. Es wurde nichts verschickt.";
  return "Die Mail an den Kunden ging nicht raus. Bitte versuchen Sie es später noch einmal.";
}

/** Zeigt live, welcher Schritt läuft. „Verschickt“ steht hier erst, wenn Trigger.dev es bestätigt. */
export function Versandstatus({ lauf, onEnde, onAbriss }: { lauf: Lauf; onEnde: (e: Ende) => void; onAbriss: () => void }) {
  const { run, error } = useRealtimeRun(lauf.runId, { accessToken: lauf.token, skipColumns: ["payload", "output"] });
  const [langsam, setLangsam] = useState(false);
  const gemeldet = useRef(false);

  const status = run?.status ?? "QUEUED";
  const ok = status === "COMPLETED";
  const abgebrochen = ABGEBROCHEN.includes(status);
  const roh = { ...ANFANG, ...(run?.metadata?.fortschritt as Partial<Fortschritt> | undefined) };
  // Abbruch mitten in einem Schritt: Niemand weiß, ob er noch durchging
  const fortschritt = abgebrochen ? (Object.fromEntries(SCHRITTE.map((s) => [s, roh[s] === "laeuft" ? "unklar" : roh[s]])) as Fortschritt) : roh;

  useEffect(() => {
    if ((!ok && !abgebrochen) || gemeldet.current) return;
    gemeldet.current = true;
    onEnde({ ok, fortschritt });
  });
  const abgerissen = Boolean(error) && !ok && !abgebrochen;
  useEffect(() => {
    if (abgerissen) onAbriss();
    // Nur beim Wechsel melden, nicht bei jedem Zeichnen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abgerissen]);
  useEffect(() => {
    const t = setTimeout(() => setLangsam(true), 45_000);
    return () => clearTimeout(t);
  }, []);

  const namen = { pdf: "PDF mit E-Rechnung erstellen", kunde: `Mail an ${lauf.kunde}`, firma: `Kopie an ${lauf.firma}`, drive: "In Google Drive speichern" };
  return (
    <section className="status" data-ende={ok ? "ok" : abgebrochen ? "fehler" : undefined} aria-live="polite">
      <h2>{ok ? `Rechnung ${lauf.nummer} ist verschickt` : abgebrochen ? `Rechnung ${lauf.nummer} ist nicht fertig geworden` : `Rechnung ${lauf.nummer} wird verschickt`}</h2>
      <ol>
        {SCHRITTE.map((s) => (
          <li key={s} data-stand={fortschritt[s]}>
            <span className="punkt" aria-hidden />
            <span className="schritt">{namen[s]}</span>
            <span className="stand">{STAND[fortschritt[s]]}</span>
          </li>
        ))}
      </ol>
      {ok && <p>In der Demo liegen beide Mails in unserem Testpostfach. {lauf.kunde} hat nichts bekommen.</p>}
      {abgebrochen && <p>{meldung(status, fortschritt)}</p>}
      {abgerissen && <p>Die Verbindung zum Live-Status ist abgebrochen. Der Versand läuft trotzdem weiter.</p>}
      {!error && langsam && WARTET.includes(status) && <p>Der Start dauert länger als sonst. Startet der Versand nicht innerhalb von 10 Minuten, verfällt er und es wird nichts verschickt.</p>}
    </section>
  );
}
