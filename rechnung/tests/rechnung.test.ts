import assert from "node:assert/strict";
import { test } from "node:test";
import { ABLAGE, FARBEN, MAILTEXTE, STEUERSAETZE } from "../einstellungen";
import { berechne, faelligAm, festkomma, geld, ibanText, istDatum, kursMikro, mengeText, naechsteNummer, parseZahl, pflichthinweise, plusTage, steuerInEuro } from "../lib/berechnung";
import { DARSTELLBAR, ibanGueltig, pruefeRechnung, type Rechnung } from "../lib/schema";
import { firmenMail, kundenMail } from "../server/emails";
import { REGISTER } from "../server/firma";
import { drivePfad } from "../server/pdf";
import { alsZugferd } from "../server/zugferd";
import { beispiele } from "./beispiele";

const basis = beispiele["firma-19"];
const fehlerVon = (r: unknown) => {
  const p = pruefeRechnung(r);
  return p.ok ? {} : p.fehler;
};
const mit = (aenderung: Partial<Rechnung>) => ({ ...basis, ...aenderung });
const pos = (menge: string, preis: string, satz = "19") => ({ text: "x", menge, einheit: "Stk." as const, preis, satz });

test("deutsche Zahlen", () => {
  assert.equal(parseZahl("1.234,50"), 1234.5);
  assert.equal(parseZahl("1.500"), 1500);
  assert.equal(parseZahl("1.5"), 1.5);
  assert.equal(parseZahl("0.500"), 0.5, "vor Tausendern steht keine Null");
  assert.equal(parseZahl("0.500,5"), NaN);
  assert.equal(parseZahl("12.500,75"), 12500.75);
  assert.equal(parseZahl("12.5,3"), NaN);
  assert.equal(parseZahl("-3"), NaN);
  assert.equal(parseZahl("1e5"), NaN);
  assert.equal(festkomma("8,29", 2), 829);
  assert.equal(festkomma("1,005", 2), NaN);
  assert.equal(festkomma("99.999.999,99", 2), 9_999_999_999);
  assert.equal(mengeText(7500), "7,5");
});

test("Beträge auf den Cent genau", () => {
  const s = berechne({ steuerart: "normal", positionen: [pos("3", "1.249,95"), pos("7,5", "58,33")] });
  assert.deepEqual([s.zeilen[1].summe, s.netto, s.steuer, s.brutto], [43748, 418733, 79559, 498292]);
  // 0,5 Cent wird aufgerundet, auch dort, wo Kommazahlen danebenliegen (1,005 × 100 = 100,49…)
  assert.equal(berechne({ steuerart: "normal", positionen: [pos("0,5", "2,01")] }).netto, 101);
  const gemischt = berechne({ steuerart: "normal", positionen: [pos("1", "100,00", "7"), pos("1", "100,00")] });
  assert.deepEqual(gemischt.steuern, [{ satz: 19, basis: 10000, betrag: 1900 }, { satz: 7, basis: 10000, betrag: 700 }]);
  for (const steuerart of ["klein", "reverse"] as const) {
    const o = berechne({ steuerart, positionen: [pos("1", "100,00")] });
    assert.deepEqual([o.steuern.length, o.steuer, o.brutto], [0, 0, 10000]);
  }
});

test("Datum und Nummer", () => {
  assert.equal(plusTage("2026-12-22", 14), "2027-01-05");
  assert.equal(plusTage("2028-02-28", 1), "2028-02-29");
  assert.equal(faelligAm({ datum: "2026-03-28", zahlungsziel: "2" }), "2026-03-30");
  assert.equal(naechsteNummer("2026-0042"), "2026-0043");
  assert.equal(naechsteNummer("RE-0999"), "RE-1000");
  assert.equal(naechsteNummer("ABC"), "");
  // Beim Tippen liefert ein Datumsfeld auch fünfstellige Jahre, damit darf niemand rechnen
  assert.deepEqual(["2026-12-29", "20266-12-29", "2026-02-30", ""].map(istDatum), [true, false, false, false]);
});

test("alle Beispiele sind gültig und bleiben bei erneuter Prüfung gleich", () => {
  for (const [name, r] of Object.entries(beispiele)) {
    const eins = pruefeRechnung(r);
    assert.ok(eins.ok, `${name}: ${JSON.stringify(!eins.ok && eins.fehler)}`);
    const zwei = pruefeRechnung(JSON.parse(JSON.stringify(eins.rechnung)));
    assert.ok(zwei.ok);
    // Sonst bekäme dieselbe Rechnung zwei Schlüssel und könnte doppelt rausgehen
    assert.equal(JSON.stringify(zwei.rechnung), JSON.stringify(eins.rechnung));
  }
});

