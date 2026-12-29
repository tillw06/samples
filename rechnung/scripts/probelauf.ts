/* Erzeugt PDF und Mails aus den Beispielen als Dateien in .probelauf/. Verschickt nichts und braucht keine Keys.
   „eigene-firma“ nutzt die Daten aus server/firma.ts, alle anderen eine erfundene Firma.
   Start: npm run rechnung:probelauf */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { berechne, geld } from "../lib/berechnung";
import { pruefeRechnung } from "../lib/schema";
import { umleiten } from "../../server/demo";
import { firmenMail, kundenMail } from "../server/emails";
import { driveName, drivePfad, rechnungErstellen } from "../server/pdf";
import { beispiele, erfundenInEigenerFirma } from "../tests/beispiele";

process.env.DEMO_POSTFACH ||= "testpostfach@example.com";

async function start() {
  const ordner = join(process.cwd(), ".probelauf");
  await mkdir(ordner, { recursive: true });
  await Promise.all(
    Object.entries(beispiele).map(async ([name, roh]) => {
      const p = pruefeRechnung(roh);
      if (!p.ok) throw new Error(`${name}: ${JSON.stringify(p.fehler)}`);
      const r = p.rechnung;
      const pdf = await rechnungErstellen(r);
      await writeFile(join(ordner, `${name}.pdf`), pdf);
      const mails = [["kunde", kundenMail(r)], ["firma", firmenMail(r)]] as const;
      for (const [art, mail] of mails) await writeFile(join(ordner, `${name}.mail-${art}.html`), umleiten(mail).html);
      const s = berechne(r);
      const betrag = (cent: number) => geld(cent, r.waehrung);
      console.log(
        [
          `✓ ${name}.pdf (${Math.round(pdf.byteLength / 1024)} KB)`,
          `Netto ${betrag(s.netto)} + USt. ${betrag(s.steuer)} = ${betrag(s.brutto)}`,
          ...mails.map(([, m]) => `Mail an ${m.an}: ${m.betreff}`),
          `Drive: ${[...drivePfad(r), driveName(r)].join("/")}`,
        ].join("\n    ")
      );
    })
  );
  if (erfundenInEigenerFirma.length) console.log(`\nIn server/firma.ts leer, in „eigene-firma“ durch erfundene Werte ersetzt: ${erfundenInEigenerFirma.join(", ")}`);
  console.log(`\nDateien: ${ordner}`);
}

start().catch((err) => {
  console.error(`✗ ${(err as Error)?.message ?? err}`);
  process.exit(1);
});
