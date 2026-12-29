/** @jsxRuntime automatic */
// Zeile darüber stehen lassen: Mit "jsx": "preserve" in tsconfig.json (Next.js 15) hieße es sonst „React is not defined“
/* Die Rechnung als PDF/A-3b. Alle Angaben kommen aus dem Formular. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { ABLAGE, FARBEN } from "../einstellungen";
import { ARTEN, berechne, datumText, faelligAm, geld, ibanText, kundenName, leistungText, mengeText, pflichthinweise, steuerInEuro } from "../lib/berechnung";
import type { Rechnung } from "../lib/schema";
import { Logo } from "../../server/logo";
import { FIRMA, REGISTER } from "./firma";
import { mitZugferd } from "./zugferd";

let schriftBereit = false;
function schriftLaden() {
  if (schriftBereit) return;
  // cwd ist bei Trigger.dev das Build-Verzeichnis, additionalFiles legt die Schriften dort ab
  const datei = (name: string) => `data:font/ttf;base64,${readFileSync(join(process.cwd(), "assets/fonts", `${name}.ttf`)).toString("base64")}`;
  // Noto Sans springt ein, wo Instrument Sans ein Zeichen fehlt, z. B. bei m² und m³
  for (const [family, stamm] of [["Instrument Sans", "InstrumentSans"], ["Noto Sans", "NotoSans"]])
    Font.register({ family, fonts: [400, 600].map((fontWeight) => ({ fontWeight, src: datei(`${stamm}-${fontWeight}`) })) });
  // Nicht nach englischen Regeln trennen; nur überlange Wörter ohne Leerzeichen umbrechen
  Font.registerHyphenationCallback((wort) => (wort.length > 28 ? (wort.match(/.{1,14}/gu) ?? [wort]) : [wort]));
  schriftBereit = true;
}

const RAND = 50;

const st = StyleSheet.create({
  seite: { fontFamily: ["Instrument Sans", "Noto Sans"], fontFeatureSettings: { liga: 0 }, fontSize: 9, color: FARBEN.tinte, paddingTop: 42, paddingBottom: 112, paddingHorizontal: RAND },
  // lineHeight nie an die Seite: react-pdf multipliziert sie bei der Seitenzahl mehrfach, dann rutscht der Fuß aus dem Blatt.
  // Und immer zusammen mit fontSize, sonst rechnet react-pdf mit 18 pt.
  inhalt: { fontSize: 9, lineHeight: 1.45 },
  oben: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingBottom: 14, borderBottomWidth: 1.6, borderBottomColor: FARBEN.akzent },
  marke: { flexDirection: "row", alignItems: "center", maxWidth: 270 },
  firma: { fontSize: 13, fontWeight: 600, lineHeight: 1.25 },
  kopf: { flexDirection: "row", justifyContent: "space-between", marginTop: 30 },
  absenderzeile: { fontSize: 6.5, color: FARBEN.grau, marginBottom: 6 },
  anschrift: { width: 250, fontSize: 10.5 },
  daten: { width: 200, backgroundColor: FARBEN.hell, borderRadius: 6, padding: 12, paddingBottom: 9 },
  datenzeile: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  grau: { color: FARBEN.grau },
  titel: { fontSize: 21, fontWeight: 600, lineHeight: 1.1, color: FARBEN.akzent, textAlign: "right" },
  hinweis: { marginTop: 8 },
  tabelle: { marginTop: 26 },
  tabellenkopf: { flexDirection: "row", backgroundColor: FARBEN.rechnung, color: "#FFFFFF", borderRadius: 4, paddingVertical: 6, paddingHorizontal: 8, fontSize: 8, fontWeight: 600 },
  zeile: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: FARBEN.linie, paddingVertical: 7, paddingHorizontal: 8 },
  pos: { width: 26 },
  text: { flexGrow: 1, flexShrink: 1, flexBasis: 0, paddingRight: 10 },
  menge: { width: 78, textAlign: "right" },
  preis: { width: 76, textAlign: "right" },
  satz: { width: 38, textAlign: "right" },
  betrag: { width: 80, textAlign: "right" },
  summen: { width: 258, marginLeft: "auto", marginTop: 12, paddingHorizontal: 8 },
  summe: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2.5 },
  gesamt: { borderTopWidth: 1, borderTopColor: FARBEN.akzent, marginTop: 4, paddingTop: 7, fontSize: 12, fontWeight: 600 },
  abzug: { marginTop: 18 },
  abzugKopf: { flexDirection: "row", backgroundColor: FARBEN.hell, borderRadius: 4, paddingVertical: 6, paddingHorizontal: 8, fontSize: 8, fontWeight: 600 },
  schluss: { marginTop: 26 },
  fuss: { position: "absolute", bottom: 30, left: RAND, right: RAND, borderTopWidth: 0.5, borderTopColor: FARBEN.linie, paddingTop: 8, fontSize: 7, color: FARBEN.grau },
  fussSpalten: { flexDirection: "row", justifyContent: "space-between", fontSize: 7, lineHeight: 1.45 },
  fussSpalte: { width: "31%" },
  fussEnde: { flexDirection: "row", marginTop: 6 },
  register: { width: 330, paddingRight: 10 },
  seitenzahl: { flexGrow: 1, flexShrink: 1, flexBasis: 0, textAlign: "right" },
});

function Datenzeile({ name, wert }: { name: string; wert: string }) {
  return (
    <View style={st.datenzeile}>
      <Text style={st.grau}>{name}</Text>
      <Text style={{ maxWidth: 120, textAlign: "right" }}>{wert}</Text>
    </View>
  );
}

function RechnungPdf({ r }: { r: Rechnung }) {
  const { absender: a, kunde: k } = r;
  const s = berechne(r);
  const betrag = (cent: number) => geld(cent, r.waehrung);
  const steuerEuro = steuerInEuro(r);
  const mitSteuer = r.steuerart === "normal";
  const empfaenger = [kundenName(r), k.art === "firma" && k.name ? k.name : "", k.strasse, `${k.plz} ${k.ort}`].filter(Boolean);
  const zahltag = datumText(faelligAm(r));

  return (
    <Document title={`${ARTEN[r.art]} ${r.nummer}`} author={a.name} creator={a.name} producer="react-pdf" language="de" conformance="PDF/A-3b">
      <Page size="A4" style={st.seite}>
        {/* Feste Elemente stehen vor dem Inhalt, sonst verschiebt react-pdf sie bei mehreren Seiten */}
        <View style={st.fuss} fixed>
          <View style={st.fussSpalten}>
            <View style={st.fussSpalte}>
              <Text>{a.name}</Text>
              <Text>{a.strasse}</Text>
              <Text>{`${a.plz} ${a.ort}`}</Text>
            </View>
            <View style={st.fussSpalte}>
              {a.telefon ? <Text>{`Tel. ${a.telefon}`}</Text> : null}
              <Text>{a.email}</Text>
              {a.steuernummer ? <Text>{`Steuernummer ${a.steuernummer}`}</Text> : null}
              {a.ustId ? <Text>{`USt-IdNr. ${a.ustId}`}</Text> : null}
            </View>
            <View style={st.fussSpalte}>
              <Text>{`IBAN ${ibanText(a.iban)}`}</Text>
              {a.bic ? <Text>{`BIC ${a.bic}`}</Text> : null}
            </View>
          </View>
          <View style={st.fussEnde}>
            <Text style={st.register}>{REGISTER}</Text>
            <Text style={st.seitenzahl} render={({ pageNumber, totalPages }) => `${ARTEN[r.art]} ${r.nummer}, Seite ${pageNumber} von ${totalPages}`} />
          </View>
        </View>

        <View style={st.inhalt}>
          <View style={st.oben}>
            <View style={st.marke}>
              {a.name === FIRMA.name ? <View style={{ marginRight: 9 }}><Logo groesse={28} /></View> : null}
              <Text style={st.firma}>{a.name}</Text>
            </View>
            <Text style={st.titel}>{ARTEN[r.art]}</Text>
          </View>

          <View style={st.kopf}>
            <View style={st.anschrift}>
              <Text style={st.absenderzeile}>{[a.name, a.strasse, `${a.plz} ${a.ort}`].join(", ")}</Text>
              {empfaenger.map((zeile, i) => (
                <Text key={i}>{zeile}</Text>
              ))}
            </View>
            <View style={st.daten}>
              <Datenzeile name="Rechnungsnummer" wert={r.nummer} />
              <Datenzeile name="Rechnungsdatum" wert={datumText(r.datum)} />
              <Datenzeile name={r.leistungBis && r.leistungBis !== r.leistungVon ? "Leistungszeitraum" : "Leistungsdatum"} wert={leistungText(r)} />
              <Datenzeile name="Zahlbar bis" wert={zahltag} />
              {k.ustId ? <Datenzeile name="Ihre USt-IdNr." wert={k.ustId} /> : null}
            </View>
          </View>

          {r.projekt ? <Text style={{ marginTop: 24, fontSize: 11, fontWeight: 600 }}>{`Projekt: ${r.projekt}`}</Text> : null}
          {/* Je Zeile ein eigenes Text-Element: Für „\n“ nimmt react-pdf sonst Helvetica, und das ist im PDF nicht eingebettet */}
          {r.hinweis ? (
            <View style={st.hinweis}>
              {r.hinweis.split("\n").map((zeile, i) => (
                <Text key={i}>{zeile || " "}</Text>
              ))}
            </View>
          ) : null}

          <View style={st.tabelle}>
            <View style={st.tabellenkopf} minPresenceAhead={40}>
              <Text style={st.pos}>Pos.</Text>
              <Text style={st.text}>Beschreibung</Text>
              <Text style={st.menge}>Menge</Text>
              <Text style={st.preis}>Einzelpreis</Text>
              {mitSteuer ? <Text style={st.satz}>USt.</Text> : null}
              <Text style={st.betrag}>Betrag</Text>
            </View>
            {r.positionen.map((p, i) => (
              <View key={i} style={st.zeile} wrap={false}>
                <Text style={st.pos}>{i + 1}</Text>
                <Text style={st.text}>{p.text}</Text>
                <Text style={st.menge}>{`${mengeText(s.zeilen[i].milli)} ${p.einheit}`}</Text>
                <Text style={st.preis}>{betrag(s.zeilen[i].preis)}</Text>
                {mitSteuer ? <Text style={st.satz}>{`${p.satz} %`}</Text> : null}
                <Text style={st.betrag}>{betrag(s.zeilen[i].summe)}</Text>
              </View>
            ))}
          </View>

          <View style={st.summen} wrap={false}>
            {mitSteuer || r.steuerart === "reverse" ? (
              <View style={st.summe}>
                <Text>Summe netto</Text>
                <Text>{betrag(s.netto)}</Text>
              </View>
            ) : null}
            {s.steuern.map((x) => (
              <View key={x.satz} style={st.summe}>
                <Text>{s.steuern.length > 1 ? `Umsatzsteuer ${x.satz} % auf ${betrag(x.basis)}` : `Umsatzsteuer ${x.satz} %`}</Text>
                <Text>{betrag(x.betrag)}</Text>
              </View>
            ))}
            <View style={[st.summe, st.gesamt]}>
              <Text>Gesamtbetrag</Text>
              <Text>{betrag(s.brutto)}</Text>
            </View>
            {steuerEuro !== null ? (
              <View style={[st.summe, st.grau]}>
                <Text>Enthaltene Umsatzsteuer in Euro</Text>
                <Text>{geld(steuerEuro, "EUR")}</Text>
              </View>
            ) : null}
          </View>

          {s.abschlaege.length ? (
            <>
              <View style={st.abzug}>
                <View style={st.abzugKopf} minPresenceAhead={40}>
                  <Text style={st.text}>Abzüglich bezahlter Abschläge</Text>
                  {mitSteuer ? <Text style={st.preis}>Netto</Text> : null}
                  {mitSteuer ? <Text style={st.satz}>USt.</Text> : null}
                  {mitSteuer ? <Text style={st.preis}>Steuer</Text> : null}
                  <Text style={st.betrag}>Gezahlt</Text>
                </View>
                {s.abschlaege.map((x, i) => (
                  <View key={i} style={st.zeile} wrap={false}>
                    <Text style={st.text}>{`Rechnung ${r.abschlaege[i].nummer} vom ${datumText(r.abschlaege[i].datum)}`}</Text>
                    {mitSteuer ? <Text style={st.preis}>{betrag(x.netto)}</Text> : null}
                    {mitSteuer ? <Text style={st.satz}>{`${x.satz} %`}</Text> : null}
                    {mitSteuer ? <Text style={st.preis}>{betrag(x.steuer)}</Text> : null}
                    <Text style={st.betrag}>{betrag(x.brutto)}</Text>
                  </View>
                ))}
              </View>
              <View style={st.summen} wrap={false}>
                <View style={st.summe}>
                  <Text>Summe der Abschläge</Text>
                  <Text>{betrag(s.bezahlt.brutto)}</Text>
                </View>
                <View style={[st.summe, st.gesamt]}>
                  <Text>Restbetrag</Text>
                  <Text>{betrag(s.offen)}</Text>
                </View>
                {mitSteuer ? (
                  <View style={[st.summe, st.grau]}>
                    <Text>Darin Umsatzsteuer</Text>
                    <Text>{betrag(s.steuer - s.bezahlt.steuer)}</Text>
                  </View>
                ) : null}
              </View>
            </>
          ) : null}

          <View style={st.schluss} wrap={false}>
            {pflichthinweise(r).map((t, i) => (
              <Text key={i} style={{ marginBottom: 8 }}>{t}</Text>
            ))}
            {s.offen === 0 ? <Text>Der Betrag ist mit den Abschlägen vollständig bezahlt. Es ist nichts mehr zu überweisen.</Text> : (
            <>
            <Text>{`Bitte überweisen Sie ${betrag(s.offen)} bis zum ${zahltag} ohne Abzug auf dieses Konto:`}</Text>
            <Text style={{ marginTop: 4 }}>{`${a.name}, IBAN ${ibanText(a.iban)}${a.bic ? `, BIC ${a.bic}` : ""}`}</Text>
            <Text>{`Verwendungszweck: ${r.nummer}`}</Text>
            </>
            )}
          </View>
        </View>
      </Page>
    </Document>
  );
}

