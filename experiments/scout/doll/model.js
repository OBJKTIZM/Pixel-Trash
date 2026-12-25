import * as THREE from "three";

// A sitting baby doll, found as junk: vinyl head, arms and legs, soft cloth body,
// plain dusty-blue dress. Modelled in millimetres, returned in metres.
// Every texel is painted from its own point on the model, so nothing seams.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- noise
const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const h = (a, b, c) => hash(xi + a, yi + b, zi + c);
  return lerp(
    lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (p, s) => noise(p.x / s, p.y / s, p.z / s) * 0.6 +
  noise(p.x / s * 2.3 + 11, p.y / s * 2.3 + 5, p.z / s * 2.3 + 3) * 0.28 +
  noise(p.x / s * 5.1 + 2, p.y / s * 5.1 + 19, p.z / s * 5.1 + 7) * 0.12;

// ---------------------------------------------------------------- geometry
const tris = []; // {v:[{p,uv,n,l}], part}
const groups = []; // smoothing groups

// faces: arrays of 3 vertex objects {p, uv, l}; normals are shared by position
function addGroup(part, faces) {
  const key = (p) => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
  const acc = new Map();
  for (const f of faces) {
    const [a, b, c] = f;
    const fn = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if (fn.lengthSq() < 1e-6) continue;
    for (let i = 0; i < 3; i++) {
      const v = f[i], o = f[(i + 1) % 3], q = f[(i + 2) % 3];
      const ang = o.p.clone().sub(v.p).angleTo(q.p.clone().sub(v.p));
      const k = key(v.p);
      if (!acc.has(k)) acc.set(k, V(0, 0, 0));
      acc.get(k).addScaledVector(fn.clone().normalize(), ang);
    }
  }
  for (const f of faces) {
    const [a, b, c] = f;
    if (b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).lengthSq() < 1e-6) continue;
    tris.push({ part, v: f.map((v) => ({ p: v.p, uv: v.uv, l: v.l || v.p, n: acc.get(key(v.p)).clone().normalize() })) });
  }
}

// rings: arrays of n+1 vertices; the last repeats the first (uv seam)
function loft(rings, flip) {
  const faces = [];
  for (let j = 0; j + 1 < rings.length; j++) {
    const A = rings[j], B = rings[j + 1];
    for (let i = 0; i + 1 < A.length; i++) {
      const a = A[i], b = A[i + 1], c = B[i + 1], d = B[i];
      const q = [[a, b, c], [a, c, d]];
      for (const t of q) faces.push(flip ? [t[0], t[2], t[1]] : t);
    }
  }
  return faces;
}
// flat polygon closing a ring, no centre point
function capFaces(ring, uvRect, flip) {
  const n = ring.length - 1;
  const c = ring.slice(0, n).reduce((s, v) => s.add(v.p), V(0, 0, 0)).divideScalar(n);
  const ax = ring[0].p.clone().sub(c).normalize();
  const nrm = ring[0].p.clone().sub(c).cross(ring[1].p.clone().sub(c)).normalize();
  const ay = nrm.clone().cross(ax);
  let R = 0;
  for (let i = 0; i < n; i++) R = Math.max(R, ring[i].p.distanceTo(c));
  const vs = ring.slice(0, n).map((v) => {
    const d = v.p.clone().sub(c);
    return { p: v.p, uv: [uvRect[0] + uvRect[2] * (0.5 + 0.49 * d.dot(ax) / R), uvRect[1] + uvRect[3] * (0.5 + 0.49 * d.dot(ay) / R)], l: v.l };
  });
  const faces = [];
  let lo = 0, hi = n - 1; // zigzag fill
  let turn = 0;
  while (hi - lo > 1) {
    if (turn % 2 === 0) { faces.push([vs[lo], vs[lo + 1], vs[hi]]); lo++; } else { faces.push([vs[lo], vs[hi - 1], vs[hi]]); hi--; }
    turn++;
  }
  return flip ? faces.map((t) => [t[0], t[2], t[1]]) : faces;
}

// a tube along stations {p, rx, ry}; uv fills rect, v runs by length
function tube(stations, n, side0, rect, off = 0) {
  const len = [0];
  for (let i = 1; i < stations.length; i++) len.push(len[i - 1] + stations[i].p.distanceTo(stations[i - 1].p));
  const L = len[len.length - 1];
  let side = side0.clone();
  return stations.map((s, j) => {
    const prev = stations[Math.max(0, j - 1)].p, next = stations[Math.min(stations.length - 1, j + 1)].p;
    const t = s.t ? s.t.clone().normalize() : next.clone().sub(prev).normalize();
    side = side.clone().addScaledVector(t, -side.dot(t)).normalize();
    const up = t.clone().cross(side);
    const ring = [];
    for (let i = 0; i <= n; i++) {
      const a = off + (i % n) / n * Math.PI * 2;
      const p = s.p.clone().addScaledVector(side, Math.cos(a) * s.rx).addScaledVector(up, Math.sin(a) * s.ry);
      ring.push({ p, uv: [rect[0] + rect[2] * i / n, rect[1] + rect[3] * len[j] / L] });
    }
    ring.centre = s.p; ring.tan = t; ring.side = side; ring.up = up;
    return ring;
  });
}

