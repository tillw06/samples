/* Verbindet Gmail und Google Drive bei Composio, falls nötig, und prüft die verwendeten Tools. Verschickt nichts.
   Start: npm run google */
import { DRIVE, GMAIL, TOOLS, composio, composioUserId, sitzung } from "../server/composio";

const MINUTEN = 10;
/** Nur Toolkits der Demo. Bitte ausschließlich das eigene Google-Testkonto verbinden. */

async function start() {
  for (const datei of [".env.local", ".env"]) {
    try {
      process.loadEnvFile(datei);
    } catch {
      // Datei fehlt, dann kommen die Werte aus der Umgebung
    }
  }

  for (const toolkit of [GMAIL, DRIVE]) {
    const s = await sitzung(toolkit);
    const { items } = await s.toolkits();
    if (items.find((t) => t.slug === toolkit)?.connection?.isActive) {
      console.log(`✓ ${toolkit} ist für „${composioUserId()}“ verbunden.`);
      continue;
    }
    const anfrage = await s.authorize(toolkit);
    console.log(`\n${toolkit}: Diesen Link öffnen und mit dem gewünschten Google-Konto anmelden (${MINUTEN} Minuten gültig):\n\n  ${anfrage.redirectUrl}\n`);
    await anfrage.waitForConnection(MINUTEN * 60_000);
    console.log(`✓ ${toolkit} verbunden.`);
  }

  let fehler = false;
  await Promise.all(
    Object.entries(TOOLS).map(async ([slug, parameter]) => {
      const tool = await composio().tools.getRawComposioToolBySlug(slug);
      const bekannt = Object.keys((tool.inputParameters?.properties ?? {}) as object);
      const fehlt = parameter.filter((p) => !bekannt.includes(p));
      if (fehlt.length) fehler = true;
      console.log(fehlt.length ? `✗ ${slug}: unbekannte Parameter ${fehlt.join(", ")}. Verfügbar: ${bekannt.join(", ")}` : `✓ ${slug} passt`);
    })
  );
  process.exit(fehler ? 1 : 0);
}

start().catch((err) => {
  console.error(`✗ ${(err as Error)?.message ?? err}`);
  process.exit(1);
});
