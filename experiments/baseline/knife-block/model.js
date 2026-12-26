// The knife block's lowest model, from the knives pass of the tiers experiment (experiments/tiers/knife-block/, 2026-12-25):
// the same description, built by that experiment's knife generator. The address of the generator is the only change,
// so the page finds it online too. It has no "one step too far": the tiers experiment stops at the silhouette.
import * as THREE from "three";
import { build } from "../../tiers/knives/family.js";

// A leaning wood block on a flat foot. The block is drawn here; everything standing in it comes from the knife generator:
// one description, one texture, with a whole handle (used twice), its bolster, and a broken knife's stub and bare tang.
export const steps = ["lowest", "one up"];

// ---------- the knives ----------
const knife = {
  name: "block knives", texture: [512, 128], seed: 4,
  handle: {
    spine: [[-119, -11], [-98, -15, 1], [-48, -12.5, 1], [0, -15]],
    edge: [[-119, 15], [-98, 19], [-48, 13.5], [0, 15]],
    thick: 19, bevel: [5, 0], made: "plastic", colour: "#2b2a2a",                      // ends cut straight: the butt is flat
    marks: [{ kind: "tang", wide: 2.6 }, { kind: "rivets", at: [[-28, 0], [-60, 1], [-92, 2]], r: 3.6, colour: "#cfc7b4" }],
  },
  blocks: [
    { name: "bolster", step: 1, spine: [[-12, -15.6], [0, -16]], edge: [[-12, 15.6], [0, 16]], thick: 20.5, bevel: [5, 0], made: "steel", colour: "#a9aeb2" },
    { name: "stub", spine: [[-27, -13], [0, -14.4]], edge: [[-34, 13], [0, 14.4]], thick: 18, bevel: [4.5, 0], made: "plastic", colour: "#2b2a2a",
      marks: [{ kind: "label", from: -11, to: 9, inset: -30, colour: "#a0a5a9" }] },
  ],
  blade: {                                                                             // the broken knife's tang, a blade with no edge to speak of
    spine: [[-98, -2], [-90, -9.5], [-20, -10]], edge: [[-98, -2], [-95, 9], [-20, 10]],
    thick: [3.6, 3.6], colour: "#a9aeb2", holes: [[-76, 0, 2.7], [-50, 0, 2.7]],       // its rivets went with the wood
  },
  wear: [
    { kind: "rust", on: "blade", at: [-30, 0], reach: [30, 15], hug: 0.2, strength: 0.8 },            // where the broken grip held the damp
    { kind: "rust", on: "blade", at: [-76, 1], reach: [9, 8] },
    { kind: "grime", on: "handle", at: [-13, 0], reach: [7, 30], lie: [4, 9], strength: 0.35 },   // what never got washed out of the joint
    { kind: "chipped", on: "stub", at: [-33, 6], reach: [8, 9], colour: "#6d655c" },   // the broken end, dull inside
  ],
};

// ---------- the block, in millimetres: s up its front face, t from front to back ----------
const LEAN = THREE.MathUtils.degToRad(62), SIN = Math.sin(LEAN), COS = Math.cos(LEAN);
const FOOT = 22, THICK = 95, LONG = 190, HALF = 50, GLUE = 30, FZ = -4;
const at = (s, t) => [FZ + s * COS - t * SIN, FOOT + s * SIN + t * COS];               // [z, y]
const BACK = -THICK / Math.tan(LEAN), HEEL = at(BACK, THICK)[0], TOE = 80;
// The right-hand strip broke off above this line: [t, s], third number 1 = one up.
const TORN = [[0, 74], [36, 97, 1], [54, 137], [64, 96, 1], [THICK, 82]], DROP = 9;
const SLOTS = [[-29, 66, 2.8, 16.5], [-3, 66, 2.8, 15.5], [18, 64, 3.2, 18], [-29, 28, 2.8, 13], [-12, 28, 2.8, 13.5], [2, 28, 2.8, 13.5], [17.5, 27, 7.8, 7.8]];

// Texture patches, [x, y] in pixels, all at 1.5 px a mm. The two sides share one patch, so do the front and the back.
const PX = 1.5, P = { side: [2, 2], front: [308, 2], foot: [308, 296], top: [2, 362], ledge: [158, 362], glue: [290, 362], torn: [438, 362] };
const uv = (name, a, b) => [(P[name][0] + a * PX) / 512, (P[name][1] + b * PX) / 512];

