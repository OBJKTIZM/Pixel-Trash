// Stovetop whistling kettle, left behind: chipped dark-blue enamel, black handle.
// Metres, Y up, front +Z, spout to +X.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const SIDES = 16;

// body profile [radius, height], base edge up to the lid seat
const PROFILE = [[0.091, 0], [0.1045, 0.012], [0.105, 0.043], [0.093, 0.080], [0.069, 0.108], [0.046, 0.123]];
const ARC = [0];
for (let i = 1; i < PROFILE.length; i++)
  ARC.push(ARC[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]));
const LEN = ARC[ARC.length - 1];

// spout axis
const TIP = V(0.157, 0.126, 0);
const DIR = V(0.74, 0.67, 0).normalize();
const SP_U = V(0, 0, 1);
const SP_V = new THREE.Vector3().crossVectors(DIR, SP_U).normalize(); // points down and outward
const R_TIP = 0.0155, R_BASE = 0.0245;

// handle path [x, y, half width (z), half thickness]
const HANDLE = [
  [-0.072, 0.098, 0.0095, 0.0030], [-0.094, 0.146, 0.0085, 0.0030], [-0.090, 0.185, 0.0120, 0.0065],
  [-0.066, 0.210, 0.0140, 0.0090], [-0.030, 0.2215, 0.0145, 0.0095], [0.030, 0.2215, 0.0145, 0.0095],
  [0.066, 0.210, 0.0140, 0.0090], [0.090, 0.185, 0.0120, 0.0065], [0.094, 0.146, 0.0085, 0.0030],
  [0.072, 0.098, 0.0095, 0.0030],
];

/* ---------- atlas regions, in canvas pixels ---------- */
const RG = {
  body: [0, 0, 1024, 384], base: [0, 384, 256, 256], lid: [256, 384, 256, 256],
  spout: [512, 384, 512, 128], inside: [512, 512, 256, 64], capSide: [512, 576, 256, 64],
  capOut: [768, 512, 128, 128], capIn: [896, 512, 128, 128],
  handle: [0, 640, 1024, 96], knob: [0, 736, 256, 96],
};
const uv = (name, u, v) => {
  const [x, y, w, h] = RG[name];
  return [(x + 1 + u * (w - 2)) / 1024, 1 - (y + 1 + (1 - v) * (h - 2)) / 1024];
};

/* ---------- geometry helpers ---------- */
class Soup {
  constructor() { this.p = []; this.t = []; this.g = []; this.group = 0; }
  tri(a, b, c, ua, ub, uc) {
    this.g.push(this.group);
    this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    this.t.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  geo(crease) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const limit = Math.cos(THREE.MathUtils.degToRad(crease));
    const at = (i) => V(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]);
    const key = (i, grp) => `${grp}:${at(i).toArray().map((x) => Math.round(x * 1e5)).join(",")}`;
    const faces = [], shared = new Map();
    for (let f = 0; f < this.g.length; f++) {
      const a = at(f * 3), n = at(f * 3 + 1).sub(a).cross(at(f * 3 + 2).sub(a));
      const u = n.clone().normalize();
      faces.push(u);
      for (let k = 0; k < 3; k++) {
        const id = key(f * 3 + k, this.g[f]), corner = at(f * 3 + k);
        const e1 = at(f * 3 + (k + 1) % 3).sub(corner), e2 = at(f * 3 + (k + 2) % 3).sub(corner);
        if (!shared.has(id)) shared.set(id, []);
        shared.get(id).push({ u, w: e1.angleTo(e2) }); // weight by corner angle
      }
    }
    const normals = [];
    for (let f = 0; f < this.g.length; f++)
      for (let k = 0; k < 3; k++) {
        const sum = V(0, 0, 0);
        for (const o of shared.get(key(f * 3 + k, this.g[f]))) if (o.u.dot(faces[f]) >= limit) sum.addScaledVector(o.u, o.w);
        normals.push(...sum.normalize().toArray());
      }
    g.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    return g;
  }
}

