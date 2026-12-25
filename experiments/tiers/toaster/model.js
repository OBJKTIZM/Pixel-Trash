import * as THREE from "three";
import { material as sheetMaterial, uvOf } from "/experiments/tiers/damage/sheet.js";

// Two-slice pop-up toaster in four steps, built from one description. Metres, Y up, front +Z.
// make("far" | "lowest" | "one up" | "two up", { clean: true } to skip the wear, { damage: kind } for one thing that happened to it).
// { damage: kind, shared: true } builds the same damage with no texture of its own, from the shared damage sheet.
// Damage is made for the lowest step. To try things: { far: "box" } is one step below far, without the lever; { slots: "paint" | "dent" | "well" }, and
// { shoulder: 1 }, a single flat bevel, which takes the lowest from 62 triangles to 46.
// All sizes below are in millimetres. The shell's texture runs by true distance round (u) and up (v), so any step can
// pick its own corners and the picture stays put.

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

export const steps = ["far", "lowest", "one up", "two up"];
export const damages = ["paint", "bent", "missing", "cut", "open"];
export const shared = ["paint", "bent", "missing", "cut", "open"];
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
      if (look.track === "cut" && wall && end) cutTrack(body, a, b, c, d); else body.quad(a, b, c, d);
    }
    const lo = put(grid.at(-1)[j], true), hi = put(grid.at(-1)[k]);
    if (columns[j].c === columns[k].c) body.tri(lo, hi, put(rim[columns[j].c]));
    else { const a = rim[columns[j].c], b = rim[columns[k].c]; body.quad(lo, hi, put({ ...b, u: b.first }), put({ ...a, u: a.last }, true)); }
  }
  body.fan(grid[0].map((q) => ({ p: q.p, n: [0, -1, 0], t: tileUV("black", 0.5 + q.p[0] / 320, 0.5 + q.p[2] / 180) })));
  return body;
}
// The lever's track as a real slot in the end wall: a frame of 8 triangles, four walls and a back
function cutTrack(body, a, b, c, d) {
  const u0 = LONG + ARC + SHORT / 2, x = A, back = A - 9, { half, lo, hi } = TRACK;
  const at = (z, y, px = x) => ({ p: [px, y, z], n: [1, 0, 0], t: shellUV(u0 - z, y, 0) });
  const hole = [at(half, lo), at(-half, lo), at(-half, hi), at(half, hi)], outer = [a, b, c, d];   // a, d at +Z; b, c at -Z
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; body.quad(outer[i], outer[k], hole[k], hole[i]); }
  const deep = hole.map((h) => ({ p: [back, h.p[1], h.p[2]] })), mid = [x - 4, (lo + hi) / 2, 0];
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4, m = hole[i].p.map((v, q) => (v + hole[k].p[q]) / 2); tiled(body, [hole[i].p, hole[k].p, deep[k].p, deep[i].p], "floor", [0, mid[1] - m[1], mid[2] - m[2]]); }
  tiled(body, deep.map((h) => h.p), "floor", [1, 0, 0]);
}

// The far step's body: a box of 12 triangles whose top is drawn in a little. The rounded corners' paint wraps its edges.
function box() {
  const body = new Part("body"), foot = 4, head = 18;
  const at = (c, inset, y) => { const [e1, e2] = AXES[c]; return [(e1[0] + e2[0]) * (A - inset), y, (e1[1] + e2[1]) * (B - inset)]; };
  for (let c = 0; c < 4; c++) {
    const d = (c + 1) % 4, wraps = d === 0, row = c === 0 || wraps ? 0 : 1, out = AXES[c][1], u0 = STARTS[c] + ARC / 2 - (wraps ? 2 * HALF : 0), u1 = STARTS[d] + ARC / 2;
    const k = (q, inset, y, v, u) => { const p = at(q, inset, y); return { p, n: [out[0] + p[0] / A * 0.14 * Math.abs(out[1]), y ? 0.35 : 0, out[1] + p[2] / B * 0.14 * Math.abs(out[0])], t: shellUV(u, v, row) }; };
    body.quad(k(c, foot, 0, 0, u0), k(d, foot, 0, 0, u1), k(d, head, H, TALL, u1), k(c, head, H, TALL, u0));
  }
  const top = [0, 1, 2, 3].map((c) => { const p = at(c, head, H); return { p, n: [0, 1, 0], t: plateUV(Math.sign(p[0]) * PLATE.a, Math.sign(p[2]) * PLATE.b) }; });
  body.fan(top);
  body.fan([0, 1, 2, 3].map((c) => { const p = at(c, foot, 0); return { p, n: [0, -1, 0], t: tileUV("black", 0.5 + p[0] / 320, 0.5 + p[2] / 180) }; }));
  return body;
}

// ---------- Top plate and slots ----------
function top(look) {
  const plate = new Part("top plate"), up = [0, 1, 0], at = (x, z) => ({ p: [x, H, z], n: up, t: plateUV(x, z) }), { a, b } = PLATE;
  if (look.slots === "paint") { plate.quad(at(a, b), at(a, -b), at(-a, -b), at(-a, b)); return [plate]; }   // folds from front right to back left
  const slots = new Part("slots"), s = SLOT.a, n0 = SLOT.z - SLOT.b, n1 = SLOT.z + SLOT.b;
  plate.quad(at(-a, b), at(a, b), at(s, n1), at(-s, n1));             // front strip
  plate.quad(at(-s, n0), at(s, n0), at(s, -n0), at(-s, -n0));         // between the slots
  plate.quad(at(-s, -n1), at(s, -n1), at(a, -b), at(-a, -b));         // back strip
  for (const e of [-1, 1]) plate.fan([at(e * a, b), at(e * s, n1), at(e * s, n0), at(e * s, -n0), at(e * s, -n1), at(e * a, -b)]);
  for (const e of [-1, 1]) {
    const z0 = e * SLOT.z - SLOT.b, z1 = e * SLOT.z + SLOT.b, zm = e * SLOT.z, y = H;
    if (look.slots === "dent") {      // a trough: two leaning walls and two ends, 6 triangles, black at the bottom
      const d = H - 30;
      tiled(slots, [[-s, d, zm], [s, d, zm], [s, y, z0], [-s, y, z0]], "well", [0, 1, 1]);
      tiled(slots, [[s, d, zm], [-s, d, zm], [-s, y, z1], [s, y, z1]], "well", [0, 1, -1]);
      for (const x of [-s, s]) tiled(slots, [[x, y, z0], [x, y, z1], [x, d, zm]], "well", [-x, 0, 0], [[0, 0], [0.17, 0], [0.09, 1]]);
    } else {
      const d = H - 46;
      tiled(slots, [[-s, d, z0], [s, d, z0], [s, y, z0], [-s, y, z0]], "well", [0, 0, 1]);
      tiled(slots, [[s, d, z1], [-s, d, z1], [-s, y, z1], [s, y, z1]], "well", [0, 0, -1]);
      for (const x of [-s, s]) tiled(slots, [[x, d, z0], [x, d, z1], [x, y, z1], [x, y, z0]], "well", [-x, 0, 0], [[0, 1], [0.17, 1], [0.17, 0], [0, 0]]);
      tiled(slots, [[-s, d, z1], [s, d, z1], [s, d, z0], [-s, d, z0]], "floor", [0, 1, 0]);
    }
  }
  return [plate, slots];
}

