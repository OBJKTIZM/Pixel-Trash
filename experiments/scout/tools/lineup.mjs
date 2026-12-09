// Draws several scout models side by side at true scale, in headless Chrome, so a batch can be judged as a set. Added 2026-12-08.
// Usage, from the repo root:
//   node experiments/scout/tools/lineup.mjs tableware "paper plate" "plastic fork" ...
// The first word names the lineup. Writes models/lineup-<name>-front.png, -top.png and -hero.png (ignored by git),
// and prints each object's measured size. A drink can's size (66 by 122 mm) always stands first, as a known size.
// Needs Google Chrome; set CHROME if it isn't in /Applications.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";

const here = dirname(fileURLToPath(import.meta.url)), home = join(here, "..");
const [name, ...objects] = process.argv.slice(2);
if (!objects.length) {
  console.error("Usage: node experiments/scout/tools/lineup.mjs <lineup name> <object ...>");
  process.exit(1);
}
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const port = 22000 + Math.floor(Math.random() * 20000), server = await serve(port);
const profile = join(tmpdir(), `scout-lineup-${process.pid}`);
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--remote-allow-origins=*", "--no-first-run", "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"] });
const stop = () => { chrome.kill(); server.close(); setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} }, 0); };
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { stop(); process.exit(130); });

const wsUrl = await new Promise((ok) => { let b = ""; chrome.stderr.on("data", (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
const tab = await (await fetch(wsUrl.replace("ws://", "http://").split("/devtools")[0] + "/json/new?about:blank", { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let n = 0;
const waiting = new Map(), errors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data), p = m.params;
  if (m.id) return waiting.get(m.id)?.(m);
  if (m.method === "Runtime.exceptionThrown") errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
  if (m.method === "Runtime.consoleAPICalled" && p.type === "error") errors.push(p.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Log.entryAdded" && p.entry.level === "error" && !/favicon/.test(p.entry.url || "")) errors.push(`${p.entry.text} ${p.entry.url || ""}`);
};
const call = (method, params = {}) => new Promise((r) => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async (expression) => {
  const { result: r } = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
for (const d of ["Runtime", "Page", "Log"]) await call(`${d}.enable`);

const out = join(home, "models");
mkdirSync(out, { recursive: true });
let failed = 0;
try {
  await call("Page.navigate", { url: `http://localhost:${port}/experiments/scout/tools/lineup.html` });
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) { try { ready = await ev("!!window.lineup?.ready"); } catch {} if (!ready) await new Promise((r) => setTimeout(r, 150)); }
  if (!ready) throw new Error(`the lineup didn't start: ${errors.join("; ")}`);
  const sizes = await ev(`window.lineup.load(${JSON.stringify(objects)})`);
  for (const view of await ev("window.lineup.views")) {
    const url = await ev(`window.lineup.shoot(${JSON.stringify(view)})`);
    writeFileSync(join(out, `lineup-${slug(name)}-${view}.png`), Buffer.from(url.split(",")[1], "base64"));
  }
  for (const s of sizes) console.log(`${s.name}: ${s.sizeMm.join(" x ")} mm`);
  if (errors.length) { failed++; console.log(`${errors.length} errors: ${errors.join("; ")}`); }
} catch (err) {
  failed++;
  console.log(`FAILED, ${String(err.message || err).split("\n")[0]}`);
} finally {
  stop();
}
console.log(`Pictures are experiments/scout/models/lineup-${slug(name)}-front.png, -top.png and -hero.png`);
process.exit(failed ? 1 : 0);
