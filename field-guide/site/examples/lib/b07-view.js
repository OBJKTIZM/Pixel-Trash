/* Page side of the b07 cards: background workers, textures, and small studio scenes drawn on ordinary canvases. */
import * as THREE from "three";
import { aim, backdrop, contactPatch, disposeScene, el, sun } from "./pilotb-booth.js";

/* Workers start when there is work and stop shortly after it is done. */
const idle = [], queue = [];
let live = 0, count = 0, quiet = 0;
const MAX = Math.max(2, Math.min(6, (navigator.hardwareConcurrency || 4) - 1));
function start(worker, task) {
  worker.onmessage = ({ data }) => {
    if (data.error) task.no(new Error(data.error)); else task.ok(data.result);
    const next = queue.shift();
    if (next) return start(worker, next);
    idle.push(worker);
    clearTimeout(quiet);
    quiet = setTimeout(() => { for (const w of idle.splice(0)) { w.terminate(); live--; } }, 1500);
  };
  worker.onerror = (e) => { e.preventDefault?.(); task.no(new Error(e.message || "worker failed")); worker.terminate(); live--; };
  worker.postMessage({ id: ++count, name: task.name, args: task.args });
}
export function work(name, args) {
  return new Promise((ok, no) => {
    const task = { name, args, ok, no }, free = idle.pop();
    clearTimeout(quiet);
    if (free) start(free, task);
    else if (live < MAX) { live++; start(new Worker(new URL("./b07-worker.js", import.meta.url), { type: "module" }), task); }
    else queue.push(task);
  });
}
// Splits a texture into bands of rows, one per worker, and returns the pieces in order.
export function inBands(name, W, args, parts = MAX) {
  return Promise.all([...Array(parts)].map((_, i) => work(name, { ...args, W, y0: Math.floor((W * i) / parts), y1: Math.floor((W * (i + 1)) / parts) })));
}
export const stitch = (list, Type) => { const out = new Type(list.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of list) { out.set(a, o); o += a.length; } return out; };
// Remembers the result of slow work for as long as the page is open.
export const once = (make) => { const kept = new Map(); return (...key) => { const k = key.join("|"); if (!kept.has(k)) kept.set(k, make(...key).catch((err) => { kept.delete(k); throw err; })); return kept.get(k); }; };

export async function paintMap(low, W, args) {
  return stitch(await inBands("paint", W, { name: "texture", low, ...args }), Uint8ClampedArray);
}

/* ---- Meshes and textures ---- */
// Joins corners that match in every attribute, as a game file would store them.
export function lowGeometry(low, { tangents = low.tan, only } = {}) {
  const pos = [], nrm = [], uv = [], uv1 = [], tan = [], index = [], seen = new Map();
  for (let i = 0; i < low.count * 3; i++) {
    if (only && !only(i / 3 | 0)) continue;
    const row = [low.pos[i * 3], low.pos[i * 3 + 1], low.pos[i * 3 + 2], low.nrm[i * 3], low.nrm[i * 3 + 1], low.nrm[i * 3 + 2], low.uv[i * 2], low.uv[i * 2 + 1], low.uv2[i * 2], low.uv2[i * 2 + 1], ...(tangents ? [0, 1, 2, 3].map((k) => tangents[i * 4 + k]) : [])];
    const key = row.map((v) => Math.round(v * 2e4)).join();
    if (!seen.has(key)) {
      seen.set(key, pos.length / 3);
      pos.push(...row.slice(0, 3)); nrm.push(...row.slice(3, 6)); uv.push(...row.slice(6, 8)); uv1.push(...row.slice(8, 10)); tan.push(...row.slice(10));
    }
    index.push(seen.get(key));
  }
  const g = new THREE.BufferGeometry(), set = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  set("position", pos, 3); set("normal", nrm, 3); set("uv", uv, 2); set("uv1", uv1, 2);
  if (tangents) set("tangent", tan, 4);
  g.setIndex(index);
  return g;
}
export function highGeometry(high, colors) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(high.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(high.nrm, 3));
  g.setIndex(new THREE.BufferAttribute(high.index, 1));
  if (colors) { const c = new THREE.Color(), out = new Float32Array(colors.length); for (let i = 0; i < out.length; i += 3) c.setRGB(colors[i], colors[i + 1], colors[i + 2], THREE.SRGBColorSpace).toArray(out, i); g.setAttribute("color", new THREE.BufferAttribute(out, 3)); }
  return g;
}
export function canvasOf(data, W, H = W) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  c.getContext("2d").putImageData(data instanceof ImageData ? data : new ImageData(new Uint8ClampedArray(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)), W, H), 0, 0);
  return c;
}
export function texture(canvas, srgb = false) {
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// three.js renormalizes tangents in each pixel. MikkTSpace says not to, so this puts its rule back.
export function mikkShader(material) {
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace(
      "mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );",
      "vec3 mikkB = cross( vNormal, vTangent ); mat3 tbn = mat3( vTangent, mikkB * sign( dot( mikkB, vBitangent ) ), vNormal );"));
  };
  material.customProgramCacheKey = () => "b07-mikk";
  return material;
}

