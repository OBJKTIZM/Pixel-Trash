// Headless Chrome and the local server, for the other tools. Needs Google Chrome; set CHROME if it isn't in /Applications.
// Each `slot` keeps its own browser profile in the temp folder and reuses it, so several can run at once.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function start({ slot = 0, software = false, before = "" } = {}) {
  const port = 21000 + Math.floor(Math.random() * 30000), profile = join(tmpdir(), `pt-chrome-${process.pid}-${slot}`);
  mkdirSync(profile, { recursive: true });
  const server = spawn(process.execPath, [join(root, "tools/serve.mjs")], { env: { ...process.env, PORT: port }, stdio: "ignore" });
  const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ["--headless=new", `--user-data-dir=${profile}`, ...(software ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : []), "--remote-debugging-port=0", "--remote-allow-origins=*", "--no-first-run", "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] });
  const stop = () => { chrome.kill(); server.kill(); };
  for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { stop(); process.exit(130); });
  const wsUrl = await new Promise((ok) => { let b = ""; chrome.stderr.on("data", (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
  const tab = await (await fetch(wsUrl.replace("ws://", "http://").split("/devtools")[0] + "/json/new?about:blank", { method: "PUT" })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let n = 0;
  const waiting = new Map(), me = { port, errors: [], bytes: 0, requests: 0, stop };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data), p = m.params;
    if (m.id) return waiting.get(m.id)?.(m);
    if (m.method === "Runtime.exceptionThrown") me.errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(p.type)) me.errors.push(`${p.type}: ${p.args.map((a) => a.value ?? a.description).join(" ")}`);
    if (m.method === "Log.entryAdded" && p.entry.level === "error" && !/favicon/.test(p.entry.url || "")) me.errors.push(`${p.entry.text} ${p.entry.url || ""}`);
    if (m.method === "Network.loadingFinished") { me.bytes += p.encodedDataLength; me.requests++; }
  };
  me.call = (method, params = {}) => new Promise((r) => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  me.ev = async (expression) => {
    const { result: r, error } = await me.call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (error) throw new Error(error.message);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  me.view = async (width, height, { scheme = "dark", scale = 1, mobile = false } = {}) => {
    await me.call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
    await me.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
  };
  me.shot = async (file, options = {}) => writeFileSync(file, Buffer.from((await me.call("Page.captureScreenshot", { format: file.endsWith(".webp") ? "webp" : "png", ...options })).result.data, "base64"));
  me.open = async (path) => { me.errors.length = 0; await me.call("Page.navigate", { url: `http://localhost:${port}/site/${path}` }); };
  // Waits for an expression to be true. A page still loading counts as not yet.
  me.until = async (expression, seconds = 20) => { for (let i = 0; i < seconds * 5; i++) { try { if (await me.ev(expression)) return true; } catch { /* not there yet */ } await sleep(200); } return false; };
  for (const d of ["Runtime", "Log", "Page", "Network"]) await me.call(`${d}.enable`);
  await me.call("Page.setDownloadBehavior", { behavior: "deny" });
  if (before) await me.call("Page.addScriptToEvaluateOnNewDocument", { source: before });
  return me;
}
