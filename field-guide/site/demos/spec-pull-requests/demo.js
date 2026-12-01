/* Spec pull requests: an invented change to a can spec, built, checked and rendered in this browser, before and after. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { createWindows } from "../../app/windows.js";
import { runChecks } from "../../examples/lib/b13-checks.js";
import { DEFAULTS, buildCan, canParams, sizeOf } from "../../examples/lib/pilota-can.js";
import { el, makePhotos, num } from "../../examples/lib/b15-kit.js";

const MAIN = { generator: "can", diameter: 66, height: 115, sides: 16, rings: 4, label: "drink", brand: "ZINDARO", hue: 16, torn: 0, dents: 0, crush: 0, seed: 1 };
// Invented people and changes. fix is the author's second commit.
const PRS = [
  { id: "slim", title: "Add a slim berry can", who: "orla-finchwick", change: { diameter: 53, height: 134, brand: "VELMIRA", hue: 280 }, say: ["quillan-marsh", "Nice, we only had the one shape."] },
  { id: "dents", title: "Dent the can", who: "tam-brackwater", change: { rings: 6, dents: 4, seed: 3 }, fix: { rings: 5 }, say: ["orla-finchwick", "Looks like a real dent to me."] },
  { id: "tall", title: "Add the 440 ml tall can", who: "quillan-marsh", change: { height: 1570, hue: 196 }, fix: { height: 157 }, say: ["tam-brackwater", "Spec looks fine, only two lines."] },
  { id: "torn", title: "Torn green label", who: "bex-underlough", change: { hue: 120, torn: 0.5, colour: "green" }, fix: { colour: undefined }, say: ["quillan-marsh", "Render is what I expected."] },
];
// What a spec may say. Outside these, nothing is built.
const RANGE = { diameter: [20, 200], height: [10, 2000], sides: [5, 64], rings: [1, 12], hue: [0, 360], torn: [0, 1], dents: [0, 10], crush: [0, 0.9], seed: [0, 99999] };
const STEPS = [{ name: "Pull request", real: false, word: { ok: "received" } }, { name: "Build the spec" }, { name: "Check" }, { name: "Render", word: { ok: "rendered" } }, { name: "Preview posted", real: false, word: { ok: "drawn only" } }, { name: "Review", real: false, word: { wait: "waiting for you", ok: "approved" } }];
// Mistakes to put in the spec's text.
const SLIPS = {
  none: (t) => t,
  field: (t) => t.replace(/\n}$/, ',\n  "shiny": true\n}'),
  quotes: (t) => t.replace(/"height": ([\d.]+)/, '"height": "$1"'),
  comma: (t) => t.replace(/("height": [\d.]+),/, "$1"),
};
const OWN = { sides: MAIN.sides, crush: MAIN.crush, slip: "none" };

const text = (spec) => JSON.stringify(spec, null, 2);
function readSpec(source) {
  let spec;
  try { spec = JSON.parse(source); } catch { return { problems: ["not valid JSON"], unread: true }; }
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) return { problems: ["not a set of fields"], unread: true };
  const problems = [], params = {};
  let stop = false;
  for (const [k, v] of Object.entries(spec)) {
    if (k === "generator") { if (v !== "can") { problems.push(`no generator called "${v}"`); stop = true; } continue; }
    if (!(k in MAIN)) { problems.push(`unknown field "${k}"`); continue; }
    if (typeof v !== typeof MAIN[k]) { problems.push(`"${k}" should be a ${typeof MAIN[k]}`); stop = true; continue; }
    if (RANGE[k] && !(v >= RANGE[k][0] && v <= RANGE[k][1])) { problems.push(`"${k}" must be ${RANGE[k].join(" to ")}`); stop = true; continue; }
    if (k === "label" && !["drink", "food", "fish"].includes(v)) { problems.push(`no label style called "${v}"`); stop = true; continue; }
    if (k === "brand" && !/^[A-Z ]{1,14}$/.test(v)) { problems.push("\"brand\" must be 1 to 14 capitals"); stop = true; continue; }
    params[k] = ["sides", "rings", "dents", "seed"].includes(k) ? Math.round(v) : v;
  }
  return { spec, problems, params, unread: stop };
}
// Line by line difference (longest common run of lines).
function diff(a, b) {
  const A = a.split("\n"), B = b.split("\n"), bare = (s) => s.replace(/,$/, ""), L = Array.from({ length: A.length + 1 }, () => Array(B.length + 1).fill(0)), out = [];
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = bare(A[i]) === bare(B[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  for (let i = 0, j = 0; i < A.length || j < B.length;) {
    if (i < A.length && j < B.length && bare(A[i]) === bare(B[j])) { out.push([" ", B[j]]); i++; j++; }
    else if (i < A.length && (j >= B.length || L[i + 1][j] >= L[i][j + 1])) out.push(["-", A[i++]]);
    else out.push(["+", B[j++]]);
  }
  return out;
}
function build(params) {
  const t = performance.now(), object = buildCan(canParams(params)), mesh = object.children[0], g = mesh.geometry, ms = performance.now() - t;
  const run = runChecks({ prims: [{ pos: g.attributes.position.array, nrm: g.attributes.normal.array, index: g.index.array, material: {}, materialIndex: 0 }], images: [] }, { cm: [4, 25] });
  const holder = new THREE.Group();
  holder.add(object);
  holder.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return { object: holder, ms, run, checks: run.checks.filter((k) => k.id !== "textures"), verts: g.attributes.position.count, size: sizeOf(object), label: mesh.material.map.image.width };
}

const CSS = `.spr{display:grid;grid-template-rows:minmax(200px,1fr) auto;gap:16px;height:100%}.spr-two{min-height:0}
.spr-low{min-height:150px;font-size:14px;color:var(--mute)}
.spr-checks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 24px;font-size:13px;line-height:1.35}.spr-checks div{display:grid;grid-template-columns:34px minmax(0,1fr);gap:8px;padding:4px 0}.spr-checks em{font-style:normal}.spr-checks b{font-weight:400;color:var(--ink);margin-right:7px}
.spr-pr{display:grid;gap:8px}.spr-pr b{font-weight:400;font-size:17px;color:var(--ink)}.spr-low i{font-style:normal;color:var(--ink)}
.spr-diff{--ok:light-dark(#11703f,#63d69c);--no:light-dark(#b3301a,#ff9c84);--okbg:light-dark(#d9f0e2,#173526);--nobg:light-dark(#fbdfd8,#43211a);border-radius:10px;background:var(--g1);overflow:hidden;padding:8px 0;font:13px/1.6 ui-monospace,Menlo,monospace;color:var(--soft)}
.spr-diff div{display:grid;grid-template-columns:18px minmax(0,1fr);padding:0 10px;white-space:pre-wrap;overflow-wrap:anywhere}.spr-diff .add{background:var(--okbg);color:var(--ok)}.spr-diff .del{background:var(--nobg);color:var(--no)}
.spr-file{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 10px;margin-bottom:8px;font-size:13px;color:var(--faint)}
@media(max-width:760px){.spr{display:block;height:auto}.spr-low{margin-top:16px;min-height:0}.spr-checks{grid-template-columns:minmax(0,1fr)}}`;

export default {
  title: "Spec pull requests",
  intro: "A mock of a community change to a can's spec. The spec is really built, checked and rendered here, so each change shows its own before and after.",
  sample: "Sample data: invented people and pull requests",
  about: "When items are specs, people can propose changes as text, and each one can be built, checked and rendered before anyone reviews it. A change can look fine in the text and wrong in the picture, or the other way round, so a review needs both.",
  notes: "Building, checking and rendering really happen, in this browser. No pull request exists: the request, the posted preview and the review are drawn only, and the mock merge merges nothing. Limits are a guess.",
  tools: [
    { key: "pr", label: "Pull request", type: "choice", value: "dents", options: PRS.map((p) => [p.id, p.title]), set: () => OWN },
    { key: "fix", label: "Author pushes a fix", type: "switch", value: false, set: () => OWN },
    { key: "sides", label: "Your edit: sides", type: "slider", min: 3, max: 64, step: 1, value: OWN.sides },
    { key: "crush", label: "Your edit: crush", type: "slider", min: 0, max: 1, step: 0.05, value: OWN.crush },
    { key: "slip", label: "Your edit: a mistake", type: "choice", value: OWN.slip, options: [["none", "None"], ["field", "Unknown field"], ["quotes", "Number in quotes"], ["comma", "Missing comma"]] },
    { key: "merge", label: "Merge (mock)", type: "action" },
  ],
  start(state, kit) {
    const booth = makeBooth(), look = { yaw: 0.001, pitch: 0.3 }, sides = ["Before", "After"].map((name) => ({ name, photos: makePhotos(booth, { floor: 0xcfccc4 }), made: null }));
    const status = STEPS.map(() => "wait"), lines = STEPS.map(() => "");
    let source = "", read = null, rows = [], bad = 0, diffed = [], shown = 2, wait = 0, windows = null, low = null, side = null;
    const pr = () => PRS.find((p) => p.id === state.pr), own = () => Object.keys(OWN).some((k) => state[k] !== OWN[k]);
    const proposed = () => JSON.parse(JSON.stringify({ ...MAIN, ...pr().change, ...(state.fix ? pr().fix : {}), sides: state.sides, crush: state.crush }));
    function put(s, params) {
      s.photos.free();
      s.made = build(params);
      s.photos.put(s.made.object);
    }
    const reach = () => {
      const all = sides.filter((s) => s.made).map((s) => s.photos.box), r = Math.max(...all.map((b) => Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z))), h = Math.max(...all.map((b) => b.max.y));
      return new THREE.Box3(new THREE.Vector3(-r, 0, -r), new THREE.Vector3(r, h, r));
    };
    function run() {
      source = SLIPS[state.slip](text(proposed()));
      read = readSpec(source);
      const t = performance.now();
      if (!read.unread) put(sides[1], read.params);
      const after = sides[1].made;
      rows = [["Spec fields", !read.problems.length, read.problems.length ? read.problems.join(", ") : "all known, all in range"]];
      if (read.unread) rows.push(["Build", false, "stopped: the spec can't be built"]);
      else { rows.push(["Build", true, `${num(after.ms)} ms here`]); for (const k of after.checks) rows.push([k.label, k.pass, k.pass ? k.value : `${k.value}, wanted ${k.limit}`]); }
      bad = rows.filter((r) => !r[1]).length;
      rows.sort((a, b) => a[1] - b[1]);
      diffed = diff(text(MAIN), source.trim());
      const set = (i, s, line = "") => { status[i] = s; lines[i] = line; };
      set(0, "ok", `received, ${counts()}`);
      set(1, read.unread ? "no" : "ok", read.unread ? read.problems[0] : `${num(after.run.tris)} triangles`);
      if (read.unread) for (const i of [2, 3, 4]) set(i, "skip");
      else { set(2, bad ? "no" : "ok", bad ? `${bad} of ${rows.length} fail` : `${rows.length} of ${rows.length} pass`); set(3, "ok", `${num(performance.now() - t)} ms to rebuild`); set(4, "ok", "drawn only"); }
      set(5, "wait");
    }
    const counts = () => `+${diffed.filter((l) => l[0] === "+").length} −${diffed.filter((l) => l[0] === "-").length}`;

    /* ---------- What the windows say ---------- */
    const label = (s) => (s.name === "Before" ? "Before (main)" : read.unread ? "After (last one that built)" : "After (this change)");
    function facts(s) {
      const m = s.made, o = sides[0].made, hit = (t, changed) => (changed && s.name === "After" ? el("mark", {}, el("strong", {}, t)) : t);
      return [hit(`${num(m.run.tris)} triangles`, o.run.tris !== m.run.tris), hit(`${m.size.join(" × ")} mm`, o.size.join() !== m.size.join())];
    }
    /* ---------- What each step shows under them ---------- */
    const p = (...t) => el("p", {}, ...t);
    function details() {
      const q = pr(), after = sides[1].made, verdict = bad ? `Blocked until the checks pass.${read.unread ? "" : " The preview still renders, so a reviewer can see why."}` : "Checks pass. The mock button merges nothing.";
      const talk = p(el("i", {}, q.say[0]), ` (invented): ${q.say[1]}`);
      if (shown === 0) return [el("div", { className: "spr-pr" }, el("b", {}, `${q.title} #${101 + PRS.indexOf(q)}`), el("span", {}, "Open. ", el("i", {}, q.who), ` wants to change one spec, ${state.fix && q.fix ? "2 commits" : "1 commit"}${state.fix && !q.fix ? ". There is nothing to fix in this one" : ""}${own() ? ", with your own edit on top" : ""}.`))];
      if (shown === 1) return [p(read.unread ? `The spec can't be built: ${read.problems.join(", ")}. Nothing after this step ran, and the picture on the right is the last one that built.` : `Built from the spec in this browser in ${num(after.ms)} ms: ${num(after.run.tris)} triangles, ${num(after.verts)} vertices.${read.problems.length ? ` Skipped: ${read.problems.join(", ")}.` : ""}`)];
      if (shown === 2) return [el("div", { className: "spr-checks" }, ...rows.map(([name, ok, v]) => el("div", {}, el("em", { className: ok ? "ok" : "no" }, ok ? "pass" : "fail"), el("span", {}, el("b", {}, name), v)))), read.unread ? "" : el("p", { style: "margin:8px 0 0" }, `Texture size is left out: this generator paints a ${after.label} pixel label, over the 512 limit used elsewhere in this guide, so every change would fail it.`)];
      if (shown === 3) return [p(read.unread ? "Not reached. The spec couldn't be built, so there was nothing new to render." : "Both models are drawn here at the same scale. Drag to turn both.")];
      if (shown === 4) return [p(read.unread ? "Not reached. There is no new picture to post." : "Drawn only. A real setup would post the before and after above on the pull request. Nothing was posted.")];
      return [talk, p(status[5] === "ok" ? "Marked as merged on this page only. Nothing was merged or saved." : verdict)];
    }
    function drawSide() {
      side.replaceChildren(el("div", { className: "spr-file" }, el("span", {}, "specs/drinks-can.json"), el("span", {}, `${counts()}${own() ? ", with your edit" : ""}`)), el("div", { className: "spr-diff" }, ...diffed.map(([k, t]) => el("div", { className: k === "+" ? "add" : k === "-" ? "del" : "" }, el("span", {}, k), el("span", {}, t)))));
    }
    put(sides[0], Object.fromEntries(Object.entries(MAIN).filter(([k]) => k in DEFAULTS)));
    run();
    return {
      steps: STEPS, status: (i) => status[i], line: (i) => lines[i], shown: () => shown, show(i) { shown = i; },
      mount(box) {
        const two = el("div", { className: "spr-two" });
        low = el("div", { className: "spr-low", role: "status" });
        box.append(el("div", { className: "spr" }, two, low));
        box.parentElement.append(el("style", {}, CSS));
        windows = createWindows(two, [{ windows: sides.map((s) => ({ label: () => label(s), lines: () => facts(s), draw: (c) => s.photos.shoot(c, { yaw: 0.35, pitch: look.pitch, turn: look.yaw || 0.001, fit: reach(), pad: 1.14 }) })) }], { look, lo: -0.05, hi: 1.2 });
      },
      aside(box) { side = box; },
      refresh() { drawSide(); low.replaceChildren(...details()); windows.refresh(); },
      draw: () => windows.draw(),
      numbers: () => { const [a, b] = sides.map((s) => s.made); return [["Checks", read.unread ? "couldn't be built" : bad ? `${bad} of ${rows.length} fail` : `all ${rows.length} pass`], ["Triangles", `${num(a.run.tris)} to ${num(b.run.tris)}`], ["Lines changed", counts()]]; },
      update(key) {
        kit.say("");
        if (key === "merge") {
          shown = 5;
          if (bad) kit.say("Blocked until the checks pass.");
          else { status[5] = "ok"; lines[5] = "approved, mock"; }
          return;
        }
        wait ||= requestAnimationFrame(() => { wait = 0; run(); kit.refresh(); });
      },
    };
  },
};