// ---------- Lever, dial, toast, cord ----------
// A box between two upright rectangles at x0 and x1: [half depth, low y, high y]
function boxX(part, x0, r0, x1, r1, ends) {
  const at = (x, [z, lo, hi]) => [[x, lo, z], [x, lo, -z], [x, hi, -z], [x, hi, z]], p = at(x0, r0), q = at(x1, r1), out = [[0, -1, 0], [0, 0, -1], [0, 1, 0], [0, 0, 1]];
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; tiled(part, [p[i], p[k], q[k], q[i]], "lever", out[i], i === 0 ? [[0, 1], [1, 1], [1, 0.8], [0, 0.8]] : undefined); }
  if (ends.includes(0)) tiled(part, p, "lever", [-1, 0, 0]);
  if (ends.includes(1)) tiled(part, q, "lever", [1, 0, 0]);
}
function lever(look) {
  const part = new Part("lever"), { y, out } = LEVER, x1 = A + out;
  if (look.lever === "wedge") {     // 4 triangles: an upright edge on the wall, a level edge at the thumb end
    const w = [[A - 14, y - 11, 0], [A - 14, y + 8, 0]], o = [[x1, y - 1, 21], [x1, y - 1, -21]];
    for (const [t, d] of [[[...w, o[0]], [0, 0, 1]], [[...w, o[1]], [0, 0, -1]], [[w[1], ...o], [0.2, 1, 0]], [[w[0], ...o], [0.2, -1, 0]]]) tiled(part, t, "lever", d, [[0.3, 0.8], [0.7, 0.8], [0.5, 0.4]]);
    return part;
  }
  if (look.lever === "tab") { boxX(part, A - 1, [10, y - 4, y + 5], x1, [21, y - 9, y + 6], [1]); return part; }
  boxX(part, A - (look.track === "cut" ? 8 : 1), [3.5, y - 4, y + 4], A + 12, [3.5, y - 4, y + 4], []);
  if (look.lever === "stem") { boxX(part, A + 11, [19, y - 5, y + 7], x1, [21, y - 9, y + 5], [0, 1]); return part; }
  // Two up: the thumb piece as a side view run across, with a soft top edge and a lip that turns down
  const side = [[A + 11, y - 5], [A + 18, y - 5], [x1 - 3, y - 11], [x1 + 1, y - 8], [x1 - 1, y + 3], [x1 - 6, y + 7], [A + 11, y + 7]], z = 20, m = [A + 20, y];
  side.forEach((p, i) => { const q = side[(i + 1) % side.length], dx = (p[0] + q[0]) / 2 - m[0], dy = (p[1] + q[1]) / 2 - m[1], n = [-(q[1] - p[1]), q[0] - p[0]], s = n[0] * dx + n[1] * dy < 0 ? -1 : 1;
    tiled(part, [[p[0], p[1], z], [p[0], p[1], -z], [q[0], q[1], -z], [q[0], q[1], z]], "lever", [n[0] * s, n[1] * s, 0]); });
  for (const e of [-1, 1]) part.fan(side.map((p) => ({ p: [p[0], p[1], e * z], n: [0, 0, e], t: tileUV("lever", 0.2 + (p[0] - A - 11) / 40, 0.5 - (p[1] - y) / 40) })));
  return part;
}
function dial(look) {
  const part = new Part("dial"), n = look.dial, x1 = A + DIAL.out, face = [], foot = [], edge = [];
  for (let i = 0; i < n; i++) {
    const f = ((i + 0.5) / n) * 2 * Math.PI, c = Math.cos(f), s = Math.sin(f), r = DIAL.r * (n === 8 ? 1.03 : 1.01), t = tileUV("dial", 0.5 - c * 0.47, 0.5 - s * 0.47);   // seen from +X, right is -Z
    face.push({ p: [x1, DIAL.y + s * r * 0.92, c * r * 0.92], n: [1, 0, 0], t });
    edge.push({ p: [x1, DIAL.y + s * r * 0.92, c * r * 0.92], n: [0.15, s, c], t: tileUV("dial", 0.02, 0.02) });
    foot.push({ p: [A - 0.5, DIAL.y + s * r, c * r], n: [0.15, s, c], t: tileUV("dial", 0.02, 0.1) });
  }
  part.fan(face);
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; part.quad(foot[i], foot[k], edge[k], edge[i]); }
  return part;
}
function toast(look) {
  const part = new Part("toast"), w = 7.5, z0 = SLOT.z, tilt = 0.05, base = H - 14;
  const half = look.toast === 1 ? [[50, 0], [55, 36], [43, 54]] : [[50, 0], [51, 24], [56, 33], [54, 47], [42, 55]];
  const line = [...half.map(([x, y]) => [-x, y]), ...half.map(([x, y]) => [x, y]).reverse()];
  if (look.toast === 2) line.splice(half.length, 0, [0, 52]);
  const place = (x, y, z) => [x * Math.cos(tilt) - y * Math.sin(tilt) - 4, base + y * Math.cos(tilt) + x * Math.sin(tilt) * 0.9, z0 + z];
  const at = ([x, y]) => [0.5 + x / 114, 1 - y / 56];
  for (const e of [-1, 1]) {
    const c = line.map((q) => ({ p: place(q[0], q[1], e * w), n: [0, 0, e], t: tileUV("toast", ...at(q)) }));
    if (look.toast === 1) part.fan(c); else for (const t of THREE.ShapeUtils.triangulateShape(line.map((q) => new THREE.Vector2(...q)), [])) part.tri(...t.map((i) => c[i]));
  }
  const nor = line.map((q, i) => { const a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, line.length - 1)]; return [-(b[1] - a[1]), b[0] - a[0], 0]; });
  let run = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const len = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]), s0 = run / 240, s1 = (run += len) / 240;
    const c = (k, e, s) => ({ p: place(...line[k], e * w), n: nor[k], t: tileUV("crust", s, e < 0 ? 0 : 1) });
    part.quad(c(i, 1, s0), c(i + 1, 1, s1), c(i + 1, -1, s1), c(i, -1, s0));
  }
  return part;
}
function cord() {
  const part = new Part("cord"), pts = CORD.map((p) => new THREE.Vector3(...p)), r = 5, rings = [];
  pts.forEach((p, i) => {
    const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), side = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side);
    rings.push([90, 210, 330].map((g) => { const f = (g * Math.PI) / 180, n = side.clone().multiplyScalar(Math.cos(f)).addScaledVector(up, Math.sin(f)); return { p: p.clone().addScaledVector(n, r).toArray(), n: n.toArray(), t: tileUV("cord", i / (pts.length - 1), g / 360) }; }));
  });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < 3; k++) part.quad(rings[i][k], rings[i][(k + 1) % 3], rings[i + 1][(k + 1) % 3], rings[i + 1][k]);
  tiled(part, rings.at(-1).map((q) => q.p), "copper", [1, 0, 0.4], [[0.5, 0], [0, 1], [1, 1]]);
  return part;
}

