/* Gemeinsamer Schutz für /api/bewerbung, /api/kontakt und /api/rechnung. */
import { createHmac } from "node:crypto";

export const MIN_AUSFUELLZEIT_MS = 3_000;
export const JE_IP = 5;
const FENSTER_S = 10 * 60;
export const JE_TAG = 50;

type Kopf = (name: string) => string | undefined;
export type Ablehnung = { status: number; meldung: string };

/** Herkunft: Browser schicken bei POST immer Origin mit. Fremde Seiten und einfache Skripte fallen hier heraus. */
export function pruefeHerkunft(kopf: Kopf): Ablehnung | null {
  try {
    const host = kopf("x-forwarded-host") || kopf("host");
    if (host && new URL(kopf("origin") ?? "").host === host) return null;
  } catch {
    // ungültige oder fehlende Origin
  }
  return { status: 403, meldung: "Diese Anfrage kam nicht von der Demo-Seite." };
}

/** Verstecktes Feld und Mindestzeit. Anders als üblich sagt die Antwort ehrlich, dass nichts verschickt wurde. */
export function pruefeSpam(body: { firma_url?: unknown; ausfuellzeitMs?: unknown }): Ablehnung | null {
  if (body.firma_url) return { status: 400, meldung: "Die Anfrage sieht nach Spam aus und wurde nicht verschickt." };
  if (typeof body.ausfuellzeitMs !== "number" || !(body.ausfuellzeitMs >= MIN_AUSFUELLZEIT_MS)) return { status: 400, meldung: "Das ging sehr schnell. Bitte warten Sie einen Moment und senden Sie noch einmal." };
  return null;
}

/* Zähler: online in Upstash Redis, damit alle Server-Instanzen dieselbe Zahl sehen. Lokal im Speicher. */
const speicher = new Map<string, { n: number; bis: number }>();

async function erhoehe(schluessel: string, sekunden: number): Promise<number> {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    const res = await fetch(`${url.replace(/\/$/, "")}/multi-exec`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", schluessel], ["EXPIRE", schluessel, String(sekunden), "NX"]]),
      signal: AbortSignal.timeout(4_000),
    });
    const daten = (await res.json()) as { result?: unknown }[];
    const n = Array.isArray(daten) ? daten[0]?.result : undefined;
    if (!res.ok || typeof n !== "number") throw new Error(`Upstash antwortet mit ${res.status}`);
    return n;
  }
  if (process.env.VERCEL) throw new Error("UPSTASH_REDIS_REST_URL oder UPSTASH_REDIS_REST_TOKEN fehlt");
  const jetzt = Date.now();
  const alt = speicher.get(schluessel);
  const neu = alt && alt.bis > jetzt ? { ...alt, n: alt.n + 1 } : { n: 1, bis: jetzt + sekunden * 1000 };
  speicher.set(schluessel, neu);
  return neu.n;
}

/** Erst nach allen anderen Prüfungen aufrufen: Jeder Aufruf zählt als Sendung. */
export async function pruefeLimit(kopf: Kopf): Promise<Ablehnung | null> {
  // Vercel setzt x-forwarded-for selbst, Besucher können den Wert dort nicht fälschen
  const ip = kopf("x-forwarded-for")?.split(",")[0].trim() || "lokal";
  const geheim = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "lokal";
  const kennung = createHmac("sha256", geheim).update(ip).digest("hex").slice(0, 32);
  try {
    if ((await erhoehe(`demo:ip:${kennung}`, FENSTER_S)) > JE_IP) return { status: 429, meldung: "Das waren mehrere Sendungen in kurzer Zeit. Bitte in 10 Minuten noch einmal versuchen." };
    if ((await erhoehe(`demo:tag:${new Date().toISOString().slice(0, 10)}`, 2 * 86_400)) > JE_TAG) return { status: 429, meldung: "Das Tageslimit dieser Demo ist erreicht. Morgen geht es wieder." };
    return null;
  } catch (err) {
    console.error("[schutz] Zähler nicht erreichbar, es wird nichts verschickt:", (err as Error)?.message ?? err);
    return { status: 503, meldung: "Der Versand ist gerade nicht verfügbar. Es wurde nichts verschickt." };
  }
}