/* ---------- body ---------- */
// the caved shoulder: [column, ring] -> push inward, drop
const DENT = {
  "5,3": [0.038, 0.008], "4,3": [0.022, 0.004], "6,3": [0.010, 0.001],
  "5,4": [0.013, 0.012], "4,4": [0.008, 0.007], "5,2": [0.007, 0],
};
function bodyVert(i, j) {
  const a = (i % SIDES) / SIDES * TAU;
  let [r, y] = PROFILE[j];
  const d = DENT[`${i % SIDES},${j}`];
  if (d) { r -= d[0]; y -= d[1]; }
  return V(r * Math.cos(a), y, r * Math.sin(a));
}
function bodyGeometry() {
  const s = new Soup();
  for (let j = 0; j < PROFILE.length - 1; j++) {
    for (let i = 0; i < SIDES; i++) {
      const a = bodyVert(i, j), b = bodyVert(i + 1, j), c = bodyVert(i + 1, j + 1), d = bodyVert(i, j + 1);
      const u0 = i / SIDES, u1 = (i + 1) / SIDES, v0 = ARC[j] / LEN, v1 = ARC[j + 1] / LEN;
      const A = uv("body", u0, v0), B = uv("body", u1, v0), C = uv("body", u1, v1), D = uv("body", u0, v1);
      s.group = (i === 4 || i === 5) && (j === 2 || j === 3) ? 1 : 0; // the hollow
      // split the dented quads across the fold
      if (i === 5 && j >= 2) { s.tri(a, d, b, A, D, B); s.tri(d, c, b, D, C, B); }
      else s.quad(a, d, c, b, A, D, C, B);
    }
  }
  // flat base, no centre point
  s.group = 2;
  const ring = [...Array(SIDES)].map((_, i) => bodyVert(i, 0));
  const bu = (p) => uv("base", 0.5 + p.x / 0.19, 0.5 + p.z / 0.19);
  for (let i = 1; i < SIDES - 1; i++) s.tri(ring[0], ring[i], ring[i + 1], bu(ring[0]), bu(ring[i]), bu(ring[i + 1]));
  return s.geo(60);
}

/* ---------- lid and knob ---------- */
function revolve(s, rings, n, map) {
  const vert = (i, j) => {
    const a = (i % n) / n * TAU;
    return V(rings[j][0] * Math.cos(a), rings[j][1], rings[j][0] * Math.sin(a));
  };
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1);
      s.quad(a, d, c, b, map(a, i, j), map(d, i, j + 1), map(c, i + 1, j + 1), map(b, i + 1, j));
    }
  return vert;
}
function lidGeometry() {
  const s = new Soup();
  revolve(s, [[0.0495, 0.1202], [0.0435, 0.1310], [0.0095, 0.1395]], 12,
    (p) => uv("lid", 0.5 + p.x / 0.102, 0.5 - p.z / 0.102));
  return s.geo(50);
}
function knobGeometry() {
  const s = new Soup(), n = 10;
  const rings = [[0.0105, 0.1375], [0.0175, 0.1520], [0.0130, 0.1615]];
  const vert = revolve(s, rings, n, (p, i, j) => uv("knob", i / n, j / 2));
  const top = [...Array(n)].map((_, i) => vert(i, 2));
  for (let i = 1; i < n - 1; i++)
    s.tri(top[0], top[i + 1], top[i], uv("knob", 0.5, 0.9), uv("knob", 0.55, 0.95), uv("knob", 0.45, 0.95));
  return s.geo(50);
}

