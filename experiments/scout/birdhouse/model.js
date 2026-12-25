import * as THREE from "three";

// A small weathered birdhouse. Geometry is written in millimetres and scaled at the end.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SIZE = 512;
const PITCH = THREE.MathUtils.degToRad(48);
const C = Math.cos(PITCH), S = Math.sin(PITCH), T = Math.tan(PITCH);
const APEX = 235;                       // underside of the ridge
const gableY = (x) => APEX - Math.abs(x) * T;
const HOLE = { y: 125, r: 20 };
const NAIL = { y: 278, r: 5.5 };
const PERCH_Y = 91;
const ROOF = { t: 14, s1: 111, z0: -85, z1: 92 };

// ---------------------------------------------------------------- atlas
// Each area: pixel rectangle, and the millimetre range laid across it.
const A = {
  front:  { x: 2,   y: 2,   w: 194, h: 314, u: [-68, 68], v: [16, 235] },
  sideR:  { x: 202, y: 2,   w: 150, h: 172, u: [55, -85], v: [16, 180] },
  sideL:  { x: 358, y: 2,   w: 150, h: 172, u: [-85, 55], v: [16, 180] },
  roofR:  { x: 202, y: 180, w: 208, h: 146, u: [92, -85], v: [115, -14] },
  roofL:  { x: 202, y: 332, w: 208, h: 146, u: [-85, 92], v: [115, -14] },
  rear:   { x: 416, y: 180, w: 94,  h: 208, u: [68, -68], v: [0, 300] },
  inner:  { x: 416, y: 394, w: 94,  h: 116, u: [-68, 68], v: [135, 300] },
  wood:   { x: 2,   y: 322, w: 194, h: 58,  u: [0, 150], v: [0, 45] },
  end:    { x: 2,   y: 386, w: 94,  h: 60,  u: [0, 60],  v: [0, 38] },
  straw:  { x: 102, y: 386, w: 94,  h: 60,  u: [-55, 55], v: [-85, 60] },
  bore:   { x: 2,   y: 452, w: 194, h: 26,  u: [0, 126], v: [0, 16] },
  edge:   { x: 2,   y: 484, w: 194, h: 26,  u: [0, 180], v: [0, 16] },
  dark:   { x: 202, y: 484, w: 80,  h: 26,  u: [0, 80],  v: [0, 26] },
  stalk:  { x: 290, y: 484, w: 120, h: 26,  u: [0, 80],  v: [0, 26] },
};

function uvOf(a, u, v) {
  const fu = THREE.MathUtils.clamp((u - a.u[0]) / (a.u[1] - a.u[0]), 0.004, 0.996);
  const fv = THREE.MathUtils.clamp((v - a.v[0]) / (a.v[1] - a.v[0]), 0.004, 0.996);
  return [(a.x + fu * a.w) / SIZE, 1 - (a.y + (1 - fv) * a.h) / SIZE];
}

// ---------------------------------------------------------------- noise
const hash = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.13 + 17, y * 2.13 + 5) * 0.3 + noise(x * 4.7 + 3, y * 4.7 + 41) * 0.15;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mul = (a, k) => a.map((v) => v * k);

const WOOD = [116, 105, 90];
const BLUE = [69, 83, 98];
const RED = [102, 48, 43];
const GREEN = [82, 94, 72];
const CRACK = [38, 32, 26];

