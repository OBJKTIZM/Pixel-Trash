// Draws a detailed model beside its baseline and measures the difference, in headless Chrome.
// Usage, from the repo root:
//   node experiments/baseline/tools/compare.mjs "food can"              the build in experiments/baseline/food-can/
//   node experiments/baseline/tools/compare.mjs "food can" food-can-opus  another build of the same object
//   node experiments/baseline/tools/compare.mjs "food can" --source     only the detailed model
// Add --quick for the pictures alone, with no measuring, while trying things out.
// Writes to models/ (ignored by git): <folder>-sheet.png, -near.png (and one for each version), -around.png, -outline.png, -hero.png, -back.png, -top.png, -below.png and <folder>.glb;
// and results/<folder>.json. Needs Google Chrome; set CHROME if it isn't in /Applications.
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../../scout/tools/serve.mjs";

const home = join(dirname(fileURLToPath(import.meta.url)), ".."), quick = process.argv.includes("--quick"), [object, second] = process.argv.slice(2).filter((a) => a !== "--quick");
if (!object) { console.error('Usage: node experiments/baseline/tools/compare.mjs "<object>" [folder | --source]'); process.exit(1); }
const slug = object.toLowerCase().replace(/[^a-z0-9]+/g, "-"), only = second === "--source", folder = only ? null : second || slug, name = folder || `${slug}-source`;
const port = 22000 + Math.floor(Math.random() * 20000), server = await serve(port), profile = join(tmpdir(), `baseline-${process.pid}`);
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
  const ev = async (f, ...args) => { const { result: r } = await call("Runtime.evaluate", { expression: `window.stage.${f}(${args.map((a) => JSON.stringify(a)).join(",")})`, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  for (const d of ["Runtime", "Page"]) await call(`${d}.enable`);
  await call("Page.navigate", { url: `http://localhost:${port}/experiments/baseline/tools/stage.html` });
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) { const r = await call("Runtime.evaluate", { expression: "!!window.stage?.ready", returnByValue: true }); ready = r.result.result?.value; if (!ready) await new Promise((r) => setTimeout(r, 150)); }
  if (!ready) throw new Error(`the stage didn't start: ${errors.join("; ")}`);
  const which = await ev("open", object, folder), out = join(home, "models"), result = { object, folder, made: {} };
  mkdirSync(out, { recursive: true }); mkdirSync(join(home, "results"), { recursive: true });
  const save = (suffix, url) => writeFileSync(join(out, `${name}-${suffix}.png`), Buffer.from(url.split(",")[1], "base64"));
  for (const k of quick ? [] : which) {
    const c = await ev("count", k), hidden = await ev("unseen", k), spare = await ev("spareFlat", k);
    result.made[k] = { ...c, unseen: hidden, spareFlat: spare };
    const list = (o) => (o.total ? `${o.total} (${Object.entries(o.by).map(([p, t]) => `${p} ${t}`).join(", ")})` : "0");
    console.log(`\n${k}: ${c.triangles} triangles, ${c.vertices} vertices, ${c.draws} draws, ${c.materials} materials, textures ${c.textures.join(", ")}, size ${c.sizeMm.join(" x ")} mm`);
    console.log(`  parts: ${c.parts.map(([p, t]) => `${p} ${t}`).join(", ")}`);
    console.log(`  never seen from any side (under 1% shows): ${list(hidden)}`);
    console.log(`  flat faces cut into more than they need: ${list(spare)}`);
    if (k !== "source") {
      const o = (result.made[k].outline = await ev("outline", k));
      console.log(`  outline against the detailed model, at the judging distance on a 1080p screen, 24 views: ${o.averageDiffer}% of its area differs, ${o.averageOver2}% by more than 2 px; farthest off ${o.averageFarthest} px on average, worst ${o.worst.map((w) => `${w.farthest} px (turn ${w.turn}, up ${w.up})`).join(", ")}`);
      if (k === "baseline") save("outline", await ev("overlay", k, o.worst));
    }
  }
  if (quick) for (const k of which) console.log(`${k}: ${(await ev("count", k)).triangles} triangles`);
  save("sheet", await ev("sheet")); save("near", await ev("near")); save("around", await ev("around"));
  for (const k of which) save(`near-${k}`, await ev("near", k));
  const main = only ? "source" : "baseline";
  for (const v of ["hero", "back", "top", "below"]) save(v, await ev("one", main, v));
  writeFileSync(join(out, `${name}.glb`), Buffer.from(await ev("glb", main), "base64"));
  result.errors = errors;
  if (errors.length) console.log(`\nerrors: ${errors.join("\n")}`);
  if (!quick) writeFileSync(join(home, "results", `${name}.json`), JSON.stringify(result, null, 1) + "\n");
  console.log(`\nPictures: experiments/baseline/models/${name}-sheet.png (all versions, textured and wire), -near.png (at the judging distance; -near-source.png, -near-baseline.png and -near-under.png are each alone, at full size), -around.png (the same distance from the front, the side and above), -outline.png, -hero.png, -back.png, -top.png, -below.png`);
} catch (e) { failed = true; console.error(`FAILED: ${e.message}`); } finally { stop(); }
process.exit(failed ? 1 : 0);
