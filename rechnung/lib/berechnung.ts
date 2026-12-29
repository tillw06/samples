/* Zahlen, Beträge und Datumsangaben. Läuft im Browser und auf dem Server.
   Gerechnet wird nur mit ganzen Zahlen (Cent, Tausendstel), damit kein Cent verloren geht. */
import type { Rechnung } from "./schema";

/** Einheit im Formular → Code für die E-Rechnung (UN/ECE Rec 20) */
export const EINHEITEN = {
  "Stk.": "H87",
  "Std.": "HUR",
  Tag: "DAY",
  Monat: "MON",
  pauschal: "LS",
  m: "MTR",
  "m²": "MTK",
  "m³": "MTQ",
  km: "KMT",
  kg: "KGM",
  t: "TNE",
  l: "LTR",
} as const;
export type Einheit = keyof typeof EINHEITEN;

/** Nur Währungen mit zwei Nachkommastellen, denn gerechnet wird in Hundertsteln. Yen ginge deshalb nicht. */
export const WAEHRUNGEN = {
  EUR: "Euro",
  USD: "US-Dollar",
  CHF: "Schweizer Franken",
  GBP: "Britisches Pfund",
  DKK: "Dänische Krone",
  NOK: "Norwegische Krone",
  SEK: "Schwedische Krone",
  PLN: "Polnischer Zloty",
  CZK: "Tschechische Krone",
  HUF: "Ungarischer Forint",
} as const;
export type Waehrung = keyof typeof WAEHRUNGEN;

/** „1.234,50“ → 1234.5; ungültig → NaN */
export function parseZahl(eingabe: string): number {
  const t = eingabe.trim().replace(/\s/g, "");
  if (!/^\d+([.,]\d+)*$/.test(t)) return NaN;
  if (t.includes(",")) return /^[1-9]\d{0,2}(\.\d{3})+,\d+$|^\d+,\d+$/.test(t) ? Number(t.replace(/\./g, "").replace(",", ".")) : NaN;
  // Punkt als Tausendertrenner („1.500“) oder als Dezimalpunkt („1.5“ und „0.500“: vor Tausendern steht nie eine Null)
  return /^[1-9]\d{0,2}(\.\d{3})+$/.test(t) ? Number(t.replace(/\./g, "")) : Number(t);
}

/** Ganzzahl mit fester Zahl von Nachkommastellen; NaN, wenn die Eingabe ungültig oder zu genau ist. */
export function festkomma(eingabe: string, stellen: number): number {
  const faktor = 10 ** stellen;
  const genau = parseZahl(eingabe) * faktor;
  const ganz = Math.round(genau);
  return Math.abs(genau - ganz) < 1e-4 ? ganz : NaN;
}

/** Alle drei sind weiblich, damit Sätze wie „die {art} {nummer}“ immer stimmen */
export const ARTEN = { rechnung: "Rechnung", abschlag: "Abschlagsrechnung", schluss: "Schlussrechnung" } as const;
export type Art = keyof typeof ARTEN;

export type Zeile = { milli: number; preis: number; summe: number; satz: number };
export type Summen = {
  zeilen: Zeile[];
  netto: number;
  /** je Steuersatz, höchster zuerst; leer ohne Umsatzsteuer */
  steuern: { satz: number; basis: number; betrag: number }[];
  steuer: number;
  brutto: number;
  /** Bezahlte Abschläge, nur bei der Schlussrechnung. Der Zahlbetrag ist brutto, Netto und Steuer sind herausgerechnet. */
  abschlaege: { satz: number; netto: number; steuer: number; brutto: number }[];
  bezahlt: { netto: number; steuer: number; brutto: number };
  /** Was der Kunde noch überweisen muss */
  offen: number;
};

/** Alle Beträge in Cent. Noch unvollständige Positionen zählen als 0. */
export function berechne({ positionen, steuerart, art, abschlaege: gezahlt = [] }: Pick<Rechnung, "positionen" | "steuerart"> & Partial<Pick<Rechnung, "art" | "abschlaege">>): Summen {
  const zeilen = positionen.map((p) => {
    const milli = festkomma(p.menge, 3) || 0;
    const preis = festkomma(p.preis, 2) || 0;
    return { milli, preis, summe: Math.round((milli * preis) / 1000), satz: steuerart === "normal" ? Number(p.satz) : 0 };
  });
  const netto = zeilen.reduce((s, z) => s + z.summe, 0);
  const saetze = steuerart === "normal" ? [...new Set(zeilen.map((z) => z.satz))].sort((a, b) => b - a) : [];
  const steuern = saetze.map((satz) => {
    const basis = zeilen.filter((z) => z.satz === satz).reduce((s, z) => s + z.summe, 0);
    return { satz, basis, betrag: Math.round((basis * satz) / 100) };
  });
  const steuer = steuern.reduce((s, x) => s + x.betrag, 0);
  const brutto = netto + steuer;
  const abschlaege = (art === "schluss" ? gezahlt : []).map((x) => {
    const satz = steuerart === "normal" ? Number(x.satz) : 0;
    const betrag = festkomma(x.betrag, 2) || 0;
    // Trifft bei voller Zahlung genau das Netto der Abschlagsrechnung, denn die Rundung bleibt unter einem halben Cent
    const ohneSteuer = Math.round((betrag * 100) / (100 + satz));
    return { satz, netto: ohneSteuer, steuer: betrag - ohneSteuer, brutto: betrag };
  });
  const summe = (feld: "netto" | "steuer" | "brutto") => abschlaege.reduce((s, x) => s + x[feld], 0);
  const bezahlt = { netto: summe("netto"), steuer: summe("steuer"), brutto: summe("brutto") };
  return { zeilen, netto, steuern, steuer, brutto, abschlaege, bezahlt, offen: brutto - bezahlt.brutto };
}