// ---------- Damage: one thing that happened ----------
// bent: something heavy came down on the left end. The drop is greatest at the front left corner; no corner is added.
function crush(x, y, z) {
  const s = Math.min(1, Math.max(0, (40 - x) / 157)), h = Math.max(0, y - 30) / (H - 30), belly = y > 100 && y < 170 ? 1 : 0;
  return [x + s * (h * 16 - belly * 22), y - s * h * (52 + (z / PLATE.b) * 22), z * (1 + s * belly * 0.13)];
}
// cut: the bite itself is a cut-out in the texture. Behind it stands the plate that holds the toast cage, 4 triangles.
const BITE = {   // along the unrolled shell (u, down from the top plate), then across the top plate (x, z)
  shell: [[575, -4], [588, 14], [606, 9], [619, 33], [642, 38], [655, 64], [671, 56], [690, 84], [711, 72], [735, 98], [751, 80], [775, 91], [796, 61], [812, 68], [826, 88], [842, 74], [857, 84], [868, 52], [884, 60], [893, 26], [906, 30], [914, -4]],
  plate: [[-32, 60], [-44, 42], [-38, 31], [-68, 17], [-60, 3], [-79, -12], [-60, -26], [-66, -38], [-46, -60]],
};
function cage() {
  const part = new Part("inside"), x = -72, pts = [[78, 2], [-78, 2], [-78, 156], [-52, H - 2], [52, H - 2], [78, 156]];
  part.fan(pts.map(([z, y]) => ({ p: [x, y, z], n: [-1, 0.2, 0], t: tileUV("mica", 0.98 - y / H * 0.96, 0.5 + z / 200) })));
  return part;
}
// open: the front torn from the right and peeled back to the left, still held by its left edge
const TEAR = [[-98, 141], [-60, 146], [-38, 137], [2, 141], [20, 128], [58, 124], [84, 104], [66, 92], [90, 78], [62, 66], [34, 58], [14, 45], [-22, 47], [-46, 36], [-98, 34]];   // x, y on the front
// The peeled sheet's triangles, for the shared way (the same as peeled() builds)
const LOW = [[-98, 34, B], [-74, 40, B + 48], [-102, 56, B + 86]], HIGH = [[-98, 141, B], [-74, 139, B + 48], [-102, 124, B + 86]], TIP = [-150, 98, B + 78];
const FLAP = [[LOW[0], LOW[1], HIGH[1]], [LOW[0], HIGH[1], HIGH[0]], [LOW[1], LOW[2], HIGH[2]], [LOW[1], HIGH[2], HIGH[1]], [LOW[2], TIP, HIGH[2]]];
const along = (p) => [LOW, HIGH].reduce((s, l) => (l.includes(p) ? l.indexOf(p) / 3 : s), 1);
const lean = (p) => { const n = new THREE.Vector3(); for (const t of FLAP) if (t.includes(p)) n.add(V(faceOut(t, 1))); return n.normalize().multiplyScalar(0.6).toArray(); };   // so the two skins stay whole across the folds
const faceOut = (t, side) => { const lead = Math.sign(normalOf(...FLAP[0])[0]) * side; return normalOf(...t).map((v) => v * lead); };   // 1: the bare back, -1: the enamel
function peeled() {
  const inside = new Part("inside"), flap = new Part("flap");
  const n = [0, 0.1, 1], z = 41, m = (x, y) => ({ p: [x, y, z], n, t: tileUV("mica", 0.02 + (1 - y / 180) * 0.96, 0.5 + x / 290) });
  inside.quad(m(-134, 2), m(134, 2), m(134, 168), m(-134, 168));
  tiled(inside, [[-112, 27, B - 1], [112, 27, B - 1], [112, 27, z], [-112, 27, z]], "crumbs", [0, 1, 0]);
  // three stretches that curl away to the left, the last one torn to a point: 5 triangles to a side
  const low = [[-98, 34, B], [-74, 40, B + 48], [-102, 56, B + 86]], high = [[-98, 141, B], [-74, 139, B + 48], [-102, 124, B + 86]], tip = [-150, 98, B + 78];
  const tris = [[low[0], low[1], high[1]], [low[0], high[1], high[0]], [low[1], low[2], high[2]], [low[1], high[2], high[1]], [low[2], tip, high[2]]];
  const along = (p) => [low, high].reduce((s, l) => (l.includes(p) ? l.indexOf(p) / 3 : s), 1);
  for (const side of [1, -1]) for (const t of tris) {     // 1 is the bare back of the sheet, -1 the enamel
    let g = normalOf(...tris[0]); const lead = Math.sign(g[0]) * side; g = normalOf(...t).map((v) => v * lead);
    flap.tri(...t.map((p) => ({ p: p.map((v, i) => v + g[i] * 0.6), n: g, t: side > 0 ? tileUV("bare", along(p), 1 - (p[1] - 34) / 107) : shellUV(800 - along(p) * 130, p[1], 1) })));
  }
  return [inside, flap];
}

