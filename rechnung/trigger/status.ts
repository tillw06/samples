/* Schritte, die Task und Seite gemeinsam kennen. Enthält keine Rechnungsdaten. */
export const SCHRITTE = ["pdf", "kunde", "firma", "drive"] as const;
export type Schritt = (typeof SCHRITTE)[number];
/** unklar = die Verbindung brach ab, die Mail kann trotzdem angekommen sein */
export type Stand = "offen" | "laeuft" | "fertig" | "fehler" | "unklar";
export type Fortschritt = Record<Schritt, Stand>;
export const ANFANG: Fortschritt = { pdf: "offen", kunde: "offen", firma: "offen", drive: "offen" };

/** Steht am Anfang der Fehlermeldung, wenn niemand weiß, ob die Aktion ausgeführt wurde. */
export const UNKLAR = "UNKLAR";
