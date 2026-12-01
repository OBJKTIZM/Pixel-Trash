// Checks the gallery and every demo page in headless Chrome: errors, every tool, zoom, shifting, resting, typing boxes, phone width.
// Usage: node tools/check.mjs [--parts 3] [--software] [--shots <folder>] [<id> ...]      "gallery" checks only the gallery
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { sleep, start } from "./chrome.mjs";
import { all, demos } from "./site.mjs";

const args = process.argv.slice(2), take = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const software = args.includes("--software"), shots = take("shots"), parts = Number(take("parts") || 3), slot = take("slot");
const asked = args.filter((a) => !a.startsWith("--")), ids = asked.length ? asked : ["gallery", ...demos.map((d) => d.id)];

if (slot === undefined) {      // split the work between several browsers
  const lists = Array.from({ length: Math.min(parts, ids.length) }, (_, k) => ids.filter((_, i) => i % parts === k));
  const results = [];
  await Promise.all(lists.map((list, k) => new Promise((done) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), "--slot", String(k), ...(software ? ["--software"] : []), ...(shots ? ["--shots", shots] : []), ...list], { stdio: ["ignore", "pipe", "inherit"] });
    let text = "";
    p.stdout.on("data", (d) => { text += d; });
    p.on("close", () => { for (const l of text.split("\n")) if (l.startsWith("{")) results.push(JSON.parse(l)); done(); });
  })));
  const missing = ids.filter((id) => !results.some((r) => r.id === id)), bad = results.filter((r) => r.problems.length);
  for (const r of bad) console.log(`${r.id}\n${r.problems.map((x) => `  - ${x}`).join("\n")}`);
  if (missing.length) console.log(`Not checked: ${missing.join(", ")}`);
  const typing = results.filter((r) => r.typing), inside = results.filter((r) => r.inside), busy = results.filter((r) => r.resting > 0), scroll = results.filter((r) => r.scrolls);
  console.log(`\n${results.length - bad.length} of ${ids.length} pass`);
  console.log(`To improve, not failures: ${typing.length} with typing boxes, ${inside.length} with tools outside the panel, ${scroll.length} that scroll, ${busy.length} that draw at rest (${busy.map((r) => r.id).join(", ") || "none"})`);
  process.exit(bad.length || missing.length ? 1 : 0);
}

const HOOKS = `
  window.__draws = 0; window.__gl = 0; window.__shift = 0; window.__who = new Set();
  for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) { const f = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { window.__draws++; return f.apply(this, a); }; }
  { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (/webgl/.test(t)) window.__gl++; return g.call(this, t, ...a); }; }
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__shift += e.value; for (const s of e.sources || []) window.__who.add(s.node?.id || s.node?.className?.toString() || s.node?.nodeName || "?"); } }).observe({ type: "layout-shift", buffered: true });
`;
const c = await start({ slot: Number(slot), software, before: HOOKS });
if (shots) mkdirSync(shots, { recursive: true });
const picture = async (name) => { if (shots) await c.shot(join(shots, `${name}.png`)); };
const ready = () => c.until("!!document.body?.dataset.ready", software ? 60 : 30);
// Follows the bar's icons frame by frame while something is clicked.
const stray = (q) => c.ev(`(async () => {
  const find = { mark: "#rail .mark", home: "#rail .item[data-k=home] svg", search: "#rail [data-do=search] svg", section: "#rail .list .item svg", foot: "#rail .foot .item svg" };
  const at = () => Object.values(find).map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top]; });
  const first = at(); let far = 0;
  document.querySelector(${JSON.stringify(q)}).click();
  for (let i = 0; i < 25; i++) { at().forEach((p, k) => { far = Math.max(far, Math.abs(p[0] - first[k][0]), Math.abs(p[1] - first[k][1])); }); await new Promise((r) => requestAnimationFrame(r)); }
  return far;
})()`);

