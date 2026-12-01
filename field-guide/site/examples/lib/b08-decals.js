/* A planked shipping crate and four decals for the decals card. Decals are cut from the crate's own triangles by a
   box-shaped projector, so they follow its planks and battens. Metres. */
import * as THREE from "three";
import { fbm, rng, smooth } from "./pilotb-booth.js";
import { Mesher, canvas, clamp, mix } from "./b08-kit.js";
import { HEAVY, Ink, SANS, SLAB } from "./b08-labels.js";
import { Item } from "./b08-trim.js";

const L = 0.62, D = 0.46, HT = 0.44, Q = Math.PI / 2;
const rotX = (a) => new THREE.Matrix4().makeRotationX(a), rotY = (a) => new THREE.Matrix4().makeRotationY(a), rotZ = (a) => new THREE.Matrix4().makeRotationZ(a);
export function crateGeometry() {
  const I = new Item(71), n = 4, h = (HT - 0.02) / n, face = { face: "plankA" };
  for (let k = 0; k < n; k++) {
    const y = 0.02 + h * (k + 0.5);
    for (const s of [1, -1]) {
      I.board(L, 0.016, h - 0.003, [0, y, s * (D / 2 - 0.008)], { turn: rotX(Q * s), ...face, under: false });
      I.board(D - 0.032, 0.016, h - 0.003, [s * (L / 2 - 0.008), y, 0], { turn: rotY(Q * s).multiply(rotX(Q)), ...face, under: false });
    }
  }
  // Battens at the corners, and a rail round the bottom
  for (const s of [1, -1]) {
    for (const x of [-1, 1]) {
      I.board(HT - 0.02, 0.018, 0.07, [x * (L / 2 - 0.035), HT / 2 + 0.01, s * (D / 2 + 0.009)], { turn: rotZ(Q).multiply(rotX(Q * s)), face: "plankB", under: false });
      I.board(HT - 0.02, 0.018, 0.07, [x * (L / 2 + 0.009), HT / 2 + 0.01, s * (D / 2 - 0.017)], { turn: rotY(Q * x).multiply(rotZ(Q)).multiply(rotX(Q)), face: "plankB", under: false });
      for (let k = 0; k < n; k++) for (const d of [-0.018, 0.018]) { I.stud("nail", [x * (L / 2 - 0.035), 0.02 + h * (k + 0.5) + d, s * (D / 2 + 0.018)], [0, 0, s], 0.006); I.stud("nail", [x * (L / 2 + 0.018), 0.02 + h * (k + 0.5) + d, s * (D / 2 - 0.017)], [x, 0, 0], 0.006); }
    }
  }
  // Lid boards with an overhang, and runners under the base
  const lid = (D + 0.04) / 5;
  for (let k = 0; k < 5; k++) I.board(L + 0.04, 0.018, lid - 0.003, [0, HT + 0.009, -(D + 0.04) / 2 + lid * (k + 0.5)], face);
  for (const x of [-0.22, 0.22]) { I.board(D + 0.036, 0.02, 0.08, [x, HT + 0.028, 0], { turn: rotY(Q), face: "plankB", under: false }); I.board(D, 0.02, 0.09, [x, 0.01, 0], { turn: rotY(Q), face: "plankB" }); }
  return I.finish();
}

