/* Alles, was sich je Projekt unterscheidet und öffentlich sein darf. Ein Teil davon landet im Browser:
   keine Schlüssel und keine Bankdaten eintragen. Die Firmendaten stehen in server/firma.ts. */
import type { Waehrung } from "./lib/berechnung";

/** Hex-Farben. „rechnung“ färbt Firmenname, Titel und kräftige Linien im PDF, „knopf“ den Senden-Knopf (Schrift darauf ist weiß). */
export const FARBEN = {
  tinte: "#1B1D24",
  grau: "#565A66",
  linie: "#D3D7D2",
  rand: "#7E8490",
  grund: "#EFF1EE",
  akzent: "#2438C9",
  knopf: "#2438C9",
  rechnung: "#17184A",
  hell: "#E6E9FA",
};
/** Rundung der Felder und Knöpfe im Formular */
export const ECKEN = "8px";

/** Wählbare Umsatzsteuersätze in Prozent, der erste ist voreingestellt */
export const STEUERSAETZE: [string, ...string[]] = ["19"];
/** Voreinstellung: „normal“ mit Umsatzsteuer, „klein“ nach § 19 UStG, „reverse“ nach § 13b UStG */
export const STEUERART: "normal" | "klein" | "reverse" = "normal";
export const WAEHRUNG: Waehrung = "EUR";
/** Voreinstellung in Tagen, 0 bis 90 */
export const ZAHLUNGSZIEL = "14";
/** Allererste Rechnungsnummer. Danach zählt das Formular die letzte Zahl hoch. {jahr} wird ersetzt. */
export const ERSTE_NUMMER = "{jahr}-0001";

/** Ordner in Google Drive, Ebenen mit / getrennt. {jahr} und {monat} kommen aus dem Rechnungsdatum. */
export const ABLAGE = "Lohbrück Demo/Rechnungen/{jahr}";

/** Platzhalter in den Mails: {art} (Rechnung, Abschlagsrechnung oder Schlussrechnung) {nummer} {firma} {kunde} {email} {betrag} {faellig}. Eine Leerzeile trennt Absätze. */
export const MAILTEXTE = {
  kundeBetreff: "{art} {nummer} von {firma}",
  kundeText: "die {art} {nummer} hängt als PDF an. Die Datei enthält auch die Daten für Ihre Buchhaltung (ZUGFeRD).\n\nDas ist eine Demo mit erfundenen Daten. Bitte nichts überweisen.",
  kundeGruss: "Viele Grüße",
  firmaBetreff: "Kopie: {art} {nummer} an {kunde}",
  firmaText: "{kunde} ({email}) hat die {art} {nummer} bekommen. Das PDF hängt an.",
};
