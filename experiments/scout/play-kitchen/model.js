import * as THREE from "three";

// A junked child's play kitchen, 600 x 300 x 900. One 1024 atlas, painted per pixel.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SIZE = 1024;

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (z | 0) * 1274126177;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const sm = (a, b, t) => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, f) => noise(p.x * f, p.y * f, p.z * f) * 0.6 + noise(p.x * f * 2.7 + 9, p.y * f * 2.7, p.z * f * 2.7) * 0.28
  + noise(p.x * f * 7.1, p.y * f * 7.1 + 5, p.z * f * 7.1) * 0.12;

// ---------- colours (sRGB) ----------
const CREAM = [183, 175, 153], GREEN = [132, 146, 122], TOP = [126, 112, 96], WOOD = [128, 112, 91];
const STEEL = [143, 142, 134], DIM = [88, 80, 68], DAMP = [104, 91, 70], DIRT = [104, 95, 80], DUST = [176, 174, 166];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// old paint: slow unevenness and fine grain
function plain(base, p, grainAmt = 1) {
  const slow = (fbm(p, 9) - 0.5) * 0.13;
  const g = (noise(p.x * 620, p.y * 620, p.z * 620) - 0.5) * 0.075 * grainAmt;
  const k = 1 + slow + g;
  return [base[0] * k, base[1] * k, base[2] * k];
}
// paint rubbed through to wood; a is 0..1 how strongly this spot is rubbed
function worn(c, p, a) {
  if (a <= 0) return c;
  const n = fbm(p, 55);
  const t = sm(0.42, 0.72, a * 0.95 + (n - 0.5) * 1.1);
  const grain = (noise(p.x * 60, p.y * 420, p.z * 60) - 0.5) * 0.12;
  const wood = [WOOD[0] * (1 + grain), WOOD[1] * (1 + grain), WOOD[2] * (1 + grain)];
  const halo = sm(0.05, 0.6, a) * 0.22;
  return mix(mix(c, DIRT, halo), wood, t);
}
const grime = (c, p, a) => mix(c, DIRT, clamp01(a * (0.45 + fbm(p, 30))) * 0.6);
const dust = (c, p, a) => mix(c, DUST, clamp01(a * (0.6 + 0.8 * noise(p.x * 11, p.y * 11, p.z * 11))));
// damp round the foot, in world height
function damp(c, p) {
  if (p.y > 0.17) return c;
  // a ragged soak line, crisp in some places and faded out in others
  const line = 0.062 + (fbm(p, 11) - 0.5) * 0.09 + (fbm(p, 42) - 0.5) * 0.03;
  const soft = 0.008 + 0.034 * noise(p.x * 15, 2, p.z * 15);
  const a = sm(line + soft, line - soft, p.y);
  const tide = Math.exp(-(((p.y - line + 0.006) / 0.009) ** 2)) * 0.3 * sm(0.3, 0.75, noise(p.x * 21, 8, p.z * 21));
  let out = mix(c, DAMP, a * (0.42 + 0.3 * fbm(p, 40)) + tide);
  out = mix(out, [66, 60, 48], sm(0.032, 0.0, p.y + (fbm(p, 35) - 0.5) * 0.035) * 0.65);
  return out;
}
const segDist = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};

