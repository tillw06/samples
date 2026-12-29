import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { ReactNode } from "react";
import type { z } from "zod";
import type { bewerbungSchema } from "../shared/bewerbung-schema.js";
import type { kontaktSchema } from "../shared/kontakt-schema.js";
import { ANHANG_ARTEN, ART_LABEL, FRAGEN, antwortText, frageAntwort } from "../shared/bewerbung-config.js";
import schrift400 from "../assets/fonts/InstrumentSans-400.ttf";
import schrift500 from "../assets/fonts/InstrumentSans-500.ttf";
import schrift600 from "../assets/fonts/InstrumentSans-600.ttf";
import schrift700 from "../assets/fonts/InstrumentSans-700.ttf";
import ersatz from "../assets/fonts/NotoSans-400.ttf";
import { Logo } from "./logo";
import { C, DEMO_ZEILE, FIRMA } from "./marke";

export type Bewerbung = z.output<typeof bewerbungSchema>;
export type Kontakt = z.output<typeof kontaktSchema>;
type Datei = { name: string; type: string; data: string };
type Zeilen = [string, string][];

// Die Schriften stecken als Data-URL im Bundle (scripts/build-server.mjs), auf Vercel fehlen sie sonst als Datei.
Font.register({
  family: "Instrument Sans",
  fonts: [
    { src: schrift400, fontWeight: 400 },
    { src: schrift500, fontWeight: 500 },
    { src: schrift600, fontWeight: 600 },
    { src: schrift700, fontWeight: 700 },
  ],
});
// Springt ein, wo Instrument Sans ein Zeichen fehlt: ², ³, kyrillische oder griechische Namen
Font.register({ family: "Noto Sans", src: ersatz });
const SCHRIFT = ["Instrument Sans", "Noto Sans"];
Font.registerHyphenationCallback((wort) => (wort.length > 40 ? (wort.match(/.{1,20}/gu) ?? [wort]) : [wort]));

const RAND = 48;
const s = StyleSheet.create({
  seite: { fontFamily: SCHRIFT, fontFeatureSettings: { liga: 0 }, fontSize: 9.5, color: C.tinte, paddingTop: 40, paddingBottom: 70, paddingHorizontal: RAND },
  kopf: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  marke: { flexDirection: "row", alignItems: "center" },
  markenname: { fontSize: 13, fontWeight: 700, marginLeft: 9 },
  eingang: { fontSize: 8.5, color: C.leise },
  schnur: { height: 1.6, backgroundColor: C.blau, marginTop: 14 },
  blatt: { flexDirection: "row", marginTop: 26 },
  schmal: { width: 142, paddingRight: 18 },
  breit: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  worum: { fontSize: 10, color: C.blau, fontWeight: 600 },
  titel: { fontSize: 24, fontWeight: 700, lineHeight: 1.12, marginTop: 4, marginBottom: 20 },
  seitenLabel: { fontSize: 8, color: C.leise, marginBottom: 1 },
  seitenWert: { fontSize: 9.5, fontWeight: 500, marginBottom: 10 },
  block: { marginBottom: 18 },
  blockTitel: { fontSize: 11.5, fontWeight: 700, marginBottom: 5, color: C.blau },
  zeile: { flexDirection: "row", paddingVertical: 4.5, borderTopWidth: 0.6, borderTopColor: C.linie },
  zeileName: { width: "40%", color: C.leise, paddingRight: 10 },
  zeileWert: { width: "60%" },
  absatz: { marginBottom: 9 },
  fuss: { position: "absolute", bottom: 26, left: RAND, right: RAND, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.leise },
  brief: { fontFamily: SCHRIFT, fontFeatureSettings: { liga: 0 }, fontSize: 10.5, color: C.tinte, paddingTop: 56, paddingHorizontal: 64, paddingBottom: 76 },
});

const datumDe = (d: Date, mitZeit = false) =>
  new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric", ...(mitZeit ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(d);

function Fuss({ was }: { was: string }) {
  return (
    <View style={s.fuss} fixed>
      <Text>{`${DEMO_ZEILE} · ${FIRMA.name}, ${FIRMA.ort}`}</Text>
      <Text render={({ pageNumber }) => `${was}, Seite ${pageNumber}`} />
    </View>
  );
}