// Grey weathered wood; `al` runs along the grain, `ac` across it.
function wood(al, ac, seed = 0) {
  const g = fbm(al * 0.022 + seed, ac * 0.42 + seed * 3);
  const line = smooth(0.6, 0.74, noise(al * 0.016 + seed * 5, ac * 0.55 + noise(al * 0.03, ac * 0.05) * 1.6));
  const slow = fbm(al * 0.022 + 40 + seed, ac * 0.03) - 0.5;
  const fine = noise(al * 0.45, ac * 0.9) - 0.5;
  let k = 1 + (g - 0.5) * 0.3 - line * 0.14 + slow * 0.16 + fine * 0.07;
  return mul(mix(WOOD, [122, 108, 88], smooth(0.45, 0.8, fbm(al * 0.015 + 9, ac * 0.04 + seed))), k);
}
// Old thin paint: the wood's grain shows through it in fine streaks.
function paint(base, al, ac, seed = 0) {
  const slow = fbm(al * 0.028 + seed * 7, ac * 0.028 + 11) - 0.5;
  const fine = noise(al * 0.6 + 3, ac * 0.6) - 0.5;
  const faded = mix(base, [100, 99, 93], smooth(0.45, 0.85, fbm(al * 0.02 + 31, ac * 0.03 + seed)) * 0.22);
  const c = mul(faded, 1 + slow * 0.16 + fine * 0.07);
  const streak = smooth(0.55, 0.82, noise(al * 0.028 + seed * 3, ac * 0.75 + noise(al * 0.03, ac * 0.1) * 1.4));
  return mix(c, wood(al, ac, seed), 0.12 + streak * 0.28);
}
// How much paint is gone, `d` mm in from an edge, for a worn band `band` mm wide.
// The noise is drawn out along the grain (`al`), so the edge feathers into streaks.
function gone(d, band, al, ac, seed = 0) {
  const n = (fbm(al * 0.045 + seed, ac * 0.16 + seed) - 0.5) * band * 1.1
          + (noise(al * 0.07 + 7, ac * 0.6 + seed) - 0.5) * band * 0.9
          + (noise(al * 0.16, ac * 1.0) - 0.5) * 3;
  return smooth(5.5, -4, d + n - band);
}
function worn(base, w, m) {
  return mix(base, w, m * 0.92);
}
function segDist(px, py, pts) {
  let best = 1e9, at = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(px - ax - dx * t, py - ay - dy * t);
    if (d < best) { best = d; at = (i + t) / (pts.length - 1); }
  }
  return [best, at];
}

