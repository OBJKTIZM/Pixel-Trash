import * as THREE from "three";

// A benchtop school centrifuge, found as junk. Metres, Y up, front +Z.
// One lofted body with its bowl, a domed lid on its hinge, a swing-bucket rotor.

const TEX = 1024;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- sizes
const BOWL = { z: -0.042 };                       // bowl centre
const HINGE = V(0, 0.199, -0.195);
const LID_OPEN = THREE.MathUtils.degToRad(60);

// body rings, bottom to top: height, half width, front z, back z, corner radius, v (0..1 up the wall)
const WALL = [
  { y: 0.012, w: 0.159, f: 0.199, b: -0.199, r: 0.036, v: 0.0 },
  { y: 0.027, w: 0.170, f: 0.210, b: -0.210, r: 0.046, v: 0.085 },
  { y: 0.066, w: 0.170, f: 0.210, b: -0.210, r: 0.046, v: 0.27 },
  { y: 0.170, w: 0.168, f: 0.137, b: -0.208, r: 0.046, v: 0.89 },
  { y: 0.188, w: 0.156, f: 0.120, b: -0.197, r: 0.042, v: 1.0 },
];
const N = 18;

// 18 points: left middle, front-left corner, front-right corner, right middle, back-right, back-left
function outline(s) {
  const p = [];
  const xi = s.w - s.r, zf = s.f - s.r, zb = s.b + s.r, zm = (s.f + s.b) / 2;
  const corner = (cx, cz, a0) => {
    for (let i = 0; i < 4; i++) {
      const a = THREE.MathUtils.degToRad(a0 - i * 30);
      p.push(V(cx + Math.cos(a) * s.r, s.y, cz + Math.sin(a) * s.r));
    }
  };
  p.push(V(-s.w, s.y, zm));
  corner(-xi, zf, 180);
  corner(xi, zf, 90);
  p.push(V(s.w, s.y, zm));
  corner(xi, zb, 0);
  corner(-xi, zb, -90);
  return p;
}

// perimeter positions, measured once on the widest ring
const PERI = (() => {
  const p = outline(WALL[1]);
  const s = [0];
  for (let k = 1; k <= N; k++) s.push(s[k - 1] + p[k % N].distanceTo(p[k - 1]));
  return { s, halfA: s[9], halfB: s[N] - s[9] };
})();

// texture layout (pixels)
const STRIP = { h: 250, b: 252 };                  // two wall strips
const wallPx = (k, v, half) => {
  const u = half === 0 ? PERI.s[k] / PERI.halfA : (PERI.s[k] - PERI.halfA) / PERI.halfB;
  return [2 + u * 1020, (half === 0 ? 0 : STRIP.b) + (1 - v) * (STRIP.h - 4) + 2];
};
const DECK = { x: 0, y: 506, s: 340 };             // top of body, seen from above (1000 px per metre)
const deckPx = (p) => [DECK.x + (p.x + 0.17) * 1000, DECK.y + (p.z + 0.21) * 1000];
const LIDO = { x: 344 + 162, y: 506 + 170 };       // lid outside, disc centre
const LIDI = { x: 672 + 162, y: 506 + 170 };       // lid inside, disc centre
const BOWLSTRIP = { x: 0, y: 850, w: 1024, h: 90 };
const R_METAL = { x: 0, y: 944, w: 300, h: 80 };   // bucket sides
const R_TOP = { x: 304, y: 944, w: 80, h: 80 };    // bucket mouth
const R_ROTOR = { x: 388, y: 944, w: 312, h: 80 }; // rusty steel
const R_KNOB = { x: 704, y: 944, w: 200, h: 80 };
const R_CAP = { x: 908, y: 944, w: 76, h: 80 };
const R_RUB = { x: 988, y: 944, w: 36, h: 80 };