/* ---- Scenes ---- */
export function wires(geometry, color = 0x10131a, opacity = 0.55) {
  const l = new THREE.LineSegments(new THREE.WireframeGeometry(geometry), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  l.visible = false;
  return l;
}
/* One prop on a floor. frame: { target, reach, rise } in metres. Turning moves the camera's side of the prop by turning the table. */
export function makeScene(booth, object, { span = 0.5, frame, floor = 0xb3aea6, shadow = 0.5, patch, sunPower = 1.9, envPower = 0.75, sunFrom = [-1.3, 1.7, 1.5], cast = true, fov = 24, back = -1.6 } = {}) {
  const scene = new THREE.Scene(), table = new THREE.Group();
  scene.environment = booth.env;
  scene.environmentIntensity = envPower;
  const light = sun(scene, { span, position: sunFrom.map((v) => v * span * 2), intensity: sunPower });
  light.castShadow = cast;
  if (floor !== null) scene.add(backdrop({ size: span * 1.1, color: floor, back }));
  table.add(object);
  if (patch) { const m = contactPatch(patch[0], patch[1], shadow); table.add(m); }
  scene.add(table);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 50), home = light.position.clone(), Y = new THREE.Vector3(0, 1, 0);
  return {
    scene, table, light, camera,
    draw(canvas, { yaw = 0, pitch = 0.2, angle = 0 } = {}, w, h, dx, dy) {
      table.rotation.y = yaw;
      light.position.copy(home).applyAxisAngle(Y, angle);
      scene.environmentRotation.y = angle;
      aim(camera, { ...frame, pitch }, (w || canvas.width) / (h || canvas.height));
      booth.shoot(scene, camera, canvas, w, h, dx, dy);
    },
    free() { disposeScene(scene); },
  };
}
export const turner = (look, lo = -0.1, hi = 1.1) => (dx, dy) => { look.yaw += dx; look.pitch = THREE.MathUtils.clamp(look.pitch + dy, lo, hi); };

export const STYLE = `.b7{display:grid;gap:12px;min-width:0}
.b7-tiles{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:20px 16px;border-radius:10px}
.b7-tiles:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.b7 figure{margin:0;min-width:0}
:where(.b7 figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}
.b7-tiles canvas{display:block;width:100%;height:var(--h,clamp(240px,55vh,640px))}
.b7 figcaption{padding:8px 2px 0;font-size:13px;line-height:1.4;color:var(--faint)}
.b7 figcaption b{display:block;font-size:14px;font-weight:400;color:var(--soft)}
.b7 figcaption span{display:block}
.b7-maps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;align-items:start}
.b7-maps canvas{display:block;width:100%;height:auto;aspect-ratio:1;image-rendering:auto}
.b7-side{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:12px;align-items:start}
.b7-key{display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid var(--line);vertical-align:-1px;margin-right:6px}
@media(max-width:700px){.b7-tiles{grid-template-columns:repeat(var(--m,2),minmax(0,1fr))}.b7-tiles canvas{height:var(--hm,210px)}.b7-side{grid-template-columns:1fr}}`;
export function tile(name, ...lines) {
  const canvas = el("canvas"), info = el("div"), fig = el("figure", {}, canvas, el("figcaption", {}, el("b", { textContent: name }), info));
  const say = (...list) => info.replaceChildren(...list.map((t) => (typeof t === "string" ? el("span", { textContent: t }) : t)));
  say(...lines);
  return { canvas, fig, say };
}
export const num = (v) => Math.round(v).toLocaleString("en-US");