test("Pflichtangaben", () => {
  assert.ok(fehlerVon({}).nummer && fehlerVon({}).positionen);
  assert.ok(fehlerVon(null)._ || Object.keys(fehlerVon(null)).length);
  assert.ok(fehlerVon(mit({ absender: { ...basis.absender, steuernummer: "", ustId: "" } }))["absender.steuernummer"]);
  assert.ok(fehlerVon(mit({ kunde: { ...basis.kunde, firma: " " } }))["kunde.firma"]);
  assert.ok(fehlerVon(mit({ kunde: { ...basis.kunde, art: "privat", name: "" } }))["kunde.name"]);
  assert.ok(fehlerVon(mit({ steuerart: "reverse", kunde: { ...basis.kunde, ustId: "" } }))["kunde.ustId"]);
  assert.ok(fehlerVon(mit({ steuerart: "reverse", kunde: { ...basis.kunde, art: "privat" } })).steuerart);
  assert.ok(fehlerVon(mit({ leistungBis: "2020-01-01" })).leistungBis);
  assert.ok(fehlerVon(mit({ datum: "2026-02-30" })).datum);
  assert.ok(fehlerVon(mit({ datum: "2062-12-01" })).datum);
  assert.ok(fehlerVon(mit({ positionen: [] })).positionen);
  assert.ok(fehlerVon(mit({ positionen: [pos("0", "5", STEUERSAETZE[0])] }))["positionen.0.menge"]);
  assert.ok(fehlerVon(mit({ positionen: [pos("1", "-5", STEUERSAETZE[0])] }))["positionen.0.preis"]);
  assert.ok(fehlerVon(mit({ positionen: [pos("1", "0", STEUERSAETZE[0])] }))["positionen.0.preis"], "Rechnung über 0 €");
  assert.ok(fehlerVon(mit({ hinweis: "Danke 🎉" })).hinweis?.includes("🎉"));
  assert.ok(fehlerVon(mit({ nummer: "2026\r\nBcc: x@example.com<b>" })).nummer);
  assert.equal(fehlerVon(mit({ absender: { ...basis.absender, email: `${"a".repeat(200)}@example.com` } }))["absender.email"], "Das ist zu lang.");
});

test("Ausgeblendete Felder zählen nicht", () => {
  // Erst Firmenkunde mit USt-IdNr. eingetippt, dann auf Privatperson umgestellt
  for (const ustId of ["DE987654321", "Tippfehler"]) {
    const p = pruefeRechnung(mit({ kunde: { ...basis.kunde, art: "privat", ustId } }));
    assert.ok(p.ok, JSON.stringify(p));
    assert.deepEqual([p.rechnung.kunde.ustId, p.rechnung.kunde.firma], ["", ""]);
    assert.equal(alsZugferd(p.rechnung).buyer.taxRegistrations, undefined);
  }
  assert.ok(pruefeRechnung(mit({ steuerart: "klein", kurs: "1,08121234567890123456789" })).ok);
  const firma = pruefeRechnung(mit({ grundstueck: true }));
  assert.ok(firma.ok && !firma.rechnung.grundstueck);
});

