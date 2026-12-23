import * as THREE from "three";

// A knotted clear recycling bag full of bottles and cans.
// One film body shaped by what is inside it, a knot with two ears, and a bottle
// neck pushing out of a tear. The texture is baked texel by texel from 3D
// positions, so everything painted keeps its true size on the surface.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, s) => noise(p.x * s, p.y * s, p.z * s) * 0.65 + noise(p.x * s * 2.7 + 9, p.y * s * 2.7, p.z * s * 2.7) * 0.35;

// ---------------------------------------------------------------- shape

const SIDES = 16;
// [height, radius] of the sack before the contents push it about
const PROFILE = [
  [0.000, 0.226], [0.046, 0.260], [0.110, 0.267], [0.186, 0.254], [0.266, 0.237],
  [0.348, 0.220], [0.428, 0.184], [0.495, 0.108], [0.532, 0.042],
];
const TOP = PROFILE.length - 1;
const centre = (y) => ({ x: -0.026 * (y / 0.53) ** 2, z: -0.012 * (y / 0.53) ** 2 });

// angle from the front (deg), height, push (m): corners and round ends of what
// is inside pressing out, and the hollows between them
const LUMPS = [
  [-30, 0.190, 0.026], [-88, 0.205, 0.034], [-62, 0.350, 0.026], [-98, 0.420, 0.028], [26, 0.340, 0.024],
  [-8, 0.425, 0.020], [78, 0.270, 0.034], [96, 0.390, 0.028], [62, 0.105, 0.026], [140, 0.225, 0.030],
  [118, 0.360, 0.026], [176, 0.300, 0.028], [-150, 0.150, 0.030], [-164, 0.410, 0.022], [-128, 0.275, 0.030],
  [-48, 0.085, 0.024],
  [-55, 0.250, -0.022], [-105, 0.310, -0.028], [52, 0.210, -0.020], [105, 0.195, -0.024], [8, 0.265, -0.014],
  [-22, 0.350, -0.014], [155, 0.350, -0.022], [-140, 0.350, -0.022], [-115, 0.130, -0.016], [48, 0.420, -0.016],
];
const wrap = (d) => ((d % 360) + 540) % 360 - 180;

function bodyRings() {
  return PROFILE.map(([y0, r0], j) => {
    const ring = [];
    for (let i = 0; i < SIDES; i++) {
      const mid = j > 0 && j < TOP;
      const th = -Math.PI + (i / SIDES) * TAU + (mid ? (hash(i, j, 3) - 0.5) * 0.10 : 0);
      let y = y0 + (mid && j > 1 && j < TOP - 1 ? (hash(i, j, 5) - 0.5) * 0.022 : 0);
      let r = r0 * (1 + (hash(i, j, 7) - 0.5) * (mid ? 0.045 : 0.05));
      if (mid && j < TOP - 1) for (const [deg, ly, push] of LUMPS) {
        const d = Math.hypot(wrap((th * 180) / Math.PI - deg) * (Math.PI / 180) * 0.25, y0 - ly);
        r += push * clamp(1 - d / 0.11) * 1.25;
      }
      if (j === 0) {                         // uneven foot, rucked in places, things slid out in others
        y = [0, 0, 0.006, 0, 0, 0, 0.008, 0, 0, 0, 0.004, 0, 0, 0.005, 0, 0][i];
        r += [0, 0, 0.038, 0.010, -0.014, 0.020, -0.008, 0, -0.012, 0.022, 0.004, 0, 0.038, 0.010, -0.010, 0.006][i];
      }
      if (j === TOP - 1) r *= i % 2 ? 1.20 : 0.86; // gathered pleats under the tie
      if (j === TOP) r *= i % 2 ? 1.28 : 0.78;
      const c = centre(y);
      ring.push(V(c.x + Math.sin(th) * r, y, c.z + Math.cos(th) * r));
    }
    return ring;
  });
}

// ---------------------------------------------------------------- mesh helpers

const tris = []; // {p:[3], uv:[3] (px), part, group}
function tri(p, uv, part, group = "bag") { tris.push({ p, uv, part, group }); }
function quad(a, b, c, d, ua, ub, uc, ud, part, group, flip) {
  if (flip) { tri([a, b, d], [ua, ub, ud], part, group); tri([b, c, d], [ub, uc, ud], part, group); }
  else { tri([a, b, c], [ua, ub, uc], part, group); tri([a, c, d], [ua, uc, ud], part, group); }
}

const TEX = 1024;
const BODY_H = 660;

