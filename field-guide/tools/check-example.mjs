// Opens examples in headless Chrome, uses every control, and reports problems.
// Usage: node tools/check-example.mjs <output-folder> <card-id> [<card-id> ...]
// Needs Google Chrome. Set CHROME to its path if it isn't in /Applications.
// Saves screenshots: <id>-card, <id>-open (light), <id>-used (after the controls), <id>-phone (dark).
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [out, ...ids] = process.argv.slice(2);
if (!out || !ids.length) { console.error("Usage: node tools/check-example.mjs <output-folder> <card-id> ..."); process.exit(2); }
mkdirSync(out, { recursive: true });
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = 20000 + Math.floor(Math.random() * 20000);
const server = spawn(process.execPath, [join(root, "tools/serve.mjs")], { env: { ...process.env, PORT: port }, stdio: "ignore" });
const profile = mkdtempSync(join(tmpdir(), "pt-check-"));
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--user-data-dir=" + profile, "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--remote-debugging-port=0", "--remote-allow-origins=*", "--no-first-run", "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"] });
const stop = (code) => { chrome.kill(); server.kill(); setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(code); }, 400); };
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => stop(130));
setTimeout(() => { console.error("Timed out"); stop(3); }, 60000 + ids.length * 90000);

const wsUrl = await new Promise((ok) => { let b = ""; chrome.stderr.on("data", (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
const base = wsUrl.replace("ws://", "http://").split("/devtools")[0];
const tab = await (await fetch(base + "/json/new?about:blank", { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let n = 0, errors = [];
const waiting = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) return waiting.get(m.id)?.(m);
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.type + ": " + m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/favicon/.test(m.params.entry.url || "")) errors.push(m.params.entry.text + " " + (m.params.entry.url || ""));
};
const call = (method, params = {}) => new Promise((r) => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async (expression) => {
  const { result: r } = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (name) => writeFileSync(join(out, name + ".png"), Buffer.from((await call("Page.captureScreenshot", { format: "png" })).result.data, "base64"));
for (const d of ["Runtime", "Log", "Page"]) await call(d + ".enable");
await call("Page.setDownloadBehavior", { behavior: "deny" });      // download buttons get clicked too
const view = async (width, height, mobile, scheme) => {
  await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
};
const load = async (id) => {
  await call("Page.navigate", { url: `http://localhost:${port}/site/` });
  await sleep(600);
  for (let i = 0; i < 60 && !(await ev(`document.readyState === "complete" && !!document.querySelector(".card")`)); i++) await sleep(300);
  // Mounts the module directly, so a card can be checked before it is registered.
  await ev(`(async () => {
    const q = document.getElementById("q"); q.value = ""; q.dispatchEvent(new Event("input"));
    const card = document.getElementById(${JSON.stringify(id)}); if (!card) throw new Error("no such card");
    card.scrollIntoView({ block: "center" });
    const stage = card.querySelector(".stage");
    await new Promise((r) => setTimeout(r, 1500));
    if (!stage.querySelector(".pt-open")) {
      stage.querySelector(".ph")?.remove();
      await (await import("./examples/" + ${JSON.stringify(id)} + ".js")).mount(stage);
    }
    await new Promise((r) => setTimeout(r, 400));
  })()`);
};
const open = async (id) => {
  await ev(`document.getElementById("${id}").querySelector(".pt-open").click()`);
  await sleep(3000);
  for (let i = 0; i < 40 && await ev(`[...document.querySelectorAll("dialog .pt-status")].some((x) => /^Loading/.test(x.textContent))`); i++) await sleep(500);
};

let bad = 0;
for (const id of ids) {
  errors = [];
  const problems = [];
  try {
    await view(1300, 1200, false, "light");
    await load(id);
    await shot(id + "-card");
    await open(id);
    await shot(id + "-open");
    const text = await ev(`document.querySelector("dialog")?.innerText || ""`);
    if (/couldn't load/.test(text)) problems.push("the example didn't load");
    const controls = await ev(`(() => {
      const d = document.querySelector("dialog");
      return { buttons: [...d.querySelectorAll(".pt-bar button, .pt-knobs button, .pt-body button")].map((b) => b.textContent.trim()), ranges: d.querySelectorAll("input[type=range]").length, unlabeled: [...d.querySelectorAll("button, input, select, textarea")].filter((x) => !(x.textContent.trim() || x.ariaLabel || x.title || x.labels?.length)).length };
    })()`);
    if (controls.unlabeled) problems.push(controls.unlabeled + " controls have no label");
    for (let i = 0; i < controls.ranges; i++) for (const end of ["min", "max", "mid"]) {
      await ev(`(() => { const r = document.querySelectorAll("dialog input[type=range]")[${i}]; if (!r) return; r.value = ${JSON.stringify(end)} === "mid" ? (Number(r.min) + Number(r.max)) / 2 : r[${JSON.stringify(end)}]; r.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await sleep(200);
    }
    for (let i = 0; i < controls.buttons.length; i++) {
      await ev(`document.querySelector("dialog")?.querySelectorAll(".pt-bar button, .pt-knobs button, .pt-body button")[${i}]?.click()`);
      await sleep(200);
    }
    await sleep(600);
    await shot(id + "-used");
    await ev(`[...document.querySelectorAll("dialog")].forEach((d) => d.close())`);
    await sleep(500);
    const left = await ev(`document.querySelectorAll("dialog, .pt-viewer, body > canvas").length`);
    if (left) problems.push(left + " leftovers after closing");
    for (let i = 0; i < 5; i++) { await ev(`document.getElementById("${id}").querySelector(".pt-open").click()`); await sleep(250); await ev(`document.querySelectorAll("dialog").forEach((d) => d.close())`); await sleep(120); }
    await view(375, 812, true, "dark");
    await load(id);
    await open(id);
    await shot(id + "-phone");
    const [sw, cw] = await ev(`(() => { const d = document.querySelector("dialog"); return [d.scrollWidth, d.clientWidth]; })()`);
    if (sw > cw + 1) problems.push(`scrolls sideways on a phone (${sw} > ${cw})`);
    console.log(`${id}: buttons [${controls.buttons.join(", ")}] sliders ${controls.ranges}`);
  } catch (err) { problems.push(String(err.message || err)); }
  problems.push(...new Set(errors));
  if (problems.length) bad++;
  console.log(problems.length ? `  PROBLEMS\n   - ${problems.join("\n   - ")}` : "  ok");
}
stop(bad ? 1 : 0);
