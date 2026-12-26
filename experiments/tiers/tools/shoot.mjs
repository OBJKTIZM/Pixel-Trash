// Draws an object's tier steps (far, lowest, one up, two up) beside its old models and counts them, in headless Chrome.
// Usage, from the repo root:
//   node experiments/tiers/tools/shoot.mjs "stovetop kettle"            the build in experiments/tiers/stovetop-kettle/
//   node experiments/tiers/tools/shoot.mjs "stovetop kettle" kettle-2   another build of the same object
//   node experiments/tiers/tools/shoot.mjs "stovetop kettle" --old      only the old models
//   node experiments/tiers/tools/shoot.mjs --sheet                      only a picture of the shared damage sheet
//   node experiments/tiers/tools/shoot.mjs "cleaver" --root=textures      an object and build of another experiment, experiments/textures/
// Add --quick for the pictures and triangle counts alone, while trying things out.
// Writes to models/ (ignored by git): <folder>-sheet.png, -near.png, -around.png, -shadows.png, -far.png, -clean.png, -damage.png,
// -shared.png (damage from the shared sheet), -versus.png (both ways of doing each damage) and a
// GLB for each step; the pictures for the naming check, under names that give nothing away, in models/check/; and, on a full run,
// results/<folder>.json. Needs Google Chrome; set CHROME if it isn't in /Applications.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../../scout/tools/serve.mjs";