/* ---------- spout ---------- */
function spoutGeometry(bodyMesh) {
  const n = 7, s = new Soup(), rin = [], rout = [], base = [];
  const ray = new THREE.Raycaster();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + Math.PI / 2; // one corner along the underside
    const off = SP_U.clone().multiplyScalar(Math.cos(a)).addScaledVector(SP_V, Math.sin(a));
    rout.push(TIP.clone().addScaledVector(off, R_TIP));
    rin.push(TIP.clone().addScaledVector(off, R_TIP - 0.0032));
    // base ring sits on the body surface
    const from = TIP.clone().addScaledVector(off, R_BASE);
    ray.set(from, DIR.clone().negate());
    const hit = ray.intersectObject(bodyMesh)[0];
    base.push(hit ? hit.point.addScaledVector(DIR, -0.001) : from.addScaledVector(DIR, -0.075));
  }
  const apex = TIP.clone().addScaledVector(DIR, -0.034);
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, u0 = i / n, u1 = (i + 1) / n;
    s.group = 0;
    s.quad(base[i], base[k], rout[k], rout[i],
      uv("spout", u0, 0), uv("spout", u1, 0), uv("spout", u1, 0.93), uv("spout", u0, 0.93));
    s.group = 1;
    s.quad(rout[i], rout[k], rin[k], rin[i],
      uv("spout", u0, 0.93), uv("spout", u1, 0.93), uv("spout", u1, 1), uv("spout", u0, 1));
    s.group = 2;
    s.tri(rin[i], rin[k], apex, uv("inside", u0, 1), uv("inside", u1, 1), uv("inside", (u0 + u1) / 2, 0));
  }
  return s.geo(62);
}

/* ---------- whistle cap, dropped to one side on its hinge ---------- */
function capGeometry(hinge) {
  const n = 10, R = 0.0185, T = 0.0065, s = new Soup();
  const N = V(0.42, 0.10, 0.90).normalize(); // outer face
  const down = V(0.16, -1, 0.02).addScaledVector(N, -V(0.16, -1, 0.02).dot(N)).normalize();
  const side = new THREE.Vector3().crossVectors(N, down).normalize();
  const centre = down.clone().multiplyScalar(R + 0.004).addScaledVector(N, 0.003);
  const front = [], back = [], fu = [], bu = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, x = Math.cos(a), y = Math.sin(a);
    const rim = centre.clone().addScaledVector(side, x * R).addScaledVector(down, y * R);
    front.push(rim.clone().addScaledVector(N, T / 2));
    back.push(rim.clone().addScaledVector(N, -T / 2));
    fu.push(uv("capOut", 0.5 + x * 0.5, 0.5 - y * 0.5));
    bu.push(uv("capIn", 0.5 - x * 0.5, 0.5 - y * 0.5));
  }
  const face = (a, b, c, ua, ub, uc, want) => {
    const m = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (m.dot(want) > 0) s.tri(a, b, c, ua, ub, uc); else s.tri(a, c, b, ua, uc, ub);
  };
  for (let i = 1; i < n - 1; i++) {
    face(front[0], front[i], front[i + 1], fu[0], fu[i], fu[i + 1], N);
    face(back[0], back[i], back[i + 1], bu[0], bu[i], bu[i + 1], N.clone().negate());
  }
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    const out = front[i].clone().add(front[k]).multiplyScalar(0.5).sub(centre);
    const u0 = i / n, u1 = (i + 1) / n;
    face(front[i], back[i], back[k], uv("capSide", u0, 1), uv("capSide", u0, 0), uv("capSide", u1, 0), out);
    face(front[i], back[k], front[k], uv("capSide", u0, 1), uv("capSide", u1, 0), uv("capSide", u1, 1), out);
  }
  // hinge strap, one sheet
  const w = side.clone().multiplyScalar(0.0045), end = down.clone().multiplyScalar(0.0085).addScaledVector(N, 0.0065);
  const h0 = w.clone().negate().addScaledVector(down, -0.002), h1 = w.clone().addScaledVector(down, -0.002);
  s.quad(h0, end.clone().sub(w), end.clone().add(w), h1,
    uv("capSide", 0.1, 1), uv("capSide", 0.1, 0.2), uv("capSide", 0.3, 0.2), uv("capSide", 0.3, 1));
  const g = s.geo(35);
  return g;
}