function Block({ titel, zeilen }: { titel: string; zeilen: Zeilen }) {
  return (
    <View style={s.block}>
      <Text style={s.blockTitel} minPresenceAhead={36}>{titel}</Text>
      {zeilen.map(([name, wert], i) => (
        <View key={i} style={s.zeile} wrap={false}>
          <Text style={s.zeileName}>{name}</Text>
          <Text style={s.zeileWert}>{wert}</Text>
        </View>
      ))}
    </View>
  );
}

/** Gemeinsames Blatt: links schmal die Eckdaten, rechts der Inhalt */
function Blatt({ was, worum, titel, eingang, eckdaten, children }: { was: string; worum: string; titel: string; eingang: Date; eckdaten: Zeilen; children: ReactNode }) {
  return (
    <Page size="A4" style={s.seite}>
      <Fuss was={was} />
      <View style={s.kopf}>
        <View style={s.marke}>
          <Logo />
          <Text style={s.markenname}>Lohbrück Bau</Text>
        </View>
        <Text style={s.eingang}>{`Eingang ${datumDe(eingang, true)} Uhr`}</Text>
      </View>
      <View style={s.schnur} />
      <View style={s.blatt}>
        <View style={s.schmal}>
          {eckdaten.map(([name, wert], i) => (
            <View key={i} wrap={false}>
              <Text style={s.seitenLabel}>{name}</Text>
              <Text style={s.seitenWert}>{wert}</Text>
            </View>
          ))}
        </View>
        <View style={s.breit}>
          <Text style={s.worum}>{worum}</Text>
          <Text style={s.titel}>{titel}</Text>
          {children}
        </View>
      </View>
    </Page>
  );
}

const vollerName = (b: Bewerbung) => `${b.person.vorname} ${b.person.nachname}`;

function Bewerbungsbogen({ b, eingang, anlagen }: { b: Bewerbung; eingang: Date; anlagen: string[] }) {
  const azubi = b.art === "ausbildung";
  const anrede = b.person.anrede === "Herr" || b.person.anrede === "Frau" ? `${b.person.anrede} ` : "";
  const meta = `Bewerbung – ${vollerName(b)} – ${b.position}`;
  return (
    <Document title={meta} author={vollerName(b)} creator={FIRMA.name} producer={FIRMA.name} language="de">
      <Blatt
        was="Bewerbungsbogen"
        worum={azubi ? "Bewerbung um einen Ausbildungsplatz" : `Bewerbung in ${ART_LABEL[b.art]}`}
        titel={b.position}
        eingang={eingang}
        eckdaten={[
          ["Name", anrede + vollerName(b)],
          ["Geburtsdatum", b.person.geburtsdatum],
          ["Anschrift", `${b.person.strasse}\n${b.person.plz} ${b.person.ort}`],
          ["Telefon", b.person.telefon],
          ["E-Mail", b.person.email],
          [azubi ? "Ausbildungsbeginn" : "Frühester Eintritt", b.eintritt],
        ]}
      >
        <Block titel={azubi ? "Schule und Interessen" : "Qualifikation und Erfahrung"} zeilen={FRAGEN[b.art].map((f) => [f.label, frageAntwort(f, b.antworten)])} />
        <Block titel="Anlagen" zeilen={anlagen.length ? anlagen.map((a, i) => [`Anlage ${i + 1}`, a]) : [["Anlagen", "Keine"]]} />
      </Blatt>
      {b.anschreibenText ? (
        <Page size="A4" style={s.brief}>
          <Fuss was="Anschreiben" />
          <Text style={{ fontSize: 8.5, color: C.leise, marginBottom: 28 }}>{`${vollerName(b)}, ${b.person.strasse}, ${b.person.plz} ${b.person.ort}`}</Text>
          {[FIRMA.name, "Personal", FIRMA.strasse, FIRMA.ort].map((z) => <Text key={z}>{z}</Text>)}
          <Text style={{ marginTop: 24, marginBottom: 18, color: C.leise }}>{`${b.person.ort}, ${datumDe(eingang)}`}</Text>
          <Text style={{ fontWeight: 700, fontSize: 12, marginBottom: 16 }}>{azubi ? `Bewerbung um einen Ausbildungsplatz: ${b.position}` : `Bewerbung als ${b.position}`}</Text>
          {b.anschreibenText.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p, i) => <Text key={i} style={s.absatz}>{p}</Text>)}
          {unterschriftFehlt(b) ? <Text style={{ marginTop: 14 }}>{vollerName(b)}</Text> : null}
        </Page>
      ) : null}
    </Document>
  );
}