// ---------------------------------------------------------------- head
const HC = V(0, 235, 2);
const PITCH = -0.07; // chin up a little, so the face is seen from above
const headWorld = (l) => l.clone().applyAxisAngle(V(1, 0, 0), PITCH).add(HC);
const RX = 59, RY = 62, RZ = 56;

const D = Math.PI / 180;
// hairline latitude (degrees) against azimuth from the face
const HAIR = [[0, 35], [22, 37], [45, 31], [66, 19], [78, -2], [90, 13], [108, 10], [125, -20], [150, -32], [180, -35]];
function hairLat(az) {
  const a = Math.abs(az) / D;
  for (let i = 1; i < HAIR.length; i++) {
    if (a <= HAIR[i][0]) return lerp(HAIR[i - 1][1], HAIR[i][1], (a - HAIR[i - 1][0]) / (HAIR[i][0] - HAIR[i - 1][0]));
  }
  return -35;
}

function headPoint(lat, az) {
  const cl = Math.cos(lat * D), sl = Math.sin(lat * D);
  let x = Math.sin(az) * cl * RX, y = sl * RY, z = Math.cos(az) * cl * RZ;
  // full cheeks, small chin
  const cheek = Math.exp(-(((lat + 24) / 20) ** 2)) * Math.exp(-(((Math.abs(az) - 0.75) / 0.55) ** 2));
  x *= 1 + 0.08 * cheek; z *= 1 + 0.06 * cheek;
  if (z > 0) z *= 1 - 0.035 * Math.exp(-(((lat - 2) / 30) ** 2)) * Math.cos(az);
  // moulded hair stands a little proud
  const h = smooth(-6, 10, lat - hairLat(az));
  const k = 1 + 0.045 * h;
  return V(x * k, y * (1 + 0.012 * h), z * k);
}

const HEAD_RECT = [0, 0, 1024, 500];
const LATS = [90, 69, 49, 29, 10, -9, -28, -56];
const NH = 16;
const headUV = (lat, az) => [HEAD_RECT[0] + (az / (Math.PI * 2) + 0.5) * HEAD_RECT[2], HEAD_RECT[1] + (90 - lat) / 146 * HEAD_RECT[3]];

const headRings = LATS.map((lat) => {
  const ring = [];
  for (let i = 0; i <= NH; i++) {
    const az = -Math.PI + i / NH * Math.PI * 2;
    const l = headPoint(lat, az);
    ring.push({ p: headWorld(l), l, uv: headUV(lat, az) });
  }
  return ring;
});
const headFaces = [];
for (let i = 0; i < NH; i++) {
  const pole = { ...headRings[0][i], uv: headUV(90, -Math.PI + (i + 0.5) / NH * Math.PI * 2) };
  headFaces.push([pole, headRings[1][i], headRings[1][i + 1]]);
}
headFaces.push(...loft(headRings.slice(1), true));
addGroup("head", headFaces);

// point on the face surface straight ahead of (x, y)
function faceAt(x, y) {
  let best = -1e9;
  for (const f of headFaces) {
    const [a, b, c] = f.map((v) => v.l);
    const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (Math.abs(d) < 1e-6) continue;
    const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d;
    const v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d;
    const w = 1 - u - v;
    if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
    best = Math.max(best, u * a.z + v * b.z + w * c.z);
  }
  return best;
}

// button nose: four faces, sunk at its foot
{
  const NOSE_RECT = [0, 504, 64, 64];
  const mk = (x, y, out) => {
    const l = V(x, y, faceAt(x, y) + out);
    return { p: headWorld(l), l, uv: [NOSE_RECT[0] + 32 + x * 3.6, NOSE_RECT[1] + 32 - (y + 19) * 3.6] };
  };
  const top = mk(0, -11.5, -0.4), lf = mk(-6.5, -21.5, -0.5), rt = mk(6.5, -21.5, -0.5), tip = mk(0, -20, 5.2), under = mk(0, -23.5, -0.5);
  addGroup("nose", [[top, lf, tip], [top, tip, rt], [tip, lf, under], [tip, under, rt]]);
}

// small ears
for (const s of [-1, 1]) {
  const rect = [s < 0 ? 68 : 134, 504, 64, 64];
  const az = s * 93 * D;
  const out = V(Math.sin(az), 0, Math.cos(az));
  const mk = (lat, daz, o, u, v) => {
    const l = headPoint(lat, az + s * daz * D).addScaledVector(out, o);
    return { p: headWorld(l), l, uv: [rect[0] + u * 64, rect[1] + v * 64] };
  };
  const top = mk(2, 1, -0.8, 0.5, 0.05), front = mk(-12, -7, -0.8, 0.95, 0.55), low = mk(-24, -1, -0.8, 0.55, 0.97);
  const hi = mk(-2, 9, 4.6, 0.12, 0.3), lo = mk(-16, 7, 4.2, 0.2, 0.75);
  let faces = [[top, front, hi], [front, lo, hi], [front, low, lo], [top, hi, lo], [top, lo, low]];
  // wind so the faces look outwards
  faces = faces.map((f) => {
    const n = f[1].p.clone().sub(f[0].p).cross(f[2].p.clone().sub(f[0].p));
    const c = f[0].p.clone().add(f[1].p).add(f[2].p).divideScalar(3).sub(headWorld(V(0, 0, 0)));
    return n.dot(c) < 0 ? [f[0], f[2], f[1]] : f;
  });
  addGroup("ear", faces);
}

