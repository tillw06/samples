/* Beispielrechnungen für Tests und Probelauf. Alle Namen, Nummern und Konten sind erfunden. */
import { heute, plusTage } from "../lib/berechnung";
import { ERSTE_NUMMER, STEUERART, STEUERSAETZE, WAEHRUNG, ZAHLUNGSZIEL } from "../einstellungen";
import type { Rechnung } from "../lib/schema";
import { FIRMA } from "../server/firma";

const datum = heute();
/** Regelsatz und, falls vorhanden, ein zweiter Satz aus den Einstellungen */
const [S1, S2 = S1] = STEUERSAETZE;
const absender: Rechnung["absender"] = {
  name: "Beispiel Handwerk GmbH",
  strasse: "Hafenweg 7",
  plz: "20457",
  ort: "Hamburg",
  email: "buero@example.com",
  telefon: "040 123456-0",
  steuernummer: "12/345/67890",
  ustId: "DE123456789",
  iban: "DE89 3704 0044 0532 0130 00",
  bic: "COBADEFFXXX",
};
const firma: Rechnung["kunde"] = { art: "firma", firma: "Müller & Söhne KG", name: "Jürgen Groß", strasse: "Lindenallee 12a", plz: "10115", ort: "Berlin", email: "kunde@example.com", ustId: "DE987654321" };
const privat: Rechnung["kunde"] = { art: "privat", firma: "", name: "Ayşe Yılmaz-Schäfer", strasse: "Am Weiher 3", plz: "80331", ort: "München", email: "privat@example.com", ustId: "" };
const basis: Rechnung = {
  art: "rechnung",
  projekt: "",
  abschlaege: [],
  absender,
  kunde: firma,
  nummer: "2026-0042",
  datum,
  leistungVon: plusTage(datum, -5),
  leistungBis: "",
  zahlungsziel: "14",
  hinweis: "",
  steuerart: "normal",
  grundstueck: false,
  waehrung: "EUR",
  kurs: "",
  positionen: [
    { text: "Montage Heizkörper inklusive Material und Anfahrt", menge: "3", einheit: "Stk.", preis: "1.249,95", satz: S1 },
    { text: "Arbeitszeit Geselle", menge: "7,5", einheit: "Std.", preis: "58,33", satz: S1 },
  ],
};

/** Felder, die in server/firma.ts leer sind. Freiwillige Angaben fehlen auf der Rechnung einfach. */
const leer = (Object.keys(FIRMA) as (keyof typeof FIRMA)[]).filter((k) => !FIRMA[k]);
export const erfundenInEigenerFirma = leer.filter((k) => !["telefon", "bic"].includes(k) && !(k === "ustId" && FIRMA.steuernummer) && !(k === "steuernummer" && FIRMA.ustId));
const eigene = { ...FIRMA, ...Object.fromEntries(erfundenInEigenerFirma.map((k) => [k, absender[k]])) };

export const beispiele: Record<string, Rechnung> = {
  // Mit allen Voreinstellungen dieses Projekts. Der Kurs ist erfunden und zählt nur bei Fremdwährung.
  "eigene-firma": { ...basis, absender: eigene, nummer: ERSTE_NUMMER.replaceAll("{jahr}", datum.slice(0, 4)), zahlungsziel: ZAHLUNGSZIEL, steuerart: STEUERART, waehrung: WAEHRUNG, kurs: "1,0812" },
  "firma-19": basis,
  "privat-gemischt": {
    ...basis,
    kunde: privat,
    nummer: "RE 2026/43",
    leistungVon: plusTage(datum, -20),
    leistungBis: plusTage(datum, -5),
    hinweis: "Vielen Dank für Ihren Auftrag.\nDie Gewährleistung beginnt mit der Abnahme.",
    grundstueck: true,
    positionen: [
      { text: "Gartenarbeiten", menge: "12,25", einheit: "m²", preis: "33,33", satz: S1 },
      { text: "Pflanzen", menge: "17", einheit: "Stk.", preis: "4,99", satz: S2 },
    ],
  },
  kleinunternehmer: { ...basis, kunde: { ...privat, name: "Zoë Łukasiewicz" }, nummer: "2026-0044", steuerart: "klein", absender: { ...absender, name: "Änne Beispiel", ustId: "", bic: "", telefon: "" } },
  reverse: { ...basis, nummer: "2026-0045", steuerart: "reverse" },
  abschlag: { ...basis, art: "abschlag", projekt: "Neubau Lagerhalle, Musterweg 5", nummer: "2026-0049", positionen: [{ text: "2. Abschlag nach Baufortschritt, Rohbau", menge: "1", einheit: "pauschal", preis: "12.345,67", satz: S1 }] },
  schluss: {
    ...basis,
    art: "schluss",
    projekt: "Neubau Lagerhalle, Musterweg 5",
    nummer: "2026-0050",
    leistungVon: plusTage(datum, -900),
    leistungBis: plusTage(datum, -5),
    positionen: [
      { text: "Rohbau", menge: "1", einheit: "pauschal", preis: "24.000,00", satz: S1 },
      { text: "Pflasterarbeiten", menge: "120,5", einheit: "m²", preis: "48,75", satz: S1 },
      { text: "Material mit eigenem Steuersatz", menge: "1", einheit: "pauschal", preis: "500,00", satz: S2 },
    ],
    abschlaege: [
      { nummer: "2024-0101", datum: plusTage(datum, -850), betrag: "11.900,00", satz: S1 },
      { nummer: "2026-0049", datum: plusTage(datum, -60), betrag: "8.333,33", satz: S1 },
    ],
  },
  "schluss-reverse": { ...basis, art: "schluss", nummer: "2026-0051", steuerart: "reverse", abschlaege: [{ nummer: "2026-0045", datum: plusTage(datum, -30), betrag: "1.000,00", satz: S1 }] },
  "schluss-bezahlt": { ...basis, art: "schluss", nummer: "2026-0052", steuerart: "klein", abschlaege: [{ nummer: "2026-0044", datum: plusTage(datum, -30), betrag: "4.187,33", satz: S1 }] },
  "us-dollar": { ...basis, nummer: "2026-0047", waehrung: "USD", kurs: "1,0812" },
  "franken-reverse": { ...basis, nummer: "2026-0048", steuerart: "reverse", waehrung: "CHF" },
  "viele-positionen": {
    ...basis,
    kunde: { ...firma, firma: "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft <Süd> & Partner mbB" },
    nummer: "2026-0046",
    positionen: Array.from({ length: 30 }, (_, i) => ({
      text: i % 7 === 3 ? "Ausführliche Beschreibung einer Leistung, die über mehrere Zeilen läuft, weil sie Material, Anfahrt, Entsorgung und Nacharbeiten in einer Position zusammenfasst" : `Leistung Nummer ${i + 1}`,
      menge: `${i + 1},125`,
      einheit: "m" as const,
      preis: `${10 + i},99`,
      satz: i % 4 ? S1 : S2,
    })),
  },
};
