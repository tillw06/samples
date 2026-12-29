import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { bewerbungSchema } from "../shared/bewerbung-schema.js";
import { kontaktSchema } from "../shared/kontakt-schema.js";
import { umleiten } from "../server/demo";
import { bewerbungen, kontakt } from "./beispiele";

const alle = await bewerbungen();
for (const [art, b] of Object.entries(alle)) test(`Bewerbung ${art} ist gültig`, () => void bewerbungSchema.parse(b));
test("Kontakt ist gültig", async () => void kontaktSchema.parse(await kontakt()));

test("„Sonstiges“ braucht einen eigenen Text, sonst ist er verboten", () => {
  const b = alle.vollzeit;
  assert.ok(!bewerbungSchema.safeParse({ ...b, antworten: { ...b.antworten, quelle_eigen: "" } }).success);
  assert.ok(!bewerbungSchema.safeParse({ ...b, antworten: { ...b.antworten, quelle: "Website" } }).success);
});
test("Falsche Stelle, unbekanntes Feld, fremder Dateityp und fehlende Zustimmung fallen durch", async () => {
  const b = alle.ausbildung, k = await kontakt();
  assert.ok(!bewerbungSchema.safeParse({ ...b, position: "Tragwerksplanung (m/w/d)" }).success);
  assert.ok(!bewerbungSchema.safeParse({ ...b, antworten: { ...b.antworten, mehr: "x" } }).success);
  assert.ok(!bewerbungSchema.safeParse({ ...b, datenschutz: false }).success);
  assert.ok(!kontaktSchema.safeParse({ ...k, anliegenText: "" }).success);
  assert.ok(!kontaktSchema.safeParse({ ...k, anhaenge: [{ name: "a.html", type: "text/html", data: "AAAA" }] }).success);
  assert.ok(!kontaktSchema.safeParse({ ...k, anhaenge: [{ name: "a.pdf", type: "application/pdf", data: "A".repeat(2_900_000) }] }).success);
});

test("Mails gehen immer an DEMO_POSTFACH, ohne Wert gar nicht", () => {
  const mail = { an: '"><b>fremd@example.org', betreff: "Hallo\r\nBcc: x@example.org", html: "<html><body style='a'>Text</body></html>" };
  process.env.DEMO_POSTFACH = "test@example.com";
  const m = umleiten(mail);
  assert.equal(m.an, "test@example.com");
  assert.ok(!/[\r\n]/.test(m.betreff));
  assert.ok(m.html.includes("Demo: wäre gegangen an <strong>&quot;&gt;&lt;b&gt;fremd@example.org"));
  for (const schlecht of [undefined, "", "keine-adresse", "a@example.com,b@example.org"]) {
    if (schlecht === undefined) delete process.env.DEMO_POSTFACH;
    else process.env.DEMO_POSTFACH = schlecht;
    assert.throws(() => umleiten(mail), /DEMO_POSTFACH/);
  }
});

test("Kleine JPGs landen im PDF", async () => {
  process.env.PROBELAUF = "1";
  process.env.DEMO_POSTFACH = "test@example.com";
  const { kontaktSenden } = await import("../api/_lib/kontakt-senden.mjs" as string);
  const data = readFileSync("tests/bild.jpg").toString("base64");
  await kontaktSenden(kontaktSchema.parse({ ...(await kontakt()), name: "Jpg Test", anhaenge: [{ name: "Wand.jpg", type: "image/jpeg", data }] }));
  const mail = readdirSync(".probelauf").find((n) => n.endsWith("Anfrage_Jpg-Test.mail-firma.html"));
  assert.ok(mail);
  const html = readFileSync(`.probelauf/${mail}`, "utf8");
  assert.match(html, /2 Seiten/);
  assert.doesNotMatch(html, /nicht einbinden/);
});