// ---------------------------------------------------------------- dress and body
const ND = 12;
const DRESS_RECT = [0, 576, 1024, 192];
// [rx, rz, y, z]
const PROF = [
  [34, 36, 189, 4],
  [55, 39, 164, -1],
  [50, 42, 93, -2],
  [72, 63, 52, -3],
];
// hem, one per side, from +x round through the front (+z)
const HEM = [
  // ang, rx, rz, y
  [0, 93, 74, 7], [30, 89, 82, 40], [60, 92, 84, 71], [90, 86, 72, 43], [120, 92, 85, 72], [150, 85, 78, 36],
  [180, 94, 72, 4], [210, 90, 78, 3], [240, 88, 80, 6], [270, 80, 76, 2], [300, 90, 82, 5], [330, 93, 79, 2],
];
const dressLen = [0, 28, 98, 142, 196];
const dressRings = [...PROF, null].map((pr, j) => {
  const ring = [];
  for (let i = 0; i <= ND; i++) {
    const h = HEM[i % ND];
    const a = h[0] * D;
    let p;
    if (pr) {
      // the skirt breaks into soft folds toward the hem
      const fold = j === 3 ? [1.05, 0.95, 1.02, 0.9, 1.02, 0.96, 1.06, 0.94, 1.04, 0.95, 1.05, 0.94][i % ND] : 1;
      let y = pr[2];
      if (j === 3) y = [44, 56, 78, 60, 79, 55, 43, 40, 42, 39, 41, 40][i % ND];
      p = V(Math.cos(a) * pr[0] * fold, y, Math.sin(a) * pr[1] * fold + pr[3]);
    } else {
      p = V(Math.cos(a) * h[1], h[3], Math.sin(a) * h[2] - 3);
    }
    ring.push({ p, uv: [DRESS_RECT[0] + DRESS_RECT[2] * i / ND, DRESS_RECT[1] + DRESS_RECT[3] * dressLen[j] / 196], l: V(i / ND, dressLen[j], 0) });
  }
  return ring;
});
{
  // l carries (round, length down the dress, height above hem) for the paint
  const faces = loft(dressRings, false);
  addGroup("dress", faces);
  const under = dressRings[dressRings.length - 1];
  addGroup("under", capFaces(under.map((v) => ({ p: v.p, l: v.p })), [200, 504, 64, 64], true));
}

// ---------------------------------------------------------------- legs
const NL = 7;
const feet = [];
for (const s of [-1, 1]) {
  const rect = [s < 0 ? 0 : 256, 776, 252, 244];
  const st = [
    { p: V(s * 31, 30, 12), rx: 28, ry: 28 },
    { p: V(s * 49, 42.5, 106), rx: 26, ry: 25 },
    { p: V(s * 64, 22, 162), rx: 15.5, ry: 15.5 },
    { p: V(s * 67, 23, 178), rx: 20, ry: 22, t: V(s * 0.12, 0.4, 0.91) },
    { p: V(s * 69, 40, 187), rx: 22, ry: 17, t: V(s * 0.1, 0.9, 0.42) },
    { p: V(s * 70, 55.5, 187), rx: 19, ry: 12, t: V(s * 0.06, 1, -0.08) },
  ];
  const rings = tube(st, NL, V(1, 0, 0), rect, -Math.PI / 2);
  const faces = loft(rings, false);
  const last = rings[rings.length - 1], tip = V(s * 70.5, 61.5, 186);
  for (let i = 0; i < NL; i++) faces.push([last[i], last[i + 1], { p: tip, uv: [rect[0] + rect[2] * (i + 0.5) / NL, rect[1] + rect[3]] }]);
  addGroup(s < 0 ? "legR" : "legL", faces);
  feet.push(st);
}

// ---------------------------------------------------------------- sleeves
const NS = 8, NA = 7;
const sleeveStations = (s) => [
  { p: V(s * 34, 153, -1), rx: 19, ry: 19 },
  { p: V(s * 62, 145, 0), rx: 28, ry: 30 },
  { p: V(s * 80, 123, 2), rx: 18.5, ry: 18.5 },
];
let socket, cuff;
for (const s of [-1, 1]) {
  const st = sleeveStations(s);
  if (s > 0) { st[1].p.set(61, 145, 3); st[2] = { p: V(82, 127, 13), rx: 24, ry: 25, t: V(0.66, -0.46, 0.6) }; }
  const n = s > 0 ? NS : NA;
  const rings = tube(st, n, V(0, 0, -s), [s > 0 ? 516 : 772, 776, 252, 100], Math.PI / n);
  if (s < 0) cuff = rings[2];
  // wind outwards
  const flip = false;
  addGroup(s < 0 ? "sleeveR" : "sleeveL", loft(rings, flip));
  if (s > 0) {
    const mouth = rings[2];
    const c = mouth.centre, t = mouth.tan;
    // the hollow: one dished ring of faces down to the joint
    const deep = c.clone().addScaledVector(t, -13);
    const outer = mouth.map((v, i) => ({ p: v.p, uv: [516 + 252 * i / NS, 884], l: v.p }));
    const inner = mouth.map((v, i) => ({ p: deep, uv: [516 + 252 * (i + 0.5) / NS, 928], l: v.p }));
    const faces = [];
    for (let i = 0; i < NS; i++) faces.push([outer[i], outer[i + 1], inner[i]]);
    addGroup("socket", faces);
    socket = { c, t };
  }
}

