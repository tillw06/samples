"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ERSTE_NUMMER, STEUERART, STEUERSAETZE, WAEHRUNG, ZAHLUNGSZIEL } from "../einstellungen";
import type { Antwort } from "../lib/antwort";
import { ARTEN, EINHEITEN, WAEHRUNGEN, berechne, brauchtKurs, datumText, faelligAm, geld, heute, ibanText, istDatum, kundenName, naechsteNummer, plusTage, steuerInEuro, type Einheit, type Waehrung } from "../lib/berechnung";
import { MAX_ABSCHLAEGE, MAX_POSITIONEN, pruefeRechnung, type Fehler, type Rechnung } from "../lib/schema";
import { FIRMA } from "../server/firma";
import { Eingabe, Liste, Textfeld, Wahl } from "./Felder";
import { Versandstatus, type Ende, type Lauf } from "./Versandstatus";
import "./rechnung.css";

type Position = Rechnung["positionen"][number] & { key: number };
type Abschlag = Rechnung["abschlaege"][number] & { key: number };
type Formular = Omit<Rechnung, "positionen" | "abschlaege"> & { positionen: Position[]; abschlaege: Abschlag[] };
/** Verschickte Abschlagsrechnungen merkt sich der Browser, damit man sie für die Schlussrechnung nicht abtippen muss */
type Gemerkt = Rechnung["abschlaege"][number] & { kunde: string; projekt: string };

const EINHEIT_WERTE = (Object.keys(EINHEITEN) as Einheit[]).map((e) => [e, e] as const);
const WAEHRUNG_WERTE = (Object.keys(WAEHRUNGEN) as Waehrung[]).map((w) => [w, `${WAEHRUNGEN[w]} (${w})`] as const);
const SATZ_WERTE = STEUERSAETZE.map((s) => [s, `${s} %`] as const);
const SPEICHER = { absender: "rechnung:absender", nummern: "rechnung:nummern", abschlaege: "rechnung:abschlaege", sitzung: "rechnung:sitzung" };

let zaehler = 0;
const neuePosition = (): Position => ({ key: ++zaehler, text: "", menge: "1", einheit: "Stk.", preis: "", satz: STEUERSAETZE[0] });
const neuerAbschlag = (): Abschlag => ({ key: ++zaehler, nummer: "", datum: "", betrag: "", satz: STEUERSAETZE[0] });
const LEERER_KUNDE: Rechnung["kunde"] = { art: "firma", firma: "", name: "", strasse: "", plz: "", ort: "", email: "", ustId: "" };
const START: Formular = {
  art: "rechnung",
  projekt: "",
  abschlaege: [],
  absender: FIRMA,
  kunde: LEERER_KUNDE,
  nummer: "",
  datum: "",
  leistungVon: "",
  leistungBis: "",
  zahlungsziel: ZAHLUNGSZIEL,
  hinweis: "",
  steuerart: STEUERART,
  grundstueck: false,
  waehrung: WAEHRUNG,
  kurs: "",
  positionen: [{ key: 0, text: "", menge: "1", einheit: "Stk.", preis: "", satz: STEUERSAETZE[0] }],
};

/** Der Browser-Speicher kann beschädigt oder voll sein; dann arbeitet die Seite ohne Gedächtnis weiter. */
function lies<T>(name: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(name) ?? "null") as T | null;
  } catch {
    return null;
  }
}
function merke(name: string, wert: unknown) {
  try {
    localStorage.setItem(name, JSON.stringify(wert));
  } catch {
    // siehe oben
  }
}