function block(level) {
  const pos = [], uvs = [], torn = TORN.filter((p) => (p[2] || 0) <= level);
  const face = (pts, map, out) => {                                                    // a flat face with any outline
    const n = new THREE.Vector3(...out), a = Math.abs(n.x) > 0.5 ? [2, 1] : Math.abs(n.y) > 0.6 ? [0, 2] : [0, 1];
    for (let t of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[a[0]], p[a[1]])), [])) {
      const [p, q, r] = t.map((i) => new THREE.Vector3(...pts[i]));
      if (q.clone().sub(p).cross(r.clone().sub(p)).dot(n) < 0) t = [t[0], t[2], t[1]];
      for (const i of t) { pos.push(...pts[i].map((v) => v / 1000)); uvs.push(...map(pts[i])); }
    }
  };
  const p = (x, s, t) => { const [z, y] = at(s, t); return [x, y, z]; };
  const side = ([, y, z]) => uv("side", z - HEEL, 234 - y), sOf = ([, y, z]) => (y - FOOT) * SIN + (z - FZ) * COS, tOf = ([, y, z]) => (y - FOOT) * COS - (z - FZ) * SIN;
  const feet = (x) => [[x, 0, HEEL], [x, 0, TOE], [x, FOOT, TOE], [x, FOOT, FZ]];
  const inner = torn.map(([t, s]) => p(GLUE, s, t)), outer = torn.map(([t, s]) => p(HALF, s - DROP, t)), last = inner.length - 1;
  face([...feet(-HALF), p(-HALF, LONG, 0), p(-HALF, LONG, THICK), p(-HALF, BACK, THICK)], side, [-1, 0, 0]);
  face([...feet(HALF), ...outer, p(HALF, BACK, THICK)], side, [1, 0, 0]);
  face([...inner, p(GLUE, LONG, THICK), p(GLUE, LONG, 0)], (q) => uv("glue", tOf(q), LONG - sOf(q)), [1, 0, 0]);
  for (let i = 0; i < last; i++) {
    const dt = torn[i + 1][0] - torn[i][0], ds = torn[i + 1][1] - torn[i][1], l = Math.hypot(dt, ds), out = [0, (dt * SIN - ds * COS) / l, (dt * COS + ds * SIN) / l];
    const ring = [inner[i], inner[i + 1], outer[i + 1], outer[i]];
    face(ring, (q) => uv("torn", (q[0] - GLUE) * 2, Math.hypot(q[1] - ring[q[0] > 40 ? 3 : 0][1], q[2] - ring[q[0] > 40 ? 3 : 0][2]) % 100), out);
  }
  const strip = (from) => (q) => uv("front", q[0] + HALF, (1 - (sOf(q) - from) / (LONG - from)) * LONG);
  face([p(-HALF, 0, 0), p(HALF, 0, 0), outer[0], inner[0], p(GLUE, LONG, 0), p(-HALF, LONG, 0)], strip(0), [0, -COS, SIN]);
  face([p(-HALF, BACK, THICK), p(HALF, BACK, THICK), outer[last], inner[last], p(GLUE, LONG, THICK), p(-HALF, LONG, THICK)], strip(BACK), [0, COS, -SIN]);
  face([p(-HALF, LONG, 0), p(GLUE, LONG, 0), p(GLUE, LONG, THICK), p(-HALF, LONG, THICK)], (q) => uv("top", q[0] + HALF, tOf(q)), [0, SIN, COS]);
  face([[-HALF, FOOT, FZ], [HALF, FOOT, FZ], [HALF, FOOT, TOE], [-HALF, FOOT, TOE]], (q) => uv("ledge", TOE - q[2], q[0] + HALF), [0, 1, 0]);
  face([[-HALF, 0, HEEL], [HALF, 0, HEEL], [HALF, 0, TOE], [-HALF, 0, TOE]], (q) => uv("ledge", ((TOE - q[2]) / (TOE - HEEL)) * 84, q[0] + HALF), [0, -1, 0]);
  for (const [z, d] of [[TOE, 1], [HEEL, -1]]) face([[-HALF, 0, z], [HALF, 0, z], [HALF, FOOT, z], [-HALF, FOOT, z]], (q) => uv("foot", q[0] + HALF, FOOT - q[1]), [0, 0, d]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

// ---------- its paint ----------
const clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => c.map((v, i) => v + (d[i] - v) * t), times = (c, k) => c.map((v) => v * k);
const hash = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + hash(i + 1, j + 1)) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 9, y * 2.3) * 0.3 + noise(x * 5.1, y * 5.1 + 9) * 0.15;
const WOOD = [148, 94, 55], PALE = [190, 150, 104], GREASE = [48, 31, 21], STAIN = [182, 154, 122];
const grain = (c, along, across) => times(c, 1 + (noise(along / 42, across / 1.3) - 0.5) * 0.26 + (fbm(along / 60, across / 9) - 0.5) * 0.24);
const JOINS = [-31, -12, 10, 30];                                                      // the block is five strips glued together
const split = (c, a, b, [a0, b0, a1, b1, wide]) => {                                   // a crack, widest where it starts
  const k = (a - a0) / (a1 - a0); if (k < 0 || k > 1) return c;
  const off = Math.abs(b - (b0 + (b1 - b0) * k) - (noise(a / 6, b0) - 0.5) * 3); return mix(c, [38, 24, 16], 1 - smooth((wide / 2) * (1 - k), (wide / 2) * (1 - k) + 0.7, off));
};
const greasy = (c, down, a) => mix(c, GREASE, smooth(34, 4, down - 6 + (fbm(a / 13, down / 16) - 0.5) * 62) * 0.85);   // hands, reaching for the knives
const wet = (c, up, a) => {                                                            // it stood in water: pale below, a dark line where it stopped
  const line = 15 + (fbm(a / 24, 3) - 0.5) * 34, d = up - line - (noise(a / 3, up / 3) - 0.5) * 3;
  return mix(mix(c, STAIN, smooth(2, -3, d) * (0.35 + 0.35 * fbm(a / 9, up / 6))), [74, 46, 28], (1 - smooth(0.3, 2.6, Math.abs(d))) * 0.6 * noise(a / 11, 8));
};
const FACES = {
  side: [200, 236, (a, b) => {
    const z = a + HEEL, y = 234 - b, foot = y < FOOT, s = (y - FOOT) * SIN + (z - FZ) * COS, t = (y - FOOT) * COS - (z - FZ) * SIN;
    let c = foot ? grain(times(WOOD, 0.95), z, y) : grain(WOOD, s, t);
    if (!foot) c = greasy(c, LONG - s, t);
    c = wet(c, y, z + 200);
    if (foot) for (const k of [[TOE, 12, TOE - 78, 9, 2.6], [HEEL, 8, HEEL + 46, 13, 2.2]]) c = split(c, z, y, k);
    return mix(c, times(c, 0.35), 1 - smooth(0.3, 1.4, Math.abs(y - FOOT)));
  }],
  front: [100, LONG, (a, b) => {
    const x = a - HALF, i = JOINS.filter((j) => x > j).length; let c = greasy(grain(times(WOOD, [1.02, 0.88, 1.08, 0.92, 1][i]), b, x + i * 40), b, x + 60);
    for (const j of JOINS) c = mix(c, times(c, 0.45), 1 - smooth(0.3, 1.1, Math.abs(x - j)));
    return wet(c, LONG - b + 6, x);
  }],
  foot: [100, FOOT, (a, b) => {                                                        // end grain: rings
    let c = times(WOOD, 0.92 + 0.16 * Math.abs((Math.hypot(a - 46, (b - 40) * 1.4) / 4.2 + fbm(a / 20, b / 20)) % 1 - 0.5) * 2);
    c = wet(c, FOOT - b, a + 40); for (const k of [[0, 9, 34, 12, 2.4], [100, 13, 62, 8, 2]]) c = split(c, a, b, k);
    return c;
  }],
  top: [100, THICK, (a, b) => {
    const x = a - HALF; let near = 1e3;
    for (const [sx, st, w, l] of SLOTS.filter((_, i) => ![0, 1, 3].includes(i))) { const r = Math.min(w, l), qx = Math.abs(x - sx) - w + r, qt = Math.abs(b - st) - l + r; near = Math.min(near, Math.hypot(Math.max(qx, 0), Math.max(qt, 0)) - r); }
    let c = grain(times(WOOD, 0.9), b, x); for (const j of JOINS) c = mix(c, times(c, 0.5), 1 - smooth(0.3, 1.1, Math.abs(x - j)));
    c = mix(c, GREASE, clamp(0.35 + smooth(13, 1, near + (fbm(x / 8, b / 8) - 0.5) * 12) * 0.5));
    c = mix(c, [150, 104, 66], (1 - smooth(0.4, 1.3, Math.abs(near - 1.2))) * 0.45);      // the slot's worn lip
    return mix(c, [15, 11, 9], smooth(0.4, -0.4, near));
  }],
  ledge: [84, 100, (a, b) => {
    let c = grain(WOOD, a, b); const d = Math.hypot((a - 26) / 34, (b - 60) / 38) - 1 + (fbm(a / 13, b / 13) - 0.5) * 1.1;
    c = mix(mix(c, STAIN, smooth(0.06, -0.12, d) * (0.35 + 0.35 * fbm(a / 9, b / 9 + 4))), [74, 46, 28], (1 - smooth(0.01, 0.09, Math.abs(d))) * 0.55 * noise(a / 11, b / 11));
    for (const k of [[0, 28, 42, 33, 2.6], [0, 78, 30, 73, 2]]) c = split(c, a, b, k);
    return mix(c, times(c, 0.4), smooth(76, 84, a) * 0.8);                               // shade under the overhang
  }],
  glue: [THICK, 116, (a, b) => {                                                       // the old glue face: pale, dull, with the glue still on it
    let c = grain(times(PALE, 0.82), b, a); c = mix(c, [112, 82, 50], smooth(0.5, 0.62, fbm(a / 15, b / 26)) * 0.65); return mix(c, GREASE, smooth(26, 2, b + (fbm(a / 13, b / 16) - 0.5) * 34) * 0.6);
  }],
  torn: [40, 100, (a, b) => times(PALE, 0.86 + (noise(a / 28, b / 1.2) - 0.5) * 0.4 + (fbm(a / 20, b / 11) - 0.5) * 0.35)],
};
function paint() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d"), img = g.createImageData(512, 512); for (let i = 0; i < img.data.length; i += 4) img.data.set([...WOOD, 255], i);
  for (const [name, [w, h, colour]] of Object.entries(FACES)) {
    const [px, py] = P[name];
    for (let y = -2; y < h * PX + 2; y++) for (let x = -2; x < w * PX + 2; x++) if (px + x < 512 && py + y < 512) img.data.set(colour(Math.min(w, Math.max(0, (x + 0.5) / PX)), Math.min(h, Math.max(0, (y + 0.5) / PX))), ((py + y) * 512 + px + x) * 4);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  return t;
}

