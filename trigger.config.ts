import { defineConfig } from "@trigger.dev/sdk";
import { additionalFiles, syncEnvVars } from "@trigger.dev/build/extensions/core";

/** Diese Werte überträgt „npm run rechnung:deploy“ aus der .env-Datei als Secret in die Cloud. */
const FUER_DIE_CLOUD = ["COMPOSIO_API_KEY", "COMPOSIO_USER_ID", "DEMO_POSTFACH"];

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF ?? "",
  dirs: ["./rechnung/trigger"],
  maxDuration: 300,
  // Arbeitsordner = Build-Ordner, dann liegen die Schriften lokal und online am selben Ort
  legacyDevProcessCwdBehaviour: false,
  retries: {
    enabledInDev: false,
    default: { maxAttempts: 3, factor: 2, minTimeoutInMs: 1000, maxTimeoutInMs: 10_000, randomize: true },
  },
  build: {
    // react-pdf liest Schrift- und Farbprofile neben dem eigenen Code, libxml2 ist WebAssembly: beides nicht bündeln
    // undici verliert gebündelt seine benannten Exporte, dann scheitert der PDF-Upload zu Composio („Agent is not a constructor“)
    external: ["@react-pdf/renderer", "@stackforge-eu/factur-x", "libxml2-wasm", "undici"],
    extensions: [
      additionalFiles({ files: ["./assets/fonts/**"] }),
      syncEnvVars(() => {
        const fehlt = FUER_DIE_CLOUD.filter((name) => !process.env[name]?.trim());
        if (fehlt.length) throw new Error(`Für den Deploy fehlt in der .env-Datei: ${fehlt.join(", ")}`);
        return FUER_DIE_CLOUD.map((name) => ({ name, value: process.env[name]!, isSecret: true }));
      }),
    ],
  },
});