test("Abschlags- und Schlussrechnung", () => {
  const satz = STEUERSAETZE[0];
  const ab = (nummer: string, betrag: string, weiteres = {}) => ({ nummer, datum: basis.datum, betrag, satz, ...weiteres });
  const schluss = (abschlaege: unknown[], weiteres: Partial<Rechnung> = {}) => mit({ art: "schluss", abschlaege: abschlaege as Rechnung["abschlaege"], positionen: [pos("1", "30.000,00", satz)], ...weiteres });

  const s = berechne({ art: "schluss", steuerart: "normal", positionen: [pos("1", "30.000,00")], abschlaege: [ab("A1", "11.900,00", { satz: "19" }), ab("A2", "5.000,00", { satz: "19" })] });
  assert.deepEqual(s.abschlaege[0], { satz: 19, netto: 1_000_000, steuer: 190_000, brutto: 1_190_000 });
  assert.deepEqual([s.brutto, s.bezahlt.netto, s.bezahlt.steuer, s.bezahlt.brutto, s.offen], [3_570_000, 1_420_168, 269_832, 1_690_000, 1_880_000]);
  // Voll bezahlte Abschlagsrechnung: Netto und Steuer kommen auf den Cent genau wieder heraus
  for (const prozent of [7, 19]) for (let netto = 1; netto < 200_000; netto += 37) {
    const steuer = Math.round((netto * prozent) / 100);
    const [x] = berechne({ art: "schluss", steuerart: "normal", positionen: [], abschlaege: [ab("A", ((netto + steuer) / 100).toFixed(2).replace(".", ","), { satz: String(prozent) })] }).abschlaege;
    assert.deepEqual([x.netto, x.steuer], [netto, steuer]);
  }

  assert.ok(pruefeRechnung(schluss([ab("A1", "11.900,00")])).ok);
  assert.ok(fehlerVon(schluss([])).abschlaege);
  assert.ok(fehlerVon(schluss([ab("A1", "99.999,00")])).abschlaege, "mehr bezahlt als berechnet");
  assert.ok(fehlerVon(schluss([ab("A1", "1"), ab("A1", "1")]))["abschlaege.1.nummer"], "doppelt");
  assert.ok(fehlerVon(schluss([ab(basis.nummer, "1")]))["abschlaege.0.nummer"], "eigene Nummer");
  assert.ok(fehlerVon(schluss([ab("A1", "0")]))["abschlaege.0.betrag"]);
  assert.ok(fehlerVon(schluss([ab("A1", "1", { datum: plusTage(basis.datum, 1) })]))["abschlaege.0.datum"]);
  assert.ok(fehlerVon(schluss([ab("A1", "1")], { waehrung: "USD", kurs: "1,08" })).waehrung);

  // Umgeschaltet auf eine gewöhnliche Rechnung: Abschläge und Projekt zählen nicht mehr
  const zurueck = pruefeRechnung({ ...schluss([ab("", "kaputt")]), art: "rechnung", projekt: "Halle" });
  assert.ok(zurueck.ok && !zurueck.rechnung.abschlaege.length && zurueck.rechnung.projekt === "");
  // Ältere Seite ohne die neuen Felder
  const { art: _a, projekt: _p, abschlaege: _l, ...alt } = basis;
  const p = pruefeRechnung(alt);
  assert.ok(p.ok && p.rechnung.art === "rechnung");

  const fertig = pruefeRechnung(beispiele.schluss);
  assert.ok(fertig.ok);
  assert.ok(kundenMail(fertig.rechnung).html.includes(geld(berechne(fertig.rechnung).offen, "EUR")));
  assert.match(pflichthinweise(beispiele.abschlag).join(" "), /Schlussrechnung/);
});

test("Währungen: Standard Euro, sonst Umsatzsteuer auch in Euro", () => {
  const { waehrung: _w, kurs: _k, ...ohne } = basis;
  const alt = pruefeRechnung(ohne);
  assert.ok(alt.ok && alt.rechnung.waehrung === "EUR" && alt.rechnung.kurs === "");
  assert.equal(geld(123450, "EUR"), "1.234,50\u00a0€");
  assert.equal(geld(123450, "USD"), "1.234,50\u00a0USD");
  assert.equal(kursMikro("1.081"), 1_081_000);
  assert.equal(kursMikro("398,45"), 398_450_000);

  const usd = mit({ waehrung: "USD", kurs: "1,0812", positionen: [pos("3", "1.249,95"), pos("7,5", "58,33")] });
  assert.equal(steuerInEuro(usd), 73584); // 795,59 USD / 1,0812
  assert.equal(steuerInEuro(basis), null);
  assert.match(pflichthinweise(usd).join(" "), /1 EUR = 1,0812 USD/);
  assert.match(kundenMail(usd).html, /4\.982,92\u00a0USD/);

  for (const kurs of ["", "abc", "0", "1,1234567", "99999"]) assert.ok(fehlerVon({ ...beispiele["us-dollar"], kurs }).kurs, kurs);
  assert.ok(fehlerVon(mit({ waehrung: "JPY" as never })).waehrung);
  // Ohne deutsche Umsatzsteuer ist kein Kurs nötig, ein übrig gebliebener zählt nicht
  const franken = pruefeRechnung({ ...beispiele["franken-reverse"], kurs: "Rest" });
  assert.ok(franken.ok && franken.rechnung.kurs === "");

  const [e, u, c] = [basis, usd, beispiele["franken-reverse"]].map(alsZugferd);
  assert.deepEqual([e.totals.currency, e.totals.taxCurrency, e.payment?.meansCode], ["EUR", undefined, "58"]);
  assert.deepEqual([u.totals.currency, u.totals.taxCurrency, u.totals.taxTotalInTaxCurrency, u.payment?.meansCode], ["USD", "EUR", 735.84, "30"]);
  assert.deepEqual([c.totals.currency, c.totals.taxCurrency], ["CHF", undefined]);
});

