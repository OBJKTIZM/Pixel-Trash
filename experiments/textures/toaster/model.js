import * as THREE from "three";
import { weather } from "/experiments/textures/kit/wear.js";
import { material } from "/experiments/textures/kit/materials.js";

// The two-slice toaster (experiments/tiers/toaster, its lowest step) with its shape and texture layout untouched, painted by the kit.
export const steps = ["lowest"], ages = [0, 0.5, 1];

// ---------- The description ----------
const A = 145, B = 80, H = 190;            // half length, half depth, height
const RC = 36, RS = 34;                    // radius of the upright corners and of the shoulder
const PLATE = { a: 117, b: 52 };           // the steel top, half sizes
const SLOT = { a: 75, b: 13, z: 23 };      // half length, half width, distance of each slot from the middle
const FOOT = 24;                           // height of the black foot
const TRACK = { half: 4.5, lo: 80, hi: 150 };
const LEVER = { y: 139, out: 28 };
const DIAL = { y: 52, r: 17, out: 13 };
const CORD = [[-90, 40, -79], [-93, 33, -101], [-80, 5, -124], [-22, 5, -140], [14, 5, -126]];

const STEPS = {
  "far": { box: true, lever: "wedge" },
  "lowest": { corner: 1, shoulder: 2, foot: "paint", slots: "paint", track: "paint", lever: "tab", dial: 0, toast: 0, cord: false },
  "one up": { corner: 1, shoulder: 2, foot: "paint", slots: "dent", track: "paint", lever: "stem", dial: 8, toast: 1, cord: false },
  "two up": { corner: 2, shoulder: 3, foot: "shape", slots: "well", track: "cut", lever: "bevel", dial: 12, toast: 2, cord: true },
};

// ---------- Texture layout, 512 px, about 1 px to the mm ----------
const S = 512, ARC = (RC * Math.PI) / 2, LONG = 2 * (A - RC), SHORT = 2 * (B - RC), HALF = LONG + SHORT + 2 * ARC;
const ROLL = (RS * 80 * Math.PI) / 180, TALL = H - RS + ROLL;          // the shell from the foot up over the shoulder
const ROW = { x: 2, w: 438, h: 200, y: [1, 204], from: [-14, HALF - 14] };
const T = {
  plate: [1, 406, 2 * PLATE.a, 2 * PLATE.b], toast: [240, 408, 120, 64], crust: [240, 476, 120, 14], well: [364, 408, 146, 30], floor: [364, 442, 60, 12],
  dial: [448, 2, 60, 60], mica: [447, 146, 64, 256], crumbs: [364, 457, 146, 24], bare: [364, 484, 146, 26], lever: [448, 66, 60, 40], cord: [448, 110, 60, 14], copper: [448, 128, 14, 14], black: [468, 128, 40, 14],
};
const uvAt = (px, py) => [px / S, 1 - py / S];
const shellUV = (u, v, row) => uvAt(ROW.x + u - ROW.from[row], ROW.y[row] + ((TALL - v) / TALL) * ROW.h);
const tileUV = (t, s, r) => uvAt(T[t][0] + 0.5 + s * (T[t][2] - 1), T[t][1] + 0.5 + r * (T[t][3] - 1));   // s across, r down
const plateUV = (x, z) => uvAt(T.plate[0] + x + PLATE.a, T.plate[1] + z + PLATE.b);