const PAINTERS = {
  front(x, y) {
    const w = wood(y, x, 1);
    let c = paint(BLUE, y, x, 1);
    const eave = (gableY(x) - y) * C;
    let m = Math.max(
      gone(x + 68, 4.5, y, x, 2), gone(68 - x, 6, y, x, 3),
      gone(y - 16, 13, y, x, 4), gone(eave, 11, x, y, 5));
    // a ring rubbed round the hole, widest below where birds scrabbled
    const hr = Math.hypot(x, y - HOLE.y) - HOLE.r;
    const under = smooth(8, -16, y - HOLE.y);
    m = Math.max(m, gone(hr, 2.2 + under * 4, x * 2, y, 6));
    // one long flake lifted along the grain, low on the left
    m = Math.max(m, gone(Math.hypot((x + 44) * 2.4, (y - 46) * 0.55) - 6, 9, y, x, 8));
    c = worn(c, w, m);
    c = mul(c, 1 - 0.16 * smooth(13, 0, eave));
    // the crack: opens at the bottom edge and thins up the grain to the hole
    const jx = x + (noise(y * 0.09, 4) - 0.5) * 0.9;
    const [d, at] = segDist(jx, y, [[6, 107], [10, 86], [10.8, 62], [13.4, 46], [14.2, 16]]);
    const half = 0.2 + at * at * 1.3;
    c = mix(c, mul(w, 1.16), smooth(half + 1.7, half + 0.5, d) * (jx > 8 + at * 6 ? 0.5 : 0.05));
    c = mix(c, CRACK, smooth(half + 0.55, half - 0.35, d) * (0.75 + 0.25 * at));
    // shade where the perch is let into the board
    c = mul(c, 1 - 0.25 * smooth(10.5, 6.5, Math.hypot(x, y - PERCH_Y)));
    return c;
  },
  side(z, y, seed) {
    const w = wood(y, z, seed);
    let c = paint(BLUE, y, z, seed);
    let m = Math.max(
      gone(55 - z, 5, y, z, seed + 1), gone(z + 85, 6, y, z, seed + 2),
      gone(y - 16, 14, y, z, seed + 3), gone(159 - y, 24, z * 0.8, y * 1.6, seed + 4));
    m = Math.max(m, gone(Math.abs(z - 39), 1.6, y, z, seed + 5));
    c = worn(c, w, m);
    c = mul(c, 1 - 0.2 * smooth(134, 158, y));
    const seam = z - 39;
    c = mix(c, CRACK, smooth(1.3, 0.3, Math.abs(seam)) * 0.75);
    c = mix(c, mul(w, 1.15), smooth(1.4, 0.2, Math.abs(seam - 1.9)) * 0.45);
    return c;
  },
  sideR(z, y) { return PAINTERS.side(z, y, 11); },
  sideL(z, y) { return PAINTERS.side(z, y, 23); },
  roof(z, s, seed, green) {
    const w = mul(wood(z, s, seed), 0.97);
    let c = paint(RED, z, s, seed);
    // grain ridges standing through the thin paint
    const line = smooth(0.64, 0.78, noise(z * 0.014 + seed, s * 0.34 + noise(z * 0.03, s * 0.05) * 1.5));
    c = mix(c, w, line * 0.3);
    const m = Math.max(
      gone(115 - s, 11, z, s, seed + 1), gone(92 - z, 7, z, s, seed + 2),
      gone(z + 85, 6, z, s, seed + 3), gone(s - (green ? -14 : 0), 6, z, s, seed + 4));
    c = worn(c, w, m);
    if (green) {
      const tint = smooth(20, 95, s + (fbm(z * 0.03, s * 0.03) - 0.5) * 70)
                 * (0.55 + 0.45 * fbm(z * 0.09 + 5, s * 0.09)) * (1 - 0.35 * smooth(20, 90, z));
      c = mix(c, mul(GREEN, 0.95 + noise(z * 0.5, s * 0.5) * 0.14), tint * 0.72);
    }
    return c;
  },
  roofR(z, s) {
    let c = PAINTERS.roof(z, s, 31, false);
    // the split runs on as a hairline past its open part
    const t = (z - 22) / -40;
    if (t > -0.1 && t < 1) {
      const d = Math.abs(s - 60 - (noise(z * 0.12, 2) - 0.5) * 2);
      c = mix(c, CRACK, smooth(1.3, 0.2, d) * (1 - smooth(0.2, 1, t)));
    }
    c = mix(c, mul(WOOD, 1.1), smooth(5.5, 2.5, Math.abs(s - 60)) * smooth(10, 45, z) * 0.45);
    return c;
  },
  roofL(z, s) { return PAINTERS.roof(z, s, 47, true); },
  rear(x, y) {
    const w = wood(y, x, 61);
    const p = paint(BLUE, y, x, 61);
    const edge = Math.min(68 - Math.abs(x), y > 175 ? 40 - Math.abs(x) : 99, y, 300 - y);
    const left = smooth(190, 40, y) * smooth(0.36, 0.62, fbm(y * 0.04 + 4, x * 0.045));
    const m = Math.max(gone(edge, 13, y, x, 62), 1 - left * 0.8);
    let c = worn(p, w, m);
    c = mul(c, 1 - 0.2 * smooth(10, 0, Math.hypot(x, y - NAIL.y) - NAIL.r));
    return c;
  },
  inner(x, y) {
    const w = wood(y, x, 71);
    let c = paint(BLUE, y, x, 71);
    const edge = Math.min(40 - Math.abs(x), 300 - y);
    c = worn(c, w, gone(edge, 7, y, x, 72));
    c = mul(c, 1 - 0.24 * smooth(10, 0, Math.hypot(x, y - NAIL.y) - NAIL.r));
    // dim inside the house
    if (Math.abs(x) < 56 && y < gableY(x) + 2) c = mul(wood(y, x, 73), 0.3);
    return c;
  },
  wood(u, v) { return wood(u, v, 81); },
  end(u, v) {
    const r = Math.hypot(u - 30, (v + 30) * 1.1) + (fbm(u * 0.09, v * 0.09) - 0.5) * 7;
    const ring = smooth(0.35, 0.95, Math.sin(r * 1.25));
    const k = 1.06 - ring * 0.2 + (noise(u * 0.9, v * 0.9) - 0.5) * 0.1 + (fbm(u * 0.06, v * 0.06) - 0.5) * 0.15;
    return mul(WOOD, k);
  },
  straw(x, z) {
    let c = [52, 47, 39];
    // short crossed stalks, many faint strokes
    for (let k = 0; k < 3; k++) {
      const a = [0.3, -0.75, 1.45][k], ca = Math.cos(a), sa = Math.sin(a);
      const al = x * ca + z * sa, ac = -x * sa + z * ca;
      const n = noise(al * 0.07 + k * 19, ac * 0.5 + k * 7);
      c = mix(c, [88, 80, 66], smooth(0.62, 0.8, n));
      c = mix(c, [40, 35, 27], smooth(0.34, 0.18, n) * 0.6);
    }
    return mul(c, 0.3 + 0.6 * smooth(-60, 40, z));
  },
  bore(u, v) {
    // smooth, darkened by birds going in and out; dimmer deeper in (v=0 is the outer lip)
    return mul(wood(u, v * 0.6, 91), 0.76 - 0.36 * smooth(1, 14, v));
  },
  edge(u, v) {
    const w = wood(u, v, 95);
    const left = smooth(0.34, 0.66, fbm(u * 0.035, v * 0.3 + 3));
    return mix(w, mix(RED, w, 0.25), left * 0.85);
  },
  dark(u, v) { return mul(wood(u, v, 99), 0.34); },
  stalk(u, v) {
    const k = 0.92 + noise(u * 0.06, v * 0.7) * 0.22 + (noise(u * 0.4, v * 0.9) - 0.5) * 0.08;
    return mul([112, 96, 74], k);
  },
};

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  g.fillStyle = "#6e6457";
  g.fillRect(0, 0, SIZE, SIZE);
  const img = g.getImageData(0, 0, SIZE, SIZE);
  for (const [name, a] of Object.entries(A)) {
    for (let py = a.y - 2; py < a.y + a.h + 2; py++) {
      for (let px = a.x - 2; px < a.x + a.w + 2; px++) {
        if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) continue;
        const u = a.u[0] + (a.u[1] - a.u[0]) * ((px + 0.5 - a.x) / a.w);
        const v = a.v[0] + (a.v[1] - a.v[0]) * (1 - (py + 0.5 - a.y) / a.h);
        const c = PAINTERS[name](u, v);
        const speck = (hash(px, py) - 0.5) * 5;
        const i = (py * SIZE + px) * 4;
        img.data[i] = c[0] + speck; img.data[i + 1] = c[1] + speck; img.data[i + 2] = c[2] + speck;
        img.data[i + 3] = 255;
      }
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- mesh building
class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  // one triangle wound to face `out`; `uv` is one [u,v] per corner, `ns` optional smooth normals
  tri(pts, uv, out, ns) {
    let order = [0, 1, 2];
    const fn = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    if (fn.dot(out) < 0) { order = [0, 2, 1]; fn.negate(); }
    for (const i of order) {
      this.p.push(pts[i].x / 1000, pts[i].y / 1000, pts[i].z / 1000);
      const n = ns ? ns[i] : fn;
      this.n.push(n.x, n.y, n.z);
      this.uv.push(...uv[i]);
    }
  }
  quad(pts, uv, out, ns) {
    for (const t of [[0, 1, 2], [0, 2, 3]])
      this.tri(t.map((i) => pts[i]), t.map((i) => uv[i]), out, ns && t.map((i) => ns[i]));
  }
  // a flat outline with an optional hole; `to` lifts 2D into space, `map` gives the uv
  plate(contour, holes, to, map, out) {
    const c = contour.map(([x, y]) => new THREE.Vector2(x, y));
    const h = holes.map((l) => l.map(([x, y]) => new THREE.Vector2(x, y)));
    const all = [...c, ...h.flat()];
    for (const f of THREE.ShapeUtils.triangulateShape(c, h)) {
      const q = f.map((i) => all[i]);
      this.tri(q.map((v) => to(v.x, v.y)), q.map((v) => map(v.x, v.y)), out);
    }
  }
  mesh(material, name) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
const ring = (n, cy, r) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(a) * r, cy + Math.sin(a) * r];
});
// a board-edge quad mapped onto a strip: length along u, thickness along v
const strip = (area, u0, len, th) => [uvOf(area, u0, 0), uvOf(area, u0 + len, 0), uvOf(area, u0 + len, th), uvOf(area, u0, th)];