export function RechnungForm() {
  const [f, setF] = useState<Formular>(START);
  const [fehler, setFehler] = useState<Fehler>({});
  const [meldung, setMeldung] = useState("");
  const [absenderOffen, setAbsenderOffen] = useState(false);
  /** Unterscheidet Besucher, die dieselbe Beispielrechnung verschicken. Sonst hielte der Schutz vor Doppelversand die zweite für die erste. */
  const sitzung = useRef("");
  const geoeffnet = useRef(Date.now());
  const falle = useRef<HTMLInputElement>(null);
  const [benutzt, setBenutzt] = useState<string[]>([]);
  const [gemerkt, setGemerkt] = useState<Gemerkt[]>([]);
  const gesendet = useRef<Rechnung | null>(null);
  /** Seit dem letzten Versuch etwas geändert: Dann ist es eine andere Rechnung und braucht eine eigene Nummer */
  const [geaendert, setGeaendert] = useState(false);
  const [lauf, setLauf] = useState<Lauf | null>(null);
  const [ende, setEnde] = useState<Ende | null>(null);
  /** Live-Status abgerissen: Der Lauf geht weiter, die Seite sieht ihn nur nicht mehr */
  const [abriss, setAbriss] = useState(false);
  const [verbindung, setVerbindung] = useState(0);
  const [startet, setStartet] = useState(false);
  const sendet = useRef(false);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const absender = lies<Rechnung["absender"]>(SPEICHER.absender);
    const nummern = lies<string[]>(SPEICHER.nummern);
    const liste = Array.isArray(nummern) ? nummern.filter((n) => typeof n === "string") : [];
    setBenutzt(liste);
    const alteAbschlaege = lies<Gemerkt[]>(SPEICHER.abschlaege);
    if (Array.isArray(alteAbschlaege)) setGemerkt(alteAbschlaege.filter((x) => x && [x.nummer, x.datum, x.betrag, x.satz, x.kunde].every((t) => typeof t === "string")));
    const alt = lies<string>(SPEICHER.sitzung);
    sitzung.current = typeof alt === "string" ? alt : crypto.randomUUID();
    merke(SPEICHER.sitzung, sitzung.current);
    setF((alt) => ({
      ...alt,
      absender: { ...alt.absender, ...absender },
      nummer: naechsteNummer(liste.at(-1) ?? "") || ERSTE_NUMMER.replaceAll("{jahr}", heute().slice(0, 4)),
      datum: heute(),
      leistungVon: heute(),
    }));
  }, []);

  const loesche = (...pfade: string[]) => setFehler((alt) => (pfade.some((p) => alt[p]) ? Object.fromEntries(Object.entries(alt).filter(([k]) => !pfade.includes(k))) : alt));
  const aendere = (neu: (alt: Formular) => Formular) => {
    setGeaendert(true);
    setF(neu);
  };
  const setze = <K extends keyof Formular>(feld: K, wert: Formular[K]) => {
    aendere((alt) => ({ ...alt, [feld]: wert }));
    loesche(feld);
  };
  const setzeIn = <G extends "absender" | "kunde">(gruppe: G, feld: keyof Formular[G] & string, wert: string) => {
    aendere((alt) => ({ ...alt, [gruppe]: { ...alt[gruppe], [feld]: wert } }));
    loesche(`${gruppe}.${feld}`, ...(feld === "ustId" && gruppe === "absender" ? ["absender.steuernummer"] : []));
  };
  const setzePosition = (i: number, feld: keyof Rechnung["positionen"][number], wert: string) => {
    aendere((alt) => ({ ...alt, positionen: alt.positionen.map((p, n) => (n === i ? { ...p, [feld]: wert } : p)) }));
    loesche(`positionen.${i}.${feld}`, "positionen");
  };
  const setzePositionen = (positionen: Position[]) => {
    aendere((alt) => ({ ...alt, positionen }));
    // Die Nummern der Zeilen verschieben sich, alte Fehler stünden sonst an der falschen Position
    setFehler((alt) => Object.fromEntries(Object.entries(alt).filter(([k]) => !k.startsWith("positionen"))));
  };

  const setzeAbschlaege = (abschlaege: Abschlag[]) => {
    aendere((alt) => ({ ...alt, abschlaege }));
    setFehler((alt) => Object.fromEntries(Object.entries(alt).filter(([k]) => !k.startsWith("abschlaege"))));
  };
  const setzeAbschlag = (i: number, feld: keyof Rechnung["abschlaege"][number], wert: string) => {
    aendere((alt) => ({ ...alt, abschlaege: alt.abschlaege.map((x, n) => (n === i ? { ...x, [feld]: wert } : x)) }));
    loesche(`abschlaege.${i}.${feld}`, "abschlaege");
  };

  const zeigeFehler = (neu: Fehler) => {
    setFehler(neu);
    if (Object.keys(neu).some((k) => k.startsWith("absender."))) setAbsenderOffen(true);
    const anzahl = Object.keys(neu).length;
    setMeldung(anzahl === 1 ? "Eine Angabe fehlt oder stimmt nicht." : `${anzahl} Angaben fehlen oder stimmen nicht.`);
    // Erst nach dem Zeichnen, denn das Feld kann eben erst aufgeklappt sein
    setTimeout(() => {
      const erstes = document.querySelector<HTMLElement>('.rechnung [aria-invalid="true"], .rechnung fieldset[aria-describedby] input');
      erstes?.focus({ preventScroll: true });
      erstes?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 0);
  };

  const firmaLaden = () => {
    aendere((alt) => ({ ...alt, absender: FIRMA }));
    loesche(...Object.keys(FIRMA).map((k) => `absender.${k}`));
    setAbsenderOffen(false);
  };

  /** Füllt alles aus außer Art, Nummer und Datum, damit man die Arten nacheinander ausprobieren kann */
  const beispiel = () => {
    aendere((alt) => ({
      ...START,
      art: alt.art,
      nummer: alt.nummer,
      datum: heute(),
      leistungVon: plusTage(heute(), -12),
      leistungBis: plusTage(heute(), -2),
      projekt: alt.art === "rechnung" ? "" : "Umbau Kornspeicher, Beispielgasse 3",
      kunde: { ...LEERER_KUNDE, firma: "Muster Hausverwaltung GmbH", name: "Robin Beispiel", strasse: "Beispielgasse 3", plz: "07743", ort: "Jena", email: "robin@example.com" },
      positionen:
        alt.art === "abschlag"
          ? [{ ...neuePosition(), text: "1. Abschlag nach Baufortschritt, Deckenbalken", einheit: "pauschal", preis: "6.000,00" }]
          : [
              { ...neuePosition(), text: "Deckenbalken freilegen und prüfen", menge: "18", einheit: "Std.", preis: "68,00" },
              { ...neuePosition(), text: "Balkenköpfe anschuhen, Lärche", menge: "6", einheit: "Stk.", preis: "412,50" },
              { ...neuePosition(), text: "Kalkputz ausbessern", menge: "34,5", einheit: "m²", preis: "57,00" },
            ],
      abschlaege: alt.art === "schluss" ? [{ ...neuerAbschlag(), nummer: "2026-0900", datum: plusTage(heute(), -30), betrag: "2.380,00" }] : [],
    }));
    setFehler({});
    setMeldung("");
  };

  const senden = async (e: FormEvent) => {
    e.preventDefault();
    if (sendet.current || (lauf && !ende) || ende?.ok) return;
    setMeldung("");
    const p = pruefeRechnung({ ...f, positionen: f.positionen.map(({ key: _, ...rest }) => rest), abschlaege: f.abschlaege.map(({ key: _, ...rest }) => rest) });
    if (!p.ok) return zeigeFehler(p.fehler);

    sendet.current = true;
    setStartet(true);
    setFehler({});
    try {
      const res = await fetch("/api/rechnung", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rechnung: p.rechnung, sitzung: sitzung.current, firma_url: falle.current?.value ?? "", ausfuellzeitMs: Date.now() - geoeffnet.current }) });
      const a = (await res.json()) as Antwort;
      if (!a.ok) {
        if (a.fehler) zeigeFehler(a.fehler);
        setMeldung(a.meldung);
        return;
      }
      merke(SPEICHER.absender, p.rechnung.absender);
      setAbsenderOffen(false);
      setEnde(null);
      setAbriss(false);
      setGeaendert(false);
      gesendet.current = p.rechnung;
      setLauf({ runId: a.runId, token: a.token, nummer: p.rechnung.nummer, kunde: p.rechnung.kunde.email, firma: p.rechnung.absender.email });
      setTimeout(() => statusRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 0);
    } catch {
      setMeldung("Keine Antwort vom Server. Bitte prüfen Sie die Internetverbindung und senden Sie noch einmal. Dieselbe Rechnung geht dabei nicht doppelt raus.");
    } finally {
      sendet.current = false;
      setStartet(false);
    }
  };

  // Benutzt ist die Nummer erst, wenn der Kunde die Rechnung hat oder haben könnte
  const nummerBenutzt = () => {
    if (!lauf) return;
    const liste = [...benutzt.filter((n) => n !== lauf.nummer), lauf.nummer].slice(-500);
    setBenutzt(liste);
    merke(SPEICHER.nummern, liste);
    const r = gesendet.current;
    if (r?.art !== "abschlag") return;
    const s = berechne(r);
    const teile = s.steuern.length ? s.steuern.map((x) => ({ satz: String(x.satz), cent: x.basis + x.betrag })) : [{ satz: STEUERSAETZE[0], cent: s.brutto }];
    const neu = teile.map((x) => ({ nummer: r.nummer, datum: r.datum, betrag: (x.cent / 100).toFixed(2).replace(".", ","), satz: x.satz, kunde: kundenName(r), projekt: r.projekt }));
    const abschlaege = [...gemerkt.filter((x) => x.nummer !== r.nummer), ...neu].slice(-200);
    setGemerkt(abschlaege);
    merke(SPEICHER.abschlaege, abschlaege);
  };
  const fertig = (e: Ende) => {
    setEnde(e);
    if (["fertig", "unklar"].includes(e.fortschritt.kunde)) nummerBenutzt();
  };
  const abgerissen = () => {
    setAbriss(true);
    nummerBenutzt();
  };

  const neueRechnung = () => {
    setGeaendert(false);
    setF((alt) => ({ ...START, absender: alt.absender, steuerart: alt.steuerart, zahlungsziel: alt.zahlungsziel, nummer: naechsteNummer(alt.nummer), datum: heute(), leistungVon: heute(), positionen: [neuePosition()] }));
    setLauf(null);
    setEnde(null);
    setAbriss(false);
    setFehler({});
    setMeldung("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const summen = berechne(f);
  const schluss = f.art === "schluss";
  const vorschlaege = schluss ? gemerkt.filter((x) => x.kunde === kundenName(f).trim() && !f.abschlaege.some((y) => y.nummer.trim() === x.nummer && y.satz === x.satz)) : [];
  const betrag = (cent: number) => geld(cent, f.waehrung);
  const steuerEuro = steuerInEuro(f);
  const gesperrt = startet || Boolean(lauf && !ende) || Boolean(ende?.ok);
  const { absender: a, kunde: k } = f;
  const mitSteuer = f.steuerart === "normal";
  const absenderFeld = (feld: keyof Rechnung["absender"]) => ({ pfad: `absender.${feld}`, wert: a[feld], setze: (v: string) => setzeIn("absender", feld, v), fehler: fehler[`absender.${feld}`] });
  const kundenFeld = (feld: Exclude<keyof Rechnung["kunde"], "art">) => ({ pfad: `kunde.${feld}`, wert: k[feld], setze: (v: string) => setzeIn("kunde", feld, v), fehler: fehler[`kunde.${feld}`] });

  return (
    <form onSubmit={senden} noValidate>
      <div className="demo">
        <p><strong>Demo: Bitte keine echten Daten eingeben.</strong> Alle Mails landen in unserem Testpostfach. Der Kunde bekommt nichts.</p>
        <button type="button" className="still" disabled={gesperrt} onClick={beispiel}>Beispieldaten einsetzen</button>
      </div>
      <div className="falle" aria-hidden="true"><label>Nicht ausfüllen<input ref={falle} type="text" name="firma_url" tabIndex={-1} autoComplete="off" /></label></div>
      <fieldset className="alles" disabled={gesperrt}>
        <section>
          <h2>Absender</h2>
          {absenderOffen ? (
            <div className="raster">
              <button type="button" className="still voll" onClick={firmaLaden}>Demo-Firma wieder einsetzen</button>
              <Eingabe label="Name des Unternehmens" breite="voll" autoComplete="organization" {...absenderFeld("name")} />
              <Eingabe label="Straße und Hausnummer" breite="voll" autoComplete="street-address" {...absenderFeld("strasse")} />
              <Eingabe label="PLZ" breite="drittel" inputMode="numeric" autoComplete="postal-code" {...absenderFeld("plz")} />
              <Eingabe label="Ort" breite="zweidrittel" autoComplete="address-level2" {...absenderFeld("ort")} />
              <Eingabe label="E-Mail für die Kopie" type="email" autoComplete="email" {...absenderFeld("email")} />
              <Eingabe label="Telefon" optional type="tel" autoComplete="tel" {...absenderFeld("telefon")} />
              <Eingabe label="Steuernummer" hinweis={fehler["absender.steuernummer"] ? undefined : "Steuernummer oder USt-IdNr. ist Pflicht."} {...absenderFeld("steuernummer")} />
              <Eingabe label="USt-IdNr." placeholder="DE123456789" {...absenderFeld("ustId")} />
              <Eingabe label="IBAN" breite="zweidrittel" spellCheck={false} {...absenderFeld("iban")} />
              <Eingabe label="BIC" optional breite="drittel" spellCheck={false} {...absenderFeld("bic")} />
            </div>
          ) : (
            <div className="kurz">
              <p>
                <strong>{a.name}</strong>
                <br />
                {a.strasse}, {a.plz} {a.ort}
                <br />
                {a.email}
                <br />
                IBAN {ibanText(a.iban)}
              </p>
              <button type="button" className="still" onClick={() => setAbsenderOffen(true)}>Ändern</button>
            </div>
          )}
        </section>

        <section>
          <h2>Kunde</h2>
          <div className="raster">
            <Wahl
              pfad="kunde.art"
              legende="Art des Kunden"
              wert={k.art}
              setze={(v) => {
                setzeIn("kunde", "art", v);
                loesche("kunde.firma", "kunde.name", "kunde.ustId", "steuerart");
              }}
              werte={[{ id: "firma", name: "Unternehmen" }, { id: "privat", name: "Privatperson" }]}
            />
            {k.art === "firma" && <Eingabe label="Name des Unternehmens" breite="voll" {...kundenFeld("firma")} />}
            <Eingabe label={k.art === "firma" ? "Ansprechpartner" : "Vor- und Nachname"} optional={k.art === "firma"} breite="voll" {...kundenFeld("name")} />
            <Eingabe label="Straße und Hausnummer" breite="voll" {...kundenFeld("strasse")} />
            <Eingabe label="PLZ" breite="drittel" inputMode="numeric" {...kundenFeld("plz")} />
            <Eingabe label="Ort" breite="zweidrittel" {...kundenFeld("ort")} />
            <Eingabe label="E-Mail" type="email" breite={k.art === "firma" ? "halb" : "voll"} hinweis="In der Demo wird diese Adresse nicht angeschrieben." {...kundenFeld("email")} />
            {k.art === "firma" && <Eingabe label="USt-IdNr. des Kunden" optional={f.steuerart !== "reverse"} placeholder="DE123456789" {...kundenFeld("ustId")} />}
          </div>
        </section>

        <section>
          <h2>Rechnung</h2>
          <div className="raster">
            <Wahl
              pfad="art"
              legende="Art der Rechnung"
              wert={f.art}
              setze={(v) => {
                setze("art", v);
                if (v === "schluss" && !f.abschlaege.length) setzeAbschlaege([neuerAbschlag()]);
                loesche("waehrung", "projekt", "abschlaege");
              }}
              fehler={fehler.art}
              werte={[
                { id: "rechnung", name: ARTEN.rechnung, text: "Alles auf einmal" },
                { id: "abschlag", name: ARTEN.abschlag, text: "Teilbetrag, solange die Arbeit läuft" },
                { id: "schluss", name: ARTEN.schluss, text: "Gesamte Leistung abzüglich bezahlter Abschläge" },
              ]}
            />
            {f.art !== "rechnung" && <Eingabe pfad="projekt" label="Projekt oder Bauvorhaben" optional breite="voll" wert={f.projekt} setze={(v) => setze("projekt", v)} fehler={fehler.projekt} />}
            <Eingabe
              pfad="nummer"
              label="Rechnungsnummer"
              breite="drittel"
              wert={f.nummer}
              setze={(v) => setze("nummer", v)}
              fehler={fehler.nummer}
              hinweis={benutzt.includes(f.nummer.trim()) && (!lauf || (ende && !ende.ok && geaendert)) ? <span className="warnung">Diese Nummer haben Sie schon benutzt. Jede Nummer darf es nur einmal geben.</span> : undefined}
            />
            <Eingabe pfad="datum" label="Rechnungsdatum" type="date" breite="drittel" wert={f.datum} setze={(v) => setze("datum", v)} fehler={fehler.datum} />
            <Eingabe pfad="zahlungsziel" label="Zahlbar in Tagen" breite="drittel" inputMode="numeric" wert={f.zahlungsziel} setze={(v) => setze("zahlungsziel", v)} fehler={fehler.zahlungsziel} />
            <Eingabe pfad="leistungVon" label="Leistung am oder ab" type="date" breite="drittel" wert={f.leistungVon} setze={(v) => { setze("leistungVon", v); loesche("leistungBis"); }} fehler={fehler.leistungVon} />
            <Eingabe pfad="leistungBis" label="Leistung bis" optional type="date" breite="drittel" wert={f.leistungBis} setze={(v) => setze("leistungBis", v)} fehler={fehler.leistungBis} />
            <Liste pfad="waehrung" label="Währung" breite="drittel" wert={f.waehrung} setze={(v) => { setze("waehrung", v); setze("kurs", ""); }} werte={WAEHRUNG_WERTE} fehler={fehler.waehrung} />
            {brauchtKurs(f) && (
              <Eingabe
                pfad="kurs"
                label={`Kurs: 1 Euro in ${f.waehrung}`}
                breite="voll"
                inputMode="decimal"
                wert={f.kurs}
                setze={(v) => setze("kurs", v)}
                fehler={fehler.kurs}
                hinweis="Die Umsatzsteuer muss auch in Euro auf der Rechnung stehen. Nehmen Sie den Monatskurs des Bundesfinanzministeriums (Umsatzsteuer-Umrechnungskurse)."
              />
            )}
            <Textfeld pfad="hinweis" label="Text über den Positionen" optional breite="voll" wert={f.hinweis} setze={(v) => setze("hinweis", v)} fehler={fehler.hinweis} />
            <Wahl
              pfad="steuerart"
              legende="Umsatzsteuer"
              wert={f.steuerart}
              setze={(v) => { setze("steuerart", v); loesche("kunde.ustId", "kurs"); }}
              fehler={fehler.steuerart}
              werte={[
                { id: "normal", name: "Mit Umsatzsteuer", text: STEUERSAETZE.length > 1 ? `${STEUERSAETZE.join(" %, ").replace(/, ([^,]*)$/, " oder $1")} % je Position` : `${STEUERSAETZE[0]} % auf alle Positionen` },
                { id: "klein", name: "Kleinunternehmer", text: "Keine Umsatzsteuer nach § 19 UStG" },
                { id: "reverse", name: "Kunde schuldet die Steuer", text: "§ 13b UStG, z. B. Bauleistung für einen Baubetrieb" },
              ]}
            />
            {k.art === "privat" && (
              <label className="haken voll">
                <input type="checkbox" checked={f.grundstueck} onChange={(e) => setze("grundstueck", e.target.checked)} />
                <span>
                  Arbeit an Haus, Wohnung oder Grundstück
                  <small>Dann muss auf der Rechnung stehen, dass der Kunde sie zwei Jahre aufbewahren muss.</small>
                </span>
              </label>
            )}
          </div>
        </section>

        <section>
          <h2>Positionen</h2>
          {f.art === "abschlag" && <p className="hinweis vorab">Nur der Teil, den Sie jetzt berechnen, z. B. „2. Abschlag nach Baufortschritt, Rohbau“.</p>}
          {schluss && <p className="hinweis vorab">Die gesamte Leistung, auch was schon mit Abschlägen bezahlt ist. Abgezogen wird darunter.</p>}
          <ol className="positionen" data-steuer={mitSteuer || undefined}>
            {f.positionen.map((p, i) => {
              const feld = (name: keyof Rechnung["positionen"][number]) => ({ pfad: `positionen.${i}.${name}`, fehler: fehler[`positionen.${i}.${name}`], breite: name });
              return (
                <li key={p.key}>
                  <Eingabe label="Beschreibung" wert={p.text} setze={(v) => setzePosition(i, "text", v)} {...feld("text")} />
                  <Eingabe label="Menge" inputMode="decimal" wert={p.menge} setze={(v) => setzePosition(i, "menge", v)} {...feld("menge")} />
                  <Liste label="Einheit" wert={p.einheit} setze={(v) => setzePosition(i, "einheit", v)} werte={EINHEIT_WERTE} {...feld("einheit")} />
                  <Eingabe label="Einzelpreis netto" inputMode="decimal" placeholder="0,00" wert={p.preis} setze={(v) => setzePosition(i, "preis", v)} {...feld("preis")} />
                  {mitSteuer && <Liste label="USt." wert={p.satz} setze={(v) => setzePosition(i, "satz", v)} werte={SATZ_WERTE} {...feld("satz")} />}
                  <p className="betrag"><span>Betrag </span>{betrag(summen.zeilen[i].summe)}</p>
                  <button type="button" className="entfernen" aria-label={`Position ${i + 1} entfernen`} disabled={f.positionen.length === 1} onClick={() => setzePositionen(f.positionen.filter((x) => x.key !== p.key))}>
                    <svg viewBox="0 0 16 16" aria-hidden><path d="M4 4l8 8M12 4l-8 8" /></svg>
                  </button>
                </li>
              );
            })}
          </ol>
          {fehler.positionen && <p className="fehler">{fehler.positionen}</p>}
          <button type="button" className="still" disabled={f.positionen.length >= MAX_POSITIONEN} onClick={() => setzePositionen([...f.positionen, neuePosition()])}>Position hinzufügen</button>
          <dl className="summen">
            {f.steuerart !== "klein" && <div><dt>Summe netto</dt><dd>{betrag(summen.netto)}</dd></div>}
            {summen.steuern.map((s) => <div key={s.satz}><dt>Umsatzsteuer {s.satz} %</dt><dd>{betrag(s.betrag)}</dd></div>)}
            <div className="gesamt"><dt>Gesamtbetrag</dt><dd>{betrag(summen.brutto)}</dd></div>
            {steuerEuro !== null && <div><dt>Enthaltene Umsatzsteuer in Euro</dt><dd>{geld(steuerEuro, "EUR")}</dd></div>}
          </dl>
        </section>

        {schluss && (
          <section>
            <h2>Bezahlte Abschläge</h2>
            <p className="hinweis vorab">Tragen Sie ein, was wirklich eingegangen ist, mit Umsatzsteuer. Nicht bezahlte Abschläge lassen Sie weg.</p>
            {vorschlaege.length > 0 && (
              <div className="vorschlaege">
                {vorschlaege.map((x) => (
                  <button key={`${x.nummer}-${x.satz}`} type="button" className="still" disabled={f.abschlaege.filter((y) => y.nummer || y.betrag).length >= MAX_ABSCHLAEGE} onClick={() => setzeAbschlaege([...f.abschlaege.filter((y) => y.nummer || y.datum || y.betrag), { key: ++zaehler, nummer: x.nummer, datum: x.datum, betrag: x.betrag, satz: x.satz }])}>
                    {x.nummer} übernehmen: {x.betrag}{x.projekt && `, ${x.projekt}`}
                  </button>
                ))}
              </div>
            )}
            <ol className="positionen abzuege" data-steuer={mitSteuer || undefined}>
              {f.abschlaege.map((x, i) => {
                const feld = (name: keyof Rechnung["abschlaege"][number]) => ({ pfad: `abschlaege.${i}.${name}`, fehler: fehler[`abschlaege.${i}.${name}`], breite: `a-${name}` });
                return (
                  <li key={x.key}>
                    <Eingabe label="Rechnungsnummer" wert={x.nummer} setze={(v) => setzeAbschlag(i, "nummer", v)} {...feld("nummer")} />
                    <Eingabe label="Rechnungsdatum" type="date" wert={x.datum} setze={(v) => setzeAbschlag(i, "datum", v)} {...feld("datum")} />
                    <Eingabe label="Gezahlt (brutto)" inputMode="decimal" placeholder="0,00" wert={x.betrag} setze={(v) => setzeAbschlag(i, "betrag", v)} {...feld("betrag")} />
                    {mitSteuer && <Liste label="USt." wert={x.satz} setze={(v) => setzeAbschlag(i, "satz", v)} werte={SATZ_WERTE} {...feld("satz")} />}
                    <button type="button" className="entfernen" aria-label={`Abschlag ${i + 1} entfernen`} disabled={f.abschlaege.length === 1} onClick={() => setzeAbschlaege(f.abschlaege.filter((y) => y.key !== x.key))}>
                      <svg viewBox="0 0 16 16" aria-hidden><path d="M4 4l8 8M12 4l-8 8" /></svg>
                    </button>
                  </li>
                );
              })}
            </ol>
            {fehler.abschlaege && <p className="fehler" role="alert">{fehler.abschlaege}</p>}
            <button type="button" className="still" disabled={f.abschlaege.length >= MAX_ABSCHLAEGE} onClick={() => setzeAbschlaege([...f.abschlaege, neuerAbschlag()])}>Abschlag hinzufügen</button>
            <dl className="summen">
              <div><dt>Gesamtbetrag</dt><dd>{betrag(summen.brutto)}</dd></div>
              <div><dt>Bezahlte Abschläge</dt><dd>{betrag(0 - summen.bezahlt.brutto)}</dd></div>
              <div className="gesamt"><dt>Restbetrag</dt><dd>{betrag(summen.offen)}</dd></div>
              {mitSteuer && <div><dt>Darin Umsatzsteuer</dt><dd>{betrag(summen.steuer - summen.bezahlt.steuer)}</dd></div>}
            </dl>
          </section>
        )}

        <section>
          <h2>Prüfen und senden</h2>
          <dl className="uebersicht">
            <div><dt>Rechnung geht an</dt><dd>{k.email || "–"}</dd></div>
            <div><dt>Kopie geht an</dt><dd>{a.email || "–"}</dd></div>
            <div><dt>{schluss ? "Restbetrag" : "Betrag"}</dt><dd>{betrag(summen.offen)}</dd></div>
            <div><dt>Zahlbar bis</dt><dd>{istDatum(f.datum) && /^\d{1,2}$/.test(f.zahlungsziel) ? datumText(faelligAm(f)) : "–"}</dd></div>
          </dl>
          <p className="hinweis">Demo: Beide Mails gehen in Wirklichkeit an unser Testpostfach, nicht an diese Adressen.</p>
        </section>
      </fieldset>

      <div ref={statusRef} className="abschluss">
        {lauf && <Versandstatus key={`${lauf.runId}-${verbindung}`} lauf={lauf} onEnde={fertig} onAbriss={abgerissen} />}
        {meldung && <p className="meldung" role="alert">{meldung}</p>}
        {abriss && !ende && (
          <button type="button" className="haupt" onClick={() => { setAbriss(false); setVerbindung((n) => n + 1); }}>Status neu laden</button>
        )}
        {ende?.ok ? (
          <button key="neu" type="button" className="haupt" onClick={neueRechnung}>Neue Rechnung schreiben</button>
        ) : (
          (!lauf || ende) && <button key="senden" type="submit" className="haupt" disabled={startet}>{startet ? "Wird gesendet …" : ende ? "Erneut versuchen" : "Rechnung senden"}</button>
        )}
      </div>
    </form>
  );
}
