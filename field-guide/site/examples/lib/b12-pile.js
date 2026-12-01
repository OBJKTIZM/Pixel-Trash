/* Forty items poured into a heap, and the heap joined into one asset.

   recipe(seed)                 which item falls when, and how it is turned
   settleHeap(seed)             runs it in a worker. Also returns the items, and the sky each corner can see
   bakeHeap(kinds, items, run)  one mesh, one material, one texture set */
import * as THREE from "three";
import { random } from "./pilota-can.js";
import { hullOf } from "./b12-hull.js";
import { bodyOf, loadKinds } from "./b12-items.js";
import { work } from "./b12-kit.js";

export const COUNT = 40, RING = 0.31;
const BIG = 4, MIX = [["crushed", 5], ["can", 3], ["tin", 2], ["aerosol", 2], ["aerosol2", 1], ["plastic", 3], ["glass", 2], ["spray", 1], ["jar", 1], ["milk", 2], ["cereal", 2], ["eggs", 2], ["cup", 3], ["crisps", 2], ["crisps2", 2], ["cigs", 2], ["shoe", 1], ["mug", 1], ["paint", 1], ["pizza", 1], ["parcel", 1]];
export const NAMES = MIX.map(([n]) => n);

export function recipe(seed) {
  const r = random(seed, "heap"), list = MIX.flatMap(([n, k]) => Array(k).fill(n));
  for (let i = list.length - 1; i; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const big = ["parcel", "pizza", "cereal"];       // the large ones go in first, as they would at the bottom of a dumped load
  list.sort((a, b) => big.includes(b) - big.includes(a));
  return list.map((name, i) => {
    const q = [0, 1, 2, 3].map(() => r() + r() + r() - 1.5), l = Math.hypot(...q), a = r() * Math.PI * 2, d = Math.sqrt(r()) * (i < BIG ? 0.02 : 0.14);
    return { name, turn: q.map((v) => v / l), at: [Math.cos(a) * d, 0.8, Math.sin(a) * d], v: [0, -1, 0], from: i < BIG ? i * 0.3 : BIG * 0.3 + (i - BIG) * 0.12 };
  });
}
// The ring it is poured into: twelve upright slabs, taken away once everything has landed.
function ring(until) {
  const out = [], n = 12, a = Math.tan(Math.PI / n) * RING * 1.02;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), pts = [];
    for (const r of [RING, RING + 0.2]) for (const w of [-a * 1.3, a * 1.3]) for (const y of [-0.1, 2]) pts.push([c * r - s * w, y, s * r + c * w]);
    out.push({ still: true, parts: [pts], until, friction: 0.15 });
  }
  return out;
}
export async function settleHeap(seed) {
  const kinds = await loadKinds(NAMES), items = recipe(seed), last = Math.max(...items.map((i) => i.from));
  const run = await work("settle", { bodies: [...items.map((i) => bodyOf(kinds[i.name], { ...i, mass: 0.2 * Math.sqrt(kinds[i.name].mass) })), ...ring(last + 0.7)], seconds: 14 });
  return { kinds, items, run, lift: last + 0.7 };
}
export const endPose = (run, i) => { const o = ((run.count - 1) * run.moving + i) * 7; return run.frames.subarray(o, o + 7); };

/* Where every mesh of every item ends up, in order. */
const M = new THREE.Matrix4(), UNIT = new THREE.Vector3(1, 1, 1);
function placed(kinds, items, run) {
  const out = [];
  items.forEach((it, i) => {
    const p = endPose(run, i), m = new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion(p[3], p[4], p[5], p[6]), UNIT);
    kinds[it.name].group.updateMatrixWorld(true);
    kinds[it.name].group.traverse((o) => { if (o.isMesh) out.push({ mesh: o, item: i, matrix: M.multiplyMatrices(m, o.matrixWorld).clone() }); });
  });
  return out;
}

