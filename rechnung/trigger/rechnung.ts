import { AbortTaskRunError, idempotencyKeys, logger, metadata, schemaTask } from "@trigger.dev/sdk";
import { pruefeRechnung, type Rechnung } from "../lib/schema";
import { firmenMail, kundenMail } from "../server/emails";
import { driveName, drivePfad, pdfName, rechnungErstellen } from "../server/pdf";
import { ANFANG, type Schritt, type Stand } from "./status";
import { driveAblegen, gmailSenden } from "./versand";

type Auftrag = {
  rechnung: Rechnung;
  /** Prüfsumme des Inhalts. Gleiche Rechnung = gleicher Schlüssel = kein doppelter Versand. */
  schluessel: string;
};

/**
 * PDF erstellen → Mail an den Kunden → Kopie ans Unternehmen → Ablage in Google Drive.
 * Schlägt ein Schritt fehl, endet der Lauf mit einem Fehler. Ein neuer Lauf mit derselben
 * Rechnung überspringt dann alles, was schon geklappt hat.
 */
export const rechnungVerarbeiten = schemaTask({
  id: "rechnung-verarbeiten",
  schema: (daten: unknown): Auftrag => {
    const { rechnung, schluessel } = (daten ?? {}) as Partial<Auftrag>;
    const p = pruefeRechnung(rechnung);
    if (!p.ok || !schluessel) throw new Error(`Ungültiger Auftrag: ${p.ok ? "schluessel fehlt" : Object.keys(p.fehler).join(", ")}`);
    return { rechnung: p.rechnung, schluessel };
  },
  maxDuration: 300,
  retry: { maxAttempts: 2 },
  run: async ({ rechnung, schluessel }) => {
    const fortschritt = { ...ANFANG };
    const melde = async (schritt: Schritt, stand: Stand) => {
      fortschritt[schritt] = stand;
      metadata.set("fortschritt", { ...fortschritt });
      await metadata.flush();
    };
    const key = (schritt: Schritt) => idempotencyKeys.create([schluessel, schritt], { scope: "global" });
    // Beim Überschreiten der Höchstdauer ist ebenso offen, ob die Mail noch rausging
    const ergebnis = async (schritt: Schritt, r: { ok: true } | { ok: false; error: unknown }) => {
      const text = r.ok ? "" : String((r.error as Error)?.message ?? r.error);
      if (!r.ok) logger.error(`Schritt „${schritt}“ fehlgeschlagen`, { fehler: text });
      await melde(schritt, r.ok ? "fertig" : /UNKLAR|maxDuration|maximum compute/.test(text) ? "unklar" : "fehler");
      return r.ok;
    };

    await melde("pdf", "laeuft");
    let base64: string;
    try {
      base64 = Buffer.from(await rechnungErstellen(rechnung)).toString("base64");
    } catch (err) {
      await melde("pdf", "fehler");
      throw err;
    }
    await melde("pdf", "fertig");

    await melde("kunde", "laeuft");
    const pdf = { name: pdfName(rechnung), base64 };
    const kunde = await gmailSenden.triggerAndWait({ mail: kundenMail(rechnung), pdf }, { idempotencyKey: await key("kunde") });
    // Ohne Mail an den Kunden gibt es keine Kopie und keine Ablage
    if (!(await ergebnis("kunde", kunde)))
      throw new AbortTaskRunError(fortschritt.kunde === "unklar" ? "Unklar, ob die Mail an den Kunden rausging. Bitte im Gesendet-Ordner nachsehen." : "Die Mail an den Kunden ging nicht raus.");

    await melde("firma", "laeuft");
    const firma = await ergebnis("firma", await gmailSenden.triggerAndWait({ mail: firmenMail(rechnung), pdf }, { idempotencyKey: await key("firma") }));

    await melde("drive", "laeuft");
    const drive = await ergebnis(
      "drive",
      await driveAblegen.triggerAndWait({ pfad: drivePfad(rechnung), pdf: { name: driveName(rechnung), base64 } }, { idempotencyKey: await key("drive") })
    );

    if (!firma || !drive) throw new AbortTaskRunError("Die Rechnung ist beim Kunden, aber nicht alle weiteren Schritte haben geklappt.");
    return { fertig: true };
  },
});
