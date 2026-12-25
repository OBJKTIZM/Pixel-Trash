import * as THREE from "three";

// A 24 mm combination wrench. Everything is laid out in millimetres in plan:
// x runs along the tool (ring at -x, open jaw at +x), v is "up" on the drawing
// (world -z), y is thickness. It is turned and settled at the very end.

const SIZE = 512;
const PX = 2.0;                 // texels per mm
const XMIN = -128;
const TOP_V = 35;               // v at the top row of a face panel
const TOP_Y = 0, BOT_Y = 144;   // panel rows on the canvas
const WALL_Y = 292, WALL_ROW = 30, WALL_H = 24;

const HEAD_X = 98, TILT = THREE.MathUtils.degToRad(15);
const RING_X = -106, RING_R = 19;
const BEVEL = 1.1;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// ---------- plan outline ----------

const head = (a, b) => [HEAD_X + a * Math.cos(TILT) - b * Math.sin(TILT), a * Math.sin(TILT) + b * Math.cos(TILT)];
const onHead = (deg) => head(27 * Math.cos(deg * Math.PI / 180), 27 * Math.sin(deg * Math.PI / 180));
const ringLift = (x) => 4.2 * clamp((64 - x) / 153);   // the ring sits a little high, the shank straight up to it

function outline() {
  const pts = [];
  const add = ([x, v], half, kind) => pts.push({ x, v, half, kind, lift: ringLift(x) });
  for (let i = 0; i <= 15; i++) {
    const a = (30 + 20 * i) * Math.PI / 180;
    add([RING_X + RING_R * Math.cos(a), RING_R * Math.sin(a)], 4.5, i < 15 ? "ring" : "shank");
  }
  add([-14, -7.7], 3.9, "shank");
  add([65, -10.2], 4.2, "shank");                       // lower neck
  for (const d of [-140, -112, -86, -60, -36]) add(onHead(d), 4.5, "head");
  add(head(24.2, -12), 4.5, "jaw");                     // whole tip
  add(head(0, -12), 4.5, "jaw");
  add(head(-6.5, -6.5), 4.5, "jaw");
  pts[pts.length - 1].sharp = true;                     // too deep in the throat to show a bevel
  add(head(-6.5, 6.5), 4.5, "jaw");
  pts[pts.length - 1].sharp = true;
  add(head(0, 12), 4.5, "jaw");
  add(head(14, 12), 4.5, "break");                      // the other tip, chipped off on a slant
  pts[pts.length - 1].sharp = true;                     // a break has no bevel
  add(onHead(49), 4.5, "head");
  pts[pts.length - 1].sharp = true;
  for (const d of [72, 95, 118, 140]) add(onHead(d), 4.5, "head");
  add([64, 10.2], 4.2, "shank");                        // upper neck
  add([-14, 7.7], 3.9, "shank");
  return pts;
}

// 12-point socket, 24 across the flats (the notches drawn a touch deep so they read)
function hole(n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n;
    const r = n === 24 && i % 2 ? 11.9 : 14.0;
    pts.push({ x: RING_X + r * Math.cos(a), v: r * Math.sin(a), half: 4.5, lift: ringLift(RING_X) });
  }
  return pts;
}

// ---------- paint ----------

function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const l = (dz) => mix(
    mix(hash(xi, yi, zi + dz), hash(xi + 1, yi, zi + dz), u),
    mix(hash(xi, yi + 1, zi + dz), hash(xi + 1, yi + 1, zi + dz), u), v);
  return mix(l(0), l(1), w);
}
const fbm = (x, y, z) => (noise(x, y, z) * 4 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 2 + noise(x * 4.3, y * 4.3 + 3, z * 4.3)) / 7;

