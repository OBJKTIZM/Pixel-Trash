/* CI builds: a commit walked through to publishing, one step at a time. The steps in the middle really run here, on a real model file. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { disposeScene, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { turner } from "./lib/b08-kit.js";
import { runChecks } from "./lib/b13-checks.js";
import { kb, readGlb } from "./lib/b13-glb.js";
import { freeMarks, grid, marksFor } from "./lib/b13-marks.js";
import { sceneOf } from "./lib/b13-view.js";
import { codeOf, gzipSize } from "./lib/b05-kit.js";
import { STYLE, calm, canvasOf, chip, el, makePhotos, num, sample } from "./lib/b15-kit.js";
import { FLOW, makeFlow } from "./lib/b15-flow.js";
import { loadUpright, modelOf } from "./lib/b15-models.js";

const COMMITS = [["milk", "Add milk carton", "4b1e0a7"], ["cup", "Add coffee cup", "9d27c35"], ["spray", "Add spray bottle", "c08f61e"], ["tv", "Add television", "e7a3b92"]];
const BEFORE = ["can", "pizza"];          // already in the library, both pass every gate
const STEPS = [{ name: "Commit", mock: "Sample" }, { name: "Read the model" }, { name: "Gates" }, { name: "Render" }, { name: "Rebuild library" }, { name: "Build site page" }, { name: "Publish", mock: "Drawn only" }];

const CSS = `${STYLE}${FLOW}
.b15-ci .side{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:12px;align-items:start}
.b15-ci .gate{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:12px}
.b15-ci .gate canvas{width:100%;height:300px;border-radius:10px;background:var(--g2)}
.b15-ci .checks{display:grid;gap:3px}
.pt-lesson .b15-ci .checks button{display:grid;grid-template-columns:82px minmax(0,1fr) 44px;gap:8px;align-items:center;text-align:left;border-radius:8px;padding:3px 8px;background:var(--card);font-size:13px;line-height:1.25;min-height:34px}
.pt-lesson .b15-ci .checks button[aria-pressed=true]{background:var(--card);color:var(--ink);outline:2px solid var(--blue);outline-offset:-2px}
.b15-ci .checks span{color:var(--mute)}.b15-ci .checks .b15-chip{text-align:center;padding:2px 5px}.b15-ci .checks .b15-chip.no{color:var(--no)}.b15-ci .checks .b15-chip.ok{color:var(--ok)}
.b15-ci h3 .b15-chip{margin-left:6px;vertical-align:2px;font-family:"IBM Plex Sans",sans-serif}
.b15-ci .browser{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fbfaf7;color:#1b1b1a}
.b15-ci .chrome{display:flex;gap:6px;align-items:center;padding:8px 10px;background:#e7e4dc;font-size:12px;color:#55534d}.b15-ci .chrome i{width:9px;height:9px;border-radius:50%;background:#bdb9ae}.b15-ci .chrome span{margin-left:8px;background:#fbfaf7;border-radius:4px;padding:1px 10px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b15-ci .shelf{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:10px 12px 12px}
.b15-ci .shelf figure{margin:0;background:#eeece5;border-radius:8px;overflow:hidden;font-size:12px;line-height:1.3;color:#55534d;min-width:0}.b15-ci .shelf figure canvas{width:100%;aspect-ratio:1}.b15-ci .shelf figcaption{padding:5px 7px 7px}.b15-ci .shelf b{display:block;color:#1b1b1a;font-size:13px}
.b15-ci .shelf figure.new{box-shadow:0 0 0 3px #11703f}
.b15-ci .shelf figure.gap{border:1.5px dashed #bdb9ae;background:none;display:grid;place-items:center;min-height:120px;text-align:center;padding:8px}
.b15-ci .state{padding:8px 12px;font-size:13px;font-weight:400;border-top:1px solid #dedbd2}.b15-ci .state.ok{background:#d9f0e2;color:#11703f}.b15-ci .state.no{background:#fbdfd8;color:#93260f}.b15-ci .state.mid{color:#55534d}
.b15-ci .siteh{padding:10px 12px 0;font:400 14px/1.25 "IBM Plex Sans",sans-serif;display:flex;justify-content:space-between;gap:8px}.b15-ci .siteh small{font:400 12px "IBM Plex Sans",sans-serif;color:#55534d}
.b15-ci .pic{width:min(100%,340px);border-radius:10px}
@media(max-width:820px){.b15-ci .side,.b15-ci .gate{grid-template-columns:minmax(0,1fr)}.b15-ci .gate canvas{height:230px}}`;

const controls = [
  { key: "commit", label: "Commit", type: "choice", value: "tv", options: COMMITS.map(([id, t]) => [id, t]) },
  { key: "next", label: "Next step", type: "action" },
  { key: "run", label: "Run to the end", type: "action" },
  { key: "reset", label: "Start again", type: "action" },
];

async function body(root, { state }) {
  const wrap = el("div", { className: "b15 b15-ci" }), detail = el("div", { className: "pt-card" }), site = el("div", { className: "browser" });
  root.append(el("style", { textContent: CSS }), wrap);
  const booth = makeBooth(), photos = makePhotos(booth, { floor: 0xd2cfc7 }), bench = makePhotos(booth, { floor: null }), look = { yaw: 0.65, pitch: 0.3 }, view = canvasOf(10), pics = new Map();
  let at = -1, shown = 0, failed = -1, out = {}, dead = false, playing = 0, marks = null, floor = null, picked = null, object = null, tiles = null, round = 0;
  const flow = makeFlow(STEPS, (i) => { shown = i; show(); });
  wrap.append(el("div", { className: "row" }, sample("Mock: no CI runs here, and nothing is published"), el("span", { className: "fine", style: "font-size:13px;color:var(--mute)", textContent: "The steps marked Runs here are done by this browser, on the real file" })), flow.box, el("div", { className: "side" }, detail, el("div", {}, el("p", { className: "fine", style: "margin:0 0 6px", textContent: "What a visitor would see" }), site)));

  async function picture(id) {
    if (pics.has(id)) return pics.get(id);
    const o = await loadUpright(id);
    if (dead) { disposeScene(o); return null; }
    const c = canvasOf(340);
    photos.put(o); photos.shoot(c, { yaw: 0, pitch: 0.22, pad: 1.18 });
    photos.free();
    pics.set(id, c);
    return c;
  }
  const copy = (c, w = 200) => { const o = canvasOf(w); o.getContext("2d").drawImage(c, 0, 0, w, w); o.setAttribute("aria-hidden", "true"); return o; };
  const entry = async (id) => { const m = modelOf(id), g = await readGlb(m.url), run = runChecks(g, { cm: m.cm }); return { name: m.name, file: m.file, triangles: run.tris, bytes: g.bytes.length }; };
  const commit = () => COMMITS.find(([id]) => id === state.commit);

  /* ---------- The steps ---------- */
  const DO = [
    async () => ({ ok: true, line: commit()[1] }),
    async () => { const m = modelOf(state.commit), buf = await (await fetch(m.url, { cache: "no-store" })).arrayBuffer(), g = await readGlb(m.url); return { ok: true, g, bytes: buf.byteLength, line: kb(buf.byteLength) }; },
    async () => { const m = modelOf(state.commit), run = runChecks(out[1].g, { cm: m.cm }), bad = run.checks.filter((k) => !k.pass); picked = (bad[0] ?? run.checks[0]).id; return { ok: !bad.length, run, bad, line: bad.length ? `${bad.length} of 9 fail` : "9 of 9 pass" }; },
    async () => { const c = await picture(state.commit); return { ok: true, c, line: "1 picture" }; },
    async () => { const list = await Promise.all([...BEFORE, state.commit].map(entry)), json = JSON.stringify({ models: list }, null, 1); return { ok: true, json, list, gz: await gzipSize(json), code: codeOf(json), line: `${list.length} models listed` }; },
    async () => { const e = out[4].list.at(-1), html = `<article id="${state.commit}">\n  <h2>${e.name}</h2>\n  <p>${num(e.triangles)} triangles, ${kb(e.bytes)}</p>\n  <a href="/${e.file}">Download</a>\n</article>`; return { ok: true, html, line: `${new TextEncoder().encode(html).length} bytes` }; },
    async () => ({ ok: true, line: "would go live" }),
  ];
  async function step() {
    const mine = round, i = ++at;
    shown = i;
    flow.set(i, "run"); flow.show(i);
    const t = performance.now(), r = await DO[i]();
    if (dead || mine !== round) return;
    r.ms = performance.now() - t;
    out[i] = r;
    if (!r.ok) failed = i;
    flow.set(i, r.ok ? "ok" : "no", r.line, i === 6 ? "drawn only" : i === 0 ? "received" : undefined);
    if (!r.ok) for (let k = i + 1; k < STEPS.length; k++) flow.set(k, "skip");
    show(); paintSite().catch(failedLoudly);
  }
  // Runs steps one after another until the goal, or until a gate fails.
  let goal = -1, running = -1;
  async function go(to) {
    goal = Math.min(STEPS.length - 1, Math.max(goal, to));
    if (running === round) return;
    const mine = (running = round);
    while (!dead && mine === round && failed < 0 && at < goal) {
      await step();
      if (goal - at > 0 && at > 2 && !calm()) await new Promise((r) => { playing = setTimeout(r, 450); });
    }
    if (running === mine) running = -1;
  }
  function reset() {
    round++; clearTimeout(playing); at = -1; failed = -1; goal = -1; out = {}; shown = 0;
    dropBench();
    STEPS.forEach((_, i) => flow.set(i, "wait"));
    show(); paintSite().catch(failedLoudly);
  }
  const failedLoudly = (e) => { console.error(e); };

  /* ---------- What each step shows ---------- */
  function dropBench() { if (marks) { bench.table.remove(marks); freeMarks(marks); marks = null; } if (floor) { bench.table.remove(floor); floor.geometry.dispose(); floor.material.dispose(); floor = null; } if (object) { bench.free(); object = null; } }
  async function mark() {
    const run = out[2].run, check = run.checks.find((k) => k.id === picked), mine = round;
    if (!object) {
      const o = await sceneOf(modelOf(state.commit).url);
      if (dead || mine !== round || object) return disposeScene(o);
      object = o;
      o.traverse((m) => { if (m.isMesh) { m.material = new THREE.MeshStandardMaterial({ color: 0xd3d1cc, map: m.material.map, roughness: 0.75, side: m.material.side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); } });
      bench.put(o, { shadowless: true });
      bench.box.expandByPoint(new THREE.Vector3());
      const wide = Math.max(run.box.size[0], run.box.size[2]), s = wide > 0.5 ? 0.1 : wide > 0.15 ? 0.05 : 0.01;
      floor = grid(s, Math.ceil((wide * 1.5) / s / 2) * 2);
      bench.table.add(floor);
    }
    if (marks) { bench.table.remove(marks); freeMarks(marks); }
    marks = marksFor(check, run);
    bench.table.add(marks);
    tiles.schedule();
  }
  function drawBench(c) {
    if (!object) return;
    bench.shoot(c, { yaw: 0, pitch: look.pitch, turn: look.yaw || 0.001, pad: 1.2 });
    let turned = false;
    marks?.traverse((o) => { if (o.userData.faceCamera) { o.quaternion.copy(bench.table.quaternion).invert().multiply(bench.camera.quaternion); turned = true; } });
    if (turned) bench.shoot(c, { yaw: 0, pitch: look.pitch, turn: look.yaw || 0.001, pad: 1.2 });
  }
  const pre = (t) => el("pre", { className: "pt-code", style: "background:var(--card)", textContent: t });
  const p = (t) => el("p", { className: "fine", style: "margin:0 0 8px", textContent: t });
  function show() {
    flow.show(shown);
    const r = out[shown], s = STEPS[shown], h = (...x) => el("h3", {}, s.name, ...x);
    if (!r) { detail.replaceChildren(h(), p(failed >= 0 && shown > failed ? "Not reached. A gate failed before this step, so it never started." : shown === 0 ? `Press Next step to send this commit through: ${commit()[1]}.` : "Waiting for the steps before it.")); return; }
    const took = ` (${r.ms < 1 ? "under 1" : num(r.ms)} ms here)`;
    if (shown === 0) detail.replaceChildren(h(), p("An invented commit. Each one would start the whole row of steps."), pre(`commit ${commit()[2]}\n\n    ${commit()[1]}\n\n +  ${modelOf(state.commit).file}`));
    if (shown === 1) detail.replaceChildren(h(), p(`The real file was read and taken apart${took}.`), pre(`${modelOf(state.commit).file}\n${num(r.bytes)} bytes\n${r.g.prims.length} mesh part${r.g.prims.length > 1 ? "s" : ""}\n${r.g.images.length} embedded picture${r.g.images.length === 1 ? "" : "s"}`));
    if (shown === 2) {
      const list = el("div", { className: "checks" }, ...r.run.checks.map((k) => { const b = el("button", { type: "button" }, el("b", { textContent: k.label }), el("span", { textContent: k.value, title: k.limit }), chip(k.pass ? "ok" : "no", k.pass ? "pass" : "fail")); b.setAttribute("aria-pressed", k.id === picked); b.addEventListener("click", () => { picked = k.id; for (const x of list.children) x.setAttribute("aria-pressed", x === b); say(); mark(); }); return b; })), why = p("");
      const say = () => { const k = r.run.checks.find((x) => x.id === picked); why.textContent = `${k.label}: ${k.value}. Wanted: ${k.limit}.`; };
      say();
      const stand = el("div", {}, view, el("p", { className: "fine", style: "margin:6px 0 0", textContent: "Drag to turn. Red marks where the picked check fails." }));
      detail.replaceChildren(h(chip(r.ok ? "ok" : "no", r.line)), p(`Nine checks on the mesh${took}. One failure stops the row. The limits are a guess.`), why, el("div", { className: "gate" }, stand, list));
      tiles?.dispose();
      tiles = makeTiles(view.parentElement, [{ canvas: view, draw: drawBench }], { turn: turner(look, -0.4, 1.3) });
      mark().catch(failedLoudly);
    }
    if (shown === 3) { const c = copy(r.c, 340); c.className = "pic"; detail.replaceChildren(h(), p(`Drawn by this browser's renderer just now${took}.`), c); }
    if (shown === 4) detail.replaceChildren(h(), p(`Every commit rebuilds the whole list, not only the new entry${took}. ${num(r.json.length)} bytes, ${num(r.gz)} zipped, code ${r.code}.`), pre(r.json));
    if (shown === 5) detail.replaceChildren(h(), p(`The new entry's page, made from the rebuilt list${took}.`), pre(r.html));
    if (shown === 6) detail.replaceChildren(h(), p("This step is drawn only. A real setup would upload the rebuilt list, models, pictures and pages here. Nothing left this browser."));
  }
  async function paintSite() {
    const mine = round, live = at === 6 && out[6], items = live ? [...BEFORE, state.commit] : BEFORE, tiles3 = [];
    for (const id of items) {
      const c = await picture(id), e = await entry(id);
      if (dead || mine !== round || !c) return;
      tiles3.push(el("figure", { className: live && id === state.commit ? "new" : "" }, copy(c), el("figcaption", {}, el("b", { textContent: e.name }), `${num(e.triangles)} triangles`)));
    }
    if (!live) tiles3.push(el("figure", { className: "gap", textContent: failed >= 0 ? `${modelOf(state.commit).name} held back` : "No new item yet" }));
    const said = live ? ["ok", `Updated from commit ${commit()[2]} (drawn only)`] : failed >= 0 ? ["no", `Unchanged. Commit ${commit()[2]} stopped at ${STEPS[failed].name.toLowerCase()}`] : ["mid", at < 0 ? "The last published version" : "Unchanged while the steps run"];
    site.replaceChildren(el("div", { className: "chrome" }, el("i"), el("i"), el("i"), el("span", { textContent: "Mock page, no address" })), el("div", { className: "siteh" }, "Trash library", el("small", { textContent: `${items.length} models` })), el("div", { className: "shelf" }, ...tiles3), el("div", { className: `state ${said[0]}`, role: "status", textContent: said[1] }));
  }
  site.append(el("p", { className: "fine", style: "margin:0;padding:14px;color:#55534d", textContent: "Rendering…" }));
  reset();
  go(2).catch(failedLoudly);      // opens with the gate in view
  return {
    update(s, k) {
      if (k === "next") go(at + 1).catch(failedLoudly);
      else if (k === "run") go(STEPS.length - 1).catch(failedLoudly);
      else { reset(); if (k === "commit") go(2).catch(failedLoudly); }
    },
    dispose() { dead = true; clearTimeout(playing); tiles?.dispose(); dropBench(); photos.free(); booth.free(); },
  };
}