// ---------- atlas islands ----------
// planar island: covers [u0,u1] x [v0,v1] in metres; at(u,v) gives the 3D point used for painting
function island(list, u0, u1, v0, v1, res, at, paint) {
  const isl = { u0, u1, v0, v1, res, at, paint };
  list.push(isl);
  return isl;
}
function pack(list) {
  const PAD = 4;
  const order = [...list].sort((a, b) => (b.v1 - b.v0) * b.res - (a.v1 - a.v0) * a.res);
  for (let s = 1400; s > 200; s -= 8) {
    const shelves = [];
    let used = 0, ok = true;
    for (const i of order) {
      i.pw = Math.max(6, Math.ceil((i.u1 - i.u0) * i.res * s));
      i.ph = Math.max(6, Math.ceil((i.v1 - i.v0) * i.res * s));
      const w = i.pw + PAD * 2, h = i.ph + PAD * 2;
      let sh = shelves.find((q) => q.h >= h && q.x + w <= SIZE);
      if (!sh) {
        if (used + h > SIZE || w > SIZE) { ok = false; break; }
        sh = { y: used, h, x: 0 };
        shelves.push(sh);
        used += h;
      }
      i.px = sh.x + PAD;
      i.py = sh.y + PAD;
      sh.x += w;
    }
    if (ok) return;
  }
  throw new Error("atlas does not fit");
}
function paintAtlas(list) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < img.data.length; i += 4) img.data.set([CREAM[0], CREAM[1], CREAM[2], 255], i);
  for (const s of list) {
    for (let y = -4; y < s.ph + 4; y++) {
      for (let x = -4; x < s.pw + 4; x++) {
        const X = s.px + x, Y = s.py + y;
        if (X < 0 || Y < 0 || X >= SIZE || Y >= SIZE) continue;
        const u = s.u0 + (s.u1 - s.u0) * clamp01((x + 0.5) / s.pw);
        const v = s.v1 - (s.v1 - s.v0) * clamp01((y + 0.5) / s.ph);
        const c = s.paint(s.at(u, v), u, v);
        const o = (Y * SIZE + X) * 4;
        img.data[o] = c[0];
        img.data[o + 1] = c[1];
        img.data[o + 2] = c[2];
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// ---------- geometry ----------
class Part {
  constructor() { this.v = []; }
  tri(a, b, c) { this.v.push(a, b, c); }
  // flat polygon (with holes); uv(p) -> [u,v] in the island's metres
  face(pts, isl, uv, n, holes = []) {
    const flat = (l) => l.map((p) => new THREE.Vector2(...uv(p)));
    const all = [pts, ...holes].flat();
    const tris = THREE.ShapeUtils.triangulateShape(flat(pts), holes.map(flat));
    for (const [a, b, c] of tris) {
      let t = [all[a], all[b], all[c]];
      const g = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0]));
      if (g.dot(n) < 0) t = [t[0], t[2], t[1]];
      this.tri(...t.map((p) => ({ p, n, isl, uv: uv(p) })));
    }
  }
  // vertex objects {p,n,isl,uv}; winding fixed to agree with the normals
  smooth(a, b, c) {
    const g = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if (g.lengthSq() < 1e-14) return;
    if (g.dot(a.n.clone().add(b.n).add(c.n)) < 0) this.tri(a, c, b);
    else this.tri(a, b, c);
  }
  mesh(name, material, pivot = V(0, 0, 0)) {
    const pos = [], nor = [], uv = [];
    for (const q of this.v) {
      pos.push(q.p.x - pivot.x, q.p.y - pivot.y, q.p.z - pivot.z);
      const n = q.n.clone().normalize();
      nor.push(n.x, n.y, n.z);
      const s = q.isl;
      uv.push((s.px + ((q.uv[0] - s.u0) / (s.u1 - s.u0)) * s.pw) / SIZE,
        1 - (s.py + ((s.v1 - q.uv[1]) / (s.v1 - s.v0)) * s.ph) / SIZE);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name;
    m.position.copy(pivot);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
const uvXY = (p) => [p.x, p.y];
const uvXZ = (p) => [p.x, -p.z];
const uvZY = (p) => [-p.z, p.y];

// tube along a path with smooth sides
function tube(part, path, r, sides, isl, capEnd = true) {
  let len = 0;
  let side = V(1, 0, 0);
  const rings = path.map((p, i) => {
    if (i) len += p.distanceTo(path[i - 1]);
    const a = i ? p.clone().sub(path[i - 1]).normalize() : null;
    const b = i < path.length - 1 ? path[i + 1].clone().sub(p).normalize() : null;
    const t = (a && b ? a.clone().add(b) : (a || b).clone()).normalize();
    side.sub(t.clone().multiplyScalar(side.dot(t)));
    if (side.lengthSq() < 1e-6) side = V(0, 1, 0).sub(t.clone().multiplyScalar(t.y));
    side.normalize();
    const up = t.clone().cross(side);
    return Array.from({ length: sides + 1 }, (_, k) => {
      const ang = (k / sides) * Math.PI * 2 + Math.PI / 4;
      const n = side.clone().multiplyScalar(Math.cos(ang)).add(up.clone().multiplyScalar(Math.sin(ang)));
      return { p: p.clone().add(n.clone().multiplyScalar(r)), n, isl, uv: [isl.u0 + len, (k / sides) * isl.v1] };
    });
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      part.smooth(rings[i][k], rings[i + 1][k], rings[i + 1][k + 1]);
      part.smooth(rings[i][k], rings[i + 1][k + 1], rings[i][k + 1]);
    }
  }
  if (capEnd) {
    const last = rings[rings.length - 1].slice(0, sides);
    const n = path[path.length - 1].clone().sub(path[path.length - 2]).normalize();
    for (let k = 1; k < sides - 1; k++) {
      part.smooth(...[last[0], last[k], last[k + 1]].map((q) => ({ ...q, n })));
    }
  }
}
const ringPts = (c, e1, e2, r, sides) => Array.from({ length: sides }, (_, k) => {
  const a = (k / sides) * Math.PI * 2;
  return c.clone().addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r);
});
// band between two rings; n0/n1 are [outward, along-axis] normal pairs
function band(part, c, e1, e2, axis, a, b, n0, n1, sides, isl, uv) {
  const vert = (ring, n, k) => {
    const ang = (k / sides) * Math.PI * 2;
    const radial = e1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(e2, Math.sin(ang));
    const p = c.clone().addScaledVector(radial, ring[0]).addScaledVector(axis, ring[1]);
    return { p, n: radial.multiplyScalar(n[0]).addScaledVector(axis, n[1]).normalize(), isl, uv: uv(p) };
  };
  for (let k = 0; k < sides; k++) {
    part.smooth(vert(a, n0, k), vert(b, n1, k), vert(b, n1, k + 1));
    part.smooth(vert(a, n0, k), vert(b, n1, k + 1), vert(a, n0, k + 1));
  }
}

export default function make() {
  const I = [];
  const group = new THREE.Group();
  group.name = "play_kitchen";

  // ----- dimensions -----
  const W = 0.288, ZF = 0.125, ZB = -0.15, ZBF = -0.132, TOPY = 0.53, UNDER = 0.502, FOOT = 0.062;
  const oven = { x0: -0.266, x1: -0.014, y0: 0.075, y1: 0.402 };
  const cup = { x0: 0.018, x1: 0.264, y0: 0.075, y1: 0.402 };
  const win = { x0: -0.224, x1: -0.056, y0: 0.13, y1: 0.3 };
  const knobX = [-0.212, -0.072, 0.072, 0.212], KY = 0.453, GONE = 2;
  const sink = { x: 0.14, z: 0.014, r: 0.088 };

  // ----- paint -----
  const rectEdge = (x, y, r) => Math.min(
    Math.max(Math.abs(x - (r.x0 + r.x1) / 2) - (r.x1 - r.x0) / 2, Math.abs(y - (r.y0 + r.y1) / 2) - (r.y1 - r.y0) / 2), 9);

  const front = island(I, -W, W, FOOT, UNDER, 1, (u, v) => V(u, v, ZF), (p, x, y) => {
    let c = plain(CREAM, p);
    // shade and dirt round the door openings and under the worktop
    for (const r of [oven, cup]) {
      const d = rectEdge(x, y, r);
      c = grime(c, p, sm(0.014, 0.0, d) * 0.8);
      const corner = Math.min(Math.abs(y - r.y0), Math.abs(y - r.y1));
      c = worn(c, p, sm(0.011, 0.0, d) * (0.35 + 0.65 * sm(0.45, 0.7, noise(x * 17, y * 17, r.x0 * 40))) * (corner < 0.05 ? 1 : 0.75));
    }
    c = grime(c, p, sm(UNDER - 0.016, UNDER, y) * 0.8 + sm(W - 0.02, W, Math.abs(x)) * 0.5);
    knobX.forEach((kx, i) => {
      const d = Math.hypot(x - kx, (y - KY) * 1.05);
      // rubbed where small fingers turned the knobs, mostly below and to one side
      const lop = 1 + 0.35 * (noise(Math.atan2(y - KY, x - kx) * 2 + i * 5, i, 0) - 0.5) * 2 + 0.25 * clamp01((KY - y) / 0.02);
      c = worn(c, p, sm(0.044 * lop, 0.019, d) * (i === GONE ? 0.8 : 1));
      if (i === GONE) {
        c = grime(c, p, sm(0.02, 0.011, d));
        if (d < 0.0115) c = mix([46, 40, 32], [96, 86, 70], sm(0.004, 0.0115, d + (y - KY) * 0.55));
        else if (d < 0.0135 && y < KY) c = mix(c, [160, 146, 122], 0.6);
      }
    });
    // the lost top hinge: two screw holes and a clean patch
    if (x > cup.x1 && x < cup.x1 + 0.016 && Math.abs(y - 0.355) < 0.028) c = mix(c, WOOD, 0.45);
    for (const hy of [0.34, 0.37]) if (Math.hypot(x - cup.x1 - 0.008, y - hy) < 0.0042) c = [60, 52, 42];
    return damp(c, p);
  });

  const sidePaint = (p, u, v) => {
    let c = plain(CREAM, p);
    c = grime(c, p, sm(0.02, 0.0, Math.abs(p.z - ZF)) * 0.5 + sm(UNDER - 0.022, UNDER, p.y) * 0.8);
    c = worn(c, p, sm(0.008, 0, ZF - p.z) * sm(0.4, 0.7, noise(p.y * 16, p.x * 9, 2)) * 0.9);
    c = dust(c, p, sm(-0.04, ZB, p.z) * 0.18);
    return damp(c, p);
  };
  const sideL = island(I, -ZF, -ZB, FOOT, UNDER, 0.72, (u, v) => V(-W, v, -u), sidePaint);
  const sideR = island(I, -ZF, -ZB, FOOT, UNDER, 0.72, (u, v) => V(W, v, -u), sidePaint);
  const backC = island(I, -W, W, FOOT, UNDER, 0.3, (u, v) => V(u, v, ZB),
    (p) => damp(dust(plain(mix(CREAM, WOOD, 0.3), p), p, 0.16), p));

  const footPaint = (p) => damp(grime(plain(CREAM, p), p, sm(0.014, 0, p.y)), p);
  const footF = island(I, -W - 0.012, W + 0.012, 0, FOOT, 0.9, (u, v) => V(u, v, ZF), footPaint);
  const footL = island(I, -ZF - 0.012, -ZB, 0, FOOT, 0.6, (u, v) => V(-W, v, -u), footPaint);
  const footR = island(I, -ZF - 0.012, -ZB, 0, FOOT, 0.6, (u, v) => V(W, v, -u), footPaint);
  const footB = island(I, -W - 0.012, W + 0.012, 0, FOOT, 0.3, (u, v) => V(u, v, ZB), footPaint);
  const base = island(I, -0.3, 0.3, -0.14, 0.16, 0.2, (u, v) => V(u, 0, -v),
    (p) => mix(plain(WOOD, p), [70, 63, 50], 0.45 + 0.3 * fbm(p, 12)));

  // worktop
  const hobs = [{ x: -0.198, z: 0.028 }, { x: -0.076, z: 0.004 }], HR = 0.052;
  const top = island(I, -0.3, 0.3, -0.15, -ZBF, 1, (u, v) => V(u, TOPY, -v), (p) => {
    let c = plain(TOP, p);
    c = grime(c, p, sm(0.022, 0, p.z - ZBF) * 0.9);
    for (const h of hobs) c = grime(c, p, sm(HR + 0.014, HR, Math.hypot(p.x - h.x, p.z - h.z)) * 0.8);
    c = grime(c, p, sm(sink.r + 0.014, sink.r, Math.hypot(p.x - sink.x, p.z - sink.z)) * 0.8);
    const e = Math.min(0.15 - p.z, 0.3 - Math.abs(p.x));
    c = worn(c, p, sm(0.012, 0, e) * (0.3 + 0.7 * sm(0.4, 0.68, noise(p.x * 14, 1, p.z * 14))));
    return dust(c, p, 0.07 + 0.2 * sm(-0.05, ZBF, p.z));
  });
  const edgePaint = (p) => {
    let c = plain(TOP, p);
    c = worn(c, p, sm(0.012, 0, TOPY - p.y) * sm(0.35, 0.65, noise(p.x * 14, 1, p.z * 14)));
    return grime(c, p, sm(0.012, 0, p.y - UNDER) * 0.7);
  };
  const edgeF = island(I, -0.3, 0.3, UNDER, TOPY, 1, (u, v) => V(u, v, 0.15), edgePaint);
  const edgeL = island(I, -0.15, 0.15, UNDER, TOPY, 0.7, (u, v) => V(-0.3, v, -u), edgePaint);
  const edgeR = island(I, -0.15, 0.15, UNDER, TOPY, 0.7, (u, v) => V(0.3, v, -u), edgePaint);
  const edgeB = island(I, -0.3, 0.3, UNDER, TOPY, 0.3, (u, v) => V(u, v, ZB), edgePaint);
  const under = island(I, -0.3, 0.3, -0.15, 0.15, 0.2, (u, v) => V(u, UNDER, -v), (p) => plain(mix(TOP, DIM, 0.3), p));

  // back board
  const shelfY = 0.808, pivot = V(-0.228, shelfY, 0);
  const boardPaint = (p) => {
    let c = plain(CREAM, p);
    c = grime(c, p, sm(TOPY + 0.03, TOPY, p.y) * 0.95 + sm(0.27, 0.29, Math.abs(p.x)) * 0.5);
    // where the shelf used to sit: a shadow line and two old screw holes
    const d = Math.abs(p.y - shelfY - 0.008);
    if (p.x > -0.24 && p.x < 0.268) {
      c = grime(c, p, sm(0.02, 0.006, d) * 0.35);
      c = mix(c, [196, 189, 167], sm(0.009, 0.005, d) * 0.35);
    }
    if (Math.hypot(p.x - 0.205, p.y - shelfY - 0.008) < 0.004) c = [66, 57, 45];
    for (const hx of [-0.19, -0.115, -0.04]) {
      const h = Math.hypot(p.x - hx, p.y - 0.703);
      c = grime(c, p, sm(0.018, 0.006, h));
      // hanging things swung and rubbed below each hook
      c = worn(c, p, sm(0.017, 0.002, segDist(p.x, p.y, hx, 0.69, hx + 0.004, 0.66)) * 0.72);
    }
    const e = Math.min(0.29 - Math.abs(p.x), 0.9 - (p.x * p.x) * 0.68 - p.y);
    c = worn(c, p, sm(0.012, 0, e) * sm(0.38, 0.7, noise(p.x * 13, p.y * 13, 6)));
    return dust(c, p, 0.04 + 0.14 * sm(0.62, 0.54, p.y));
  };
  const board = island(I, -0.29, 0.29, TOPY, 0.9, 0.95, (u, v) => V(u, v, ZBF), boardPaint);
  const boardB = island(I, -0.29, 0.29, TOPY, 0.9, 0.3, (u, v) => V(u, v, ZB), (p) => dust(plain(mix(CREAM, WOOD, 0.3), p), p, 0.18));
  const rim = island(I, 0, 1.3, 0, 0.018, 0.6, (u, v) => V(u, v, 0), (p) => worn(plain(CREAM, p), p, 0.3 + 0.55 * sm(0.4, 0.7, noise(p.x * 14, 2, 1))));

  // inside the cupboard
  const insidePaint = (p) => {
    let c = plain(DIM, p);
    c = mix(c, [46, 41, 34], sm(0.08, -0.05, p.z) * 0.6 + sm(0.3, 0.4, p.y) * 0.4);
    return dust(c, p, sm(0.13, 0.075, p.y) * 0.3);
  };
  const inB = island(I, cup.x0, cup.x1, cup.y0, cup.y1, 0.35, (u, v) => V(u, v, -0.06), insidePaint);
  const inL = island(I, -ZF, 0.06, cup.y0, cup.y1, 0.35, (u, v) => V(cup.x0, v, -u), insidePaint);
  const inR = island(I, -ZF, 0.06, cup.y0, cup.y1, 0.35, (u, v) => V(cup.x1, v, -u), insidePaint);
  const inF = island(I, cup.x0, cup.x1, -ZF, 0.06, 0.35, (u, v) => V(u, cup.y0, -v), insidePaint);
  const inT = island(I, cup.x0, cup.x1, -ZF, 0.06, 0.2, (u, v) => V(u, cup.y1, -v), insidePaint);

  // door faces share one look: raised-panel line, worn edges
  function doorPaint(p, x, y, r, handleA, handleB) {
    let c = plain(GREEN, p);
    const e = -rectEdge(x, y, r);
    // routed groove, soft dark and light edges
    const inset = e - 0.027;
    if (r !== oven) {
      c = mix(c, [78, 86, 70], Math.exp(-((inset / 0.0035) ** 2)) * 0.7);
      c = mix(c, [166, 176, 150], Math.exp(-(((inset - 0.0065) / 0.003) ** 2)) * 0.55);
    }
    c = grime(c, p, sm(0.03, 0.0, y - r.y0) * 0.55);
    const patch = sm(0.42, 0.68, noise(x * 15, y * 15, r.x0 * 30));
    const corner = Math.hypot(Math.min(x - r.x0, r.x1 - x), Math.min(y - r.y0, r.y1 - y));
    c = worn(c, p, sm(0.014, 0.001, e) * (0.45 + 0.55 * patch) + sm(0.04, 0.0, corner) * 0.5);
    const h = segDist(x, y, ...handleA, ...handleB);
    c = worn(c, p, sm(0.04, 0.006, h + (handleB[1] === handleA[1] ? Math.max(0, y - handleA[1]) * 0.6 : 0)) * 0.95);
    return c;
  }
  const ovenF = island(I, oven.x0, oven.x1, oven.y0, oven.y1, 1, (u, v) => V(u, v, 0.135), (p, x, y) => {
    let c = doorPaint(p, x, y, oven, [-0.2, 0.355], [-0.08, 0.355]);
    const d = rectEdge(x, y, win);
    c = mix(c, [82, 90, 74], Math.exp(-(((d - 0.012) / 0.0035) ** 2)) * 0.6);
    c = grime(c, p, sm(0.011, 0.0, d) * 0.9);
    return damp(c, p);
  });
  const glass = island(I, win.x0, win.x1, win.y0, win.y1, 0.8, (u, v) => V(u, v, 0.128), (p, x, y) => {
    let c = plain([83, 88, 82], p, 0.6);
    // a soft slanting sheen, and dust settled along the bottom
    const s = x - win.x0 + (y - win.y0) * 0.6;
    c = mix(c, [128, 133, 124], Math.exp(-(((s - 0.11) / 0.022) ** 2)) * 0.5 + Math.exp(-(((s - 0.155) / 0.008) ** 2)) * 0.3);
    // wire rack painted behind the glass
    if (Math.abs(y - 0.195) < 0.0028 || (y > 0.168 && y < 0.195 && Math.abs(((x + 1) % 0.03) - 0.015) < 0.0018)) c = mix(c, [142, 140, 130], 0.55);
    c = grime(c, p, sm(0.03, 0, -rectEdge(x, y, win)) * 0.8);
    return dust(c, p, sm(0.175, 0.13, y) * 0.4);
  });
  const lip = island(I, 0, 0.7, 0, 0.012, 0.6, (u, v) => V(u, v, 0), (p) => worn(plain(mix(GREEN, DIRT, 0.25), p), p, 0.35 + 0.4 * sm(0.4, 0.7, noise(p.x * 20, 4, 1))));

  // cupboard door in its own hinge space
  const HY = 0.122;
  const door = { x0: -(cup.x1 - cup.x0), x1: 0, y0: cup.y0 - HY, y1: cup.y1 - HY };
  const doorF = island(I, door.x0, door.x1, door.y0, door.y1, 1, (u, v) => V(u + cup.x1, v + HY, 0.137), (p, x, y) => {
    let c = doorPaint(p, x, y, door, [door.x0 + 0.034, 0.075], [door.x0 + 0.034, 0.145]);
    if (x > -0.014 && Math.abs(y + HY - 0.355) < 0.026) c = mix(c, [112, 106, 92], 0.6);
    for (const hy of [0.342, 0.368]) if (Math.hypot(x + 0.007, y + HY - hy) < 0.0038) c = [58, 50, 40];
    return damp(c, p);
  });
  const doorB = island(I, door.x0, door.x1, door.y0, door.y1, 0.4, (u, v) => V(u, v, -0.3),
    (p, x, y) => dust(grime(plain(mix(CREAM, WOOD, 0.35), p), p, sm(0.04, 0, -rectEdge(x, y, door))), p, 0.1));

  // shelf and brackets
  const shelfPaint = (p) => {
    let c = plain(GREEN, p);
    c = worn(c, p, sm(0.014, 0, ZBF + 0.072 - p.z) * sm(0.35, 0.65, noise(p.x * 13, 7, 3)) + sm(0.04, 0, 0.272 - Math.abs(p.x - 0.012)) * 0.7);
    return dust(c, p, p.y > shelfY + 0.012 ? 0.2 * sm(ZBF + 0.06, ZBF, p.z) + 0.05 : 0);
  };
  const shF = island(I, -0.26, 0.27, shelfY, shelfY + 0.016, 1, (u, v) => V(u, v, ZBF + 0.072), shelfPaint);
  const shT = island(I, -0.26, 0.27, -(ZBF + 0.072), -ZBF, 0.8, (u, v) => V(u, shelfY + 0.016, -v), shelfPaint);
  const shU = island(I, -0.26, 0.27, -(ZBF + 0.072), -ZBF, 0.4, (u, v) => V(u, shelfY, -v), shelfPaint);
  const brk = island(I, -0.06, 0.06, 0, 0.06, 0.6, (u, v) => V(u, v, 0), (p) => grime(plain(GREEN, p), p, 0.25));

  // small parts
  const flat = (col, res, w, h, extra) => island(I, 0, w, 0, h, res, (u, v) => V(u, v, 0.7), extra || ((p) => plain(col, p)));
  const steelT = flat(STEEL, 0.6, 0.26, 0.03, (p) => mix(plain(STEEL, p), [116, 103, 82], sm(0.46, 0.72, fbm(p, 28)) * 0.65));
  const sinkI = island(I, -sink.r, sink.r, -sink.r, sink.r, 0.9, (u, v) => V(sink.x + u, TOPY, sink.z - v), (p, x, y) => {
    const r = Math.hypot(x, y);
    let c = plain(STEEL, p, 0.7);
    c = mix(c, [112, 108, 96], sm(0.076, 0.05, r) * 0.45);
    c = mix(c, [110, 94, 70], sm(0.03, 0.008, r + (fbm(p, 45) - 0.5) * 0.045) * 0.7);
    c = grime(c, p, Math.exp(-(((r - 0.064) / 0.007) ** 2)) * 0.55);
    if (r < 0.0095) c = [62, 56, 46];
    else if (r < 0.014) c = mix(c, [172, 170, 160], 0.55);
    return dust(c, p, sm(-0.02, 0.07, y) * 0.16);
  });
  const hobIs = hobs.map((h, i) => island(I, -HR, HR, -HR, HR, 0.9, (u, v) => V(h.x + u, TOPY + 0.007, h.z - v), (p, x, y) => {
    const r = Math.hypot(x, y);
    let c = plain([92, 86, 76], p);
    // two raised rings, lit edge and shadow edge
    for (const rr of [0.04, 0.022]) {
      c = mix(c, [50, 46, 40], sm(0.0075, 0.004, Math.abs(r - rr)) * 0.85);
      c = mix(c, [134, 127, 112], Math.exp(-(((r - rr - 0.0085) / 0.0024) ** 2)) * 0.6);
    }
    c = mix(c, [54, 50, 43], sm(0.009, 0.006, r));
    c = worn(c, p, sm(0.009, 0, HR - r) * sm(0.4, 0.68, noise(p.x * 40, i, p.z * 40)));
    return dust(c, p, 0.07);
  }));
  const hobSide = flat(null, 0.5, 0.34, 0.01, (p) => plain([82, 76, 66], p));
  const knobF = island(I, -0.022, 0.022, -0.022, 0.022, 1.6, (u, v) => V(u, v, 0.9), (p, x, y) => {
    let c = plain(GREEN, p);
    c = worn(c, p, sm(0.007, 0, 0.019 - Math.hypot(x, y)) * sm(0.35, 0.65, noise(x * 110, y * 110, 2)));
    // pointer mark
    if (segDist(x, y, 0, 0.004, 0, 0.014) < 0.0024) c = mix(c, [58, 56, 46], 0.8);
    return c;
  });
  const knobS = flat(null, 1, 0.15, 0.03, (p) => grime(plain(mix(GREEN, DIRT, 0.12), p), p, 0.2));
  const hookI = flat(null, 1, 0.08, 0.02, (p) => plain([104, 98, 86], p));

  pack(I);
  const tex = new THREE.CanvasTexture(paintAtlas(I));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const paint = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0 });
  paint.name = "paint";
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.46, metalness: 0.3 });
  metal.name = "metal";

  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const NX = V(-1, 0, 0), NY = V(0, -1, 0), NZ = V(0, 0, -1);
  const rect = (r, z) => [V(r.x0, r.y0, z), V(r.x1, r.y0, z), V(r.x1, r.y1, z), V(r.x0, r.y1, z)];

  // ---------- carcass ----------
  const body = new Part();
  // swollen foot: points round the plan, each with its own bulge
  const plan = [
    { x: -W, z: ZF, dx: -0.007, dz: 0.005 }, { x: 0.07, z: ZF, dx: 0, dz: 0.010 },
    { x: W, z: ZF, dx: 0.009, dz: 0.008 }, { x: W, z: ZB, dx: 0.006, dz: 0 }, { x: -W, z: ZB, dx: -0.005, dz: 0 },
  ];
  const ring = (y, k) => plan.map((q) => V(q.x + q.dx * k, y, q.z + q.dz * k));
  const r0 = ring(0, 0.25), r1 = ring(0.024, 1), r2 = ring(FOOT, 0);
  const footI = [footF, footF, footR, footB, footL];
  const footUV = [uvXY, uvXY, uvZY, uvXY, uvZY];
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    for (const [a, b] of [[r0, r1], [r1, r2]]) {
      const n = b[i].clone().sub(a[i]).cross(a[j].clone().sub(a[i])).normalize();
      const out = [Z, Z, X, NZ, NX][i];
      if (n.dot(out) < 0) n.negate();
      body.face([a[i], a[j], b[j], b[i]], footI[i], footUV[i], n);
    }
  }
  body.face(r0, base, uvXZ, NY);
  body.face([r2[0], r2[1], r2[2], V(W, UNDER, ZF), V(-W, UNDER, ZF)], front, uvXY, Z,
    [rect(oven, ZF), rect(cup, ZF)]);
  body.face([V(-W, FOOT, ZF), V(-W, FOOT, ZB), V(-W, UNDER, ZB), V(-W, UNDER, ZF)], sideL, uvZY, NX);
  body.face([V(W, FOOT, ZF), V(W, FOOT, ZB), V(W, UNDER, ZB), V(W, UNDER, ZF)], sideR, uvZY, X);
  body.face([V(-W, FOOT, ZB), V(W, FOOT, ZB), V(W, UNDER, ZB), V(-W, UNDER, ZB)], backC, uvXY, NZ);

  // cupboard inside
  const CB = -0.06, { x0: a0, x1: a1, y0: b0, y1: b1 } = cup;
  body.face([V(a0, b0, CB), V(a1, b0, CB), V(a1, b1, CB), V(a0, b1, CB)], inB, uvXY, Z);
  body.face([V(a0, b0, ZF), V(a0, b0, CB), V(a0, b1, CB), V(a0, b1, ZF)], inL, uvZY, X);
  body.face([V(a1, b0, ZF), V(a1, b0, CB), V(a1, b1, CB), V(a1, b1, ZF)], inR, uvZY, NX);
  body.face([V(a0, b0, ZF), V(a1, b0, ZF), V(a1, b0, CB), V(a0, b0, CB)], inF, uvXZ, Y);
  body.face([V(a0, b1, ZF), V(a1, b1, ZF), V(a1, b1, CB), V(a0, b1, CB)], inT, uvXZ, NY);

  // worktop
  const hole = ringPts(V(sink.x, TOPY, sink.z), X, NZ, sink.r, 16);
  body.face([V(-0.3, TOPY, 0.15), V(0.3, TOPY, 0.15), V(0.3, TOPY, ZBF), V(-0.3, TOPY, ZBF)], top, uvXZ, Y, [hole]);
  const slab = (x0, z0, x1, z1, isl, uv, n) => body.face(
    [V(x0, UNDER, z0), V(x1, UNDER, z1), V(x1, TOPY, z1), V(x0, TOPY, z0)], isl, uv, n);
  slab(-0.3, 0.15, 0.3, 0.15, edgeF, uvXY, Z);
  slab(-0.3, 0.15, -0.3, ZB, edgeL, uvZY, NX);
  slab(0.3, 0.15, 0.3, ZB, edgeR, uvZY, X);
  slab(-0.3, ZB, 0.3, ZB, edgeB, uvXY, NZ);
  body.face([V(-0.3, UNDER, ZB), V(-W, UNDER, ZB), V(-W, UNDER, ZF), V(W, UNDER, ZF), V(W, UNDER, ZB),
    V(0.3, UNDER, ZB), V(0.3, UNDER, 0.15), V(-0.3, UNDER, 0.15)], under, uvXZ, NY);

  // back board with a low arched top
  const outline = [[-0.29, TOPY], [0.29, TOPY], [0.29, 0.838], [0.268, 0.866], [0.165, 0.886], [0.058, 0.899],
    [-0.058, 0.899], [-0.165, 0.886], [-0.268, 0.866], [-0.29, 0.838]];
  body.face(outline.map(([x, y]) => V(x, y, ZBF)), board, uvXY, Z);
  body.face(outline.map(([x, y]) => V(x, y, ZB)), boardB, uvXY, NZ);
  let run = 0;
  for (let i = 1; i < outline.length; i++) {
    const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % outline.length];
    const l = Math.hypot(bx - ax, by - ay), s = run;
    const n = V(by - ay, -(bx - ax), 0).normalize();
    body.face([V(ax, ay, ZBF), V(bx, by, ZBF), V(bx, by, ZB), V(ax, ay, ZB)], rim,
      (p) => [s + Math.hypot(p.x - ax, p.y - ay), p.z - ZB], n);
    run += l;
  }

  // shelf brackets: one still carries the shelf, the other is left bare
  for (const bx of [-0.235, 0.215]) {
    const tri = (x) => [V(x, shelfY, ZBF), V(x, shelfY, ZBF + 0.052), V(x, shelfY - 0.05, ZBF)];
    const l = tri(bx - 0.007), r = tri(bx + 0.007);
    body.face(l, brk, uvZY2(-0.1, shelfY - 0.05), NX);
    body.face(r, brk, uvZY2(-0.1, shelfY - 0.05), X);
    body.face([l[1], r[1], r[2], l[2]], brk, (p) => [p.x - bx, (p.y - shelfY + 0.05)], V(0, -0.72, 0.69));
    body.face([l[0], r[0], r[1], l[1]], brk, (p) => [p.x - bx, p.z - ZBF], Y);
  }
  function uvZY2(u, v) { return (p) => [(ZBF - p.z) * 1 + 0.052 - 0.06, p.y - v]; }

  // lower hinge still holding
  const hinge = new Part();
  tube(hinge, [V(cup.x1 + 0.004, HY - 0.028, ZF + 0.006), V(cup.x1 + 0.004, HY + 0.028, ZF + 0.006)], 0.0075, 5, steelT);
  group.add(body.mesh("unit", paint));
  group.add(hinge.mesh("hinge", metal));

  // ---------- oven door ----------
  const od = new Part(), OZ = 0.135;
  const c = 0.02;
  const wpts = (z, grow = 0) => [
    [win.x0 + c, win.y0 - grow], [win.x1 - c, win.y0 - grow], [win.x1 + grow, win.y0 + c], [win.x1 + grow, win.y1 - c],
    [win.x1 - c, win.y1 + grow], [win.x0 + c, win.y1 + grow], [win.x0 - grow, win.y1 - c], [win.x0 - grow, win.y0 + c],
  ].map(([x, y]) => V(x, y, z));
  od.face(rect(oven, OZ), ovenF, uvXY, Z, [wpts(OZ, 0.004)]);
  const wo = wpts(OZ, 0.004), wi = wpts(0.128);
  const mid = V((win.x0 + win.x1) / 2, (win.y0 + win.y1) / 2, OZ);
  let along = 0;
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, s = along, l = wo[i].distanceTo(wo[j]);
    const n = mid.clone().sub(wo[i].clone().add(wo[j]).multiplyScalar(0.5)).normalize().multiplyScalar(0.7).add(V(0, 0, 0.7));
    od.face([wo[i], wo[j], wi[j], wi[i]], lip, (p) => [s + p.distanceTo(wo[i]) * 0.9, (OZ - p.z) * 1.4], n.normalize());
    along += l;
  }
  od.face(wi, glass, uvXY, Z);
  const edgesOf = (part, r, z0, z1) => {
    const pts = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];
    const ns = [NY, X, Y, NX];
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % 4];
      part.face([V(ax, ay, z1), V(bx, by, z1), V(bx, by, z0), V(ax, ay, z0)], lip,
        (p) => [Math.hypot(p.x - ax, p.y - ay) + i * 0.09, (z1 - p.z) * 0.9], ns[i]);
    }
  };
  edgesOf(od, oven, ZF, OZ);
  group.add(od.mesh("oven_door", paint, V(oven.x0, oven.y0, ZF)));
  const oh = new Part(), hy = 0.355;
  tube(oh, [V(-0.208, hy, OZ), V(-0.19, hy, OZ + 0.022), V(-0.09, hy, OZ + 0.022), V(-0.072, hy, OZ)], 0.0085, 4, steelT, false);
  group.add(oh.mesh("oven_handle", metal));

  // ---------- cupboard door, sagging from the lower hinge ----------
  const cd = new Part(), ch = new Part();
  const T = 0.012;
  cd.face(rect(door, T), doorF, uvXY, Z);
  cd.face(rect(door, 0), doorB, uvXY, NZ);
  edgesOf(cd, door, 0, T);
  const hx = door.x0 + 0.034;
  tube(ch, [V(hx, 0.07, T), V(hx, 0.084, T + 0.02), V(hx, 0.138, T + 0.02), V(hx, 0.152, T)], 0.0075, 4, steelT, false);
  // drop the free corner until it meets the floor
  const reach = Math.hypot(door.x0, door.y0);
  const roll = Math.asin(HY / reach) - Math.atan2(-door.y0, -door.x0);
  const pivotD = V(cup.x1, HY, ZF + 0.002);
  const q = new THREE.Quaternion().setFromAxisAngle(Y, 0.065)
    .multiply(new THREE.Quaternion().setFromAxisAngle(Z, roll));
  const cupboard = cd.mesh("cupboard_door", paint);
  cupboard.position.copy(pivotD);
  cupboard.quaternion.copy(q);
  const ch2 = ch.mesh("handle", metal);
  cupboard.add(ch2);
  group.add(cupboard);

  // ---------- shelf, dropped at one end ----------
  const sh = new Part();
  const s0 = -0.255, s1 = 0.265, y0 = shelfY, y1 = shelfY + 0.016, z0 = ZBF + 0.001, z1 = ZBF + 0.072;
  sh.face([V(s0, y0, z1), V(s1, y0, z1), V(s1, y1, z1), V(s0, y1, z1)], shF, uvXY, Z);
  sh.face([V(s0, y1, z1), V(s1, y1, z1), V(s1, y1, z0), V(s0, y1, z0)], shT, uvXZ, Y);
  sh.face([V(s0, y0, z1), V(s1, y0, z1), V(s1, y0, z0), V(s0, y0, z0)], shU, uvXZ, NY);
  sh.face([V(s0, y0, z0), V(s1, y0, z0), V(s1, y1, z0), V(s0, y1, z0)], shU,
    (p) => [p.x, -(ZBF + 0.05) + (p.y - y0)], NZ);
  for (const [x, n] of [[s0, NX], [s1, X]]) {
    sh.face([V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0)], brk, (p) => [p.z - ZBF - 0.04, p.y - y0], n);
  }
  const shelf = sh.mesh("shelf", paint, pivot);
  shelf.rotation.z = -0.215;
  group.add(shelf);

  // ---------- hooks ----------
  const hooks = new Part();
  for (const x of [-0.19, -0.115, -0.04]) {
    tube(hooks, [V(x, 0.708, ZBF), V(x, 0.698, ZBF + 0.019), V(x, 0.666, ZBF + 0.022), V(x, 0.682, ZBF + 0.042)], 0.0048, 3, hookI);
  }
  group.add(hooks.mesh("hooks", metal));

  // ---------- knobs, one gone ----------
  knobX.forEach((kx, i) => {
    if (i === GONE) return;
    const k = new Part(), o = V(kx, KY, ZF), turn = [0.5, -0.9, 0, 2.2][i];
    const e1 = V(Math.cos(turn), Math.sin(turn), 0), e2 = V(-Math.sin(turn), Math.cos(turn), 0);
    const local = (p) => { const d = p.clone().sub(o); return [d.dot(e1), d.dot(e2)]; };
    band(k, o, e1, e2, Z, [0.022, 0], [0.019, 0.022], [1, 0.15], [1, 0.3], 10, knobS,
      (p) => [0.02 + (p.z - ZF) * 4, 0.012 + (p.x - kx) * 0.2]);
    k.face(ringPts(o.clone().addScaledVector(Z, 0.022), e1, e2, 0.019, 10), knobF, local, Z);
    group.add(k.mesh("knob_" + (i + 1), paint, o));
  });

  // ---------- hob rings ----------
  const hb = new Part();
  hobs.forEach((h, i) => {
    const o = V(h.x, TOPY, h.z);
    band(hb, o, X, NZ, Y, [HR, 0], [HR - 0.004, 0.007], [1, 0.3], [0.8, 0.6], 14, hobSide,
      (p) => [Math.atan2(p.z - h.z, p.x - h.x) * HR * 0.9 + 0.17, p.y - TOPY]);
    hb.face(ringPts(V(h.x, TOPY + 0.007, h.z), X, NZ, HR - 0.004, 14), hobIs[i], (p) => [p.x - h.x, h.z - p.z], Y);
  });
  group.add(hb.mesh("hob_rings", paint));

  // ---------- sink ----------
  const sk = new Part(), so = V(sink.x, TOPY, sink.z);
  const planar = (p) => [p.x - sink.x, sink.z - p.z];
  band(sk, so, X, NZ, Y, [sink.r, 0], [0.078, 0.007], [0.3, 1], [0, 1], 16, sinkI, planar);
  band(sk, so, X, NZ, Y, [0.078, 0.007], [0.064, -0.040], [-0.6, 0.8], [-1, 0.35], 16, sinkI, planar);
  sk.face(ringPts(V(sink.x, TOPY - 0.040, sink.z), X, NZ, 0.064, 16), sinkI, planar, Y);
  group.add(sk.mesh("sink", metal));

  // ---------- tap ----------
  const tp = new Part(), tz = -0.104;
  band(tp, V(sink.x, TOPY, tz), X, NZ, Y, [0.021, 0], [0.016, 0.016], [1, 0.3], [1, 0.3], 6, steelT,
    (p) => [0.12 + (p.x - sink.x), 0.008 + (p.y - TOPY)]);
  tp.face(ringPts(V(sink.x, TOPY + 0.016, tz), X, NZ, 0.016, 6), steelT, (p) => [0.2 + p.x - sink.x, 0.015 + (p.z - tz) * 0.8], Y);
  tube(tp, [V(sink.x, TOPY + 0.014, tz), V(sink.x, 0.618, tz), V(sink.x, 0.649, tz + 0.027), V(sink.x, 0.642, tz + 0.068),
    V(sink.x, 0.606, tz + 0.085)], 0.0105, 5, steelT);
  group.add(tp.mesh("tap", metal));

  return group;
}