/** Name unter das Anschreiben setzen, außer die Person hat selbst mit ihrem Namen unterschrieben. */
function unterschriftFehlt(b: Bewerbung) {
  const letzte = b.anschreibenText.trim().split(/\n/).map((z) => z.trim()).filter(Boolean).at(-1) ?? "";
  return !letzte.toLocaleLowerCase("de").includes(b.person.nachname.toLocaleLowerCase("de"));
}

function Anfrageblatt({ k, eingang }: { k: Kontakt; eingang: Date }) {
  return (
    <Document title={`Anfrage – ${k.name}`} author={k.name} creator={FIRMA.name} producer={FIRMA.name} language="de">
      <Blatt
        was="Anfrage"
        worum="Anfrage über die Website"
        titel={k.anliegen === "Sonstiges" ? k.anliegenText : k.anliegen}
        eingang={eingang}
        eckdaten={[["Name", k.name], ["E-Mail", k.email], ["Telefon", antwortText(k.telefon)], ["Ort des Vorhabens", antwortText(k.ort)], ["Gewünschter Beginn", antwortText(k.beginn)]]}
      >
        <View style={s.block}>
          <Text style={s.blockTitel}>Beschreibung</Text>
          {k.nachricht.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p, i) => <Text key={i} style={[s.absatz, { fontSize: 10.5 }]}>{p}</Text>)}
        </View>
        <Block titel="Anlagen" zeilen={k.anhaenge.length ? k.anhaenge.map((a, i) => [`Anlage ${i + 1}`, a.name]) : [["Anlagen", "Keine"]]} />
      </Blatt>
    </Document>
  );
}

/* ----------------------------------------------------------------
   Zusammenführen mit pdf-lib
---------------------------------------------------------------- */
const A4: [number, number] = [595.28, 841.89];

/** Helvetica (Standardschrift) kennt nur WinAnsi, Sonderzeichen ersetzen. */
const winAnsi = (t: string) =>
  Array.from(t.normalize("NFC"))
    .map((ch) => {
      const code = ch.codePointAt(0)!;
      if (code >= 0x20 && code <= 0xff && !(code >= 0x7f && code <= 0x9f)) return ch;
      const base = ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
      return base && base.charCodeAt(0) >= 0x20 && base.charCodeAt(0) <= 0x7e ? base : "_";
    })
    .join("");

const slug = (t: string) =>
  t
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
    .replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss")
    .replace(/ı/g, "i").replace(/[łŁ]/g, (c) => (c === "ł" ? "l" : "L")).replace(/[øØ]/g, (c) => (c === "ø" ? "o" : "O"))
    .replace(/æ/g, "ae").replace(/Æ/g, "Ae").replace(/œ/g, "oe").replace(/đ/g, "d").replace(/Đ/g, "D")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "Unbekannt";

export type Mappe = {
  bytes: Uint8Array;
  dateiname: string;
  seiten: number;
  /** Geschützte oder defekte Dateien, die nicht eingebunden werden konnten. Sie gehen als Original mit. */
  nichtEingebunden: Datei[];
};

