// Draws, measures and exports today's paper cup and the four rungs, alone and in a row, in headless Chrome.
// Copied from experiments/scout/tools/shoot.mjs (2026-12-08).
// Usage, from the repo root:
//   node experiments/cup-detail/tools/shoot.mjs            every model and the row
//   node experiments/cup-detail/tools/shoot.mjs "rung 3"   one model
// Writes models/<object>.glb and models/<object>-<view>.png, and models/row-<view>.png (ignored by git),
// and the measurements into results/cup.json. Needs Google Chrome; set CHROME if it isn't in /Applications.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";

const here = dirname(fileURLToPath(import.meta.url)), home = join(here, "..");
const ALL = ["today", "rung 1", "rung 2", "rung 3", "rung 4"];
const asked = process.argv.slice(2), objects = asked.length ? asked : ALL, withRow = !asked.length;
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const port = 22000 + Math.floor(Math.random() * 20000), server = await serve(port);
const profile = join(tmpdir(), `cup-detail-${process.pid}`);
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

const out = join(home, "models"), resultsFile = join(home, "results", "cup.json");
mkdirSync(out, { recursive: true }); mkdirSync(dirname(resultsFile), { recursive: true });
const results = {};
let failed = 0;

async function open() {
  errors.length = 0;
  await call("Page.navigate", { url: `http://localhost:${port}/experiments/cup-detail/tools/stage.html` });
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) { try { ready = await ev("!!window.stage?.ready"); } catch {} if (!ready) await new Promise((r) => setTimeout(r, 150)); }
  if (!ready) throw new Error(`the stage didn't start: ${errors.join("; ")}`);
}
async function shots(name, views) {
  for (const view of views) {
    const url = await ev(`window.stage.shoot(${JSON.stringify(view)})`);
    writeFileSync(join(out, `${name}-${view}.png`), Buffer.from(url.split(",")[1], "base64"));
  }
}

try {
  for (const object of objects) {
    try {
      await open();
      const info = await ev(`window.stage.load(${JSON.stringify(object)})`);
      await shots(slug(object), await ev("window.stage.views"));
      writeFileSync(join(out, `${slug(object)}.glb`), Buffer.from(await ev("window.stage.glb()"), "base64"));
      results[object] = { ...info, errors: [...errors] };
      const parts = Object.entries(info.parts).map(([k, v]) => `${k} ${v}`).join(", ");
      console.log(`${object}: ${info.triangles} triangles (${parts}), ${info.draws} draws, textures ${info.textures.map((x) => x.slot).join(", ") || "none"}, size ${info.sizeMm.join(" x ")} mm${errors.length ? `, ERRORS: ${errors.join("; ")}` : ""}`);
    } catch (err) {
      failed++;
      results[object] = { object, failed: String(err.message || err).split("\n")[0], errors: [...errors] };
      console.log(`${object}: FAILED, ${results[object].failed}`);
    }
  }
  if (withRow) {
    await open();
    await ev("window.stage.row()");
    await shots("row", ["hero", "hero-wire", "top", "top-wire", "low"]);
    const url = await ev("window.stage.lineup()");
    writeFileSync(join(out, "row-near.png"), Buffer.from(url.split(",")[1], "base64"));
    console.log(`row: ${errors.length ? `ERRORS: ${errors.join("; ")}` : "ok"}`);
  }
} finally {
  if (withRow) writeFileSync(resultsFile, JSON.stringify(results, null, 2) + "\n");
  stop();
}
console.log(`Pictures and GLB files are in experiments/cup-detail/models/`);
process.exit(failed ? 1 : 0);
