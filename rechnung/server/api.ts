import { createHash } from "node:crypto";
import { idempotencyKeys, tasks } from "@trigger.dev/sdk";
import { demoPostfach } from "../../server/demo";
import { pruefeHerkunft, pruefeLimit, pruefeSpam } from "../../server/schutz";
import type { Antwort } from "../lib/antwort";
import { pruefeRechnung } from "../lib/schema";
import type { rechnungVerarbeiten } from "../trigger/rechnung";

const antwort = (status: number, body: Antwort) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const nein = (a: { status: number; meldung: string }) => antwort(a.status, { ok: false, meldung: a.meldung });

const MAX_BYTES = 200_000;

export async function POST(request: Request) {
  const kopf = (name: string) => request.headers.get(name) ?? undefined;
  const fremd = pruefeHerkunft(kopf);
  if (fremd) return nein(fremd);

  const roh = await request.text();
  if (roh.length > MAX_BYTES) return nein({ status: 413, meldung: "Die Angaben sind zu umfangreich." });
  let body: { rechnung?: unknown; sitzung?: unknown; firma_url?: unknown; ausfuellzeitMs?: unknown } | null = null;
  try {
    body = JSON.parse(roh);
  } catch {
    // wird unten als ungültig beantwortet
  }
  if (!body || typeof body !== "object") return nein({ status: 400, meldung: "Ungültige Anfrage." });
  const spam = pruefeSpam(body);
  if (spam) return nein(spam);
  if (typeof body.sitzung !== "string" || !/^[\w-]{8,64}$/.test(body.sitzung)) return nein({ status: 400, meldung: "Ungültige Anfrage." });

  const geprueft = pruefeRechnung(body.rechnung);
  if (!geprueft.ok) return antwort(400, { ok: false, meldung: "Bitte die markierten Felder prüfen.", fehler: geprueft.fehler });

  try {
    demoPostfach();
    if (!process.env.TRIGGER_SECRET_KEY?.trim()) throw new Error("TRIGGER_SECRET_KEY fehlt");
    if (process.env.VERCEL && process.env.RECHNUNG_PROBELAUF) throw new Error("RECHNUNG_PROBELAUF ist auf Vercel gesetzt");
  } catch (err) {
    console.error("[rechnung] nicht eingerichtet:", (err as Error).message);
    return nein({ status: 503, meldung: "Der Versand dieser Demo ist noch nicht eingerichtet. Es wurde nichts verschickt." });
  }
  const limit = await pruefeLimit(kopf);
  if (limit) return nein(limit);

  try {
    const { rechnung } = geprueft;
    const schluessel = createHash("sha256").update(JSON.stringify([body.sitzung, rechnung])).digest("hex");
    const lauf = await tasks.trigger<typeof rechnungVerarbeiten>(
      "rechnung-verarbeiten",
      { rechnung, schluessel },
      // ttl: Startet der Task nicht bald, verfällt er, statt Stunden später überraschend zu senden
      { idempotencyKey: await idempotencyKeys.create(schluessel, { scope: "global" }), ttl: "10m" }
    );
    return antwort(200, { ok: true, runId: lauf.id, token: lauf.publicAccessToken });
  } catch (err) {
    console.error("[rechnung] Start fehlgeschlagen:", (err as Error)?.message ?? err);
    return nein({ status: 502, meldung: "Trigger.dev hat nicht geantwortet. Bitte senden Sie noch einmal. Dieselbe Rechnung geht dabei nicht doppelt raus." });
  }
}
