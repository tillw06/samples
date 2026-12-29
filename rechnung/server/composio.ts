/* Gmail und Google Drive über Composio. Die Google-Anmeldung liegt bei Composio, hier nur der API-Key. */
import { Composio } from "@composio/core";

export const GMAIL = "gmail";
export const DRIVE = "googledrive";

/** Alle verwendeten Tools mit unseren Parametern. `npm run google` vergleicht sie mit dem aktuellen Schema. */
export const TOOLS = {
  GMAIL_SEND_EMAIL: ["recipient_email", "subject", "body", "is_html", "include_signature", "attachment"],
  GOOGLEDRIVE_FIND_FOLDER: ["name_exact", "parent_folder_id"],
  GOOGLEDRIVE_CREATE_FOLDER: ["name", "parent_id"],
  GOOGLEDRIVE_UPLOAD_FILE: ["file_to_upload", "folder_to_upload_to"],
} as const;
export type ToolSlug = keyof typeof TOOLS;

/** Niemand weiß, ob die Aktion ausgeführt wurde (z. B. Verbindung abgebrochen). Nicht automatisch wiederholen. */
export class UnklarError extends Error {
  name = "UnklarError";
}

const pflichtwert = (name: string) => {
  const wert = process.env[name]?.trim();
  if (!wert) throw new Error(`${name} ist nicht gesetzt.`);
  return wert;
};
export const composioUserId = () => pflichtwert("COMPOSIO_USER_ID");

let client: Composio | undefined;
export const composio = () => (client ??= new Composio({ apiKey: pflichtwert("COMPOSIO_API_KEY"), allowTracking: false }));

export const sitzung = (toolkit: string) => composio().sessions.create(composioUserId(), { toolkits: [toolkit], manageConnections: false });

/** HTTP-Status eines Fehlers, auch wenn Composio ihn eingepackt hat */
export function httpStatus(err: unknown): number | undefined {
  let e = err as { status?: unknown; statusCode?: unknown; cause?: unknown } | undefined;
  for (let i = 0; e && i < 5; i++, e = e.cause as typeof e) {
    const s = e.status ?? e.statusCode;
    if (typeof s === "number") return s;
  }
  return undefined;
}

export type Ausfuehren = (tool: ToolSlug, args: Record<string, unknown>) => Promise<Record<string, unknown>>;

/** Führt Tools aus. Fehler nennen die Composio-Log-ID, damit man sie im Dashboard findet. */
export async function ausfuehrer(toolkit: string): Promise<Ausfuehren> {
  const s = await sitzung(toolkit);
  return async (tool, args) => {
    let r: Awaited<ReturnType<typeof s.execute>>;
    try {
      r = await s.execute(tool, args);
    } catch (err) {
      const status = httpStatus(err);
      const text = `${tool}: ${(err as Error)?.message ?? err}`;
      // 4xx = abgelehnt, also sicher nicht ausgeführt. Alles andere ist offen.
      if (status && status >= 400 && status < 500 && status !== 408) throw new Error(text);
      throw new UnklarError(text);
    }
    if (r.resultType === "completed") return (r.data ?? {}) as Record<string, unknown>;
    const text = `${tool} ${r.resultType}: ${r.error ?? "ohne Fehlermeldung"} · Composio-Log ${r.logId}`;
    throw /time[d -]*out|socket|econnreset/i.test(String(r.error)) ? new UnklarError(text) : new Error(text);
  };
}

/** Lädt ein PDF in den Composio-Speicher. Der s3key gilt nur für das angegebene Tool. */
export function pdfHochladen(bytes: Uint8Array, name: string, toolSlug: ToolSlug, toolkitSlug: string) {
  const file = new File([bytes as Uint8Array<ArrayBuffer>], name, { type: "application/pdf" });
  return composio().files.upload({ file, toolSlug, toolkitSlug });
}