// ---------------------------------------------------------------- geometry builder
class Part {
  constructor() { this.t = []; this.g = 0; }
  group() { this.g++; return this; }
  tri(a, b, c, ua, ub, uc) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-14) return;
    this.t.push({ p: [a, b, c], uv: [ua, ub, uc], n, g: this.g });
  }
  quad(a, b, c, d, ua, ub, uc, ud) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  geometry(crease = 50) {
    const cos = Math.cos(THREE.MathUtils.degToRad(crease));
    const key = (p, g) => `${g}|${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
    const map = new Map();
    for (const t of this.t) for (const p of t.p) {
      const k = key(p, t.g);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(t.n);
    }
    const pos = [], nor = [], uv = [];
    for (const t of this.t) {
      const fn = t.n.clone().normalize();
      for (let i = 0; i < 3; i++) {
        const n = V(0, 0, 0);
        for (const m of map.get(key(t.p[i], t.g))) if (fn.dot(m.clone().normalize()) > cos) n.add(m);
        n.normalize();
        pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
        nor.push(n.x, n.y, n.z);
        uv.push(t.uv[i][0] / TEX, 1 - t.uv[i][1] / TEX);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
}

// revolve a profile [[r, h], ...] about an axis; going up the outside then inward faces out
function revolve(part, c, axis, prof, n, uvf, spin = 0) {
  const a = axis.clone().normalize();
  const e1 = Math.abs(a.x) > 0.9 ? V(0, 0, 1) : V(1, 0, 0);
  e1.sub(a.clone().multiplyScalar(e1.dot(a))).normalize();
  const e2 = e1.clone().cross(a);
  const at = (i, k) => {
    const th = spin + Math.PI - (k / n) * Math.PI * 2;
    const [r, h] = prof[i];
    return c.clone().addScaledVector(a, h).addScaledVector(e1, Math.cos(th) * r).addScaledVector(e2, Math.sin(th) * r);
  };
  for (let i = 0; i < prof.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const th0 = spin + Math.PI - (k / n) * Math.PI * 2, th1 = spin + Math.PI - ((k + 1) / n) * Math.PI * 2;
      const A = at(i, k), B = at(i, k + 1), C = at(i + 1, k + 1), D = at(i + 1, k);
      const ua = uvf(i, k, th0), ub = uvf(i, k + 1, th1), uc = uvf(i + 1, k + 1, th1), ud = uvf(i + 1, k, th0);
      if (prof[i][0] === 0) part.tri(A, C, D, uvf(i, k + 0.5, (th0 + th1) / 2), uc, ud);
      else if (prof[i + 1][0] === 0) part.tri(A, B, D, ua, ub, uvf(i + 1, k + 0.5, (th0 + th1) / 2));
      else part.quad(A, B, C, D, ua, ub, uc, ud);
    }
  }
}
const stripUV = (R, n, vs) => (i, k) => [R.x + 2 + (k / n) * (R.w - 4), R.y + R.h - 2 - vs[i] * (R.h - 4)];
const discUV = (cx, cy, rs) => (i, k, th) => [cx + Math.cos(th) * rs[i], cy + Math.sin(th) * rs[i]];

// ---------------------------------------------------------------- body
function dent(p) {
  // a knock on the front right shoulder
  const d = p.distanceTo(V(0.142, 0.176, 0.108));
  if (d < 0.1) {
    const f = Math.pow(1 - d / 0.1, 0.6);
    p.add(V(-0.038, -0.032, -0.027).multiplyScalar(f));
  }
  return p;
}

function buildBody() {
  const part = new Part();
  const rings = WALL.map((s) => outline(s).map(dent));
  // bottom: mapped onto the lid's grimy inside, whose ring and screws read as a motor cover
  const underPx = (p) => [LIDI.x + p.x * 750, LIDI.y + p.z * 750];
  for (let k = 1; k < N - 1; k++) {
    const a = rings[0][0], b = rings[0][k + 1], c = rings[0][k];
    part.tri(a, b, c, underPx(a), underPx(b), underPx(c));
  }
  part.group();
  for (let i = 0; i < WALL.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      const j = (k + 1) % N, half = k < 9 ? 0 : 1;
      part.quad(rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k],
        wallPx(k, WALL[i].v, half), wallPx(k + 1, WALL[i].v, half),
        wallPx(k + 1, WALL[i + 1].v, half), wallPx(k, WALL[i + 1].v, half));
    }
  }
  // deck, lip, bowl: the same loft carried on over the top and down inside
  const circ = (r, y) => Array.from({ length: N }, (_, k) => {
    const th = Math.PI - (k / N) * Math.PI * 2;
    return V(Math.cos(th) * r, y, BOWL.z + Math.sin(th) * r);
  });
  const deck = [rings[4], circ(0.143, 0.189).map(dent), circ(0.134, 0.197).map(dent)];
  for (let i = 0; i < 2; i++) for (let k = 0; k < N; k++) {
    const j = (k + 1) % N;
    const q = [deck[i][k], deck[i][j], deck[i + 1][j], deck[i + 1][k]];
    part.quad(...q, ...q.map(deckPx));
  }
  const floor = circ(0.117, 0.079);
  for (let k = 0; k < N; k++) {
    const j = (k + 1) % N;
    const bu = (i, top) => [BOWLSTRIP.x + 2 + (i / N) * 1020, BOWLSTRIP.y + (top ? 2 : BOWLSTRIP.h - 2)];
    part.quad(deck[2][k], deck[2][j], floor[j], floor[k], bu(k, true), bu(k + 1, true), bu(k + 1, false), bu(k, false));
  }
  part.group();
  const c = V(0, 0.076, BOWL.z);
  for (let k = 0; k < N; k++) {
    const j = (k + 1) % N;
    part.tri(floor[k], floor[j], c, deckPx(floor[k]), deckPx(floor[j]), deckPx(c));
  }
  return part;
}

// small fittings on the body: feet, knobs, switch, hinge
function box(part, c, ex, ey, ez, uv) {
  const P = (i, j, k) => c.clone().addScaledVector(ex, i).addScaledVector(ey, j).addScaledVector(ez, k);
  const f = (a, b, cc, d) => part.group().quad(a, b, cc, d, uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1));
  f(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1));
  f(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1));
  f(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1));
  f(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1));
  f(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1));
}
const inR = (R) => (s, t) => [R.x + 3 + s * (R.w - 6), R.y + 3 + t * (R.h - 6)];

const FACE_N = V(0, 0.073, 0.104).normalize();
const facePoint = (x, t) => V(x, 0.066 + t * 0.104, 0.210 - t * 0.073);

function buildFittings(part) {
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    part.group();
    revolve(part, V(sx * 0.125, 0, sz * 0.165), V(0, 1, 0), [[0, 0], [0.018, 0], [0.021, 0.014]], 5,
      stripUV(R_RUB, 5, [0, 0.3, 1]));
  }
  // two bakelite knobs; the second has slumped a little on its shaft
  for (const [x, t, r, h, tilt] of [[-0.028, 0.46, 0.024, 0.022, 0], [0.058, 0.46, 0.019, 0.02, 0.22]]) {
    const axis = FACE_N.clone().applyAxisAngle(V(0, 0, 1), tilt).add(V(tilt * 0.4, 0, 0)).normalize();
    part.group();
    revolve(part, facePoint(x, t), axis, [[r, 0], [r * 0.82, h]], 8, stripUV(R_KNOB, 8, [0, 1]), 0.2);
    revolve(part.group(), facePoint(x, t), axis, [[r * 0.82, h], [0, h * 1.08]], 8,
      discUV(R_CAP.x + 38, R_CAP.y + 40, [35, 0]), 0.2);
  }
  // bent toggle switch
  const sw = facePoint(0.101, 0.34);
  part.group();
  revolve(part, sw, FACE_N.clone().add(V(0.35, -0.5, 0)), [[0.0055, 0], [0.004, 0.026], [0, 0.028]], 4,
    stripUV(R_METAL, 4, [0, 0.8, 1]));
  // hinge barrel
  part.group();
  revolve(part, V(-0.06, HINGE.y - 0.003, HINGE.z), V(1, 0, 0), [[0, 0], [0.0085, 0], [0.0085, 0.12], [0, 0.12]], 5,
    stripUV(R_METAL, 5, [0, 0.05, 0.95, 1]));
}

// ---------------------------------------------------------------- lid (built closed, about its hinge)
function buildLid() {
  const part = new Part();
  const c = V(0, 0, BOWL.z - HINGE.z);
  // outside: rim, then dome up to the window
  revolve(part, c, V(0, 1, 0), [[0.149, 0], [0.149, 0.017], [0.119, 0.040], [0.064, 0.051]], N,
    discUV(LIDO.x, LIDO.y, [161, 145, 110, 66]));
  // window reveal and inside, then the thick lower edge
  part.group();
  revolve(part, c, V(0, 1, 0), [[0.064, 0.051], [0.136, 0.002]], N, discUV(LIDI.x, LIDI.y, [66, 146]));
  part.group();
  revolve(part, c, V(0, 1, 0), [[0.136, 0.002], [0.149, 0]], N, discUV(LIDI.x, LIDI.y, [146, 161]));
  // hinge leaf that ties the dome to the barrel
  box(part, V(0, 0.0015, 0.013), V(0.044, 0, 0), V(0, 0.004, 0), V(0, 0, 0.014), inR(R_METAL));
  // latch tongue, bent
  box(part, c.clone().add(V(0.004, 0.002, 0.153)), V(0.013, 0.003, 0), V(-0.0015, 0.009, 0.002), V(0, -0.001, 0.005), inR(R_METAL));
  return part;
}
function buildPane() {
  const part = new Part();
  revolve(part, V(0, 0, BOWL.z - HINGE.z), V(0, 1, 0), [[0.065, 0.0505], [0, 0.056]], N, discUV(LIDO.x, LIDO.y, [66, 0]));
  return part;
}

// ---------------------------------------------------------------- rotor
function buildRotor() {
  const steel = new Part(), tubes = new Part();
  const C = V(0, 0, BOWL.z);
  // spindle and head
  revolve(steel, C, V(0, 1, 0), [[0.040, 0.078], [0.020, 0.122], [0.038, 0.162]], 8,
    stripUV(R_ROTOR, 8, [0, 0.5, 1]));
  steel.group();
  revolve(steel, C, V(0, 1, 0), [[0.017, 0.172], [0.012, 0.192], [0, 0.195]], 5, stripUV(R_METAL, 5, [0, 0.8, 1]), 0.3);
  // six forked arms
  const arms = [15, 75, 135, 195, 255, 315].map(THREE.MathUtils.degToRad);
  const out = [];
  for (const a of arms) {
    const P = (u, w) => new THREE.Vector2(Math.cos(a) * u - Math.sin(a) * w, Math.sin(a) * u + Math.cos(a) * w);
    out.push(P(0.036, -0.017), P(0.094, -0.028), P(0.066, -0.019), P(0.066, 0.019), P(0.094, 0.028), P(0.036, 0.017));
  }
  const top = 0.173, bot = 0.162;
  const uvP = (p) => [LIDI.x + p.x * 620, LIDI.y + p.y * 620];
  const at = (p, y) => V(p.x, y, BOWL.z + p.y);
  steel.group();
  for (const f of THREE.ShapeUtils.triangulateShape(out, [])) {
    let [a, b, c] = f.map((i) => out[i]);
    // face up: in (x, z) that is clockwise
    if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0) [b, c] = [c, b];
    steel.tri(at(a, top), at(b, top), at(c, top), uvP(a), uvP(b), uvP(c));
  }
  for (let i = 0; i < out.length; i++) {
    const a = out[i], b = out[(i + 1) % out.length];
    steel.group().quad(at(a, bot), at(a, top), at(b, top), at(b, bot),
      [R_ROTOR.x + 4, R_ROTOR.y + 60], [R_ROTOR.x + 4, R_ROTOR.y + 40], [R_ROTOR.x + 90, R_ROTOR.y + 40], [R_ROTOR.x + 90, R_ROTOR.y + 60]);
  }
  // buckets: the one on the left is gone; one has stuck swung outwards
  arms.forEach((a, i) => {
    if (i === 3) return;
    const radial = V(Math.cos(a), 0, Math.sin(a));
    const swing = i === 4 ? 0.5 : 0.07;
    const axis = V(0, Math.cos(swing), 0).addScaledVector(radial, -Math.sin(swing));
    const pivot = V(0, 0.169, BOWL.z).addScaledVector(radial, 0.083);
    const foot = pivot.clone().addScaledVector(axis, -0.055);
    tubes.group();
    revolve(tubes, foot, axis, [[0.0165, 0], [0.0205, 0.074]], 8, stripUV(R_METAL, 8, [0, 1]), i);
    tubes.group();
    revolve(tubes, foot, axis, [[0.0205, 0.074], [0.0158, 0.074]], 8, discUV(R_TOP.x + 40, R_TOP.y + 40, [37, 28]), i);
    tubes.group();
    revolve(tubes, foot, axis, [[0.0158, 0.074], [0, 0.038]], 8, discUV(R_TOP.x + 40, R_TOP.y + 40, [28, 0]), i);
  });
  return { steel, tubes };
}

// ---------------------------------------------------------------- texture
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + rnd() * (b - a);
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 17, y * 2.1 + 5) * 0.3 + noise(x * 4.3 + 3, y * 4.3 + 29) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

// hammered pale green enamel with rust growing where `f` says water sits
function enamel(g, x0, y0, w, h, f) {
  const img = g.getImageData(x0, y0, w, h), d = img.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i, y = y0 + j;
    const q = f(x, y); // { rust, grime, light }
    const c = [146, 184, 149];
    const fade = fbm(x / 80, y / 80);
    mix(c, [184, 204, 170], smooth(0.5, 0.75, fade) * 0.75);
    mix(c, [113, 143, 112], smooth(0.5, 0.22, fade) * 0.7);
    mix(c, [150, 156, 108], smooth(0.52, 0.72, fbm(x / 45 + 40, y / 60)) * 0.4); // yellowing
    // hammer dimples, lit from above
    const e = noise(x / 5.5, y / 5.5) - noise(x / 5.5, (y - 2.2) / 5.5);
    let l = e * 40 + (hash(x, y) - 0.5) * 20;
    if (hash(y * 3, x) > 0.975) l += hash(x + 9, y) > 0.5 ? 32 : -42;
    const gr = q.grime * smooth(0.2, 0.75, fbm(x / 26 + 9, y / 26));
    mix(c, [82, 76, 52], clamp(gr));
    const m = q.rust + (fbm(x / 24, y / 24 + 80) - 0.5) * 1.25 + (noise(x / 6, y / 6) - 0.5) * 0.3;
    if (m > 0.66) {
      const t = fbm(x / 9 + 3, y / 9);
      const col = [104, 57, 29];
      mix(col, [58, 33, 22], smooth(0.68, 0.95, m));
      mix(col, [138, 82, 40], smooth(0.5, 0.75, t) * 0.8);
      if (noise(x / 3 + 50, y / 3) > 0.73) mix(col, [181, 101, 38], 0.75);
      c[0] = col[0]; c[1] = col[1]; c[2] = col[2];
      l = (hash(x, y) - 0.5) * 46 + (noise(x / 3, y / 3) - noise(x / 3, (y - 1.5) / 3)) * 45;
    } else if (m > 0.615) {
      mix(c, [208, 210, 178], 0.75); // lifted edge of the paint
    } else if (m > 0.46) {
      mix(c, [138, 108, 60], smooth(0.46, 0.615, m) * 0.6);
    }
    const o = (j * w + i) * 4, s = q.light ?? 1;
    d[o] = (c[0] + l) * s; d[o + 1] = (c[1] + l) * s; d[o + 2] = (c[2] + l) * s; d[o + 3] = 255;
  }
  g.putImageData(img, x0, y0);
}

function metal(g, R, base, rustAt) {
  const img = g.getImageData(R.x, R.y, R.w, R.h), d = img.data;
  for (let j = 0; j < R.h; j++) for (let i = 0; i < R.w; i++) {
    const x = R.x + i, y = R.y + j;
    const c = [...base];
    mix(c, [70, 70, 66], smooth(0.5, 0.2, fbm(x / 18, y / 18)));
    mix(c, [190, 188, 176], smooth(0.6, 0.82, fbm(x / 14 + 30, y / 30)) * 0.7);
    let l = (hash(x, y) - 0.5) * 34 + (noise(x / 3, y / 3) - 0.5) * 24;
    const m = rustAt(i / R.w, j / R.h) + (fbm(x / 13, y / 13 + 7) - 0.5) * 1.3;
    if (m > 0.55) {
      mix(c, [112, 62, 30], smooth(0.55, 0.62, m));
      mix(c, [58, 34, 24], smooth(0.68, 0.9, m));
      if (noise(x / 2.6, y / 2.6 + 60) > 0.72) mix(c, [178, 100, 40], 0.8);
    } else if (m > 0.4) mix(c, [128, 96, 62], smooth(0.4, 0.55, m) * 0.7);
    const o = (j * R.w + i) * 4;
    d[o] = c[0] + l; d[o + 1] = c[1] + l; d[o + 2] = c[2] + l; d[o + 3] = 255;
  }
  g.putImageData(img, R.x, R.y);
}

// a patch of rust made of many small faint dabs
function dabs(g, x, y, rx, ry, n = 60) {
  for (let i = 0; i < n; i++) {
    const a = rr(0, 6.283), r = Math.pow(rnd(), 0.8);
    const k = rnd();
    g.fillStyle = k > 0.88 ? "rgba(176,96,34,0.6)" : k > 0.45 ? "rgba(108,58,28,0.45)" : "rgba(60,34,22,0.5)";
    g.beginPath();
    g.arc(x + Math.cos(a) * r * rx, y + Math.sin(a) * r * ry, rr(0.6, 2.6) * (1.2 - r * 0.6), 0, 6.283);
    g.fill();
  }
}
function run(g, x, y, len, wid, ang = Math.PI / 2, a = 0.6) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const gr = g.createLinearGradient(x, y, x + dx * len, y + dy * len);
  gr.addColorStop(0, `rgba(96,50,22,${a})`);
  gr.addColorStop(0.45, `rgba(138,84,36,${a * 0.6})`);
  gr.addColorStop(1, "rgba(140,100,50,0)");
  g.strokeStyle = gr; g.lineCap = "round";
  let px = x, py = y;
  for (let i = 1; i <= 6; i++) {
    const t = i / 6, j = rr(-1.2, 1.2);
    const qx = x + dx * len * t - dy * j, qy = y + dy * len * t + dx * j;
    g.lineWidth = wid * (1 - t * 0.7);
    g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke();
    px = qx; py = qy;
  }
}
function scratches(g, x0, y0, w, h, n, low = 1) {
  for (let i = 0; i < n; i++) {
    const x = x0 + rr(0, w), y = y0 + Math.pow(rnd(), low) * h;
    const a = rr(-0.5, 0.5) + (rnd() > 0.8 ? 1.3 : 0), len = rr(4, 26);
    g.strokeStyle = rnd() > 0.3 ? `rgba(220,226,200,${rr(0.3, 0.75)})` : `rgba(48,44,30,${rr(0.3, 0.6)})`;
    g.lineWidth = rr(0.6, 1.5);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 + rr(-2, 2), x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
}
function screw(g, x, y, r) {
  for (let i = 0; i < 4; i++) run(g, x + rr(-r, r) * 0.7, y + r * 0.6, rr(14, 46), rr(1.5, 3));
  dabs(g, x, y + 1, r * 2.2, r * 2.2, 45);
  g.fillStyle = "#6e6253"; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  g.strokeStyle = "#2a211a"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - r * 0.8, y - r * 0.4); g.lineTo(x + r * 0.8, y + r * 0.4); g.stroke();
  g.strokeStyle = "rgba(230,224,200,0.55)"; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r - 0.6, 3.5, 5.6); g.stroke();
}
function text(g, str, x, y, size, color, weight = "bold", sx = 1) {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  g.fillStyle = color; g.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(str, 0, 0); g.restore();
}

// ---- the control face
const KX = 1020 / PERI.halfA; // px per metre across the front wall
const faceXY = (x, t) => {
  const v = WALL[2].v + t * (WALL[3].v - WALL[2].v);
  return [512 + x * KX, (1 - v) * (STRIP.h - 4) + 2];
};
const KY = (WALL[3].v - WALL[2].v) * (STRIP.h - 4) / Math.hypot(0.104, 0.073); // px per metre up the slope

function panel(g) {
  const [x0, y1] = faceXY(-0.121, 0.045), [x1, y0] = faceXY(0.121, 0.955);
  const w = x1 - x0, h = y1 - y0;
  // aged aluminium plate
  g.fillStyle = "rgba(50,40,26,0.55)"; g.fillRect(x0 - 4, y0 - 3, w + 8, h + 7);
  g.fillStyle = "#c3bda2"; g.fillRect(x0, y0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rnd() > 0.5 ? "rgba(255,250,226,0.35)" : "rgba(84,72,46,0.3)";
    g.fillRect(x0 + rnd() * w, y0 + rnd() * h, rr(1, 4), rr(1, 2));
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(126,100,54,${rr(0.03, 0.09)})`;
    const y = y0 + h * (1 - Math.pow(rnd(), 2));
    g.beginPath(); g.arc(x0 + rnd() * w, y, rr(3, 16), 0, 6.283); g.fill();
  }
  const sx = KX / KY;
  // dial scales round the knobs
  const scale = (x, t, r, labels, title) => {
    const [cx, cy] = faceXY(x, t);
    g.save(); g.translate(cx, cy); g.scale(sx, 1);
    g.fillStyle = "rgba(46,40,30,0.18)"; g.beginPath(); g.arc(0, 3, r * KY + 5, 0, 6.283); g.fill();
    g.strokeStyle = "#2c281f"; g.lineWidth = 2;
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * 0.8 + (i / 20) * Math.PI * 1.4, a0 = r * KY + 3, a1 = a0 + (i % 4 ? 4 : 8);
      g.beginPath(); g.moveTo(Math.cos(a) * a0, Math.sin(a) * a0); g.lineTo(Math.cos(a) * a1, Math.sin(a) * a1); g.stroke();
    }
    labels.forEach((s, i) => {
      const a = Math.PI * 0.8 + (i / (labels.length - 1)) * Math.PI * 1.4, d = r * KY + 18;
      text(g, s, Math.cos(a) * d, Math.sin(a) * d, 12, "#2c281f");
    });
    g.restore();
    text(g, title, cx, cy + r * KY + 17, 13, "#2c281f", "bold", sx);
  };
  scale(-0.028, 0.46, 0.025, ["0", "1", "2", "3", "4", "5"], "SPEED");
  scale(0.058, 0.46, 0.0195, ["0", "5", "10", "15", "20"], "MINUTES");
  // rev meter with a cracked face
  const [mx, my] = faceXY(-0.087, 0.57);
  const mw = 0.052 * KX, mh = 0.046 * KY;
  g.fillStyle = "#26231d"; g.fillRect(mx - mw / 2 - 5, my - mh / 2 - 5, mw + 10, mh + 10);
  g.fillStyle = "#d8cc9c"; g.fillRect(mx - mw / 2, my - mh / 2, mw, mh);
  g.strokeStyle = "#2c281f"; g.lineWidth = 1.6;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (1.22 + 0.056 * i), cy = my + mh * 0.38;
    g.beginPath(); g.moveTo(mx + Math.cos(a) * mh * 0.62 * sx, cy + Math.sin(a) * mh * 0.62); g.lineTo(mx + Math.cos(a) * mh * 0.76 * sx, cy + Math.sin(a) * mh * 0.76); g.stroke();
  }
  g.strokeStyle = "#9c3020"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(mx, my + mh * 0.38); g.lineTo(mx - mw * 0.3, my - mh * 0.12); g.stroke();
  text(g, "r.p.m. ×1000", mx, my + mh * 0.2, 10, "#2c281f");
  for (let i = 0; i < 90; i++) { g.fillStyle = "rgba(120,90,40,0.14)"; g.beginPath(); g.arc(mx + rr(-0.5, 0.5) * mw, my + rr(0, 0.5) * mh, rr(2, 7), 0, 6.283); g.fill(); }
  for (const [ex, ey] of [[0.5, -0.1], [0.1, 0.5], [-0.15, -0.5], [0.42, 0.45]]) {
    let px = mx + mw * 0.16, py = my - mh * 0.1;
    for (const [col, off] of [["rgba(40,34,24,0.85)", 0], ["rgba(255,252,230,0.8)", 1.4]]) {
      g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(px + off, py);
      g.lineTo((px + mx + ex * mw) / 2 + 5 + off, (py + my + ey * mh) / 2 - 3); g.lineTo(mx + ex * mw + off, my + ey * mh); g.stroke();
    }
  }
  // red pilot lamp
  const [lx, ly] = faceXY(0.101, 0.73);
  g.save(); g.translate(lx, ly); g.scale(sx, 1);
  g.fillStyle = "#4a4438"; g.beginPath(); g.arc(0, 0, 13, 0, 6.283); g.fill();
  g.fillStyle = "#8e2317"; g.beginPath(); g.arc(0, 0, 9, 0, 6.283); g.fill();
  g.fillStyle = "rgba(255,190,160,0.75)"; g.beginPath(); g.arc(-3, -3, 3, 0, 6.283); g.fill();
  g.restore();
  const [sx0, sy0] = faceXY(0.101, 0.34);
  g.fillStyle = "#554d3e"; g.beginPath(); g.arc(sx0, sy0, 10, 0, 6.283); g.fill();
  text(g, "ON", sx0, sy0 - 19, 12, "#2c281f"); text(g, "OFF", sx0, sy0 + 20, 12, "#2c281f");
  // maker's name
  const [nx, ny] = faceXY(0.026, 0.87);
  g.fillStyle = "#2f4a3c"; g.fillRect(nx - 92, ny - 12, 184, 24);
  text(g, "QUORVEX  6-S", nx, ny + 1, 18, "#e2dcc0");
  for (const [x, t] of [[-0.113, 0.11], [0.113, 0.11], [-0.113, 0.89], [0.113, 0.89]]) screw(g, ...faceXY(x, t), 5.5);
  // damp has got under the plate: rust along its edges, chips through the print
  for (let i = 0; i < 70; i++) dabs(g, x0 + rnd() * w, y1 - rr(-2, 5), rr(4, 15), rr(2, 7), 22);
  for (let i = 0; i < 26; i++) dabs(g, rnd() > 0.5 ? x0 : x1, y0 + rnd() * h, rr(3, 9), rr(4, 13), 22);
  for (let i = 0; i < 55; i++) dabs(g, x0 + rnd() * w, y0 + rnd() * h, rr(2, 6), rr(2, 5), 9);
  for (let i = 0; i < 14; i++) run(g, x0 + rnd() * w, y0 + rr(0, 0.5) * h, rr(20, 70), rr(1.5, 4), Math.PI / 2, 0.45);
  scratches(g, x0, y0, w, h, 70);
}

