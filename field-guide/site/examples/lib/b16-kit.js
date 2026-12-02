/* Shared by the b16 rendering and export cards: props, camera framing, small scenes, styles and downloads. */
import * as THREE from "three";
import { loadModel } from "../../app/viewer.js";
import { backdrop, contactPatch, disposeScene, el, sun } from "./pilotb-booth.js";
import { copyOf, itemOf, loadItem } from "./b14-items.js";

export { copyOf, el };
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const num = (v, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const size = (n) => (n >= 1048576 ? `${num(n / 1048576, 2)} MB` : `${num(n / 1024, n < 10240 ? 1 : 0)} KB`);
export const turnOf = (d) => ((Math.round(d) % 360) + 360) % 360;
export const canvasOf = (w, h = w) => el("canvas", { width: w, height: h });
export const calmQuery = matchMedia("(prefers-reduced-motion: reduce)");

export const STYLE = `.b16{display:grid;gap:12px;min-width:0}
.b16 canvas{display:block}
.b16 h3{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0;color:var(--ink)}
.b16 .fig{margin:0;min-width:0}
:where(.b16 .fig)>:where(:first-child:not(.cap)){background:var(--g1);border-radius:10px;overflow:hidden}
.b16 .cap{padding:8px 2px 0;font-size:13px;line-height:1.4;color:var(--faint)}
.b16 .cap b{display:block;font-size:14px;font-weight:400;color:var(--soft)}
.b16 .cap span{display:block}
.b16 .cap strong,.b16 .note strong{color:var(--ink);font-variant-numeric:tabular-nums}
.b16 .note{margin:0;font-size:13px;line-height:1.45;color:var(--mute);max-width:none}
.b16 dl.nums{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;margin:4px 0 0;font-size:13px}
.b16 dl.nums dd{margin:0;color:var(--ink);font-weight:400;font-variant-numeric:tabular-nums;text-align:right}
.b16 .bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.b16 .yes,.b16 .no,.b16 .skip{display:inline-block;font-size:12px;font-weight:400;white-space:nowrap}
.b16 .yes{color:light-dark(#14592c,#9fe3b4)}
.b16 .no{color:light-dark(#8f2413,#ffb3a3)}
.b16 .skip{color:var(--mute);font-weight:500}
.b16 .pt-table{font-size:13px}.b16 .pt-table th,.b16 .pt-table td{padding:5px 8px;vertical-align:top}
.b16 .solid{background:var(--ink);color:var(--bg);border-color:var(--ink);font-weight:400}
.b16 .pix{image-rendering:pixelated}
.b16 :focus-visible{outline:3px solid var(--blue);outline-offset:2px}`;
export const nums = (rows) => el("dl", { className: "nums" }, ...rows.flatMap(([a, b]) => [el("dt", { textContent: a }), el("dd", {}, b)]));
export const mark = (ok, yes = "Match", no = "Differs") => el("span", { className: ok ? "yes" : "no", textContent: ok ? yes : no });
export function table(head, rows) {
  return el("div", { className: "pt-scroll", tabIndex: 0, role: "region", ariaLabel: "Table" }, el("table", { className: "pt-table" }, el("thead", {}, el("tr", {}, ...head.map((h) => el("th", {}, h)))), el("tbody", {}, ...rows.map((r) => el("tr", {}, ...r.map((v) => el("td", {}, v)))))));
}
export function save(name, blob) {
  const url = URL.createObjectURL(blob);
  el("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const pngOf = (canvas) => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("No picture"))), "image/png"));

/* ---------- Props ---------- */
const asset = (f, turn = 0) => ({ f, turn });
const MORE = {
  sprayBottle: asset("extra/spray-bottle_01"), mug: asset("extra/broken-mug_02"), cereal: asset("extra/cereal-box_01"),
  trolley: asset("extra/shopping-trolley"), drum: asset("extra/oil-drum"), cig: asset("extra/cigarette-packet_01"), egg: asset("extra/egg-carton_01"),
};
const NAMES = { sprayBottle: "Spray bottle", mug: "Broken mug", cereal: "Cereal box", trolley: "Shopping trolley", drum: "Oil drum", cig: "Cigarette packet", egg: "Egg carton" };
export const nameOf = (id) => NAMES[id] ?? itemOf(id).name;
const kept = new Map();
// A group with its base at y = 0, centered. Loaded once and kept, so use copyOf.
export function loadProp(id) {
  if (!MORE[id]) return loadItem(id);
  if (!kept.has(id)) kept.set(id, loadModel(new URL(`../../../assets/${MORE[id].f}.glb`, import.meta.url).href).then((inner) => {
    const out = new THREE.Group(), box = new THREE.Box3().setFromObject(inner, true), mid = box.getCenter(new THREE.Vector3());
    inner.position.add(new THREE.Vector3(-mid.x, -box.min.y, -mid.z));
    out.add(inner);
    out.updateMatrixWorld(true);
    return out;
  }).catch((err) => { kept.delete(id); throw err; }));
  return kept.get(id);
}
export const loadProps = (ids) => Promise.all(ids.map(loadProp));
export const shadowed = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };

/* ---------- Framing ---------- */
export function pointsOf(object) {
  const out = [], v = new THREE.Vector3();
  object.updateMatrixWorld(true);
  object.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) out.push(...v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray()); });
  return new Float32Array(out);
}
// Camera directions for a turn and tilt in radians. The camera goes around the model, which stays still.
export function axes(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return { r: [cy, 0, -sy], u: [-sy * sp, cp, -cy * sp], f: [sy * cp, sp, cy * cp] };
}
export function extents(points, { r, u, f }) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) [r, u, f].forEach((d, k) => { const v = points[i] * d[0] + points[i + 1] * d[1] + points[i + 2] * d[2]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; });
  return { lo, hi };
}
// Places a perspective camera so the points fill `fill` of the picture from this angle.
export function frameAngle(camera, points, yaw, pitch, aspect, fill = 0.82) {
  const a = axes(yaw, pitch), { lo, hi } = extents(points, a), mx = (lo[0] + hi[0]) / 2, my = (lo[1] + hi[1]) / 2, half = Math.tan(camera.fov * RAD / 2) * fill;
  let d = 0;
  for (let i = 0; i < points.length; i += 3) {
    const at = (v) => points[i] * v[0] + points[i + 1] * v[1] + points[i + 2] * v[2];
    d = Math.max(d, at(a.f) + Math.max(Math.abs(at(a.r) - mx) / aspect, Math.abs(at(a.u) - my)) / half);
  }
  const target = [0, 1, 2].map((k) => a.r[k] * mx + a.u[k] * my);
  camera.position.set(...target.map((v, k) => v + a.f[k] * d));
  camera.near = d / 60; camera.far = d * 12; camera.aspect = aspect;
  camera.lookAt(...target);
  camera.updateProjectionMatrix();
}