async function gallery() {
  const problems = [];
  await c.view(1364, 860);
  await c.open("index.html");
  await c.until("document.images.length > 0");
  await sleep(1200);
  await picture("gallery");
  const r = await c.ev(`(async () => {
    const main = document.querySelector("main"); for (let y = 0; y < main.scrollHeight; y += 500) { main.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } await new Promise((r) => setTimeout(r, 800));
    const broken = [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src.split("/").pop());
    const links = [...document.querySelectorAll(".card a")].map((a) => a.href), dead = [];
    for (const l of links) if (!(await fetch(l, { method: "HEAD" }).catch(() => ({}))).ok && !(await fetch(l)).ok) dead.push(l);
    return { cards: document.querySelectorAll(".card").length, broken, links: links.length, dead, gl: window.__gl, shift: window.__shift };
  })()`);
  if (r.cards !== all.length) problems.push(`${r.cards} cards, expected ${all.length}`);
  if (r.links !== demos.length) problems.push(`${r.links} links, expected ${demos.length}`);
  if (r.broken.length) problems.push(`missing pictures: ${r.broken.join(", ")}`);
  if (r.dead.length) problems.push(`dead links: ${r.dead.join(", ")}`);
  if (r.gl) problems.push(`${r.gl} 3D renderers opened`);
  if (r.shift > 0.02) problems.push(`shifts while loading (${r.shift.toFixed(3)})`);
  for (const q of ["[data-do=fold]", "[data-do=fold]"]) { const far = await stray(q); if (far > 0.6) problems.push(`the bar's icons move ${far.toFixed(1)} px when it is minimized`); await sleep(250); }
  const s = await c.ev(`(async () => {
    const wait = () => new Promise((r) => setTimeout(r, 250)), out = [];
    document.querySelector("#rail .list .item").click(); await wait();
    if (document.querySelectorAll("section").length !== 1) out.push("choosing a section doesn't filter");
    document.querySelector("#rail [data-k=home].item").click(); await wait();
    if (document.querySelectorAll("section").length < 5) out.push("All demos doesn't show everything");
    document.querySelector("[data-do=search]").click(); await wait();
    const i = document.querySelector(".find input"); i.value = "can"; i.dispatchEvent(new Event("input")); await wait();
    if (!document.querySelector(".found a")) out.push("search finds nothing");
    document.querySelector(".find").close();
    for (const what of ["theme", "theme", "sort", "sort"]) { document.querySelector(\`[data-do=\${what}]\`).click(); await wait(); }
    return out;
  })()`);
  problems.push(...s, ...new Set(c.errors));
  c.errors.length = 0;
  await c.view(375, 812, { mobile: true });
  await c.open("index.html"); await c.until("document.images.length > 0"); await sleep(800);
  if (await c.ev("document.documentElement.scrollWidth > innerWidth + 1")) problems.push("scrolls sideways on a phone");
  await picture("gallery-phone");
  return { problems };
}