export default function make(step = "lowest", opts = {}) {
  if (step === "under") return null;
  const group = new THREE.Group(); group.name = "knife block";
  const wood = new THREE.Mesh(block(step === "one up" ? 1 : 0), new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.68, metalness: 0 })); wood.name = "block"; group.add(wood);
  const kit = build(knife, step, { ...opts, only: ["handle", "bolster", "stub", "blade"] });
  // The generator draws a knife lying down. Here its butt points up the block, its edge to the front.
  const stand = (names, [x, t], size) => {
    const [z, y] = at(LONG, t), turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -SIN, -COS), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -COS, SIN)).scale(new THREE.Vector3(size, size, size)).setPosition(x / 1000, y / 1000, z / 1000);
    for (const part of kit.children) {
      if (!names.includes(part.name)) continue;
      const from = part.geometry.attributes, keep = [], seen = from.position;           // the end that stands on the wood is never seen
      for (let i = 0; i < seen.count; i += 3) if (![0, 1, 2].every((k) => Math.abs(seen.getX(i + k)) < 1e-6)) keep.push(i, i + 1, i + 2);
      const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(from)) g.setAttribute(n, new THREE.Float32BufferAttribute(keep.flatMap((i) => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k])), a.itemSize));
      const mesh = new THREE.Mesh(g.applyMatrix4(turn), part.material); mesh.name = part.name; group.add(mesh);
    }
  };
  stand(["handle", "bolster"], SLOTS[0], 1); stand(["handle", "bolster"], SLOTS[1], 0.88); stand(["stub", "blade"], SLOTS[3], 0.95);
  const c = new THREE.Box3().setFromObject(group, true).getCenter(new THREE.Vector3()); for (const o of group.children) o.geometry.translate(0, 0, -c.z);
  return group;
}