// ---------- Mesh helper ----------
// Corners are { p, n, t }: place in mm, normal, texture place. Each triangle is turned to face the way its normals do.
// "warp" moves corners that are already there; each face's normals turn with it.
class Part {
  constructor(name, warp) { this.name = name; this.warp = warp; this.p = []; this.n = []; this.t = []; }
  tri(...c) {
    const [a, b, d] = c.map((k) => new THREE.Vector3(...k.p)), face = b.clone().sub(a).cross(d.clone().sub(a));
    const sum = c.reduce((s, k) => s.add(new THREE.Vector3(...k.n)), new THREE.Vector3());
    if (face.dot(sum) < 0) c = [c[0], c[2], c[1]];
    for (const k of c) { this.p.push(...k.p.map((v) => v / 1000)); this.n.push(...new THREE.Vector3(...k.n).normalize().toArray()); this.t.push(...k.t); }
  }
  bend() {      // run once, after the part is built
    if (!this.warp) return this;
    const v = (i) => new THREE.Vector3().fromArray(this.p, i * 3).multiplyScalar(1000), face = (t) => t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).normalize();
    for (let i = 0; i < this.p.length / 3; i += 3) {
      const before = [v(i), v(i + 1), v(i + 2)], after = before.map((p) => new THREE.Vector3(...this.warp(p.x, p.y, p.z))), turn = new THREE.Quaternion().setFromUnitVectors(face(before), face(after));
      after.forEach((p, k) => { this.p.splice((i + k) * 3, 3, p.x / 1000, p.y / 1000, p.z / 1000); this.n.splice((i + k) * 3, 3, ...new THREE.Vector3().fromArray(this.n, (i + k) * 3).applyQuaternion(turn).toArray()); });
    }
    return this;
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  fan(list) { for (let i = 1; i < list.length - 1; i++) this.tri(list[0], list[i], list[i + 1]); }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    for (const [k, v, n] of [["position", this.p, 3], ["normal", this.n, 3], ["uv", this.t, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
    if (this.c) g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    const m = new THREE.Mesh(g, material); m.name = this.name; return m;
  }
}
const normalOf = (a, b, c) => new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...c).sub(new THREE.Vector3(...a))).normalize().toArray();
// A flat face that takes a whole tile. The points go round it; out is roughly where it faces.
function tiled(part, pts, tile, out, at = [[0, 1], [1, 1], [1, 0], [0, 0]]) {
  let n = normalOf(...pts); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map((v) => -v);
  part.fan(pts.map((p, i) => ({ p, n, t: tileUV(tile, ...at[i]) })));
}

// ---------- Shell ----------
const AXES = [[[0, 1], [1, 0]], [[1, 0], [0, -1]], [[0, -1], [-1, 0]], [[-1, 0], [0, 1]]];   // each corner turns from one side to the next
const STARTS = [LONG, LONG + ARC + SHORT, HALF + LONG, HALF + LONG + ARC + SHORT];
// Where a round corner's points go, as [toward the first side, toward the second] on a unit circle, with the true normal's angle
const BENDS = { 1: [[1, 0.3, 0], [0.3, 1, 90]], 2: [[1, 0.1, 0], [0.725, 0.725, 45], [0.1, 1, 90]] };
const SHOULDERS = {   // rings above the wall: angle over the shoulder, and how far out of the true circle
  1: [{ inset: 0, y: H - 0.76 * RS, v: H - RS + RS * Math.atan(0.24), up: 8 }],
  2: [{ inset: 0, y: H - 0.92 * RS, v: H - RS + RS * 0.08, up: 4 }, ring(43, 1.02)],
  3: [{ inset: 0, y: H - RS, v: H - RS, up: 2 }, ring(28, 1.01), ring(54, 1.01)],
};
function ring(deg, k) { const f = (deg * Math.PI) / 180; return { inset: RS - RS * k * Math.cos(f), y: H - RS + RS * k * Math.sin(f), v: H - RS + RS * f, up: deg }; }