function buildHouse(b) {
  const front = [[-68, 16], [68, 16], [68, gableY(68)], [0, APEX], [-68, gableY(68)]];
  const hole = ring(16, HOLE.y, HOLE.r);
  b.plate(front, [hole], (x, y) => V(x, y, 55), (x, y) => uvOf(A.front, x, y), V(0, 0, 1));
  b.plate(front, [hole], (x, y) => V(x, y, 39), (x, y) => uvOf(A.dark, x + 40, y / 9), V(0, 0, -1));
  // the hole's wall, smooth round
  for (let i = 0; i < 16; i++) {
    const [x0, y0] = hole[i], [x1, y1] = hole[(i + 1) % 16];
    const n0 = V(-x0, HOLE.y - y0, 0).normalize(), n1 = V(-x1, HOLE.y - y1, 0).normalize();
    b.quad([V(x0, y0, 55), V(x1, y1, 55), V(x1, y1, 39), V(x0, y0, 39)],
      [uvOf(A.bore, i * 7.85, 0), uvOf(A.bore, (i + 1) * 7.85, 0), uvOf(A.bore, (i + 1) * 7.85, 16), uvOf(A.bore, i * 7.85, 16)],
      n0.clone().add(n1), [n0, n1, n1, n0]);
  }
  for (const side of [-1, 1]) {
    const area = side > 0 ? A.sideR : A.sideL;
    const wall = (x, z0, z1, top, ar, out) => {
      const pts = [V(x, 16, z0), V(x, 16, z1), V(x, top, z1), V(x, top, z0)];
      b.quad(pts, pts.map((p) => (ar ? uvOf(ar, p.z, p.y) : uvOf(A.dark, (p.z + 85) * 0.6, p.y / 7))), V(out, 0, 0));
    };
    wall(side * 68, 39, 55, gableY(68), area, side);      // front board's side edge
    wall(side * 68, -85, 39, gableY(68), area, side);     // side board
    wall(side * 52, -85, 39, gableY(52), null, -side);    // its inner face
  }
  // the gable edge laid bare where the roof board has slid
  b.quad([V(0, APEX, 39), V(68, gableY(68), 39), V(68, gableY(68), 55), V(0, APEX, 55)],
    strip(A.wood, 10, 100, 12), V(S, C, 0));

  // floor board
  const x = 72, y = 16, z0 = -85, z1 = 61;
  b.quad([V(-x, y, z0), V(x, y, z0), V(x, y, z1), V(-x, y, z1)],
    [uvOf(A.wood, 0, 0), uvOf(A.wood, 144, 0), uvOf(A.wood, 144, 45), uvOf(A.wood, 0, 45)], V(0, 1, 0));
  b.quad([V(-x, 0, z0), V(x, 0, z0), V(x, 0, z1), V(-x, 0, z1)],
    [uvOf(A.wood, 0, 0), uvOf(A.wood, 144, 0), uvOf(A.wood, 144, 45), uvOf(A.wood, 0, 45)], V(0, -1, 0));
  b.quad([V(-x, 0, z1), V(x, 0, z1), V(x, y, z1), V(-x, y, z1)], strip(A.wood, 4, 144, 17), V(0, 0, 1));
  b.quad([V(-x, 0, z0), V(x, 0, z0), V(x, y, z0), V(-x, y, z0)], strip(A.wood, 2, 144, 17), V(0, 0, -1));
  for (const s of [-1, 1])
    b.quad([V(s * x, 0, z0), V(s * x, 0, z1), V(s * x, y, z1), V(s * x, y, z0)], strip(A.end, 0, 58, 20), V(s, 0, 0));
}

