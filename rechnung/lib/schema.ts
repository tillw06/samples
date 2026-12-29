/* Eine Prüfung für Browser, Server und Trigger.dev-Task. Alle Werte bleiben Text,
   damit dieselben Daten mehrfach geprüft werden können, ohne sich zu verändern. */
import { z } from "zod";
import { STEUERSAETZE } from "../einstellungen";
import { ARTEN, EINHEITEN, WAEHRUNGEN, berechne, brauchtKurs, festkomma, heute, istDatum, kursMikro, plusTage, type Art, type Einheit, type Waehrung } from "./berechnung";

/** Zeichen, die Instrument Sans oder die Ersatzschrift Noto Sans kennt. tests/pdf.test.ts vergleicht das mit der Schriftdatei. */
export const DARSTELLBAR =
  /[\n\u0020-\u007E\u00A0-\u0107\u010A-\u011B\u011E-\u0123\u0128-\u0131\u0136\u0137\u0139-\u0148\u014C-\u015B\u015E-\u0165\u0168-\u017E\u0218-\u021B\u2013\u2014\u2018-\u201A\u201C-\u201E\u2020-\u2022\u2026\u2030\u20AC\u2122\u2212]/u;
const unbekannteZeichen = (t: string) => [...new Set([...t].filter((z) => !DARSTELLBAR.test(z)))];

const PFLICHT = "Bitte ausfüllen.";
const ZU_LANG = "Das ist zu lang.";
/** Zerlegte Umlaute (z. B. aus macOS) zusammensetzen, Leerraum aufräumen */
const einzeilig = (t: string) => t.normalize("NFC").replace(/\u2011/g, "-").replace(/\s+/g, " ").trim();
const mehrzeilig = (t: string) => t.normalize("NFC").replace(/\u2011/g, "-").replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").trim();
const kompakt = (t: string) => t.replace(/\s/g, "").toUpperCase();

const text = (max: number, { pflicht = false, zeilen = false } = {}) =>
  z
    .string({ error: PFLICHT })
    .max(max * 2, `Höchstens ${max} Zeichen.`)
    .transform(zeilen ? mehrzeilig : einzeilig)
    .superRefine((v, ctx) => {
      const fremd = unbekannteZeichen(v);
      if (pflicht && !v) ctx.addIssue({ code: "custom", message: PFLICHT });
      else if (v.length > max) ctx.addIssue({ code: "custom", message: `Höchstens ${max} Zeichen.` });
      else if (fremd.length) ctx.addIssue({ code: "custom", message: `Diese Zeichen kann die Rechnung nicht darstellen: ${fremd.slice(0, 5).join(" ")}` });
    });
const muster = (regex: RegExp, meldung: string, aufbereiten: (t: string) => string = einzeilig, pflicht = false) =>
  z
    .string({ error: PFLICHT })
    .max(200, ZU_LANG)
    .transform(aufbereiten)
    .superRefine((v, ctx) => {
      if (!v) return void (pflicht && ctx.addIssue({ code: "custom", message: PFLICHT }));
      if (!regex.test(v)) ctx.addIssue({ code: "custom", message: meldung });
    });

const plz = muster(/^\d{5}$/, "Fünf Ziffern, z. B. 10115.", einzeilig, true);
const email = z
  .string({ error: PFLICHT })
  .trim()
  .min(1, PFLICHT)
  .max(160, ZU_LANG)
  .pipe(z.email("Bitte eine gültige E-Mail-Adresse eingeben."));
const ustId = muster(/^DE\d{9}$/, "DE und neun Ziffern, z. B. DE123456789.", kompakt);

const datum = (pflicht: boolean, tageZurueck = 730) =>
  z.string({ error: PFLICHT }).superRefine((v, ctx) => {
    if (!v) return void (pflicht && ctx.addIssue({ code: "custom", message: PFLICHT }));
    if (!istDatum(v)) return void ctx.addIssue({ code: "custom", message: "Dieses Datum gibt es nicht." });
    // Tippfehler wie 2062 abfangen
    if (v < plusTage(heute(), -tageZurueck) || v > plusTage(heute(), 366)) ctx.addIssue({ code: "custom", message: "Bitte das Jahr prüfen." });
  });

/** Prüfsumme nach ISO 7064 (Rest 1 bei Teilung durch 97) */
export function ibanGueltig(iban: string): boolean {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban) || (iban.startsWith("DE") && iban.length !== 22)) return false;
  let rest = 0;
  for (const z of iban.slice(4) + iban.slice(0, 4)) rest = Number(`${rest}${parseInt(z, 36)}`) % 97;
  return rest === 1;
}

const zahl = (stellen: number, min: number, max: number, zuKlein: string) =>
  z
    .string({ error: PFLICHT })
    .trim()
    .max(20, ZU_LANG)
    .superRefine((v, ctx) => {
      if (!v) return void ctx.addIssue({ code: "custom", message: PFLICHT });
      const n = festkomma(v, stellen);
      if (Number.isNaN(n)) ctx.addIssue({ code: "custom", message: `Zahl mit höchstens ${stellen} Nachkommastellen.` });
      else if (n < min) ctx.addIssue({ code: "custom", message: zuKlein });
      else if (n > max) ctx.addIssue({ code: "custom", message: "Diese Zahl ist zu groß." });
    });

