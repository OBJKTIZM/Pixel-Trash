import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

/* ---------- plan, metres ---------- */
const XL = -0.303, XR = 0.230;          // centrelines of the two arms
const ZB = -0.258, ZF = 0.268;          // back bar, arm ends
const TY = 0.141, TR = 0.022, BEND = 0.070;
const RR = 0.030;                       // roller radius
const XRL = XL + 0.072, XRR = XR - 0.072;
const WR = 0.043, WW = 0.036, TRAIL = 0.024, SW = 0.096, PY = 0.119;

/* ---------- texture atlas ---------- */
const S = 1024;
const A = {
  tube: [0, 0, 1024, 192],
  rollA: [0, 200, 508, 160], rollB: [516, 200, 508, 160],
  capA: [0, 368, 120, 120], capB: [128, 368, 120, 120],
  tread: [256, 368, 504, 64], hub: [768, 368, 120, 120],
  cheek: [256, 440, 96, 128], swivel: [368, 440, 256, 56], stub: [640, 440, 64, 64],
  plateA: [0, 576, 240, 240], plateB: [256, 576, 240, 240],
  endR: [512, 576, 248, 112], endL: [768, 576, 248, 112], endO: [512, 700, 248, 112], edge: [768, 700, 248, 40],
  pad: [0, 840, 176, 176], arm: [192, 840, 320, 64], rat: [528, 840, 160, 128], dark: [704, 840, 48, 48],
};

function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - i), v = s(y - j), w = s(z - k);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
// ragged noise, about -0.5..0.5; p in metres
const fbm = (p, f) => (noise(p[0] * f, p[1] * f, p[2] * f) * 0.55 +
  noise(p[0] * f * 2.7 + 9, p[1] * f * 2.7, p[2] * f * 2.7) * 0.3 +
  noise(p[0] * f * 7 + 31, p[1] * f * 7, p[2] * f * 7) * 0.15) - 0.5;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

const BLUE = hex(0x4b5866), BLUE_DK = hex(0x3b4652), STEEL = hex(0x5d5b57), WORN = hex(0x706d68),
  BARE = hex(0x5c5a56), BLACK = hex(0x363533), RUBBER = hex(0x302f2e), RUST = hex(0x5f4636), RUST_L = hex(0x6b5140), RUST_D = hex(0x55402f);

