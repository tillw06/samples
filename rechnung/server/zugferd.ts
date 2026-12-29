/* E-Rechnung: dieselben Daten wie im PDF als XML (ZUGFeRD, Profil EN 16931), eingebettet ins PDF.
   Prüfen lässt sich das Ergebnis mit Mustang-CLI: --action validate --source <pdf> (braucht Java 11 oder neuer). */
import { DocumentTypeCode, Flavor, Profile, VatCategoryCode, embedFacturX, type FacturXInvoiceInput } from "@stackforge-eu/factur-x";
import { ARTEN, EINHEITEN, berechne, datumText, faelligAm, geld, kundenName, pflichthinweise, steuerInEuro } from "../lib/berechnung";
import type { Rechnung } from "../lib/schema";

const dezimal = (cent: number) => cent / 100;

const STEUER = {
  normal: { categoryCode: VatCategoryCode.STANDARD_RATE },
  klein: { categoryCode: VatCategoryCode.EXEMPT, exemptionReason: "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG" },
  reverse: { categoryCode: VatCategoryCode.REVERSE_CHARGE, exemptionReason: "Steuerschuldnerschaft des Leistungsempfängers", exemptionReasonCode: "VATEX-EU-AE" },
} as const;

/** Zahlungen je Abschlag mit Netto und Steuer (§ 14 Abs. 5 UStG). Im XML gibt es dafür nur ein Summenfeld (BT-113), die Einzelheiten
    gehören bis 30.06.2030 in den Freitext BT-22: BMF-Schreiben vom 15.10.2026, Rn. 3. */
export const abschlagTexte = (r: Rechnung) => {
  const s = berechne(r);
  const betrag = (cent: number) => geld(cent, r.waehrung);
  return s.abschlaege.map((x, i) => {
    const { nummer, datum } = r.abschlaege[i];
    return `Abgezogen: ${ARTEN.abschlag} ${nummer} vom ${datumText(datum)}, gezahlt ${betrag(x.brutto)}${r.steuerart === "normal" ? ` (netto ${betrag(x.netto)}, Umsatzsteuer ${x.satz} % ${betrag(x.steuer)})` : ""}`;
  });
};

export function alsZugferd(r: Rechnung): FacturXInvoiceInput {
  const { absender: a, kunde: k } = r;
  const s = berechne(r);
  const steuer = STEUER[r.steuerart];
  const steuerEuro = steuerInEuro(r);
  const zeitraum = r.leistungBis && r.leistungBis !== r.leistungVon;
  const saetze = r.steuerart === "normal" ? s.steuern : [{ satz: 0, basis: s.netto, betrag: 0 }];

  return {
    document: {
      id: r.nummer,
      issueDate: r.datum,
      typeCode: r.art === "abschlag" ? DocumentTypeCode.PARTIAL_INVOICE : DocumentTypeCode.COMMERCIAL_INVOICE,
      notes: [r.art === "rechnung" ? "" : ARTEN[r.art], r.projekt && `Projekt: ${r.projekt}`, r.hinweis, ...abschlagTexte(r), ...pflichthinweise(r)].filter(Boolean).map((content) => ({ content })),
    },
    seller: {
      name: a.name,
      // Ohne USt-IdNr. verlangt die Norm eine andere Kennung des Verkäufers (BR-CO-26)
      ...(a.ustId ? {} : { id: a.steuernummer }),
      address: { line1: a.strasse, postalCode: a.plz, city: a.ort, country: "DE" },
      contact: { name: a.name, email: a.email, ...(a.telefon ? { phone: a.telefon } : {}) },
      electronicAddress: { value: a.email, schemeID: "EM" },
      taxRegistrations: [...(a.steuernummer ? [{ id: a.steuernummer, schemeId: "FC" as const }] : []), ...(a.ustId ? [{ id: a.ustId, schemeId: "VA" as const }] : [])],
    },
    buyer: {
      name: kundenName(r),
      address: { line1: k.strasse, postalCode: k.plz, city: k.ort, country: "DE" },
      contact: { ...(k.name ? { name: k.name } : {}), email: k.email },
      electronicAddress: { value: k.email, schemeID: "EM" },
      ...(k.ustId ? { taxRegistrations: [{ id: k.ustId, schemeId: "VA" as const }] } : {}),
    },
    lines: r.positionen.map((p, i) => ({
      id: String(i + 1),
      name: p.text,
      quantity: s.zeilen[i].milli / 1000,
      unitCode: EINHEITEN[p.einheit],
      unitPrice: dezimal(s.zeilen[i].preis),
      lineTotal: dezimal(s.zeilen[i].summe),
      vatCategoryCode: steuer.categoryCode,
      vatRatePercent: s.zeilen[i].satz,
    })),
    delivery: { date: zeitraum ? r.leistungBis : r.leistungVon },
    ...(r.abschlaege.length ? { references: [...new Map(r.abschlaege.map((x) => [x.nummer, x.datum]))].map(([id, issueDate]) => ({ type: "preceding" as const, id, issueDate })) } : {}),
    ...(zeitraum ? { billingPeriod: { startDate: r.leistungVon, endDate: r.leistungBis } } : {}),
    payment: {
      // 58 = SEPA-Überweisung, die gibt es nur in Euro; 30 = Überweisung allgemein
      meansCode: r.waehrung === "EUR" ? "58" : "30",
      iban: a.iban,
      accountName: a.name,
      ...(a.bic ? { bic: a.bic } : {}),
      paymentReference: r.nummer,
      dueDate: faelligAm(r),
      termsDescription: `Zahlbar bis ${datumText(faelligAm(r))} ohne Abzug`,
    },
    vatBreakdown: saetze.map((x) => ({ ...steuer, ratePercent: x.satz, taxableAmount: dezimal(x.basis), taxAmount: dezimal(x.betrag) })),
    totals: {
      lineTotal: dezimal(s.netto),
      taxBasisTotal: dezimal(s.netto),
      taxTotal: dezimal(s.steuer),
      grandTotal: dezimal(s.brutto),
      ...(s.bezahlt.brutto ? { prepaidAmount: dezimal(s.bezahlt.brutto) } : {}),
      duePayableAmount: dezimal(s.offen),
      currency: r.waehrung,
      ...(steuerEuro === null ? {} : { taxCurrency: "EUR", taxTotalInTaxCurrency: dezimal(steuerEuro) }),
    },
  };
}

/** Bettet die Rechnungsdaten in ein PDF/A-3 ein. */
export async function mitZugferd(pdf: Uint8Array, r: Rechnung): Promise<Uint8Array> {
  const { pdf: fertig } = await embedFacturX({ pdf, input: alsZugferd(r), profile: Profile.EN16931, flavor: Flavor.ZUGFERD, unembeddedFonts: "throw" });
  return fertig;
}