function paper(g, x, y, w, h, lines, tilt) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  g.fillStyle = "#cbb887"; g.beginPath();
  const pts = [[-w / 2, -h / 2], [w * 0.1, -h / 2 + 2], [w / 2 - 22, -h / 2], [w / 2 - 14, -h * 0.18], [w / 2, -h * 0.06], [w / 2 - 3, h / 2], [w * 0.05, h / 2 - 3], [-w * 0.2, h / 2], [-w / 2 + 3, h / 2 - 5], [-w / 2 + 7, 0]];
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill();
  g.strokeStyle = "rgba(246,236,200,0.8)"; g.lineWidth = 2; g.stroke();
  lines.forEach(([s, size], i) => text(g, s, 0, -h / 2 + 18 + i * (h - 30) / Math.max(1, lines.length - 1), size, "rgba(34,38,60,0.82)"));
  for (let i = 0; i < 220; i++) {
    g.fillStyle = `rgba(122,82,34,${rr(0.08, 0.3)})`;
    g.beginPath(); g.arc(rr(-0.47, 0.47) * w, rr(-0.45, 0.45) * h, rr(0.6, rnd() > 0.93 ? 9 : 2.6), 0, 6.283); g.fill();
  }
  for (let i = 0; i < 6; i++) dabs(g, rr(-0.5, 0.5) * w, h / 2 - rr(0, 6), rr(5, 14), rr(3, 8), 24);
  g.restore();
}

