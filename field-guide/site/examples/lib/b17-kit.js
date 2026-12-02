/* Shared by the b17 cards: styles, small elements, measuring, shape builders and lights. */
import * as THREE from "three";
import { loadModel } from "../../app/viewer.js";
import { finish } from "./b04-kit.js";
import { el, rng } from "./pilotb-booth.js";

export { el };
export const MM = 0.001, TAU = Math.PI * 2, RAD = Math.PI / 180;
export const V = (...a) => new THREE.Vector3(...a);
export const num = (v, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const canvasOf = (w, h = w) => el("canvas", { width: w, height: h });
export const sample = (text = "Sample data") => el("span", { className: "pt-sample", textContent: text });
export const tag = (kind, text) => el("span", { className: `b17-tag ${kind}`, textContent: text });
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const onPhone = () => matchMedia("(max-width:700px)").matches;
export const asset = (path) => loadModel(new URL(`../../../assets/${path}.glb`, import.meta.url).href);
export const readable = (c) => c.getContext("2d", { willReadFrequently: true });

export const STYLE = `.b17{display:grid;gap:12px;min-width:0;--ok:light-dark(#11703f,#63d69c);--okbg:light-dark(#d9f0e2,#173526);--no:light-dark(#a32c15,#ff9c84);--nobg:light-dark(#fbdfd8,#43211a);--warn:light-dark(#6f4f00,#f0cf6f);--warnbg:light-dark(#f8ebc0,#40350f)}
.b17>*,.b17 .pt-card{min-width:0}
.b17 canvas,.b17 img{display:block}
.b17 h3{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0;color:var(--ink)}
.pt-lesson .b17 p{max-width:none;margin:0}
.pt-lesson .b17 p.fine{font-size:13px;line-height:1.45;color:var(--mute)}
.b17 .fine b{color:var(--ink);font-weight:400}
.b17 .bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.b17 .pic{position:relative;border-radius:10px;overflow:hidden;background:var(--g1);min-width:0}
.b17 .pic>.pt-sample{position:absolute;left:8px;top:8px;background:var(--bg);padding:2px 8px;border-radius:4px}
.b17-tag{display:inline-block;font-size:12px;font-weight:400;line-height:1.5;white-space:nowrap;color:var(--mute)}
.b17-tag.ok{color:var(--ok)}.b17-tag.no{color:var(--no)}.b17-tag.warn{color:var(--warn)}
.b17 input[type=number],.b17 input[type=text],.b17 input:not([type]){font:15px "IBM Plex Sans",sans-serif;font-variant-numeric:tabular-nums;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:5px 8px;min-height:36px;width:100%;min-width:0}
.b17 input[type=file]{font:14px "IBM Plex Sans",sans-serif;color:var(--ink);max-width:100%}
.b17 input:focus-visible,.b17 [tabindex]:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.b17 .pt-table{font-size:14px}.b17 .pt-table th,.b17 .pt-table td{padding:6px 8px;vertical-align:top}`;

// Runs fn at most once per frame.
export function oncePerFrame(fn) {
  let id = 0;
  const go = () => { id ||= requestAnimationFrame(() => { id = 0; fn(); }); };
  go.stop = () => cancelAnimationFrame(id);
  return go;
}
// Remembers small things in this browser. Quietly does nothing where storage is off.
export function remember(key, fallback) {
  let value = fallback;
  try { value = JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; } catch { /* storage is off */ }
  return { get value() { return value; }, set(v) { value = v; try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage is off */ } } };
}

/* ---------- Measuring ---------- */
export function measure(object) {
  object.updateMatrixWorld(true);
  const s = new THREE.Box3().setFromObject(object, true).getSize(V()), mats = new Set();
  let tris = 0, verts = 0;
  object.traverse((o) => {
    if (!o.isMesh || o.userData.skip) return;
    const g = o.geometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    verts += g.attributes.position.count;
    for (const m of [o.material].flat()) mats.add(m);
  });
  return { x: s.x, y: s.y, z: s.z, tris, verts, materials: mats.size };
}
export const cm = (m, d = 1) => num(m * 100, m >= 1 ? 0 : d);
export const sizeText = (s) => `${cm(s.x)} × ${cm(s.y)} × ${cm(s.z)} cm`;

export const shadows = (o, on = true) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = on; }); return o; };
/* Puts an object into a group whose base is at y = 0 and whose middle is over the origin.
   stand: a quaternion or euler applied first. */
export function upright(object, stand, yaw = 0) {
  const inner = new THREE.Group(), turn = new THREE.Group(), out = new THREE.Group();
  inner.add(object);
  if (stand?.length === 4) inner.quaternion.set(...stand); else if (stand) inner.rotation.set(...stand);
  turn.add(inner); turn.rotation.y = yaw; out.add(turn);
  out.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(out, true), c = b.getCenter(V());
  turn.position.set(-c.x, -b.min.y, -c.z);
  out.updateMatrixWorld(true);
  return shadows(out);
}
export const at = (o, x, y, z, yaw = 0) => { o.position.set(x, y, z); o.rotation.y = yaw; return o; };