const lesson = {
  id: "ci-builds",
  title: "CI builds",
  intro: "The path from a commit to a published page, one step at a time. Four invented commits each add a real model file. The gates are real checks on that file, so some commits stop there.",
  look: "Send each commit through. Where does it stop, and what does the visitor see then? Open the coffee cup's failing check: would you want that to block a build, or only warn? Which step would you move earlier?",
  controls,
  body,
};

export async function mount(stage) {
  const ns = (w, h, inner) => { const d = el("div", { style: "width:100%;height:100%" }); d.innerHTML = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;display:block" aria-hidden="true">${inner}</svg>`; return d; };
  const row = (y, fail) => ["Commit", "Gates", "Build", "Publish"].map((t, i) => {
    const x = 8 + i * 79, stop = fail && i === 1, off = fail && i > 1, c = stop ? "light-dark(#b3301a,#ff9c84)" : off ? "var(--mute)" : "light-dark(#11703f,#63d69c)";
    return `${i ? `<path d="M${x - 15} ${y + 22}h12" stroke="${off ? "var(--mute)" : c}" stroke-width="3" ${off ? 'stroke-dasharray="3 3"' : ""}/>` : ""}<rect x="${x}" y="${y}" width="62" height="44" rx="9" fill="var(--card)" stroke="${c}" stroke-width="2.5" ${off ? 'stroke-dasharray="5 4"' : ""}/><text x="${x + 31}" y="${y + 18}" text-anchor="middle" font-size="13" font-weight="600" fill="${off ? "var(--mute)" : "var(--ink)"}">${t}</text><text x="${x + 31}" y="${y + 37}" text-anchor="middle" font-size="15" font-weight="700" fill="${c}">${stop ? "✕" : off ? "–" : "✓"}</text>`;
  }).join("");
  mountCard(stage, ns(320, 200, row(52) + row(106, true)), lesson);
}