// rust laid over a base: t is how far inside the rusty zone (soft ragged edge)
function rust(c, p, m) {
  if (m <= 0) return c;
  const tone = mix(RUST_D, RUST_L, sm(-0.22, 0.22, fbm([p[0] + 3, p[1], p[2]], 55)));
  const pit = noise(p[0] * 420, p[1] * 420, p[2] * 420) > 0.74 ? 0.86 : 1;
  const r = mix(tone, RUST, 0.3).map((v) => v * pit);
  return mix(c, r, m);
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#4b5866"; g.fillRect(0, 0, S, S);
  const img = g.getImageData(0, 0, S, S), d = img.data;
  // fn(u, v) -> [colour, noise position]; u left to right, v bottom to top
  const region = (name, fn) => {
    const [x0, y0, w, h] = A[name];
    const pad = 4;
    for (let y = y0 - pad; y < y0 + h + pad; y++) for (let x = x0 - pad; x < x0 + w + pad; x++) {
      if (x < 0 || y < 0 || x >= S || y >= S) continue;
      const u = Math.min(1, Math.max(0, (x - x0 + 0.5) / w)), v = Math.min(1, Math.max(0, 1 - (y - y0 + 0.5) / h));
      const [c, p] = fn(u, v);
      // fine grain and slow unevenness
      const grain = (hash(x >> 1, y >> 1, 7) - 0.5) * 0.055 + (hash(x, y, 11) - 0.5) * 0.02;
      const slow = fbm(p, 14) * 0.13;
      const k = 1 + grain + slow, i = (y * S + x) * 4;
      d[i] = c[0] * k; d[i + 1] = c[1] * k; d[i + 2] = c[2] * k; d[i + 3] = 255;
    }
  };

  // frame tube: u along its length, v round it (0.25 = top)
  const LEN = 1.52;
  region("tube", (u, v) => {
    const s = u * LEN, a = v * TAU, p = [s, Math.cos(a) * TR, Math.sin(a) * TR];
    let c = BLUE;
    const fromTop = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
    // where hands, boots and tyres passed: front of both arms, middle of the back bar
    const where = Math.max(sm(0.34, 0.06, Math.abs(s - 0.1)), sm(0.36, 0.08, Math.abs(s - 0.76)), sm(0.34, 0.06, Math.abs(s - 1.39)));
    const half = 0.54 * where + fbm(p, 45) * 0.4;
    const w = sm(half + 0.2, half - 0.14, fromTop) * sm(0.0, 0.25, where);
    c = mix(c, mix(hex(0x6d6b67), hex(0x7b7870), sm(-0.25, 0.3, fbm(p, 26))), w * 0.96);
    // a brown bloom low on the two bends
    const bend = Math.max(sm(0.11, 0.0, Math.abs(s - 0.45)), sm(0.11, 0.0, Math.abs(s - 1.07)));
    const under = sm(1.5, 2.9, fromTop);
    c = rust(c, p, sm(0.5, 0.75, bend * under + fbm(p, 34) * 0.9) * 0.85);
    return [c, p];
  });

  // rollers: u from the back end to the front, v round
  const roller = (name, seed, endK) => region(name, (u, v) => {
    const s = u * 0.5, a = v * TAU, p = [s + seed, Math.cos(a) * RR, Math.sin(a) * RR];
    let c = STEEL;
    c = mix(c, WORN, sm(0.17, 0.05, Math.abs(s - 0.26) + fbm(p, 20) * 0.08) * 0.75);
    const e = Math.min(s * 1.15, (0.5 - s) / endK);
    const reach = 0.074 + fbm(p, 30) * 0.075;
    c = mix(c, RUST_L, sm(reach + 0.085, reach - 0.02, e) * 0.5);
    c = rust(c, p, sm(reach + 0.04, reach - 0.035, e) * 0.95);
    return [c, p];
  });
  roller("rollA", 0, 1.1);
  roller("rollB", 2, 1.3);
  const cap = (name, seed, k) => region(name, (u, v) => {
    const x = (u - 0.5) * 2, y = (v - 0.5) * 2, r = Math.hypot(x, y), p = [x * RR + seed, y * RR, 0];
    let c = mix(STEEL, BARE, 0.4);
    c = rust(c, p, sm(0.25, 0.75, r + fbm(p, 60) * 1.1) * k);
    if (r < 0.62 && r > 0.5) c = c.map((q) => q * (y > 0 ? 0.72 : 1.14));
    if (r < 0.3) c = mix(c, BLACK, sm(0.3, 0.24, r) * 0.8);
    return [c, p];
  });
  cap("capA", 0, 0.95);
  cap("capB", 4, 0.9);

  // caster wheel: tread has a centre groove and two soft shoulders
  region("tread", (u, v) => {
    const p = [u * 0.28, v * WW, 0];
    let c = RUBBER;
    if (Math.abs(v - 0.5) < 0.07) c = c.map((q) => q * 0.66);
    else if (Math.abs(v - 0.62) < 0.05) c = c.map((q) => q * 1.2);
    if (v < 0.1 || v > 0.9) c = c.map((q) => q * 1.18);
    c = mix(c, hex(0x6d675d), sm(0.0, 0.3, fbm(p, 30)) * 0.22);
    return [c, p];
  });
  region("hub", (u, v) => {
    const x = (u - 0.5) * 2, y = (v - 0.5) * 2, r = Math.hypot(x, y), p = [x * WR, y * WR, 1];
    let c = BLACK;
    if (r > 0.64) c = RUBBER.map((q) => q * (r > 0.9 ? 1.2 : 1));
    else if (r > 0.54) c = RUBBER.map((q) => q * (y > 0 ? 0.6 : 1.45));
    else if (r > 0.25) c = BLACK.map((q) => q * 1.22);
    if (r <= 0.25) c = r > 0.18 ? BLACK.map((q) => q * (y > 0 ? 1.6 : 0.65)) : BARE;
    c = mix(c, hex(0x6d675d), sm(0.0, 0.35, fbm(p, 35)) * 0.2);
    return [c, p];
  });
  region("cheek", (u, v) => {
    const p = [u * 0.06, v * 0.08, 2];
    let c = BLACK.map((q) => q * 1.08);
    if (u < 0.09 || u > 0.91) c = c.map((q) => q * 1.4);
    const bolt = Math.hypot((u - 0.5) * 0.06, (v - 0.16) * 0.075);
    if (bolt < 0.0085) c = bolt < 0.006 ? BARE : BLACK.map((q) => q * 0.6);
    c = rust(c, p, sm(0.12, 0.34, fbm(p, 40) + (v - 0.75) * 0.5) * 0.7);
    return [c, p];
  });
  region("swivel", (u, v) => {
    const p = [u * 0.2, v * 0.026, 3];
    let c = BARE.map((q) => q * 0.86);
    if (Math.abs(v - 0.45) < 0.09) c = BLACK.map((q) => q * 0.75);
    else if (Math.abs(v - 0.62) < 0.08) c = c.map((q) => q * 1.2);
    c = rust(c, p, sm(0.0, 0.3, fbm(p, 50) + (v - 0.7) * 0.6) * 0.75);
    return [c, p];
  });
  region("stub", (u, v) => { const p = [u * 0.03, v * 0.03, 4]; return [rust(BARE, p, sm(0, 0.3, fbm(p, 90)) * 0.7), p]; });

  // corner plates: v = 0 and u = 0 are the outer edges
  const plate = (name, seed) => region(name, (u, v) => {
    const p = [u * 0.096 + seed, v * 0.096, 5];
    let c = BLUE;
    const edge = Math.min(u, v, 1 - u, 1 - v);
    const corner = Math.hypot(u, v);
    const reach = 0.07 + sm(1.0, 0.15, corner) * 0.34 + fbm(p, 55) * 0.34;
    if (edge < 0.035) c = c.map((q) => q * 1.14);
    c = mix(c, RUST_L, sm(reach + 0.16, reach, edge) * 0.4);
    let m = sm(reach + 0.035, reach - 0.045, edge);
    for (const [bx, by] of [[0.17, 0.17], [0.83, 0.17], [0.17, 0.83], [0.83, 0.83]]) {
      const r = Math.hypot(u - bx, v - by);
      m = Math.max(m, sm(0.15, 0.08, r + fbm(p, 90) * 0.12));
    }
    c = rust(c, p, m);
    for (const [bx, by] of [[0.17, 0.17], [0.83, 0.17], [0.17, 0.83], [0.83, 0.83]]) {
      const r = Math.hypot(u - bx, v - by);
      if (r < 0.085) c = mix(c, r > 0.062 ? RUST_D.map((q) => q * 0.75) : (v > by ? WORN.map((q) => q * 0.88) : BARE.map((q) => q * 0.8)), 0.85);
    }
    return [c, p];
  });
  plate("plateA", 0);
  plate("plateB", 1);

  // end plates of the open side (0.127 x 0.062 m), u outward
  const endPlate = (name, mode, seed) => region(name, (u, v) => {
    const p = [u * 0.127 + seed, v * 0.062, 6];
    let c = BLUE;
    const edge = Math.min(u * 0.127, v * 0.062, (1 - u) * 0.127, (1 - v) * 0.062);
    if (edge < 0.0035) c = mix(c, WORN, 0.3 + (v > 0.5 ? 0.4 : 0));
    else if (v < 0.09) c = BLUE_DK;
    // roller axle: a pinned boss, or the empty socket it came out of
    const r = Math.hypot(u * 0.127 - 0.032, (v - 0.5) * 0.062);
    if (mode === "socket") {
      if (r < 0.019) c = BARE.map((q) => q * (v > 0.5 ? 0.72 : 1.15));
      if (r < 0.012) c = hex(0x262422).map((q) => q * (v > 0.45 ? 0.9 : 1.3));
    } else {
      if (r < 0.012) c = BARE.map((q) => q * (v > 0.5 ? 1.18 : 0.72));
      if (r < 0.006) c = BLACK.map((q) => q * 1.1);
    }
    return [c, p];
  });
  endPlate("endR", "pin", 0);
  endPlate("endL", "socket", 1);
  // outer face of an end plate: a welded boss where the tube meets it, pin head at the roller
  region("endO", (u, v) => {
    const p = [u * 0.127, v * 0.062, 7];
    let c = BLUE;
    const edge = Math.min(u * 0.127, v * 0.062, (1 - u) * 0.127, (1 - v) * 0.062);
    if (edge < 0.0035) c = mix(c, WORN, v > 0.5 ? 0.6 : 0.2);
    const r = Math.hypot(u * 0.127 - 0.032, (v - 0.5) * 0.062);
    c = mix(c, hex(0x57524a), sm(0.45, 0.0, v + fbm(p, 45) * 0.5) * 0.45);
    if (r < 0.011) c = r > 0.0085 ? BLUE_DK.map((q) => q * 0.8) : mix(BARE, WORN, v > 0.5 ? 1 : 0).map((q) => q * (v > 0.5 ? 1 : 0.85));
    return [c, p];
  });
  region("edge", (u, v) => {
    const p = [u * 0.127, v * 0.024, 8];
    let c = BLUE;
    if (v < 0.14 || v > 0.86) c = mix(c, WORN, 0.45);
    return [c, p];
  });

  // pedal pad: ribbed dark steel
  region("pad", (u, v) => {
    const p = [u * 0.072, v * 0.092, 9];
    let c = BLACK.map((q) => q * 1.15);
    const t = (v * 6) % 1;
    if (u > 0.12 && u < 0.88 && v > 0.08 && v < 0.92) c = c.map((q) => q * (t < 0.22 ? 1.45 : t < 0.45 ? 0.68 : 1));
    if (Math.min(u, v, 1 - u, 1 - v) < 0.05) c = c.map((q) => q * 1.3);
    return [c, p];
  });
  region("arm", (u, v) => {
    const p = [u * 0.14, v * 0.03, 10];
    let c = BLUE_DK.map((q) => q * 1.08);
    if (v < 0.12 || v > 0.88) c = mix(c, WORN, 0.35);
    const r = Math.hypot((u - 0.9) * 0.15, (v - 0.5) * 0.026);
    if (r < 0.01) c = r > 0.0072 ? BLACK.map((q) => q * 0.8) : BARE.map((q) => q * (v > 0.5 ? 1.2 : 0.8));
    return [c, p];
  });
  region("rat", (u, v) => {
    const p = [u * 0.09, v * 0.05, 11];
    let c = mix(BARE, BLACK, 0.45);
    if (v > 0.8) c = mix(c, WORN, 0.8);
    const r = Math.hypot((u - 0.5) * 0.092, (v - 0.3) * 0.05);
    if (r < 0.011) c = r > 0.008 ? BLACK : WORN.map((q) => q * (v > 0.3 ? 1 : 0.75));
    return [c, p];
  });
  region("dark", () => [BLACK, [0, 0, 12]]);

  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- geometry ---------- */
class Mesh {
  constructor(name) { this.name = name; this.p = []; this.n = []; this.t = []; }
  // points, one normal per point, uv 0..1 inside an atlas region
  tri(pts, ns, uvs, name) {
    const [x, y, w, h] = A[name];
    const f = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0]));
    const order = f.dot(ns[0].clone().add(ns[1]).add(ns[2])) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) {
      this.p.push(pts[i].clone()); this.n.push(ns[i].clone().normalize());
      this.t.push((x + uvs[i][0] * w) / S, 1 - (y + (1 - uvs[i][1]) * h) / S);
    }
  }
  quad(pts, ns, uvs, name) {
    for (const i of [[0, 1, 2], [0, 2, 3]]) this.tri(i.map((k) => pts[k]), i.map((k) => ns[k]), i.map((k) => uvs[k]), name);
  }
  flat(pts, n, uvs, name) {
    for (let i = 1; i + 1 < pts.length; i++) this.tri([pts[0], pts[i], pts[i + 1]], [n, n, n], [uvs[0], uvs[i], uvs[i + 1]], name);
  }
  build(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.flatMap((v) => v.toArray()), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n.flatMap((v) => v.toArray()), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = this.name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}