function build() {
  tris.length = 0;
  const rings = bodyRings();

  // arc length down the sides sets v
  const vAt = [0];
  for (let j = 1; j < rings.length; j++) {
    let d = 0;
    for (let i = 0; i < SIDES; i++) d += rings[j][i].distanceTo(rings[j - 1][i]);
    vAt[j] = vAt[j - 1] + d / SIDES;
  }
  const uvB = (j, i) => {
    const p = rings[j][i % SIDES], c = centre(p.y);
    let th = Math.atan2(p.x - c.x, p.z - c.z);
    if (i === 0 && th > 0) th -= TAU;
    if (i === SIDES && th < 0) th += TAU;
    if (i === SIDES && th < 1) th += TAU;
    return [4 + ((th + Math.PI) / TAU) * (TEX - 16), BODY_H - 4 - (vAt[j] / vAt[TOP]) * (BODY_H - 8)];
  };

  for (let j = 0; j < TOP; j++) {
    for (let i = 0; i < SIDES; i++) {
      const k = (i + 1) % SIDES;
      const a = rings[j][i], b = rings[j][k], c = rings[j + 1][k], d = rings[j + 1][i];
      // pick the diagonal that bulges, so lumps stay full
      const out = (p, q) => { const m = p.clone().add(q).multiplyScalar(0.5), o = centre(m.y); return Math.hypot(m.x - o.x, m.z - o.z); };
      quad(a, b, c, d, uvB(j, i), uvB(j, i + 1), uvB(j + 1, i + 1), uvB(j + 1, i), "film", "bag", out(b, d) > out(a, c));
      if (j >= TOP - 2) tris[tris.length - 1].pleat = tris[tris.length - 2].pleat = true;
    }
  }

  // underside: flat polygon, no centre point
  {
    const uvBase = (p) => [130 + p.x * 390, 800 + p.z * 390];
    const r = rings[0];
    const contour = r.map((p) => new THREE.Vector2(p.x, p.z));
    for (const f of THREE.ShapeUtils.triangulateShape(contour, [])) {
      let [a, b, c] = f.map((n) => r[n]);
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      if (n.y > 0) [b, c] = [c, b];
      tri([a, b, c], [uvBase(a), uvBase(b), uvBase(c)], "base");
    }
  }

  // knot: the pleated neck closes into an 8-sided lump
  const neck = rings[TOP];
  const M = SIDES / 2;
  const nc = neck.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / SIDES);
  const knotRing = (dy, r, ox, oz, tw, seed) => Array.from({ length: M }, (_, k) => {
    const th = -Math.PI + ((2 * k + 1) / SIDES) * TAU + tw;
    const rr = r * (1 + (hash(k, seed, 11) - 0.5) * 0.42);
    return V(nc.x + ox + Math.sin(th) * rr, nc.y + dy + (hash(k, seed, 13) - 0.5) * 0.020, nc.z + oz + Math.cos(th) * rr * 0.86);
  });
  const bulge = knotRing(0.036, 0.066, -0.006, 0, 0.15, 1);
  const top = knotRing(0.069, 0.034, -0.010, 0.002, 0.45, 2);
  const uvK = (k, row) => [280 + k * 26, 790 - row * 62];
  for (let k = 0; k < M; k++) {
    const n0 = neck[2 * k], n1 = neck[(2 * k + 1) % SIDES], n2 = neck[(2 * k + 2) % SIDES];
    const b0 = bulge[k], b1 = bulge[(k + 1) % M];
    // neck[2k..2k+2] up to bulge[k..k+1]
    tri([n0, n1, b0], [uvK(k, 0), uvK(k + 0.5, 0), uvK(k, 1)], "knot");
    tri([n1, b1, b0], [uvK(k + 0.5, 0), uvK(k + 1, 1), uvK(k, 1)], "knot");
    tri([n1, n2, b1], [uvK(k + 0.5, 0), uvK(k + 1, 0), uvK(k + 1, 1)], "knot");
    quad(b0, b1, top[(k + 1) % M], top[k], uvK(k, 1), uvK(k + 1, 1), uvK(k + 1, 2), uvK(k, 2), "knot", "bag");
  }
  for (let k = 1; k < M - 1; k++) {
    const u = (p) => [520 + (p.x - nc.x) * 900, 720 + (p.z - nc.z) * 900];
    tri([top[0], top[k], top[k + 1]], [u(top[0]), u(top[k]), u(top[k + 1])], "knot");
  }

  // two short ears of film, thin sheets
  const ear = (a, b, mid, tipA, notch, tipB, ux) => {
    const [m0, m1] = mid;
    const U = (x, y) => [ux + x, 850 - y];
    quad(a, b, m1, m0, U(30, 0), U(90, 0), U(110, 80), U(10, 80), "ear", "sheet");
    tri([m0, notch, tipA], [U(10, 80), U(60, 125), U(0, 170)], "ear", "sheet");
    tri([m0, m1, notch], [U(10, 80), U(110, 80), U(60, 125)], "ear", "sheet");
    tri([m1, tipB, notch], [U(110, 80), U(120, 165), U(60, 125)], "ear", "sheet");
  };
  const O = (x, y, z) => V(nc.x + x, nc.y + y, nc.z + z);
  // left ear stands up and leans out, right ear flops over
  ear(top[1], top[2], [O(-0.064, 0.118, -0.004), O(-0.062, 0.072, 0.034)],
    O(-0.110, 0.122, -0.012), O(-0.090, 0.094, 0.018), O(-0.102, 0.064, 0.048), 540);
  ear(top[5], top[4], [O(0.058, 0.110, -0.024), O(0.066, 0.072, 0.028)],
    O(0.102, 0.102, -0.038), O(0.088, 0.078, 0.004), O(0.108, 0.048, 0.040), 690);

  // the tear, and the bottle pushing out of it
  const hit = raycast(0.62, 0.178);
  const n = hit.n.clone().setY(0).normalize();
  const side = V(0, 1, 0).cross(n).normalize();
  const axis = n.clone().addScaledVector(side, 0.30).add(V(0, -0.16, 0)).normalize();
  const e1 = V(0, 1, 0).cross(axis).normalize(), e2 = axis.clone().cross(e1).normalize();
  const root = hit.p.clone().addScaledVector(axis, -0.028);
  const N = 10;
  const ring = (d, r) => Array.from({ length: N }, (_, k) => {
    const a = (k / N) * TAU;
    return root.clone().addScaledVector(axis, d).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r);
  });
  const prof = [
    { d: 0.000, r: 0.046, v: 0 }, { d: 0.066, r: 0.042, v: 62 }, { d: 0.116, r: 0.0165, v: 122 },
    { d: 0.142, r: 0.0165, v: 150 }, { d: 0.143, r: 0.0225, v: 164 }, { d: 0.167, r: 0.0218, v: 196 },
  ].map((s) => ({ ...s, ring: ring(s.d, s.r) }));
  // bands: shoulder, neck, cap underside, cap
  const rows = [[0, 2], [2, 3], [3, 4], [4, 5]];
  for (const [a, b] of rows) {
    const A = prof[a], B = prof[b];
    for (let k = 0; k < N; k++) {
      const l = (k + 1) % N;
      const u = (i, s) => [860 + i * 16, 1000 - s.v];
      quad(A.ring[k], A.ring[l], B.ring[l], B.ring[k], u(k, A), u(k + 1, A), u(k + 1, B), u(k, B), a >= 3 ? "cap" : "bottle", "bottle");
    }
  }
  const capTop = prof[5].ring;
  for (let k = 1; k < N - 1; k++) {
    const u = (j) => [800 + Math.cos((j / N) * TAU) * 30, 960 + Math.sin((j / N) * TAU) * 30];
    tri([capTop[0], capTop[k], capTop[k + 1]], [u(0), u(k), u(k + 1)], "captop", "bottle");
  }

  // torn film lifting off the bottle
  const flap = (ang, rad, len, ux) => {
    const at = (a, r, d) => hit.p.clone().addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r).addScaledVector(n, d);
    const skin = (q) => {
      const o = centre(q.y);
      return raycast(Math.atan2(q.x - o.x, q.z - o.z), q.y).p.addScaledVector(n, 0.0015);
    };
    const a = skin(at(ang - 0.55, rad, 0)), b = skin(at(ang + 0.55, rad, 0));
    const c = skin(at(ang + 0.12, rad + len * 0.45, 0)).addScaledVector(n, 0.034);
    tri([a, b, c], [[ux, 930], [ux + 80, 930], [ux + 48, 870]], "flap", "sheet");
  };
  flap(Math.PI * 0.50, 0.056, 0.080, 420);   // top
  flap(Math.PI * 1.08, 0.058, 0.060, 520);   // side
  flap(Math.PI * 1.72, 0.056, 0.060, 620);   // low

  return { rings, tear: { p: hit.p, n, e1, e2 }, nc, bottle: { root, axis } };
}

