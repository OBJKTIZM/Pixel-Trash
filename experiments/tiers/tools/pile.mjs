// Drops every object of the experiment into one heap, hundreds of times over, once for each step asked for, and says
// what each heap costs. Usage, from the repo root:
//   node experiments/tiers/tools/pile.mjs              400 things, at the far step and at the lowest
//   node experiments/tiers/tools/pile.mjs 1000 far lowest "one up"
// Writes models/pile-<step>.png (the whole heap) and models/pile-<step>-near.png (closer in), ignored by git, and
// results/pile.json. An object that hasn't got a step uses its lowest, and the run says so.
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../../scout/tools/serve.mjs";

const home = join(dirname(fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2);
const count = Number(args.find((a) => /^\d+$/.test(a)) || 400), asked = args.filter((a) => !/^\d+$/.test(a)), steps = asked.length ? asked : ["far", "lowest"];
const port = 22000 + Math.floor(Math.random() * 20000), server = await serve(port), profile = join(tmpdir(), `tiers-pile-${process.pid}`);
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--remote-allow-origins=*", "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const stop = () => { chrome.kill(); server.close(); try { rmSync(profile, { recursive: true, force: true }); } catch {} };
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { stop(); process.exit(130); });
let failed = false;
try {
  const wsUrl = await new Promise((ok) => { let b = ""; chrome.stderr.on("data", (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
  const tab = await (await fetch(wsUrl.replace("ws://", "http://").split("/devtools")[0] + "/json/new?about:blank", { method: "PUT" })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let n = 0; const waiting = new Map(), errors = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data), p = m.params; if (m.id) return waiting.get(m.id)?.(m);
    if (m.method === "Runtime.exceptionThrown") errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && p.type === "error") errors.push(p.args.map((a) => a.value ?? a.description).join(" ")); };
  const call = (method, params = {}) => new Promise((r) => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (f, ...a) => { const { result: r } = await call("Runtime.evaluate", { expression: `window.pile.${f}(${a.map((x) => JSON.stringify(x)).join(",")})`, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  for (const d of ["Runtime", "Page"]) await call(`${d}.enable`);
  await call("Page.navigate", { url: `http://localhost:${port}/experiments/tiers/tools/pile.html` });
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) { const r = await call("Runtime.evaluate", { expression: "!!window.pile?.ready", returnByValue: true }); ready = r.result.result?.value; if (!ready) await new Promise((r) => setTimeout(r, 150)); }
  if (!ready) throw new Error(`the pile page didn't start: ${errors.join("; ")}`);
  const out = join(home, "models"), result = { count, heaps: {} };
  mkdirSync(out, { recursive: true });
  const save = (name, url) => writeFileSync(join(out, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
  await ev("load", "lowest");
  console.log(`${await ev("plan", count)} things in the heap`);
  for (const step of steps) {
    const missing = step === "lowest" ? [] : await ev("load", step), slug = step.replace(/ /g, "-");
    const made = await ev("build", step);
    save(`pile-${slug}`, await ev("shot", 2.6)); save(`pile-${slug}-near`, await ev("shot", 1.9, 30, 14));
    const f = await ev("frame");
    result.heaps[step] = { ...made, drawCalls: f.calls, frameMs: Math.round(f.ms * 10) / 10, usedLowestFor: missing };
    console.log(`${step}: ${made.triangles} triangles in ${made.meshes} meshes, ${f.calls} draw calls, about ${f.ms.toFixed(1)} ms a frame here${missing.length ? `; no ${step} step yet, lowest used, for ${missing.join(", ")}` : ""}`);
  }
  result.errors = errors;
  if (errors.length) console.log(`\nerrors: ${errors.join("\n")}`);
  mkdirSync(join(home, "results"), { recursive: true }); writeFileSync(join(home, "results", "pile.json"), JSON.stringify(result, null, 1) + "\n");
  console.log(`\nPictures: experiments/tiers/models/pile-<step>.png (the whole heap) and pile-<step>-near.png (closer in)`);
} catch (e) { failed = true; console.error(`FAILED: ${e.message}`); } finally { stop(); }
process.exit(failed ? 1 : 0);
