// Draws, measures and exports the prompt-variants models on the stage, in headless Chrome. Copied from scout's shoot.mjs (2026-12-09), so the pictures match.
// Usage, from the repo root:
//   node experiments/prompt-variants/tools/shoot.mjs couch "work boot"
//   node experiments/prompt-variants/tools/shoot.mjs all
// Writes models/<object>.glb, <object>-<view>.png and <object>-<view>-wire.png (ignored by git), and each model's measurements into results/variants.json.
// Needs Google Chrome; set CHROME if it isn't in /Applications.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";

const here = dirname(fileURLToPath(import.meta.url)), home = join(here, "..");
const level = "bare", asked = process.argv.slice(2);
const sources = JSON.parse(readFileSync(join(here, "sources.json"), "utf8"));
if (!asked.length) {
  console.error("Usage: node experiments/prompt-variants/tools/shoot.mjs <object ...|all>");
  process.exit(1);
}
const objects = asked[0] === "all" ? Object.keys(sources) : asked;
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const port = 22000 + Math.floor(Math.random() * 20000), server = await serve(port);
const profile = join(tmpdir(), `prompt-variants-${process.pid}`);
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

const out = join(home, "models"), resultsFile = join(home, "results", "variants.json");
mkdirSync(out, { recursive: true }); mkdirSync(dirname(resultsFile), { recursive: true });
const results = existsSync(resultsFile) ? JSON.parse(readFileSync(resultsFile, "utf8")) : {};
let failed = 0;
try {
  for (const object of objects) {
    errors.length = 0;
    await call("Page.navigate", { url: `http://localhost:${port}/experiments/prompt-variants/tools/stage.html` });
    let ready = false;
    for (let i = 0; i < 100 && !ready; i++) { try { ready = await ev("!!window.stage?.ready"); } catch {} if (!ready) await new Promise((r) => setTimeout(r, 150)); }
    try {
      if (!ready) throw new Error(`the stage didn't start: ${errors.join("; ")}`);
      const info = await ev(`window.stage.load(${JSON.stringify({ level, object })})`);
      for (const view of await ev("window.stage.views")) {
        const url = await ev(`window.stage.shoot(${JSON.stringify(view)})`);
        writeFileSync(join(out, `${slug(object)}-${view}.png`), Buffer.from(url.split(",")[1], "base64"));
        const wired = await ev(`window.stage.shoot(${JSON.stringify(view)}, true)`);   // the same view with the wireframe on
        writeFileSync(join(out, `${slug(object)}-${view}-wire.png`), Buffer.from(wired.split(",")[1], "base64"));
      }
      writeFileSync(join(out, `${slug(object)}.glb`), Buffer.from(await ev("window.stage.glb()"), "base64"));
      results[object] = { ...info, errors: [...errors] };
      const t = info.textures.map((x) => x.size.join("x")).join(", ") || "none";
      console.log(`${level} / ${object}: ${info.triangles} triangles, ${info.meshes} meshes, ${info.draws} draws, ${info.materials.length} materials, textures ${t}, size ${info.sizeMm.join(" x ")} mm${errors.length ? `, ${errors.length} errors` : ""}`);
    } catch (err) {
      failed++;
      results[object] = { level, object, failed: String(err.message || err).split("\n")[0], errors: [...errors] };
      console.log(`${level} / ${object}: FAILED, ${results[object].failed}`);
    }
  }
} finally {
  writeFileSync(resultsFile, JSON.stringify(results, null, 2) + "\n");
  stop();
}
console.log(`Shots and GLB files are in experiments/prompt-variants/models/`);
process.exit(failed ? 1 : 0);