/** „12,50 €“, sonst mit Kürzel („12,50 USD“), weil „$“ oder „kr“ mehrdeutig wären */
export const geld = (cent: number, waehrung: Waehrung) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: waehrung, currencyDisplay: waehrung === "EUR" ? "symbol" : "code" }).format(cent / 100);

/** Steht Umsatzsteuer auf einer Rechnung in fremder Währung, muss der Steuerbetrag auch in Euro angegeben sein. */
export const brauchtKurs = (r: { waehrung?: Waehrung; steuerart?: Rechnung["steuerart"] }) => r.steuerart === "normal" && Boolean(r.waehrung) && r.waehrung !== "EUR";
/** Kurs in Millionsteln. Ein einzelner Punkt ist hier immer ein Dezimalpunkt: „1.081“ meint nicht 1081. */
export const kursMikro = (kurs: string) => festkomma(kurs.trim().replace(/^(\d+)\.(\d+)$/, "$1,$2"), 6);
/** Umsatzsteuer in Eurocent; null, wenn nicht nötig oder der Kurs noch fehlt */
export function steuerInEuro(r: Pick<Rechnung, "positionen" | "steuerart" | "waehrung" | "kurs">): number | null {
  const kurs = kursMikro(r.kurs);
  return brauchtKurs(r) && kurs > 0 ? Math.round((berechne(r).steuer * 1_000_000) / kurs) : null;
}
const kursText = (r: Pick<Rechnung, "waehrung" | "kurs">) => `1 EUR = ${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 6 }).format(kursMikro(r.kurs) / 1_000_000)} ${r.waehrung}`;
export const mengeText = (milli: number) => new Intl.NumberFormat("de-DE", { maximumFractionDigits: 3 }).format(milli / 1000);

/** Kalendertag in Deutschland als JJJJ-MM-TT, unabhängig von der Zeitzone des Servers */
export const heute = (jetzt = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(jetzt);
/** Nur echte Tage mit vierstelligem Jahr. Ein Datumsfeld liefert beim Tippen auch „20266-12-29“, damit lässt sich nicht rechnen. */
export const istDatum = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);
export const datumText = (iso: string) => iso.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3.$2.$1");
export function plusTage(iso: string, tage: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + tage);
  return d.toISOString().slice(0, 10);
}
export const faelligAm = (r: Pick<Rechnung, "datum" | "zahlungsziel">) => plusTage(r.datum, Number(r.zahlungsziel));
export const ibanText = (iban: string) => iban.replace(/\s/g, "").replace(/(.{4})(?=.)/g, "$1 ");

export const kundenName = (r: Pick<Rechnung, "kunde">) => (r.kunde.art === "firma" ? r.kunde.firma : r.kunde.name);
export const leistungText = (r: Pick<Rechnung, "leistungVon" | "leistungBis">) =>
  r.leistungBis && r.leistungBis !== r.leistungVon ? `${datumText(r.leistungVon)} – ${datumText(r.leistungBis)}` : datumText(r.leistungVon);

/** Hinweise, die das Gesetz auf der Rechnung verlangt. */
export function pflichthinweise(r: Pick<Rechnung, "steuerart" | "grundstueck" | "kunde" | "waehrung" | "kurs"> & Partial<Pick<Rechnung, "art">>): string[] {
  const texte: string[] = [];
  if (r.art === "abschlag") texte.push("Diese Abschlagsrechnung betrifft eine noch nicht abgeschlossene Leistung. Nach der Fertigstellung folgt eine Schlussrechnung.");
  if (r.steuerart === "klein") texte.push("Steuerbefreiung für Kleinunternehmer: Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.");
  if (r.steuerart === "reverse") texte.push("Steuerschuldnerschaft des Leistungsempfängers (§ 13b UStG).");
  if (brauchtKurs(r)) texte.push(`Umrechnungskurs für die Umsatzsteuer: ${kursText(r)}.`);
  if (r.grundstueck && r.kunde.art === "privat")
    texte.push("Als Privatperson müssen Sie diese Rechnung, einen Zahlungsbeleg oder eine andere beweiskräftige Unterlage zwei Jahre lang aufbewahren (§ 14b Abs. 1 Satz 5 UStG).");
  return texte;
}

/** „2026-0042“ → „2026-0043“; ohne Zahl am Ende leer */
export function naechsteNummer(letzte: string): string {
  const m = /^(.*?)(\d+)$/.exec(letzte);
  return m ? m[1] + String(BigInt(m[2]) + 1n).padStart(m[2].length, "0") : "";
}
