/* Schickt Anfragen durch die echten Schnittstellen (api/*.js). PROBELAUF=1, es geht nichts nach außen. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { beforeEach, test } from "node:test";
import { bewerbungen, kontakt } from "./beispiele";

const laden = async (name: string) => (await import(`../api/${name}.js`)).default;
const api: Record<string, (req: unknown, res: unknown) => Promise<void>> = { bewerbung: await laden("bewerbung"), kontakt: await laden("kontakt"), rechnung: await laden("rechnung") };
const daten: Record<string, object> = { bewerbung: (await bewerbungen()).ausbildung, kontakt: await kontakt(), rechnung: {} };

let ip = 0;
async function sende(name: string, { body = {}, kopf = {}, method = "POST" }: { body?: unknown; kopf?: Record<string, string>; method?: string } = {}) {
  const inhalt = typeof body === "string" ? body : JSON.stringify({ ...daten[name], firma_url: "", ausfuellzeitMs: 9000, ...(body as object) });
  let status = 0, antwort: { ok?: boolean; error?: string; meldung?: string } = {};
  const res = { setHeader() {}, status: (c: number) => ((status = c), res), json: (d: object) => void (antwort = d) };
  await api[name]({ method, headers: { host: "demo.example", origin: "https://demo.example", "x-forwarded-for": `10.0.0.${ip}`, ...kopf }, body: inhalt }, res);
  return { status, ok: antwort.ok, text: antwort.error ?? antwort.meldung ?? "" };
}
beforeEach(() => {
  ip++;
  Object.assign(process.env, { PROBELAUF: "1", DEMO_POSTFACH: "test@example.com" });
  for (const n of ["VERCEL", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "TRIGGER_SECRET_KEY"]) delete process.env[n];
});

for (const name of ["bewerbung", "kontakt", "rechnung"]) {
  test(`${name}: fremde Seite, Spam-Feld, zu schnell, kein JSON, GET`, async () => {
    assert.equal((await sende(name, { kopf: { origin: "https://fremd.example" } })).status, 403);
    assert.equal((await sende(name, { kopf: { origin: "" } })).status, 403);
    assert.match((await sende(name, { body: { firma_url: "x" } })).text, /Spam/);
    assert.match((await sende(name, { body: { ausfuellzeitMs: 500 } })).text, /schnell/);
    assert.equal((await sende(name, { body: "{kaputt" })).status, 400);
    assert.equal((await sende(name, { method: "GET" })).status, 405);
  });
}
for (const name of ["bewerbung", "kontakt"]) {
  test(`${name}: gültige Sendung klappt, die sechste in 10 Minuten nicht`, async () => {
    for (let i = 0; i < 5; i++) assert.deepEqual((await sende(name)).status, 200);
    assert.equal((await sende(name)).status, 429);
  });
  test(`${name}: ohne DEMO_POSTFACH wird nichts verschickt`, async () => {
    delete process.env.DEMO_POSTFACH;
    assert.equal((await sende(name)).status, 503);
  });
}
test("Online ohne Upstash oder bei Ausfall wird nichts verschickt", async () => {
  delete process.env.PROBELAUF;
  Object.assign(process.env, { VERCEL: "1", COMPOSIO_API_KEY: "x", COMPOSIO_USER_ID: "x" });
  assert.equal((await sende("kontakt")).status, 503);
  Object.assign(process.env, { UPSTASH_REDIS_REST_URL: "http://127.0.0.1:9", UPSTASH_REDIS_REST_TOKEN: "x" });
  assert.equal((await sende("kontakt")).status, 503);
  delete process.env.VERCEL;
});
test("Zu große Anfrage", async () => assert.equal((await sende("kontakt", { kopf: { "content-length": "4000000" } })).status, 413));
test("Mit Upstash zählt die Datenbank, nicht der Speicher", async () => {
  const zaehler = new Map<string, number>(), befehle: string[][] = [];
  const server = createServer(async (req, res) => {
    let text = "";
    for await (const teil of req) text += teil;
    const liste = JSON.parse(text) as string[][];
    befehle.push(...liste);
    const n = (zaehler.get(liste[0][1]) ?? 0) + 1;
    zaehler.set(liste[0][1], n);
    res.setHeader("content-type", "application/json").end(JSON.stringify([{ result: n }, { result: 1 }]));
  });
  await new Promise<void>((gut) => server.listen(0, "127.0.0.1", gut));
  Object.assign(process.env, { UPSTASH_REDIS_REST_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, UPSTASH_REDIS_REST_TOKEN: "x" });
  try {
    for (let i = 0; i < 5; i++) assert.equal((await sende("kontakt")).status, 200);
    assert.equal((await sende("kontakt")).status, 429);
    assert.deepEqual(befehle.slice(0, 2).map((b) => [String(b[0]).toUpperCase(), ...b.slice(2).map(String)]), [["INCR"], ["EXPIRE", "600", "NX"]]);
    assert.ok(!JSON.stringify(befehle).includes("10.0.0."), "IP-Adresse darf nicht gespeichert werden");
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
