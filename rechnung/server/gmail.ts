import { umleiten } from "../../server/demo";
import { GMAIL, ausfuehrer, pdfHochladen } from "./composio";

export type Mail = { an: string; betreff: string; html: string };
export type PdfDatei = { name: string; bytes: Uint8Array };

/** Mail mit PDF-Anhang über das verbundene Gmail-Konto. umleiten() ersetzt den Empfänger immer durch DEMO_POSTFACH. */
export async function mailSenden(mail: Mail, pdf: PdfDatei): Promise<void> {
  const { an, betreff, html } = umleiten(mail);
  const [ausfuehren, attachment] = await Promise.all([ausfuehrer(GMAIL), pdfHochladen(pdf.bytes, pdf.name, "GMAIL_SEND_EMAIL", GMAIL)]);
  await ausfuehren("GMAIL_SEND_EMAIL", {
    recipient_email: an,
    // Zeilenumbrüche dürfen nicht in die Kopfzeilen
    subject: betreff.replace(/\s+/g, " ").trim(),
    body: html,
    is_html: true,
    include_signature: false,
    attachment,
  });
}