function buildBack(b) {
  const gy = gableY(40);
  const out = [[68, 0], [68, gableY(68)], [40, gy], [40, 283], [24, 300], [-24, 300], [-40, 283], [-40, gy], [-68, gableY(68)], [-68, 0]];
  const nail = ring(8, NAIL.y, NAIL.r);
  b.plate(out, [nail], (x, y) => V(x, y, -85), (x, y) => uvOf(A.inner, x, y), V(0, 0, 1));
  b.plate(out, [nail], (x, y) => V(x, y, -100), (x, y) => uvOf(A.rear, x, y), V(0, 0, -1));
  let run = 0;
  for (let i = 0; i < out.length; i++) {
    const [x0, y0] = out[i], [x1, y1] = out[(i + 1) % out.length];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const u = (run % 30) + 2;
    // the outline runs anticlockwise, so (dy, -dx) points outward
    b.quad([V(x0, y0, -100), V(x1, y1, -100), V(x1, y1, -85), V(x0, y0, -85)],
      strip(A.wood, u, Math.min(len, 146), 14), V(y1 - y0, x0 - x1, 0));
    run += len;
  }
  for (let i = 0; i < 8; i++) {
    const [x0, y0] = nail[i], [x1, y1] = nail[(i + 1) % 8];
    b.quad([V(x0, y0, -100), V(x1, y1, -100), V(x1, y1, -85), V(x0, y0, -85)],
      strip(A.dark, i * 8, 8, 16), V(-(x0 + x1) / 2, NAIL.y - (y0 + y1) / 2, 0));
  }
}