test("IBAN-Prüfsumme", () => {
  assert.ok(ibanGueltig("DE89370400440532013000"));
  assert.ok(!ibanGueltig("DE89370400440532013001"));
  assert.ok(!ibanGueltig("DE8937040044053201300"));
  assert.ok(ibanGueltig("AT611904300234573201"));
  // Im Formular steht die IBAN so, wie sie getippt wurde
  for (const getippt of ["DE89370400440532013000", "DE89 3704 0044 0532 0130 00"]) assert.equal(ibanText(getippt), "DE89 3704 0044 0532 0130 00");
});

test("gesetzliche Hinweise", () => {
  const h = (n: string) => pflichthinweise(beispiele[n]).join(" ");
  assert.match(h("kleinunternehmer"), /§ 19 UStG/);
  assert.match(h("reverse"), /Steuerschuldnerschaft des Leistungsempfängers/);
  assert.match(h("privat-gemischt"), /zwei Jahre/);
  assert.equal(pflichthinweise(mit({ grundstueck: true })).length, 0, "Hinweis gilt nur für Privatkunden");
});

test("Mails: richtige Empfänger, kein fremdes HTML", () => {
  const boese = mit({ kunde: { ...basis.kunde, firma: '<img src=x onerror="a">', name: "<script>x</script>" } });
  const [k, f] = [kundenMail(boese), firmenMail(boese)];
  assert.equal(k.an, basis.kunde.email);
  assert.equal(f.an, basis.absender.email);
  for (const m of [k, f]) assert.doesNotMatch(m.html, /<script|<img/);
  assert.ok(k.html.includes(geld(berechne(basis).brutto, basis.waehrung)));
  const nummer = (telefon: string) => /tel:([^"]*)/.exec(kundenMail(mit({ absender: { ...basis.absender, telefon } })).html)?.[1];
  assert.deepEqual(["+49 (0)40 123456", "0049 (0) 40 123456".replace("(0) ", "(0)"), "040 123456-0", "(040) 123456"].map(nummer), ["+4940123456", "004940123456", "0401234560", "040123456"]);
});

test("Einstellungen dieses Projekts", () => {
  for (const [name, farbe] of Object.entries(FARBEN)) assert.match(farbe, /^#[0-9a-f]{6}$/i, `FARBEN.${name}`);
  for (const satz of STEUERSAETZE) assert.match(satz, /^[1-9]\d?$/, "Steuersatz als ganze Zahl von 1 bis 99");
  assert.ok(drivePfad(basis).length >= 1 && !/[{}]/.test(drivePfad(basis).join("")), `ABLAGE: ${ABLAGE}`);
  for (const m of [kundenMail(basis), firmenMail(basis)]) {
    assert.doesNotMatch(m.betreff + m.html.replace(/style="[^"]*"/g, ""), /\{\w+\}|undefined/, "unbekannter Platzhalter in MAILTEXTE");
    assert.ok(m.betreff.includes(basis.nummer), "Betreff ohne {nummer}");
  }
  assert.ok(Object.values(MAILTEXTE).every((t) => t.trim()));
  if (REGISTER) {
    assert.ok(REGISTER.length <= 160 && [...REGISTER].every((z) => DARSTELLBAR.test(z)), "REGISTER: höchstens 160 darstellbare Zeichen");
    // Der Demo-Hinweis steht in jeder Mail, auch wenn jemand einen anderen Absender einträgt
    const eigene = pruefeRechnung(beispiele["eigene-firma"]);
    assert.ok(eigene.ok && kundenMail(eigene.rechnung).html.includes(REGISTER.replace(/&/g, "&amp;").slice(0, 20)));
    assert.ok(kundenMail(mit({ absender: { ...basis.absender, name: "Fremde Firma" } })).html.includes(REGISTER.slice(0, 20)));
  }
  assert.doesNotMatch(JSON.stringify([FARBEN, MAILTEXTE, ABLAGE, beispiele["eigene-firma"]]), /__[A-Z]/, "Platzhalter nicht ersetzt");
});