/* ---------- Decal artwork ---------- */
// Pixels that are fully clear still need a sensible color, or edges pick up a dark fringe.
function bleed(c, color) {
  const x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height), q = d.data;
  for (let i = 0; i < q.length; i += 4) if (q[i + 3] < 12) { q[i] = color[0]; q[i + 1] = color[1]; q[i + 2] = color[2]; }
  return d;
}
function label() {
  const W = 512, H = 352, c = canvas(W, H), I = new Ink(c.getContext("2d")), r = rng(4);
  const edge = (k) => { k.moveTo(6, 5); for (let i = 0; i <= 20; i++) k.lineTo(6 + i * 25, 4 + r() * 2.5); k.lineTo(W - 5, H - 60); k.lineTo(W - 34, H - 48); k.lineTo(W - 52, H - 5); for (let i = 16; i >= 0; i--) k.lineTo(6 + i * 25, H - 4 - r() * 3); };
  I.fill(edge, "#f2eddf");
  I.c.save(); I.c.clip();
  I.rect(0, 0, W, 74, "#c8391f").text("TROTTERBY", 22, 38, 50, 310, "#fff6e6", { font: HEAVY, weight: 400, align: "left", track: 0.04 }).text("FREIGHT, EVENTUALLY", W - 18, 40, 15, 150, "#ffe0cf", { align: "right", font: SANS, weight: 700 });
  I.text("FROM", 22, 98, 12, 60, "#7a6f5c", { align: "left" }).text("Depot 9, Lower Nowhere", 22, 118, 17, 230, "#26221b", { align: "left", weight: 600 });
  I.text("TO", 22, 148, 12, 60, "#7a6f5c", { align: "left" }).text("THE SHED", 22, 178, 40, 230, "#26221b", { align: "left", font: HEAVY, weight: 400 }).text("behind the other shed", 22, 208, 17, 230, "#26221b", { align: "left", weight: 600 });
  I.line((k) => { k.moveTo(18, 228); k.lineTo(W - 18, 228); k.moveTo(278, 86); k.lineTo(278, 228); }, "#26221b", 2);
  I.text("FRAGILE-ISH", 392, 122, 36, 200, "#c8391f", { font: HEAVY, weight: 400 }).text("14.2 kg", 392, 168, 30, 190, "#26221b", { font: SLAB }).text("piece 2 of 2, probably", 392, 204, 16, 200, "#5c5344", { weight: 600 });
  I.barcode(22, 240, 320, 100, r).text("R-07", 412, 288, 62, 120, "#26221b", { font: HEAVY, weight: 400 });
  for (let i = 0; i < 22; i++) I.line((k) => { const x = r() * W, y = r() * H, a = r() * 3; k.moveTo(x, y); k.lineTo(x + Math.cos(a) * 50, y + Math.sin(a) * 50); }, r() > 0.5 ? "rgba(255,255,255,.35)" : "rgba(80,66,40,.18)", 1 + r() * 2);
  I.c.restore();
  return bleed(c, [240, 235, 220]);
}
function stamp() {
  const W = 256, c = canvas(W), I = new Ink(c.getContext("2d")), ink = "rgba(26,24,30,.92)";
  for (const x of [-62, 62]) I.fill((k) => { k.moveTo(128 + x, 22); k.lineTo(128 + x + 40, 74); k.lineTo(128 + x + 15, 74); k.lineTo(128 + x + 15, 118); k.lineTo(128 + x - 15, 118); k.lineTo(128 + x - 15, 74); k.lineTo(128 + x - 40, 74); }, ink);
  I.rect(22, 126, 212, 9, ink).text("THIS WAY UP", 128, 164, 44, 196, ink, { font: HEAVY, weight: 400, track: 0.05 }).text("LOT 4407", 128, 212, 36, 170, ink, { font: HEAVY, weight: 400, track: 0.08 });
  // Stencil bridges, and ink that missed the grain
  const x = I.c; x.globalCompositeOperation = "destination-out";
  for (const a of [62, 190]) x.fillRect(a, 20, 5, 100);
  const d = x.getImageData(0, 0, W, W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = fbm(i * 0.03, j * 0.35, 3, 4) * 0.6 + fbm(i * 0.03, j * 0.03, 8, 3) * 0.6; d.data[(j * W + i) * 4 + 3] *= 1 - smooth(0.63, 0.78, k) * 0.85; }
  x.putImageData(d, 0, 0);
  return bleed(c, [26, 24, 30]);
}
// Dirt thrown up from the ground. Repeats left to right is not needed: each side gets its own stretch.
function grime() {
  const W = 512, H = 256, d = new ImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = 1 - y / H, n = fbm(x * 0.022, y * 0.03, 2, 5), f = fbm(x * 0.12, y * 0.12, 5, 3), streak = fbm(x * 0.06, y * 0.008, 9, 3);
    const a = smooth(0.95, 0.05, v + (n - 0.5) * 1.1) * smooth(0.22, 0.58, n * 0.7 + f * 0.25 + (1 - v) * 0.32) * 0.95 + smooth(0.6, 0.75, streak) * (1 - v) * 0.25;
    const c = mix([0.2, 0.155, 0.1], [0.34, 0.275, 0.19], f), q = (y * W + x) * 4, ends = smooth(0, 0.05, x / W) * smooth(1, 0.95, x / W);
    d.data[q] = c[0] * 255; d.data[q + 1] = c[1] * 255; d.data[q + 2] = c[2] * 255; d.data[q + 3] = clamp(a * smooth(1, 0.86, v)) * (0.6 + 0.4 * ends) * 255;
  }
  return d;
}
// Something spilled on the lid and ran down the front. Upper half: the puddle. Lower half: the runs.
function stain() {
  const W = 512, d = new ImageData(W, W), r = rng(9), runs = Array.from({ length: 9 }, (_, i) => [0.16 + i * 0.085 + (r() - 0.5) * 0.04, 0.25 + r() * 0.7, 0.008 + r() * 0.014]);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W; let a = 0;
    if (y < 256) {
      const v = (256 - y) / 256, dx = (u - 0.5) * 2, dy = v * 1.25, k = Math.hypot(dx, dy) + (fbm(u * 5, v * 3.5, 4, 4) - 0.5) * 0.75;
      a = smooth(0.86, 0.8, k) * (0.6 + 0.4 * smooth(0.5, 0.84, k));
    } else {
      const v = (y - 256) / 256;
      for (const [cx, len, w] of runs) { const wob = (fbm(v * 5, cx * 40, 2, 2) - 0.5) * 0.03, half = w * (1 + 0.9 * smooth(0.25, 0, v)) * (v > len - 0.06 ? 1.35 : 1), e = Math.abs(u - cx - wob) / half, end = smooth(len, len - 0.025, v); a = Math.max(a, smooth(1, 0.75, e) * end * (0.62 + 0.38 * smooth(0.3, 0.9, e)) ); }
      const lip = smooth(0.16, 0.02, v + (fbm(u * 8, v * 5, 1, 3) - 0.5) * 0.2) * smooth(0.06, 0.16, u) * smooth(0.94, 0.84, u); a = Math.max(a, lip * 0.85);
    }
    const q = (y * W + x) * 4; d.data[q] = 46; d.data[q + 1] = 17; d.data[q + 2] = 9; d.data[q + 3] = a * 0.82 * 255;
  }
  return d;
}