export const MAX_POSITIONEN = 60;
const position = z.object({
  text: text(300, { pflicht: true }),
  menge: zahl(3, 1, 1_000_000_000, "Mehr als 0."),
  einheit: z.enum(Object.keys(EINHEITEN) as [Einheit, ...Einheit[]], { error: "Bitte auswählen." }),
  preis: zahl(2, 0, 1_000_000_000, "Mindestens 0."),
  satz: z.enum(STEUERSAETZE, { error: "Bitte auswählen." }),
});

const rechnungsnummer = muster(/^[A-Za-z0-9][A-Za-z0-9 ._/-]{0,39}$/, "Nur Buchstaben, Ziffern und . _ / - (höchstens 40).", einzeilig, true);
export const MAX_ABSCHLAEGE = 30;
/** Eine bezahlte Abschlagsrechnung. „betrag“ ist, was wirklich eingegangen ist, also brutto. */
const abschlag = z.object({
  nummer: rechnungsnummer,
  // Baustellen dauern: bis zehn Jahre zurück
  datum: datum(true, 3653),
  betrag: zahl(2, 1, 1_000_000_000, "Mehr als 0."),
  satz: z.enum(STEUERSAETZE, { error: "Bitte auswählen." }),
});

export const rechnungSchema = z.object({
  // Fehlt die Angabe (z. B. bei einer noch offenen älteren Seite), ist es eine gewöhnliche Rechnung
  art: z.enum(Object.keys(ARTEN) as [Art, ...Art[]], { error: "Bitte auswählen." }).default("rechnung"),
  projekt: text(120).default(""),
  absender: z.object({
    name: text(100, { pflicht: true }),
    strasse: text(100, { pflicht: true }),
    plz,
    ort: text(60, { pflicht: true }),
    email,
    telefon: muster(/^(?=(?:\D*\d){5})[\d\s()+/.–-]{5,40}$/, "Bitte eine gültige Telefonnummer eingeben."),
    steuernummer: muster(/^(?=(?:\D*\d){10,13}\D*$)[\d\s/]+$/, "10 bis 13 Ziffern, z. B. 12/345/67890."),
    ustId,
    iban: z
      .string({ error: PFLICHT })
      .max(60, ZU_LANG)
      .transform(kompakt)
      .superRefine((v, ctx) => {
        if (!v) ctx.addIssue({ code: "custom", message: PFLICHT });
        else if (!ibanGueltig(v)) ctx.addIssue({ code: "custom", message: "Diese IBAN stimmt nicht. Bitte auf Zahlendreher prüfen." });
      }),
    bic: muster(/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/, "8 oder 11 Zeichen, z. B. COBADEFFXXX.", kompakt),
  }),
  kunde: z.object({
    art: z.enum(["firma", "privat"], { error: "Bitte auswählen." }),
    firma: text(120),
    name: text(100),
    strasse: text(100, { pflicht: true }),
    plz,
    ort: text(60, { pflicht: true }),
    email,
    ustId,
  }),
  nummer: rechnungsnummer,
  datum: datum(true),
  leistungVon: datum(true, 3653),
  leistungBis: datum(false),
  zahlungsziel: muster(/^(\d|[1-8]\d|90)$/, "0 bis 90 Tage.", einzeilig, true),
  hinweis: text(1000, { zeilen: true }),
  steuerart: z.enum(["normal", "klein", "reverse"], { error: "Bitte auswählen." }),
  grundstueck: z.boolean(),
  // Fehlt die Angabe (z. B. bei einer noch offenen älteren Seite), gilt Euro
  waehrung: z.enum(Object.keys(WAEHRUNGEN) as [Waehrung, ...Waehrung[]], { error: "Bitte auswählen." }).default("EUR"),
  /** So viel kostet 1 Euro in der gewählten Währung. Geprüft in zusammenhang(), sonst leer. */
  kurs: z.string({ error: PFLICHT }).trim().max(20, ZU_LANG).default(""),
  positionen: z.array(position).min(1, "Mindestens eine Position.").max(MAX_POSITIONEN, `Höchstens ${MAX_POSITIONEN} Positionen.`),
  abschlaege: z.array(abschlag).max(MAX_ABSCHLAEGE, `Höchstens ${MAX_ABSCHLAEGE} Abschläge.`).default([]),
});

export type Rechnung = z.output<typeof rechnungSchema>;
export type Fehler = Record<string, string>;

