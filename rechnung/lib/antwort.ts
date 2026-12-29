/* Was /api/rechnung dem Formular antwortet. */
import type { Fehler } from "./schema";

type Abgelehnt = { ok: false; meldung: string; fehler?: Fehler };
export type Antwort = { ok: true; runId: string; token: string } | Abgelehnt;