function segDist(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
const lineDist = (px, py, line) => {
  let d = 1e9;
  for (let i = 1; i < line.length; i++) d = Math.min(d, segDist(px, py, line[i - 1], line[i]));
  return d;
};

const JAW_LINE = [head(23, -12), head(0, -12), head(-6.5, -6.5), head(-6.5, 6.5), head(0, 12), head(13, 12)];
const BREAK_LINE = [head(14, 12), onHead(49)];

// the recess along the shank: distance inside its edge, in mm (negative outside)
const REC_A = -80, REC_B = 60;
function recess(x, v) {
  const half = x > -12 ? mix(4.6, 6.6, clamp((x + 12) / 72)) : mix(4.6, 5.3, clamp((-12 - x) / 68));
  const cx = clamp(x, REC_A + 5, REC_B - 6);
  const end = Math.abs(x - cx);
  return half - Math.hypot(end * (x > cx ? half / 6 : half / 5), v);
}

// the stamped 24
const DIGITS = [
  [[0.3, 6.5], [1.3, 8.1], [3.5, 8.3], [4.8, 6.9], [4.5, 5.2], [0.3, 0.2], [5.0, 0.2]],
  [[11.3, 0.0], [11.3, 8.4], [7.4, 2.5], [12.6, 2.5]],
];
const STAMP_X = 32, STAMP_V = -4.6, STAMP_S = 1.1;
function stampDist(x, v) {
  if (x < STAMP_X - 3 || x > STAMP_X + 17 || Math.abs(v) > 8) return 9;
  const lx = (x - STAMP_X) / STAMP_S, ly = (v - STAMP_V) / STAMP_S;
  return Math.min(lineDist(lx, ly, DIGITS[0]), lineDist(lx, ly, DIGITS[1])) * STAMP_S;
}

const STEEL = [109, 107, 103];

// colour of the surface at (x, v, y); face = "top" | "bottom" | "wall" | "hole"
function shade(x, v, y, face, kind, tx, ty) {
  let k = 1 + (fbm(x / 26, v / 26, y / 26 + 4) - 0.5) * 0.17      // slow unevenness
        + (noise(x / 0.9, v / 0.9, y / 0.9) - 0.5) * 0.075        // fine grain
        + (hash(tx, ty, 9) - 0.5) * 0.045;
  let c = [STEEL[0] * k, STEEL[1] * k, STEEL[2] * k];
  const flat = face === "top" || face === "bottom";

  // jaw faces rubbed paler and smoother
  if (flat) {
    const rub = 1 - smooth(1.2, 4.6, lineDist(x, v, JAW_LINE) + (fbm(x / 4, v / 4, 1) - 0.5) * 2.4);
    c = c.map((q) => q * (1 + 0.12 * rub));
  } else if (kind === "jaw") {
    c = c.map((q) => q * (1.11 + (noise(x / 0.7, v / 0.7, y * 1.6) - 0.5) * 0.08));
  }

  // the fresh-ish break: a shade paler, grainy, only a thin lip on the faces
  const br = lineDist(x, v, BREAK_LINE);
  if (!flat && kind === "break") {
    const g = 1.12 + (noise(x / 0.8, v / 0.8, y / 0.8) - 0.5) * 0.45;
    c = [c[0] * g, c[1] * g, c[2] * g];
  } else if (flat && br < 1.6) {
    c = c.map((q) => q * (1 + 0.1 * (1 - smooth(0.5, 1.6, br))));
  }

  // recess: its own soft light and shade
  const rec = recess(x, v);
  if (flat && rec > -1.2) {
    const floor = smooth(-0.6, 0.9, rec);
    const wall = (1 - smooth(0.1, 1.7, Math.abs(rec - 0.4)));
    const side = face === "top" ? clamp(v / 4, -1, 1) : 0;       // +1 = back wall
    c = c.map((q) => q * (1 - 0.07 * floor - wall * (0.16 + 0.09 * side)));
  }

  // rust: a film round the ring, and in the recess
  const rag = fbm(x / 7.5, v / 7.5, y / 7.5 + 11) - 0.5;
  const rag2 = fbm(x / 2.6, v / 2.6, y / 2.6 + 23) - 0.5;
  const d = Math.hypot(x - RING_X, v);
  const along = 1 - smooth(-99, -66, x + rag * 34);               // fades up the neck
  const rim = Math.max(smooth(12.6, 18.4, d + rag * 9), 1 - smooth(12.8, 17.4, d - rag * 9));
  let rust = along * clamp(0.64 + 0.36 * rim + rag * 1.1 + rag2 * 0.6);
  if (flat && rec > -3) {
    const reach = 1 - smooth(-22, 46, x + rag * 75);              // thins out toward the head
    const edge = 1 - smooth(0.0, 3.4, rec);
    const inRec = smooth(-2.0, 1.0, rec + rag2 * 4.5 + rag * 2);
    rust = Math.max(rust, inRec * reach * clamp(0.66 + 0.34 * edge + rag * 1.2 + rag2 * 0.9));
  }
  if (rust > 0) {
    const t = fbm(x / 4, v / 4, y / 4 + 41);
    // painted a step under #5f4636 to #6b5140, which is how it then looks under the light
    let rc = [mix(79, 93, smooth(0.25, 0.75, t)), mix(61, 71, smooth(0.25, 0.75, t)), mix(49, 57, smooth(0.25, 0.75, t))];
    const pit = smooth(0.66, 0.82, noise(x / 1.1, v / 1.1, y / 1.1 + 5));
    const rk = 1 - 0.13 * pit + (noise(x / 0.8, v / 0.8, y / 0.8 + 77) - 0.5) * 0.14;
    const a = clamp(smooth(0.05, 1.08, rust) * (0.9 + (noise(x / 1.4, v / 1.4, y / 1.4 + 31) - 0.5) * 0.5), 0, 0.9);
    c = c.map((q, i) => mix(q, rc[i] * rk, a));
  }

  // stamp: dark in the cut, a pale lip on the lower side
  if (face === "top") {
    const s = stampDist(x, v), lip = stampDist(x, v + 0.8);
    const lipA = (1 - smooth(0.6, 1.2, lip)) * smooth(0.5, 1.0, s);
    c = c.map((q) => q * (1 + 0.36 * lipA));
    const cut = 1 - smooth(0.62, 1.12, s);
    c = c.map((q, i) => mix(q, [44, 41, 38][i], cut * 0.92));
  }
  if (face === "hole") c = c.map((q) => q * mix(0.72, 0.95, smooth(-4.5, 4.5, y)));
  return c;
}

// height in mm of the pressed detail, for the normal map
const relief = (x, v, face) => {
  let h = -0.7 * smooth(-0.7, 1.0, recess(x, v));
  if (face === "top") h -= 0.55 * (1 - smooth(0.35, 1.1, stampDist(x, v)));
  return h;
};

function paint(wallRuns) {
  const make = () => { const c = document.createElement("canvas"); c.width = c.height = SIZE; return c; };
  const colour = make(), normal = make();
  const cg = colour.getContext("2d"), ng = normal.getContext("2d");
  const ci = cg.createImageData(SIZE, SIZE), ni = ng.createImageData(SIZE, SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    ci.data.set([STEEL[0], STEEL[1], STEEL[2], 255], i * 4);
    ni.data.set([128, 128, 255, 255], i * 4);
  }
  const put = (img, tx, ty, c) => {
    const o = (ty * SIZE + tx) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2];
  };
  for (const [face, y0] of [["top", TOP_Y], ["bottom", BOT_Y]]) {
    for (let ty = 0; ty < 140; ty++) for (let tx = 0; tx < SIZE; tx++) {
      const x = XMIN + (tx + 0.5) / PX, v = TOP_V - (ty + 0.5) / PX;
      put(ci, tx, y0 + ty, shade(x, v, face === "top" ? 4 : -4, face, null, tx, y0 + ty));
      const e = 0.25;
      const gx = (relief(x + e, v, face) - relief(x - e, v, face)) / (2 * e);
      const gv = (relief(x, v + e, face) - relief(x, v - e, face)) / (2 * e);
      const len = Math.hypot(gx, gv, 1);
      put(ni, tx, y0 + ty, [(-gx / len * 0.5 + 0.5) * 255, (-gv / len * 0.5 + 0.5) * 255, (1 / len * 0.5 + 0.5) * 255]);
    }
  }
  for (const run of wallRuns) {
    const { row, s0, len, a, b, face, kind } = run;
    const from = Math.max(0, Math.floor(s0 * PX) - 1), to = Math.min(SIZE, Math.ceil((s0 + len) * PX) + 1);
    for (let ty = 0; ty < WALL_ROW; ty++) for (let tx = from; tx < to; tx++) {
      const t = clamp(((tx + 0.5) / PX - s0) / len);
      const up = clamp(1 - (ty - 2.5) / WALL_H);                  // 0 bottom edge .. 1 top edge
      const x = mix(a.x, b.x, t), v = mix(a.v, b.v, t);
      const half = mix(a.half, b.half, t);
      const lit = face === "wall" ? 1 - 0.08 * smooth(0.82, 0.92, up) : 1;
      put(ci, tx, WALL_Y + row * WALL_ROW + ty, shade(x, v, mix(-half, half, up), face, kind, tx, WALL_Y + row * WALL_ROW + ty).map((q) => q * lit));
    }
  }
  cg.putImageData(ci, 0, 0);
  ng.putImageData(ni, 0, 0);
  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(normal);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- geometry ----------

function build() {
  const pos = [], nor = [], uv = [];
  const tri = (verts) => {
    for (const q of verts) { pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.n.x, q.n.y, q.n.z); uv.push(q.t[0] / SIZE, 1 - q.t[1] / SIZE); }
  };
  const P = (x, y, v) => new THREE.Vector3(x, y, -v);

  const out = outline(), N = out.length;
  const segN = (loop, i) => {                     // outward plan normal of segment i (ccw loop)
    const a = loop[i], b = loop[(i + 1) % loop.length];
    const dx = b.x - a.x, dv = b.v - a.v, l = Math.hypot(dx, dv);
    return [dv / l, -dx / l];
  };
  const normals = out.map((_, i) => segN(out, i));

  // inset ring for the top bevel
  const inset = out.map((p, i) => {
    const a = normals[(i + N - 1) % N], b = normals[i];
    const w = p.sharp ? 0 : BEVEL;
    const k = Math.max(0.45, 1 + a[0] * b[0] + a[1] * b[1]);
    return { ...p, x: p.x - w * (a[0] + b[0]) / k, v: p.v - w * (a[1] + b[1]) / k };
  });

  const topUV = (p) => [(p.x - XMIN) * PX, TOP_Y + (TOP_V - p.v) * PX];
  const botUV = (p) => [(p.x - XMIN) * PX, BOT_Y + (TOP_V - p.v) * PX];
  const topP = (p) => P(p.x, p.lift + p.half, p.v);
  const botP = (p) => P(p.x, p.lift - p.half, p.v);

  // flat faces: ring with its hole, two shank panels, the head
  const holeTop = hole(24), holeBot = hole(12);
  const I = {};                                   // index ranges in the outline
  I.ring = [...Array(16).keys()];                 // 0..15
  I.shankA = [15, 16, N - 1, 0];
  I.shankB = [16, 17, N - 2, N - 1];
  I.head = []; for (let i = 17; i <= N - 2; i++) I.head.push(i);

  const faces = (ringPts, holePts, pick, toUV, toP, flip) => {
    const tris = [];
    const region = (contour, holes = []) => {
      const v2 = (l) => l.map((p) => new THREE.Vector2(p.x, p.v));
      const all = contour.concat(...holes);
      for (const f of THREE.ShapeUtils.triangulateShape(v2(contour), holes.map(v2))) {
        const [a, b, c] = f.map((i) => all[i]);
        const ccw = (b.x - a.x) * (c.v - a.v) - (b.v - a.v) * (c.x - a.x) > 0;
        tris.push(ccw ? [a, b, c] : [a, c, b]);
      }
    };
    region(I.ring.map((i) => pick[i]), [holePts]);
    region(I.shankA.map((i) => pick[i]));
    region(I.shankB.map((i) => pick[i]));
    region(I.head.map((i) => pick[i]));
    // soft normals over the gentle slopes of the shank
    const acc = new Map();
    for (const t of tris) {
      const [a, b, c] = t.map(toP);
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      if (n.y < 0) n.negate();
      n.normalize();
      for (const p of t) { if (!acc.has(p)) acc.set(p, new THREE.Vector3()); acc.get(p).add(n); }
    }
    for (const t of tris) {
      const vs = t.map((p) => {
        const n = acc.get(p).clone().normalize();
        if (flip) n.negate();
        return { p: toP(p), n, t: toUV(p) };
      });
      tri(flip ? [vs[0], vs[2], vs[1]] : vs);
    }
  };
  faces(out, holeTop, inset, topUV, topP, false);
  faces(out, holeBot, out, botUV, botP, true);

  // side walls and bevel, unrolled into rows on the canvas
  const runs = [];
  let row = 0, s = 1.5;
  const reserve = (len) => {
    if ((s + len) * PX > SIZE - 3) { row++; s = 1.5; }
    const s0 = s; s += len + 2; return { row, s0 };
  };
  const wallT = (r, along, up) => [along * PX, WALL_Y + r * WALL_ROW + 2.5 + (1 - up) * WALL_H];

  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const a = out[i], b = out[j], ia = inset[i], ib = inset[j];
    const kind = a.kind;
    const len = Math.hypot(b.x - a.x, b.v - a.v);
    const { row: r, s0 } = reserve(len);
    runs.push({ row: r, s0, len, a, b, face: "wall", kind });
    const soft = (mine, other) => (mine[0] * other[0] + mine[1] * other[1] > Math.cos(0.7) ? [mine[0] + other[0], mine[1] + other[1]] : mine);
    const na = soft(normals[i], normals[(i + N - 1) % N]);
    const nb = soft(normals[i], normals[j]);
    const flatN = ([nx, nv]) => new THREE.Vector3(nx, 0, -nv).normalize();
    const bevN = (n, out = 0.8) => flatN(n).multiplyScalar(out).add(new THREE.Vector3(0, 1, 0)).normalize();
    const bev = (p) => (p.sharp ? 0 : Math.min(BEVEL, p.half * 0.4));
    const q = (p, y, n, along, up) => ({ p: P(p.x, y, p.v), n, t: wallT(r, along, up) });
    const hA = 1 - bev(a) / (2 * a.half), hB = 1 - bev(b) / (2 * b.half);
    const a0 = q(a, a.lift - a.half, flatN(na), s0, 0), b0 = q(b, b.lift - b.half, flatN(nb), s0 + len, 0);
    const a1 = q(a, a.lift + a.half - bev(a), flatN(na), s0, hA), b1 = q(b, b.lift + b.half - bev(b), flatN(nb), s0 + len, hB);
    tri([a0, b0, b1]); tri([a0, b1, a1]);
    const c1 = { ...a1, n: bevN(na) }, d1 = { ...b1, n: bevN(nb) };
    const c2 = q(ia, ia.lift + ia.half, bevN(na, 0.2), s0, 1), d2 = q(ib, ib.lift + ib.half, bevN(nb, 0.2), s0 + len, 1);
    if (bev(b)) tri([c1, d1, d2]);
    if (bev(a)) tri([c1, d2, c2]);
  }

  // the twelve-point walls: 24 corners on top, easing to 12 underneath
  const inward = (a, b) => {                     // normal facing the middle of the hole
    const dx = b.x - a.x, dv = b.v - a.v;
    const n = new THREE.Vector3(-dv, 0, -dx).normalize();
    const mid = new THREE.Vector3(RING_X - (a.x + b.x) / 2, 0, (a.v + b.v) / 2);
    return n.dot(mid) < 0 ? n.negate() : n;
  };
  for (let i = 0; i < 12; i++) {
    const p0 = holeTop[2 * i], m = holeTop[2 * i + 1], p1 = holeTop[(2 * i + 2) % 24];
    const b0 = holeBot[i], b1 = holeBot[(i + 1) % 12];
    const l1 = Math.hypot(m.x - p0.x, m.v - p0.v), l2 = Math.hypot(p1.x - m.x, p1.v - m.v);
    const { row: r, s0 } = reserve(l1 + l2);
    runs.push({ row: r, s0, len: l1, a: p0, b: m, face: "hole" });
    runs.push({ row: r, s0: s0 + l1, len: l2, a: m, b: p1, face: "hole" });
    const n1 = inward(p0, m), n2 = inward(m, p1);
    const q = (p, up, n, along) => ({ p: P(p.x, p.lift + (up ? p.half : -p.half), p.v), n, t: wallT(r, along, up) });
    const face = (vs) => {                        // wind to match the normal
      const [a, b, c] = vs.map((w) => w.p);
      const g = b.clone().sub(a).cross(c.clone().sub(a));
      tri(g.dot(vs[0].n) > 0 ? vs : [vs[0], vs[2], vs[1]]);
    };
    face([q(p0, 1, n1, s0), q(m, 1, n1, s0 + l1), q(b0, 0, n1, s0)]);
    const nm = n1.clone().add(n2).normalize();
    face([q(m, 1, nm, s0 + l1), q(b1, 0, nm, s0 + l1 + l2), q(b0, 0, nm, s0)]);
    face([q(m, 1, n2, s0 + l1), q(p1, 1, n2, s0 + l1 + l2), q(b1, 0, n2, s0 + l1 + l2)]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return { geo, runs, rows: row + 1 };
}

// Tip it about its cross axis until the middle of its weight sits as low as it can.
function settle(geo) {
  const p = geo.attributes.position;
  let area = 0, cx = 0, cy = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    // signed volumes give the true centre of the solid
    const vol = a.dot(b.clone().cross(c)) / 6;
    area += vol;
    cx += vol * (a.x + b.x + c.x) / 4;
    cy += vol * (a.y + b.y + c.y) / 4;
  }
  cx /= area; cy /= area;
  let best = 0, low = Infinity;
  for (let ang = -0.08; ang <= 0.08; ang += 0.0001) {
    const s = Math.sin(ang), k = Math.cos(ang);
    let min = Infinity;
    for (let i = 0; i < p.count; i++) min = Math.min(min, p.getX(i) * s + p.getY(i) * k);
    const h = cx * s + cy * k - min;
    if (h < low) { low = h; best = ang; }
  }
  geo.rotateZ(best);
}

export default function make() {
  const { geo, runs } = build();
  const { map, normalMap } = paint(runs);
  settle(geo);
  geo.rotateY(THREE.MathUtils.degToRad(-15));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(0.001, 0.001, 0.001);
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.62, metalness: 0.45 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "wrench";
  const group = new THREE.Group();
  group.name = "wrench";
  group.add(mesh);
  return group;
}
