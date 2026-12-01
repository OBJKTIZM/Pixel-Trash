/* Spec pull requests: an invented change to a can spec, built, checked and rendered in this browser, before and after. */
import * as THREE from "three";
import { make, mountCard } from "../lesson.js";
import { disposeScene, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { turner } from "./lib/b08-kit.js";
import { runChecks } from "./lib/b13-checks.js";
import { DEFAULTS, buildCan, canParams, sizeOf } from "./lib/pilota-can.js";
import { STYLE, canvasOf, chip, el, makePhotos, num, sample } from "./lib/b15-kit.js";
import { FLOW, makeFlow } from "./lib/b15-flow.js";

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
const STEPS = [{ name: "Pull request", mock: "Sample" }, { name: "Build the spec" }, { name: "Check" }, { name: "Render" }, { name: "Preview posted", mock: "Drawn only" }, { name: "Review", mock: "You" }];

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

const CSS = `${STYLE}${FLOW}
.b15-pr .pr{border-top:1px solid var(--line)}
.b15-pr .head{padding:12px 14px;border-bottom:1px solid var(--line);display:grid;gap:6px}
.b15-pr .head h3{font:400 17px/1.25 "IBM Plex Sans",sans-serif;margin:0;color:var(--ink)}.b15-pr .head h3 small{font:400 18px "IBM Plex Sans",sans-serif;color:var(--mute)}
.b15-pr .head div{font-size:14px;color:var(--mute)}.b15-pr .head b{color:var(--ink);font-weight:400}
.b15-pr .open{background:#11703f;color:#fff}
.b15-pr .cols{display:grid;grid-template-columns:minmax(0,.82fr) minmax(0,1.18fr);grid-template-rows:auto 1fr}
.b15-pr .cols>div{padding:12px 14px;min-width:0}.b15-pr .cols>.r{grid-column:2;grid-row:1/3;border-left:1px solid var(--line);display:grid;gap:14px;align-content:start}
.b15-pr h4{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0 0 6px;color:var(--ink);display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}.b15-pr h4 span.m{font-weight:400;color:var(--mute);font-size:13px}
.b15-pr .diff{border:1px solid var(--line);border-radius:8px;overflow:hidden;font:13px/1.55 ui-monospace,Menlo,monospace}
.b15-pr .diff div{display:grid;grid-template-columns:20px minmax(0,1fr);padding:0 6px;white-space:pre-wrap;overflow-wrap:anywhere}
.b15-pr .diff .add{background:var(--okbg);color:var(--ok)}.b15-pr .diff .del{background:var(--nobg);color:var(--no)}
.b15-pr textarea{width:100%;min-height:310px;box-sizing:border-box;font:13px/1.5 ui-monospace,Menlo,monospace;color:var(--ink);background:var(--g1);border:1px solid var(--line);border-radius:8px;padding:8px 10px;resize:vertical}
.b15-pr .two{display:grid;grid-template-columns:1fr 1fr;gap:8px;touch-action:pan-y}
.b15-pr .two figure{margin:0;min-width:0}
:where(.b15-pr .two figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}.b15-pr .two canvas{width:100%;height:300px}.b15-pr .two figcaption{padding:8px 2px 0;font-size:13px;line-height:1.35;color:var(--faint)}.b15-pr .two figcaption b{display:block;color:var(--ink);font-size:15px}.b15-pr .two strong{color:var(--ink);background:color-mix(in srgb,var(--yel) 45%,transparent);border-radius:3px;padding:0 3px}
.b15-pr .chk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.b15-pr .chk div{display:grid;grid-template-columns:44px minmax(0,1fr);gap:8px;align-items:center;padding:4px 0;font-size:13px;line-height:1.3;color:var(--mute);min-height:38px}.b15-pr .chk b{color:var(--ink);font-weight:400}.b15-pr .chk .bad{background:var(--nobg)}.b15-pr .chk .b15-chip{text-align:center;padding:2px 4px}.b15-pr .chk .bad .b15-chip{background:none}
.b15-pr .foot{grid-column:1;border-top:1px solid var(--line);display:grid;gap:10px;align-content:start}
.b15-pr .talk{font-size:14px;color:var(--mute)}.b15-pr .talk b{color:var(--ink)}
.pt-lesson .b15-pr .merge{background:#11703f;color:#fff;border-color:#11703f;font-weight:400}.pt-lesson .b15-pr .merge:disabled{background:var(--g2);color:var(--mute);border-color:var(--line);cursor:default}
.b15-pr .lit{outline:3px solid var(--blue);outline-offset:4px;border-radius:8px}
@media(max-width:820px){.b15-pr .cols{grid-template-columns:minmax(0,1fr)}.b15-pr .cols>.r{grid-column:1;grid-row:auto;border-left:0;border-top:1px solid var(--line)}.b15-pr .two canvas{height:220px}.b15-pr .chk{grid-template-columns:minmax(0,1fr)}}`;

const controls = [
  { key: "pr", label: "Pull request", type: "choice", value: "dents", options: PRS.map((p) => [p.id, p.title]) },
  { key: "fix", label: "Author pushes a fix", type: "toggle", value: false },
  { key: "edit", label: "Edit the spec yourself", type: "toggle", value: false },
];

async function body(root, { state }) {
  const wrap = el("div", { className: "b15 b15-pr" }), head = el("div", { className: "head" }), specBox = el("div"), two = el("div", { className: "two" }), checkBox = el("div"), talk = el("div", { className: "talk" }), verdict = el("span", { role: "status", style: "font-size:14px" });
  root.append(el("style", { textContent: CSS }), wrap);
  const booth = makeBooth(), look = { yaw: 0.001, pitch: 0.3 }, sides = ["Before", "After"].map((name) => ({ name, canvas: canvasOf(10), cap: el("figcaption"), photos: makePhotos(booth, { floor: 0xcfccc4 }), made: null }));
  const renderBox = el("div", {}, el("h4", {}, "Rendered preview", el("span", { className: "m", textContent: "same scale, drag to turn both" })), two), merge = make("button", { type: "button", className: "merge", textContent: "Merge (mock)" });
  for (const s of sides) two.append(el("figure", {}, s.canvas, s.cap));
  const lit = [head, specBox, checkBox, renderBox, renderBox, null];
  const flow = makeFlow(STEPS, (i) => { flow.show(i); lit.forEach((n) => n?.classList.remove("lit")); (lit[i] ?? foot).classList.add("lit"); (lit[i] ?? foot).scrollIntoView({ block: "nearest" }); });
  const foot = el("div", { className: "foot" }, talk, el("div", { className: "row" }, merge, verdict));
  lit[5] = foot;
  wrap.append(el("div", { className: "row" }, sample("Sample data: invented people and pull requests"), el("span", { className: "fine", style: "font-size:13px;color:var(--mute)", textContent: "Building, checking and rendering really happen, in this browser" })), flow.box,
    el("div", { className: "pr" }, head, el("div", { className: "cols" }, specBox, el("div", { className: "r" }, renderBox, checkBox), foot)));
  const pr = () => PRS.find((p) => p.id === state.pr);
  const proposed = () => JSON.parse(JSON.stringify({ ...MAIN, ...pr().change, ...(state.fix ? pr().fix : {}) }));
  let source = "", read = null, wait = 0;

  function put(s, params) {
    s.photos.free();
    s.made = build(params);
    s.photos.put(s.made.object);
  }
  const reach = () => {
    const all = sides.filter((s) => s.made).map((s) => s.photos.box), r = Math.max(...all.map((b) => Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z))), h = Math.max(...all.map((b) => b.max.y));
    return new THREE.Box3(new THREE.Vector3(-r, 0, -r), new THREE.Vector3(r, h, r));
  };
  const tiles = makeTiles(two, sides.map((s) => ({ canvas: s.canvas, draw: (c) => s.photos.shoot(c, { yaw: 0.35, pitch: look.pitch, turn: look.yaw, fit: reach(), pad: 1.14 }) })), { turn: turner(look, -0.05, 1.2), label: "The model before and after. Drag, or use the arrow keys, to turn both." });

  function caption(s, other) {
    const m = s.made, o = other?.made, mark = (t, changed) => (changed && s.name === "After" ? el("strong", { textContent: t }) : t);
    s.cap.replaceChildren(el("b", { textContent: s.name === "Before" ? "Before (main)" : read.unread ? "After (last one that built)" : "After (this change)" }), mark(`${num(m.run.tris)} triangles`, o && o.run.tris !== m.run.tris), el("br"), mark(`${m.size.join(" × ")} mm`, o && o.size.join() !== m.size.join()));
  }
  function run() {
    read = readSpec(source);
    const t = performance.now();
    if (!read.unread) put(sides[1], read.params);
    const after = sides[1].made, rows = [["Spec fields", !read.problems.length, read.problems.length ? read.problems.join(", ") : "all known, all in range"]];
    if (read.unread) rows.push(["Build", false, "stopped: the spec can't be built"]);
    else { rows.push(["Build", true, `${num(after.ms)} ms here`]); for (const k of after.checks) rows.push([k.label, k.pass, k.pass ? k.value : `${k.value}, wanted ${k.limit}`]); }
    const bad = rows.filter((r) => !r[1]).length;
    caption(sides[0]); caption(sides[1], sides[0]);
    checkBox.replaceChildren(el("h4", {}, "Checks", chip(bad ? "no" : "ok", bad ? `${bad} of ${rows.length} fail` : `all ${rows.length} pass`)),
      el("div", { className: "chk" }, ...rows.sort((a, b) => a[1] - b[1]).map(([name, ok, v]) => el("div", { className: ok ? "" : "bad" }, chip(ok ? "ok" : "no", ok ? "pass" : "fail"), el("span", {}, el("b", { textContent: name }), `  ${v}`)))),
      el("p", { className: "fine", style: "margin-top:6px", textContent: `Limits are a guess. Texture size is left out: this generator paints a ${after.label} pixel label, over the 512 limit used elsewhere in this guide, so every change would fail it.` }));
    const lines = diff(text(MAIN), source.trim());
    const adds = lines.filter((l) => l[0] === "+").length, dels = lines.filter((l) => l[0] === "-").length;
    if (!state.edit) specBox.replaceChildren(el("h4", {}, "specs/drinks-can.json", el("span", { className: "m", textContent: `+${adds} −${dels}` })), el("div", { className: "diff" }, ...lines.map(([k, t2]) => el("div", { className: k === "+" ? "add" : k === "-" ? "del" : "" }, el("span", { textContent: k }), el("span", { textContent: t2 })))));
    flow.set(0, "ok", `+${adds} −${dels} lines`, "received");
    flow.set(1, read.unread ? "no" : "ok", read.unread ? read.problems[0] : `${num(after.run.tris)} triangles`);
    if (read.unread) { for (const i of [2, 3, 4]) flow.set(i, "skip"); } else { flow.set(2, bad ? "no" : "ok", bad ? `${bad} of ${rows.length} fail` : `${rows.length} of ${rows.length} pass`); flow.set(3, "ok", `${num(performance.now() - t)} ms to rebuild`, "rendered"); flow.set(4, "ok", "before and after", "drawn only"); }
    flow.set(5, "wait", "your call", "waiting for you");
    merge.disabled = bad > 0;
    verdict.textContent = bad ? "Blocked until the checks pass. The preview still renders, so a reviewer can see why." : "Checks pass. The mock button merges nothing.";
    verdict.style.color = bad ? "var(--no)" : "var(--mute)";
    tiles.schedule();
  }
  function fresh() {
    const p = pr();
    source = text(proposed());
    head.replaceChildren(el("div", { className: "row" }, el("span", { className: "b15-chip open", textContent: "Open" }), el("h3", {}, p.title, " ", el("small", { textContent: `#${101 + PRS.indexOf(p)}` }))),
      el("div", {}, el("b", { textContent: p.who }), ` wants to change one spec, ${state.fix && p.fix ? "2 commits" : "1 commit"}${state.fix && !p.fix ? ". There is nothing to fix in this one" : ""}`));
    talk.replaceChildren(el("b", { textContent: p.say[0] }), ` (invented): ${p.say[1]}`);
    if (state.edit) editor();
    run();
  }
  function editor() {
    const box = make("textarea", { value: source, spellcheck: false, ariaLabel: "The proposed spec, as JSON" });
    box.addEventListener("input", () => { source = box.value; clearTimeout(wait); wait = setTimeout(run, 250); });
    specBox.replaceChildren(el("h4", {}, "specs/drinks-can.json", el("span", { className: "m", textContent: "your edit, stays on this page" })), box, el("p", { className: "fine", style: "margin-top:6px", textContent: "Try sides 24, crush 0.45, or a field that doesn't exist. Turn editing off to see the difference again." }));
  }
  merge.addEventListener("click", () => { flow.set(5, "ok", "mock", "approved"); verdict.textContent = "Marked as merged on this page only. Nothing was merged or saved."; });
  put(sides[0], Object.fromEntries(Object.entries(MAIN).filter(([k]) => k in DEFAULTS)));
  fresh();
  return {
    update(s, k) { if (k === "edit") { if (s.edit) editor(); run(); } else fresh(); },
    dispose() { clearTimeout(wait); tiles.dispose(); for (const s of sides) s.photos.free(); booth.free(); },
  };
}

