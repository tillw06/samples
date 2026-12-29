import { Composio } from "@composio/core";
import { umleiten, type MailInhalt } from "./demo";

export const GMAIL_TOOLKIT = "gmail";
export const GMAIL_SEND_TOOL = "GMAIL_SEND_EMAIL";

export type ComposioDatei = { name: string; mimetype: string; s3key: string };

const pflichtwert = (name: string) => {
  const wert = process.env[name]?.trim();
  if (!wert) throw new Error(`${name} ist nicht gesetzt.`);
  return wert;
};
/** Composio-Nutzer, unter dem das Google-Testkonto verbunden ist */
export const composioUserId = () => pflichtwert("COMPOSIO_USER_ID");

let client: Composio | undefined;
export const composio = () => (client ??= new Composio({ apiKey: pflichtwert("COMPOSIO_API_KEY"), allowTracking: false }));

/** Lädt eine Datei in den Composio-Speicher, damit sie als Gmail-Anhang oder Drive-Upload dienen kann. */
export async function dateiHochladen(
  bytes: Uint8Array,
  dateiname: string,
  mimetype = "application/pdf",
  ziel = { toolSlug: GMAIL_SEND_TOOL, toolkitSlug: GMAIL_TOOLKIT }
): Promise<ComposioDatei> {
  const file = new File([bytes as Uint8Array<ArrayBuffer>], dateiname, { type: mimetype });
  return composio().files.upload({ file, ...ziel });
}

/** Mail über das verbundene Gmail-Konto. umleiten() ersetzt den Empfänger immer durch DEMO_POSTFACH. */
export async function gmailSenden(mail: MailInhalt, anhaenge: ComposioDatei[]) {
  const { an, betreff, html } = umleiten(mail);
  const session = await composio().sessions.create(composioUserId(), { toolkits: [GMAIL_TOOLKIT], manageConnections: false });
  const args = {
    recipient_email: an,
    subject: betreff,
    body: html,
    is_html: true,
    ...(anhaenge.length ? { attachment: anhaenge.length === 1 ? anhaenge[0] : anhaenge } : {}),
  };

  let letzterFehler = "";
  for (let versuch = 1; versuch <= 2; versuch++) {
    const result = await session.execute(GMAIL_SEND_TOOL, args);
    if (result.resultType === "completed") return;
    letzterFehler = `${result.resultType}: ${result.error ?? "ohne Fehlermeldung"} · Composio-Log ${result.logId}`;
    // "blocked" (z. B. fehlende Verbindung) wird durch Wiederholen nicht besser
    if (result.resultType === "blocked") break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`Gmail-Versand fehlgeschlagen (${letzterFehler})`);
}
