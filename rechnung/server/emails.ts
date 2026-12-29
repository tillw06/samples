/* Zwei Mails: Rechnung an den Kunden, Kopie ans Unternehmen. */
import { ARTEN, berechne, datumText, faelligAm, geld, kundenName } from "../lib/berechnung";
import { FARBEN, MAILTEXTE } from "../einstellungen";
import type { Rechnung } from "../lib/schema";
import { REGISTER } from "./firma";
import type { Mail } from "./gmail";

/** Alles aus dem Formular muss hier durch, sonst ließe sich fremdes HTML in die Mail schreiben. */
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
/** Setzt {nummer}, {kunde} usw. in einen Text aus einstellungen.ts ein */
const fuelle = (text: string, werte: Record<string, string>) => text.replace(/\{(\w+)\}/g, (ganz, name: string) => werte[name] ?? ganz);
const werte = (r: Rechnung) => ({
  art: ARTEN[r.art],
  nummer: r.nummer,
  firma: r.absender.name,
  kunde: kundenName(r),
  email: r.kunde.email,
  betrag: geld(berechne(r).offen, r.waehrung),
  faellig: datumText(faelligAm(r)),
});
/** Absätze aus einem Mailtext: erst den Text absichern, dann die ebenfalls abgesicherten Werte einsetzen */
const absaetze = (text: string, r: Rechnung) => {
  const sicher = Object.fromEntries(Object.entries(werte(r)).map(([k, v]) => [k, esc(v)]));
  return text.split(/\n\s*\n/).map((t) => absatz(fuelle(esc(t.trim()), { ...sicher, email: link(`mailto:${r.kunde.email}`, r.kunde.email) }).replace(/\n/g, "<br>"))).join("");
};
/** Wählbare Nummer: Bei „+49 (0)40 …“ fällt die Null in Klammern weg */
const anruf = (t: string) => t.replace(/^(\s*(?:\+|00)[^(]*)\(0\)/, "$1").replace(/[^\d+]/g, "");
const absatz = (html: string) => `<p style="margin:0 0 16px;">${html}</p>`;
const link = (href: string, text: string) => `<a href="${esc(href)}" style="color:${FARBEN.tinte};">${esc(text)}</a>`;

function rahmen(r: Rechnung, vorschau: string, inhalt: string) {
  const a = r.absender;
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ARTEN[r.art]} ${esc(r.nummer)}</title></head>
<body style="margin:0;padding:0;background:${FARBEN.grund};font-family:Arial,Helvetica,sans-serif;color:${FARBEN.tinte};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(vorschau)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${FARBEN.grund};padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;">
<tr><td style="padding:8px 0 12px;font-size:18px;font-weight:bold;border-bottom:2px solid ${FARBEN.akzent};">${esc(a.name)}</td></tr>
<tr><td style="padding:26px 0 12px;font-size:15px;line-height:1.6;">${inhalt}</td></tr>
<tr><td style="padding:16px 0 24px;font-size:12px;line-height:1.6;color:${FARBEN.grau};border-top:1px solid ${FARBEN.linie};">
${esc(REGISTER)}<br>${esc(a.name)}, ${esc(a.strasse)}, ${esc(`${a.plz} ${a.ort}`)}<br>${a.telefon ? `${esc(a.telefon)}, ` : ""}${esc(a.email)}
</td></tr></table></td></tr></table></body></html>`;
}

function eckdaten(r: Rechnung) {
  const zeile = (name: string, wert: string) =>
    `<tr><td style="padding:8px 16px;color:${FARBEN.grau};">${name}</td><td align="right" style="padding:8px 16px;font-weight:bold;">${esc(wert)}</td></tr>`;
  const s = berechne(r);
  const betrag = (cent: number) => geld(cent, r.waehrung);
  const betraege = r.art === "schluss" ? zeile("Gesamtbetrag", betrag(s.brutto)) + zeile("Bezahlte Abschläge", betrag(s.bezahlt.brutto)) + zeile("Restbetrag", betrag(s.offen)) : zeile("Betrag", betrag(s.brutto));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:#FFFFFF;border-radius:10px;font-size:14px;">
${zeile("Rechnungsnummer", r.nummer)}${r.projekt ? zeile("Projekt", r.projekt) : ""}${betraege}${s.offen ? zeile("Zahlbar bis", datumText(faelligAm(r))) : ""}</table>`;
}

export function kundenMail(r: Rechnung): Mail {
  const a = r.absender;
  const anrede = r.kunde.name ? `Guten Tag ${r.kunde.name},` : "Sehr geehrte Damen und Herren,";
  const fragen = a.telefon
    ? `Fragen beantworten wir gern unter ${link(`mailto:${a.email}`, a.email)} oder ${link(`tel:${anruf(a.telefon)}`, a.telefon.replace(/ /g, "\u00a0").replace(/-/g, "\u2011"))}.`
    : `Fragen beantworten wir gern unter ${link(`mailto:${a.email}`, a.email)}.`;
  return {
    an: r.kunde.email,
    betreff: fuelle(MAILTEXTE.kundeBetreff, werte(r)),
    html: rahmen(
      r,
      `${ARTEN[r.art]} ${r.nummer} über ${geld(berechne(r).offen, r.waehrung)}`,
      `${absatz(esc(anrede))}${absaetze(MAILTEXTE.kundeText, r)}${eckdaten(r)}${absatz(fragen)}${absatz(`${esc(MAILTEXTE.kundeGruss)}<br>${esc(a.name)}`)}`
    ),
  };
}

export function firmenMail(r: Rechnung): Mail {
  return {
    an: r.absender.email,
    betreff: fuelle(MAILTEXTE.firmaBetreff, werte(r)),
    html: rahmen(
      r,
      `${ARTEN[r.art]} ${r.nummer} an ${kundenName(r)} wurde verschickt`,
      `${absaetze(MAILTEXTE.firmaText, r)}${eckdaten(r)}`
    ),
  };
}