// A roof board lies in (s = down the slope, n = out from it, z). `slip` shifts it down the slope.
function buildRoof(b, side, outline, slip, area) {
  const d = V(side * C, -S, 0), nv = V(side * S, C, 0);
  const at = (s, n, z) => V(0, APEX, z).addScaledVector(d, s + slip(z)).addScaledVector(nv, n);
  b.plate(outline, [], (s, z) => at(s, ROOF.t, z), (s, z) => uvOf(area, z, s), nv);
  b.plate(outline, [], (s, z) => at(s, 0, z), (s, z) => uvOf(A.wood, z + 87, s * 0.38), nv.clone().negate());
  let area2 = 0;
  for (let i = 0; i < outline.length; i++) {
    const [s0, z0] = outline[i], [s1, z1] = outline[(i + 1) % outline.length];
    area2 += s0 * z1 - s1 * z0;
  }
  const turn = Math.sign(area2);
  for (let i = 0; i < outline.length; i++) {
    const [s0, z0] = outline[i], [s1, z1] = outline[(i + 1) % outline.length];
    const os = (z1 - z0) * turn, oz = (s0 - s1) * turn;
    const out = d.clone().multiplyScalar(os).add(V(0, 0, oz));
    const len = Math.hypot(s1 - s0, z1 - z0);
    const inSplit = s0 > 50 && s0 < 70 && s1 > 50 && s1 < 70;
    const endGrain = Math.abs(z1 - z0) < 1 && len > 20;
    const uv = inSplit ? strip(A.dark, 4, 60, 14)
      : endGrain ? strip(A.edge, (i * 37) % 50, Math.min(len, 128), 16)
      : strip(A.edge, 2, Math.min(len, 176), 16);
    b.quad([at(s0, 0, z0), at(s1, 0, z1), at(s1, ROOF.t, z1), at(s0, ROOF.t, z0)], uv, out);
  }
}

function buildPerch(b) {
  const n = 10, r = 6, cy = PERCH_Y;
  const dir = (i) => V(Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2), 0);
  const at = (i, z) => dir(i).multiplyScalar(r).add(V(0, cy, z));
  for (let i = 0; i < n; i++) {
    b.quad([at(i, 55), at(i + 1, 55), at(i + 1, 98), at(i, 98)],
      [uvOf(A.wood, 20, i * 4), uvOf(A.wood, 63, i * 4), uvOf(A.wood, 63, i * 4 + 4), uvOf(A.wood, 20, i * 4 + 4)],
      dir(i).add(dir(i + 1)), [dir(i), dir(i + 1), dir(i + 1), dir(i)]);
  }
  const cap = (i) => uvOf(A.end, 30 + dir(i).x * 12, 20 + dir(i).y * 12);
  for (let i = 1; i < n - 1; i++)
    b.tri([at(0, 98), at(i, 98), at(i + 1, 98)], [cap(0), cap(i), cap(i + 1)], V(0, 0, 1));
}