/* ---------- handle ---------- */
function handleGeometry(bodyMesh) {
  const n = 4, s = new Soup(), rings = [];
  const P = HANDLE.map(([x, y]) => V(x, y, 0));
  const len = [0];
  for (let i = 1; i < P.length; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
  const ray = new THREE.Raycaster();
  for (let j = 0; j < P.length; j++) {
    const prev = P[Math.max(0, j - 1)], next = P[Math.min(P.length - 1, j + 1)];
    const t = next.clone().sub(P[j]).normalize().add(P[j].clone().sub(prev).normalize()).normalize();
    const nor = V(-t.y, t.x, 0); // outward over the arch
    const [, , a, b] = HANDLE[j];
    const ring = [];
    for (let i = 0; i < n; i++) {
      const cx = [1, 1, -1, -1][i], cy = [-1, 1, 1, -1][i];
      let p = P[j].clone().addScaledVector(nor, cy * b);
      p.z += cx * a;
      if (j === 0 || j === P.length - 1) { // feet rest on the shoulder
        const other = j === 0 ? P[1] : P[P.length - 2];
        const d = P[j].clone().sub(other).normalize();
        ray.set(p.clone().addScaledVector(d, -0.04), d);
        const hit = ray.intersectObject(bodyMesh)[0];
        if (hit) p = hit.point.addScaledVector(d, 0.0008);
      }
      ring.push(p);
    }
    rings.push(ring);
  }
  const L = len[len.length - 1];
  for (let j = 0; j < P.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      s.group = j >= 2 && j <= 6 ? 1 : 2 + i + j * 4; // the grip shades soft, the straps crisp
      s.quad(rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i],
        uv("handle", len[j] / L, i / n), uv("handle", len[j] / L, (i + 1) / n),
        uv("handle", len[j + 1] / L, (i + 1) / n), uv("handle", len[j + 1] / L, i / n));
    }
  return s.geo(105);
}

/* ---------- paint ---------- */
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const lerp = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, f, o = 4) => {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < o; i++) { s += a * noise(p.x * f + i * 17.3, p.y * f + i * 5.1, p.z * f - i * 9.7); n += a; a *= 0.55; f *= 2.1; }
  return s / n;
};
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; return c; };
const shade = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; return c; };

const BLUE = [43, 66, 101], BLACK = [33, 31, 30], STEEL = [44, 37, 34], RUST = [110, 68, 40],
  RUST_D = [70, 43, 28], SCORCH = [27, 20, 16], BROWN = [72, 49, 33], LIME = [178, 170, 150];

// plain surfaces: fine grain and a slow unevenness
function plain(col, p, px, py, amt = 1) {
  const c = col.slice();
  const slow = fbm(p, 26, 3) - 0.5;
  const grain = hash(px >> 1, py >> 1, 7) - 0.5;
  shade(c, 1 + slow * 0.24 * amt + grain * 0.075 * amt + (noise(p.x * 420, p.y * 420, p.z * 420) - 0.5) * 0.06 * amt);
  if (slow > 0) mix(c, [96, 104, 114], slow * 0.22 * amt); // faded, a little dusty
  return c;
}

// an enamel chip: rusty steel inside, a ragged edge, a short brown run below
function chip(c, p, centre, r, run = 0) {
  const dx = p.x - centre.x, dy = p.y - centre.y, dz = p.z - centre.z;
  const d0 = Math.hypot(dx, dy, dz);
  if (d0 > r * 3 + run) return;
  if (run && dy < 0) {
    // straight down the wall, however it flares
    const turn = Math.atan2(p.z, p.x) - Math.atan2(centre.z, centre.x);
    const side = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * Math.hypot(p.x, p.z), t = -dy / run;
    const wid = r * 0.75 * (1 - t * 0.7) * (0.6 + 0.9 * noise(p.x * 160, p.y * 40, p.z * 160));
    const a = (1 - sm(wid * 0.2, wid, side)) * (1 - sm(0.35, 1, t));
    mix(c, BROWN, a * 0.78);
  }
  const d = d0 + (fbm(p, 130, 4) - 0.5) * r * 1.7;
  mix(c, BROWN, (1 - sm(r, r * 1.75, d)) * 0.5);
  mix(c, [96, 100, 108], (1 - sm(r + 0.0004, r + 0.0022, d)) * 0.3);
  if (d < r + 0.0008) {
    const inside = STEEL.slice();
    mix(inside, RUST_D, sm(0.35, 0.6, fbm(p, 230, 3)));
    mix(inside, RUST, sm(0.48, 0.75, fbm(p, 120, 4)) * 0.85);
    shade(inside, 0.9 + 0.2 * noise(p.x * 700, p.y * 700, p.z * 700));
    mix(c, inside, 1 - sm(r - 0.0006, r + 0.0008, d));
  }
}