async function demo(id) {
  const problems = [], out = { problems };
  await c.view(1364, 860);
  await c.open(`demos/${id}/`);
  if (!(await ready())) { problems.push(`never finished loading. ${c.errors[0] || ""}`); return out; }
  await sleep(1300);
  await picture(id);
  const first = await c.ev(`({ failed: /couldn't load/.test(document.getElementById("stage").innerText), title: document.querySelector("h1").textContent, intro: document.getElementById("intro").textContent, about: document.getElementById("about").textContent, shift: window.__shift, who: [...window.__who], here: !!document.querySelector("#rail [aria-current]"),
    back: document.getElementById("close").href, typing: [...document.querySelectorAll("#stage input:not([type=range]):not([type=file]):not([type=color]):not([type=checkbox]), #stage textarea")].filter((x) => x.offsetParent).length,
    inside: [...document.querySelectorAll("#stage :is(button,input,select,textarea)")].filter((x) => x.offsetParent).length,
    scrolls: document.getElementById("stage").scrollHeight > document.getElementById("stage").clientHeight + 4,
    hidden: [...document.querySelectorAll("#tools :is(button,input)")].filter((x) => x.getBoundingClientRect().bottom > document.querySelector(".panel").getBoundingClientRect().bottom + 1).length,
    unnamed: [...document.querySelectorAll("button, input, select, textarea, a")].filter((x) => x.offsetParent && !(x.textContent.trim() || x.ariaLabel || x.title || x.labels?.length)).length })`);
  Object.assign(out, { typing: first.typing, inside: first.inside, scrolls: first.scrolls });
  if (first.failed) problems.push("the demo didn't load");
  if (!first.title || !first.intro || !first.about) problems.push("title, intro or the explanation is missing");
  if (!first.here) problems.push("its section isn't highlighted");
  if (!first.back.endsWith(`index.html#${id}`)) problems.push("the X doesn't lead back to its card");
  if (first.hidden) problems.push(`${first.hidden} tools below the panel's edge`);
  if (first.unnamed) problems.push(`${first.unnamed} controls have no name`);
  if (first.shift > 0.02) problems.push(`shifts while loading (${first.shift.toFixed(3)}: ${first.who.slice(0, 4).join(", ")})`);
  // Resting: how much it draws when nobody touches it
  const rest = await c.ev(`(async () => { const a = window.__draws; await new Promise((r) => setTimeout(r, 2000)); return window.__draws - a; })()`);
  out.resting = Math.round(rest / 2);
  // Zoom, if it has 3D windows
  const zoom = await c.ev(`(async () => {
    const e = [...document.querySelectorAll("#stage [data-zoom]")].find((x) => x.offsetParent);
    if (!e) return "none";
    e.scrollIntoView({ block: "nearest" });
    const b = e.getBoundingClientRect(), a = window.__draws, at = { bubbles: true, cancelable: true, ctrlKey: true, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 };
    for (let i = 0; i < 6; i++) e.dispatchEvent(new WheelEvent("wheel", { ...at, deltaY: -12 }));
    await new Promise((r) => setTimeout(r, 350));
    const drew = window.__draws > a;
    e.dispatchEvent(new MouseEvent("dblclick", at));
    await new Promise((r) => setTimeout(r, 200));
    return drew ? "ok" : "no";
  })()`);
  // The frame's own class names must not reach into an old demo.
  const clash = await c.ev(`(() => {
    const body = document.querySelector("#stage.old > .pt-body"), hit = new Set();
    if (!body) return [];
    const walk = (rules) => { for (const r of rules) { if (r.cssRules?.length && !r.selectorText) walk(r.cssRules); for (const sel of (r.selectorText || "").split(/,(?![^(]*\\))/)) { const last = sel.trim().split(/[ >+~]+/).pop(); if (!/\\.[a-z]/i.test(last) || /^\\.pt-|#stage|\\.fill|\\.page-/.test(sel.trim())) continue; try { if (body.querySelector(sel)) hit.add(sel.trim()); } catch {} } } };
    for (const sheet of document.styleSheets) if (/shell\\.css/.test(sheet.href || "")) walk(sheet.cssRules);
    return [...hit];
  })()`);
  if (clash.length) problems.push(`the frame's styles reach into the demo: ${clash.slice(0, 4).join(", ")}`);
  out.zoom = zoom;
  if (zoom === "no") problems.push("zooming draws nothing");
  // Panels
  for (const q of ["[data-do=fold]", "[data-do=fold]", "[data-do=tools]", "[data-do=tools]"]) { const far = await stray(q); if (far > 0.6) problems.push(`the bar's icons move ${far.toFixed(1)} px on ${q}`); await sleep(200); }
  // Every tool, in the panel and inside the demo
  const count = await c.ev(`document.querySelectorAll("#tools input[type=range], #stage input[type=range]").length`);
  for (let i = 0; i < count; i++) for (const end of ["min", "max", "mid"]) {
    await c.ev(`(() => { const r = document.querySelectorAll("#tools input[type=range], #stage input[type=range]")[${i}]; if (!r) return; r.value = ${JSON.stringify(end)} === "mid" ? (Number(r.min) + Number(r.max)) / 2 : r[${JSON.stringify(end)}]; r.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await sleep(120);
  }
  const buttons = await c.ev(`document.querySelectorAll("#tools button, #stage button").length`);
  for (let i = 0; i < Math.min(buttons, 90); i++) { await c.ev(`document.querySelectorAll("#tools button, #stage button")[${i}]?.click()`); await sleep(110); }
  await sleep(500);
  await picture(`${id}-used`);
  const after = await c.ev(`({ still: location.pathname.includes("/demos/${id}/"), failed: /couldn't load/.test(document.getElementById("stage").innerText) })`);
  if (!after.still) problems.push("a tool left the page");
  if (after.failed) problems.push("broke while its tools were used");
  problems.push(...new Set(c.errors.map((e) => e.slice(0, 220))));
  c.errors.length = 0;
  // Phone
  await c.view(375, 812, { scheme: "light", mobile: true });
  await c.open(`demos/${id}/`);
  if (!(await ready())) problems.push("never finished loading on a phone");
  await sleep(900);
  await picture(`${id}-phone`);
  const wide = await c.ev("document.documentElement.scrollWidth");
  if (wide > 376) problems.push(`scrolls sideways on a phone (${wide})`);
  problems.push(...new Set(c.errors.map((e) => `phone: ${e.slice(0, 200)}`)));
  return out;
}

for (const id of ids) {
  let r;
  try { r = id === "gallery" ? await gallery() : await demo(id); } catch (e) { r = { problems: [`check failed: ${String(e.message).slice(0, 200)}`] }; }
  console.log(JSON.stringify({ id, ...r }));
}
c.stop();
setTimeout(() => process.exit(), 300);