const lesson = {
  id: "spec-pull-requests",
  title: "Spec pull requests",
  intro: "A mock of a community change to a can's spec. The people and the pull requests are invented. The spec is really built, checked and rendered here, so each change shows its own before and after.",
  look: "For each pull request, read the diff first and guess what will happen, then look at the render and the checks. Which change looked fine in the text but wrong in the picture, and which the other way round? Then edit the spec and try to break it.",
  controls,
  body,
};

let still = null;
export async function mount(stage) {
  if (!still) {
    const booth = makeBooth(), photos = makePhotos(booth, { floor: 0xcfccc4 }), out = canvasOf(640, 400), x = out.getContext("2d");
    const shots = [MAIN, { ...MAIN, ...PRS[1].change }].map((spec) => { const o = build(readSpec(text(spec)).params).object, c = canvasOf(215, 400); photos.put(o); photos.shoot(c, { yaw: 0.35, pitch: 0.28, pad: 1.2 }); photos.free(); return c; });
    x.fillStyle = "#fbfaf7"; x.fillRect(0, 0, 640, 400);
    x.font = "600 21px Menlo, monospace"; x.textBaseline = "middle";
    [["-", '"rings": 4'], ["+", '"rings": 6'], ["-", '"dents": 0'], ["+", '"dents": 4']].forEach(([k, t], i) => { const y = 96 + i * 52; x.fillStyle = k === "+" ? "#d9f0e2" : "#fbdfd8"; x.fillRect(0, y - 24, 206, 48); x.fillStyle = k === "+" ? "#11703f" : "#b3301a"; x.fillText(`${k} ${t}`, 8, y); });
    shots.forEach((c, i) => x.drawImage(c, 210 + i * 217, 0));
    x.font = "700 20px Arial, sans-serif";
    ["Before", "After"].forEach((t, i) => { x.fillStyle = "rgba(20,20,20,.8)"; x.beginPath(); x.roundRect(222 + i * 217, 12, 86, 34, 17); x.fill(); x.fillStyle = "#fff"; x.textAlign = "center"; x.fillText(t, 265 + i * 217, 30); });
    still = out.toDataURL("image/jpeg", 0.9);
    booth.free();
  }
  mountCard(stage, still, lesson);
}