/* Projector: center, outward normal n, up u, size [w, h], depth, and the part of the texture it shows. */
const F = D / 2, S = L / 2;
export const DECALS = [
  { id: "label", name: "Label", paint: label, rough: 0.6, wide: 0.24, boxes: [{ c: [-0.112, 0.25, F], n: [0, 0, 1], u: [0.045, 1, 0], w: 0.24, h: 0.165 }] },
  { id: "stamp", name: "Stamp", paint: stamp, rough: 0.85, wide: 0.19, boxes: [{ c: [0.128, 0.255, F], n: [0, 0, 1], u: [-0.03, 1, 0], w: 0.19, h: 0.19 }, { c: [S, 0.26, 0], n: [1, 0, 0], u: [0, 1, 0.02], w: 0.19, h: 0.19 }] },
  { id: "grime", name: "Grime", paint: grime, rough: 0.97, wide: 0.66, boxes: [[[0, 0, F], [0, 0, 1], L + 0.04], [[0, 0, -F], [0, 0, -1], L + 0.04], [[S, 0, 0], [1, 0, 0], D + 0.04], [[-S, 0, 0], [-1, 0, 0], D + 0.04]].map(([c, n, w]) => ({ c: [c[0], 0.115, c[2]], n, u: [0, 1, 0], w, h: 0.23 })) },
  { id: "stain", name: "Stain", paint: stain, rough: 0.32, wide: 0.3, boxes: [{ c: [0.13, HT + 0.02, F - 0.085], n: [0, 1, 0], u: [0, 0, -1], w: 0.3, h: 0.22, part: [0, 0.5, 1, 1], depth: 0.04 }, { c: [0.13, HT - 0.1235, F], n: [0, 0, 1], u: [0, 1, 0], w: 0.3, h: 0.285, part: [0, 0, 1, 0.5], depth: 0.04 }] },
];
let art = null;
export const decalArt = () => (art ??= Object.fromEntries(DECALS.map((d) => [d.id, d.paint()])));
// Where each decal sits when all four share one 1024 x 1024 texture: x, y from the top left.
export const ATLAS = { size: 1024, at: { label: [0, 0], stamp: [520, 0], grime: [0, 360], stain: [512, 264] } };
export function atlasData() {
  const out = new ImageData(ATLAS.size, ATLAS.size), a = decalArt();
  for (const [id, [x0, y0]] of Object.entries(ATLAS.at)) { const s = a[id]; for (let y = 0; y < s.height; y++) out.data.set(s.data.subarray(y * s.width * 4, (y + 1) * s.width * 4), ((y + y0) * ATLAS.size + x0) * 4); }
  return out;
}
export function dataTexture(img) {
  const t = new THREE.DataTexture(new Uint8Array(img.data.buffer.slice(0)), img.width, img.height);
  Object.assign(t, { colorSpace: THREE.SRGBColorSpace, flipY: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, needsUpdate: true });
  return t;
}