const UMSCHRIFT: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", Ä: "Ae", Ö: "Oe", Ü: "Ue", ß: "ss", ı: "i", ł: "l", Ł: "L", ø: "o", Ø: "O", đ: "d", Đ: "D", æ: "ae", Æ: "Ae", œ: "oe", Œ: "Oe", þ: "th", ð: "d" };
const dateiteil = (t: string) =>
  t
    .replace(/[^\x00-\x7F]/g, (z) => UMSCHRIFT[z] ?? z)
    .normalize("NFD")
    .replace(/[^A-Za-z0-9]+/g, (z) => (/^\p{M}+$/u.test(z) ? "" : "-"))
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

/** z. B. „Rechnung_2026-0042_Beispiel-Soehne-GmbH.pdf“ */
export const pdfName = (r: Rechnung) => `${ARTEN[r.art]}_${dateiteil(r.nummer)}_${dateiteil(kundenName(r)) || "Kunde"}.pdf`;
/** Name und Ordner in Google Drive */
export const driveName = (r: Rechnung) => `${r.datum}_${pdfName(r)}`;
export const drivePfad = (r: Rechnung) =>
  ABLAGE.split("/").map((ebene) => ebene.trim().replaceAll("{jahr}", r.datum.slice(0, 4)).replaceAll("{monat}", r.datum.slice(5, 7))).filter(Boolean);

/** Fertige Rechnung: PDF/A-3 mit eingebetteter E-Rechnung */
export async function rechnungErstellen(r: Rechnung): Promise<Uint8Array> {
  schriftLaden();
  return mitZugferd(await renderToBuffer(<RechnungPdf r={r} />), r);
}
