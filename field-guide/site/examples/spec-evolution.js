/* Spec evolution: six mutated copies of one bottle spec, each scored from its mesh. The best is kept and bred again. */
import * as THREE from "three";
import { createViewer, loadModel, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { ground } from "./lib/pilota-can.js";
import { FIRST, BUDGET, WEIGHT, brood, buildBottle, halfWidths, scored, widthsOf } from "./lib/b05-bottle.js";
import { freeModel, MARK, oncePerFrame, onPhone, styled } from "./lib/b05-kit.js";

const START_SEED = 1;
let target = null;
// The target is a real model's outline and size, measured the same way as every bottle.
async function getTarget() {
  if (target) return target;
  const model = await loadModel(new URL("../../assets/extra/glass-bottle_02.glb", import.meta.url).href), list = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => { if (o.isMesh) list.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  target = widthsOf(list);
  list.forEach((g) => g.dispose());
  freeModel(model);
  return target;
}

const start = (t) => ({ generation: 1, parent: scored(FIRST, t), track: [] });
function begin(seed, t) { const s = start(t); s.children = brood(s.parent, seed, 1, t); s.track = [s.parent.total]; return s; }
const bestOf = (s) => [s.parent, ...s.children].reduce((a, b) => (b.total > a.total ? b : a));
function next(s, seed, t) {
  const parent = bestOf(s), generation = s.generation + 1;
  return { generation, parent, children: brood(parent, seed, generation, t), track: [...s.track, parent.total] };
}

// The target's outline, drawn over each bottle. It doesn't turn with the model.
const targetLine = (t) => (stage) => {
  const base = ground(stage), half = halfWidths(t), y = (v) => v / 1000 - stage.size.y / 2;
  const pts = [...half.map(([h, w]) => [w, h]), ...half.reverse().map(([h, w]) => [-w, h])].map(([x, h]) => new THREE.Vector3(x / 1000, y(h), 0));
  const geometry = new THREE.BufferGeometry().setFromPoints(pts), material = new THREE.LineBasicMaterial({ color: 0x3f6bff, depthTest: false, transparent: true });
  const line = new THREE.LineLoop(geometry, material);
  line.renderOrder = 5;
  stage.scene.add(line);
  return { dispose() { base.dispose(); geometry.dispose(); material.dispose(); } };
};
const frame = { reach: 0.05, rise: 0.136 };
const num = (v) => (Math.round(v * 10) / 10).toFixed(1);
function panel(t, kid, label, before) {
  const changes = kid.changed.map((k) => `${k} ${before.spec[k]} to ${kid.spec[k]}`).join(", ");
  return { label, object: buildBottle(kid.spec), setup: targetLine(t), frame, note: `Off by: outline ${num(kid.outline)}%, size ${num(kid.size)}%. Over budget: ${Math.round(kid.over)}%.${changes && before !== kid ? ` Changed: ${changes}.` : ""}` };
}
function panelsOf(t, s) {
  const best = bestOf(s);
  return [panel(t, s.parent, `${num(s.parent.total)}, ${s.generation === 1 ? "first spec" : "kept"}${best === s.parent ? ", best" : ""}`, s.parent),
    ...s.children.map((c, i) => panel(t, c, `${num(c.total)}, copy ${i + 1}${best === c ? ", best" : ""}`, s.parent))];
}

function chart(track) {
  const W = 420, H = 170, L = 44, R = 14, T = 14, B = 34, NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
  const add = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; svg.append(e); };
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Kept score by generation, from ${num(track[0])} to ${num(track.at(-1))}`);
  svg.style.cssText = "display:block;width:100%;height:auto;max-width:520px";
  const lo = Math.min(0, Math.floor(track[0] / 25) * 25), n = Math.max(5, track.length), x = (i) => L + ((W - L - R) * i) / (n - 1), y = (v) => T + ((H - T - B) * (100 - v)) / (100 - lo);
  const small = "fill:var(--mute);font:13px 'IBM Plex Sans',sans-serif";
  for (let v = lo; v <= 100; v += 50) { add("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), style: "stroke:var(--line)" }); add("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end", style: small }, v); }
  add("text", { x: L, y: H - 8, style: small }, "Generation 1");
  add("text", { x: W - R, y: H - 8, "text-anchor": "end", style: small }, String(n));
  if (track.length > 1) add("polyline", { points: track.map((v, i) => `${x(i)},${y(v)}`).join(" "), style: "fill:none;stroke:var(--blue);stroke-width:2.5;stroke-linejoin:round" });
  const end = track.length - 1;
  add("circle", { cx: x(end), cy: y(track[end]), r: 4.5, style: "fill:var(--blue)" });
  return svg;
}

async function body(el, { state }) {
  const t = await getTarget();
  let run = begin(state.seed, t);
  const view = make("div"), cols = make("div", { className: "pt-cols" }), says = styled("p", "margin:0;color:var(--ink);font-weight:400;max-width:none", { className: "pt-status", role: "status" });
  const how = make("div", { className: "pt-card" }), line = make("div", { className: "pt-card" }), kept = make("div", { className: "pt-card" });
  el.append(says, view, cols);
  cols.append(how, kept, line);
  const viewer = createViewer(view, panelsOf(t, run), { pitch: 0.08, yaw: 0.35 });
  const figures = [...view.querySelectorAll("figure")];
  for (const c of view.querySelectorAll(".pt-cell")) c.style.height = onPhone() ? "230px" : "clamp(230px,47vh,530px)";
  function write() {
    const best = bestOf(run), b = best, i = [run.parent, ...run.children].indexOf(best);
    figures.forEach((f, k) => { (f.firstElementChild.style.borderRadius = "10px", f.firstElementChild).style.outline = k === i ? "3px solid var(--blue)" : ""; f.firstElementChild.style.outlineOffset = "-3px"; });
    says.textContent = `Generation ${run.generation}. Best of these seven: ${num(best.total)}, ${i ? `copy ${i}` : run.generation === 1 ? "the first spec" : "the kept spec"}.`;
    how.replaceChildren(make("h3", { textContent: "How the score is worked out" }),
      styled("p", "margin:0 0 6px;font-size:14px;color:var(--ink)", { textContent: `100 − outline % − size % − ${WEIGHT} × over budget %` }),
      styled("p", "margin:0 0 8px;font:13px/1.5 ui-monospace,Menlo,monospace;color:var(--ink)", { textContent: `Best: 100 − ${num(b.outline)} − ${num(b.size)} − ${WEIGHT} × ${num(b.over)} = ${num(b.total)}` }),
      styled("p", "margin:0;font-size:14px", { textContent: `Outline: how far the width is off at 116 heights from 6 sides, as a share of the target. Size: the average of height (target ${Math.round(t.height)} mm) and width (target ${Math.round(t.wide)} mm). Budget: ${BUDGET} triangles. Numbers here are rounded. Nothing looks at the label or the material.` }));
    const code = make("pre", { className: "pt-code" });
    code.style.padding = "0";
    for (const [k, v] of Object.entries(best.spec)) code.append(`${k}: `, best.changed.includes(k) && best !== run.parent ? make("mark", { textContent: v }) : String(v), "\n");
    kept.replaceChildren(make("h3", { textContent: "The best spec" }), code);
    line.replaceChildren(make("h3", { textContent: `Score of the kept spec: ${num(run.track.at(-1))}` }), chart(run.track));
  }
  const show = oncePerFrame(() => { panelsOf(t, run).forEach((p, i) => viewer.replace(i, p)); write(); });
  write();
  return {
    update(s, key) {
      if (key === "wire") return viewer.setWireframe(s.wire);
      if (key === "next") run = next(run, s.seed, t);
      if (key === "ten") for (let i = 0; i < 10; i++) run = next(run, s.seed, t);
      if (key === "reset" || key === "seed") run = begin(s.seed, t);
      show.go();
    },
    dispose() { show.stop(); viewer.dispose(); },
  };
}

const lesson = {
  id: "spec-evolution",
  title: "Spec evolution",
  intro: "A bottle spec and six copies, each with three fields changed at random, two of which always affect the outline. The blue line is the target: the outline of glass-bottle_02.glb. Every score is measured from the same mesh you see.",
  look: "Before reading the scores, pick the copy you'd keep. Did the score agree? Run 10 generations, then change the seed: do different seeds end at the same bottle? What would you add to the score so it rewards what you look for? The same seed always gives the same bottles. If no copy beats the kept spec, it's kept again.",
  controls: [
    { key: "next", label: "Keep the best, breed the next", type: "action" },
    { key: "ten", label: "Run 10 generations", type: "action" },
    { key: "reset", label: "Start over", type: "action" },
    { key: "seed", label: "Seed", type: "range", min: 1, max: 40, value: START_SEED },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null, labels = null;
export async function mount(stage) {
  if (!still) {
    const t = await getTarget(), run = begin(START_SEED, t), top = run.children.slice(0, 4), best = top.reduce((a, b) => (b.total > a.total ? b : a));
    still = renderStill(top.map((c) => ({ object: buildBottle(c.spec), setup: targetLine(t), frame: { reach: 0.047, rise: 0.142 } })), { pitch: 0.08, yaw: 0.35, width: 640, height: 400 });
    labels = top.map((c) => [num(c.total), c === best]);
  }
  const box = styled("div", "display:grid;grid-template-rows:auto minmax(0,1fr);width:100%;height:100%;padding:10px 46px 0 0;box-sizing:border-box"), row = styled("div", "display:grid;grid-template-columns:repeat(4,1fr);text-align:center;font:400 14px 'IBM Plex Sans',sans-serif");
  row.append(...labels.map(([text, best]) => make("div", {}, best ? styled("mark", MARK, { textContent: text }) : text)));
  box.append(row, styled("img", "width:100%;height:100%;object-fit:contain;min-height:0", { src: still, alt: "" }));
  mountCard(stage, box, lesson);
}
