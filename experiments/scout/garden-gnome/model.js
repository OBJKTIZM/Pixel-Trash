// Garden gnome, cast in one piece, found weathered in an overgrown yard.
// Every part is a loft of rings; one 512 px texture is painted per texel from the 3D position.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(p, s, seed = 0) {
  const x = p.x / s + seed * 17.3, y = p.y / s + seed * 5.1, z = p.z / s + seed * 9.7;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const g = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(g(0, 0, 0), g(1, 0, 0), u), l(g(0, 1, 0), g(1, 1, 0), u), v),
           l(l(g(0, 0, 1), g(1, 0, 1), u), l(g(0, 1, 1), g(1, 1, 1), u), v), w);
}
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };

// ---------- colours (painted a step darker than they should look) ----------
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const C = {
  red: hex(0x6a3731), blue: hex(0x4b5866), beard: hex(0x938a77), skin: hex(0x857062),
  boot: hex(0x302d2a), base: hex(0x595146), stone: hex(0x8b8478), grime: hex(0x4a4135),
  green: hex(0x59634a), belt: hex(0x3b2f27), buckle: hex(0x75664a), wood: hex(0x6b5e4e),
  steel: hex(0x63625d), rust: hex(0x5a4132),
};

// fine grain plus a slow unevenness, on everything
function aged(c, p) {
  const g = (noise(p, 0.0022, 1) - 0.5) * 0.11 + (noise(p, 0.0045, 2) - 0.5) * 0.05;
  const s = (noise(p, 0.028, 3) - 0.5) * 0.17;
  return mul(c, 1 + g + s);
}
// soft ragged patch, 0..1
function patch(p, centre, rx, ry, rz, seed) {
  const d = Math.hypot((p.x - centre.x) / rx, (p.y - centre.y) / ry, (p.z - centre.z) / rz);
  const e = d + (noise(p, 0.009, seed) - 0.5) * 0.75 + (noise(p, 0.0035, seed + 1) - 0.5) * 0.4;
  return 1 - smooth(0.62, 1.2, e);
}
function worn(c, p, m) {
  if (m <= 0) return c;
  const stone = mul(C.stone, 0.95 + noise(p, 0.0025, 11) * 0.1 + (noise(p, 0.012, 12) - 0.5) * 0.12);
  // paint thins unevenly toward the middle of the patch
  return mix(c, stone, m * (0.8 + noise(p, 0.005, 13) * 0.2));
}
// dirt low down, green on the damp +X side
function weather(c, p, green = 1) {
  const low = 1 - smooth(0.0, 0.085, p.y + (noise(p, 0.014, 21) - 0.5) * 0.035);
  c = mix(c, C.grime, low * 0.5 * (0.7 + noise(p, 0.005, 22) * 0.6));
  const side = smooth(0.005, 0.06, p.x + (noise(p, 0.016, 23) - 0.5) * 0.03);
  const h = 1 - smooth(0.035, 0.135, p.y + (noise(p, 0.02, 24) - 0.5) * 0.05);
  return mix(c, C.green, green * side * h * (0.3 + noise(p, 0.006, 25) * 0.26));
}

const mirror = (rings, s) => rings.map((ring) => ring.map((p) => V(p.x * s, p.y, p.z)));