// --root=<experiment> reads experiments/<experiment>/sources.json and its folders, and writes its pictures and results there.
const root = (process.argv.find((a) => a.startsWith("--root=")) || "--root=tiers").slice(7);
const home = join(dirname(fileURLToPath(import.meta.url)), "..", "..", root), flags = ["--quick", "--old", "--sheet"];
const quick = process.argv.includes("--quick"), only = process.argv.includes("--old"), [object, second] = process.argv.slice(2).filter((a) => !flags.includes(a) && !a.startsWith("--root="));
const sheetOnly = process.argv.includes("--sheet");
if (!object && !sheetOnly) { console.error('Usage: node experiments/tiers/tools/shoot.mjs "<object>" [folder | --old] [--quick]'); process.exit(1); }
const slug = (object || "").toLowerCase().replace(/[^a-z0-9]+/g, "-"), folder = only ? null : second || slug, name = folder || `${slug}-old`;
const port = 22000 + Math.floor(Math.random() * 20000), server = await serve(port), profile = join(tmpdir(), `tiers-${process.pid}`);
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
  await call("Page.navigate", { url: `http://localhost:${port}/experiments/tiers/tools/stage.html?root=${root}` });
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) { const r = await call("Runtime.evaluate", { expression: "!!window.stage?.ready", returnByValue: true }); ready = r.result.result?.value; if (!ready) await new Promise((r) => setTimeout(r, 150)); }
  if (!ready) throw new Error(`the stage didn't start: ${errors.join("; ")}`);
  const out = join(home, "models");
  mkdirSync(out, { recursive: true });
  if (sheetOnly) { writeFileSync(join(out, "damage-sheet.png"), Buffer.from((await ev("sheetPicture")).split(",")[1], "base64")); console.log(`Picture: experiments/${root}/models/damage-sheet.png`); if (errors.length) console.log(`errors: ${errors.join("\n")}`); stop(); process.exit(0); }
  const which = await ev("open", object, folder), steps = await ev("steps"), result = { object, folder, made: {} };
  const save = (suffix, url) => url && writeFileSync(join(out, `${name}-${suffix}.png`), Buffer.from(url.split(",")[1], "base64"));
  const list = (o) => (o.total ? `${o.total} (${Object.entries(o.by).map(([p, t]) => `${p} ${t}`).join(", ")})` : "0");
  const kinds = await ev("kinds"), shares = await ev("shares");
  for (const [set, list, title] of [["damage", kinds, "damage, own texture"], ["shared", shares, "damage, shared sheet"]]) {
    if (!list.length) continue;
    const base = (await ev("count", "lowest")).triangles; result[set] = {};
    for (const k of list) { const c = await ev("count", k), d = c.triangles - base, t = await ev("newTextures", k), sign = (v) => `${v < 0 ? "" : "+"}${v}`;
      result[set][k.slice(8)] = { triangles: c.triangles, added: d, draws: c.draws, drawsAdded: t.draws, newTextures: t.list, newTexturePixels: t.pixels, usesSheet: t.usesSheet, parts: c.parts };
      console.log(`${title}, ${k.slice(8)}: ${c.triangles} triangles (${sign(d)}), draws ${sign(t.draws)}, new textures: ${t.list.length ? `${t.list.join(", ")} = ${t.pixels.toLocaleString("en")} pixels` : "none"}${t.usesSheet ? ", uses the shared sheet" : ""}`); } }
  for (const k of which) {
    const c = await ev("count", k);
    result.made[k] = c;
    if (quick || !steps.includes(k)) { console.log(`${k}: ${c.triangles} triangles`); continue; }
    const hidden = await ev("unseen", k), spare = await ev("spareFlat", k);
    Object.assign(result.made[k], { unseen: hidden, spareFlat: spare });
    console.log(`\n${k}: ${c.triangles} triangles, ${c.vertices} vertices, ${c.draws} draws, ${c.materials} materials, textures ${c.textures.join(", ")}, size ${c.sizeMm.join(" x ")} mm`);
    console.log(`  parts: ${c.parts.map(([p, t]) => `${p} ${t}`).join(", ")}`);
    console.log(`  never seen from any side (under 1% shows): ${list(hidden)}`);
    console.log(`  flat faces cut into more than they need: ${list(spare)}`);
  }
  save("sheet", await ev("sheet")); save("near", await ev("near")); save("around", await ev("around")); save("shadows", await ev("shadows"));
  save("far", await ev("far")); save("clean", await ev("clean")); save("damage", await ev("damage")); save("shared", await ev("damage", 360, "shared")); save("versus", await ev("versus")); save("ages", await ev("aged"));
  // The naming check: one model alone, under a name that says nothing about it. The far step is drawn as far() draws it.
  mkdirSync(join(out, "check"), { recursive: true });
  const checks = [], check = (what, url) => { const code = createHash("sha1").update(`${name} ${what}`).digest("hex").slice(0, 6);
    writeFileSync(join(out, "check", `${code}.png`), Buffer.from(url.split(",")[1], "base64")); checks.push(`  ${what}: experiments/${root}/models/check/${code}.png`); };
  for (const k of steps) check(k, k === "far" ? await ev("far", k, [[35, 22]]) : await ev("near", k, [[35, 22]]));
  for (const k of steps.filter((k) => k === "far" || k === "lowest")) check(`${k}, black shadow`, await ev("one", k, "hero", 600, 2));
  if (steps.includes("lowest")) check("lowest, black shadow from above", await ev("one", "lowest", "top", 600, 2));   // a flat thing shows its outline from above
  for (const k of [...kinds, ...shares]) check(k, await ev("near", k, [[35, 22]]));
  for (const k of steps) writeFileSync(join(out, `${name}-${k.replace(/ /g, "-")}.glb`), Buffer.from(await ev("glb", k), "base64"));
  result.errors = errors;
  if (errors.length) console.log(`\nerrors: ${errors.join("\n")}`);
  if (!quick && !only) { mkdirSync(join(home, "results"), { recursive: true }); writeFileSync(join(home, "results", `${name}.json`), JSON.stringify(result, null, 1) + "\n"); }
  console.log(`\nPictures: experiments/${root}/models/${name}-sheet.png (every model: textured, wire, black shadow, back, top and from below), -near.png (at the judging distance, two angles), -around.png (the same distance from the front, the side and above), -shadows.png (each model as a black shadow, turned through eight views), -far.png (every step at ten times the judging distance, enlarged), -clean.png (each step with and without wear), -damage.png (the lowest step with each kind of damage, each with a texture of its own), -shared.png (the same from the shared sheet), -versus.png (both ways, one above the other), -ages.png (the lowest step at each age the model offers)`);
  console.log(`For the naming check, one model alone under a name that gives nothing away:\n${checks.join("\n")}`);
} catch (e) { failed = true; console.error(`FAILED: ${e.message}`); } finally { stop(); }
process.exit(failed ? 1 : 0);
