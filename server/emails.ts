import { ART_LABEL, FRAGEN, antwortText, frageAntwort } from "../shared/bewerbung-config.js";
import type { MailInhalt } from "./demo";
import { C, DEMO_ZEILE, FIRMA } from "./marke";
import type { Bewerbung, Kontakt, Mappe } from "./pdf";

/** Alles aus einem Formular muss hier durch, sonst ließe sich fremdes HTML in die Mail schreiben. */
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const nl2br = (t: string) => esc(t).replace(/\r?\n/g, "<br>");
const absatz = (html: string) => `<p style="margin:0 0 16px;">${html}</p>`;

function rahmen(vorschau: string, titel: string, inhalt: string) {
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titel)}</title></head>
<body style="margin:0;padding:0;background:${C.kalk};font-family:Arial,Helvetica,sans-serif;color:${C.tinte};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(vorschau)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.kalk};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;">
<tr><td style="font-size:18px;font-weight:bold;padding:0 0 12px;border-bottom:2px solid ${C.blau};">Lohbrück Bau</td></tr>
<tr><td style="padding:28px 0 6px;"><h1 style="margin:0;font-size:26px;line-height:1.2;">${esc(titel)}</h1></td></tr>
<tr><td style="padding:12px 0 24px;font-size:15px;line-height:1.6;">${inhalt}</td></tr>
<tr><td style="padding:16px 0 0;border-top:1px solid ${C.linie};font-size:12px;line-height:1.6;color:${C.leise};">${esc(DEMO_ZEILE)}<br>${esc(FIRMA.name)}, ${esc(FIRMA.strasse)}, ${esc(FIRMA.ort)}<br>${esc(FIRMA.telefon)}, ${esc(FIRMA.email)}</td></tr>
</table></td></tr></table></body></html>`;
}

const tabelle = (zeilen: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:#FFFFFF;border-radius:10px;font-size:14px;">${zeilen
    .map(([k, v], i) => `<tr><td style="padding:9px 12px 9px 16px;width:40%;vertical-align:top;color:${C.leise};${i ? `border-top:1px solid ${C.linie};` : ""}">${esc(k)}</td><td style="padding:9px 16px 9px 0;vertical-align:top;${i ? `border-top:1px solid ${C.linie};` : ""}">${nl2br(v)}</td></tr>`)
    .join("")}</table>`;

const zitat = (titel: string, text: string) => `<div style="margin:0 0 20px;padding:14px 16px;background:${C.blauHell};border-radius:10px;"><strong>${esc(titel)}</strong><br>${nl2br(text)}</div>`;
const anhangText = (m: Mappe) =>
  absatz(`Alles zusammen hängt als PDF an (${m.seiten} ${m.seiten === 1 ? "Seite" : "Seiten"}): <strong>${esc(m.dateiname)}</strong>`) +
  (m.nichtEingebunden.length ? absatz(`${m.nichtEingebunden.length === 1 ? "Eine Datei ließ" : `${m.nichtEingebunden.length} Dateien ließen`} sich nicht einbinden und ${m.nichtEingebunden.length === 1 ? "hängt" : "hängen"} als Original an.`) : "");

const name = (b: Bewerbung) => `${b.person.vorname} ${b.person.nachname}`;

export function personalMail(b: Bewerbung, mappe: Mappe): MailInhalt {
  const azubi = b.art === "ausbildung";
  const motivation = typeof b.antworten.motivation === "string" ? b.antworten.motivation : "";
  return {
    an: FIRMA.personal,
    betreff: `Bewerbung von ${name(b)}: ${b.position}, ${ART_LABEL[b.art]}`,
    html: rahmen(
      `${name(b)} möchte bei uns anfangen: ${b.position}`,
      `${name(b)} bewirbt sich`,
      tabelle([
        [azubi ? "Ausbildungsberuf" : "Stelle", b.position],
        ["Art", ART_LABEL[b.art]],
        [azubi ? "Beginn" : "Eintritt", b.eintritt],
        ["Telefon", b.person.telefon],
        ["E-Mail", b.person.email],
        ["Wohnort", `${b.person.plz} ${b.person.ort}`],
      ]) +
        (motivation ? zitat("Warum wir?", motivation) : "") +
        tabelle(FRAGEN[b.art].filter((f) => f.id !== "motivation").map((f) => [f.label, frageAntwort(f, b.antworten)])) +
        anhangText(mappe)
    ),
  };
}

export function bewerberMail(b: Bewerbung, mappe: Mappe): MailInhalt {
  return {
    an: b.person.email,
    betreff: `Ihre Bewerbung ist angekommen: ${b.position}`,
    html: rahmen(
      "Ihre Unterlagen sind da. So geht es weiter.",
      "Ihre Bewerbung ist da",
      absatz(`Guten Tag ${esc(name(b))},`) +
        absatz(`danke für Ihre Bewerbung (${esc(b.position)}, ${esc(ART_LABEL[b.art])}). Ihre Unterlagen sind vollständig bei uns angekommen. Eine Kopie hängt an: <strong>${esc(mappe.dateiname)}</strong>`) +
        absatz("Zwei Leute lesen jede Bewerbung: eine Person aus dem Büro und eine aus dem Gewerk, in dem Sie arbeiten möchten. Passt es, laden wir Sie zu einem Rundgang durch Werkstatt und Baustelle ein.") +
        absatz(`Fehlt noch ein Zeugnis? Schicken Sie es einfach nach oder rufen Sie an: ${esc(FIRMA.telefon)}.`) +
        absatz(`Viele Grüße aus der Gerberei<br>${esc(FIRMA.name)}`)
    ),
  };
}

const worum = (k: Kontakt) => (k.anliegen === "Sonstiges" ? k.anliegenText : k.anliegen);

export function anfrageMail(k: Kontakt, mappe: Mappe): MailInhalt {
  return {
    an: FIRMA.email,
    betreff: `Anfrage von ${k.name}: ${worum(k)}`,
    html: rahmen(
      `${k.name}: ${worum(k)}`,
      `Neue Anfrage von ${k.name}`,
      tabelle([["Anliegen", worum(k)], ["Ort des Vorhabens", antwortText(k.ort)], ["Gewünschter Beginn", antwortText(k.beginn)], ["E-Mail", k.email], ["Telefon", antwortText(k.telefon)]]) + zitat("Beschreibung", k.nachricht) + anhangText(mappe)
    ),
  };
}

export function interessentMail(k: Kontakt, mappe: Mappe): MailInhalt {
  return {
    an: k.email,
    betreff: "Ihre Anfrage ist bei uns angekommen",
    html: rahmen(
      "Wir lesen Ihre Beschreibung und melden uns mit ersten Fragen.",
      "Wir haben Ihre Anfrage",
      absatz(`Guten Tag ${esc(k.name)},`) +
        absatz(`danke für Ihre Beschreibung zum Thema „${esc(worum(k))}“. Eine Kopie Ihrer Angaben hängt an: <strong>${esc(mappe.dateiname)}</strong>`) +
        absatz("Als Nächstes sehen wir uns Ihre Angaben an und melden uns mit ersten Fragen. Danach kommen wir vorbei, denn ein altes Haus beurteilt man nicht vom Schreibtisch aus.") +
        absatz(`Viele Grüße aus der Gerberei<br>${esc(FIRMA.name)}`)
    ),
  };
}