const UVQ = [[0, 0], [1, 0], [1, 1], [0, 1]];

function frameFor(axis) {
  const a = axis.clone().normalize();
  let up = V(0, 1, 0); if (Math.abs(a.y) > 0.95) up = V(1, 0, 0);
  const e2 = up.clone().addScaledVector(a, -up.dot(a)).normalize();   // "up" across the axis
  const e1 = new THREE.Vector3().crossVectors(a, e2).normalize();
  return [a, e1, e2];
}
// cylinder from p0 to p1; a vertex sits at the bottom
function cyl(m, p0, p1, r, sides, side, cap0, cap1) {
  const [a, e1, e2] = frameFor(p1.clone().sub(p0));
  const dir = (i) => { const q = -Math.PI / 2 + (i / sides) * TAU; return e1.clone().multiplyScalar(Math.cos(q)).addScaledVector(e2, Math.sin(q)); };
  for (let i = 0; i < sides; i++) {
    const d0 = dir(i), d1 = dir(i + 1);
    const v0 = i / sides - 0.25 + (i / sides < 0.25 ? 1 : 0);
    let va = v0, vb = v0 + 1 / sides;
    if (vb > 1.0001) { va -= 1; vb -= 1; }
    va = Math.max(0, va);
    m.quad([p0.clone().addScaledVector(d0, r), p1.clone().addScaledVector(d0, r), p1.clone().addScaledVector(d1, r), p0.clone().addScaledVector(d1, r)],
      [d0, d0, d1, d1], [[0, va], [1, va], [1, vb], [0, vb]], side);
  }
  for (const [c, name, n] of [[p0, cap0, a.clone().negate()], [p1, cap1, a]]) {
    if (!name) continue;
    const pts = [], uvs = [];
    for (let i = 0; i < sides; i++) {
      const q = -Math.PI / 2 + (i / sides) * TAU;
      pts.push(c.clone().addScaledVector(dir(i), r));
      uvs.push([0.5 + 0.5 * Math.cos(q), 0.5 + 0.5 * Math.sin(q)]);
    }
    m.flat(pts, n, uvs, name);
  }
}

