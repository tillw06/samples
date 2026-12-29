/* Demo-Regeln für alle Mails: Der eingetippte Empfänger wird nie angeschrieben.
   Jede Mail geht an DEMO_POSTFACH. Fehlt der Wert, wird nichts verschickt. */
export type MailInhalt = { an: string; betreff: string; html: string };

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function demoPostfach(): string {
  const wert = process.env.DEMO_POSTFACH?.trim() ?? "";
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(wert)) throw new Error("DEMO_POSTFACH fehlt oder ist keine einzelne E-Mail-Adresse. Es wird nichts verschickt.");
  return wert;
}

export function umleiten<T extends MailInhalt>(mail: T): T {
  const hinweis = `<div style="padding:12px 16px;background:#E9B44C;color:#1B1D24;font:14px/1.5 Arial,Helvetica,sans-serif;text-align:center;">Demo: wäre gegangen an <strong>${esc(mail.an)}</strong>. Absender und Inhalt sind erfunden.</div>`;
  return {
    ...mail,
    an: demoPostfach(),
    betreff: `[Demo] ${mail.betreff}`.replace(/\s+/g, " ").trim(),
    html: mail.html.replace(/<body[^>]*>/, (body) => body + hinweis),
  };
}

/** PROBELAUF=1 schreibt Mails und PDFs lokal in .probelauf/ statt zu senden. Online verboten, sonst verschwinden Sendungen unbemerkt. */
export function istProbelauf(): boolean {
  if (process.env.PROBELAUF !== "1") return false;
  if (process.env.VERCEL) throw new Error("PROBELAUF ist auf Vercel gesetzt. Bitte löschen.");
  return true;
}