/** Regeln, die mehrere Felder betreffen. Läuft auch, wenn einzelne Felder noch falsch sind. */
function zusammenhang(roh: unknown): Fehler {
  const r = roh as { [K in keyof Rechnung]?: Rechnung[K] | undefined };
  const leer = (v: unknown) => typeof v !== "string" || !v.trim();
  const f: Fehler = {};
  if (leer(r?.absender?.steuernummer) && leer(r?.absender?.ustId)) f["absender.steuernummer"] = "Steuernummer oder USt-IdNr. ist Pflicht.";
  if (r?.kunde?.art === "firma" && leer(r.kunde.firma)) f["kunde.firma"] = PFLICHT;
  if (r?.kunde?.art === "privat" && leer(r.kunde.name)) f["kunde.name"] = PFLICHT;
  if (r?.steuerart === "reverse") {
    if (r.kunde?.art === "privat") f.steuerart = "§ 13b gilt nur, wenn der Kunde ein Unternehmen ist.";
    else if (leer(r.kunde?.ustId)) f["kunde.ustId"] = "Bei § 13b ist die USt-IdNr. des Kunden Pflicht.";
  }
  if (r && brauchtKurs(r)) {
    const kurs = leer(r.kurs) ? 0 : kursMikro(r.kurs!);
    if (leer(r.kurs)) f.kurs = PFLICHT;
    else if (Number.isNaN(kurs)) f.kurs = "Zahl mit höchstens 6 Nachkommastellen.";
    else if (kurs <= 0 || kurs > 10_000_000_000) f.kurs = "Bitte den Kurs prüfen.";
  }
  if (r?.art === "schluss") {
    const liste = Array.isArray(r.abschlaege) ? r.abschlaege : [];
    if (!liste.length) f.abschlaege = "Mindestens ein bezahlter Abschlag. Ohne Abschläge ist es eine gewöhnliche Rechnung.";
    // Jeder Kurs wäre ein anderer, die Steuer in Euro ließe sich nicht mehr sauber abziehen
    if (brauchtKurs(r)) f.waehrung = "Eine Schlussrechnung mit Umsatzsteuer geht nur in Euro.";
    liste.forEach((x, i) => {
      if (leer(x?.nummer)) return;
      if (x.nummer.trim() === r.nummer?.trim()) f[`abschlaege.${i}.nummer`] = "Das ist die Nummer dieser Rechnung.";
      else if (liste.some((y, n) => n < i && y?.nummer?.trim() === x.nummer.trim() && (r.steuerart !== "normal" || y.satz === x.satz))) f[`abschlaege.${i}.nummer`] = "Steht schon in der Liste.";
      if (istDatum(x.datum ?? "") && istDatum(r.datum ?? "") && x.datum > r.datum!) f[`abschlaege.${i}.datum`] = "Liegt nach dieser Rechnung.";
      if (r.steuerart === "normal" && Array.isArray(r.positionen) && !r.positionen.some((p) => p?.satz === x.satz)) f[`abschlaege.${i}.satz`] = "Diesen Satz hat keine Position.";
    });
  }
  if (!leer(r?.leistungBis) && !leer(r?.leistungVon) && r.leistungBis! < r.leistungVon!) f.leistungBis = "Liegt vor dem Beginn.";
  return f;
}

/** Felder, die das Formular gerade ausblendet, zählen nicht. Sonst stünde die USt-IdNr. des vorherigen Firmenkunden
    auf der Rechnung einer Privatperson, oder ein unsichtbares Feld würde das Absenden blockieren. */
function nurSichtbares(roh: unknown): unknown {
  if (!roh || typeof roh !== "object") return roh;
  const r = roh as Partial<Rechnung>;
  return {
    ...r,
    ...(brauchtKurs(r) ? {} : { kurs: "" }),
    ...(r.art === "schluss" ? {} : { abschlaege: [] }),
    ...(r.art === "schluss" || r.art === "abschlag" ? {} : { projekt: "" }),
    ...(r.kunde?.art === "privat" ? { kunde: { ...r.kunde, firma: "", ustId: "" } } : { grundstueck: false }),
  };
}

export function pruefeRechnung(eingabe: unknown): { ok: true; rechnung: Rechnung } | { ok: false; fehler: Fehler } {
  const roh = nurSichtbares(eingabe);
  const geprueft = rechnungSchema.safeParse(roh);
  const fehler: Fehler = {};
  if (!geprueft.success) for (const i of geprueft.error.issues) fehler[i.path.join(".") || "_"] ??= i.message;
  for (const [feld, meldung] of Object.entries(zusammenhang(roh))) fehler[feld] ??= meldung;
  if (geprueft.success && !Object.keys(fehler).length) {
    const s = berechne(geprueft.data);
    if (s.brutto <= 0) return { ok: false, fehler: { "positionen.0.preis": "Der Gesamtbetrag muss über 0 liegen." } };
    const zuViel = s.steuern.some((x) => s.abschlaege.filter((y) => y.satz === x.satz).reduce((n, y) => n + y.brutto, 0) > x.basis + x.betrag);
    if (s.offen < 0 || zuViel) return { ok: false, fehler: { abschlaege: "Die Abschläge sind höher als der Rechnungsbetrag. Bei Positionen mit mehreren Steuersätzen zählt jeder Satz für sich." } };
    return { ok: true, rechnung: geprueft.data };
  }
  return { ok: false, fehler };
}