function frameTube(m) {
  const c = Math.SQRT1_2;
  const path = [
    V(XL, TY, ZF), V(XL, TY, ZB + BEND), V(XL + BEND * (1 - c), TY, ZB + BEND * (1 - c)), V(XL + BEND, TY, ZB),
    V(XR - BEND, TY, ZB), V(XR - BEND * (1 - c), TY, ZB + BEND * (1 - c)), V(XR, TY, ZB + BEND), V(XR, TY, ZF)];
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const up = V(0, 1, 0), N = 8;
  const rings = path.map((p, i) => {
    const t0 = i ? p.clone().sub(path[i - 1]).normalize() : null;
    const t1 = i < path.length - 1 ? path[i + 1].clone().sub(p).normalize() : null;
    const t = (t0 || t1).clone().add(t1 || t0).normalize();
    const side = new THREE.Vector3().crossVectors(t, up).normalize();
    const miter = 1 / Math.max(0.5, t.dot(t0 || t1));
    return Array.from({ length: N }, (_, k) => {
      const q = (k / N) * TAU;
      const n = side.clone().multiplyScalar(Math.cos(q)).addScaledVector(up, Math.sin(q));
      const off = side.clone().multiplyScalar(Math.cos(q) * TR * miter).addScaledVector(up, Math.sin(q) * TR);
      return { p: p.clone().add(off), n };
    });
  });
  const total = len[len.length - 1];
  for (let i = 0; i + 1 < path.length; i++) for (let k = 0; k < N; k++) {
    const a = rings[i][k], b = rings[i + 1][k], cc = rings[i + 1][(k + 1) % N], d = rings[i][(k + 1) % N];
    const u0 = len[i] / total, u1 = len[i + 1] / total;
    m.quad([a.p, b.p, cc.p, d.p], [a.n, b.n, cc.n, d.n], [[u0, k / N], [u1, k / N], [u1, (k + 1) / N], [u0, (k + 1) / N]], "tube");
  }
}

