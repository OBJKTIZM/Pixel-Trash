/* Turntable thumbnails: eight models on looping turntables with one fixed setup, beside the same models each shot its own way. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { aim, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { RAD, STYLE, TAU, calmQuery, canvasOf, copyOf, el, loadProps, makeLoop, makeSet, nameOf, num, nums, patchFor, pointsOf, shadowed, turnOf } from "./lib/b16-kit.js";

const IDS = ["paint", "shoe", "can", "wine", "sprayer", "jar", "coffee", "milk"];
const COLUMNS = 4, FIXED = { tilt: 16, lens: 24, start: 20, light: [-1.2, 1.9, 1.5], power: 2.1, color: 0xfff6ea, env: 0.75, floor: 0xb9b5ad, roll: 0, zoom: 1, shift: [0, 0], turns: 1 };
// One setup per model, the way shots drift when each is set up by hand. turns: turns per loop, minus is backward.
const OWN = [
  { tilt: 4, lens: 24, start: 205, light: [2, 0.5, 1.2], power: 3.4, color: 0xffd9a0, env: 0.45, floor: 0xd6c7a8, zoom: 1.28, shift: [0.1, 0.05] },
  { tilt: 47, lens: 24, start: 70, light: [-0.6, 2.4, -1.4], power: 1.6, color: 0xffffff, env: 0.9, floor: 0x8fa0ad, zoom: 0.66, turns: -1 },
  { tilt: -3, lens: 50, start: 130, light: [0.2, 2.6, 0.4], power: 4.4, color: 0xffffff, env: 1, floor: 0xf2f0ea, zoom: 0.8 },
  { tilt: 30, lens: 14, start: 0, light: [1.8, 1, -0.8], power: 1, color: 0x9fc0ff, env: 0.22, floor: 0x3e4650, zoom: 1.05, roll: 7 },
  { tilt: 12, lens: 36, start: 265, light: [-2, 1.2, 0.6], power: 2.6, color: 0xffe9cf, env: 0.6, floor: 0xb7a58e, zoom: 0.6, shift: [-0.18, -0.08], turns: -1 },
  { tilt: 62, lens: 24, start: 15, light: [-0.3, 1.8, 2], power: 2, color: 0xffffff, env: 0.8, floor: 0xa9b3a3, zoom: 0.9 },
  { tilt: 21, lens: 18, start: 160, light: [1, 0.35, -1.8], power: 5, color: 0xffb46b, env: 0.25, floor: 0x5a4a40, zoom: 1.2, shift: [0, -0.12], roll: -5 },
  { tilt: 8, lens: 60, start: 300, light: [1.6, 1.8, 1.4], power: 1.2, color: 0xe8ffe6, env: 1.25, floor: 0xcfd6cf, zoom: 0.72 },
].map((o) => ({ ...FIXED, ...o }));

/* One scene, reused for every picture: the model, the light, the floor and the camera are set just before each shot. */
async function makeTable(booth, ids = IDS) {
  const set = makeSet(booth, { span: 0.3, mapSize: 512 }), camera = new THREE.PerspectiveCamera(24, 1);
  const models = (await loadProps(ids)).map((o) => {
    const g = new THREE.Group(), copy = shadowed(copyOf(o)), points = pointsOf(o);
    let reach = 0, rise = 0;
    for (let i = 0; i < points.length; i += 3) { reach = Math.max(reach, Math.hypot(points[i], points[i + 2])); rise = Math.max(rise, points[i + 1]); }
    g.add(copy, patchFor(copy));
    g.visible = false;
    set.table.add(g);
    return { g, points, reach, rise: rise / 2 };
  });
  const most = { reach: Math.max(...models.map((m) => m.reach)), rise: Math.max(...models.map((m) => m.rise)) };
  const v = new THREE.Vector3();
  return {
    set,
    draw(k, s, turn, canvas, dx, dy, w, h, scale) {
      const m = models[k], f = scale ? most : m, tilt = s.tilt * RAD, span = Math.max(f.reach, f.rise);
      models.forEach((x) => { x.g.visible = x === m; });
      m.g.rotation.y = s.start * RAD + turn * TAU * s.turns;
      set.light.color.set(s.color); set.light.intensity = s.power;
      set.light.position.set(...s.light).multiplyScalar(0.6);
      set.scene.environmentIntensity = s.env;
      set.ground.material.color.set(s.floor);
      camera.fov = s.lens;
      // The same framing rule at any tilt: the upright cylinder the model turns inside.
      aim(camera, { target: [0, m.rise, 0], reach: f.reach * 1.14, rise: (f.rise * Math.cos(tilt) + f.reach * Math.abs(Math.sin(tilt))) * 1.14, pitch: tilt }, w / h);
      camera.zoom = s.zoom;
      camera.rotateZ(s.roll * RAD);
      camera.translateX(-s.shift[0] * span); camera.translateY(-s.shift[1] * span);
      if (camera.position.y < 0.004) camera.position.y = 0.004;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      booth.shoot(set.scene, camera, canvas, w, h, dx, dy);
      // Share of the picture's height the model covers right now
      let lo = 1, hi = -1;
      for (let i = 0; i < m.points.length; i += 3) { v.fromArray(m.points, i).applyMatrix4(m.g.matrixWorld).project(camera); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
      return (Math.min(1, hi) - Math.max(-1, lo)) / 2;
    },
    free() { for (const m of models) set.table.remove(m.g); set.free(); },
  };
}
function drawPanel(table, canvas, setups, turn, scale) {
  const rows = Math.ceil(IDS.length / COLUMNS), W = canvas.width, H = canvas.height, fills = [];
  IDS.forEach((_, i) => {
    const c = i % COLUMNS, r = Math.floor(i / COLUMNS), x = Math.round((c * W) / COLUMNS), y = Math.round((r * H) / rows), gap = Math.max(1, Math.round(W / 300));
    fills.push(table.draw(i, setups[i], turn, canvas, x, y, Math.round(((c + 1) * W) / COLUMNS) - x - (c < COLUMNS - 1 ? gap : 0), Math.round(((r + 1) * H) / rows) - y - (r < rows - 1 ? gap : 0), scale));
  });
  return fills;
}
const say = (v, d) => num(v, d).replace("-", "−");
const spread = (list, unit = "", d = 0) => { const a = Math.min(...list), b = Math.max(...list); return say(a, d) === say(b, d) ? `${say(a, d)}${unit}` : `${say(a, d)} to ${say(b, d)}${unit}`; };

async function body(root, { state }) {
  const booth = makeBooth(), table = await makeTable(booth), same = IDS.map(() => FIXED);
  let turn = 0, shown = 0;
  root.append(el("style", { textContent: STYLE + `
.tt{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tt canvas{width:100%;aspect-ratio:1.5}
.tt-bar input{width:min(260px,46vw);accent-color:var(--blue);min-height:32px}
.pt-lesson .tt-bar button{min-width:52px;border:0;padding:5px 0;text-align:left;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}
.tt-bar label{flex-wrap:nowrap;min-width:0}
.tt-bar output{font-variant-numeric:tabular-nums;min-width:4ch;display:inline-block;color:var(--ink);font-weight:400}
@media(max-width:700px){.tt{grid-template-columns:minmax(0,1fr)}}` }));
  const sides = [["One camera, one light", same], ["Every model shot its own way", OWN]].map(([name, setups]) => {
    const canvas = canvasOf(8), info = el("div");
    return { canvas, setups, info, fig: el("figure", { className: "fig" }, canvas, el("figcaption", { className: "cap" }, el("b", { textContent: name }), info)) };
  });
  const play = el("button", { type: "button" }), at = el("input", { type: "range", min: 0, max: 359, step: 1, value: 0, ariaLabel: "Place in the loop" }), out = el("output");
  const grid = el("div", { className: "tt" }, ...sides.map((s) => s.fig));
  root.append(el("div", { className: "b16" },
    el("div", { className: "bar tt-bar" }, play, el("label", { className: "bar" }, "Place in the loop", at), out),
    grid,
    el("p", { className: "note", textContent: `Both sets use the same ${IDS.length} models and materials: ${IDS.map((id) => nameOf(id).toLowerCase()).join(", ")}. The numbers are the settings used to draw each picture, and height is measured from the model's points in the picture on screen. The second set was made by hand for this example. It doesn't copy anyone's real shots. Every loop turns a whole number of times, so its last picture runs into its first.` })));
  const tiles = makeTiles(grid, sides.map((s, i) => ({
    canvas: s.canvas,
    draw(c) {
      const fills = drawPanel(table, c, s.setups, turn, i === 0 && state.frame === "scale");
      if (performance.now() - shown < 350 && i === 0 && loop.on) return;
      if (i === 0) shown = performance.now();
      const range = (k, unit) => spread(s.setups.map((x) => x[k]), unit);
      s.info.replaceChildren(nums([["Camera tilt", range("tilt", "°")], ["Lens", range("lens", "°")], ["Starts turned to", range("start", "°")], ["Light power", spread(s.setups.map((x) => x.power), "", 1)], ["Model fills the height", spread(fills.map((f) => f * 100), "%")]]));
    },
  })));
  const place = () => { const d = turnOf(turn * 360); at.value = d; out.textContent = `${d}°`; };
  const loop = makeLoop((dt) => { turn = (turn + dt / state.seconds) % 1; place(); tiles.schedule(); });
  const set = (on) => { if (on) loop.play(); else loop.pause(); play.textContent = on ? "Pause" : "Play"; play.className = on ? "" : "solid"; shown = 0; tiles.schedule(); };
  const calmer = () => { if (calmQuery.matches) set(false); };
  play.addEventListener("click", () => set(!loop.on));
  at.addEventListener("input", () => { set(false); turn = Number(at.value) / 360; place(); tiles.schedule(); });
  calmQuery.addEventListener("change", calmer);
  place();
  set(!calmQuery.matches);
  return {
    update() { shown = 0; tiles.schedule(); },
    dispose() { loop.pause(); calmQuery.removeEventListener("change", calmer); tiles.dispose(); table.free(); booth.free(); },
  };
}

const lesson = {
  id: "turntable-thumbnails",
  title: "Turntable thumbnails",
  intro: "Eight models on looping turntables, twice. The first set uses one camera, lens, light and floor for all of them. In the second, each model was set up separately.",
  look: "Which set lets you compare color, size and finish between two models? Is the wine bottle in the second set a darker glass, or only lit darker? Pause and move through the loop: at which turn does each model say what it is, and does one start angle suit all eight? Then try true scale in the first set. What does it give, and what does it cost?",
  controls: [
    { key: "frame", label: "Framing in the first set", type: "choice", value: "fit", options: [["fit", "Each fills its picture"], ["scale", "True scale"]] },
    { key: "seconds", label: "One turn takes", type: "range", min: 4, max: 16, step: 1, value: 8, format: (v) => `${v} seconds` },
  ],
  body,
};

async function picture() {
  const booth = makeBooth(), table = await makeTable(booth), out = canvasOf(640, 400);
  for (const [side, setups] of [[0, IDS.map(() => FIXED)], [1, OWN]]) for (let i = 0; i < 4; i++) table.draw(i, setups[i], 0, out, side * 324 + (i % 2) * 158, Math.floor(i / 2) * 201, 156, 199, false);
  table.free(); booth.free();
  return out.toDataURL("image/jpeg", 0.9);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
