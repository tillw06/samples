/* Das erfundene Unternehmen, so wie es auf jeder Rechnung steht. Steuernummer und IBAN sind öffentliche Musterwerte.
   Steht vorausgefüllt im Formular. Bei einem echten Unternehmen dürften diese Daten nicht im Browser landen. */
import type { Rechnung } from "../lib/schema";

export const FIRMA: Rechnung["absender"] = {
  name: "Lohbrück Bau GmbH",
  strasse: "Am Gerbersteg 4",
  plz: "07806",
  ort: "Neustadt an der Orla",
  email: "rechnung@lohbrueck-bau.example",
  telefon: "030 23125 140",
  steuernummer: "151/815/08156",
  ustId: "",
  iban: "DE89370400440532013000",
  bic: "",
};

/** Steht im Fuß jeder Rechnung und jeder Mail. Bei einer echten GmbH kämen hier Sitz, Registergericht, Nummer und Geschäftsführung hin (§ 35a GmbHG). */
export const REGISTER = "Demo-Projekt – fiktives Unternehmen. Keine echte Rechnung, bitte nichts überweisen.";