function paint() {
  seed = 7;
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#6f8468"; g.fillRect(0, 0, TEX, TEX);

  // ---- walls: rust from the foot up, along the top edge, and at chipped spots
  for (const half of [0, 1]) {
    const y0 = half ? STRIP.b : 0;
    const chips = Array.from({ length: 16 }, () => [rr(0, 1024), y0 + rr(20, 230), rr(9, 34)]);
    const corners = half ? [PERI.s[11.5 | 0], PERI.s[16]] : [PERI.s[3], PERI.s[6]];
    const cx = corners.map((s) => 2 + ((s - (half ? PERI.halfA : 0)) / (half ? PERI.halfB : PERI.halfA)) * 1020);
    enamel(g, 0, y0, 1024, STRIP.h + 2, (x, y) => {
      const v = clamp(1 - (y - y0) / STRIP.h);
      const c = Math.max(...cx.map((q) => smooth(48, 0, Math.abs(x - q))));
      let rust = smooth(0.27, 0.0, v) * 0.56 + 0.17 + smooth(0.93, 1.0, v) * 0.2 + c * 0.16;
      for (const [px, py, r] of chips) {
        const dd = Math.hypot(x - px, (y - py) * 1.3);
        if (dd < r * 1.5) rust = Math.max(rust, 0.82 - (dd / r) * 0.3);
      }
      return { rust, grime: smooth(0.5, 0.05, v) * 0.85 + c * 0.25 + 0.14, light: 0.86 + v * 0.18 };
    });
    // runs down from the top edge and from chips
    for (let i = 0; i < 46; i++) {
      const x = rr(0, 1024);
      run(g, x, y0 + rr(4, 22), rr(30, 150) * (rnd() > 0.85 ? 1.5 : 1), rr(1.5, 5), Math.PI / 2, rr(0.35, 0.75));
    }
    for (const [px, py, r] of chips) for (let i = 0; i < 3; i++) run(g, px + rr(-r, r) * 0.6, py + r * 0.3, rr(20, 70), rr(1.5, 4));
    for (let i = 0; i < 80; i++) dabs(g, rr(0, 1024), y0 + STRIP.h - rr(0, 24), rr(5, 20), rr(3, 11), 26);
    for (const x of cx) for (let i = 0; i < 7; i++) dabs(g, x + rr(-16, 16), y0 + rr(0, 24), rr(5, 14), rr(3, 9), 30);
    scratches(g, 0, y0, 1024, STRIP.h, 150, 0.55);
  }
  panel(g);
  // the knocked shoulder: paint burst off down to rusty steel, with scrapes
  const kx = 2 + (((PERI.s[6] + PERI.s[7]) / 2) / PERI.halfA) * 1020;
  for (let i = 0; i < 46; i++) dabs(g, kx + rr(-30, 30), rr(8, 44) * (1 - rnd() * 0.4), rr(4, 12), rr(3, 9), 26);
  for (let i = 0; i < 26; i++) {
    const x = kx + rr(-48, 40), y = rr(8, 70);
    g.strokeStyle = rnd() > 0.45 ? "rgba(225,228,204,0.8)" : "rgba(46,30,20,0.75)"; g.lineWidth = rr(0.8, 2);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(10, 30), y + rr(5, 18)); g.stroke();
  }
  for (let i = 0; i < 7; i++) run(g, kx + rr(-26, 26), rr(36, 52), rr(30, 90), rr(2, 4.5));
  // sides: louvred vents and a school label (left), a rating plate (back)
  const sideX = (half, s) => 2 + ((s - (half ? PERI.halfA : 0)) / (half ? PERI.halfB : PERI.halfA)) * 1020;
  const vents = (x, y) => {
    for (let i = 0; i < 6; i++) {
      const xx = x + i * 21;
      for (let k = 0; k < 2; k++) run(g, xx + rr(-3, 3), y + 62, rr(18, 60), rr(2, 4));
      g.lineCap = "round";
      g.strokeStyle = "rgba(214,220,190,0.8)"; g.lineWidth = 10; g.beginPath(); g.moveTo(xx + 2, y + 2); g.lineTo(xx + 2, y + 66); g.stroke();
      g.strokeStyle = "#1d1b12"; g.lineWidth = 7; g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + 64); g.stroke();
      dabs(g, xx, y + 66, 9, 7, 24);
    }
  };
  vents(sideX(0, 0.012), 112);
  vents(sideX(1, PERI.s[9]) + 36, STRIP.b + 112);
  paper(g, sideX(1, PERI.s[N] - 0.1), STRIP.b + 100, 180, 86, [["SCIENCE DEPT.", 19], ["ROOM 14  No. 3", 19], ["balance your tubes!", 15]], -0.05);
  const bx = sideX(1, (PERI.s[9] + PERI.s[N]) / 2);
  g.fillStyle = "#9d9a88"; g.fillRect(bx - 90, STRIP.b + 70, 180, 82);
  text(g, "QUORVEX LABWARE", bx, STRIP.b + 88, 16, "#22221c");
  text(g, "TYPE 6-S   240 V ~", bx, STRIP.b + 112, 13, "#22221c");
  text(g, "No. 004817", bx, STRIP.b + 134, 13, "#22221c");
  for (const [a, b] of [[-82, 76], [82, 76], [-82, 144], [82, 144]]) screw(g, bx + a, STRIP.b + b, 5);
  for (let i = 0; i < 40; i++) dabs(g, bx + rr(-90, 90), STRIP.b + rr(70, 152), rr(3, 12), rr(3, 9), 18);
  // cord gland
  g.fillStyle = "#17140f"; g.beginPath(); g.arc(bx + 190, STRIP.b + 170, 17, 0, 6.283); g.fill();
  g.strokeStyle = "#7b684a"; g.lineWidth = 5; g.stroke(); dabs(g, bx + 190, STRIP.b + 184, 26, 14, 70);
  run(g, bx + 190, STRIP.b + 188, 55, 7);

  // ---- deck, seen from above; the bowl's floor shares its middle
  const bcx = DECK.x + 170, bcy = DECK.y + (BOWL.z + 0.21) * 1000;
  enamel(g, DECK.x, DECK.y, DECK.s, DECK.s, (x, y) => {
    const r = Math.hypot(x - bcx, y - bcy);
    if (r < 122) {
      return { rust: 0.34 + smooth(60, 118, r) * 0.24, grime: 0.8, light: 0.55 };
    }
    const edge = Math.min(x - DECK.x - 13, DECK.x + 327 - x, y - DECK.y - 13, DECK.y + 330 - y);
    const rust = 0.2 + smooth(16, 0, edge) * 0.32 + smooth(9, 0, Math.abs(r - 135)) * 0.36 + smooth(60, 0, Math.hypot(x - DECK.x - 170, y - DECK.y - 16)) * 0.3;
    return { rust, grime: 0.3 + smooth(30, 0, Math.abs(r - 148)) * 0.6, light: 1.04 };
  });
  g.strokeStyle = "rgba(30,26,20,0.9)"; g.lineWidth = 7; g.beginPath(); g.arc(bcx, bcy, 136, 0, 6.283); g.stroke(); // perished gasket
  for (let i = 0; i < 320; i++) {
    const a = rr(0, 6.283), r = 136 + rr(-4, 4);
    g.fillStyle = rnd() > 0.6 ? "rgba(150,142,120,0.7)" : "rgba(16,13,9,0.8)";
    g.fillRect(bcx + Math.cos(a) * r, bcy + Math.sin(a) * r, rr(1, 3.5), rr(1, 3));
  }
  scratches(g, DECK.x, DECK.y, 340, 340, 90);
  for (const [a, b] of [[30, 30], [310, 30], [30, 312], [310, 312]]) screw(g, DECK.x + a, DECK.y + b, 6);
  // where the latch catch was torn off: two rusted screw holes
  for (const x of [-0.012, 0.012]) {
    const [hx, hy] = deckPx(V(x, 0, 0.11));
    dabs(g, hx, hy, 9, 7, 40); run(g, hx, hy, 14, 3);
    g.fillStyle = "#140d08"; g.beginPath(); g.arc(hx, hy, 2.6, 0, 6.283); g.fill();
  }
  // a dried spill in the bowl, and grit
  for (let i = 0; i < 500; i++) {
    const a = rr(0, 6.283), r = Math.sqrt(rnd()) * 56;
    g.fillStyle = `rgba(${rnd() > 0.3 ? "62,22,18" : "26,18,12"},${rr(0.08, 0.3)})`;
    g.beginPath(); g.arc(bcx + 48 + Math.cos(a) * r, bcy + 40 + Math.sin(a) * r * 0.7, rr(2, 8), 0, 6.283); g.fill();
  }
  for (let i = 0; i < 700; i++) {
    const a = rr(0, 6.283), r = Math.sqrt(rnd()) * 114;
    g.fillStyle = rnd() > 0.55 ? "rgba(166,154,120,0.55)" : "rgba(20,16,10,0.55)";
    g.fillRect(bcx + Math.cos(a) * r, bcy + Math.sin(a) * r, rr(1, 4), rr(1, 3));
  }

  // ---- bowl wall: dull, stained, tide lines
  enamel(g, BOWLSTRIP.x, BOWLSTRIP.y, 1024, BOWLSTRIP.h, (x, y) => {
    const v = 1 - (y - BOWLSTRIP.y) / BOWLSTRIP.h;
    return { rust: 0.22 + smooth(0.4, 0, v) * 0.44 + smooth(0.86, 1, v) * 0.34, grime: 0.6 + (1 - v) * 0.3, light: 0.52 + v * 0.24 };
  });
  for (let i = 0; i < 40; i++) run(g, rr(0, 1024), BOWLSTRIP.y + rr(0, 10), rr(20, 80), rr(2, 6));
  for (const [yy, col] of [[58, "rgba(188,176,128,0.55)"], [66, "rgba(52,34,18,0.6)"]]) {
    g.strokeStyle = col; g.lineWidth = 3; g.beginPath();
    for (let x = 0; x <= 1024; x += 16) g.lineTo(x, BOWLSTRIP.y + yy + Math.sin(x * 0.0123) * 5 + rr(-2, 2));
    g.stroke();
  }
  scratches(g, BOWLSTRIP.x, BOWLSTRIP.y, 1024, 70, 60);

  // ---- lid, outside and inside (angle 90° in the disc is the front, latch end)
  for (const [C, inside] of [[LIDO, false], [LIDI, true]]) {
    const chips = Array.from({ length: inside ? 6 : 9 }, () => {
      const a = rr(0, 6.283), r = rr(75, 145);
      return [C.x + Math.cos(a) * r, C.y + Math.sin(a) * r, rr(8, 24)];
    });
    enamel(g, C.x - 162, C.y - 170, 326, 340, (x, y) => {
      const dx = x - C.x, dy = y - C.y, r = Math.hypot(dx, dy);
      let rust = 0.16 + smooth(138, 160, r) * 0.38 + smooth(20, 0, Math.abs(r - 66)) * 0.26;
      rust += smooth(95, 0, Math.hypot(dx, dy + 150)) * 0.32; // hinge end
      for (const [px, py, q] of chips) { const dd = Math.hypot(x - px, y - py); if (dd < q * 1.5) rust = Math.max(rust, 0.8 - (dd / q) * 0.3); }
      return inside
        ? { rust, grime: 0.42 + smooth(100, 150, r) * 0.3, light: 0.82 }
        : { rust, grime: 0.22 + smooth(120, 160, r) * 0.45, light: 1.05 };
    });
    for (let i = 0; i < 26; i++) {
      // runs travel toward the hinge: that is downhill while the lid stands open
      const x = C.x + rr(-130, 130), y = C.y + rr(-60, 125);
      if (Math.hypot(x - C.x, y - C.y) > 72 && Math.hypot(x - C.x, y - C.y) < 150) run(g, x, y, rr(20, 70), rr(1.5, 4.5), -Math.PI / 2 + rr(-0.06, 0.06), 0.55);
    }
    // gasket or raised band round the window
    g.strokeStyle = inside ? "#25201a" : "#6f6450"; g.lineWidth = 11; g.beginPath(); g.arc(C.x, C.y, 72, 0, 6.283); g.stroke();
    for (let i = 0; i < 40; i++) { const a = rr(0, 6.283); dabs(g, C.x + Math.cos(a) * 74, C.y + Math.sin(a) * 74, 7, 7, 10); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; screw(g, C.x + Math.cos(a) * 85, C.y + Math.sin(a) * 85, 5); }
    for (let i = 0; i < 70; i++) { const a = rr(0, 6.283), r = rr(146, 160); dabs(g, C.x + Math.cos(a) * r, C.y + Math.sin(a) * r, rr(4, 12), rr(4, 10), 18); }
    scratches(g, C.x - 120, C.y - 120, 240, 240, inside ? 60 : 110);
  }

  // ---- the rotor head, seen from above: rusty steel, grey where it is rubbed
  metal(g, { x: LIDI.x - 61, y: LIDI.y - 61, w: 122, h: 122 }, [128, 122, 108], (u, v) => 0.52 + smooth(0.12, 0.3, Math.hypot(u - 0.5, v - 0.5)) * 0.08);
  g.save(); g.translate(LIDI.x, LIDI.y);
  g.strokeStyle = "rgba(34,20,14,0.8)"; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 21, 0, 6.283); g.stroke();
  for (let i = 0; i < 6; i++) {
    const a = THREE.MathUtils.degToRad(15 + i * 60);
    g.save(); g.rotate(a);
    g.strokeStyle = "rgba(214,206,186,0.6)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(24, -10.5); g.lineTo(42, -11.5); g.lineTo(58, -17); g.moveTo(24, 10.5); g.lineTo(42, 11.5); g.lineTo(58, 17); g.stroke();
    g.fillStyle = "#2b1d14"; g.beginPath(); g.arc(30, 0, 3.6, 0, 6.283); g.fill();
    g.fillStyle = "rgba(196,186,164,0.85)"; g.beginPath(); g.arc(29.2, -0.8, 1.7, 0, 6.283); g.fill();
    g.restore();
  }
  g.restore();

  // ---- the window: yellowed, crazed, grimy, still a little see-through
  g.save();
  g.beginPath(); g.arc(LIDO.x, LIDO.y, 67, 0, 6.283); g.clip();
  g.clearRect(LIDO.x - 70, LIDO.y - 70, 140, 140);
  g.fillStyle = "rgba(188,160,70,0.5)"; g.fillRect(LIDO.x - 70, LIDO.y - 70, 140, 140);
  for (let i = 0; i < 420; i++) {
    const a = rr(0, 6.283), r = Math.pow(rnd(), 0.35) * 66;
    g.fillStyle = rnd() > 0.5 ? "rgba(120,86,32,0.12)" : "rgba(226,208,130,0.1)";
    g.beginPath(); g.arc(LIDO.x + Math.cos(a) * r, LIDO.y + Math.sin(a) * r, rr(2, 10), 0, 6.283); g.fill();
  }
  const craze = (x, y, a, len, w, depth) => {
    let px = x, py = y;
    for (let i = 0; i < 5; i++) {
      a += rr(-0.45, 0.45);
      const qx = px + Math.cos(a) * len / 5, qy = py + Math.sin(a) * len / 5;
      g.lineWidth = w;
      g.strokeStyle = "rgba(92,68,24,0.85)"; g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke();
      g.strokeStyle = "rgba(255,246,190,0.9)"; g.beginPath(); g.moveTo(px + 1.2, py + 1); g.lineTo(qx + 1.2, qy + 1); g.stroke();
      if (depth && rnd() > 0.55) craze(qx, qy, a + (rnd() > 0.5 ? 1.1 : -1.1), len * 0.45, w * 0.7, depth - 1);
      px = qx; py = qy;
    }
  };
  for (let i = 0; i < 9; i++) craze(LIDO.x + 22, LIDO.y + 14, i * 0.72 + rr(-0.2, 0.2), rr(45, 100), 1.4, 1);
  for (let i = 0; i < 70; i++) craze(LIDO.x + rr(-62, 62), LIDO.y + rr(-62, 62), rr(0, 6.283), rr(8, 24), 0.7, 0);
  g.restore();

  // ---- rotor metals
  metal(g, R_METAL, [142, 142, 132], (u, v) => 0.26 + smooth(0.3, 0, v) * 0.34 + smooth(0.6, 1, v) * 0.36);
  metal(g, R_ROTOR, [112, 104, 90], (u) => 0.6 + Math.sin(u * 17) * 0.06);
  metal(g, R_TOP, [160, 158, 144], () => 0.34);
  g.save(); g.translate(R_TOP.x + 40, R_TOP.y + 40);
  const hole = g.createRadialGradient(0, 4, 2, 0, 0, 29);
  hole.addColorStop(0, "rgba(10,7,5,0.97)"); hole.addColorStop(0.7, "rgba(30,20,12,0.9)"); hole.addColorStop(1, "rgba(70,45,26,0.75)");
  g.fillStyle = hole; g.beginPath(); g.arc(0, 0, 29, 0, 6.283); g.fill();
  g.strokeStyle = "rgba(214,208,184,0.85)"; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 31, 0, 6.283); g.stroke();
  for (let i = 0; i < 14; i++) { const a = rr(0, 6.283); dabs(g, Math.cos(a) * 32, Math.sin(a) * 32, 6, 6, 14); }
  g.restore();
  for (let i = 0; i < 24; i++) run(g, R_METAL.x + rr(4, 296), R_METAL.y + 4, rr(14, 60), rr(1.5, 4));

  // ---- bakelite and rubber
  for (const [R, c] of [[R_KNOB, "#2e251d"], [R_CAP, "#372c22"], [R_RUB, "#34322d"]]) {
    g.fillStyle = c; g.fillRect(R.x, R.y, R.w, R.h);
    for (let i = 0; i < R.w * 9; i++) {
      g.fillStyle = rnd() > 0.55 ? `rgba(166,150,120,${rr(0.15, 0.5)})` : `rgba(8,6,4,${rr(0.2, 0.6)})`;
      g.fillRect(R.x + rr(0, R.w - 2), R.y + rr(0, R.h - 2), rr(1, 3), rr(1, 2));
    }
  }
  for (let x = R_KNOB.x + 3; x < R_KNOB.x + 196; x += 9) { // grip flutes
    g.fillStyle = "rgba(6,4,2,0.75)"; g.fillRect(x, R_KNOB.y, 3, 80);
    g.fillStyle = "rgba(170,152,122,0.5)"; g.fillRect(x + 3, R_KNOB.y, 1.6, 80);
  }
  g.strokeStyle = "rgba(186,168,134,0.75)"; g.lineWidth = 4; g.beginPath(); g.arc(R_CAP.x + 38, R_CAP.y + 40, 31, 0, 6.283); g.stroke();
  g.strokeStyle = "#e4dcbc"; g.lineWidth = 6; g.beginPath(); g.moveTo(R_CAP.x + 38, R_CAP.y + 40); g.lineTo(R_CAP.x + 20, R_CAP.y + 16); g.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ----------------------------------------------------------------