// box from 8 corners given by half axes; faces: {px,nx,py,ny,pz,nz} -> region name
function box(m, c, ax, ay, az, faces) {
  const P = (x, y, z) => c.clone().addScaledVector(ax, x).addScaledVector(ay, y).addScaledVector(az, z);
  const F = {
    px: [[P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], ax],
    nx: [[P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], ax.clone().negate()],
    py: [[P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], ay],
    ny: [[P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], ay.clone().negate()],
    pz: [[P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], az],
    nz: [[P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)], az.clone().negate()],
  };
  for (const k in faces) {
    const [pts, n] = F[k];
    let name = faces[k], uvs = UVQ;
    if (Array.isArray(name)) [name, uvs] = name;
    m.flat(pts, n.clone().normalize(), uvs, name);
  }
}

// swivel caster: swivel axis at (x, z), wheel trailing toward yaw
function caster(name, x, z, yaw, bend) {
  const m = new Mesh(name);
  const f = V(Math.cos(yaw), 0, Math.sin(yaw));        // trail direction
  const ax = V(-Math.sin(yaw), 0, Math.cos(yaw));      // axle
  const hub = V(x, WR, z).addScaledVector(f, TRAIL);
  cyl(m, hub.clone().addScaledVector(ax, -WW / 2), hub.clone().addScaledVector(ax, WW / 2), WR, 12, "tread", "hub", "hub");
  for (const s of [-1, 1]) {
    const o = ax.clone().multiplyScalar(s * (WW / 2 + 0.004));
    const P = (along, y) => V(x, y, z).addScaledVector(f, along).add(o);
    m.flat([P(-0.031, SW + 0.004), P(TRAIL - 0.013, WR - 0.011), P(TRAIL + 0.014, WR - 0.011), P(0.031, SW + 0.004)],
      ax.clone().multiplyScalar(s), [[0, 1], [0.2, 0], [0.8, 0], [1, 1]], "cheek");
  }
  if (bend) {
    // fork and wheel wrenched over, under the frame
    const piv = V(x, SW, z), dir = V(1, 0, -0.45).normalize();
    const axis = V(0, -1, 0).cross(dir).normalize();
    const q = new THREE.Quaternion().setFromAxisAngle(axis, bend);
    m.p.forEach((v) => v.sub(piv).applyQuaternion(q).add(piv));
    m.n.forEach((v) => v.applyQuaternion(q));
  }
  // swivel race stays square to its plate
  cyl(m, V(x, SW - 0.002, z), V(x, PY, z), 0.033, 5, "swivel", null, null);
  return m;
}

