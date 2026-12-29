/* Upstash Redis, nur auf dem Server. Zählt die Sendungen für das Anfragelimit (server/schutz.ts). */
import { Redis } from "@upstash/redis";

/** null, wenn keine Zugangsdaten gesetzt sind. Über Vercel Storage heißen sie KV_REST_API_*. */
export function redis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  // Keine Wiederholungen: Sonst zählt eine Sendung doppelt, und bei einem Ausfall wartet der Besucher zu lange
  return new Redis({ url, token, retry: false, enableTelemetry: false, signal: () => AbortSignal.timeout(4_000) });
}