/** Hängt PDFs und Bilder hinter das Deckblatt. bezeichnungen: Beschriftung je Anhang. */
async function zusammenfuehren(deckblatt: Uint8Array, anhaenge: Datei[], bezeichnungen: string[], dateiname: string, eingang: Date): Promise<Mappe> {
  const mappe = await PDFDocument.load(deckblatt, { updateMetadata: false });
  const helvetica = await mappe.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await mappe.embedFont(StandardFonts.HelveticaBold);
  const grau = rgb(0.34, 0.35, 0.4);
  const nichtEingebunden: Datei[] = [];

  const hinweisSeite = (titel: string, grund: string) => {
    const page = mappe.addPage(A4);
    page.drawRectangle({ x: RAND, y: A4[1] - 60, width: A4[0] - 2 * RAND, height: 1.6, color: rgb(0.141, 0.22, 0.788) });
    page.drawText(winAnsi(titel), { x: RAND, y: A4[1] - 92, size: 14, font: helveticaBold, maxWidth: A4[0] - 2 * RAND, lineHeight: 18 });
    [grund, "Die Originaldatei hängt separat an der E-Mail."].forEach((z, i) => page.drawText(winAnsi(z), { x: RAND, y: A4[1] - 142 - i * 16, size: 10, font: helvetica, color: grau }));
  };

  for (const [i, anhang] of anhaenge.entries()) {
    // Als eigene Kopie: pdf-lib liest kleine JPGs aus einem Node-Buffer sonst an der falschen Stelle
    const daten = new Uint8Array(Buffer.from(anhang.data, "base64"));
    try {
      if (anhang.type === "application/pdf") {
        const quelle = await PDFDocument.load(daten);
        const seiten = await mappe.copyPages(quelle, quelle.getPageIndices());
        seiten.forEach((p) => mappe.addPage(p));
        continue;
      }
      const bild = anhang.type === "image/png" ? await mappe.embedPng(daten) : await mappe.embedJpg(daten);
      const page = mappe.addPage(A4);
      const rand = 36;
      const kopf = 26;
      const scale = Math.min((A4[0] - rand * 2) / bild.width, (A4[1] - rand * 2 - kopf) / bild.height, 1.5);
      const [w, h] = [bild.width * scale, bild.height * scale];
      page.drawText(winAnsi(bezeichnungen[i]).slice(0, 110), { x: rand, y: A4[1] - rand - 8, size: 8, font: helvetica, color: grau });
      page.drawImage(bild, { x: (A4[0] - w) / 2, y: A4[1] - rand - kopf - h, width: w, height: h });
    } catch (err) {
      nichtEingebunden.push(anhang);
      hinweisSeite(bezeichnungen[i], String((err as Error)?.message).includes("encrypted") ? "Diese PDF ist geschützt und konnte nicht übernommen werden." : "Diese Datei konnte nicht gelesen und nicht übernommen werden.");
    }
  }
  mappe.setCreationDate(eingang);
  mappe.setModificationDate(eingang);
  return { bytes: await mappe.save(), dateiname, seiten: mappe.getPageCount(), nichtEingebunden };
}

const REIHENFOLGE: Record<Bewerbung["anhaenge"][number]["kind"], number> = { anschreiben: 0, lebenslauf: 1, zeugnis: 2 };

export async function erstelleBewerbungsmappe(b: Bewerbung, { eingang }: { eingang: Date }): Promise<Mappe> {
  const anhaenge = [...b.anhaenge].sort((x, y) => REIHENFOLGE[x.kind] - REIHENFOLGE[y.kind]);
  const versatz = b.anschreibenText ? 1 : 0;
  const anlagen = [...(versatz ? ["Anschreiben, im Formular geschrieben"] : []), ...anhaenge.map((a) => `${ANHANG_ARTEN[a.kind]}: ${a.name}`)];
  const deckblatt = await renderToBuffer(<Bewerbungsbogen b={b} eingang={eingang} anlagen={anlagen} />);
  const name = `Bewerbung_${slug(b.person.nachname)}_${slug(b.person.vorname)}_${ART_LABEL[b.art]}.pdf`;
  return zusammenfuehren(deckblatt, anhaenge, anhaenge.map((a, i) => `Anlage ${i + 1 + versatz}: ${ANHANG_ARTEN[a.kind]}, ${a.name}`), name, eingang);
}

export async function erstelleAnfrage(k: Kontakt, { eingang }: { eingang: Date }): Promise<Mappe> {
  const deckblatt = await renderToBuffer(<Anfrageblatt k={k} eingang={eingang} />);
  return zusammenfuehren(deckblatt, k.anhaenge, k.anhaenge.map((a, i) => `Anlage ${i + 1}: ${a.name}`), `Anfrage_${slug(k.name)}.pdf`, eingang);
}