// ---------------------------------------------------------------- the arm that is left
const arm = [
  { p: V(-80, 123, 2), rx: 18.5, ry: 18.5 },
  { p: V(-95, 103, 4), rx: 17, ry: 17 },
  { p: V(-96, 96, 27), rx: 22, ry: 21.5 },
  { p: V(-90, 96, 60), rx: 12.5, ry: 12.5 },
  { p: V(-86, 99, 77), rx: 11, ry: 20 },
  { p: V(-82, 102, 95), rx: 7.5, ry: 12 },
];
{
  // this starting side leaves the mitten upright after the bend at the elbow
  const rings = tube(arm, NA, V(0.64, -0.48, 0.6), [516, 882 + 50, 380, 90], 0);
  // hand each of its first points the nearest point of the cuff, keeping the order
  let shift = 0, best = 1e9;
  for (let k = 0; k < NA; k++) {
    const d = rings[0].slice(0, NA).reduce((sum, v, i) => sum + v.p.distanceTo(cuff[(i + k) % NA].p), 0);
    if (d < best) { best = d; shift = k; }
  }
  rings[0].forEach((v, i) => { v.p = cuff[(i + shift) % NA].p; });
  const faces = loft(rings, false);
  faces.push(...capFaces(rings[rings.length - 1], [464, 504, 64, 64], false));
  addGroup("arm", faces);
  // thumb
  const mk = (x, y, z, u, v) => ({ p: V(x, y, z), uv: [530 + u * 64, 504 + v * 64] });
  const a = mk(-83, 111, 64, 0.1, 0.9), b = mk(-80, 105, 82, 0.9, 0.9), c = mk(-92, 111, 76, 0.5, 0.95), tip = mk(-79, 123, 79, 0.5, 0.1);
  let th = [[a, b, tip], [b, c, tip], [c, a, tip]];
  const mid = V(-84, 112, 75);
  th = th.map((f) => {
    const n = f[1].p.clone().sub(f[0].p).cross(f[2].p.clone().sub(f[0].p));
    const k = f[0].p.clone().add(f[1].p).add(f[2].p).divideScalar(3).sub(mid);
    return n.dot(k) < 0 ? [f[0], f[2], f[1]] : f;
  });
  addGroup("thumb", th);
}

// ---------------------------------------------------------------- paint
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (c, d, t) => { if (t <= 0) return c; t = Math.min(1, t); return [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t]; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const SKIN = hex(0x8c7f75), SKIN_PALE = hex(0x9c9186), HAIRC = hex(0x533f30), GRIME = hex(0x4d4237),
  BLUE = hex(0x4a555e), BLUE_PALE = hex(0x61686a), STAIN = hex(0x3f2d1b), DUST = hex(0xaba8a1), COLLAR = hex(0x8a867a);

const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
};
// soft filled mask from a distance field in mm
const fill = (d, soft = 0.45) => 1 - smooth(-soft, soft, d);
const ell = (x, y, rx, ry) => (Math.hypot(x / rx, y / ry) - 1) * Math.min(rx, ry);

function skinBase(p) {
  let c = SKIN;
  const u = fbm(p, 34);
  c = mul(c, 0.93 + 0.14 * u);
  c = mix(c, hex(0x9d948a), smooth(0.5, 0.75, fbm(p, 55)) * 0.35); // greyed vinyl
  return c;
}