export default function make() {
  const map = paint();
  const enamelMat = new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0.08 });
  const metalMat = new THREE.MeshStandardMaterial({ map, roughness: 0.48, metalness: 0.3 });
  const paneMat = new THREE.MeshStandardMaterial({ map, roughness: 0.18, metalness: 0, transparent: true, side: THREE.DoubleSide, depthWrite: false });

  const out = new THREE.Group();
  out.name = "centrifuge";

  const bodyPart = buildBody();
  buildFittings(bodyPart);
  const body = new THREE.Mesh(bodyPart.geometry(46), enamelMat);
  body.name = "body";

  const { steel, tubes } = buildRotor();
  const rotor = new THREE.Mesh(steel.geometry(48), metalMat);
  rotor.name = "rotor";
  const buckets = new THREE.Mesh(tubes.geometry(50), metalMat);
  buckets.name = "buckets";

  const lid = new THREE.Mesh(buildLid().geometry(46), enamelMat);
  lid.name = "lid";
  lid.position.copy(HINGE);
  lid.rotation.set(-LID_OPEN, 0, 0.022);
  const pane = new THREE.Mesh(buildPane().geometry(46), paneMat);
  pane.name = "window";
  lid.add(pane);

  out.add(body, rotor, buckets, lid);
  return out;
}