// ---------- atlas and lofts ----------
const SIZE = 512;
const parts = [];
// rings: array of equal-length point arrays. closed: join the last column to the first.
function loft(rings, { w, h, closed = true, paint, uw = null }) {
  const n = rings[0].length, cols = closed ? n : n - 1;
  const us = [0];
  for (let i = 0; i < cols; i++) us.push(us[i] + (uw ? uw[i] : 1));
  const vs = [0];
  for (let j = 1; j < rings.length; j++) {
    let d = 0;
    for (let i = 0; i < n; i++) d += rings[j][i].distanceTo(rings[j - 1][i]);
    vs.push(vs[j - 1] + d / n);
  }
  const tris = [];
  const at = (i, j) => ({ p: rings[j][i % n], u: us[i] / us[cols], v: vs[j] / vs[vs.length - 1], i, j });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < cols; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    // split along the shorter diagonal
    const pair = a.p.distanceTo(c.p) <= b.p.distanceTo(d.p) ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
    for (const t of pair) tris.push({ v: t, band: j, col: i });
  }
  parts.push({ tris, w, h, paint });
}
// flat or rough face from one outline, mapped from above
function cap(ring, { w, h, paint, centre = null, up = true }) {
  const box = new THREE.Box3().setFromPoints(ring);
  const s = box.getSize(V(0, 0, 0));
  const vert = (p) => ({ p, u: (p.x - box.min.x) / s.x, v: (p.z - box.min.z) / s.z });
  const tris = [];
  if (centre) ring.forEach((p, i) => tris.push({ v: [vert(centre), vert(p), vert(ring[(i + 1) % ring.length])], col: i }));
  else for (let i = 1; i < ring.length - 1; i++) tris.push({ v: [vert(ring[0]), vert(ring[i]), vert(ring[i + 1])], col: i });
  parts.push({ tris, w, h, paint, face: up ? V(0, 1, 0) : V(0, -1, 0) });
}
const area = (t) => new THREE.Vector3().subVectors(t.v[1].p, t.v[0].p).cross(new THREE.Vector3().subVectors(t.v[2].p, t.v[0].p));

// oval ring round the upright axis; angle 0 is the front, growing toward +X
const oval = (angles, y, rx, rz, cx = 0, cz = 0) =>
  angles.map((a) => V(cx + Math.sin(a * RAD) * rx, typeof y === "function" ? y(a) : y, cz + Math.cos(a * RAD) * rz));
const spread = (n, from = -180) => Array.from({ length: n }, (_, i) => from + (360 / n) * i);
// ring round any path point, for limbs
function tube(path, n, radii, roll = 0) {
  let side = null;
  return path.map((p, k) => {
    const t = V(0, 0, 0).subVectors(path[Math.min(k + 1, path.length - 1)], path[Math.max(k - 1, 0)]).normalize();
    if (!side) side = V(0, 0, 1).cross(t).lengthSq() > 0.04 ? V(0, 0, 1).cross(t) : V(1, 0, 0).cross(t);
    side.sub(t.clone().multiplyScalar(side.dot(t))).normalize();
    const other = t.clone().cross(side);
    const [ra, rb] = Array.isArray(radii[k]) ? radii[k] : [radii[k], radii[k]];
    return Array.from({ length: n }, (_, i) => {
      const a = roll + (i / n) * TAU;
      return p.clone().addScaledVector(side, Math.cos(a) * ra).addScaledVector(other, Math.sin(a) * rb);
    });
  });
}