function shellPoint(r, corner, bend) {
  const [e1, e2] = AXES[corner], [c1, c2, deg] = bend, rad = RC - Math.min(r.inset, RC - 8), a = A - r.inset, b = B - r.inset;
  const sx = e1[0] + e2[0], sz = e1[1] + e2[1], f = (deg * Math.PI) / 180, up = (r.up * Math.PI) / 180;
  const nx = e1[0] * Math.cos(f) + e2[0] * Math.sin(f), nz = e1[1] * Math.cos(f) + e2[1] * Math.sin(f);
  return { p: [sx * (a - rad) + rad * (e1[0] * c1 + e2[0] * c2), r.y, sz * (b - rad) + rad * (e1[1] * c1 + e2[1] * c2)],
    n: [nx * Math.cos(up), Math.sin(up), nz * Math.cos(up)], u: STARTS[corner] + RC * Math.atan2(c2, c1), v: r.v };
}
function shell(look) {
  const body = new Part("body"), bends = BENDS[look.corner], columns = [];
  for (let c = 0; c < 4; c++) bends.forEach((b, i) => columns.push({ c, b, i }));
  const tucked = look.foot === "shape";
  const rings = [...(tucked ? [{ inset: 6, y: 0, v: 0, up: -8 }, { inset: 0, y: FOOT, v: FOOT, up: 0 }] : [{ inset: 0, y: 0, v: 0, up: 0 }]), ...SHOULDERS[look.shoulder]];
  const grid = rings.map((r) => columns.map(({ c, b }) => shellPoint(r, c, b))), n = columns.length;
  const rim = [0, 1, 2, 3].map((c) => { const [e1, e2] = AXES[c], sx = e1[0] + e2[0], sz = e1[1] + e2[1]; return { p: [sx * PLATE.a, H, sz * PLATE.b], n: [sx * 0.12, 1, sz * 0.12], u: STARTS[c] + ARC / 2, first: STARTS[c] + 8, last: STARTS[c] + ARC - 8, v: TALL }; });
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n, wraps = k === 0, row = columns[j].c === 0 && !wraps || (columns[j].c === 1 && columns[j].i < bends.length - 1) || wraps ? 0 : 1;
    const put = (q, first) => ({ ...q, t: shellUV(q.u - (wraps && first ? 2 * HALF : 0), q.v, row) });
    for (let i = 0; i < rings.length - 1; i++) {
      const [a, b, c, d] = [put(grid[i][j], true), put(grid[i][k]), put(grid[i + 1][k]), put(grid[i + 1][j], true)];
      const wall = rings[i + 1].y > 100 && rings[i].y <= FOOT, end = columns[j].c === 0 && columns[j].i === bends.length - 1;
      body.quad(a, b, c, d);
    }
    const lo = put(grid.at(-1)[j], true), hi = put(grid.at(-1)[k]);
    if (columns[j].c === columns[k].c) body.tri(lo, hi, put(rim[columns[j].c]));
    else { const a = rim[columns[j].c], b = rim[columns[k].c]; body.quad(lo, hi, put({ ...b, u: b.first }), put({ ...a, u: a.last }, true)); }
  }
  body.fan(grid[0].map((q) => ({ p: q.p, n: [0, -1, 0], t: tileUV("black", 0.5 + q.p[0] / 320, 0.5 + q.p[2] / 180) })));
  return body;
}
// ---------- Top plate and slots ----------
function top(look) {
  const plate = new Part("top plate"), up = [0, 1, 0], at = (x, z) => ({ p: [x, H, z], n: up, t: plateUV(x, z) }), { a, b } = PLATE;
  plate.quad(at(a, b), at(a, -b), at(-a, -b), at(-a, b)); return [plate];
}
// A box between two upright rectangles at x0 and x1: [half depth, low y, high y]
function boxX(part, x0, r0, x1, r1, ends) {
  const at = (x, [z, lo, hi]) => [[x, lo, z], [x, lo, -z], [x, hi, -z], [x, hi, z]], p = at(x0, r0), q = at(x1, r1), out = [[0, -1, 0], [0, 0, -1], [0, 1, 0], [0, 0, 1]];
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; tiled(part, [p[i], p[k], q[k], q[i]], "lever", out[i], i === 0 ? [[0, 1], [1, 1], [1, 0.8], [0, 0.8]] : undefined); }
  if (ends.includes(0)) tiled(part, p, "lever", [-1, 0, 0]);
  if (ends.includes(1)) tiled(part, q, "lever", [1, 0, 0]);
}
function lever() { const part = new Part("lever"), { y, out } = LEVER; boxX(part, A - 1, [10, y - 4, y + 5], A + out, [21, y - 9, y + 6], [1]); return part; }

