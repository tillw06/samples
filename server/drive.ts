import { composio, composioUserId, dateiHochladen } from "./composio";

export const DRIVE_TOOLKIT = "googledrive";
export const DRIVE_HAUPTORDNER = "Lohbrück Demo";
const ORDNER_TYP = "application/vnd.google-apps.folder";
const UPLOAD_TOOL = "GOOGLEDRIVE_UPLOAD_FILE";
const ZEITLIMIT_MS = 25_000;

export type DriveDatei = { bytes: Uint8Array; name: string; type: string };
type Ausfuehren = (tool: string, args: Record<string, unknown>) => Promise<Record<string, unknown>>;

async function driveSession(): Promise<Ausfuehren> {
  const session = await composio().sessions.create(composioUserId(), { toolkits: [DRIVE_TOOLKIT], manageConnections: false });
  return async (tool, args) => {
    const r = await session.execute(tool, args);
    if (r.resultType !== "completed") throw new Error(`${tool} ${r.resultType}: ${r.error ?? "ohne Fehlermeldung"} · Composio-Log ${r.logId}`);
    return (r.data ?? {}) as Record<string, unknown>;
  };
}

/** Ordner-ID suchen; fehlt der Ordner, wird er angelegt. */
async function ordnerId(ausfuehren: Ausfuehren, name: string, parent?: string): Promise<string> {
  const { files } = await ausfuehren("GOOGLEDRIVE_FIND_FOLDER", { name_exact: name, ...(parent ? { parent_folder_id: parent } : {}) });
  const treffer = (Array.isArray(files) ? files : []).find((f) => f?.id && f.name === name && !f.trashed && (!f.mimeType || f.mimeType === ORDNER_TYP));
  if (treffer) return treffer.id;
  const neu = await ausfuehren("GOOGLEDRIVE_CREATE_FOLDER", { name, ...(parent ? { parent_id: parent } : {}) });
  // Ohne gültige ID würde Drive die Datei kommentarlos im Hauptverzeichnis ablegen
  if (typeof neu.id !== "string" || !neu.id) throw new Error(`Drive-Ordner „${name}“ konnte nicht angelegt werden.`);
  return neu.id;
}

const sauber = (s: string) => s.replace(/\(m\/w\/d\)/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60);

/** z. B. „2026-12-21_Brandt_Mika_Maurer.pdf“ */
export function driveDateiname(eingang: Date, ...teile: string[]) {
  const datum = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(eingang);
  return `${[datum, ...teile.map(sauber)].filter(Boolean).join("_")}.pdf`;
}

async function ablegen(pfad: string[], dateien: DriveDatei[]) {
  const ausfuehren = await driveSession();
  let ordner: string | undefined;
  for (const name of [DRIVE_HAUPTORDNER, ...pfad]) ordner = await ordnerId(ausfuehren, name, ordner);
  for (const d of dateien) {
    const datei = await dateiHochladen(d.bytes, d.name, d.type, { toolSlug: UPLOAD_TOOL, toolkitSlug: DRIVE_TOOLKIT });
    await ausfuehren(UPLOAD_TOOL, { file_to_upload: datei, folder_to_upload_to: ordner });
  }
}

/** Legt Dateien unter „Lohbrück Demo/<pfad>“ ab; bricht nach 25 s ab. */
export async function inDriveAblegen(pfad: string[], dateien: DriveDatei[]) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Zeitüberschreitung")), ZEITLIMIT_MS);
  });
  try {
    await Promise.race([ablegen(pfad, dateien), limit]);
  } finally {
    clearTimeout(timer);
  }
}