function build() {
  // ----- base: thick round foot with one piece chipped out of the front-left rim -----
  const ba = [-180, -140, -100, -62, -30, 0, 28, 44, 62, 90, 120, 150];
  const chip = ba.indexOf(44);
  const b0 = oval(ba, 0, 0.078, 0.078);
  const b2 = oval(ba, 0.033, 0.0795, 0.0795), b3 = oval(ba, 0.042, 0.072, 0.072);
  const pull = (ring, k, r, y) => { const a = ba[k] * RAD; ring[k] = V(Math.sin(a) * r, y, Math.cos(a) * r); };
  pull(b2, chip, 0.064, 0.012); pull(b3, chip, 0.052, 0.033);
  pull(b2, chip + 1, 0.073, 0.022); pull(b3, chip + 1, 0.062, 0.041);
  const chipAt = V(Math.sin(48 * RAD) * 0.067, 0.028, Math.cos(48 * RAD) * 0.067);
  const basePaint = (p) => {
    let c = aged(C.base, p);
    c = weather(c, p, 0.3);
    const m = 1 - smooth(0.85, 1.1, Math.hypot(p.x - chipAt.x, (p.y - chipAt.y) * 1.1, p.z - chipAt.z) / 0.023 + (noise(p, 0.005, 31) - 0.5) * 0.6);
    const stone = mul(C.stone, 0.68 + noise(p, 0.0028, 32) * 0.3);
    return mix(c, stone, m);
  };
  loft([b0, b2, b3], { w: 380, h: 30, paint: basePaint });
  cap(b3, { w: 92, h: 92, paint: (p, t) => {
    let c = basePaint(p);
    // shadow and dirt gathered round the feet
    const r = Math.hypot(p.x, p.z);
    return mix(c, C.grime, (1 - smooth(0.052, 0.07, r)) * 0.5);
  } });
  cap(b0, { w: 40, h: 40, up: false, paint: (p) => aged(mix(C.base, C.grime, 0.5), p) });

  // ----- coat: stout and rounded, belt painted, one hairline crack up from the hem -----
  const ca = spread(12);
  const coat = [
    oval(ca, 0.040, 0.064, 0.056), oval(ca, 0.064, 0.0730, 0.0640), oval(ca, 0.098, 0.0765, 0.0665),
    oval(ca, 0.142, 0.0665, 0.055, 0, -0.001), oval(ca, 0.188, 0.053, 0.043, 0, -0.003), oval(ca, 0.216, 0.034, 0.030, 0, -0.004),
  ];
  const crack = [[-30, 0.040], [-33, 0.052], [-29, 0.061], [-32, 0.070], [-28, 0.081], [-29, 0.090]];
  const belly = V(0.033, 0.070, 0.060);
  loft(coat, { w: 244, h: 134, paint: (p) => {
    let c = aged(C.blue, p);
    // sun-faded shoulders, grime under the beard and at the hem
    c = mix(c, hex(0x59646d), smooth(0.135, 0.19, p.y) * 0.18);
    const th = Math.atan2(p.x, p.z) / RAD;
    // coat front opening, under the belt
    if (p.z > 0 && p.y < 0.087) {
      if (Math.abs(p.x + 0.0015) < 0.0016) c = mul(c, 0.7);
      else if (p.x > 0 && p.x < 0.0025) c = mul(c, 1.14);
    }
    // hem band
    if (p.y > 0.0485 && p.y < 0.0515) c = mul(c, 0.78);
    else if (p.y >= 0.0515 && p.y < 0.0535) c = mul(c, 1.11);
    c = weather(c, p);
    c = worn(c, p, patch(p, belly, 0.023, 0.020, 0.030, 41));
    // belt
    const by = p.y - 0.094;
    if (Math.abs(by) < 0.0105) {
      c = aged(C.belt, p);
      if (by > 0.0065) c = mul(c, 1.3); else if (by < -0.0065) c = mul(c, 0.7);
      c = mix(c, C.grime, noise(p, 0.007, 43) * 0.3);
    } else if (by <= -0.0105 && by > -0.0145) c = mul(c, 0.7);
    else if (by >= 0.0105 && by < 0.0130) c = mul(c, 1.12);
    // buckle
    if (p.z > 0 && Math.abs(p.x) < 0.019 && Math.abs(by) < 0.0135) {
      const edge = Math.abs(p.x) > 0.0125 || Math.abs(by) > 0.0075;
      c = edge ? aged(mul(C.buckle, by > 0 ? 1.12 : 0.85), p) : aged(mul(C.belt, 0.8), p);
    }
    // crack: thick at the hem, thinning to nothing
    if (p.z > 0) for (let i = 0; i < crack.length - 1; i++) {
      const [a0, y0] = crack[i], [a1, y1] = crack[i + 1];
      if (p.y < y0 || p.y >= y1) continue;
      const a = a0 + (a1 - a0) * (p.y - y0) / (y1 - y0);
      const d = (th - a) * RAD * 0.070;
      const wid = 0.0020 * (1 - smooth(0.04, 0.091, p.y)) + 0.0002;
      if (Math.abs(d) < wid) c = mul(c, 0.5 + 0.2 * smooth(0.06, 0.09, p.y));
      else if (d > 0 && d < wid + 0.0014) c = mul(c, 1.12);
    }
    // shade under the beard
    c = mul(c, 1 - 0.18 * smooth(0.175, 0.215, p.y));
    return c;
  } });

  // ----- head: face at the front, hair round the back -----
  const ha = spread(10);
  const head = [
    oval(ha, 0.205, 0.033, 0.031, 0, -0.002), oval(ha, 0.251, 0.049, 0.045, 0, -0.001),
    oval(ha, 0.284, 0.040, 0.037, 0, -0.003),
  ];
  const facePaint = (p) => {
    const ax = Math.abs(p.x);
    let c = aged(C.skin, p);
    // dull cheeks
    c = mix(c, hex(0x80574a), 0.45 * (1 - smooth(0.4, 1.2, Math.hypot(ax - 0.026, p.y - 0.238) / 0.012)));
    // hair: back and sides
    const th = Math.abs(Math.atan2(p.x, p.z) / RAD);
    const hair = smooth(66, 78, th + (noise(p, 0.006, 51) - 0.5) * 14);
    if (hair > 0) {
      const lock = Math.sin(th * 0.19 + Math.sin(p.y * 240) * 0.9);
      c = mix(c, aged(mul(C.beard, 0.92 + 0.12 * lock), p), hair);
    }
    if (p.z > 0.02) {
      // calm half-closed eyes
      const ex = ax - 0.0215, ey = p.y - 0.2525;
      const socket = Math.hypot(ex / 0.012, ey / 0.009);
      c = mul(c, 1 - 0.14 * (1 - smooth(0.6, 1.2, socket)));
      const white = Math.hypot(ex / 0.0096, ey / 0.0062);
      if (white < 1) c = hex(0xaaa394);
      if (Math.hypot(ex + 0.0008, ey + 0.0004) < 0.0049) c = hex(0x2f2a27);
      if (Math.hypot(ex - 0.0006, ey - 0.0006) < 0.0012) c = hex(0x9d978b);
      // heavy upper lid with a dark line under it
      const lid = 0.0034 - ex * ex * 22;
      if (white < 1.25 && ey > lid) c = aged(mul(C.skin, 1.04), p);
      if (Math.abs(ex) < 0.0105 && Math.abs(ey - lid) < 0.0014) c = hex(0x45342c);
      // brows: soft old-paper tufts
      const brow = Math.hypot(ex / 0.0135, (ey - 0.0115 + ex * ex * 20) / 0.0038) + (noise(p, 0.003, 52) - 0.5) * 0.5;
      c = mix(c, aged(mul(C.beard, 1.02), p), 1 - smooth(0.75, 1.1, brow));
    }
    // shade under the hat
    const brim = 0.2660 + 0.011 * Math.cos(Math.atan2(p.x, p.z));
    return mul(c, 1 - 0.22 * smooth(brim - 0.006, brim + 0.006, p.y));
  };
  const widths = ha.map((a, i) => (Math.abs(a + 18) < 80 ? 2 : 1)); // more texels for the face
  loft(head, { w: 250, h: 118, paint: facePaint, uw: widths });

  // ----- nose: big and round, paint worn to the stone at the tip -----
  const nz = [0.037, 0.050, 0.0605, 0.0655], nr = [0.0115, 0.0160, 0.0112, 0];
  const nose = nz.map((z, k) => Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU + Math.PI / 8;
    return V(Math.cos(a) * nr[k], 0.2385 + Math.sin(a) * nr[k] * 0.94 - k * 0.0005, z);
  }));
  loft(nose, { w: 88, h: 48, paint: (p) => {
    let c = aged(mix(C.skin, hex(0x83594c), 0.4), p);
    c = mul(c, 1 - 0.18 * (1 - smooth(0.224, 0.234, p.y)));
    const m = Math.min(1, 1.35 * patch(p, V(0.004, 0.2440, 0.064), 0.0140, 0.0120, 0.018, 55));
    return mix(c, aged(hex(0x938f86), p), m);
  } });

  // ----- beard: a full shell over the chest with three broad locks -----
  const bang = [-98, -72, -48, -24, 0, 24, 48, 72, 98];
  const row = (ys, rx, rz, cz, carve) => bang.map((a, i) => {
    const k = 1 - carve * (i % 2); // odd columns cut back: the grooves between locks
    return V(Math.sin(a * RAD) * rx * k, ys[i], cz + Math.cos(a * RAD) * rz * k);
  });
  const all = (y) => Array(9).fill(y);
  const top = row([0.256, 0.240, 0.230, 0.228, 0.228, 0.228, 0.230, 0.240, 0.256], 0.047, 0.042, 0.001, 0);
  const mid = row([0.222, 0.206, 0.203, 0.203, 0.203, 0.203, 0.203, 0.206, 0.222], 0.058, 0.066, 0.001, 0.07);
  const low = row([0.210, 0.186, 0.175, 0.182, 0.170, 0.182, 0.175, 0.186, 0.210], 0.058, 0.074, 0.000, 0.10);
  const tip = row([0.204, 0.170, 0.146, 0.167, 0.135, 0.167, 0.146, 0.170, 0.204], 0.047, 0.072, -0.001, 0.06);
  const back = row([0.203, 0.180, 0.165, 0.180, 0.162, 0.180, 0.165, 0.180, 0.203], 0.034, 0.040, 0.000, 0);
  const locks = [[-60, 0.152], [-36, 0.175], [-12, 0.17], [12, 0.17], [36, 0.175], [60, 0.152]];
  loft([back, tip, low, mid, top], { w: 232, h: 124, closed: false, paint: (p) => {
    let c = aged(C.beard, p);
    const th = Math.atan2(p.x, p.z - 0.0) / RAD;
    // carved strands that follow each lock and bend toward its tip
    const bend = th + Math.sin((p.y - 0.14) * 75) * 7 * Math.sign(th);
    const s = Math.sin(bend * 0.36 + (noise(p, 0.012, 61) - 0.5) * 2.2);
    const fade = 1 - smooth(0.212, 0.232, p.y);
    c = mul(c, 1 + fade * (0.07 * s - 0.20 * smooth(0.72, 1.0, -s)));
    // deeper grooves between the broad locks
    for (const g of [-24, 24]) {
      const d = (bend - g) * RAD * 0.062;
      const w = 0.0030 * (1 - smooth(0.17, 0.222, p.y));
      if (w > 0) c = mul(c, 1 - 0.26 * (1 - smooth(0.2, 1.5, Math.abs(d) / w)));
    }
    // yellow-grey age toward the ends and in the hollows
    c = mix(c, hex(0x7a705c), (1 - smooth(0.14, 0.19, p.y + (noise(p, 0.01, 62) - 0.5) * 0.02)) * 0.5);
    // mouth
    const mouth = Math.hypot(p.x / 0.011, (p.y - 0.2165) / 0.0042);
    if (p.z > 0.03) c = mix(c, hex(0x553a34), 1 - smooth(0.75, 1.15, mouth));
    // shade under the moustache
    c = mul(c, 1 - 0.13 * smooth(0.196, 0.214, p.y) * (mouth > 1.1 ? 1 : 0) * (1 - smooth(0.03, 0.045, Math.abs(p.x))));
    return c;
  } });

  // ----- moustache -----
  for (const s of [-1, 1]) {
    const path = [V(-0.001, 0.2250, 0.0565), V(0.022, 0.2205, 0.0625), V(0.040, 0.1955, 0.0590)];
    loft(mirror(tube(path, 4, [[0.0075, 0.0070], [0.0100, 0.0070], 0], Math.PI / 4), s), { w: 44, h: 26, paint: (p) => {
      const c = aged(mul(C.beard, 1.12), p);
      return mul(c, 1 + 0.08 * Math.sin((p.y + Math.abs(p.x) * 0.6) * 1400));
    } });
  }

  // ----- hat: tall soft cone, bent at the tip, the point broken off -----
  const ta = spread(12);
  const tilt = (y, d) => (a) => y + d * Math.cos(a * RAD);
  const jag = [0.000, 0.002, 0.001, -0.002, -0.004, -0.002, 0.001, 0.003, 0.000, -0.003, 0.001, 0.002];
  const hat = [
    oval(ta, tilt(0.262, 0.013), 0.045, 0.041, 0, -0.003),
    oval(ta, tilt(0.263, 0.017), 0.0585, 0.0550, 0, -0.003),
    oval(ta, tilt(0.305, 0.006), 0.0435, 0.0410, -0.001, -0.007),
    oval(ta, 0.355, 0.0285, 0.0270, 0.001, -0.010),
    oval(ta, 0.393, 0.0195, 0.0185, 0.009, -0.009),
    oval(ta, 0.414, 0.0138, 0.0132, 0.021, -0.005),
  ];
  // the broken rim: ragged, leaning toward the front
  hat[5].forEach((p, i) => { p.y += jag[i] - (p.z + 0.005) * 0.42 - (p.x - 0.021) * 0.30; });
  const side = V(0.031, 0.318, 0.022);
  loft(hat, { w: 220, h: 158, paint: (p, t) => {
    let c = aged(C.red, p);
    c = mix(c, hex(0x70504a), smooth(0.5, 0.95, noise(p, 0.035, 71)) * 0.25); // sun fade
    if (t.band === 0) return mul(c, 0.5);
    const th = Math.atan2(p.x, p.z);
    const edge = p.y - (0.263 + 0.017 * Math.cos(th));
    // turned brim with a stitched groove
    if (edge > 0.0085 && edge < 0.0115) c = mul(c, 0.72);
    else if (edge >= 0.0115 && edge < 0.0135) c = mul(c, 1.13);
    // dirt settled along the brim
    c = mix(c, C.grime, (1 - smooth(0.0, 0.035, edge + (noise(p, 0.01, 72) - 0.5) * 0.03)) * 0.42);
    c = mix(c, worn(c, p, patch(p, side, 0.022, 0.030, 0.030, 73)), 0.85);
    if (p.y > 0.402) c = mix(c, C.stone, 0.35 * smooth(0.403, 0.414, p.y + (noise(p, 0.004, 75) - 0.5) * 0.008));
    return c;
  } });
  const stub = V(0.0215, 0.4135, -0.0055);
  cap(hat[5], { w: 48, h: 48, centre: stub, paint: (p) => {
    const c = mul(C.stone, 0.72 + noise(p, 0.0026, 76) * 0.34);
    return mix(c, mul(C.stone, 0.6), 0.6 * smooth(0.55, 0.8, noise(p, 0.006, 77)));
  } });

  // ----- arms: short sleeves -----
  const armPath = [V(0.030, 0.196, -0.004), V(0.062, 0.181, 0.000), V(0.077, 0.150, 0.014), V(0.064, 0.129, 0.046), V(0.025, 0.128, 0.067)];
  const sleevePaint = (p) => {
    let c = aged(C.blue, p);
    c = mix(c, hex(0x59646d), smooth(0.14, 0.19, p.y) * 0.18);
    const end = armPath[4], way = V(0, 0, 0).subVectors(end, armPath[3]).normalize();
    const q = V(Math.abs(p.x), p.y, p.z).sub(end);
    const along = q.dot(way);
    if (q.length() < 0.028) {
      c = mul(c, 1 - 0.28 * (1 - smooth(0.0006, 0.0028, Math.abs(along + 0.010))));
      c = mul(c, 1 + 0.09 * smooth(-0.009, -0.006, along));
    }
    c = mul(c, 1 - 0.17 * (1 - smooth(0.118, 0.142, p.y)));
    return weather(c, p);
  };
  const arm = tube(armPath, 8, [0.017, 0.0215, 0.0220, 0.0185, 0.0142]);
  for (const s of [-1, 1]) loft(mirror(arm, s), { w: 90, h: 60, paint: sleevePaint });

  // ----- mitten hands folded over the spade grip, one resting a little higher -----
  const handPath = [V(0.031, 0.128, 0.0660), V(0.012, 0.129, 0.0760), V(-0.008, 0.1275, 0.0780), V(-0.0185, 0.125, 0.0750)];
  const hand = tube(handPath, 5, [0.0116, [0.0136, 0.0112], [0.0118, 0.0090], 0]);
  for (const s of [-1, 1]) {
    const up = s < 0 ? 0.0048 : -0.0042;
    const mitt = mirror(hand, s).map((ring, k) => ring.map((p) => V(p.x, p.y + (k ? up : 0), p.z)));
    loft(mitt, { w: 56, h: 44, paint: (p) => {
      let c = aged(C.skin, p);
      // finger grooves
      if (p.x * -s > -0.004 && p.z > 0.073) {
        const f = Math.sin((p.y - up) * 1150);
        c = mul(c, 1 - 0.26 * smooth(0.72, 0.98, f));
      }
      c = mul(c, 1 - 0.2 * (1 - smooth(0.117, 0.128, p.y)));
      return mix(c, C.grime, noise(p, 0.008, 81) * 0.2);
    } });
  }

  // ----- spade: wooden grip and shaft, small cast blade standing on the base -----
  const shaft = [V(0, 0.068, 0.0745), V(0, 0.138, 0.0750), V(0, 0.1475, 0.0750)];
  loft(tube(shaft, 4, [0.0062, 0.0068, 0], Math.PI / 2), { w: 26, h: 90, paint: (p) => {
    let c = aged(C.wood, p);
    c = mul(c, 1 + 0.16 * Math.sin(Math.atan2(p.x, p.z - 0.075) * 9 + noise(p, 0.02, 85) * 4));
    return mul(c, 1 - 0.25 * (1 - smooth(0.068, 0.078, p.y)));
  } });
  const blade = [[0.0405, 0.0145, 0.0030], [0.060, 0.0210, 0.0058], [0.0775, 0.0060, 0.0064]].map(([y, rx, rz]) =>
    oval(spread(6, -180), y, rx, rz, 0, 0.0742));
  loft(blade, { w: 80, h: 44, paint: (p) => {
    let c = aged(C.steel, p);
    if (Math.abs(p.x) < 0.0016 && p.y > 0.054) c = mul(c, 1.14);
    const r = 1 - smooth(0.042, 0.058, p.y + (noise(p, 0.006, 87) - 0.5) * 0.012);
    return mix(c, C.rust, 0.85 * r);
  } });

  // ----- boots: two round toes on the base -----
  for (const s of [-1, 1]) {
    const arc = [[0.036, 0.0225, 0.033], [0.062, 0.0235, 0.0300], [0.0755, 0.0170, 0.020], [0.082, 0, 0]].map(([z, rx, ry]) => {
      const cx = s * (0.035 + (z - 0.036) * 0.15);
      return Array.from({ length: 6 }, (_, i) => {
        const a = Math.PI - (i / 5) * Math.PI;
        return V(cx + Math.cos(a) * rx, 0.0405 + Math.sin(a) * ry, z);
      });
    });
    loft(arc, { w: 80, h: 50, closed: false, paint: (p) => {
      let c = aged(C.boot, p);
      const h = p.y - 0.0405;
      // sole edge
      if (h < 0.0055) c = mul(c, 0.75); else if (h < 0.0078) c = mul(c, 1.22);
      c = mix(c, hex(0x605a50), 0.45 * patch(p, V(s * 0.040, 0.066, 0.070), 0.014, 0.012, 0.016, 91)); // scuffed toe
      return mix(c, C.grime, (1 - smooth(0.0, 0.02, h + (noise(p, 0.008, 92) - 0.5) * 0.012)) * 0.45);
    } });
  }
}

