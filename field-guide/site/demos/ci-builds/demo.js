/* CI builds: a commit walked through to publishing, one step at a time. The steps in the middle really run here, on a real model file. */
import * as THREE from "three";
import { disposeScene, makeBooth } from "../../app/booth.js";
import { createWindows } from "../../app/windows.js";
import { runChecks } from "../../examples/lib/b13-checks.js";
import { kb, readGlb } from "../../examples/lib/b13-glb.js";
import { freeMarks, grid, marksFor } from "../../examples/lib/b13-marks.js";
import { sceneOf } from "../../examples/lib/b13-view.js";
import { codeOf, gzipSize } from "../../examples/lib/b05-kit.js";
import { calm, canvasOf, el, makePhotos, num } from "../../examples/lib/b15-kit.js";
import { loadUpright, modelOf } from "../../examples/lib/b15-models.js";

const COMMITS = [["milk", "Add milk carton", "4b1e0a7"], ["cup", "Add coffee cup", "9d27c35"], ["spray", "Add spray bottle", "c08f61e"], ["tv", "Add television", "e7a3b92"]];
const BEFORE = ["can", "pizza"];          // already in the library, both pass every gate
const STEPS = [{ name: "Commit", real: false, word: { ok: "received" } }, { name: "Read the model" }, { name: "Gates" }, { name: "Render" }, { name: "Rebuild library" }, { name: "Build site page" }, { name: "Publish", real: false, word: { ok: "drawn only" } }];
const CSS = `.ci-site{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fbfaf7;color:#1b1b1a}
.ci-site .bar{display:flex;justify-content:space-between;padding:9px 13px;background:#e7e4dc;font-size:12px;color:#55534d}
.ci-site .shelf{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px 13px}
.ci-site figure{margin:0;background:#eeece5;border-radius:8px;overflow:hidden;font-size:12px;line-height:1.35;color:#55534d}.ci-site figure canvas{display:block;width:100%;aspect-ratio:1}.ci-site figcaption{padding:5px 7px 7px}.ci-site b{display:block;font-weight:400;color:#1b1b1a;font-size:13px}
.ci-site .new{box-shadow:0 0 0 2px #11703f}.ci-site .gap{border:1.5px dashed #bdb9ae;background:none;display:grid;place-items:center;min-height:120px;text-align:center;padding:8px}
.ci-site .said{padding:8px 13px;font-size:13px;border-top:1px solid #dedbd2;color:#55534d}.ci-site .said.ok{color:#11703f}.ci-site .said.no{color:#93260f}
.ci-gate{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:20px;height:calc(100% - 46px);min-height:280px}.ci-gate .look{min-height:0}
@media(max-width:760px){.ci-gate{display:block;height:auto}.ci-gate .pick-list{margin-top:14px}}`;

