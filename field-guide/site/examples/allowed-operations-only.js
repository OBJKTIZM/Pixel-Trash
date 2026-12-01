/* Allowed operations only: one litter bin, with its opening cut by a boolean and made by inset and extrude. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { aim, backdrop, contactPatch, disposeScene, el, makeBooth, makeTiles, rng, sun } from "./lib/pilotb-booth.js";
import { STYLE, canvasTexture, num, say, tile, tiles, turner } from "./lib/b06-kit.js";
import { THIN, booleanBin, build, insetBin } from "./lib/b06-bin.js";

// Enamel paint with a stencil. The texture wraps once around the bin.
let paint = null;
function enamel() {
  if (paint) return paint;
  const W = 2048, H = 1024, c = el("canvas", { width: W, height: H }), o = el("canvas", { width: W / 2, height: H / 2 }), x = c.getContext("2d"), y = o.getContext("2d"), r = rng(8);
  const at = (m) => H * (1 - m / 0.962);
  x.fillStyle = "#1d4a3a"; x.fillRect(0, 0, W, H);
  y.fillStyle = "rgb(255,66,0)"; y.fillRect(0, 0, W / 2, H / 2);
  for (const [a, b] of [[0.388, 0.442], [0.799, 0.85]]) { x.fillStyle = "#c79a3d"; x.fillRect(0, at(b), W, at(a) - at(b)); y.fillStyle = "rgb(255,80,90)"; y.fillRect(0, at(b) / 2, W, (at(a) - at(b)) / 2); }
  x.fillStyle = "#12251f"; x.fillRect(0, at(0.052), W, H);
  // Front is at u where the seam is 7 columns round: 13 of 20 columns on.
  for (const u of [13 / 20, 13 / 20 - 0.5]) {
    const X = u * W;
    x.fillStyle = "#e6c46a"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "800 84px Arial, sans-serif"; x.fillText("LITTER", X, at(0.2));
    x.font = "700 34px Arial, sans-serif"; x.fillText("WENBRIDGE TOWN COUNCIL", X, at(0.12), 420);
    x.beginPath(); x.arc(X, at(0.315), 34, 0, 7); x.fill();
    x.fillStyle = "#1d4a3a"; x.beginPath(); x.moveTo(X - 18, at(0.315) - 14); x.lineTo(X + 18, at(0.315) - 14); x.lineTo(X + 12, at(0.315) + 22); x.lineTo(X - 12, at(0.315) + 22); x.fill();
  }
  const g = x.createLinearGradient(0, at(0.14), 0, H);
  g.addColorStop(0, "rgba(40,30,18,0)"); g.addColorStop(1, "rgba(40,30,18,.75)");
  x.fillStyle = g; x.fillRect(0, at(0.14), W, H);
  for (let i = 0; i < 260; i++) { const px = r() * W, py = at(0.02 + r() * r() * 0.5), s = 1 + r() * 4; x.fillStyle = i % 2 ? "rgba(96,52,26,.8)" : "rgba(190,186,170,.5)"; x.beginPath(); x.ellipse(px, py, s * 1.4, s, r() * 3, 0, 7); x.fill(); }
  for (let i = 0; i < 60; i++) { const px = r() * W, py = r() * H; x.strokeStyle = `rgba(170,200,180,${0.1 + r() * 0.2})`; x.lineWidth = 1 + r(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + 10 + r() * 50, py + r() * 20 - 10); x.stroke(); }
  return (paint = { color: c, surface: o });
}
// `close` looks at the opening only. `half` shows both sides of the sheet, for models that aren't closed yet.
function makeBin(booth, { close = false, half = false, clay = false } = {}) {
  const scene = new THREE.Scene(), table3 = new THREE.Group(), p = enamel(), map = canvasTexture(p.color, { repeat: true }), orm = canvasTexture(p.surface, { srgb: false, repeat: true });
  const side = half ? THREE.DoubleSide : THREE.FrontSide;
  const painted = new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, vertexColors: true, side });
  const gloss = new THREE.MeshStandardMaterial({ color: 0xa8acb0, roughness: 0.24, metalness: 0.25, vertexColors: true, side });
  const dull = new THREE.MeshStandardMaterial({ color: 0xd6d5d0, roughness: 0.9, vertexColors: true, side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  // Stripes that follow the direction a surface faces, as used to check car bodies.
  const zebra = el("canvas", { width: 512, height: 512 }), zx = zebra.getContext("2d");
  for (let i = 0; i < 512; i++) { const k = Math.asin((i - 255.5) / 256) / (Math.PI / 2); zx.fillStyle = Math.sin(k * 52) > 0 ? "#f4f4f2" : "#23262b"; zx.fillRect(i, 0, 1, 512); }
  const stripes = new THREE.MeshMatcapMaterial({ matcap: canvasTexture(zebra), vertexColors: true, side });
  const red = new THREE.MeshBasicMaterial({ color: 0xe8352b, toneMapped: false, side: THREE.DoubleSide });
  const ink = new THREE.LineBasicMaterial({ color: 0x1a3fd0, toneMapped: false, transparent: half, opacity: half ? 0.45 : 1 });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), painted), thin = new THREE.Mesh(new THREE.BufferGeometry(), red), lines = new THREE.LineSegments(new THREE.BufferGeometry(), ink);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.environment = booth.env;
  scene.environmentIntensity = 0.8;
  sun(scene, { span: 0.8, position: [-1.6, 2.6, 2.4], intensity: 1.5 });
  table3.add(mesh, thin, lines);
  if (!half) table3.add(contactPatch(0.62, 0.62, 0.55));
  scene.add(table3, backdrop({ size: 1.1, color: 0xb9b5ad, back: -2.2 }));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  return {
    set(polygons, options) {
      for (const o of [mesh, thin, lines]) o.geometry.dispose();
      const b = build(polygons, options);
      mesh.geometry = b.geometry; thin.geometry = b.thin; lines.geometry = new THREE.WireframeGeometry(b.geometry);
      return b;
    },
    draw(canvas, look, { wire = false, finish = "paint", marks = true } = {}) {
      table3.rotation.y = look.yaw;
      mesh.material = wire ? dull : finish === "paint" ? painted : finish === "gloss" ? gloss : stripes;
      lines.visible = wire;
      thin.visible = wire && marks;
      aim(camera, close ? { target: [0, 0.655, 0], reach: 0.275, rise: 0.35, pitch: look.pitch } : { target: [0, 0.64, 0], reach: 0.27, rise: 0.36, pitch: look.pitch }, canvas.width / canvas.height);
      booth.shoot(scene, camera, canvas);
    },
    free() { for (const m of [stripes.matcap, stripes, painted, gloss, dull, red, ink]) m.dispose(); disposeScene(scene); map.dispose(); orm.dispose(); },
  };
}

const STEPS = [
  ["Lathe", "Turn an outline into half the body", (t) => ({ sweep: Math.max(0.1, t), cut: false })],
  ["Inset", "Pull a smaller outline in from the wall", (t) => ({ inset: t, depth: 0, mirror: 0 })],
  ["Extrude", "Push it into the body", (t) => ({ depth: t, mirror: 0 })],
  ["Bevel", "Cut the sharp edge of the opening", (t) => ({ bevel: t, mirror: 0 })],
  ["Mirror", "Copy the other half, shown in blue", (t) => ({ bevel: 1, mirror: 1, gap: (1 - t) * 0.3 })],
];
const START = { finish: "stripes", shift: 9, round: 4, step: 100 };
const lesson = {
  id: "allowed-operations-only",
  title: "Allowed operations only",
  intro: "One litter bin with the same turned body. Boolean: its openings are cut out, live on this page. Inset: they are pulled and pushed from faces that were already there. Stripes follow the shading, and red marks thin triangles.",
  look: `Slide the cutter and change its corners. What moves besides the hole? One step per corner matches the inset bin's corners. Follow the stripes past each opening: where do they break, and which edges do they follow? Below, drag the steps back and forth: could you pick up this bin later and make the opening wider? Thin means an angle under ${THIN}°. Both bins use the same smoothing rule, and the cut faces are triangulated by three.js. Another tool's boolean would lay out its triangles differently. The bins are compared before the bevel.`,
  controls: [
    { key: "shift", label: "Boolean: move the cutter", type: "range", min: -40, max: 40, step: 1, value: START.shift, format: (v) => `${v} mm` },
    { key: "round", label: "Boolean: steps per corner", type: "range", min: 1, max: 8, value: START.round },
    { key: "finish", label: "Shading check", type: "choice", value: START.finish, options: [["stripes", "Stripes"], ["gloss", "Gloss gray"]] },
    { key: "step", label: "How far each step has gone", type: "range", min: 0, max: 100, step: 5, value: START.step, format: (v) => `${v}%` },
  ],
  async body(root, { state }) {
    const booth = makeBooth(), look = { yaw: 0.3, pitch: 0.16 }, turnLook = { yaw: -0.4, pitch: 0.2 };
    const cut = makeBin(booth, { close: true }), clean = makeBin(booth, { close: true }), steps = STEPS.map(() => makeBin(booth, { half: true }));
    const t = ["Boolean", "Boolean, shading", "Boolean, wires", "Inset", "Inset, shading", "Inset, wires"].map((n) => tile(n)), s = STEPS.map(([n], i) => tile(`${i + 1}. ${n}`));
    const grid = tiles(t, { height: "clamp(210px,31vh,340px)", phone: 3, phoneHeight: "150px" }), strip = tiles(s, { height: "170px", phoneHeight: "170px" });
    root.append(el("style", { textContent: STYLE }), el("div", { className: "b6" }, grid, el("div", {}, el("h3", { textContent: "The inset bin, one operation at a time" }), strip)));
    const words = (a, b, c, g) => {
      a.say(`${num(g.tris)} triangles`, `${num(g.verts)} vertices`);
      b.say(`${num(g.ngons)} faces have over 4 corners`);
      c.say(`${num(g.slivers)} thin triangles`, `Smallest angle ${g.least < 1 ? g.least.toFixed(1) : Math.round(g.least)}°`);
    };
    const apply = (key) => {
      if (key !== "step" && key !== "finish") words(t[0], t[1], t[2], cut.set(booleanBin({ shift: state.shift / 1000, round: state.round })));
      if (key === undefined) words(t[3], t[4], t[5], clean.set(insetBin()));
      if (key === undefined || key === "step") STEPS.forEach(([, text, f], i) => { const b = steps[i].set(insetBin(f(state.step / 100)), { region: i === 1, tint: true }); s[i].say(text, `${num(b.tris)} triangles`); });
    };
    apply();
    const run = makeTiles(grid, t.map((x, i) => ({ canvas: x.canvas, draw: (c) => (i < 3 ? cut : clean).draw(c, look, { wire: i % 3 === 2, finish: i % 3 ? state.finish : "paint" }) })), { turn: turner(look, -0.02, 0.9) });
    const run2 = makeTiles(strip, s.map((x, i) => ({ canvas: x.canvas, draw: (c) => steps[i].draw(c, turnLook, { wire: true, marks: false }) })), { turn: turner(turnLook, -0.02, 0.9), label: "Five steps. Drag, or use the arrow keys, to turn them." });
    return {
      update(_, key) { apply(key); (key === "step" ? run2 : run).schedule(); },
      dispose() { run.dispose(); run2.dispose(); for (const b of [cut, clean, ...steps]) b.free(); booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const booth = makeBooth(), sheet = el("canvas", { width: 640, height: 400 }), c = sheet.getContext("2d"), cell = el("canvas", { width: 320, height: 400 });
  [booleanBin(), insetBin()].forEach((p, i) => { const b = makeBin(booth, { close: true }); b.set(p); b.draw(cell, { yaw: 0.2, pitch: 0.12 }, { wire: true }); c.drawImage(cell, i * 320, 0); say(c, ["Boolean", "Inset"][i], i * 320 + 130, 34, { size: 30 }); b.free(); });
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= await makeStill();
  mountCard(stage, still, lesson);
}