// ---------- assemble: pack, paint, mesh ----------
function assemble() {
  // shelf packing
  const GAP = 5;
  const sky = new Array(SIZE).fill(GAP);
  for (const part of [...parts].sort((a, b) => (b.w > 300) - (a.w > 300) || b.h - a.h || b.w - a.w)) {
    let bx = 0, by = Infinity;
    for (let x = GAP; x + part.w + GAP <= SIZE; x++) {
      let y = 0;
      for (let i = x - GAP; i < x + part.w + GAP && i < SIZE; i++) y = Math.max(y, sky[i]);
      if (y < by) { by = y; bx = x; }
    }
    part.x = bx; part.y = by;
    for (let i = bx; i < bx + part.w; i++) sky[i] = by + part.h + GAP;
    if (by + part.h > SIZE) console.error("atlas overflow", by + part.h);
  }

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  const filled = new Uint8Array(SIZE * SIZE);
  const put = (i, c) => {
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
  };

  const pos = [], nor = [], uv = [];
  for (const part of parts) {
    part.tris = part.tris.filter((t) => area(t).length() > 1e-9);
    // wind outward
    if (part.face) {
      for (const t of part.tris) if (area(t).dot(part.face) < 0) t.v = [t.v[0], t.v[2], t.v[1]];
    } else {
      const mid = V(0, 0, 0);
      let n = 0;
      for (const t of part.tris) for (const v of t.v) { mid.add(v.p); n++; }
      mid.divideScalar(n);
      let out = 0;
      for (const t of part.tris) {
        const c = V(0, 0, 0).add(t.v[0].p).add(t.v[1].p).add(t.v[2].p).divideScalar(3).sub(mid);
        out += area(t).dot(c);
      }
      if (out < 0) for (const t of part.tris) t.v = [t.v[0], t.v[2], t.v[1]];
    }
    // smooth normals inside one part, weighted by corner angle
    const sums = new Map();
    const key = (p) => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
    for (const t of part.tris) {
      const fn = area(t).normalize();
      for (let k = 0; k < 3; k++) {
        const a = V(0, 0, 0).subVectors(t.v[(k + 1) % 3].p, t.v[k].p);
        const b = V(0, 0, 0).subVectors(t.v[(k + 2) % 3].p, t.v[k].p);
        const id = key(t.v[k].p);
        if (!sums.has(id)) sums.set(id, V(0, 0, 0));
        sums.get(id).addScaledVector(fn, a.angleTo(b));
      }
    }
    for (const t of part.tris) {
      const px = t.v.map((v) => [part.x + 0.5 + v.u * (part.w - 1), part.y + 0.5 + (1 - v.v) * (part.h - 1)]);
      t.v.forEach((v, k) => {
        pos.push(v.p.x, v.p.y, v.p.z);
        const n = part.face && !v.rough ? sums.get(key(v.p)).clone().normalize() : sums.get(key(v.p)).clone().normalize();
        nor.push(n.x, n.y, n.z);
        uv.push(px[k][0] / SIZE, 1 - px[k][1] / SIZE);
      });
      // paint the texels of this triangle from their place in space
      const [[ax, ay], [bx, by], [cx, cy]] = px;
      const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(den) < 1e-6) continue;
      const x0 = Math.max(part.x, Math.floor(Math.min(ax, bx, cx) - 1)), x1 = Math.min(part.x + part.w - 1, Math.ceil(Math.max(ax, bx, cx) + 1));
      const y0 = Math.max(part.y, Math.floor(Math.min(ay, by, cy) - 1)), y1 = Math.min(part.y + part.h - 1, Math.ceil(Math.max(ay, by, cy) + 1));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const l1 = ((by - cy) * (i + 0.5 - cx) + (cx - bx) * (j + 0.5 - cy)) / den;
        const l2 = ((cy - ay) * (i + 0.5 - cx) + (ax - cx) * (j + 0.5 - cy)) / den;
        const l3 = 1 - l1 - l2;
        if (l1 < -0.002 || l2 < -0.002 || l3 < -0.002) continue;
        const p = V(0, 0, 0).addScaledVector(t.v[0].p, l1).addScaledVector(t.v[1].p, l2).addScaledVector(t.v[2].p, l3);
        put(j * SIZE + i, part.paint(p, t));
        filled[j * SIZE + i] = 1;
      }
    }
  }
  // bleed past the edges of each island
  for (let pass = 0; pass < 4; pass++) {
    const was = filled.slice();
    for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
      const k = j * SIZE + i;
      if (was[k]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + dx, b = j + dy;
        if (a < 0 || b < 0 || a >= SIZE || b >= SIZE || !was[b * SIZE + a]) continue;
        const m = (b * SIZE + a) * 4;
        put(k, [img.data[m], img.data[m + 1], img.data[m + 2]]);
        filled[k] = 1;
        break;
      }
    }
  }
  for (let k = 0; k < SIZE * SIZE; k++) if (!filled[k]) put(k, C.base);
  g.putImageData(img, 0, 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0 }));
  mesh.name = "gnome";
  return mesh;
}

export default function make() {
  parts.length = 0;
  build();
  const group = new THREE.Group();
  group.name = "garden gnome";
  group.add(assemble());
  return group;
}