function paintFace(c, l, p) {
  const x = l.x, y = l.y;
  // faded cheeks
  for (const s of [-1, 1]) c = mix(c, hex(0xa57c72), Math.exp(-(((x - s * 33) / 10) ** 2) - (((y + 23) / 8) ** 2)) * 0.28);
  for (const s of [-1, 1]) {
    const ex = x - s * 21.5, ey = y + 6;
    let e = c;
    // socket shade and crease above
    e = mix(e, hex(0x7d675a), Math.exp(-((ex / 11) ** 2) - (((ey - 7.5) / 1.5) ** 2)) * 0.45);
    // brow
    const bx = ex * s;
    const by = 14.2 - (bx - 0.5) * (bx - 0.5) * 0.03;
    e = mix(e, hex(0x6e5a4a), fill(Math.abs(ey - by) - 0.9, 0.7) * (1 - smooth(6, 9.5, Math.abs(bx - 0.5))) * 0.8);
    // white, iris, pupil
    const eye = ell(ex, ey, 9.6, 6.8);
    e = mix(e, hex(0xc2bdb2), fill(eye));
    const inEye = fill(eye + 0.2);
    const ir = Math.hypot(ex + s * 0.5, ey + 0.2);
    let iris = mix(hex(0x58646a), hex(0x343d44), smooth(3.2, 6, ir));
    iris = mix(iris, hex(0x78807f), smooth(0, -5, ey) * 0.4 * (1 - smooth(4, 6, ir)));
    e = mix(e, iris, fill(ir - 6.1) * inEye);
    e = mix(e, hex(0x1d1a19), fill(ir - 3.0) * inEye);
    e = mix(e, hex(0xd8d6cf), fill(Math.hypot(ex + s * 0.5 - 2.1, ey - 2.3) - 1.45, 0.35) * inEye);
    e = mul(e, 1 - 0.16 * smooth(1, 6, ey) * inEye);
    // upper lid line with a corner flick, faint lower rim
    const top = Math.abs(eye) - 0.9;
    e = mix(e, hex(0x392c25), fill(top, 0.5) * smooth(-1.2, 1.8, ey));
    e = mix(e, hex(0x392c25), fill(segDist(bx, ey, 8.6, 2.4, 11.4, 3.8) - 0.6));
    e = mix(e, hex(0x8a6f62), fill(Math.abs(eye) - 0.5, 0.5) * smooth(0, -3, ey) * 0.7);
    if (s > 0) {
      // the paint of this eye has worn off its lower outer half
      const edge = (ey * 0.5 - 0.87 * (ex - 0.3)) + (fbm(p, 4.5) - 0.5) * 7;
      const worn = smooth(1.4, -1.4, edge) * fill(ell(ex - 1, ey - 0.3, 14, 11.5), 2.5);
      let bare = mix(c, SKIN_PALE, 0.8);
      bare = mix(bare, hex(0x6f6d68), smooth(0.56, 0.72, fbm(p, 2.2)) * 0.45); // paint ghost
      bare = mix(bare, hex(0x8d7c6e), fill(Math.abs(eye) - 0.5, 0.8) * 0.35);
      e = mix(e, bare, worn * 0.94);
    }
    c = e;
  }
  // nose shadow and nostrils
  c = mix(c, hex(0x86695c), Math.exp(-((x / 5.5) ** 2) - (((y + 23.6) / 1.5) ** 2)) * 0.55);
  for (const s of [-1, 1]) c = mix(c, hex(0x6b5248), fill(ell(x - s * 2.7, y + 22.6, 1.3, 0.8), 0.6) * 0.75);
  // small closed mouth
  const my = y + 31.5;
  const upper = Math.max(-my + 0.1 * Math.abs(x) * 0.3, my - (3.1 - 1.5 * Math.exp(-((x / 2) ** 2)) - (x / 8.2) ** 2 * 3.1));
  const lower = Math.max(my, -my - 3.9 * Math.max(0, 1 - (x / 6.8) ** 2));
  if (Math.abs(x) < 9) {
    c = mix(c, hex(0x8c5f58), fill(upper) * (1 - smooth(7, 8.4, Math.abs(x))));
    c = mix(c, hex(0x9d706a), fill(lower) * (1 - smooth(5.6, 7, Math.abs(x))));
    const line = my - (x / 8) ** 2 * 1.3;
    c = mix(c, hex(0x553a35), fill(Math.abs(line) - 0.55) * (1 - smooth(7, 8.8, Math.abs(x))));
  }
  c = mix(c, hex(0x7f6255), Math.exp(-((x / 6) ** 2) - (((y + 39) / 1.8) ** 2)) * 0.35);
  return c;
}

function paintHead(p, l) {
  const az = Math.atan2(l.x / RX, l.z / RZ);
  const r = Math.hypot(l.x / RX, l.y / RY, l.z / RZ);
  const lat = Math.asin(clamp(l.y / RY / r, -1, 1)) / D;
  let c = skinBase(p);
  if (l.z > 0) c = paintFace(c, l, p);
  // grime in the neck crease only, soft and broken
  const n1 = fbm(p, 9);
  c = mix(c, GRIME, smooth(-40, -53, lat + (n1 - 0.5) * 12) * (0.35 + 0.4 * smooth(0.3, 0.7, fbm(p, 24))));
  // hair: signed height above the hairline, in mm, with locks at its edge
  const lock = (Math.sin(az * 9 + 1.3) * 1.2 + Math.sin(az * 17) * 0.5) * smooth(1.6, 0.2, Math.abs(az));
  const quiff = -9 * Math.exp(-(((az + 0.12) / 0.16) ** 2));
  const h = (lat - hairLat(az) - lock - quiff + (fbm(p, 8) - 0.5) * 4) * 1.05;
  // shadow cast on the skin below the moulded edge
  c = mix(c, hex(0x6a564a), smooth(-4, -0.2, h) * (h < 0 ? 0.55 : 0));
  if (h > -0.8) {
    // locks swirl from a crown whorl set back on the head
    const cx = 0.12, cy = 0.9, cz = -0.42;
    const d = V(l.x / RX / r, l.y / RY / r, l.z / RZ / r);
    const axis = V(cx, cy, cz).normalize();
    const u = V(1, 0, 0).addScaledVector(axis, -axis.x).normalize();
    const w = axis.clone().cross(u);
    const phi = Math.atan2(d.dot(w), d.dot(u));
    const dist = Math.acos(clamp(d.dot(axis), -1, 1));
    const wob = (fbm(p, 22) - 0.5) * 5;
    const warp = wob + Math.sin(phi * 3 + 1) * 1.6 + Math.sin(phi * 7 + dist * 4) * 1.1;
    const g = Math.sin(phi * 14 + dist * 8.5 + warp * 1.3);
    const g2 = Math.sin(phi * 27 + dist * 12 + warp * 2 + 2);
    const fade = smooth(0.08, 0.35, dist) * (0.55 + 0.75 * noise(p.x / 16, p.y / 16, p.z / 16));
    let hc = mul(HAIRC, 0.92 + 0.18 * fbm(p, 30));
    hc = mix(hc, hex(0x6f5944), smooth(0.35, 1, g) * 0.55 * fade);
    hc = mix(hc, hex(0x3f3128), smooth(-0.55, -1, g) * 0.75 * fade);
    hc = mix(hc, hex(0x4a3a2f), smooth(-0.8, -1, g2) * 0.35 * fade);
    // grime settled in the grooves, thickest round the nape and ears
    const dirt = smooth(0.42, 0.66, fbm(p, 21)) * 0.85 + smooth(20, -25, lat) * 0.4;
    hc = mix(hc, hex(0x504538), dirt * (0.3 + 0.7 * smooth(0.3, -0.8, g)));
    // lit rim of the moulded edge
    hc = mix(hc, hex(0x76624f), smooth(4, 1.2, h) * smooth(-0.5, 1, h) * 0.5);
    c = mix(c, hc, smooth(-0.6, 0.6, h));
  }
  return c;
}