/* ---------- A small studio ---------- */
// One light, one floor. The model goes in `table`. floor: null leaves the picture see-through.
export function makeSet(booth, { span = 0.3, floor = 0xb9b5ad, power = 2.1, env = 0.75, from = [-1.2, 1.9, 1.5], mapSize = 1024 } = {}) {
  const scene = new THREE.Scene(), table = new THREE.Group();
  scene.environment = booth.env;
  scene.environmentIntensity = env;
  const light = sun(scene, { span, position: from.map((v) => v * span * 2), intensity: power, mapSize });
  const ground = floor === null ? null : backdrop({ size: span * 3, color: floor, back: -2.2 });
  if (ground) scene.add(ground);
  scene.add(table);
  return { scene, table, light, ground, free() { disposeScene(scene); } };
}
export function patchFor(object, strength = 0.5) {
  const box = new THREE.Box3().setFromObject(object, true), s = box.getSize(new THREE.Vector3()), p = contactPatch(s.x * 1.35, s.z * 1.35, strength);
  p.position.x = (box.min.x + box.max.x) / 2; p.position.z = (box.min.z + box.max.z) / 2;
  return p;
}
// Calls step(dt) at up to 30 frames a second while playing. Nothing is scheduled when paused.
export function makeLoop(step) {
  let id = 0, last = 0;
  const tick = (t) => { id = requestAnimationFrame(tick); if (t - last < 30) return; const dt = Math.min(0.1, (t - last) / 1000); last = t; step(dt); };
  return { get on() { return !!id; }, play() { if (!id) { last = performance.now(); id = requestAnimationFrame(tick); } }, pause() { cancelAnimationFrame(id); id = 0; } };
}