// ---------- Paint: the maker's marks, as the original draws them ----------
const BLACK = "#1f1c1b", GREEN = "#358d84", STEEL = "#c9cdca", Y = (y) => TALL - y;
const rm = (rough, metal = 0) => `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d"); }

// Colour and roughness/metal are painted together. A pair is { c, m }; fill() draws the same shape on both.
function fill(o, col, mat, path) { for (const [g, s] of [[o.c, col], [o.m, mat]]) { if (!s) continue; g.fillStyle = s; g.beginPath(); path(g); g.fill(); } }
const rect = (o, x, y, w, h, col, mat) => fill(o, col, mat, (g) => g.rect(x, y, w, h));

function drawDial(o, x, y, r, floorShade) {
  if (floorShade) { const g = o.c.createRadialGradient(x + 2, y + 4, r * 0.8, x + 2, y + 4, r * 1.35); g.addColorStop(0, "rgba(8,30,28,.6)"); g.addColorStop(1, "rgba(8,30,28,0)"); o.c.fillStyle = g; o.c.beginPath(); o.c.arc(x + 2, y + 4, r * 1.35, 0, 7); o.c.fill(); }
  fill(o, "#141211", rm(0.5), (g) => g.arc(x, y, r, 0, 7));
  fill(o, "#4a4441", null, (g) => g.arc(x - r * 0.03, y - r * 0.05, r * 0.9, 0, 7));
  fill(o, "#2a2625", null, (g) => g.arc(x, y + r * 0.02, r * 0.82, 0, 7));
  o.c.save(); o.c.translate(x, y); o.c.rotate(0.6); o.c.fillStyle = "#f1e9d2"; o.c.fillRect(-r * 0.07, -r * 0.78, r * 0.14, r * 0.62); o.c.restore();
}

function shellMarks() {
  const w = Math.ceil(2 * HALF), o = { c: canvas(w, 204), m: canvas(w, 204) }, g = o.c;
  rect(o, 0, 0, w, 204, null, rm(0.34));
  rect(o, 0, 0, w, 3, "#1c4f4b", rm(0.6));                                              // shadow line under the steel top
  for (const y of [72, 82, 92]) for (const [a, b] of [[-6, LONG + 6], [HALF - 6, HALF + LONG + 6]]) { rect(o, a, Y(y), b - a, 2.4, "#1f6a64"); rect(o, a, Y(y) + 2.4, b - a, 1.4, "#8fd3c9"); }
  rect(o, 0, Y(FOOT), w, FOOT + 1, null, rm(0.55)); rect(o, 0, Y(FOOT) - 2, w, 2, "#1c5450"); rect(o, 0, Y(FOOT) + 1, w, 1.6, "#5a5350");
  // badge
  const bx = LONG / 2;
  fill(o, "#174c48", null, (k) => k.roundRect(bx - 38, Y(82) - 12, 78, 28, 9)); fill(o, "#dfe2de", rm(0.3, 0.6), (k) => k.roundRect(bx - 38, Y(82) - 14, 76, 27, 9)); fill(o, BLACK, rm(0.5), (k) => k.roundRect(bx - 34.5, Y(82) - 10.5, 69, 20, 6));
  g.fillStyle = "#efe6cf"; g.font = "italic 800 16px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Marvo", bx, Y(82));
  // the lever's track, the dial and its marks, on the right end
  const e = LONG + ARC + SHORT / 2, { half, lo, hi } = TRACK;
  rect(o, e - half - 3, Y(hi) - 3, 2 * half + 6, hi - lo + 6, "#d7dbd7", rm(0.35, 0.6)); rect(o, e - half, Y(hi), 2 * half, hi - lo, "#0d0c0c", rm(0.9));
  for (let i = 0; i < 7; i++) { const f = ((-210 + i * 40) * Math.PI) / 180, r = DIAL.r + 5; g.save(); g.translate(e + Math.cos(f) * r, Y(DIAL.y) + Math.sin(f) * r); g.rotate(f); g.fillStyle = "#f1e9d2"; g.fillRect(-1, -1, 4.5, 2); g.restore(); }
  drawDial(o, e, Y(DIAL.y), DIAL.r, true);
  // rating label and the cord's hole, at the back
  rect(o, HALF + 62, Y(140), 74, 34, "#d9cfb0", rm(0.8)); g.fillStyle = "#4b4538"; for (const [y, l] of [[5, 40], [12, 60], [18, 52], [24, 34]]) g.fillRect(HALF + 68, Y(140) + y, l, 2.4);
  fill(o, "#101010", rm(0.7), (k) => k.arc(HALF + LONG / 2 + 90, Y(40), 8, 0, 7));
  return o;
}

// The steel top's slots: black inside, a lit lip, the guard wires across.
function plateMarks() {
  const w = 2 * PLATE.a, h = 2 * PLATE.b, o = { c: canvas(w, h), m: canvas(w, h) }, g = o.c; rect(o, 0, 0, w, h, null, rm(0.36, 0.55));
  g.strokeStyle = "#8b9294"; g.lineWidth = 2; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  for (const e of [-1, 1]) {
    const x = PLATE.a - SLOT.a, y = PLATE.b + e * SLOT.z - SLOT.b, w = 2 * SLOT.a, h = 2 * SLOT.b;
    rect(o, x - 3, y - 3, w + 6, h + 6, "#eef0ec", rm(0.3, 0.55)); rect(o, x - 1, y - 1, w + 2, h + 2, "#6f7473");
    const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, "#5a4638"); s.addColorStop(0.38, "#0b0908"); s.addColorStop(0.75, "#0b0908"); s.addColorStop(1, "#33271f"); fill(o, s, rm(0.95), (g) => g.rect(x, y, w, h));
    g.fillStyle = "#6d625a"; for (let i = 1; i < 8; i++) g.fillRect(x + (w * i) / 8 - 0.8, y, 1.5, h * 0.42);
  }
  return o;
}
// A canvas of marks at 1 dot to the mm, as the paint a patch asks for.
function over(ctx) {
  const { width: w, height: h } = ctx.canvas, d = ctx.getImageData(0, 0, w, h).data;
  return (c, x, y) => { const i = 4 * (Math.min(h - 1, Math.max(0, Math.floor(y))) * w + Math.min(w - 1, Math.max(0, Math.floor(x)))), a = d[i + 3] / 255; return a ? c.map((v, k) => v + (d[i + k] - v) * a) : c; };
}

// ---------- The kit's patches and the toaster's story, all in mm ----------
const ROUND = 2 * HALF, JOIN = HALF + LONG / 2;                       // the wall unrolled, its join moved to the middle of the back
const RUBBER = material("rubber").rough;                                   // clean rubber is not worn rubber
const X = (u) => (((u - JOIN) % ROUND) + ROUND) % ROUND, foot = Y(FOOT);
const slot = (e) => ({ area: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [PLATE.a + x * SLOT.a, PLATE.b + e * SLOT.z + y * SLOT.b]) });
const patches = (marks, plate) => ({
  wall: { outline: [[0, 0], [ROUND, 0], [ROUND, TALL], [0, TALL]], material: "painted metal", colour: GREEN, wraps: true, paint: (c, x, y) => marks(c, (x + JOIN) % ROUND, y),
    features: { skirt: { line: [[0, foot], [ROUND, foot]] }, wet: { line: [[X(LONG - 20), foot], [X(LONG + 34), foot]] }, spill: { line: [[X(148), 1], [X(160), 1]] }, front: { area: [[X(20), 80], [X(200), 80], [X(200), 165], [X(20), 165]] }, back: { line: [[X(HALF + 62), foot], [X(HALF + 20), foot]] } },
    areas: [{ line: [[0, foot + FOOT / 2 + 1], [ROUND, foot + FOOT / 2 + 1]], r: FOOT / 2 + 1, material: "rubber", colour: BLACK }] },
  top: { outline: [[0, 0], [2 * PLATE.a, 0], [2 * PLATE.a, 2 * PLATE.b], [0, 2 * PLATE.b]], material: "bare steel", colour: STEEL, paint: plate,
    features: { hot: { line: [[PLATE.a + 5, PLATE.b + SLOT.z], [PLATE.a + SLOT.a - 5, PLATE.b + SLOT.z]], r: 1 }, corner: { at: [2 * PLATE.a, 2 * PLATE.b], r: 3 } } },
  lever: { outline: [[0, 0], [60, 0], [60, 40], [0, 40]], material: "rubber", colour: "#2c2826", features: { lip: { line: [[14, 0], [46, 0]] } } },
});
// It sat on a damp counter with its front right corner in the wet. Its slots scorched the top, something was spilled down the
// front, and its front left shoulder was knocked.
const story = [
  { cause: "aged", patch: "wall", from: "skirt", share: 0.12 },                  // grime from the counter, low down
  { cause: "crevice", patch: "wall", from: "wet", reach: 34 },
  { cause: "knocked", patch: "wall", hits: [[X(14), 32, 34], [X(48), 26, 9], [X(HALF + 150), 24, 10]] },
  { cause: "crevice", patch: "wall", from: "back", reach: 12 },
  { cause: "ran", patch: "wall", from: "spill", length: 74, wide: 3, runs: 2, colour: ["#8f6b45", "#6f4a2b", "#7d5632", "#4a2f1c", "#3f2817"] },
  { cause: "dragged", patch: "wall", on: "front", count: 9, long: 26, way: [1, 0.15] },
  { cause: "heat", patch: "top", from: "hot", reach: 24 },
  { cause: "crevice", patch: "top", from: "corner", reach: 26 },
  { cause: "rubbed", patch: "lever", on: "lip", wide: 3 },
];

const made = new Map();
function paintToaster(age) {
  if (made.has(age)) return made.get(age);
  const wall = shellMarks(), plate = plateMarks(), kit = weather(patches(over(wall.c), over(plate.c)), { age, seed: 21, marks: story, lived: "indoors" }, 1);
  const all = { c: canvas(S, S), m: canvas(S, S) }; rect(all, 0, 0, S, S, BLACK, rm(0.55));
  const image = all.c.getImageData(0, 0, S, S), D = image.data;
  const dull = [];                                   // where wear changed the shine: [where, how rough, how metallic]
  const put = (px, py, [r, g, b, , rough, metal]) => { const k = 4 * (py * S + px); if (rough > 0.62 && rough !== RUBBER) dull.push([k, rough, metal]); D[k] = r; D[k + 1] = g; D[k + 2] = b; D[k + 3] = 255; };
  for (const row of [1, 0]) for (let j = -2; j < ROW.h + 2; j++) for (let i = 0; i < ROW.w + 4; i++) if (ROW.y[row] + j >= 0) put(i, ROW.y[row] + j, kit.at("wall", X(i + 0.5 - ROW.x + ROW.from[row]), Math.min(TALL - 0.1, Math.max(0.1, ((j + 0.5) / ROW.h) * TALL))));
  const [px, py, pw, ph] = T.plate, inSlot = (x, y) => Math.abs(x - PLATE.a) < SLOT.a && Math.abs(Math.abs(y - PLATE.b) - SLOT.z) < SLOT.b, dark = over(plate.c);
  for (let j = -2; j < ph + 2; j++) for (let i = -1; i < pw + 2; i++) if (py + j < S) put(px + i, py + j, inSlot(i + 0.5, j + 0.5) ? dark([0, 0, 0], i + 0.5, j + 0.5) : kit.at("top", i + 0.5, j + 0.5));   // the slots are holes: wear stops at them
  const [lx, ly, lw, lh] = T.lever; for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) put(lx + i, ly + j, kit.at("lever", i + 0.5, j + 0.5));
  all.c.putImageData(image, 0, 0);
  // How shiny each part is starts as the original has it clean; rust and dirt then dull it.
  for (const row of [1, 0]) for (const shift of [-2 * HALF, 0, 2 * HALF]) { const g = all.m; g.save(); g.beginPath(); g.rect(0, ROW.y[row] - 1, ROW.w + 4, ROW.h + 2); g.clip(); g.drawImage(wall.m.canvas, ROW.x - ROW.from[row] + shift, ROW.y[row] - 1, 2 * HALF + 1, ROW.h + 2); g.restore(); }
  all.m.drawImage(plate.m.canvas, px, py); rect(all, ...T.lever, null, rm(0.45)); rect(all, ...T.black, null, rm(0.7));
  const shine = all.m.getImageData(0, 0, S, S); for (const [k, rough, metal] of dull) { shine.data[k + 1] = Math.max(shine.data[k + 1], rough * 255); shine.data[k + 2] = Math.min(shine.data[k + 2], metal * 255); } all.m.putImageData(shine, 0, 0);
  const map = new THREE.CanvasTexture(all.c.canvas), rough = new THREE.CanvasTexture(all.m.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = rough.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughnessMap: rough, metalnessMap: rough, roughness: 1, metalness: 1 }); mat.name = "toaster";
  mat.userData = { asked: kit.asked, shrink: kit.shrink }; made.set(age, mat); return mat;
}

export default function make(step = "lowest", { age = 1, clean = false } = {}) {
  const look = STEPS.lowest, group = new THREE.Group(), mat = paintToaster(clean ? 0 : age);
  for (const p of [shell(look), ...top(look), lever()]) group.add(p.mesh(mat));
  group.name = "toaster, lowest"; return group;
}