function lime(c, p, a, px, py) {
  if (a <= 0) return;
  const l = LIME.slice();
  mix(l, [138, 122, 96], sm(0.4, 0.75, fbm(p, 210, 4)));
  shade(l, 0.9 + 0.18 * noise(p.x * 600, p.y * 600, p.z * 600) + (hash(px, py, 3) - 0.5) * 0.08);
  mix(c, l, Math.min(1, a));
}

// hairline that thins to nothing
function crack(c, p, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], ab = pts[i + 1].clone().sub(a);
    const t = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / ab.lengthSq()));
    const d = p.distanceTo(a.clone().addScaledVector(ab, t)) + (noise(p.x * 330, p.y * 330, p.z * 330) - 0.5) * 0.0022;
    const w = 0.0011 * (1 - (i + t) / (pts.length - 1));
    mix(c, STEEL, (1 - sm(w * 0.4, w + 0.0003, d)) * sm(0, 0.0003, w) * 0.9);
  }
}

const onBody = (deg, y) => {
  let r = 0.046;
  for (let j = 1; j < PROFILE.length; j++)
    if (y <= PROFILE[j][1]) { r = lerp(PROFILE[j - 1][0], PROFILE[j][0], (y - PROFILE[j - 1][1]) / (PROFILE[j][1] - PROFILE[j - 1][1])); break; }
  const a = deg * Math.PI / 180;
  return V(r * Math.cos(a), y, r * Math.sin(a));
};

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  const img = g.createImageData(1024, 1024);
  const region = (name, fn) => {
    const [x0, y0, w, h] = RG[name];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = fn(Math.min(1, Math.max(0, (x - 1) / (w - 2))), Math.min(1, Math.max(0, 1 - (y - 1) / (h - 2))), x0 + x, y0 + y);
        const o = ((y0 + y) * 1024 + x0 + x) * 4;
        img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
      }
  };

  const chips = [
    [onBody(113, 0.083), 0.0165, 0.040], [onBody(126, 0.092), 0.0085, 0.018],
    [onBody(64, 0.040), 0.0060, 0], [onBody(292, 0.084), 0.0115, 0.034], [onBody(305, 0.078), 0.0065, 0.014], [onBody(212, 0.052), 0.0050, 0.012],
    [onBody(22, 0.110), 0.0045, 0.012],
  ];
  const cracks = [
    [onBody(117, 0.090), onBody(127, 0.105), onBody(130, 0.117)],
    [onBody(108, 0.080), onBody(92, 0.083), onBody(82, 0.094)],
  ];
  const feet = [onBody(0, 0.101), onBody(180, 0.101)];

  region("body", (u, v, px, py) => {
    const s = v * LEN;
    let j = 0;
    while (j < PROFILE.length - 2 && s > ARC[j + 1]) j++;
    const t = (s - ARC[j]) / (ARC[j + 1] - ARC[j]);
    const r = lerp(PROFILE[j][0], PROFILE[j + 1][0], t), y = lerp(PROFILE[j][1], PROFILE[j + 1][1], t);
    const a = u * TAU, p = V(r * Math.cos(a), y, r * Math.sin(a));
    const c = plain(BLUE, p, px, py);

    // pressed step under the lid seat and a rolled bottom seam
    mix(c, [14, 20, 32], (1 - sm(0.001, 0.0045, Math.abs(s - (LEN - 0.0035)))) * 0.55);
    mix(c, [110, 126, 150], (1 - sm(0.0006, 0.0028, Math.abs(s - (LEN - 0.0085)))) * 0.35);

    // weld ring where the spout joins
    const rel = p.clone().sub(TIP), along = rel.dot(DIR);
    const off = rel.addScaledVector(DIR, -along).length();
    if (p.x > 0.02) {
      mix(c, [12, 18, 30], (1 - sm(0.001, 0.004, Math.abs(off - 0.0262))) * 0.6);
      mix(c, [104, 122, 150], (1 - sm(0.0006, 0.0028, Math.abs(off - 0.0305))) * 0.32);
    }

    const deg = a * 180 / Math.PI;
    const hollow = (1 - sm(8, 30, Math.abs(deg - 111) + (fbm(p, 60, 3) - 0.5) * 16)) * (1 - sm(0.006, 0.026, Math.abs(y - 0.086)));
    mix(c, [16, 22, 36], hollow * 0.42);

    for (const [cc, cr, run] of chips) chip(c, p, cc, cr, run);
    for (const k of cracks) crack(c, p, k);

    // scorch climbing from the flame
    const high = 0.023 + 0.040 * Math.pow(fbm(V(p.x, 0, p.z), 24, 3), 2) + 0.016 * Math.max(0, Math.cos(a - 1.15));
    const h = y + (fbm(p, 75, 5) - 0.5) * 0.030;
    mix(c, BROWN, (1 - sm(high - 0.006, high + 0.017, h)) * 0.8);
    const black = SCORCH.slice();
    mix(black, [50, 33, 23], sm(0.4, 0.7, fbm(p, 95, 4)));
    shade(black, 0.9 + 0.2 * noise(p.x * 500, p.y * 500, p.z * 500));
    mix(c, black, (1 - sm(high - 0.019, high + 0.002, h)) * 0.97);
    // bare rusty steel along the bottom corner
    const edge = 1 - sm(0.0035, 0.0125, y + (fbm(p, 130, 4) - 0.5) * 0.015);
    mix(c, RUST_D, edge * 0.8);
    mix(c, RUST, edge * sm(0.5, 0.75, fbm(p, 160, 4)) * 0.6);

    // handle feet: riveted plates
    for (const f of feet) {
      const da = Math.atan2(Math.sin(a - Math.atan2(f.z, f.x)), Math.cos(a - Math.atan2(f.z, f.x))) * r;
      const dy = y - f.y;
      const q = Math.pow(Math.pow(Math.abs(da) / 0.0145, 4) + Math.pow(Math.abs(dy) / 0.0125, 4), 0.25);
      mix(c, [10, 12, 18], (1 - sm(1.0, 1.35, q)) * sm(-0.2, -1, dy / 0.0125) * 0.6);
      if (q < 1.05) {
        const pl = plain([36, 35, 37], p, px, py, 0.8);
        mix(pl, [112, 110, 108], sm(0.55, 0.95, q) * sm(0.1, 0.8, dy / 0.0125) * 0.55);
        for (const sx of [-0.0085, 0.0085]) {
          const rd = Math.hypot(da - sx, dy + 0.0045);
          mix(pl, RUST_D, (1 - sm(0.0030, 0.0055, rd)) * 0.8);
          mix(pl, dy + 0.0045 > 0 ? [128, 118, 104] : [56, 44, 36], 1 - sm(0.0020, 0.0032, rd));
        }
        mix(c, pl, 1 - sm(0.92, 1.05, q));
      }
    }

    // dried limescale run from under the spout
    const wob = (fbm(p, 90, 3) - 0.5) * 0.012;
    const run = (1 - sm(0.002, 0.011, Math.abs(p.z + wob - 0.003))) * sm(0.012, 0.045, y) * (1 - sm(0.052, 0.064, y));
    if (p.x > 0.05) lime(c, p, run * sm(0.32, 0.62, fbm(p, 140, 3)) * 0.85, px, py);
    return c;
  });

  region("base", (u, v, px, py) => {
    const p = V((u - 0.5) * 0.19, 0, (v - 0.5) * 0.19), r = Math.hypot(p.x, p.z);
    const c = plain([52, 40, 32], p, px, py);
    mix(c, SCORCH, sm(0.4, 0.62, fbm(p, 42, 5)) * 0.9);
    mix(c, RUST_D, (1 - sm(0.005, 0.02, Math.abs(r - 0.062) + (fbm(p, 110, 4) - 0.5) * 0.02)) * 0.75);
    mix(c, [34, 50, 76], sm(0.084, 0.093, r + (fbm(p, 80, 4) - 0.5) * 0.02) * 0.5);
    return c;
  });

  const lidChips = [[V(0.016, 0, 0.0455), 0.0072], [V(-0.046, 0, -0.012), 0.0045], [V(0.040, 0, 0.026), 0.0028]];
  region("lid", (u, v, px, py) => {
    const p = V((u - 0.5) * 0.102, 0, (0.5 - v) * 0.102), r = Math.hypot(p.x, p.z);
    const c = plain(BLUE, p.clone().add(V(0, 0.13, 0)), px, py);
    mix(c, [14, 20, 32], (1 - sm(0.0008, 0.0032, Math.abs(r - 0.0405))) * 0.55);
    mix(c, [112, 128, 154], (1 - sm(0.0006, 0.0026, Math.abs(r - 0.0448))) * 0.42);
    mix(c, [30, 28, 30], (1 - sm(0.012, 0.022, r + (fbm(p, 150, 3) - 0.5) * 0.008)) * 0.6);
    // worn, rusty rim in one arc
    const near = sm(0.2, 0.9, Math.cos(Math.atan2(p.z, p.x) - 1.3));
    mix(c, RUST_D, near * sm(0.043, 0.050, r + (fbm(p, 170, 4) - 0.5) * 0.010) * 0.9);
    for (const [cc, cr] of lidChips) chip(c, p, cc, cr);
    return c;
  });

  region("spout", (u, v, px, py) => {
    const a = u * TAU + Math.PI / 2, rad = lerp(R_BASE, R_TIP, v);
    const off = SP_U.clone().multiplyScalar(Math.cos(a)).addScaledVector(SP_V, Math.sin(a));
    const p = TIP.clone().addScaledVector(DIR, -(0.93 - v) * 0.075).addScaledVector(off, rad);
    const c = plain(BLUE, p, px, py);
    mix(c, [12, 18, 30], (1 - sm(0.02, 0.11, v)) * 0.4);
    chip(c, p, TIP.clone().addScaledVector(DIR, -0.030).add(V(-0.004, 0.002, R_TIP + 0.002)), 0.0048, 0.012);
    const n = fbm(p, 130, 4) - 0.5, under = Math.max(0, Math.sin(a));
    // crust round the mouth, running further back underneath
    const reach = 0.70 - 0.34 * Math.pow(under, 4);
    let k = sm(reach - 0.07, reach + 0.11, v + n * 0.55);
    k *= 0.72 + 0.28 * sm(0.75, 0.9, v + n * 0.3);
    lime(c, p, k + Math.pow(under, 6) * sm(0.05, 0.4, v) * sm(0.38, 0.62, fbm(p, 150, 3)) * 0.75, px, py);
    return c;
  });

  region("inside", (u, v, px, py) => {
    const p = V(u * 0.09, v * 0.04, 0.3);
    const c = plain([24, 20, 17], p, px, py);
    lime(c, p, sm(0.55, 0.95, v + (fbm(p, 190, 4) - 0.5) * 0.6) * 0.85, px, py);
    return c;
  });

  region("capSide", (u, v, px, py) => {
    const p = V(u * 0.116, v * 0.01, 0.1);
    const c = plain([74, 70, 66], p, px, py);
    mix(c, RUST_D, sm(0.45, 0.7, fbm(p, 120, 4)) * 0.8);
    lime(c, p, sm(0.55, 0.75, fbm(p, 90, 4)) * 0.6, px, py);
    return c;
  });

  // cap, outer face: black enamel with a pressed ring and whistle holes
  region("capOut", (u, v, px, py) => {
    const p = V((u - 0.5) * 0.037, (v - 0.5) * 0.037, 0.2), r = Math.hypot(p.x, p.y);
    const c = plain([54, 52, 52], p, px, py);
    mix(c, [140, 134, 124], (1 - sm(0.0006, 0.0024, Math.abs(r - 0.0148))) * 0.6 * sm(-0.012, 0.012, p.y));
    mix(c, [10, 9, 8], (1 - sm(0.0006, 0.0022, Math.abs(r - 0.0122))) * 0.8);
    mix(c, [128, 120, 106], (1 - sm(0.0042, 0.0072, r)) * 0.55 * sm(-0.006, 0.006, p.y));
    mix(c, [9, 7, 6], 1 - sm(0.0030, 0.0044, r));
    mix(c, RUST_D, sm(0.010, 0.019, r - p.y * 0.4 + (fbm(p, 220, 4) - 0.5) * 0.012) * 0.85);
    return c;
  });
  region("capIn", (u, v, px, py) => {
    const p = V((u - 0.5) * 0.037, (v - 0.5) * 0.037, 0.4), r = Math.hypot(p.x, p.y);
    const c = plain([60, 52, 45], p, px, py);
    lime(c, p, sm(0.006, 0.013, r + (fbm(p, 200, 4) - 0.5) * 0.012) * (1 - sm(0.015, 0.019, r)) * 0.95, px, py);
    return c;
  });

  // handle: black, rubbed greyer on the grip, rust creeping up from the feet
  const P = HANDLE.map(([x, y]) => V(x, y, 0));
  const len = [0];
  for (let i = 1; i < P.length; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = len[len.length - 1];
  region("handle", (u, v, px, py) => {
    const s = u * L, a = v * TAU, p = V(s, Math.cos(a) * 0.012, Math.sin(a) * 0.012);
    const c = plain(BLACK, p, px, py, 1.3);
    const grip = sm(len[2] - 0.004, len[2] + 0.010, s) * (1 - sm(len[7] - 0.010, len[7] + 0.004, s));
    // rubbed where the hand goes, on the top face
    mix(c, [86, 79, 70], grip * sm(0.52, 0.75, fbm(p, 55, 4)) * sm(0.25, 0.55, v) * (1 - sm(0.65, 0.95, v)) * 0.55);
    // collars where grip meets strap, with a screw on the side faces
    for (const e of [len[2], len[7]]) {
      const dir = e === len[2] ? 1 : -1, d = (s - e) * dir;
      mix(c, [8, 7, 7], (1 - sm(0.001, 0.003, Math.abs(d - 0.006))) * 0.85);
      mix(c, [104, 98, 90], (1 - sm(0.0006, 0.0024, Math.abs(d - 0.0095))) * 0.45);
      for (const sv of [0.3, 0.7]) {
        const rd = Math.hypot(d - 0.019, (v - sv) * 0.072);
        mix(c, [6, 5, 5], 1 - sm(0.0033, 0.0048, rd));
        mix(c, [120, 108, 92], 1 - sm(0.0018, 0.0030, rd));
      }
    }
    const foot = Math.min(s, L - s) + (fbm(p, 120, 4) - 0.5) * 0.030;
    mix(c, RUST_D, (1 - sm(0.008, 0.040, foot)) * 0.85);
    mix(c, RUST, (1 - sm(0.004, 0.022, foot)) * sm(0.45, 0.72, fbm(p, 190, 4)) * 0.6);
    return c;
  });

  region("knob", (u, v, px, py) => {
    const a = u * TAU, p = V(Math.cos(a) * 0.016, v * 0.024, Math.sin(a) * 0.016);
    const c = plain(BLACK, p, px, py, 1.3);
    mix(c, [88, 82, 74], sm(0.62, 0.95, v) * sm(0.4, 0.7, fbm(p, 120, 3)) * 0.45);
    mix(c, BROWN, (1 - sm(0.05, 0.3, v + (fbm(p, 200, 3) - 0.5) * 0.3)) * 0.7);
    return c;
  });

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = makeTexture();
  const enamel = new THREE.MeshStandardMaterial({ name: "enamel", map, roughness: 0.34, metalness: 0.12, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ name: "black", map, roughness: 0.52, metalness: 0.05, side: THREE.DoubleSide });

  const kettle = new THREE.Group();
  kettle.name = "stovetop kettle";
  const add = (name, geo, mat, parent = kettle) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const body = add("body", bodyGeometry(), enamel);
  body.updateMatrixWorld(true);
  add("spout", spoutGeometry(body), enamel);
  add("handle", handleGeometry(body), black);
  const lid = add("lid", lidGeometry(), enamel);
  add("lid knob", knobGeometry(), black, lid);
  const hinge = TIP.clone().add(V(-0.003, -0.002, R_TIP - 0.001));
  const cap = add("spout cap", capGeometry(hinge), black);
  cap.position.copy(hinge);
  return kettle;
}
