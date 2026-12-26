// Opens a page of this repo in headless Chrome and lets a script call functions on it. Copied from tiers' shoot.mjs.
// Needs Google Chrome; set CHROME if it isn't in /Applications.
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serve } from "../../scout/tools/serve.mjs";

export async function open(path, ready) {
  const port = 22000 + Math.floor(Math.random() * 20000), server = await serve(port), profile = join(tmpdir(), `textures-colour-${process.pid}-${port}`);
  const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--remote-allow-origins=*", "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const stop = () => { chrome.kill(); server.close(); server.closeAllConnections?.(); try { rmSync(profile, { recursive: true, force: true }); } catch {} };
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { stop(); process.exit(130); });
  const wsUrl = await new Promise((ok) => { let b = ""; chrome.stderr.on("data", (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
  const tab = await (await fetch(wsUrl.replace("ws://", "http://").split("/devtools")[0] + "/json/new?about:blank", { method: "PUT" })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let n = 0; const waiting = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); } };
  const call = (method, params = {}) => new Promise((r) => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const evaluate = async (expression) => { const { result: r } = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split("\n")[0]); return r.result.value; };
  // Loads the page afresh: also done between groups of models, so memory doesn't pile up.
  const load = async () => { await call("Page.navigate", { url: `http://localhost:${port}${path}` });
    for (let i = 0; i < 100; i++) { await new Promise((r) => setTimeout(r, 100)); if (await evaluate(`!!(${ready})`).catch(() => false)) return; } throw new Error("the page didn't start"); };
  await call("Runtime.enable"); await call("Page.enable"); await load();
  return { evaluate, load, stop };
}
