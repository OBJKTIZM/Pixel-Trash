/* Decay axis: one age value on a chip bag, from new to ruined. Six processes follow it, each on its own curve. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { disposeScene, el, makeBooth, makeTiles, sun } from "./lib/pilotb-booth.js";
import { groundDisc } from "./lib/b09-kit.js";
import { PROCESSES, TRIANGLES, makeBag, stateAt } from "./lib/b10-bag.js";

const AGES = [0, 0.25, 0.5, 0.75, 1], pct = (v) => `${Math.round(v * 100)}%`;

function bagScene(booth, age, step) {
  const scene = new THREE.Scene(), table = new THREE.Group(), bag = makeBag(age, step), floor = groundDisc("soil", 0.185, 9), camera = new THREE.PerspectiveCamera(24, 1, 0.05, 5);
  scene.environment = booth.env; scene.environmentIntensity = 0.8;
  sun(scene, { intensity: 2.2, span: 0.17, position: [0.28, 0.42, 0.22] });
  floor.position.y = -0.0006;
  table.add(bag.mesh, floor);
  scene.add(table);
  return {
    set: bag.set,
    draw(canvas, { yaw, pitch }, w = canvas.width, h = canvas.height, dx = 0, dy = 0) {
      table.rotation.y = yaw;
      const aspect = w / h, half = Math.tan((12 * Math.PI) / 180), tall = 0.104 * Math.sin(pitch) + 0.026, d = Math.max(tall / half, 0.112 / (half * aspect)) + 0.06;
      camera.position.set(0, 0.008 + Math.sin(pitch) * d, Math.cos(pitch) * d);
      camera.lookAt(0, 0.008, 0);
      booth.shoot(scene, camera, canvas, w, h, dx, dy);
    },
    free() { disposeScene(scene); },
  };
}

const START = { age: 0.5 }, LOOK = { yaw: 0.35, pitch: 0.82 };
const STYLE = `.b10-top{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:8px}
.b10-top canvas{height:clamp(240px,52vh,640px)}.b10-strip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:8px}
.b10-strip canvas{height:clamp(96px,20vh,240px)}.b10-bag figure{margin:0;min-width:0}
:where(.b10-bag figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}
.b10-bag canvas{display:block;width:100%}.b10-bag figcaption{padding:8px 2px 0;font-size:13px;line-height:1.35;color:var(--faint)}.b10-bag figcaption b{display:block;font-size:14px;font-weight:400;color:var(--soft)}
.b10-bag:focus-visible{outline:3px solid var(--blue);outline-offset:2px;border-radius:10px}
.b10-row{display:grid;grid-template-columns:1fr auto;gap:1px 8px;font-size:14px;margin-top:9px}.b10-row span:last-of-type{font-variant-numeric:tabular-nums;font-weight:400}
.b10-row svg{grid-column:1/-1;display:block;width:100%;height:26px}
@media(max-width:700px){.b10-top{grid-template-columns:1fr}.b10-strip{gap:4px}.b10-strip figcaption{padding:4px 5px}.b10-strip figcaption b{font-size:13px}.b10-strip canvas{height:84px}}`;
const svgOf = (text) => { const d = document.createElement("div"); d.innerHTML = text; return d.firstChild; };
// A process's own curve over the age, and where it is now.
function row([key, label, curve]) {
  const pts = Array.from({ length: 61 }, (_, i) => `${(i / 60) * 300},${24 - curve(i / 60) * 22}`).join(" ");
  const chart = svgOf(`<svg viewBox="0 0 300 26" preserveAspectRatio="none" role="img" aria-label="${label}, over the age"><polygon points="0,24 ${pts} 300,24" fill="var(--blue)" opacity=".16"/><polyline points="${pts}" fill="none" stroke="var(--blue)" stroke-width="2" vector-effect="non-scaling-stroke"/><line y1="0" y2="26" stroke="var(--ink)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`);
  const value = el("span"), line = chart.querySelector("line");
  return { node: el("div", { className: "b10-row" }, el("span", { textContent: label }), value, chart), set(age, s) { value.textContent = pct(s[key]); line.setAttribute("x1", age * 300); line.setAttribute("x2", age * 300); } };
}

const lesson = {
  id: "decay-axis",
  title: "Decay axis",
  intro: "A chip bag with one age value. The large bag follows the slider, and the five below stay at fixed ages. The curves show what the one number drives, and when.",
  look: "Drag the age slowly. Is there any point where the bag looks wrong, or looks like two ages at once? Which colors go first? Pick an age and say how long the bag has been outside, then ask someone else. The curves, the order and the ages are this card's guess, not measured from real litter.",
  controls: [{ key: "age", label: "Age", type: "range", min: 0, max: 1, step: 0.01, value: START.age, format: pct }],
  async body(root, { state }) {
    const booth = makeBooth(), look = { ...LOOK }, main = bagScene(booth, state.age, 1), strip = AGES.map((a) => bagScene(booth, a, 2));
    const big = el("canvas"), caption = el("figcaption"), rows = PROCESSES.map(row), side = el("div", { className: "pt-card" }, el("h3", { textContent: "What the age drives" }), ...rows.map((r) => r.node));
    const small = AGES.map(() => el("canvas"));
    const wrap = el("div", { className: "b10-bag" },
      el("div", { className: "b10-top" }, el("figure", {}, big, caption), side),
      el("div", { className: "b10-strip" }, ...AGES.map((a, i) => el("figure", {}, small[i], el("figcaption", {}, el("b", { textContent: a ? (a < 1 ? pct(a) : "Ruined") : "New" }))))));
    root.append(el("style", { textContent: STYLE }), wrap);
    const say = () => {
      const s = stateAt(state.age);
      for (const r of rows) r.set(state.age, s);
      caption.replaceChildren(el("b", { textContent: `Age ${pct(state.age)}` }), `${TRIANGLES.toLocaleString("en-US")} triangles at every age. Shape, paint and tears are made from the age alone.`);
    };
    say();
    const run = makeTiles(wrap, [{ canvas: big, draw: (c) => main.draw(c, look) }, ...strip.map((s, i) => ({ canvas: small[i], draw: (c) => s.draw(c, look) }))], { turn(dx, dy) { look.yaw += dx; look.pitch = THREE.MathUtils.clamp(look.pitch + dy, 0.2, 1.45); }, label: "Chip bags. Drag, or use the arrow keys, to turn them." });
    let queued = 0;
    return {
      update() { cancelAnimationFrame(queued); queued = requestAnimationFrame(() => { main.set(state.age); say(); run.schedule(); }); },
      dispose() { cancelAnimationFrame(queued); run.dispose(); for (const s of [main, ...strip]) s.free(); booth.free(); },
    };
  },
};

let still = null;
function makeStill() {
  const booth = makeBooth(), sheet = el("canvas", { width: 640, height: 400 });
  [0, 0.4, 0.7, 1].forEach((a, i) => { const s = bagScene(booth, a, 2); s.draw(sheet, LOOK, 320, 200, (i % 2) * 320, Math.floor(i / 2) * 200); s.free(); });
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