function paintLimbDirt(c, p, centre, radius, k) {
  const d = p.distanceTo(centre) + (fbm(p, 7) - 0.5) * 12;
  return mix(c, GRIME, smooth(radius, radius * 0.35, d) * k);
}

function paintArm(p) {
  let c = skinBase(p);
  // creased elbow
  c = paintLimbDirt(c, p, arm[1].p, 33, 0.9);
  const t = arm[2].p.clone().sub(arm[0].p).normalize();
  const along = p.clone().sub(arm[1].p).dot(t) + (fbm(p, 14) - 0.5) * 3;
  if (p.distanceTo(arm[1].p) < 24) for (const o of [-2.5, 3.5]) c = mix(c, GRIME, Math.exp(-(((along - o) / 0.9) ** 2)) * 0.55);
  // wrist crease
  const w = p.clone().sub(arm[3].p).dot(V(0.25, 0.05, 1).normalize()) + (fbm(p, 9) - 0.5) * 2;
  if (p.distanceTo(arm[3].p) < 17) c = mix(c, GRIME, Math.exp(-((w / 1.1) ** 2)) * 0.5);
  // grooves between fingers
  if (p.z > 80) for (const yy of [96, 102, 108]) c = mix(c, hex(0x6f5b4e), Math.exp(-(((p.y - yy) / 0.8) ** 2)) * smooth(80, 87, p.z) * 0.6);
  return c;
}

function paintLeg(p, s) {
  let c = skinBase(p);
  const f = feet[s < 0 ? 0 : 1];
  // knee crease
  const kz = p.z - 101 + (fbm(p, 13) - 0.5) * 4;
  c = mix(c, GRIME, Math.exp(-((kz / 1.6) ** 2)) * smooth(36, 58, p.y) * 0.3);
  // ankle crease
  const az = p.z - 161 + (p.y - 22) * 0.25 + (fbm(p, 9) - 0.5) * 3;
  c = mix(c, GRIME, Math.exp(-((az / 1.2) ** 2)) * 0.35);
  // toe grooves round the tip of the foot
  if (p.y > 46 && p.z > 165) for (const o of [-9, -2, 5]) {
    const dx = p.x - (70 * s + o * s);
    c = mix(c, hex(0x6f5b4e), Math.exp(-((dx / 0.8) ** 2)) * smooth(48, 56, p.y) * 0.5);
  }
  // dirt where it has sat on the floor, and on the heels
  c = mix(c, GRIME, smooth(14, 1, p.y + (fbm(p, 11) - 0.5) * 14) * 0.55);
  // shade under the hem
  c = mix(c, GRIME, smooth(94, 70, p.z + (fbm(p, 10) - 0.5) * 12) * 0.35);
  return c;
}