export default function make() {
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.22, side: THREE.DoubleSide });

  const frame = new Mesh("frame");
  frameTube(frame);

  // corner plates, one sheet each; u,v = 0 at the outer corner
  const corners = [
    ["caster_back_left", XL + 0.040, ZB + 0.043, 1, 1, 0.55, "plateA"],
    ["caster_back_right", XR - 0.040, ZB + 0.043, -1, 1, 2.45, "plateB"],
    ["caster_front_left", XL + 0.040, 0.214, 1, -1, -1.9, "plateB"],
    ["caster_front_right", XR - 0.040, 0.214, -1, -1, -2.3, "plateA"],
  ];
  const casters = corners.map(([name, x, z, sx, sz, yaw, pl], i) => {
    const h = 0.055;
    frame.flat([V(x - sx * h, PY, z - sz * h), V(x + sx * h, PY, z - sz * h), V(x + sx * h, PY, z + sz * h), V(x - sx * h, PY, z + sz * h)],
      V(0, 1, 0), UVQ, pl);
    return caster(name, x, z, yaw, i === 2 ? 0.8 : 0);
  });

  // end plates closing the arm tips and carrying the rollers
  const endPlate = (xArm, s, inner) => {
    const outer = xArm + s * 0.022, in_ = xArm - s * 0.105;
    const cx = (outer + in_) / 2;
    const u = [[0, 0], [1, 0], [1, 1], [0, 1]], um = [[1, 0], [0, 0], [0, 1], [1, 1]];
    // inner face: u = 0 at the free (roller) end
    box(frame, V(cx, TY, ZF + 0.000), V(0.0635, 0, 0), V(0, 0.031, 0), V(0, 0, 0.012), {
      nz: [inner, s > 0 ? u : um], pz: ["endO", s > 0 ? u : um], py: "edge", px: "edge", nx: "edge",
    });
  };
  endPlate(XR, 1, "endR");
  endPlate(XL, -1, "endL");

  // ratchet pedal on the right side
  const pedal = new Mesh("pedal");
  {
    // toothed quadrant welded to the arm
    const x0 = XR + 0.018, x1 = XR + 0.032, zc = 0.055;
    const prof = [[-0.040, 0.128], [0.046, 0.128], [0.048, 0.170], [0.028, 0.164], [0.024, 0.181], [0.004, 0.165], [-0.002, 0.182], [-0.034, 0.160]];
    const uv = prof.map(([z, y]) => [(z + 0.040) / 0.086, (y - 0.128) / 0.054]);
    const P = (x, [z, y]) => V(x, y, zc + z);
    pedal.flat(prof.map((p) => P(x1, p)), V(1, 0, 0), uv, "rat");
    pedal.flat(prof.map((p) => P(x0, p)), V(-1, 0, 0), uv, "rat");
    prof.forEach((p, i) => {
      const q = prof[(i + 1) % prof.length];
      let n = V(0, -(q[0] - p[0]), q[1] - p[1]).normalize();
      if (n.dot(V(0, (p[1] + q[1]) / 2 - 0.150, (p[0] + q[0]) / 2)) < 0) n.negate();
      pedal.flat([P(x0, p), P(x1, p), P(x1, q), P(x0, q)], n, UVQ, "rat");
    });
    // lever from the pivot back to the foot pad
    const a = V(XR + 0.043, 0.142, zc + 0.012), b = V(XR + 0.056, 0.161, -0.085);
    const d = a.clone().sub(b), [dn, e1, e2] = frameFor(d);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const along = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const half = d.length() / 2 + 0.012;
    const X = e1.clone().multiplyScalar(e1.x < 0 ? -0.011 : 0.011), Y = e2.clone().multiplyScalar(0.012), Z = dn.clone().multiplyScalar(half);
    const P2 = (x, y, z) => mid.clone().addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z);
    for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = sx ? X.clone().multiplyScalar(sx) : Y.clone().multiplyScalar(sy);
      const c = sx ? [P2(sx, -1, -1), P2(sx, -1, 1), P2(sx, 1, 1), P2(sx, 1, -1)] : [P2(-1, sy, -1), P2(-1, sy, 1), P2(1, sy, 1), P2(1, sy, -1)];
      pedal.flat(c, n.normalize(), along, sx ? "arm" : "edge");
    }
    // pad
    box(pedal, V(XR + 0.063, 0.166, -0.103), V(0.037, 0, 0), V(0, 0.0065, 0.0012), V(0, -0.0085, 0.046),
      { py: "pad", px: "edge", nx: "edge", pz: "edge", nz: "edge" });
  }

  // standing roller: front end hidden in its plate, back end in the back bar
  const rr = new Mesh("roller_right");
  cyl(rr, V(XRR, TY, ZB + 0.012), V(XRR, TY, ZF - 0.012), RR, 14, "rollA", "capA", null);

  const fixed = [frame, pedal, rr, ...casters];

  // knocked-out roller: back end still in the bar, front end down on the floor
  const P0 = V(XRL, TY, ZB + 0.02);
  const L = 0.488, xEnd = XRL + 0.165;
  let rl, yEnd = RR;
  for (let i = 0; i < 4; i++) {
    const dx = xEnd - P0.x, dy = yEnd - P0.y;
    const end = V(xEnd, yEnd, P0.z + Math.sqrt(L * L - dx * dx - dy * dy));
    rl = new Mesh("roller_left");
    cyl(rl, P0, end, RR, 14, "rollB", "capA", "capB");
    const d = end.clone().sub(P0).normalize();
    const lowest = Math.min(...rl.p.map((v) => v.y));
    cyl(rl, end.clone(), end.clone().addScaledVector(d, 0.022), 0.009, 4, "stub", null, "stub");
    yEnd -= lowest;
  }

  const group = new THREE.Group();
  group.name = "wheel_dolly";
  const all = [...fixed, rl];
  const bb = new THREE.Box3().setFromPoints(all.flatMap((m) => m.p));
  const off = V(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  all.forEach((m) => { m.p.forEach((v) => v.add(off)); group.add(m.build(mat)); });
  return group;
}
