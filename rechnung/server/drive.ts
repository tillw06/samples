import { DRIVE, ausfuehrer, pdfHochladen, type Ausfuehren } from "./composio";
import type { PdfDatei } from "./gmail";

const ORDNER_TYP = "application/vnd.google-apps.folder";
/** Grenze von GOOGLEDRIVE_UPLOAD_FILE */
const MAX_BYTES = 5 * 1024 * 1024;

/** Ordner suchen, sonst anlegen. */
async function ordnerId(ausfuehren: Ausfuehren, name: string, eltern?: string): Promise<string> {
  const { files } = await ausfuehren("GOOGLEDRIVE_FIND_FOLDER", { name_exact: name, ...(eltern ? { parent_folder_id: eltern } : {}) });
  const treffer = (Array.isArray(files) ? files : []).find((f) => f?.id && f.name === name && !f.trashed && (!f.mimeType || f.mimeType === ORDNER_TYP));
  if (treffer) return treffer.id;
  const neu = await ausfuehren("GOOGLEDRIVE_CREATE_FOLDER", { name, ...(eltern ? { parent_id: eltern } : {}) });
  // Eine ungültige ID würde Drive ohne Fehler ins Hauptverzeichnis legen
  if (typeof neu.id !== "string" || !neu.id) throw new Error(`Drive-Ordner „${name}“ konnte nicht angelegt werden.`);
  return neu.id;
}

export async function inDriveAblegen(pfad: string[], pdf: PdfDatei): Promise<void> {
  if (pdf.bytes.byteLength > MAX_BYTES) throw new Error("Das PDF ist größer als 5 MB und passt nicht durch den Drive-Upload.");
  const ausfuehren = await ausfuehrer(DRIVE);
  let ordner: string | undefined;
  for (const name of pfad) ordner = await ordnerId(ausfuehren, name, ordner);
  if (!ordner) throw new Error("Kein Drive-Ordner angegeben.");
  const datei = await pdfHochladen(pdf.bytes, pdf.name, "GOOGLEDRIVE_UPLOAD_FILE", DRIVE);
  await ausfuehren("GOOGLEDRIVE_UPLOAD_FILE", { file_to_upload: datei, folder_to_upload_to: ordner });
}