function paintDress(p, l) {
  const round = l.x, len = l.y; // 0..1 round from +x through front, mm down the profile
  let c = mul(BLUE, 0.91 + 0.18 * fbm(p, 40));
  c = mix(c, BLUE_PALE, smooth(0.45, 0.75, fbm(p, 62)) * 0.5);
  // faint cotton weave
  c = mul(c, 1 + (noise(p.x / 1.1, p.y / 4, p.z / 1.1) - 0.5) * 0.07);
  const a = round * Math.PI * 2;
  const W = (k) => V(Math.cos(a) * k, len * 0.18, Math.sin(a) * k);
  // gathers falling from the waist seam
  const WAIST = 97;
  if (len > WAIST) {
    const fold = noise(Math.cos(a) * 9 + 20, Math.sin(a) * 9 + 20, len / 110) - 0.5;
    const s = smooth(WAIST, WAIST + 14, len);
    const near = 1 - smooth(WAIST + 30, 190, len) * 0.55;
    c = mix(c, hex(0x44566a), smooth(0.04, 0.34, -fold) * 0.55 * s * near);
    c = mix(c, hex(0x75879a), smooth(0.06, 0.34, fold) * 0.45 * s);
  }
  // thin grey dust worked into the cotton
  c = mix(c, hex(0x7a7872), 0.08 + 0.12 * smooth(0.35, 0.75, fbm(p, 48)));
  // waist seam
  const wy = len - WAIST - Math.sin(a * 2) * 0.6;
  c = mix(c, hex(0x41505f), Math.exp(-((wy / 1.2) ** 2)) * 0.85);
  c = mix(c, hex(0x778798), Math.exp(-(((wy + 2.6) / 1.3) ** 2)) * 0.6);
  // round collar in faded white, parted at the front
  const front = (round - 0.25) * 230;
  const lobe = 25 + 8 * Math.abs(Math.sin(a * 2 - Math.PI / 2)) - 9 * Math.exp(-((front / 5) ** 2)) - 6 * smooth(0.55, 0.75, round) * smooth(0.95, 0.75, round);
  const cd = len - lobe + (fbm(p, 12) - 0.5) * 1.2;
  c = mix(c, hex(0x46566a), smooth(4, 0.2, cd) * (cd > 0 ? 0.65 : 0));
  if (cd < 0.6) {
    let cc = mul(COLLAR, 0.93 + 0.12 * fbm(p, 18));
    cc = mix(cc, hex(0x7e7a6e), Math.exp(-(((cd + 3) / 0.7) ** 2)) * 0.55); // stitching
    cc = mix(cc, GRIME, smooth(13, 2, len + (fbm(p, 9) - 0.5) * 12) * 0.35);
    c = mix(c, cc, 1 - smooth(-0.6, 0.6, cd));
  }
  // neck gape
  c = mix(c, GRIME, smooth(7, 1, len) * 0.3);
  // shade under the arms
  if (len < WAIST) c = mix(c, hex(0x43505c), Math.exp(-(((Math.abs(Math.cos(a)) - 1) / 0.12) ** 2)) * smooth(30, 60, len) * 0.45);

  // the hem: a brown stain soaked up unevenly, soft, and a frayed edge
  const up = 196 - len; // mm above the hem
  const wide = fbm(W(58), 30);
  const rise = 7 + 48 * smooth(0.28, 0.74, wide) + (fbm(p, 9) - 0.5) * 16;
  const st = smooth(rise + 13, rise - 15, up);
  c = mix(c, STAIN, st * (0.42 + 0.5 * smooth(0.25, 0.75, fbm(p, 23))));
  c = mix(c, hex(0x54432f), Math.exp(-(((up - rise * 0.8) / 3.5) ** 2)) * 0.28 * smooth(0.4, 0.65, fbm(p, 13))); // broken tide edge
  c = mix(c, hex(0x3d3023), smooth(16, -2, up + (fbm(p, 7) - 0.5) * 18) * 0.5 * smooth(0.3, 0.65, fbm(p, 29)));
  const sy = up - 8.5;
  c = mix(c, hex(0x453d32), Math.exp(-((sy / 0.9) ** 2)) * 0.25);
  // loose threads: ragged, in clumps of uneven length
  const x = round * 560;
  const strand = noise(x / 1.6 + noise(x / 9, 0, 0) * 3, len / 7, 3.5);
  const rag = 13 * smooth(0.38, 0.82, noise(x / 23, 0.5, 0.5)) + 3 * noise(x / 4, 2.5, 0.5);
  if (up < rag + 2) {
    const t = smooth(rag + 1.5, rag - 2.5, up);
    c = mix(c, hex(0x787265), smooth(0.58, 0.75, strand) * t * 0.6);
    c = mix(c, hex(0x241d17), smooth(0.48, 0.3, strand) * t * 0.85);
  }
  return c;
}

function paintSleeve(p, l, uvx, uvy, left) {
  let c = mul(BLUE, 0.91 + 0.18 * fbm(p, 40));
  c = mix(c, BLUE_PALE, smooth(0.45, 0.75, fbm(p, 62)) * 0.5);
  c = mul(c, 1 + (noise(p.x / 1.1, p.y / 4, p.z / 1.1) - 0.5) * 0.07);
  const t = (uvy - 776) / 100, round = (uvx - left) / 252;
  // gathers at the shoulder and into the cuff
  const g = noise(round * 17, t * 1.4, left / 100) - 0.5;
  const w = smooth(0.55, 0.8, t) + smooth(0.45, 0.2, t) * 0.8;
  c = mix(c, hex(0x46586b), smooth(0.02, 0.3, -g) * w * 0.55);
  c = mix(c, hex(0x778898), smooth(0.05, 0.3, g) * w * 0.4);
  // cuff band
  c = mix(c, hex(0x404f5e), Math.exp(-(((t - 0.84) / 0.016) ** 2)) * 0.8);
  c = mix(c, hex(0x788896), Math.exp(-(((t - 0.875) / 0.018) ** 2)) * 0.55);
  c = mix(c, STAIN, smooth(0.86, 1, t + (fbm(p, 6) - 0.5) * 0.2) * 0.35);
  return c;
}

