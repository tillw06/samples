/* Erzeugt PDFs und Mails aus erfundenen Bewerbungen und einer Anfrage in .probelauf/. Verschickt nichts und braucht keine Schlüssel.
   Start: npm run probelauf */
process.env.PROBELAUF = "1";
process.env.DEMO_POSTFACH ||= "testpostfach@example.com";
const { bewerbungen, kontakt } = await import("../tests/beispiele");
const { bewerbungSenden } = await import("../api/_lib/bewerbung-senden.mjs" as string);
const { kontaktSenden } = await import("../api/_lib/kontakt-senden.mjs" as string);
const { bewerbungSchema } = await import("../shared/bewerbung-schema.js");
const { kontaktSchema } = await import("../shared/kontakt-schema.js");

await Promise.all([...Object.values(await bewerbungen()).map((b) => bewerbungSenden(bewerbungSchema.parse(b))), kontaktSenden(kontaktSchema.parse(await kontakt()))]);

export {};