export default {
  title: "CI builds",
  intro: "The path from a commit to a published page, one step at a time. The gates are real checks on a real model file, so some commits stop there.",
  sample: "Mock: no CI runs here, and nothing is published",
  about: "With automatic builds, every commit goes through the same steps: read the model, check it, render it, rebuild the library, publish. A failed check stops the change before visitors see it. Which checks block and which only warn is a choice, and cheap checks belong early.",
  notes: "Commit and Publish are drawn only. The other steps really run in this browser, on the real file. The limits are a guess.",
  tools: [
    { key: "commit", label: "Commit", type: "choice", value: "tv", options: COMMITS.map(([id, t]) => [id, t]) },
    { key: "next", label: "Next step", type: "action" },
    { key: "run", label: "Run to the end", type: "action" },
    { key: "reset", label: "Start again", type: "action" },
  ],
  async start(state, kit) {
    const booth = makeBooth(), photos = makePhotos(booth, { floor: 0xd2cfc7 }), bench = makePhotos(booth, { floor: null }), pics = new Map(), look = { yaw: 0.65, pitch: 0.3 };
    let at = -1, shown = 0, failed = -1, out = {}, marks = null, floor = null, picked = null, object = null, round = 0, running = -1, goal = -1, body = null, site = null, gate = null, drawn = "";
    const status = STEPS.map(() => "wait"), lines = STEPS.map(() => "");
    const commit = () => COMMITS.find(([id]) => id === state.commit), loud = (e) => console.error(e);
    async function picture(id) {
      if (!pics.has(id)) pics.set(id, (async () => { const o = await loadUpright(id), c = canvasOf(340); photos.put(o); photos.shoot(c, { yaw: 0, pitch: 0.22, pad: 1.18 }); photos.free(); return c; })());
      return pics.get(id);
    }
    const copy = (c, w = 200) => { const o = canvasOf(w); o.getContext("2d").drawImage(c, 0, 0, w, w); o.setAttribute("aria-hidden", "true"); return o; };
    const entry = async (id) => { const m = modelOf(id), g = await readGlb(m.url), run = runChecks(g, { cm: m.cm }); return { name: m.name, file: m.file, triangles: run.tris, bytes: g.bytes.length }; };

    /* ---------- The steps ---------- */
    const DO = [
      async () => ({ ok: true, line: commit()[1] }),
      async () => { const m = modelOf(state.commit), buf = await (await fetch(m.url, { cache: "no-store" })).arrayBuffer(), g = await readGlb(m.url); return { ok: true, g, bytes: buf.byteLength, line: kb(buf.byteLength) }; },
      async () => { const m = modelOf(state.commit), run = runChecks(out[1].g, { cm: m.cm }), bad = run.checks.filter((k) => !k.pass); picked = (bad[0] ?? run.checks[0]).id; return { ok: !bad.length, run, line: bad.length ? `${bad.length} of 9 fail` : "9 of 9 pass" }; },
      async () => ({ ok: true, c: await picture(state.commit), line: "1 picture" }),
      async () => { const list = await Promise.all([...BEFORE, state.commit].map(entry)), json = JSON.stringify({ models: list }, null, 1); return { ok: true, json, list, gz: await gzipSize(json), code: codeOf(json), line: `${list.length} models listed` }; },
      async () => { const e = out[4].list.at(-1), html = `<article id="${state.commit}">\n  <h2>${e.name}</h2>\n  <p>${num(e.triangles)} triangles, ${kb(e.bytes)}</p>\n  <a href="/${e.file}">Download</a>\n</article>`; return { ok: true, html, line: `${new TextEncoder().encode(html).length} bytes` }; },
      async () => ({ ok: true, line: "would go live" }),
    ];
    async function step() {
      const mine = round, i = ++at, t = performance.now();
      shown = i; status[i] = "run"; kit.refresh();
      const r = await DO[i]();
      if (mine !== round) return;
      r.ms = performance.now() - t;
      out[i] = r;
      status[i] = r.ok ? "ok" : "no"; lines[i] = r.line;
      if (!r.ok) { failed = i; for (let k = i + 1; k < STEPS.length; k++) status[k] = "skip"; }
      kit.refresh(); visitor().catch(loud);
    }
    // Runs steps one after another until the goal, or until a gate fails.
    async function go(to) {
      goal = Math.min(STEPS.length - 1, Math.max(goal, to));
      if (running === round) return;
      const mine = (running = round);
      while (mine === round && failed < 0 && at < goal) { await step(); if (goal > at && at > 2 && !calm()) await new Promise((r) => setTimeout(r, 450)); }
      if (running === mine) running = -1;
    }
    function reset() {
      round++; at = -1; failed = -1; goal = -1; out = {}; shown = 0; drawn = "";
      if (marks) { bench.table.remove(marks); freeMarks(marks); marks = null; }
      if (floor) { bench.table.remove(floor); floor.geometry.dispose(); floor.material.dispose(); floor = null; }
      if (object) { bench.free(); object = null; }
      status.fill("wait"); lines.fill("");
      kit.refresh(); visitor().catch(loud);
    }

    /* ---------- What each step shows ---------- */
    async function mark() {
      const run = out[2]?.run, mine = round;
      if (!run) return;
      const check = run.checks.find((k) => k.id === picked);
      if (!object) {
        const o = await sceneOf(modelOf(state.commit).url);
        if (mine !== round || object) return disposeScene(o);
        object = o;
        o.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: 0xd3d1cc, map: m.material.map, roughness: 0.75, side: m.material.side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); });
        bench.put(o, { shadowless: true });
        bench.box.expandByPoint(new THREE.Vector3());
        const wide = Math.max(run.box.size[0], run.box.size[2]), s = wide > 0.5 ? 0.1 : wide > 0.15 ? 0.05 : 0.01;
        floor = grid(s, Math.ceil((wide * 1.5) / s / 2) * 2);
        bench.table.add(floor);
      }
      if (marks) { bench.table.remove(marks); freeMarks(marks); }
      marks = marksFor(check, run);
      bench.table.add(marks);
      gate?.refresh();
    }
    function drawBench(c) {
      if (!object) return;
      const shoot = () => bench.shoot(c, { yaw: 0, pitch: look.pitch, turn: look.yaw || 0.001, pad: 1.2 });
      shoot();
      let turned = false;
      marks?.traverse((o) => { if (o.userData.faceCamera) { o.quaternion.copy(bench.table.quaternion).invert().multiply(bench.camera.quaternion); turned = true; } });
      if (turned) shoot();
    }
    const pre = (t) => el("pre", { textContent: t }), p = (t) => el("p", { textContent: t });
    function details() {
      const r = out[shown], key = `${round}:${shown}:${!!r}:${shown === 2 ? picked : ""}:${failed}`;
      if (key === drawn || !body) return;
      drawn = key;
      gate?.dispose(); gate = null;
      if (!r) return body.replaceChildren(p(failed >= 0 && shown > failed ? "Not reached. A gate failed before this step, so it never started." : shown === 0 ? `Press Next step to send this commit through: ${commit()[1]}.` : "Waiting for the steps before it."));
      const took = `${r.ms < 1 ? "Under 1" : num(r.ms)} ms here.`;
      if (shown === 0) body.replaceChildren(p("An invented commit. Each one would start the whole row of steps."), pre(`commit ${commit()[2]}\n\n    ${commit()[1]}\n\n +  ${modelOf(state.commit).file}`));
      if (shown === 1) body.replaceChildren(p(`The real file was read and taken apart. ${took}`), pre(`${modelOf(state.commit).file}\n${num(r.bytes)} bytes\n${r.g.prims.length} mesh part${r.g.prims.length > 1 ? "s" : ""}\n${r.g.images.length} embedded picture${r.g.images.length === 1 ? "" : "s"}`));
      if (shown === 2) {
        const stand = el("div", { className: "look" }), list = el("div", { className: "pick-list" });
        list.append(...r.run.checks.map((k) => { const b = el("button", { type: "button" }, el("span", {}, k.label), el("span", { className: "value" }, String(k.value), el("small", {}, k.limit)), el("em", { className: k.pass ? "ok" : "no" }, k.pass ? "pass" : "fail")); b.setAttribute("aria-pressed", k.id === picked); b.addEventListener("click", () => { picked = k.id; drawn = ""; kit.refresh(); }); return b; }));
        body.replaceChildren(p(`Nine checks on the mesh. One failure stops the row. ${took} Red marks where the picked check fails.`), el("div", { className: "ci-gate" }, stand, list));
        gate = createWindows(stand, [{ windows: [{ draw: drawBench }] }], { look, lo: -0.4, hi: 1.3 });
        mark().catch(loud);
      }
      if (shown === 3) { const c = copy(r.c, 340); c.style.cssText = "width:min(100%,340px);border-radius:10px"; body.replaceChildren(p(`Drawn by this browser's renderer just now. ${took}`), c); }
      if (shown === 4) body.replaceChildren(p(`Every commit rebuilds the whole list, not only the new entry. ${took} ${num(r.json.length)} bytes, ${num(r.gz)} zipped, code ${r.code}.`), pre(r.json));
      if (shown === 5) body.replaceChildren(p(`The new entry's page, made from the rebuilt list. ${took}`), pre(r.html));
      if (shown === 6) body.replaceChildren(p("This step is drawn only. A real setup would upload the rebuilt list, models, pictures and pages here. Nothing left this browser."));
    }
    async function visitor() {
      const mine = round, live = at === 6 && out[6], items = live ? [...BEFORE, state.commit] : BEFORE, shelf = [];
      for (const id of items) {
        const c = await picture(id), e = await entry(id);
        if (mine !== round || !site) return;
        shelf.push(el("figure", { className: live && id === state.commit ? "new" : "" }, copy(c), el("figcaption", {}, el("b", {}, e.name), `${num(e.triangles)} triangles`)));
      }
      if (!live) shelf.push(el("figure", { className: "gap" }, failed >= 0 ? `${modelOf(state.commit).name} held back` : "No new item yet"));
      const said = live ? ["ok", `Updated from commit ${commit()[2]} (drawn only)`] : failed >= 0 ? ["no", `Unchanged. Commit ${commit()[2]} stopped at ${STEPS[failed].name.toLowerCase()}`] : ["", at < 0 ? "The last published version" : "Unchanged while the steps run"];
      site.replaceChildren(el("div", { className: "bar" }, el("span", {}, "Trash library"), el("span", {}, `${items.length} models`)), el("div", { className: "shelf" }, ...shelf), el("div", { className: `said ${said[0]}`, role: "status" }, said[1]));
    }
    setTimeout(() => { reset(); go(2).catch(loud); });      // opens with the gate in view
    return {
      steps: STEPS, status: (i) => status[i], line: (i) => lines[i], shown: () => shown, show(i) { shown = i; },
      mount(box) { body = box; box.parentElement.append(el("style", {}, CSS)); },
      aside(box) { site = el("div", { className: "ci-site" }); box.append(el("p", { style: "margin:0 0 8px;color:var(--faint);font-size:13px" }, "What a visitor would see (mock)"), site); },
      refresh: details,
      update(key) {
        if (key === "next") go(at + 1).catch(loud);
        else if (key === "run") go(STEPS.length - 1).catch(loud);
        else { reset(); if (key === "commit") go(2).catch(loud); }
      },
    };
  },
};