/* ---------- One texture for everything ---------- */
const atlases = new Map();
function makeAtlas(kinds) {
  if (atlases.has("a")) return atlases.get("a");
  const cells = [], seen = new Set(), W = 2048;
  for (const k of Object.values(kinds)) k.group.traverse((o) => {
    if (!o.isMesh || seen.has(o.material)) return;
    seen.add(o.material);
    const u = o.geometry.attributes.uv, img = u && o.material.map?.image;
    let u0 = 0, v0 = 0, u1 = 1, v1 = 1;
    if (img) for (let i = 0; i < u.count; i++) { u0 = Math.min(u0, u.getX(i)); u1 = Math.max(u1, u.getX(i)); v0 = Math.min(v0, u.getY(i)); v1 = Math.max(v1, u.getY(i)); }
    const s = img ? Math.min(1, 400 / Math.max(img.width, img.height)) : 0;
    cells.push({ material: o.material, img, s, range: [u0, v0, u1, v1], w: img ? Math.min(1024, Math.ceil(img.width * s * (u1 - u0))) : 12, h: img ? Math.min(1024, Math.ceil(img.height * s * (v1 - v0))) : 12 });
  });
  // Rows, tallest first. Two pixels of the cell's own edge are kept around each one.
  const PAD = 2;
  cells.sort((a, b) => b.h - a.h);
  // Each cell goes as low as it can: the tops of what is already placed are kept as a skyline, in steps of 8 pixels.
  const G = 8, sky = new Int32Array(W / G);
  let deep = 0;
  for (const c of cells) {
    const n = Math.ceil((c.w + PAD * 2) / G);
    let best = Infinity, at = 0;
    for (let i = 0; i + n <= sky.length; i++) { let y = 0; for (let k = 0; k < n; k++) y = Math.max(y, sky[i + k]); if (y < best) { best = y; at = i; } }
    c.x = at * G + PAD; c.y = best + PAD;
    sky.fill(best + c.h + PAD * 2, at, at + n);
    deep = Math.max(deep, best + c.h + PAD * 2);
  }
  const H = 2 ** Math.ceil(Math.log2(deep)), make = () => Object.assign(document.createElement("canvas"), { width: W, height: H }), color = make(), orm = make(), c = color.getContext("2d"), o = orm.getContext("2d");
  for (const q of cells) {
    const m = q.material, box = [q.x - PAD, q.y - PAD, q.w + PAD * 2, q.h + PAD * 2];
    o.fillStyle = `rgb(255,${Math.round(m.roughness * 255)},${Math.round(m.metalness * 255)})`; o.fillRect(...box);
    c.fillStyle = `#${m.color.getHexString()}`; c.fillRect(...box);
    if (q.img) for (const [ctx, img] of [[c, q.img], [o, m.roughnessMap?.image]]) {
      if (!img) continue;
      const [u0, v0, u1, v1] = q.range, sx = q.w / (u1 - u0), sy = q.h / (v1 - v0);
      ctx.save(); ctx.beginPath(); ctx.rect(...box); ctx.clip();
      for (let i = Math.floor(u0 - 0.1); i < u1 + 0.1; i++) for (let j = Math.floor(v0 - 0.1); j < v1 + 0.1; j++) ctx.drawImage(img, q.x + (i - u0) * sx, q.y + (j - v0) * sy, sx + 0.5, sy + 0.5);       // glTF textures run downward, as canvases do
      ctx.restore();
      if (ctx === o && m.metalnessMap !== m.roughnessMap) { /* keeps the drawn values */ }
    }
  }
  const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const atlas = { deep, cells: new Map(cells.map((q) => [q.material, q])), W, H, used: cells.reduce((n, q) => n + q.w * q.h, 0) / (W * H), color, orm, make: () => ({ map: tex(color, true), roughnessMap: tex(orm) }) };
  atlases.set("a", atlas);
  return atlas;
}

/* Joins all meshes: positions moved to where they settled, UVs moved to the atlas. A double-sided part gets its back faces as real triangles.
   sky: how much light each vertex gets, stored as vertex color. */
export async function bakeHeap({ kinds, items, run }, { shade = true } = {}) {
  const atlas = makeAtlas(kinds), parts = placed(kinds, items, run);
  let nv = 0, ni = 0;
  for (const p of parts) { const n = p.mesh.material.side === THREE.DoubleSide ? 2 : 1; p.sides = n; nv += p.mesh.geometry.attributes.position.count * n; ni += p.mesh.geometry.index.count * n; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), index = new Uint32Array(ni), owner = new Uint16Array(nv), v = new THREE.Vector3(), N = new THREE.Matrix3();
  let a = 0, b = 0;
  for (const { mesh, item, matrix, sides } of parts) {
    const g = mesh.geometry, P = g.attributes.position, Q = g.attributes.normal, U = g.attributes.uv, cell = atlas.cells.get(mesh.material), [u0, v0, u1, v1] = cell.range;
    N.getNormalMatrix(matrix);
    for (let s = 0; s < sides; s++) {
      for (let i = 0; i < P.count; i++) {
        const k = a + i;
        v.fromBufferAttribute(P, i).applyMatrix4(matrix).toArray(pos, k * 3);
        v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize().multiplyScalar(s ? -1 : 1).toArray(nrm, k * 3);
        const x = cell.img ? (U.getX(i) - u0) / (u1 - u0) : 0.5, y = cell.img ? (U.getY(i) - v0) / (v1 - v0) : 0.5;
        uv[k * 2] = (cell.x + x * cell.w) / atlas.W; uv[k * 2 + 1] = (cell.y + y * cell.h) / atlas.H;
        owner[k] = item;
      }
      for (let i = 0; i < g.index.count; i += 3) { const t = [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)]; if (s) t.reverse(); for (const j of t) index[b++] = a + j; }
      a += P.count;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  let ms = 0;
  if (shade) {
    const { result: sky, ms: took } = await work("skylight", { points: pos, normals: nrm, owner, shapes: shapesOf(kinds, items, run) }, true), col = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) { const k = Math.min(1, 0.1 + sky[i] * 0.98); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k * k * 0.35 + k * 0.65; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    ms = took;
  }
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ ...atlas.make(), metalnessMap: null, roughness: 1, metalness: 1, vertexColors: shade }));
  mesh.material.metalnessMap = mesh.material.roughnessMap;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = "heap";
  return { mesh, atlas, ms, owner };
}
// The settled collision shapes as planes in world space.
export function shapesOf(kinds, items, run) {
  const out = [];
  items.forEach((it, i) => {
    const p = endPose(run, i), q = new THREE.Quaternion(p[3], p[4], p[5], p[6]), o = new THREE.Vector3(p[0], p[1], p[2]), v = new THREE.Vector3();
    for (const part of kinds[it.name].parts) {
      const hull = hullOf(part), verts = hull.verts.map((x) => v.fromArray(x).applyQuaternion(q).add(o).toArray());
      const c = [0, 1, 2].map((k) => verts.reduce((s, x) => s + x[k], 0) / verts.length), planes = hull.faces.map((f) => { const n = v.fromArray(f.n).applyQuaternion(q).toArray(), w = verts[f.loop[0]]; return { n, d: n[0] * w[0] + n[1] * w[1] + n[2] * w[2] }; });
      out.push({ owner: i, c, r: Math.max(...verts.map((x) => Math.hypot(x[0] - c[0], x[1] - c[1], x[2] - c[2]))), planes, faces: hull.faces.map((f) => f.loop.map((k) => verts[k])) });
    }
  });
  return out;
}
