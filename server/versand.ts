/* Gemeinsamer Ablauf für Bewerbung und Kontakt: PDF hochladen, zwei Mails, Ablage in Drive. */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { dateiHochladen, gmailSenden } from "./composio";
import { demoPostfach, istProbelauf, umleiten, type MailInhalt } from "./demo";
import { inDriveAblegen, type DriveDatei } from "./drive";
import type { Mappe } from "./pdf";

type Auftrag = { mappe: Mappe; anFirma: MailInhalt; anAbsender: MailInhalt; drivePfad: string[]; driveName: string };
export type Ergebnis = { bestaetigung: boolean; drive: boolean };

/** Führt einen Nebenschritt aus; Fehler werden protokolliert, brechen den Vorgang aber nicht ab. */
async function versuche(name: string, schritt: () => Promise<void>) {
  try {
    await schritt();
    return true;
  } catch (err) {
    console.error(`[versand] ${name} fehlgeschlagen:`, (err as Error).message);
    return false;
  }
}

export async function versenden({ mappe, anFirma, anAbsender, drivePfad, driveName }: Auftrag): Promise<Ergebnis> {
  demoPostfach(); // vor jeder Arbeit prüfen, dass es ein Testpostfach gibt
  const original = (a: { data: string }) => new Uint8Array(Buffer.from(a.data, "base64"));
  const dateien: DriveDatei[] = [
    { bytes: mappe.bytes, name: driveName, type: "application/pdf" },
    ...mappe.nichtEingebunden.map((a) => ({ bytes: original(a), name: `${driveName.replace(/\.pdf$/, "")}_${a.name}`, type: a.type })),
  ];

  if (istProbelauf()) {
    const ordner = join(process.cwd(), ".probelauf");
    await mkdir(ordner, { recursive: true });
    const stamm = driveName.replace(/\.pdf$/, "");
    await Promise.all([
      writeFile(join(ordner, `${stamm}.pdf`), mappe.bytes),
      writeFile(join(ordner, `${stamm}.mail-firma.html`), umleiten(anFirma).html),
      writeFile(join(ordner, `${stamm}.mail-absender.html`), umleiten(anAbsender).html),
    ]);
    console.log(`[versand] Probelauf, nichts verschickt: ${stamm} → Drive ${drivePfad.join("/")}`);
    return { bestaetigung: true, drive: true };
  }

  const [pdf, ...originale] = await Promise.all([dateiHochladen(mappe.bytes, mappe.dateiname), ...mappe.nichtEingebunden.map((a) => dateiHochladen(original(a), a.name, a.type))]);
  await gmailSenden(anFirma, [pdf, ...originale]); // muss klappen
  const [bestaetigung, drive] = await Promise.all([
    versuche("Bestätigung", () => gmailSenden(anAbsender, [pdf])),
    versuche("Google-Drive-Ablage", () => inDriveAblegen(drivePfad, dateien)),
  ]);
  return { bestaetigung, drive };
}
