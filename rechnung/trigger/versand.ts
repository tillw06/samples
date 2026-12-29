/* Die drei Schritte nach außen. Jeder ist ein eigener Task mit eigenem Schlüssel,
   damit ein zweiter Versuch nur nachholt, was noch fehlt. */
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AbortTaskRunError, logger, queue, task } from "@trigger.dev/sdk";
import { UnklarError } from "../server/composio";
import { umleiten } from "../../server/demo";
import { inDriveAblegen } from "../server/drive";
import { mailSenden, type Mail } from "../server/gmail";
import { UNKLAR } from "./status";

type Datei = { name: string; base64: string };
const bytes = (d: Datei) => new Uint8Array(Buffer.from(d.base64, "base64"));

const google = queue({ name: "google", concurrencyLimit: 2 });
const retry = { maxAttempts: 3, factor: 2, minTimeoutInMs: 3_000, maxTimeoutInMs: 30_000, randomize: true };

/** Probelauf: Dateien landen im Temp-Ordner. Nur in der Entwicklungsumgebung erlaubt. */
async function probelauf(umgebung: string, name: string, inhalt: string | Uint8Array): Promise<boolean> {
  if (process.env.RECHNUNG_PROBELAUF !== "1") return false;
  if (umgebung !== "DEVELOPMENT") throw new AbortTaskRunError("RECHNUNG_PROBELAUF ist online gesetzt. Bitte löschen, sonst verschwinden echte Rechnungen.");
  const ordner = join(tmpdir(), "rechnungen-probelauf");
  await mkdir(ordner, { recursive: true });
  await writeFile(join(ordner, name), inhalt);
  logger.info(`Probelauf, nichts verschickt: ${join(ordner, name)}`);
  return true;
}

/** Bei unklarem Ausgang nicht wiederholen, sonst geht dieselbe Mail womöglich zweimal raus. */
async function einmal(aktion: () => Promise<void>) {
  try {
    await aktion();
  } catch (err) {
    if (err instanceof UnklarError) throw new AbortTaskRunError(`${UNKLAR}: ${err.message}`);
    throw err;
  }
}

export const gmailSenden = task({
  id: "gmail-senden",
  queue: google,
  retry,
  maxDuration: 120,
  run: async ({ mail, pdf }: { mail: Mail; pdf: Datei }, { ctx }) => {
    if (await probelauf(ctx.environment.type, `${mail.betreff.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 80)}.html`, umleiten(mail).html)) return;
    await einmal(() => mailSenden(mail, { name: pdf.name, bytes: bytes(pdf) }));
  },
});

export const driveAblegen = task({
  id: "drive-ablegen",
  queue: google,
  retry,
  maxDuration: 120,
  run: async ({ pfad, pdf }: { pfad: string[]; pdf: Datei }, { ctx }) => {
    if (await probelauf(ctx.environment.type, pdf.name, bytes(pdf))) return;
    await einmal(() => inDriveAblegen(pfad, { name: pdf.name, bytes: bytes(pdf) }));
  },
});
