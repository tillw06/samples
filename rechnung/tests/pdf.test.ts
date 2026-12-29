import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { extractXml } from "@stackforge-eu/factur-x";
import * as fontkit from "fontkit";
import { PDFArray, PDFDocument, PDFRawStream, decodePDFRawStream, type PDFPageLeaf } from "pdf-lib";
import { DARSTELLBAR, pruefeRechnung } from "../lib/schema";
import { berechne } from "../lib/berechnung";
import { pdfName, rechnungErstellen } from "../server/pdf";
import { beispiele } from "./beispiele";

const gueltig = (name: string) => {
  const p = pruefeRechnung(beispiele[name]);
  assert.ok(p.ok);
  return p.rechnung;
};

/** Lage aller Texte auf der Seite in pt von links oben. react-pdf verschiebt nur, Drehungen kommen nicht vor. */
function textLagen(doc: PDFDocument, seite: PDFPageLeaf) {
  const c = seite.Contents();
  const strom = c instanceof PDFArray ? doc.context.lookup(c.get(0)) : c;
  assert.ok(strom instanceof PDFRawStream);
  const code = Buffer.from(decodePDFRawStream(strom).decode()).toString("latin1");
  const texte: { x: number; y: number; groesse: number }[] = [];
  const stapel: [number, number, number][] = [];
  let [x, y, s] = [0, 0, 1];
  let [tx, ty, groesse] = [0, 0, 0];
  for (const zeile of code.split("\n")) {
    const m = /^1 0 0 (-?1) (-?[\d.]+) (-?[\d.]+) (cm|Tm)$/.exec(zeile);
    if (zeile === "q") stapel.push([x, y, s]);
    else if (zeile === "Q") [x, y, s] = stapel.pop()!;
    else if (m?.[4] === "cm") [x, y, s] = [x + Number(m[2]), y + s * Number(m[3]), s * Number(m[1])];
    else if (m) [tx, ty] = [x + Number(m[2]), y + s * Number(m[3])];
    else if (/ Tf$/.test(zeile)) groesse = Number(zeile.split(" ")[1]);
    else if (/T[jJ]$/.test(zeile)) texte.push({ x: tx, y: 841.89 - ty, groesse });
  }
  return texte;
}

for (const name of Object.keys(beispiele)) {
  test(`PDF ${name}: alles sichtbar, Inhalt und Fuß getrennt, E-Rechnung passt`, async () => {
    const r = gueltig(name);
    const pdf = await rechnungErstellen(r);
    const doc = await PDFDocument.load(pdf);
    for (const [i, seite] of doc.getPages().entries()) {
      const texte = textLagen(doc, seite.node);
      assert.ok(texte.length > 5);
      // Einmal lag der Fuß mit Steuernummer und Seitenzahl unsichtbar bei y = -3730
      for (const t of texte) assert.ok(t.x > 40 && t.x < 556 && t.y > 30 && t.y < 830, `Seite ${i + 1}: Text bei ${t.x}/${t.y}`);
      // Der Fuß ist als Einziges 7 pt groß und steht unten. Darüber muss der Inhalt aufhören.
      const fuss = texte.filter((t) => t.groesse === 7 && t.y > 700);
      assert.ok(fuss.length >= 7, `Seite ${i + 1}: Fußzeile fehlt`);
      const oben = Math.min(...fuss.map((t) => t.y)) - 10;
      for (const t of texte) if (t.groesse > 7) assert.ok(t.y < oben, `Seite ${i + 1}: Inhalt bei y=${t.y} ragt in den Fuß ab ${oben}`);
    }
    const { xml } = await extractXml(pdf);
    assert.ok(xml.includes(`<ram:ID>${r.nummer}</ram:ID>`));
    assert.ok(xml.includes(r.absender.iban));

    // Summen aus der fertigen Datei nachrechnen, unabhängig von berechne(): in ganzen Cent aus dem Text der E-Rechnung
    const cent = (t: string) => BigInt(t.replace(/^(\d+)(?:\.(\d{1,2}))?$/, (_, g: string, n = "") => g + n.padEnd(2, "0")));
    const alle = (feld: string, text = xml) => [...text.matchAll(new RegExp(`<ram:${feld}(?: [^>]*)?>([^<]+)<`, "g"))].map((m) => m[1]);
    const summe = (n: bigint[]) => n.reduce((a, b) => a + b, 0n);
    const kopf = xml.slice(xml.indexOf("<ram:ApplicableHeaderTradeSettlement>"));
    const zeilen = xml.slice(0, xml.indexOf("<ram:ApplicableHeaderTradeAgreement>"));
    const netto = summe(alle("LineTotalAmount", zeilen).map(cent));
    const steuern = [...kopf.matchAll(/<ram:ApplicableTradeTax>([\s\S]*?)<\/ram:ApplicableTradeTax>/g)].map(([, t]) => ({ basis: cent(alle("BasisAmount", t)[0]), satz: BigInt(Math.round(Number(alle("RateApplicablePercent", t)[0]))), betrag: cent(alle("CalculatedAmount", t)[0]) }));
    assert.equal(alle("LineTotalAmount", zeilen).length, r.positionen.length);
    assert.equal(summe(steuern.map((s) => s.basis)), netto);
    for (const s of steuern) assert.equal(s.betrag, (s.basis * s.satz + 50n) / 100n, "Steuer kaufmännisch gerundet");
    const brutto = netto + summe(steuern.map((s) => s.betrag));
    assert.equal(cent(alle("GrandTotalAmount", kopf)[0]), brutto);
    const bezahlt = summe(r.abschlaege.map((x) => cent(x.betrag.replace(/\./g, "").replace(",", "."))));
    assert.equal(cent(alle("TotalPrepaidAmount", kopf)[0] ?? "0"), bezahlt);
    assert.equal(cent(alle("DuePayableAmount", kopf)[0]), brutto - bezahlt);
    // Jeder Abschlag steht einzeln im Freitext (BT-22)
    for (const x of r.abschlaege) assert.ok(xml.includes(`Abschlagsrechnung ${x.nummer} vom `), x.nummer);
    assert.equal(/<rsm:ExchangedDocument>[\s\S]*?<ram:TypeCode>(\d+)</.exec(xml)?.[1], r.art === "abschlag" ? "326" : "380");
    assert.equal(BigInt(berechne(r).brutto), brutto);
  });
}

test("Schrift kennt jedes erlaubte Zeichen", () => {
  const erlaubt = Array.from({ length: 0xffff - 0x20 }, (_, i) => String.fromCharCode(i + 0x20)).filter((z) => DARSTELLBAR.test(z));
  assert.ok(erlaubt.length > 250);
  for (const datei of ["400", "600"]) {
    const schriften = ["InstrumentSans", "NotoSans"].map((s) => fontkit.create(readFileSync(`assets/fonts/${s}-${datei}.ttf`)) as unknown as { hasGlyphForCodePoint(c: number): boolean });
    const fehlt = erlaubt.filter((z) => !schriften.some((s) => s.hasGlyphForCodePoint(z.codePointAt(0)!)));
    assert.deepEqual(fehlt, [], datei);
  }
});

test("Dateiname ohne Sonderzeichen", () => {
  assert.equal(pdfName(gueltig("privat-gemischt")), "Rechnung_RE-2026-43_Ayse-Yilmaz-Schaefer.pdf");
  assert.equal(pdfName(gueltig("kleinunternehmer")), "Rechnung_2026-0044_Zoe-Lukasiewicz.pdf");
});