// ---------- The same damage from the shared sheet: nothing repainted ----------
const onSheet = (name, s, t) => { const { u0, u1, v0, v1 } = uvOf(name); return [u0 + (u1 - u0) * s, v1 - (v1 - v0) * t]; };   // s across, t down
const solid = (name, s, t) => onSheet(name, 0.03 + s * 0.94, 0.03 + t * 0.94);      // the see-through gutter round a patch bleeds into its edge
const V = (a) => new THREE.Vector3(...a), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// A finished part back as flat polygons, so a face cut in two is clipped once, not twice
function facesOf(part) {
  const at = (i) => ({ p: part.p.slice(i * 3, i * 3 + 3).map((v) => v * 1000), n: part.n.slice(i * 3, i * 3 + 3), t: part.t.slice(i * 2, i * 2 + 2) }), out = [];
  const same = (a, b) => V(a.p).distanceTo(V(b.p)) < 0.01 && Math.hypot(a.t[0] - b.t[0], a.t[1] - b.t[1]) < 1e-5;
  for (let i = 0; i < part.p.length / 3; i += 3) {
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)], g = normalOf(a.p, b.p, c.p), last = out.at(-1);
    if (last && same(last.c[0], a) && V(last.g).dot(V(g)) > 0.99999) {
      if (same(last.c.at(-1), b)) { last.c.push(c); continue; }
      if (same(last.c[1], c)) { last.c.splice(1, 0, b); continue; }
    }
    out.push({ g, c: [a, b, c] });
  }
  return out;
}
// Keep the side of a polygon where inside(corner) is 0 or more. Returns the rest and the two ends of the cut.
function clip(poly, inside) {
  const out = [], ends = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], da = inside(a), db = inside(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) { const k = da / (da - db), m = { p: mix(a.p, b.p, k), n: mix(a.n, b.n, k), t: mix(a.t, b.t, k) }; out.push(m); ends.push(m); }
  });
  return { out, ends };
}
// Where a corner lies on the shell unrolled from the front: across, and down from the top plate's front edge (above 0 is on the plate)
function unrolled(name, t) {
  const px = t[0] * S, py = (1 - t[1]) * S;
  if (name === "top plate") return [px - T.plate[0] - PLATE.a + LONG / 2, py - T.plate[1] - 2 * PLATE.b];
  const row = py >= ROW.y[1] - 1 ? 1 : 0, u = px - ROW.x + ROW.from[row];
  return [u, ((py - ROW.y[row]) * TALL) / ROW.h];
}
// Lay a patch over the finished toaster, 1 mm off it, folded wherever the toaster folds. [u, d, w, h] is the place, crop trims the patch's faint rim.
function drape(parts, name, [u0, d0, w, h], crop = 0, part = new Part(`damage: ${name}`)) {
  for (const src of parts) for (const f of facesOf(src)) {
    if (f.g[1] < -0.9) continue;
    let poly = f.c.map((q) => ({ ...q, t: unrolled(src.name, q.t) }));
    if (Math.max(...poly.map((q) => q.t[0])) > 760) for (const q of poly) q.t[0] -= 2 * HALF;     // the corner left of the front
    for (const edge of [(q) => q.t[0] - u0, (q) => u0 + w - q.t[0], (q) => q.t[1] - d0, (q) => d0 + h - q.t[1]]) if (poly.length) poly = clip(poly, edge).out;
    if (poly.length > 2) part.fan(poly.map((q) => ({ p: q.p.map((v, i) => v + q.n[i]), n: q.n, t: onSheet(name, crop + ((q.t[0] - u0) / w) * (1 - 2 * crop), crop + ((q.t[1] - d0) / h) * (1 - 2 * crop)) })));
  }
  return part;
}
// A ragged edge: the torn metal's teeth stand past a cut, its rusty lip lies over the sheet. line is a list of { p, n }, n off the
// surface; into(point) points across the cut. One strip, 2 triangles to a piece.
function teeth(part, line, into, closed) {
  const n = line.length, up = line.map((q) => { const d = V(into(q.p)); return d.addScaledVector(V(q.n), -d.dot(V(q.n))).normalize(); });
  let at = 0.13;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const k = (i + 1) % n, len = Math.min(1, V(line[i].p).distanceTo(V(line[k].p)) / 110); if (at + len > 1) at = 1 - len;
    const c = (j, s, out, t) => ({ p: line[j].p.map((v, q) => v + up[j].getComponent(q) * out + line[j].n[q]), n: line[j].n, t: onSheet("torn metal", s, t) });
    part.quad(c(i, at, -4, 0.38), c(k, at + len, -4, 0.38), c(k, at + len, 20, 0.16), c(i, at, 20, 0.16));
    at = (at + len + 0.21) % 0.9;
  }
}
// cut: one slanting plane takes the top left end off for real. A dark hollow closes it, teeth hide the straight edge.
function tornOff(parts) {
  const N = V([-0.62, 0.77, 0.13]).normalize(), O = [-95, 140, 0], off = (p) => V(p).sub(V(O)).dot(N), segs = [];
  const left = parts.map((src) => {
    const part = new Part(src.name);
    for (const f of facesOf(src)) {
      const { out, ends } = clip(f.c, (q) => -off(q.p));
      if (ends.length !== 2 || V(ends[0].p).distanceTo(V(ends[1].p)) < 55) { if (ends.length === 2) segs.push(ends.map((q) => ({ p: q.p, n: f.g }))); if (out.length > 2) part.fan(out); continue; }
      // a long straight edge would look sawn: one more corner takes a bite inward, and the face is cut up afresh round it
      const [a, b] = ends, into = N.clone().addScaledVector(V(f.g), -N.dot(V(f.g))).normalize().multiplyScalar(-19), k = src.name === "body" ? 0.62 : 0.4, p = V(mix(a.p, b.p, k)).add(into);
      const e1 = V(f.g).cross(into).normalize(), e2 = V(f.g).cross(e1), flat = (q) => new THREE.Vector2(V(q).dot(e1), V(q).dot(e2)), o = f.c[0], [m, w] = [f.c[1], f.c.at(-1)];
      const d1 = V(m.p).sub(V(o.p)), d2 = V(w.p).sub(V(o.p)), dp = p.clone().sub(V(o.p)), det = d1.dot(d1) * d2.dot(d2) - d1.dot(d2) ** 2, i1 = (dp.dot(d1) * d2.dot(d2) - dp.dot(d2) * d1.dot(d2)) / det, i2 = (dp.dot(d2) * d1.dot(d1) - dp.dot(d1) * d1.dot(d2)) / det;
      const dip = { p: p.toArray(), n: mix(a.n, b.n, k), t: o.t.map((v, i) => v + (m.t[i] - v) * i1 + (w.t[i] - v) * i2) }, ia = out.indexOf(a), ib = out.indexOf(b);
      const all = [...out]; all.splice(Math.abs(ia - ib) === 1 ? Math.max(ia, ib) : all.length, 0, dip);
      for (const t of THREE.ShapeUtils.triangulateShape(all.map((q) => flat(q.p)), [])) part.tri(...t.map((i) => all[i]));
      segs.push([{ p: a.p, n: f.g }, { p: dip.p, n: f.g }], [{ p: dip.p, n: f.g }, { p: b.p, n: f.g }]);
    }
    return part;
  });
  const loop = [segs.pop()]; let end = loop[0][1];      // walk the cut round the toaster
  while (segs.length) { const i = segs.findIndex((s) => s.some((q) => V(q.p).distanceTo(V(end.p)) < 0.05)); if (i < 0) break; const [s] = segs.splice(i, 1); const seg = V(s[0].p).distanceTo(V(end.p)) < 0.05 ? s : [s[1], s[0]]; loop.push(seg); end = seg[1]; }
  const line = loop.map((s, i) => ({ p: s[0].p, n: V(s[0].n).add(V(loop.at(i - 1)[0].n)).normalize().toArray() })), more = new Part("damage: torn metal"), deep = [-92, 48, 0];
  line.forEach((q, i) => { const w = line[(i + 1) % line.length], g = normalOf(q.p, w.p, deep), n = V(g).dot(N) < 0 ? g.map((v) => -v) : g, a = i / line.length, b = (i + 1) / line.length; more.tri({ p: q.p, n, t: solid("hollow", a, 0) }, { p: w.p, n, t: solid("hollow", b, 0) }, { p: deep, n, t: solid("hollow", (a + b) / 2, 1) }); });
  teeth(more, line, () => N.toArray(), true);
  return [left, more];
}
// open: a real hole of 6 corners in the front, a pocket behind it, teeth round it, and the peeled sheet.
// The heater sheet borrows the wires of the slots' own walls; the sheet's outside borrows the enamel of the left end.
const GAP = [[-98, 141], [-14, 144], [90, 102], [60, 62], [-22, 37], [-98, 34]];
function tornOpen(parts) {
  const more = new Part("damage: bare metal"), front = [0, 0, 1];
  const left = parts.map((src) => {
    if (src.name !== "body") return src;
    const part = new Part("body");
    for (const f of facesOf(src)) {
      if (f.g[2] < 0.999) { part.fan(f.c); continue; }
      const all = f.c.map((q) => [q.p[0], q.p[1]]).concat(GAP), pts = all.map((q, i) => ({ p: [q[0], q[1], B], n: f.c[i]?.n || front, t: shellUV(q[0] + LONG / 2, q[1], 0) }));
      for (const t of THREE.ShapeUtils.triangulateShape(f.c.map((q) => new THREE.Vector2(q.p[0], q.p[1])), [GAP.map((q) => new THREE.Vector2(...q))])) part.tri(...t.map((i) => pts[i]));
    }
    const z = 41, wire = (x, y, s, r) => ({ p: [x, y, z], n: [0, 0.3, 1], t: tileUV("well", s, r) });
    part.quad(wire(-112, 27, 0, 0.62), wire(104, 27, 1, 0.62), wire(104, 152, 1, 0), wire(-112, 152, 0, 0));
    for (const t of FLAP) { const g = faceOut(t, -1); part.tri(...t.map((p) => ({ p: p.map((v, i) => v - lean(p)[i]), n: g, t: shellUV(800 - along(p) * 130, p[1], 1) }))); }
    return part;
  });
  const [x0, x1, y0, y1, z0, z1] = [-112, 104, 27, 152, 41, B - 1], side = (pts, n, name) => more.fan(pts.map((p, i) => ({ p, n, t: solid(name, ...[[0, 1], [1, 1], [1, 0], [0, 0]][i]) })));
  side([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, 1, 0], "bare metal");
  side([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, -1, 0], "hollow");
  side([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [1, 0, 0], "hollow");
  side([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [-1, 0, 0], "hollow");
  for (const t of FLAP) { const g = faceOut(t, 1); more.tri(...t.map((p) => ({ p: p.map((v, i) => v + lean(p)[i]), n: g, t: solid("bare metal", along(p), 1 - (p[1] - 34) / 107) }))); }
  teeth(more, GAP.map((q) => ({ p: [...q, B], n: front })), (p) => [-4 - p[0], 90 - p[1], 0], false);
  return [left, more];
}
// Corner colours: a grey for every corner, multiplied into the toaster's own texture
function tint(part, shade) { part.c = []; for (let i = 0; i < part.p.length; i += 3) { const k = shade(...part.p.slice(i, i + 3).map((v) => v * 1000)); part.c.push(k, k, k); } return part; }
function sharedDamage(kind, parts) {
  if (kind === "paint") return { parts, blend: [drape(parts, "scorch", [LONG / 2 - 10 - 104, -88, 208, 226], 0.12)] };
  if (kind === "bent") {
    const [L, R] = [-70, 0]; for (const p of parts) { p.warp = crush; p.bend(); }
    for (const p of parts) tint(p, (x, y) => (x > R || y < 40 ? 1 : x > L ? 0.9 : y < 122 ? 0.5 : 0.8));
    return { parts, tinted: true };
  }
  if (kind === "missing") {
    const e = LONG + ARC + SHORT / 2, y = LEVER.y, stub = new Part("damage: snapped"), c = (x, h, z, s, t) => ({ p: [x, h, z], n: [0.2, 1, 0], t: onSheet("snapped", s, t) });
    stub.quad(c(A - 2, y - 3, 8, 0.2, 0.6), c(A - 2, y - 3, -8, 0.55, 0.6), c(A + 17, y + 2, -10, 0.55, 0.13), c(A + 17, y + 2, 10, 0.2, 0.13));
    return { parts, cut: [stub], blend: [drape(parts, "scratch", [e - 38, Y(y) - 20, 66, 44], 0.05)] };
  }
  const [left, more] = kind === "cut" ? tornOff(parts) : tornOpen(parts);
  return { parts: left, cut: [more] };
}

// ---------- Paint ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d"); }
const rm = (rough, metal = 0) => `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
const BLACK = "#1f1c1b", GREEN = "#358d84", STEEL = "#c9cdca";
const Y = (y) => TALL - y;          // height on the wall to a place down the unrolled shell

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

function cleanShell() {
  const w = Math.ceil(2 * HALF), o = { c: canvas(w, 204), m: canvas(w, 204) }, g = o.c;
  rect(o, 0, 0, w, 204, GREEN, rm(0.34));
  let s = g.createLinearGradient(0, 0, 0, 204); s.addColorStop(0, "rgba(190,240,228,.16)"); s.addColorStop(0.28, "rgba(190,240,228,0)"); s.addColorStop(0.7, "rgba(6,50,50,0)"); s.addColorStop(0.9, "rgba(6,50,50,.3)");
  g.fillStyle = s; g.fillRect(0, 0, w, 204);
  rect(o, 0, 0, w, 3, "#1c4f4b", rm(0.6));                                              // shadow line under the steel top
  for (const y of [72, 82, 92]) for (const [a, b] of [[-6, LONG + 6], [HALF - 6, HALF + LONG + 6]]) { rect(o, a, Y(y), b - a, 2.4, "#1f6a64"); rect(o, a, Y(y) + 2.4, b - a, 1.4, "#8fd3c9"); }
  rect(o, 0, Y(FOOT), w, FOOT + 1, BLACK, rm(0.55)); rect(o, 0, Y(FOOT) - 2, w, 2, "#1c5450"); rect(o, 0, Y(FOOT) + 1, w, 1.6, "#5a5350");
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
function cleanSmall() {
  const o = { c: canvas(S, S), m: canvas(S, S) }, g = o.c, r = rng(5);
  rect(o, 0, 0, S, S, BLACK, rm(0.55));
  // steel top with the two slots: black inside, a lit lip, the guard wires across
  const [px, py, pw, ph] = T.plate;
  rect(o, px - 1, py - 2, pw + 3, ph + 3, STEEL, rm(0.36, 0.55));
  for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.16)" : "rgba(80,92,96,.12)"; g.fillRect(px, py + r() * ph, pw, 0.8); }
  g.strokeStyle = "#8b9294"; g.lineWidth = 2; g.strokeRect(px + 1.5, py + 1.5, pw - 3, ph - 3);
  for (const e of [-1, 1]) {
    const x = px + PLATE.a - SLOT.a, y = py + PLATE.b + e * SLOT.z - SLOT.b, w = 2 * SLOT.a, h = 2 * SLOT.b;
    rect(o, x - 3, y - 3, w + 6, h + 6, "#eef0ec", rm(0.3, 0.55)); rect(o, x - 1, y - 1, w + 2, h + 2, "#6f7473");
    rect(o, x, y, w, h, "#0b0908", rm(0.95));
    const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, "#5a4638"); s.addColorStop(0.38, "#0b0908"); s.addColorStop(0.75, "#0b0908"); s.addColorStop(1, "#33271f"); g.fillStyle = s; g.fillRect(x, y, w, h);
    g.fillStyle = "#6d625a"; for (let i = 1; i < 8; i++) g.fillRect(x + (w * i) / 8 - 0.8, y, 1.5, h * 0.42);
  }
  // the slots' walls when they are shape
  let [x, y, w, h] = T.well; let s = g.createLinearGradient(0, y, 0, y + h);
  s.addColorStop(0, "#4a392d"); s.addColorStop(0.32, "#1a1310"); s.addColorStop(0.7, "#0b0908"); rect(o, x, y, w, h, "#0b0908", rm(0.95)); g.fillStyle = s; g.fillRect(x, y, w, h);
  g.fillStyle = "#5b5049"; for (let i = 1; i < 8; i++) g.fillRect(x + (w * i) / 8 - 0.7, y + 2, 1.4, h * 0.6);
  rect(o, ...T.floor, "#0b0908", rm(0.95));
  // toast: gold face, brown crust
  [x, y, w, h] = T.toast; rect(o, x - 1, y - 1, w + 2, h + 2, "#7b4522", rm(0.95)); fill(o, "#cf9148", null, (k) => k.roundRect(x + 6, y + 6, w - 12, h + 10, 16)); fill(o, "#dda45c", null, (k) => k.roundRect(x + 15, y + 15, w - 30, h, 14));
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.6 ? "rgba(122,66,28,.4)" : "rgba(255,222,160,.45)"; g.fillRect(x + 8 + r() * (w - 16), y + 8 + r() * (h - 8), 1 + r() * 2, 1 + r()); } g.restore();
  rect(o, T.crust[0] - 1, T.crust[1] - 1, T.crust[2] + 2, T.crust[3] + 2, "#7b4522", rm(0.95)); rect(o, T.crust[0], T.crust[1] + 4, T.crust[2], 6, "#94582c");
  // bakelite, rubber, copper
  [x, y, w, h] = T.dial; rect(o, x - 1, y - 1, w + 2, h + 2, "#2a2625", rm(0.5)); drawDial(o, x + w / 2, y + h / 2, w * 0.475, false);
  [x, y, w, h] = T.lever; rect(o, x, y, w, h, "#2c2826", rm(0.45)); rect(o, x, y, w, 4, "#6a625d"); rect(o, x, y, 2.5, h, "#4a4441"); rect(o, x + w - 2.5, y, 2.5, h, "#4a4441"); rect(o, x, y + h - 3, w, 3, "#151312");
  rect(o, ...T.cord, "#2b2827", rm(0.8)); rect(o, ...T.copper, "#c8743a", rm(0.45, 0.4)); rect(o, ...T.black, BLACK, rm(0.7));
  return o;
}

// Wear, on its own: heavy in a few places, over the clean paint
function chip(o, x, y, w, h, seed, rust = 1) {
  const r = rng(seed), n = 15, edge = [];
  for (let i = 0; i < n; i++) edge.push(0.62 + r() * 0.5);
  const shape = (k, dx = 0, dy = 0) => (g) => edge.forEach((e, i) => { const f = (i / n) * 6.283; g.lineTo(x + dx + Math.cos(f) * w * e * k, y + dy + Math.sin(f) * h * e * k); });
  fill(o, "#86c4ba", null, shape(1.04, 0.4, 0.8)); fill(o, "#3d2317", rm(0.9), shape(1)); fill(o, "#87421f", null, shape(0.88, 0.5, 0.9));
  for (let i = 0; i < 44 * rust; i++) { const f = r() * 6.283, d = Math.sqrt(r()) * 0.62; fill(o, ["#a9531f", "#96481d", "#5d2d17", "#c06a30"][Math.floor(r() * 4)], null, (g) => g.ellipse(x + Math.cos(f) * w * d, y + Math.sin(f) * h * d, 0.8 + r() * w * 0.08, 0.6 + r() * h * 0.09, r() * 3, 0, 7)); }
}
function wearShell(o) {
  const g = o.c, r = rng(21), foot = Y(FOOT);
  // chips stop at the top of the foot, which is a separate black part
  for (const k of [o.c, o.m]) { k.save(); k.beginPath(); k.rect(0, 0, 2 * HALF + 2, foot - 1); k.clip(); }
  // the bad corner: front right, rust climbing from the foot
  const s = g.createRadialGradient(LONG + 22, foot, 6, LONG + 22, foot, 74); s.addColorStop(0, "rgba(140,66,26,.75)"); s.addColorStop(0.55, "rgba(140,66,26,.28)"); s.addColorStop(1, "rgba(140,66,26,0)"); g.fillStyle = s; g.fillRect(LONG - 60, foot - 70, 165, 70);
  chip(o, LONG + 14, foot - 15, 40, 22, 3, 3); chip(o, LONG - 28, foot - 6, 17, 8, 8); chip(o, LONG + 44, foot - 30, 9, 11, 12); chip(o, LONG - 4, foot - 45, 8, 6, 14);
  chip(o, 14, 32, 25, 13, 31, 2); chip(o, 48, 26, 7, 4, 32);                               // the knock on the front left shoulder
  chip(o, HALF + 26, foot - 4, 24, 9, 41); chip(o, HALF + 150, 24, 8, 5, 43);              // the back: one chip low, one high
  for (const k of [o.c, o.m]) k.restore();
  for (const [u, l] of [[LONG + 6, 13], [LONG + 20, 18], [LONG - 20, 10]]) { const k = g.createLinearGradient(0, foot, 0, foot + l); k.addColorStop(0, "rgba(150,76,34,.8)"); k.addColorStop(1, "rgba(150,76,34,0)"); g.fillStyle = k; g.fillRect(u, foot, 7, l); }
  // one drip from the slots, down the front
  for (const [u, l, w] of [[151, 74, 5], [158, 46, 3]]) { const k = g.createLinearGradient(0, 2, 0, l); k.addColorStop(0, "rgba(92,52,24,.8)"); k.addColorStop(1, "rgba(92,52,24,.1)"); g.fillStyle = k; g.beginPath(); g.roundRect(u, 2, w, l, 2.5); g.fill(); }
  g.lineCap = "round";
  for (let i = 0; i < 9; i++) { const u = 40 + r() * 130, y = Y(120) + r() * 24; g.strokeStyle = "rgba(214,240,232,.55)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(u, y); g.lineTo(u + 8 + r() * 18, y + r() * 7 - 2); g.stroke(); }
  rect(o, 0, Y(5), 2 * HALF, 6, "rgba(120,100,78,.35)");                                  // dust on the foot
}
function wearSmall(o) {
  const g = o.c, r = rng(9), [px, py, pw, ph] = T.plate;
  g.save(); g.beginPath(); g.rect(px - 1, py - 2, pw + 3, ph + 3); g.clip();
  // heat stain round the right half of the front slot, then rust at one corner of the plate. Slots stay black.
  const slotTop = (e) => [px + PLATE.a - SLOT.a, py + PLATE.b + e * SLOT.z - SLOT.b, 2 * SLOT.a, 2 * SLOT.b];
  const hole = new Path2D(); hole.rect(px - 1, py - 2, pw + 3, ph + 3); for (const e of [-1, 1]) hole.rect(...slotTop(e)); g.clip(hole, "evenodd");
  const cx = px + PLATE.a + 40, cy = py + PLATE.b + 18, s = g.createRadialGradient(cx, cy, 10, cx, cy, 78);
  s.addColorStop(0, "rgba(94,54,26,.85)"); s.addColorStop(0.45, "rgba(150,96,44,.5)"); s.addColorStop(0.75, "rgba(110,120,150,.22)"); s.addColorStop(1, "rgba(110,120,150,0)"); g.fillStyle = s; g.fillRect(px, py - 2, pw + 4, ph + 4);
  for (let i = 0; i < 34; i++) { g.fillStyle = r() < 0.5 ? "#6b3319" : "#b4561f"; const d = r() * r() * 34; g.beginPath(); g.ellipse(px + pw - 4 - d, py + ph - 3 - r() * 20 * (1 - d / 40), 1 + r() * 3, 1 + r() * 1.6, r() * 3, 0, 7); g.fill(); }
  g.restore();
  // char on the toast's top edge
  const [x, y, w, h] = T.toast; let k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, "rgba(28,16,10,.95)"); k.addColorStop(0.28, "rgba(48,26,14,.7)"); k.addColorStop(0.62, "rgba(70,36,16,0)"); g.fillStyle = k; g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = "rgba(30,17,10,.7)"; g.fillRect(T.crust[0] + 20, T.crust[1] - 1, 100, T.crust[3] + 2);
  // rubbed edge on the lever
  g.fillStyle = "rgba(190,170,145,.5)"; g.fillRect(T.lever[0] + 14, T.lever[1], 32, 3);
}

// Damage has its own pass, after wear. The shell first, unrolled; then what goes on the finished sheet, holes included.
function hurtShell(o, kind) {
  const g = o.c, r = rng(77), e = LONG + ARC + SHORT / 2;
  if (kind === "paint") {     // fire came out of the front slot, over the shoulder and down the front
    const burn = (k, col, soft) => { g.save(); g.filter = `blur(${soft}px)`; g.fillStyle = col; for (const [u, d, w, h] of [[104, 8, 84, 66], [92, 58, 46, 52], [128, 44, 40, 48], [58, 30, 36, 40]]) { g.beginPath(); g.ellipse(u, d, w + k, h + k, 0, 0, 7); g.fill(); } g.restore(); };
    burn(12, "rgba(122,80,34,.8)", 6); burn(0, "rgba(38,25,17,.9)", 4); burn(-14, "#14100e", 5);
    o.m.save(); o.m.filter = "blur(6px)"; fill(o, null, rm(0.95), (p) => p.ellipse(100, 24, 84, 82, 0, 0, 7)); o.m.restore();
    for (let i = 0; i < 34; i++) { const f = 0.15 + r() * 2.85, k = 0.72 + r() * 0.34, w = 1.4 + r() * 3.2, u = 100 + Math.cos(f) * 82 * k, d = 12 + Math.sin(f) * 92 * k;    // enamel blistered round the edge
      fill(o, "#120d0b", null, (p) => p.ellipse(u + 0.8, d + 1, w + 0.8, w * 0.8 + 0.6, 0, 0, 7)); fill(o, ["#4a3626", "#5c4129", "#3a322d"][Math.floor(r() * 3)], rm(0.7), (p) => p.ellipse(u, d, w, w * 0.8, 0, 0, 7)); }
  }
  if (kind === "bent") {      // creases fan out from the crushed corner, light on one side and dark on the other
    for (const [a, b, c, d] of [[10, 60, 74, 34], [4, 84, 92, 78], [-6, 98, 58, 132], [-30, 92, -58, 128], [-44, 66, -92, 74]]) for (const at of [0, 2 * HALF]) for (const [off, col, w] of [[0, "rgba(6,40,38,.75)", 4.5], [3, "rgba(196,240,230,.6)", 2]]) {
      g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(a + at, b + off); g.quadraticCurveTo((a + c) / 2 + at, (b + d) / 2 + off + 7, c + at, d + off); g.stroke(); }
  }
  if (kind === "missing") {   // the lever snapped off: a bright stub in its track and gouges beside it
    const y = Y(LEVER.y); fill(o, "#0d0c0c", rm(0.9), (p) => p.rect(e - 8, y - 9, 16, 17));
    fill(o, "#c4c6c0", rm(0.4, 0.5), (p) => { for (const [a, b] of [[-5, 4], [-5, -3], [-1, -5], [1, -2], [5, -4], [4, 5]]) p.lineTo(e + a, y + b); });
    for (const [a, b, c, d] of [[9, -8, 26, -19], [9, 4, 29, 11], [-9, 6, -22, 17]]) fill(o, "#a9b0ab", rm(0.5, 0.4), (p) => { p.moveTo(e + a, y + b - 2); p.lineTo(e + c, y + d); p.lineTo(e + a, y + b + 3); });
  }
}
function hurtSheet(o, kind) {
  const g = o.c, r = rng(31), [px, py] = T.plate, X = (x) => px + x + PLATE.a, Z = (z) => py + z + PLATE.b;
  if (kind === "paint") {     // soot round the front slot
    g.save(); g.beginPath(); g.rect(px - 1, py - 2, 2 * PLATE.a + 3, 2 * PLATE.b + 3); g.clip(); g.filter = "blur(6px)"; g.fillStyle = "rgba(22,17,14,.93)"; g.beginPath(); g.ellipse(X(-4), Z(34), 88, 34, 0, 0, 7); g.fill(); g.restore();
    fill(o, null, rm(0.95), (p) => p.ellipse(X(-4), Z(34), 84, 30, 0, 0, 7));
  }
  if (kind === "cut" || kind === "open") {
    // what is inside: a pale mica sheet with the heating wire wound across it, a tray of crumbs, bare sheet steel. The mica patch lies on its side.
    let [x, y, w, h] = T.mica; rect(o, x - 1, y - 1, w + 2, h + 2, "#b39c78", rm(0.85));
    for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.6 ? "rgba(74,44,24,.3)" : "rgba(230,214,180,.35)"; g.beginPath(); g.ellipse(x + r() * w, y + r() * h, 3 + r() * 11, 3 + r() * 16, 0, 0, 7); g.fill(); }
    g.strokeStyle = "#2a1a12"; g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i < 13; i++) { const v = y + 14 + (i * (h - 28)) / 12; g.lineTo(x + (i % 2 ? w - 13 : 9), v); g.lineTo(x + (i % 2 ? 9 : w - 13), v + 3); } g.stroke();
    rect(o, x, y, 5, h, "#6f706b"); for (const v of [y, y + h / 2 - 3, y + h - 7]) rect(o, x, v, w, 7, "#6f706b", rm(0.5, 0.3));
    [x, y, w, h] = T.crumbs; rect(o, x - 1, y - 1, w + 2, h + 2, "#4a4642", rm(0.7)); for (let i = 0; i < 120; i++) { g.fillStyle = ["#a86f35", "#6b3f1d", "#2b1a10", "#c98f4d"][Math.floor(r() * 4)]; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 2); }
    [x, y, w, h] = T.bare; const s = g.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, "#77797a"); s.addColorStop(0.42, "#b4b7b4"); s.addColorStop(0.55, "#6c6e6f"); s.addColorStop(1, "#a7aaa7"); rect(o, x - 1, y - 1, w + 2, h + 2, "#8d908f", rm(0.5, 0.35)); g.fillStyle = s; g.fillRect(x, y, w, h);
    for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(140,72,32,.5)"; g.beginPath(); g.ellipse(x + r() * w, y + r() * h, 2 + r() * 6, 1 + r() * 2, 0, 0, 7); g.fill(); }
    // the hole: a bright torn edge first, then everything inside it goes
    const hole = (pts, to, clip) => { g.save(); g.beginPath(); g.rect(...clip); g.clip(); g.beginPath(); for (const p of pts) g.lineTo(...to(p)); g.closePath(); g.lineJoin = "miter"; g.strokeStyle = "#3b2418"; g.lineWidth = 7.5; g.stroke(); g.strokeStyle = "#a3a7a2"; g.lineWidth = 4; g.stroke(); g.globalCompositeOperation = "destination-out"; g.fill(); g.restore(); };
    const pts = kind === "cut" ? BITE.shell : TEAR.map(([a, b]) => [a + LONG / 2, Y(b)]);
    for (const row of [0, 1]) for (const shift of [-2 * HALF, 0, 2 * HALF]) hole(pts, ([u, d]) => [u + shift + ROW.x - ROW.from[row], ROW.y[row] + (d * ROW.h) / TALL], [0, ROW.y[row] - 2, ROW.w + 6, ROW.h + 3]);
    if (kind === "cut") hole(BITE.plate.concat([[-130, -60], [-130, 60]]), ([a, b]) => [X(a), Z(b)], [0, py - 1.5, 2 * PLATE.a + 4, S]);
  }
}

const made = new Map();
function material(clean, kind) {
  const key = `${clean} ${kind || ""}`;
  if (made.has(key)) return made.get(key);
  const wrap = cleanShell(), all = cleanSmall();
  if (!clean) { wearShell(wrap); wearSmall(all); }
  if (kind) hurtShell(wrap, kind);
  for (const k of ["c", "m"]) for (const row of [1, 0]) for (const grow of [2, 0]) for (const shift of [-2 * HALF, 0, 2 * HALF]) {   // unrolled shell into two rows, with a little spill all round
    const g = all[k], x = ROW.x - ROW.from[row] + shift, y = ROW.y[row];
    g.save(); g.beginPath(); g.rect(0, Math.max(0, y - grow), ROW.w + 4, ROW.h + 2 * grow); g.clip(); g.drawImage(wrap[k].canvas, x, y - grow, 2 * HALF + 1, ROW.h + 2 * grow); g.restore();
  }
  if (kind) hurtSheet(all, kind);
  const map = new THREE.CanvasTexture(all.c.canvas), rough = new THREE.CanvasTexture(all.m.canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = rough.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughnessMap: rough, metalnessMap: rough, roughness: 1, metalness: 1 }); mat.name = "toaster";
  if (kind === "cut" || kind === "open") { mat.alphaTest = 0.5; mat.side = THREE.DoubleSide; }   // sheet steel: the hole is cut out, and its walls are drawn from both faces
  made.set(key, mat);
  return mat;
}

// The toaster's own material and textures, with corner colours switched on
const tints = new Map();
function tinted(own) { if (!tints.has(own)) { const m = own.clone(); m.vertexColors = true; m.name = "toaster, corner colours"; tints.set(own, m); } return tints.get(own); }

export default function make(step = "lowest", opts = {}) {
  const look = { ...STEPS[step], ...(opts.slots ? { slots: opts.slots } : {}), ...(opts.shoulder ? { shoulder: opts.shoulder } : {}) }, group = new THREE.Group();
  const kind = opts.damage, parts = look.box ? [box()] : [shell(look), ...top(look)];
  if (kind !== "missing" && opts.far !== "box") parts.push(lever(look));
  if (kind && opts.shared) {
    const d = sharedDamage(kind, parts), own = material(!!opts.clean), mat = d.tinted ? tinted(own) : own;
    for (const p of d.parts) group.add(p.mesh(mat));
    for (const way of ["cut", "blend"]) for (const p of d[way] || []) group.add(p.mesh(sheetMaterial(way)));
    group.name = `toaster, ${step}, ${kind}, shared`;
    return group;
  }
  if (kind === "bent") for (const p of parts) { p.warp = crush; p.bend(); }
  if (kind === "cut") {     // the cut-away sheet's own edges sample 3 px further in, or a solid neighbour in the texture leaves a hairline
    for (const p of parts) for (let i = 1; i < p.t.length; i += 2) { const py = (1 - p.t[i]) * S; if ([ROW.y[0], ROW.y[1], T.plate[1]].some((e) => Math.abs(py - e) < 0.6)) p.t[i] = 1 - (py + 3) / S; }
    parts.push(cage());
  }
  if (kind === "open") parts.push(...peeled());
  if (look.dial) parts.push(dial(look));
  if (look.toast) parts.push(toast(look));
  if (look.cord) parts.push(cord());
  const mat = material(!!opts.clean, kind);
  for (const p of parts) group.add(p.mesh(mat));
  group.name = `toaster, ${step}`;
  return group;
}