function buildNest(b) {
  const xs = [-52, -24, 2, 27, 52];
  const rows = [[-85, [84, 90, 88, 94, 85]], [-18, [92, 101, 98, 104, 91]], [39, [97, 107, 110, 106, 99]]];
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 4; i++) {
      const [z0, y0] = rows[r], [z1, y1] = rows[r + 1];
      const pts = [V(xs[i], y0[i], z0), V(xs[i + 1], y0[i + 1], z0), V(xs[i + 1], y1[i + 1], z1), V(xs[i], y1[i], z1)];
      b.quad(pts, pts.map((p) => uvOf(A.straw, p.x, p.z)), V(0, 1, 0));
    }
  // a few old stalks lying across the nest behind the hole; two just reach the sill
  const stalks = [
    [[-24, 108, 27], [-3, 112.5, 35], [17, 116, 32]],
    [[22, 109, 30], [4, 110, 37], [-18, 118, 33]],
    [[-19, 116, 22], [-2, 115, 29], [21, 110, 25]],
    [[-12, 108, 24], [-5, 108.5, 47], [-9, 107, 58]],
    [[13, 108, 26], [6, 108, 46], [12, 108.5, 56]],
    [[6, 109, 20], [10, 118, 31], [8, 129, 34]],
  ];
  stalks.forEach((st, k) => {
    const [p0, p1, p2] = st.map((p) => V(...p));
    const axis = p2.clone().sub(p0).normalize();
    const e1 = axis.clone().cross(V(0.2, 1, 0.1)).normalize(), e2 = axis.clone().cross(e1);
    const dirs = [0, 1, 2].map((i) => e1.clone().multiplyScalar(Math.cos(i * 2.094 + k)).addScaledVector(e2, Math.sin(i * 2.094 + k)));
    const r0 = dirs.map((d) => p0.clone().addScaledVector(d, 1.5));
    const r1 = dirs.map((d) => p1.clone().addScaledVector(d, 1.3));
    const uv = (u, v) => uvOf(A.stalk, 4 + u, 1 + k * 3.4 + v);
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3, out = dirs[i].clone().add(dirs[j]);
      b.quad([r0[i], r0[j], r1[j], r1[i]], [uv(0, 0), uv(0, 4), uv(40, 4), uv(40, 0)], out, [dirs[i], dirs[j], dirs[j], dirs[i]]);
      b.tri([r1[i], r1[j], p2], [uv(40, 0), uv(40, 4), uv(70, 2)], out, [dirs[i], dirs[j], out.clone().normalize()]);
    }
  });
}

export default function make() {
  const map = makeTexture();
  const wooden = new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0 });

  const house = new Builder();
  buildHouse(house);
  buildBack(house);

  const roofLeft = new Builder();
  const left = [[-ROOF.t, ROOF.z0], [ROOF.s1, ROOF.z0], [ROOF.s1, ROOF.z1], [-ROOF.t, ROOF.z1]];
  buildRoof(roofLeft, -1, left, () => 0, A.roofL);

  // the other board has slid further at the front than at the back, and split along its grain
  const loose = new Builder();
  const right = [[0, ROOF.z0], [ROOF.s1, ROOF.z0], [ROOF.s1, ROOF.z1], [62, ROOF.z1], [60.9, 58], [60, 22], [59.1, 58], [58, ROOF.z1], [0, ROOF.z1]];
  buildRoof(loose, 1, right, (z) => 3 + 14 * ((z - ROOF.z0) / (ROOF.z1 - ROOF.z0)), A.roofR);

  const perch = new Builder();
  buildPerch(perch);
  const nest = new Builder();
  buildNest(nest);

  const turned = new THREE.Group();
  turned.rotation.y = THREE.MathUtils.degToRad(15);
  turned.add(
    house.mesh(wooden, "house"),
    roofLeft.mesh(wooden, "roof_board"),
    loose.mesh(wooden, "roof_board_slipped"),
    perch.mesh(wooden, "perch"),
    nest.mesh(wooden, "nest_straw"),
  );
  const group = new THREE.Group();
  group.name = "birdhouse";
  group.add(turned);
  return group;
}