/* ---------- Shapes ---------- */
// A rounded rectangle as a ring, clockwise from the middle of the back, seen from the front as left to right.
function ring(hw, hd, r, arc, flat) {
  const pts = [], corner = (cx, cz, from) => { for (let i = 0; i <= arc; i++) { const a = from + (i / arc) * (Math.PI / 2); pts.push([cx + Math.sin(a) * r, cz + Math.cos(a) * r]); } };
  const line = (x0, z0, x1, z1, n) => { for (let i = 1; i <= n; i++) { const t = i / (n + 1); pts.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]); } };
  const X = hw - r, Z = hd - r;
  pts.push([0, -hd]); line(0, -hd, -X, -hd, flat);
  corner(-X, -Z, -Math.PI); line(-hw, -Z, -hw, Z, flat);
  corner(-X, Z, -Math.PI / 2); line(-X, hd, 0, hd, flat); pts.push([0, hd]); line(0, hd, X, hd, flat);
  corner(X, Z, 0); line(hw, Z, hw, -Z, flat);
  corner(X, -Z, Math.PI / 2); line(X, -hd, 0, -hd, flat);
  pts.push([0, -hd]);
  return pts;
}
/* Joins rounded rectangles of different sizes, stacked along y, in mm.
   rows: [y, half width, half depth, corner radius, shift in x, crisp]. Ends are closed with a fan unless open.
   u runs around with 0.5 at the front, v along the outline. bump(x, y, z) -> [x, y, z] may move any point. */
export function loft(rows, { arc = 3, flat = 0, bump, open = false } = {}) {
  const pos = [], uv = [], keys = [], index = [], widest = rows.reduce((a, b) => (b[1] + b[2] > a[1] + a[2] ? b : a)), guide = ring(widest[1], widest[2], widest[3], arc, flat);
  let s = 0;
  const us = guide.map((p, i) => (s += i ? Math.hypot(p[0] - guide[i - 1][0], p[1] - guide[i - 1][1]) : 0)).map((v) => v / s), n = guide.length;
  let run = 0, last = null, t = 0;
  const vs = rows.map((r, i) => (t += i ? Math.hypot(r[0] - rows[i - 1][0], Math.max(Math.abs(r[1] - rows[i - 1][1]), Math.abs(r[2] - rows[i - 1][2]))) : 0)).map((v) => v / t);
  const put = (x, y, z, u, v, key) => { const q = bump ? bump(x, y, z) : [x, y, z]; pos.push(q[0] * MM, q[1] * MM, q[2] * MM); uv.push(u, v); keys.push(key); return pos.length / 3 - 1; };
  const fan = (j, up) => {
    const [y, hw, hd, r, cx = 0] = rows[j], pts = ring(hw, hd, r, arc, flat), key = `cap${up}`, c = put(cx, y, 0, 0.5, vs[j], key);
    const ids = pts.map((p, i) => put(p[0] + cx, y, p[1], us[i], vs[j], key));
    for (let i = 0; i < n - 1; i++) index.push(c, ...(up ? [ids[i], ids[i + 1]] : [ids[i + 1], ids[i]]));
  };
  if (!open) fan(0, false);
  rows.forEach(([y, hw, hd, r, cx = 0, crisp], j) => {
    const pts = ring(hw, hd, r, arc, flat);
    const row = () => { const first = pos.length / 3; pts.forEach((p, i) => put(p[0] + cx, y, p[1], us[i], vs[j], `${run}:${j}:${i % (n - 1)}`)); return first; };
    const id = row();
    if (last !== null) for (let i = 0; i < n - 1; i++) index.push(last + i, last + i + 1, id + i + 1, last + i, id + i + 1, id + i);
    last = id;
    if (crisp && j) { run++; last = row(); }
  });
  if (!open) fan(rows.length - 1, true);
  const g = finish(pos, uv, keys, index);
  g.userData = { vs, heights: rows.map((r) => r[0]), front: ring(widest[1], widest[2], widest[3], arc, flat), around: s };
  return g;
}
// A box with cut edges, centered, base at y = 0, in metres.
export function block(w, h, d, bevel = 0.004, material) {
  const s = new THREE.Shape(), b = Math.min(bevel, w / 4, d / 4, h / 4), x = w / 2 - b, z = d / 2 - b;
  s.moveTo(-x, -z); s.lineTo(x, -z); s.lineTo(x, z); s.lineTo(-x, z); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, steps: 1, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
  const { position: p, normal: n, uv } = g.attributes;      // textures laid out in metres
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i), -p.getZ(i)); else if (ax >= az) uv.setXY(i, p.getZ(i), p.getY(i)); else uv.setXY(i, p.getX(i), p.getY(i));
  }
  const m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const cylinder = (r0, r1, h, material, sides = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, sides).translate(0, h / 2, 0), material); m.castShadow = m.receiveShadow = true; return m; };
export const matte = (color, roughness = 0.9, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export function textureOf(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* ---------- Pictures ---------- */
/* A light film finish on a 2D canvas: falloff toward the corners, a little grain, and a color balance. */
export function develop(canvas, { vignette = 0.3, grain = 7, tint = [1, 1, 1], seed = 5 } = {}) {
  const w = canvas.width, h = canvas.height, x = readable(canvas), img = x.getImageData(0, 0, w, h), d = img.data, r = rng(seed);
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
    const v = 1 - vignette * (((k - w / 2) / w) ** 2 + ((j - h / 2) / h) ** 2) * 2, n = (r() + r() - 1) * grain;
    d[i] = d[i] * v * tint[0] + n; d[i + 1] = d[i + 1] * v * tint[1] + n; d[i + 2] = d[i + 2] * v * tint[2] + n;
  }
  x.putImageData(img, 0, 0);
}
export const toPixel = (camera, p, w, h) => { const q = V(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]).project(camera); return [((q.x + 1) / 2) * w, ((1 - q.y) / 2) * h]; };
