/* Annahme eines Formulars: Herkunft, Spam, Prüfung, Limit, Versand. Für /api/bewerbung und /api/kontakt gleich. */
import type { IncomingMessage } from "node:http";
import type { z } from "zod";
import { demoPostfach, istProbelauf } from "./demo";
import { pruefeHerkunft, pruefeLimit, pruefeSpam } from "./schutz";
import type { Ergebnis } from "./versand";

type Anfrage = IncomingMessage & { body?: unknown };
type Antwort = { status: (code: number) => { json: (daten: unknown) => void }; setHeader: (name: string, wert: string) => void };

/** Vercel nimmt höchstens 4,5 MB an. 2 MB Unterlagen werden als Base64 etwa 2,7 MB groß. */
const MAX_ZEICHEN = 3_200_000;

export function annehmen<S extends z.ZodType>(name: string, schema: S, senden: (daten: z.output<S>) => Promise<Ergebnis>) {
  return async (req: Anfrage, res: Antwort) => {
    const nein = (status: number, error: string, mehr = {}) => res.status(status).json({ ok: false, error, ...mehr });
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return nein(405, "Methode nicht erlaubt.");
    }
    const kopf = (n: string) => [req.headers[n]].flat()[0];
    const fremd = pruefeHerkunft(kopf);
    if (fremd) return nein(fremd.status, fremd.meldung);
    if (Number(kopf("content-length") ?? 0) > MAX_ZEICHEN) return nein(413, "Die Unterlagen sind zusammen zu groß.");

    let body: unknown;
    try {
      body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; // Vercel wirft hier selbst, wenn kein gültiges JSON ankommt
    } catch {
      // wird gleich als ungültig beantwortet
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return nein(400, "Ungültige Anfrage.");
    const spam = pruefeSpam(body);
    if (spam) return nein(spam.status, spam.meldung);

    const { firma_url: _f, ausfuellzeitMs: _a, ...daten } = body as Record<string, unknown>;
    const geprueft = schema.safeParse(daten);
    if (!geprueft.success) {
      const fields = geprueft.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
      return nein(400, `Bitte prüfen Sie Ihre Angaben: ${fields[0]?.message ?? "ungültig"}`, { fields });
    }

    try {
      demoPostfach();
      if (!istProbelauf() && !(process.env.COMPOSIO_API_KEY && process.env.COMPOSIO_USER_ID)) throw new Error("COMPOSIO_API_KEY oder COMPOSIO_USER_ID fehlt");
    } catch (err) {
      console.error(`[${name}] nicht eingerichtet:`, (err as Error).message);
      return nein(503, "Der Versand dieser Demo ist noch nicht eingerichtet. Es wurde nichts verschickt.");
    }
    const limit = await pruefeLimit(kopf);
    if (limit) return nein(limit.status, limit.meldung);

    try {
      const ergebnis = await senden(geprueft.data);
      console.log(`[${name}] verschickt, Bestätigung: ${ergebnis.bestaetigung}, Drive: ${ergebnis.drive}`);
      return res.status(200).json({ ok: true, ...ergebnis });
    } catch (err) {
      console.error(`[${name}] Versand fehlgeschlagen:`, (err as Error)?.message ?? err);
      return nein(502, "Der Versand hat gerade nicht geklappt.");
    }
  };
}
