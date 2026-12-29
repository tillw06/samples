/* Erfundene Eingaben für Tests und Probelauf */
import { createElement } from "react";
import { Document, Page, Text, renderToBuffer } from "@react-pdf/renderer";
import { PDFDocument } from "pdf-lib";

const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64");
const pdf = async (titel: string) => {
  const d = await PDFDocument.create();
  d.addPage().drawText(titel, { x: 60, y: 760, size: 18 });
  return b64(await d.save());
};
const geschuetzt = async () => b64(await renderToBuffer(createElement(Document, { ownerPassword: "geheim", userPassword: "geheim" } as object, createElement(Page, null, createElement(Text, null, "Geschützt")))));
/** 2 x 2 Pixel */
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEUlEQVR4nGNQsTj5H4QZYAwAM8AGfUzxmXAAAAAASUVORK5CYII=";

const person = { anrede: "Keine Angabe", vorname: "Mika", nachname: "Beispiel", geburtsdatum: "14.03.1994", strasse: "Beispielgasse 3", plz: "07743", ort: "Jena", telefon: "030 23125 141", email: "mika@example.com" };

export async function bewerbungen() {
  const lebenslauf = { kind: "lebenslauf", name: "Lebenslauf.pdf", type: "application/pdf", data: await pdf("Lebenslauf") };
  return {
    vollzeit: {
      art: "vollzeit", position: "Zimmerer (m/w/d)", eintritt: "Ab sofort", person,
      antworten: { abschluss: "Abgeschlossene Berufsausbildung", beruf: "Zimmerin", erfahrung: "5–10 Jahre", fuehrerschein: ["B", "BE"], gehalt: "3.400 € brutto im Monat", motivation: "Ich repariere lieber alte Dachstühle, als neue zu montieren.", quelle: "Sonstiges", quelle_eigen: "Aushang im <Baustoffhandel>" },
      anschreibenText: "Guten Tag,\n\nseit acht Jahren arbeite ich an alten Dachstühlen. Am liebsten sind mir Häuser, bei denen man erst beim Öffnen der Decke sieht, was zu tun ist.\n\nIch freue mich auf ein Gespräch.",
      anhaenge: [lebenslauf, { kind: "zeugnis", name: "Gesellenbrief Foto.png", type: "image/png", data: PNG }, { kind: "zeugnis", name: "Geschützt.pdf", type: "application/pdf", data: await geschuetzt() }],
      datenschutz: true,
    },
    teilzeit: {
      art: "teilzeit", position: "Bauzeichner (m/w/d)", eintritt: "Ab 01.10.2027", person: { ...person, vorname: "Zoë", nachname: "Łukasik-Beispiel" },
      antworten: { stunden: "24", arbeitszeiten: "Dienstag bis Donnerstag", abschluss: "Studium (Bachelor / Master / Diplom)", erfahrung: "2–5 Jahre", motivation: "Bestandspläne sind mein Ding.", quelle: "Website" },
      anschreibenText: "", anhaenge: [{ kind: "anschreiben", name: "Anschreiben.pdf", type: "application/pdf", data: await pdf("Anschreiben") }, lebenslauf], datenschutz: true,
    },
    ausbildung: {
      art: "ausbildung", position: "Maurer (m/w/d)", eintritt: "August 2027", person: { ...person, geburtsdatum: "02.09.2010" },
      antworten: { schule: "Regelschule Beispielstadt", schulabschluss: "Realschulabschluss", abschlussjahr: "2027", praktika: "Zwei Wochen Praktikum auf einer Baustelle, ein Baumhaus.", fuehrerschein: ["Keinen"], motivation: "Ich will am Ende des Tages sehen, was ich gemacht habe." },
      anschreibenText: "Hallo, ich suche für August einen Ausbildungsplatz und würde gern zur Probe arbeiten.", anhaenge: [], datenschutz: true,
    },
  };
}

export async function kontakt() {
  return {
    anliegen: "Sonstiges", anliegenText: "Gewölbekeller trockenlegen", name: "Robin Beispiel", email: "robin@example.com", telefon: "030 23125 142", ort: "Jena", beginn: "In 6 bis 12 Monaten",
    nachricht: "Der Keller stammt vermutlich aus dem 19. Jahrhundert. An der Nordwand steht nach Regen Wasser.\n\nWir würden dort gern eine Werkstatt einrichten.",
    anhaenge: [{ name: "Keller.png", type: "image/png", data: PNG }, { name: "Grundriss.pdf", type: "application/pdf", data: await pdf("Grundriss") }], datenschutz: true,
  };
}
