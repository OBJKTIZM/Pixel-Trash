/* Standard tangent space: one normal map, baked for MikkTSpace tangents, read back with the right tangents and four wrong ways.
   The errors are worked out per texture pixel against the high poly's own normals. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { at, basis, encode, raster } from "./lib/b07-bake.js";
import { PAINTS } from "./lib/b07-paint.js";
import { STYLE, canvasOf, highGeometry, inBands, lowGeometry, makeScene, mikkShader, once, paintMap, stitch, texture, tile, turner, work } from "./lib/b07-view.js";

const W = 512, CAGE = 0.014, TOP = 30;                       // TOP: degrees at the bright end of the scale

const VARIANTS = [
  { key: "mikk", name: "Matching", text: "Baked for MikkTSpace, drawn with MikkTSpace tangents" },
  { key: "pixel", name: "No stored tangents", text: "Worked out per pixel, as three.js does when a mesh has none" },
  { key: "average", name: "Shared mirror seam", text: "three.js computeTangents: both halves share one tangent on the mirror line" },
  { key: "green", name: "Green flipped", text: "Right tangents, but the green channel is read upside down" },
  { key: "sign", name: "Mirror sign lost", text: "Right tangents, but mirrored UVs are treated as normal" },
];

// Degree scale: dark blue, violet, orange, pale yellow.
const STOPS = [[0, [24, 34, 66]], [0.2, [86, 50, 124]], [0.5, [206, 84, 74]], [0.78, [246, 168, 62]], [1, [252, 244, 190]]];
function ramp(v) {
  const t = Math.min(1, Math.max(0, v));
  const i = Math.max(1, STOPS.findIndex(([s]) => t <= s)), [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (t - a) / (b - a);
  return ca.map((c, n) => c + (cb[n] - c) * k);
}

// three.js computeTangents on the welded mesh, spread back out to one per corner.
function averaged(low) {
  const g = lowGeometry(low, { tangents: null }), out = new Float32Array(low.count * 12);
  g.computeTangents();
  for (let i = 0; i < low.count * 3; i++) for (let k = 0; k < 4; k++) out[i * 4 + k] = g.attributes.tangent.array[g.index.array[i] * 4 + k];
  g.dispose();
  return out;
}

const source = once(async () => {
  const [{ high, tree }, low] = await Promise.all([work("high", { shape: "fuel", marks: false, step: 0.003 }), work("low", { shape: "fuelCanLow", bevel: false, corner: 1, mirror: true, size: W })]);
  const [parts, paint, colors] = await Promise.all([inBands("normals", W, { low, high, tree, cage: CAGE }, 2), paintMap(low, W, { base: PAINTS.blue }), work("paint", { name: "points", pos: high.pos, base: PAINTS.blue })]);
  const normal = stitch(parts.map((p) => p.normal), Float32Array), state = stitch(parts.map((p) => p.state), Uint8Array), r = raster(low, W);
  const map = encode(low, r, normal, state, low.tan), tan = averaged(low);
  // The mirrored copy of a triangle: same chart, right after the originals, with its corners in reverse.
  const size = {}; for (let f = 0; f < low.count; f++) if (!low.mirrored[f]) size[low.chart[f]] = (size[low.chart[f]] || 0) + 1;
  const twin = new Int32Array(low.count).fill(-1);
  for (let f = 0; f < low.count; f++) if (!low.mirrored[f] && low.mirrored[f + size[low.chart[f]]] && low.chart[f + size[low.chart[f]]] === low.chart[f]) twin[f] = f + size[low.chart[f]];
  const m = new Array(9), n = [0, 0, 0], results = {};
  for (const { key } of VARIANTS) {
    const heat = [0, 1].map(() => new Uint8ClampedArray(W * W * 4)), seen = [];
    for (let o = 0; o < W * W; o++) {
      const f0 = r.tri[o];
      if (f0 < 0) continue;
      for (const side of [0, 1]) {
        const f = side ? twin[f0] : f0;
        if (f < 0 || state[o] !== 2) { heat[side].set([24, 34, 66, 255], o * 4); continue; }
        const u = r.b1[o], v = r.b2[o];
        basis(key === "pixel" ? "pixel" : key === "average" ? "three" : "mikk", low, key === "average" ? tan : low.tan, f, u, side ? 1 - u - v : v, m, key === "sign");
        const a = map[o * 4] / 127.5 - 1, b = (map[o * 4 + 1] / 127.5 - 1) * (key === "green" ? -1 : 1), c = map[o * 4 + 2] / 127.5 - 1;
        for (let k = 0; k < 3; k++) n[k] = m[k] * a + m[3 + k] * b + m[6 + k] * c;
        const l = Math.hypot(...n), z = normal[o * 3 + 2] * (side ? -1 : 1);
        const deg = Math.acos(Math.min(1, Math.max(-1, (n[0] * normal[o * 3] + n[1] * normal[o * 3 + 1] + n[2] * z) / l))) * 180 / Math.PI;
        seen.push(deg);
        const q = ramp(deg / TOP);
        heat[side].set([q[0], q[1], q[2], 255], o * 4);
      }
    }
    seen.sort((x, y) => x - y);
    results[key] = { heat: heat.map((h) => canvasOf(h, W)), mean: seen.reduce((s, x) => s + x, 0) / seen.length, p95: seen[Math.floor(seen.length * 0.95)] };
  }
  return { high, colors, low, tan, map: canvasOf(map, W), paint: canvasOf(paint, W), results };
});

function buildScenes(booth, src) {
  const paint = texture(src.paint, true), normal = texture(src.map), look = { roughness: 0.34, metalness: 0 };
  const sceneOf = (object) => makeScene(booth, object, { span: 0.4, patch: [0.5, 0.34], frame: { target: [0.005, 0.216, 0], reach: 0.2, rise: 0.25 } });
  const ready = (mesh) => { mesh.castShadow = mesh.receiveShadow = true; return mesh; };
  const list = [{ scene: sceneOf(ready(new THREE.Mesh(highGeometry(src.high, src.colors), new THREE.MeshStandardMaterial({ ...look, vertexColors: true })))) }];
  for (const { key } of VARIANTS) {
    const material = new THREE.MeshStandardMaterial({ ...look, map: paint, normalMap: normal });
    if (key !== "pixel" && key !== "average") mikkShader(material);
    if (key === "green") material.normalScale.set(1, -1);
    let tan = key === "pixel" ? null : key === "average" ? src.tan : src.low.tan;
    if (key === "sign") { tan = Float32Array.from(tan); for (let i = 3; i < tan.length; i += 4) tan[i] = 1; }
    const group = new THREE.Group(), heat = new THREE.Group();
    for (const side of [0, 1]) {
      const g = lowGeometry(src.low, { tangents: tan, only: (f) => src.low.mirrored[f] === side });
      group.add(ready(new THREE.Mesh(g, material)));
      heat.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: texture(src.results[key].heat[side], true), toneMapped: false })));
    }
    list.push({ scene: sceneOf(group), heat: sceneOf(heat) });
  }
  return list;
}

const START = { yaw: -1.02, pitch: 0.24, angle: 0 };
const lesson = {
  id: "standard-tangent-space",
  title: "Standard tangent space",
  intro: "The same normal map on the same 274-triangle fuel can, read five ways. Under each can is how far its surface directions are off from the high poly, in degrees.",
  look: "Which mistakes can you spot from the shading alone, and which only in the error picture? Turn the cans to the back and move the light. Why might the map look right in one program and wrong in another? To make the mismatch plain, this can has no bevels and every normal is averaged, so the map has a lot to correct. The back half mirrors the front's UVs. Everything is drawn here with three.js, so this shows mismatched rules, not any particular engine.",
  controls: [{ key: "light", label: "Light angle", type: "range", min: -180, max: 180, step: 5, value: 0, format: (v) => `${v}°` }],
  async body(root) {
    const src = await source(), booth = makeBooth(), scenes = buildScenes(booth, src), look = { ...START };
    const ref = tile("High poly", "What the map was baked from"), tiles = [{ canvas: ref.canvas, draw: (c) => scenes[0].scene.draw(c, look) }];
    const key = el("div", { className: "b7t-key" }, el("b", { textContent: "Degrees off" }), el("div", { className: "b7t-ramp" }), el("div", { className: "b7t-ends" }, el("span", { textContent: "0°" }), el("span", { textContent: `${TOP / 2}°` }), el("span", { textContent: `${TOP}° or more` })));
    key.querySelector(".b7t-ramp").style.background = `linear-gradient(90deg,${STOPS.map(([t, c]) => `rgb(${c}) ${t * 100}%`)})`;
    ref.fig.insertBefore(key, ref.fig.lastChild);
    const grid = el("div", { className: "b7-tiles b7t" }, ref.fig);
    VARIANTS.forEach((v, i) => {
      const t = tile(v.name, v.text), below = el("canvas"), r = src.results[v.key];
      t.fig.insertBefore(below, t.fig.lastChild);
      t.say(el("span", { className: "b7t-num", textContent: `Average ${r.mean.toFixed(1)}°, worst 5% over ${r.p95.toFixed(r.p95 < 10 ? 1 : 0)}°` }), v.text);
      grid.append(t.fig);
      tiles.push({ canvas: t.canvas, draw: (c) => scenes[i + 1].scene.draw(c, look) }, { canvas: below, draw: (c) => scenes[i + 1].heat.draw(c, look) });
    });
    grid.style.cssText = "--n:6;--m:2;--h:clamp(170px,29vh,320px);--hm:170px";
    root.append(el("style", { textContent: STYLE + `.b7t .b7t-num{color:var(--ink);font-weight:400}
.b7t-key{height:var(--h);box-sizing:border-box;padding:14px 12px;display:grid;align-content:center;gap:8px;font-size:13px}
.b7t-ramp{height:16px;border-radius:4px}.b7t-ends{display:flex;justify-content:space-between;color:var(--mute)}
@media(max-width:1000px){.b7-tiles.b7t{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:700px){.b7-tiles.b7t{grid-template-columns:repeat(2,minmax(0,1fr))}.b7t-key{height:var(--hm)}}` }), el("div", { className: "b7" }, grid));
    const run = makeTiles(grid, tiles, { turn: turner(look) });
    return {
      update(s) { look.angle = (s.light * Math.PI) / 180; run.schedule(); },
      dispose() { run.dispose(); for (const s of scenes) { s.scene.free(); s.heat?.free(); } booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const src = await source(), booth = makeBooth(), scenes = buildScenes(booth, src), sheet = el("canvas", { width: 640, height: 400 });
  [1, 2, 4, 5].forEach((i, k) => { scenes[i].scene.draw(sheet, START, 160, 200, k * 160, 0); scenes[i].heat.draw(sheet, START, 160, 200, k * 160, 200); });
  for (const s of scenes) { s.scene.free(); s.heat?.free(); }
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