function paint(part, p, l, uvx, uvy) {
  if (part === "head") return paintHead(p, l);
  if (part === "nose") return paintFace(skinBase(p), l, p);
  if (part === "ear") {
    let c = skinBase(p);
    const s = l.x < 0 ? 68 : 134;
    const u = (uvx - s) / 64, v = (uvy - 504) / 64;
    const d = Math.abs(Math.hypot((u - 0.48) / 0.3, (v - 0.52) / 0.34) - 0.75);
    c = mix(c, hex(0x735c4f), smooth(0.3, 0.05, d) * 0.6);
    return mix(c, GRIME, smooth(0.55, 0.95, u + (fbm(p, 5) - 0.5) * 0.4) * 0.4);
  }
  if (part === "arm" || part === "thumb") return paintArm(p);
  if (part === "legR") return paintLeg(p, -1);
  if (part === "legL") return paintLeg(p, 1);
  if (part === "dress") return paintDress(p, l);
  if (part === "sleeveR") return paintSleeve(p, l, uvx, uvy, 772);
  if (part === "sleeveL") return paintSleeve(p, l, uvx, uvy, 516);
  if (part === "under") {
    let c = mul(hex(0x6e6a62), 0.9 + 0.2 * fbm(p, 30));
    c = mix(c, hex(0x4e473e), Math.exp(-((p.x / 1.2) ** 2)) * 0.8);
    return mix(c, STAIN, smooth(0.4, 0.7, fbm(p, 35)) * 0.6);
  }
  if (part === "socket") {
    // a round joint socket: dusty cloth lip, hard vinyl ring, dim inside
    const rel = p.clone().sub(socket.c);
    const depth = -rel.dot(socket.t);
    const radial = rel.clone().addScaledVector(socket.t, depth);
    const rad = radial.length();
    const n = fbm(p, 6);
    // frayed cloth edge, then the vinyl collar of the joint, then the hole
    let c = mul(BLUE, 0.72 + 0.2 * n);
    c = mix(c, hex(0x928274), fill(rad - 19.5 + (n - 0.5) * 2.4, 0.6));
    c = mix(c, hex(0x655547), fill(rad - 15.8, 0.5));
    c = mix(c, hex(0x352e28), fill(rad - 14, 0.8));
    c = mix(c, hex(0x29231f), fill(rad - 8, 4));
    // dust lying in the bottom of the hole
    c = mix(c, hex(0x787268), smooth(-2, -12, radial.y + (n - 0.5) * 6) * fill(rad - 14, 1) * 0.65);
    return c;
  }
  return skinBase(p);
}

const SIZE = 1024;
const canvas = document.createElement("canvas");
canvas.width = canvas.height = SIZE;
const ctx = canvas.getContext("2d");
const img = ctx.createImageData(SIZE, SIZE);
const done = new Uint8Array(SIZE * SIZE);
const BARE = new Set(["socket", "under"]);

function bake() {
  for (const t of tris) {
    const [a, b, c] = t.v;
    const [ax, ay] = a.uv, [bx, by] = b.uv, [cx, cy] = c.uv;
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(d) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 1), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(ax, bx, cx)) + 1);
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 1), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(ay, by, cy)) + 1);
    const p = V(0, 0, 0), l = V(0, 0, 0), n = V(0, 0, 0);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d;
      const v = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d;
      const w = 1 - u - v;
      if (u < -0.002 || v < -0.002 || w < -0.002) continue;
      p.set(0, 0, 0).addScaledVector(a.p, u).addScaledVector(b.p, v).addScaledVector(c.p, w);
      l.set(0, 0, 0).addScaledVector(a.l, u).addScaledVector(b.l, v).addScaledVector(c.l, w);
      n.set(0, 0, 0).addScaledVector(a.n, u).addScaledVector(b.n, v).addScaledVector(c.n, w).normalize();
      let col = paint(t.part, p, l, px, py);
      if (!BARE.has(t.part)) {
        // paler where the light fell on it
        col = mix(col, DUST, smooth(0.2, 1, n.y) * 0.09 + smooth(0, 1, n.z) * 0.03);
        // one thin grey haze, thicker at the back
        col = mix(col, DUST, 0.035 + smooth(0.2, -1, n.z) * 0.13);
        // soft dirt low down
        col = mix(col, hex(0x6a6054), smooth(16, 0, p.y + (fbm(p, 13) - 0.5) * 12) * 0.35);
      }
      // fine grain
      const g = 1 + (hash(x, y, 7) - 0.5) * 0.065 + (noise(x / 2.6, y / 2.6, 0.5) - 0.5) * 0.07;
      const i = y * SIZE + x;
      img.data[i * 4] = clamp(col[0] * g, 0, 255);
      img.data[i * 4 + 1] = clamp(col[1] * g, 0, 255);
      img.data[i * 4 + 2] = clamp(col[2] * g, 0, 255);
      img.data[i * 4 + 3] = 255;
      done[i] = 1;
    }
  }
  // bleed the islands outwards so mip levels do not pull in black
  let edge = [];
  for (let i = 0; i < done.length; i++) if (done[i]) edge.push(i);
  for (let pass = 0; pass < 6; pass++) {
    const next = [];
    for (const i of edge) {
      const x = i % SIZE, y = (i / SIZE) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= SIZE || Y >= SIZE) continue;
        const j = Y * SIZE + X;
        if (done[j]) continue;
        done[j] = 1;
        for (let k = 0; k < 4; k++) img.data[j * 4 + k] = img.data[i * 4 + k];
        next.push(j);
      }
    }
    edge = next;
  }
  for (let i = 0; i < done.length; i++) if (!done[i]) { img.data.set([120, 125, 130, 255], i * 4); }
  ctx.putImageData(img, 0, 0);
}

export default function make() {
  bake();
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0 });

  let low = 1e9;
  for (const t of tris) for (const v of t.v) low = Math.min(low, v.p.y);

  const pos = [], nor = [], uv = [];
  for (const t of tris) for (const v of t.v) {
    pos.push(v.p.x / 1000, (v.p.y - low) / 1000, v.p.z / 1000);
    nor.push(v.n.x, v.n.y, v.n.z);
    uv.push(v.uv[0] / SIZE, v.uv[1] / SIZE);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "doll";
  // centre the footprint on the origin
  geo.computeBoundingBox();
  const c = geo.boundingBox.getCenter(new THREE.Vector3());
  geo.translate(0, 0, -c.z);
  const group = new THREE.Group();
  group.name = "doll";
  group.add(mesh);
  return group;
}