/* Cuts the crate's triangles to each projector's box. Vertices keep the crate's normals. */
export function project(g, decal, atlas = false) {
  const P = g.attributes.position, N = g.attributes.normal, index = g.index.array, m = new Mesher(), img = decalArt()[decal.id];
  const place = ([u, v]) => { if (!atlas) return [u, v]; const [x, y] = ATLAS.at[decal.id]; return [(x + 0.5 + u * (img.width - 1)) / ATLAS.size, 1 - (y + 0.5 + (1 - v) * (img.height - 1)) / ATLAS.size]; };
  decal.boxes.forEach((b, bi) => {
    const n = new THREE.Vector3(...b.n), up = new THREE.Vector3(...b.u).addScaledVector(n, -n.dot(new THREE.Vector3(...b.u))).normalize(), right = up.clone().cross(n), c = new THREE.Vector3(...b.c), half = [b.w / 2, b.h / 2, b.depth ?? 0.03], [u0, v0, u1, v1] = b.part ?? [0, 0, 1, 1];
    for (let t = 0; t < index.length; t += 3) {
      const ids = [index[t], index[t + 1], index[t + 2]], fn = new THREE.Vector3().fromBufferAttribute(N, ids[0]);
      if (fn.dot(n) < 0.5) continue;
      let poly = ids.map((i) => { const d = new THREE.Vector3().fromBufferAttribute(P, i).sub(c); return [d.dot(right), d.dot(up), d.dot(n)]; });
      for (let axis = 0; axis < 3 && poly.length; axis++) for (const s of [1, -1]) {
        const lim = half[axis], inside = (p) => s * p[axis] <= lim + 1e-9, out = [];
        poly.forEach((p, i) => {
          const q = poly[(i + 1) % poly.length];
          if (inside(p)) out.push(p);
          if (inside(p) !== inside(q)) { const k = (s * lim - p[axis]) / (q[axis] - p[axis]); out.push(p.map((v, j) => v + (q[j] - v) * k)); }
        });
        poly = out;
      }
      if (poly.length < 3) continue;
      const key = `${bi}:${fn.toArray().map((v) => v.toFixed(2))}:${c.dot(n).toFixed(3)}`;
      const vs = poly.map((p) => m.v(c.clone().addScaledVector(right, p[0]).addScaledVector(up, p[1]).addScaledVector(n, p[2]).toArray(), place([u0 + (u1 - u0) * (p[0] / b.w + 0.5), v0 + (v1 - v0) * (p[1] / b.h + 0.5)]), key));
      for (let i = 2; i < vs.length; i++) m.tri(vs[0], vs[i - 1], vs[i]);
    }
  });
  const out = m.build();
  out.userData.home = out.attributes.position.array.slice();
  return out;
}
// Moves a decal off the surface: a hair in normal use, further to show it.
export function lift(g, distance) {
  const { position, normal } = g.attributes, home = g.userData.home;
  for (let i = 0; i < home.length; i++) position.array[i] = home[i] + normal.array[i] * distance;
  position.needsUpdate = true;
  g.computeBoundingSphere();
}
export function area(g) {
  const p = g.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ix = g.index.array; let s = 0;
  for (let t = 0; t < ix.length; t += 3) { a.fromBufferAttribute(p, ix[t]); b.fromBufferAttribute(p, ix[t + 1]).sub(a); c.fromBufferAttribute(p, ix[t + 2]).sub(a); s += b.cross(c).length() / 2; }
  return s;
}