// ray from the sack's middle line outwards, angle measured from +Z
function raycast(th, y) {
  const c = centre(y);
  const ray = new THREE.Ray(V(c.x, y, c.z), V(Math.sin(th), 0, Math.cos(th)));
  let best = null, bd = 1e9;
  const t = V(0, 0, 0);
  for (const f of tris) {
    if (f.part !== "film") continue;
    if (ray.intersectTriangle(f.p[0], f.p[1], f.p[2], false, t)) {
      const d = t.distanceTo(ray.origin);
      if (d < bd) { bd = d; best = { p: t.clone(), n: f.p[1].clone().sub(f.p[0]).cross(f.p[2].clone().sub(f.p[0])).normalize() }; }
    }
  }
  return best || { p: V(Math.sin(th) * 0.25, y, Math.cos(th) * 0.25), n: V(Math.sin(th), 0, Math.cos(th)) };
}

// ---------------------------------------------------------------- smooth normals with creases

function geometry(list, crease) {
  const key = (p) => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
  const faces = list.map((f) => {
    const n = f.p[1].clone().sub(f.p[0]).cross(f.p[2].clone().sub(f.p[0]));
    return { f, n, u: n.clone().normalize() };
  });
  const at = new Map();
  for (const face of faces) for (let c = 0; c < 3; c++) {
    const k = key(face.f.p[c]);
    const a = face.f.p[(c + 1) % 3].clone().sub(face.f.p[c]), b = face.f.p[(c + 2) % 3].clone().sub(face.f.p[c]);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push({ face, w: a.angleTo(b) });
  }
  const pos = [], nor = [], uv = [];
  const cos = Math.cos((crease * Math.PI) / 180);
  for (const face of faces) {
    face.f.vn = [];
    for (let c = 0; c < 3; c++) {
      const p = face.f.p[c], n = V(0, 0, 0);
      const side = face.f.part === "film";
      for (const o of at.get(key(p))) {
        if (side && o.face.f.part !== "film") continue;
        const soft = side && !face.f.pleat && !o.face.f.pleat;
        if (o.face.u.dot(face.u) >= (soft ? -0.1 : cos)) n.addScaledVector(o.face.u, o.w);
      }
      n.normalize();
      face.f.vn[c] = n;
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z);
      uv.push(face.f.uv[c][0] / TEX, 1 - face.f.uv[c][1] / TEX);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// ---------------------------------------------------------------- what is inside

const FILM = [170, 176, 171];
const GAP = [50, 50, 43];

const CLEAR = [[166, 186, 190], [196, 204, 198], [140, 164, 174], [206, 206, 194]];
const BOTTLE = [[96, 126, 96], [128, 98, 68], [160, 180, 184]];
const CAN = [[150, 152, 148], [116, 118, 114], [170, 166, 154]];
const LABEL = [[148, 92, 80], [82, 102, 130], [164, 142, 98], [88, 120, 104]];
const CARTON = [[140, 118, 92], [160, 146, 122], [114, 102, 86]];
const PAPER = [[214, 208, 190], [180, 166, 140], [202, 200, 190]];

// each thing as a flat shape: how far inside its outline (d), its colour and its shading there
function sample(it, t, s) {
  const { type, len: L, R, col: body, seed } = it;
  const x = t + L / 2, q0 = s / R;
  if (type === "bottle" || type === "crushed") {
    const crushed = type === "crushed";
    let w;
    if (x < 0.02) w = R * (0.78 + 0.22 * smooth(0, 0.02, x));
    else if (x < L - 0.095) w = R;
    else if (x < L - 0.04) w = lerp(R, 0.014, smooth(L - 0.095, L - 0.04, x));
    else if (x < L - 0.021) w = 0.014;
    else w = 0.0175;
    if (crushed && x < L - 0.05) {
      const k = clamp(x / (L - 0.05)) * 4, a = Math.min(3, Math.floor(k));
      const at = (n) => (n === 0 || n === 4 ? 0.95 : 0.52 + hash(Math.floor(seed * 9), n, s > 0 ? 1 : 2) * 0.6);
      w *= lerp(at(a), at(a + 1), k - a);
    }
    const d = Math.min(w - Math.abs(s), x, L - x);
    let col = body;
    const q = s / Math.max(w, 0.01);
    let sh = 1 - 0.28 * q * q + 0.22 * Math.exp(-(((q - 0.42) / 0.17) ** 2));
    if (crushed) {                           // flat folds across the squashed plastic
      const k = (t * 0.8 + s * (seed % 2 < 1 ? 1.1 : -1.1)) / 0.052 + seed;
      const f = k - Math.floor(k);
      sh *= (Math.floor(k) % 2 ? 0.84 : 1.12) * (f < 0.08 ? 1.25 : 1);
    }
    if (x > L - 0.021) { col = it.cap; sh = 1; }
    else if (it.label && x > L * 0.24 && x < L * 0.52) { col = it.label; if (Math.abs(x - L * 0.38) < 0.008 && Math.abs(q) < 0.6) sh *= 0.74; }
    if (x < 0.026) sh *= 0.84;
    return { d, col, sh };
  }
  if (type === "can") {
    const bent = seed % 3 < 1.1;
    const w = bent ? R * (1 - 0.34 * Math.exp(-(((t - 0.008) / 0.018) ** 2))) : R;
    const q = s / w;
    const end = L / 2 - 0.009 * q0 * q0;
    const d = Math.min(w - Math.abs(s), end - Math.abs(t));
    let col = body;
    if (it.label && Math.abs(t + 0.006) < 0.034) col = it.label;
    let sh = 1 - 0.38 * q * q + 0.28 * Math.exp(-(((q - 0.38) / 0.16) ** 2));
    if (bent) sh *= t > 0.008 + s * 0.5 ? 1.12 : 0.80;
    if (t < -end + 0.012) sh *= 0.72;
    const lid = Math.hypot(s / R, (t - (L / 2 - 0.016)) / 0.015);
    if (lid < 1) { col = CAN[0]; sh = lid > 0.72 ? 1.24 : lid > 0.52 ? 0.68 : 0.96; }
    return { d, col, sh };
  }
  if (type === "carton") {
    const gable = L - 0.04;
    const w = x < gable ? R : lerp(R, 0.01, clamp((x - gable) / 0.034));
    const d = Math.min(w - Math.abs(s), x, L - x);
    let col = body, sh = s < -R * 0.35 ? 0.80 : 1.04;
    if (x > L * 0.18 && x < L * 0.62 && s > -R * 0.35) col = body.map((v, i) => lerp(v, it.label ? it.label[i] : 180, 0.55));
    if (Math.abs(x - L * 0.45) < 0.012 && Math.abs(s - R * 0.25) < R * 0.45) sh *= 0.75;
    if (x > gable) sh *= s + (x - gable) * 0.6 > 0.004 ? 1.12 : 0.84;
    if (x > L - 0.008) sh *= 0.76;
    return { d, col, sh };
  }
  // a torn sheet of paper or a flat card
  const jag = (noise(t * 60 + seed, s * 60, 2) - 0.5) * 0.018;
  const skew = s + t * 0.22 * ((seed % 2) - 1);
  const d = Math.min(L / 2 - Math.abs(t + s * 0.18), R - Math.abs(skew)) + jag;
  let sh = 0.90 + 0.22 * noise(t * 22 + seed, s * 22, 5);
  if (t > (noise(seed, 1, 1) - 0.5) * 0.05 + s * 0.7) sh *= 0.88;       // one fold
  const row = Math.floor((s + 1) / 0.011), inRow = ((s + 1) / 0.011) % 1;
  if (inRow < 0.34 && Math.abs(t) < L * 0.36 - hash(row, seed, 4) * 0.03 && Math.abs(s) < R * 0.7 && noise(t * 190, row, seed) > 0.34) sh *= 0.81;
  return { d, col: body, sh };
}

// how high the load stands, by angle round the sack
const fillHeight = (x, z) => 0.462 + (noise(x * 11 + 3, 2, z * 11) - 0.5) * 0.075;

function surfaceDist(deg, y, p) {
  const c = centre(p.y);
  const a = (Math.atan2(p.x - c.x, p.z - c.z) * 180) / Math.PI;
  return Math.hypot(wrap(a - deg) * (Math.PI / 180) * 0.25, p.y - y);
}

// the load: a jittered packing all round, plus one thing hard behind every lump
function contents() {
  const list = [];
  const pick = (a, k) => a[Math.floor(k * a.length) % a.length];
  const add = (deg, y, dp, i) => {
    const h = (n) => hash(i, n, 31);
    const kind = h(1);
    const type = kind < 0.31 ? "crushed" : kind < 0.45 ? "bottle" : kind < 0.67 ? "can" : kind < 0.84 ? "carton" : "paper";
    const it = { type, dp, seed: (i * 7.31) % 97 };
    if (type === "crushed") Object.assign(it, { len: 0.23 + h(2) * 0.05, R: 0.036 + h(3) * 0.007, col: pick(CLEAR, h(4)), cap: pick(LABEL, h(5)) });
    if (type === "bottle") Object.assign(it, { len: 0.235 + h(2) * 0.065, R: 0.034 + h(3) * 0.008, col: pick(BOTTLE, h(4)), cap: pick(LABEL, h(5)), label: PAPER[1] });
    if (type === "can") Object.assign(it, { len: 0.122, R: 0.033, col: pick(CAN, h(4)), label: h(6) < 0.42 ? pick(LABEL, h(5)) : null });
    if (type === "carton") Object.assign(it, { len: 0.19 + h(2) * 0.05, R: 0.036 + h(3) * 0.012, col: pick(CARTON, h(4)), label: h(6) < 0.3 ? pick(LABEL, h(5)) : null });
    if (type === "paper") Object.assign(it, { len: 0.13 + h(2) * 0.08, R: 0.045 + h(3) * 0.025, col: pick(PAPER, h(4)) });
    const th = (deg * Math.PI) / 180;
    const hit = raycast(th, y);
    it.p = hit.p;
    it.n = hit.n.clone().lerp(V(Math.sin(th), 0.15, Math.cos(th)).normalize(), 0.55).normalize();
    const eu = V(Math.cos(th), 0, -Math.sin(th));
    eu.addScaledVector(it.n, -eu.dot(it.n)).normalize();
    const ev = it.n.clone().cross(eu).normalize();
    // things settle mostly on their sides
    const a = ((h(7) < 0.68 ? (h(8) - 0.5) * 80 + (h(9) < 0.5 ? 0 : 180) : h(8) * 360) * Math.PI) / 180;
    it.t = eu.clone().multiplyScalar(Math.cos(a)).addScaledVector(ev, Math.sin(a));
    it.s = eu.clone().multiplyScalar(-Math.sin(a)).addScaledVector(ev, Math.cos(a));
    it.reach = (it.len / 2 + 0.03) ** 2 + (it.R * 1.5) ** 2;
    list.push(it);
  };
  let i = 0;
  const layer = (rows, count, shift, lift, depth, spread) => rows.forEach((y0, row) => {
    for (let k = 0; k < count; k++, i++) {
      const deg = ((k + 0.5 * (row % 2) + shift + (hash(i, 41, 1) - 0.5) * 0.45) / count) * 360 - 180;
      const y = y0 + (hash(i, 42, 1) - 0.5) * 0.040 + lift;
      add(deg, Math.min(y, 0.45), depth + hash(i, 43, 1) * spread, i);
    }
  });
  layer([0.035, 0.115, 0.195, 0.275, 0.355, 0.430], 12, 0.5, 0, 0.62, 0.38);
  layer([0.070, 0.165, 0.260, 0.355, 0.425], 10, 0, 0, 0.08, 0.34);
  LUMPS.filter((l) => l[2] > 0).forEach(([deg, y], k) => add(deg, y, 0.02, 700 + k * 13));
  // angle, height, turn (deg, 90 = neck up), tone
  [[-22, 0.235, 62, [132, 100, 68]], [14, 0.375, 18, [104, 132, 100]], [-58, 0.135, 172, [104, 132, 100]],
    [48, 0.175, 118, [190, 200, 196]], [104, 0.265, 40, [196, 206, 200]], [-112, 0.290, 108, [132, 100, 68]],
    [166, 0.215, -24, [158, 180, 186]], [-150, 0.320, 68, [104, 132, 100]]].forEach(([deg, y, turn, col], k) => {
    add(deg, y, 0.0, 900 + k * 17);
    const it = list[list.length - 1];
    const th = (deg * Math.PI) / 180, a = (turn * Math.PI) / 180;
    const eu = V(Math.cos(th), 0, -Math.sin(th));
    eu.addScaledVector(it.n, -eu.dot(it.n)).normalize();
    const ev = it.n.clone().cross(eu).normalize();
    Object.assign(it, { type: "bottle", len: 0.262, R: 0.038, col, cap: LABEL[k % 2], label: PAPER[k % 3] });
    it.t = eu.clone().multiplyScalar(Math.cos(a)).addScaledVector(ev, Math.sin(a));
    it.s = eu.clone().multiplyScalar(-Math.sin(a)).addScaledVector(ev, Math.cos(a));
    it.reach = (it.len / 2 + 0.03) ** 2 + (it.R * 1.5) ** 2;
  });
  return list.sort((a, b) => b.dp - a.dp);
}

// creases: angle and height at each end, strength
const CREASES = [];
for (let i = 0; i < 19; i++) {   // pulled from the tie
  const th = -180 + i * (360 / 19) + (hash(i, 1, 2) - 0.5) * 13;
  CREASES.push([th, 0.518, th + (hash(i, 2, 2) - 0.5) * 30, 0.440 - hash(i, 3, 2) * 0.12, 0.9]);
}
CREASES.push(
  [-18, 0.205, 6, 0.130, 0.6], [38, 0.245, 58, 0.155, 0.6], [-52, 0.265, -24, 0.242, 0.5],
  [40, 0.395, 70, 0.318, 0.5], [112, 0.270, 130, 0.150, 0.6], [-96, 0.345, -76, 0.260, 0.6],
  [178, 0.195, 154, 0.160, 0.5], [-140, 0.265, -124, 0.135, 0.6], [8, 0.345, 0, 0.300, 0.4],
);

// ---------------------------------------------------------------- paint

function paint(info) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const near = new Float32Array(TEX * TEX).fill(1e9);

  const items = contents();
  const press = LUMPS.filter((l) => l[2] > 0);

  const creases = CREASES.map(([a0, y0, a1, y1, k]) => {
    const P = (deg, y) => raycast((deg * Math.PI) / 180, y).p;
    return { a: P(a0, y0), m: P((a0 + a1) / 2, (y0 + y1) / 2), b: P(a1, y1), k };
  });
  const segDist = (p, a, b) => {
    const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
    const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / (abx * abx + aby * aby + abz * abz));
    const dx = p.x - a.x - abx * t, dy = p.y - a.y - aby * t, dz = p.z - a.z - abz * t;
    return { d: Math.hypot(dx, dy, dz), t, side: dx * -abz + dz * abx + dy * 0.4 * Math.hypot(abx, abz) };
  };

  const tear = info.tear;
  const rel = V(0, 0, 0);
  const mix = (c, to, k) => { c[0] += (to[0] - c[0]) * k; c[1] += (to[1] - c[1]) * k; c[2] += (to[2] - c[2]) * k; };
  const mul = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; };

  // what lies behind the film here: dark gaps, then the things from deep to near
  function load(p, n, sharp) {
    const c = GAP.slice();
    mul(c, 0.82 + 0.36 * fbm(p, 24));
    let deep = 0.85;
    const wx = (noise(p.x * 55, p.y * 55, p.z * 55) - 0.5) * 0.006;
    for (const it of items) {
      rel.subVectors(p, it.p);
      if (rel.lengthSq() > it.reach || n.dot(it.n) < 0.2 || Math.abs(rel.dot(it.n)) > 0.11) continue;
      const r = sample(it, rel.dot(it.t), rel.dot(it.s) + wx);
      const soft = (0.0016 + it.dp * 0.007) * (1 - 0.6 * sharp);
      if (r.d < -soft - 0.012) continue;
      // each thing drops a little shade on what lies under it
      if (r.d < 0) mul(c, 1 - 0.30 * clamp(1 + r.d / 0.009));
      const cover = smooth(-soft, soft, r.d);
      if (cover <= 0) continue;
      const col = r.col.map((v) => clamp(v * r.sh * lerp(0.60, 1, smooth(0.0, 0.007, r.d)), 0, 204));
      mix(col, GAP, it.dp * 0.42);
      mix(c, col, cover);
      deep = lerp(deep, it.dp, cover);
    }
    return { c, deep };
  }

  function film(p, n, part) {
    const c = FILM.slice();
    const slow = fbm(p, 9);
    mul(c, 1 + (slow - 0.5) * 0.11);
    if (slow > 0.55) mix(c, [178, 176, 160], (slow - 0.55) * 0.6);
    const high = smooth(0.42, 0.52, p.y + (fbm(p, 17) - 0.5) * 0.07);

    let pressed = 0;
    if (part === "film") {
      for (const [deg, y] of press) pressed = Math.max(pressed, Math.exp(-((surfaceDist(deg, y, p) / 0.045) ** 2)));
      const fill = fillHeight(p.x, p.z) + (fbm(p, 30) - 0.5) * 0.03;
      const full = smooth(fill + 0.028, fill - 0.022, p.y);
      if (full > 0) {
        const seen = load(p, n, pressed);
        // halfway to grey, then veiled: thinner where something presses the skin
        const lum = seen.c[0] * 0.3 + seen.c[1] * 0.59 + seen.c[2] * 0.11;
        mix(seen.c, [lum, lum * 1.01, lum * 0.98], 0.36);
        const veil = clamp(0.22 + 0.24 * seen.deep - 0.12 * pressed);
        mix(seen.c, c, veil);
        mix(c, seen.c, full);
      }
    }

    // creases: a soft lit side and a soft shaded side, thinning to nothing
    for (const cr of creases) {
      for (let h = 0; h < 2; h++) {
        const r = segDist(p, h ? cr.m : cr.a, h ? cr.b : cr.m);
        if (r.d > 0.02) continue;
        const along = (h + r.t) / 2;
        const fade = Math.sin(Math.PI * clamp(along * 0.86 + 0.07)) * (1 - along * 0.35);
        const g = Math.exp(-((r.d / (0.0035 + 0.0055 * fade)) ** 2)) * fade * cr.k;
        if (r.side > 0) mix(c, [212, 218, 214], g * 0.48); else mix(c, [100, 107, 102], g * 0.34);
      }
    }

    // the film stretched pale over whatever presses out, drawn towards the tie
    if (pressed > 0.02) {
      for (const [deg, y] of press) {
        const cc = centre(p.y);
        const du = wrap((Math.atan2(p.x - cc.x, p.z - cc.z) * 180) / Math.PI - deg) * (Math.PI / 180) * 0.25;
        const dv = p.y - y - 0.012;
        const a = du * 0.86 + dv * 0.5, b = -du * 0.5 + dv * 0.86;
        const g = Math.exp(-((a / 0.011) ** 2) - (b / 0.030) ** 2);
        if (g > 0.02) mix(c, [222, 226, 219], g * 0.62 * (0.7 + 0.6 * noise(p.x * 70, p.y * 70, p.z * 70)));
      }
    }

    // chalky top
    if (high > 0) mix(c, [184, 184, 172], high * (0.35 + 0.45 * fbm(p, 24)));
    return c;
  }

  function colour(part, p, n, px, py) {
    let c;
    if (part === "bottle" || part === "cap" || part === "captop") {
      const along = p.clone().sub(info.bottle.root).dot(info.bottle.axis);
      if (part === "bottle") {
        c = [92, 108, 90];
        mul(c, 0.94 + 0.12 * fbm(p, 40));
        const e = Math.exp(-((((px % 80) - 22) / 6) ** 2));
        mix(c, [158, 172, 156], e * 0.45);                       // long glint in the plastic
        if (Math.abs(along - 0.120) < 0.004) mix(c, [146, 160, 142], 0.6);
        if (Math.abs(along - 0.126) < 0.0035) mul(c, 0.70);      // neck collar
        mul(c, lerp(0.66, 1, smooth(0.014, 0.054, along)));
        mix(c, [112, 98, 74], smooth(0.52, 0.76, fbm(p, 34)) * 0.55);
      } else {
        c = [128, 100, 92];
        mul(c, 0.93 + 0.14 * fbm(p, 50));
        if (part === "cap") {
          if (((px / 7) | 0) % 2 === 0 && along > 0.148) mul(c, 0.85); // grip ribs
          if (along < 0.146) mul(c, 0.72);
          if (along > 0.163) mix(c, [170, 146, 134], 0.45);
        } else {
          const rr = Math.hypot(px - 800, py - 960);
          if (rr > 22) mix(c, [170, 146, 134], 0.4); else if (rr > 16) mul(c, 0.86);
        }
        mix(c, [112, 90, 66], smooth(0.55, 0.75, fbm(p, 55)) * 0.6);
      }
    } else {
      c = film(p, n, part);
      if (part === "knot") {
        const r = Math.atan2(p.x - info.nc.x, p.z - info.nc.z);
        const tw = Math.sin(r * 5 + (p.y - info.nc.y) * 130 + noise(p.x * 50, p.y * 50, p.z * 50) * 2.5);
        mix(c, [206, 208, 200], Math.max(0, tw) ** 2 * 0.45);
        mix(c, [122, 124, 114], Math.max(0, -tw) ** 2 * 0.45);
        mul(c, lerp(0.76, 1, smooth(0.0, 0.028, p.y - info.nc.y)));
      }
      if (part === "ear") {
        const x = px - (px < 675 ? 600 : 750), y = 850 - py;
        const fan = Math.sin((x / (18 + y * 0.45)) * 5.2 + noise(px / 30, py / 30, 1) * 2);
        mix(c, [206, 208, 200], Math.max(0, fan) ** 3 * 0.55);
        mix(c, [130, 132, 120], Math.max(0, -fan) ** 3 * 0.45);
        mul(c, lerp(0.80, 1.02, smooth(0, 90, y)));
      }
      if (part === "flap") {
        mix(c, [220, 224, 216], smooth(930, 872, py) * 0.75);
        mul(c, lerp(0.95, 1.04, smooth(930, 900, py)));
      }
      // the hole the bottle comes through
      if (part === "film") {
        rel.subVectors(p, tear.p);
        if (Math.abs(rel.dot(tear.n)) < 0.08 && n.dot(tear.n) > 0.3) {
          const a = rel.dot(tear.e1), b = rel.dot(tear.e2);
          const ang = Math.atan2(b, a);
          const reach = 0.052 + (noise(ang * 3.1, 2, 0) - 0.5) * 0.030 + (noise(p.x * 80, p.y * 80, p.z * 80) - 0.5) * 0.010;
          const d = Math.hypot(a * 0.88, b * 1.04 + 0.005) - reach;
          if (d < 0.004) {
            const inside = load(p, n, 0).c;
            mul(inside, lerp(0.55, 0.85, smooth(-0.02, 0.0, d)));
            mix(c, inside, smooth(0.003, -0.003, d));
          }
          // thinned film round the mouth, streaked outwards
          const streak = 0.55 + 0.9 * noise(ang * 14, d * 30, 3);
          mix(c, [214, 218, 210], clamp(Math.exp(-(((d - 0.003) / 0.0045) ** 2)) * streak) * 0.80);
          mix(c, [200, 205, 198], clamp(smooth(0.040, 0.006, d) * smooth(0.0, 0.006, d) * (noise(ang * 22, 1, 7) - 0.45) * 2.4) * 0.6);
          // a split running on from the mouth, thinning to nothing
          const sx = -a - 0.045, sy = b + 0.012 + sx * 0.45 + (noise(a * 90, b * 40, 4) - 0.5) * 0.006;
          if (sx > 0 && sx < 0.075) {
            const w = 0.0042 * (1 - sx / 0.075);
            mix(c, [216, 220, 212], smooth(w + 0.004, w * 0.5, Math.abs(sy)) * 0.7);
            mix(c, [96, 96, 84], smooth(w, 0, Math.abs(sy)) * 0.75);
          }
        }
      }
    }

    // murky brown liquid in the lowest folds, seen through, fading upwards
    if (part === "film" || part === "base") {
      const top = 0.060 + smooth(0.30, 0.70, noise(p.x * 9, 3, p.z * 9)) * 0.062 + (fbm(p, 28) - 0.5) * 0.030;
      const under = 1 - smooth(top * 0.25, top + 0.012, p.y);
      if (under > 0) {
        const k = under * clamp(0.80 + (fbm(p, 19) - 0.5) * 0.7);
        mix(c, [c[0] * 0.72, c[1] * 0.52, c[2] * 0.32], k);
        mix(c, [100, 70, 38], k * 0.48);
      }

      // dirt on the foot
      const edge = 0.052 + (fbm(p, 22) - 0.5) * 0.072;
      const dirt = smooth(edge + 0.018, edge - 0.010, p.y);
      const soil = [66, 62, 50];
      mix(c, soil, clamp(dirt * (0.62 + 0.55 * (fbm(p, 55) - 0.3))));
      mix(c, [130, 114, 88], smooth(0.56, 0.75, fbm(p, 26)) * smooth(0.11, 0.035, p.y) * 0.55);
    }

    // fine grain
    const g = 1 + (hash(px >> 1, py >> 1, 21) - 0.5) * 0.055 + (noise(p.x * 160, p.y * 160, p.z * 160) - 0.5) * 0.045;
    mul(c, g);
    return c;
  }

  const P = V(0, 0, 0), N = V(0, 0, 0);
  for (const f of tris) {
    const [[x0, y0], [x1, y1], [x2, y2]] = f.uv;
    const det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
    if (Math.abs(det) < 1e-6) continue;
    const h = [Math.abs(det) / Math.hypot(x2 - x1, y2 - y1), Math.abs(det) / Math.hypot(x0 - x2, y0 - y2), Math.abs(det) / Math.hypot(x1 - x0, y1 - y0)];
    const PAD = 3;
    for (let py = Math.max(0, Math.floor(Math.min(y0, y1, y2) - PAD)); py <= Math.min(TEX - 1, Math.ceil(Math.max(y0, y1, y2) + PAD)); py++) {
      for (let px = Math.max(0, Math.floor(Math.min(x0, x1, x2) - PAD)); px <= Math.min(TEX - 1, Math.ceil(Math.max(x0, x1, x2) + PAD)); px++) {
        const cx = px + 0.5, cy = py + 0.5;
        const a = ((y1 - y2) * (cx - x2) + (x2 - x1) * (cy - y2)) / det;
        const b = ((y2 - y0) * (cx - x2) + (x0 - x2) * (cy - y2)) / det;
        const c = 1 - a - b;
        const out = Math.max(0, -a * h[0], -b * h[1], -c * h[2]);
        const idx = py * TEX + px;
        if (out > PAD || out >= near[idx]) continue;
        near[idx] = out;
        P.set(0, 0, 0).addScaledVector(f.p[0], a).addScaledVector(f.p[1], b).addScaledVector(f.p[2], c);
        N.set(0, 0, 0).addScaledVector(f.vn[0], a).addScaledVector(f.vn[1], b).addScaledVector(f.vn[2], c).normalize();
        const col = colour(f.part, P, N, px, py);
        img.data[idx * 4] = col[0]; img.data[idx * 4 + 1] = col[1]; img.data[idx * 4 + 2] = col[2]; img.data[idx * 4 + 3] = 255;
      }
    }
  }
  for (let i = 0; i < TEX * TEX; i++) if (near[i] > 1e8) img.data.set([...FILM, 255], i * 4);
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const info = build();
  const groups = {
    bag: geometry(tris.filter((t) => t.group === "bag"), 48),
    sheet: geometry(tris.filter((t) => t.group === "sheet"), 35),
    bottle: geometry(tris.filter((t) => t.group === "bottle"), 40),
  };
  const map = paint(info);
  const film = new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0, name: "film" });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0, side: THREE.DoubleSide, name: "film-sheet" });
  const group = new THREE.Group();
  group.name = "filled-clear-bag";
  for (const [name, geo] of Object.entries(groups)) {
    const mesh = new THREE.Mesh(geo, name === "sheet" ? sheet : film);
    mesh.name = name === "sheet" ? "film ears and torn flaps" : name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
