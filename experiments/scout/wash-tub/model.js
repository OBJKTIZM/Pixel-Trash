// Galvanised wash tub, 600 across and 280 tall, found as junk. One texture, painted in code.
import * as THREE from "three";

const SIDES = 16, STEP = Math.PI * 2 / SIDES, DEG = Math.PI / 180;
const H = 0.28;
const R_FOOT = 0.245, R_NECK = 0.288, Y_NECK = 0.262;   // outer wall
const WALL = 0.004, Y_FLOOR = 0.007;                     // inner wall and floor
const rOut = y => R_FOOT + (R_NECK - R_FOOT) * y / Y_NECK;
const R_IN_LO = rOut(Y_FLOOR) - WALL, R_IN_HI = 0.282, Y_IN_HI = 0.269;
const RINGS = [0.086, 0.188];
const DMG = 24 * DEG;                                    // middle of the rusted-through foot

// ---------- atlas ----------
const TEX = 1024;
const OUT_A = { x: 0, y: 0, w: 1024, h: 232 };    // front half of the outside, -90..90
const OUT_B = { x: 0, y: 236, w: 1024, h: 232 };  // back half, 90..270
const INNER = { x: 0, y: 472, w: 1024, h: 196 };  // inside wall, all round
const RIM = { x: 0, y: 672, w: 1024, h: 56 };
const FLOOR = { x: 0, y: 732, w: 290, h: 290 };
const UNDER = { x: 294, y: 732, w: 290, h: 290 };
const EAR = { x: 592, y: 736, w: 112, h: 160 };
const WIRE = { x: 712, y: 736, w: 300, h: 96 };
const EAR_EMPTY = { x: 592, y: 900, w: 112, h: 120 };

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(ix + i, iy + j, iz + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), fx), L(c(0, 1, 0), c(1, 1, 0), fx), fy),
           L(L(c(0, 0, 1), c(1, 0, 1), fx), L(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
// centred on 0, roughly -0.5..0.5
const fbm = (p, f, seed = 0) =>
  (vnoise(p[0] * f + seed, p[1] * f, p[2] * f) * 0.57 +
   vnoise(p[0] * f * 2.1, p[1] * f * 2.1 + seed, p[2] * f * 2.1) * 0.29 +
   vnoise(p[0] * f * 4.3, p[1] * f * 4.3, p[2] * f * 4.3 + seed) * 0.14) - 0.5;

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const gauss = (v, w) => Math.exp(-(v * v) / (w * w));
const angDist = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---------- paint ----------
const ZINC = [137, 143, 142];
const RUST = [112, 78, 55], RUST_DARK = [68, 48, 38], RUST_PALE = [134, 108, 84];
const CRUST = [179, 178, 165], STAIN = [105, 94, 76];

function zinc(p, px, py) {
  // slow unevenness, soft spangle patches, fine grain
  let k = 1 + fbm(p, 9, 3) * 0.2 + fbm(p, 30, 11) * 0.14;
  const cell = vnoise(p[0] * 55 + 7, p[1] * 55, p[2] * 55);
  k += (sm(0.42, 0.58, cell) - 0.5) * 0.06;
  k += (vnoise(px / 2, py / 2, 5) - 0.5) * 0.085;
  return mul(mix(ZINC, [132, 134, 127], clamp(fbm(p, 6, 21) * 2.2 + 0.3)), k);
}

// rust colour with tiny, only slightly darker pits
function rustColour(p, px, py) {
  let c = mix(RUST, RUST_DARK, clamp(fbm(p, 38, 5) * 2.4 + 0.3));
  c = mix(c, RUST_PALE, clamp(fbm(p, 24, 17) * 2.6 - 0.15));
  return mul(c, 1 + (vnoise(px / 2.2, py / 2.2, 9) - 0.5) * 0.2);
}

// rusted-through patches: [arc from DMG in m, height, half length, half height]
const HOLES = [
  [-0.022, 0.029, 0.054, 0.016],
  [-0.044, 0.010, 0.012, 0.015],
  [0.047, 0.024, 0.024, 0.010],
  [0.096, 0.021, 0.011, 0.007],
  [-0.105, 0.022, 0.014, 0.007],
];
function holeDist(th, y, p) {
  const s = angDist(th, DMG) * 0.262;
  const n = fbm(p, 85, 31) * 1.35 + fbm(p, 220, 2) * 0.5;
  let d = 9;
  for (const [hs, hy, a, b] of HOLES) d = Math.min(d, Math.hypot((s - hs) / a, (y - hy) / b) + n);
  return d;
}

function tide(c, p, th, y, strength) {
  // a soft dried line: sharper on top, fading downwards, uneven in height and weight
  const level = 0.139 + fbm(p, 7, 41) * 0.014 + fbm(p, 40, 4) * 0.004;
  const d = y - level;
  const body = d > 0 ? gauss(d, 0.0035) : gauss(d, 0.014 + Math.max(0, fbm(p, 14, 8)) * 0.03);
  const weight = clamp(0.95 + fbm(p, 11, 13) * 1.9, 0.25, 1.5);
  c = mix(c, STAIN, clamp(body * weight * strength));
  return mix(c, mul(STAIN, 0.78), clamp(gauss(d + 0.001, 0.0028) * weight * strength * 0.7));
}

function paintOuter(th, y, px, py) {
  const r = rOut(y), p = [r * Math.sin(th), y, r * Math.cos(th)];
  let c = zinc(p, px, py);
  // two raised rings pressed into the side
  for (const yr of RINGS) {
    c = mul(c, 1 + 0.24 * gauss(y - yr - 0.0045, 0.0042) - 0.27 * gauss(y - yr + 0.0055, 0.0042));
  }
  // folded side seam at the back
  const sx = angDist(th, 191 * DEG) * r;
  c = mul(c, 1 + 0.13 * gauss(sx + 0.005, 0.0035) - 0.2 * gauss(sx - 0.002, 0.0025));
  // bottom seam
  c = mul(c, 1 + 0.14 * gauss(y - 0.0215, 0.003) - 0.2 * gauss(y - 0.0145, 0.0028));
  c = tide(c, p, th, y, 0.68);

  // rusted foot, only where it has gone through
  const off = angDist(th, DMG) * 0.262;
  const win = sm(0.21, 0.04, Math.abs(off + 0.008) + fbm(p, 26, 51) * 0.05);
  if (win > 0) {
    const top = 0.066 * Math.pow(win, 0.8) + fbm(p, 28, 61) * 0.034 * win + fbm(p, 90, 7) * 0.014;
    const a = sm(top + 0.007, top - 0.009, y + fbm(p, 160, 12) * 0.008) * sm(0, 0.12, win);
    const halo = sm(top + 0.04, top - 0.004, y) * win * clamp(0.5 + fbm(p, 45, 14) * 1.4);
    c = mix(c, [126, 108, 88], halo * 0.75);
    c = mix(c, rustColour(p, px, py), a * 0.96);
  }
  const d = holeDist(th, y, p);
  c = mix(c, [58, 40, 31], sm(1.75, 1.08, d));
  return [c, d < 1 && y > Y_FLOOR + 0.002 ? 0 : 255];   // never open below the floor
}

// brown rust and white crust shared by the inside wall and floor; u = distance from the foot corner
function insideFoot(c, p, u, px, py, extra) {
  const top = Math.max(0.011, 0.027 + fbm(p, 9, 71) * 0.09 + fbm(p, 32, 3) * 0.03 + extra);
  const v = u + fbm(p, 120, 23) * 0.014;
  const stainA = sm(top + 0.055, top - 0.004, v) * clamp(0.55 + fbm(p, 30, 81));
  c = mix(c, [124, 109, 91], stainA * 0.75);
  const rust = sm(top + 0.011, top - 0.012, v);
  c = mix(c, rustColour(p, px, py), rust * 0.95);
  // zinc's white crust: broken blooms lying over and just above the rust
  const patch = clamp(fbm(p, 13, 91) * 3.4 + fbm(p, 55, 33) * 1.8 + 0.2);
  const crust = gauss(v - top - 0.006, 0.018) * patch;
  const cc = mul(CRUST, 1 + (vnoise(px / 2, py / 2, 15) - 0.5) * 0.14 + fbm(p, 100, 6) * 0.2);
  return mix(c, cc, crust * 0.85);
}
const dmgWeight = (th, p) => sm(0.22, 0.05, Math.abs(angDist(th, DMG) * 0.262) + fbm(p, 20, 9) * 0.05);

function paintInner(th, y, px, py) {
  const r = rOut(y) - WALL, p = [r * Math.sin(th), y, r * Math.cos(th)];
  let c = mul(zinc(p, px, py), 0.93);
  for (const yr of RINGS) {   // the same rings seen as grooves
    c = mul(c, 1 - 0.2 * gauss(y - yr - 0.0045, 0.0042) + 0.18 * gauss(y - yr + 0.0055, 0.0042));
  }
  c = tide(c, p, th, y, 1);
  const w = dmgWeight(th, p);
  c = insideFoot(c, p, y - Y_FLOOR, px, py, w * 0.026);
  const d = holeDist(th, y, p);
  c = mix(c, [52, 36, 28], sm(1.75, 1.08, d));
  return [c, d < 1 && y > Y_FLOOR + 0.002 ? 0 : 255];   // never open below the floor
}

function paintFloor(x, z, px, py) {
  const p = [x, Y_FLOOR, z], rr = Math.hypot(x, z), th = Math.atan2(x, z);
  let c = mul(zinc(p, px, py), 0.92);
  c = mul(c, 1 + 0.08 * gauss(rr - 0.198, 0.004) - 0.1 * gauss(rr - 0.19, 0.004));
  const w = dmgWeight(th, p);
  c = insideFoot(c, p, R_IN_LO * Math.cos(STEP / 2) - rr, px, py, w * 0.03);
  c = mix(c, [42, 30, 24], w * sm(0.175, 0.226, rr + fbm(p, 60, 19) * 0.024));
  return [c, 255];
}

function paintUnder(x, z, px, py) {
  const p = [x, 0, z], rr = Math.hypot(x, z), th = Math.atan2(x, z);
  let c = mul(zinc(p, px, py), 0.86);
  c = mul(c, 1 - 0.18 * gauss(rr - 0.222, 0.004) + 0.12 * gauss(rr - 0.23, 0.004));
  const w = dmgWeight(th, p);
  const a = w * sm(0.19, 0.232, rr + fbm(p, 40, 27) * 0.05);
  return [mix(c, rustColour(p, px, py), a * 0.94), 255];
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX), data = img.data;
  const fill = (R, fn) => {
    for (let j = -2; j < R.h + 2; j++) for (let i = -2; i < R.w + 2; i++) {
      const X = R.x + i, Y = R.y + j;
      if (X < 0 || Y < 0 || X >= TEX || Y >= TEX) continue;
      const [c, a] = fn(clamp((i + 0.5) / R.w), clamp((j + 0.5) / R.h), X, Y);
      const o = (Y * TEX + X) * 4;
      data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = a;
    }
  };
  fill(OUT_A, (u, v, X, Y) => paintOuter((-90 + u * 180) * DEG, Y_NECK * (1 - v), X, Y));
  fill(OUT_B, (u, v, X, Y) => paintOuter((90 + u * 180) * DEG, Y_NECK * (1 - v), X, Y));
  fill(INNER, (u, v, X, Y) => paintInner((-180 + u * 360) * DEG, Y_IN_HI + (Y_FLOOR - Y_IN_HI) * v, X, Y));
  // rim: v runs 0 (under the roll) to 1 (inner lip)
  fill(RIM, (u, v, X, Y) => {
    const th = u * Math.PI * 2, p = [0.29 * Math.sin(th), 0.272 + v * 0.008, 0.29 * Math.cos(th)];
    const k = 1 - 0.3 * gauss(v - 0.02, 0.1) + 0.16 * gauss(v - 0.55, 0.2) - 0.12 * gauss(v - 1, 0.12);
    return [mul(zinc(p, X, Y), k), 255];
  });
  const disc = (R, fn) => fill(R, (u, v, X, Y) => fn((u - 0.5) * 0.5, (v - 0.5) * 0.5, X, Y));
  disc(FLOOR, paintFloor);
  disc(UNDER, paintUnder);
  for (const [R, empty] of [[EAR, false], [EAR_EMPTY, true]]) fill(R, (u, v, X, Y) => {
    let c = mul(zinc([u * 0.03, v * 0.04, 0.4], X, Y), 0.93);
    const edge = Math.min(u, 1 - u) * 0.03;
    c = mul(c, 1 - 0.24 * gauss(edge, 0.0035) + 0.16 * gauss(v - 0.07, 0.08) - 0.2 * gauss(v - 0.95, 0.09));
    for (const rx of [0.25, 0.75]) {      // two rivets
      const dx = (u - rx) * 0.032, dy = (v - 0.27) * 0.042;
      c = mul(c, 1 - 0.34 * gauss(Math.hypot(dx - 0.0012, dy - 0.0018), 0.0048));
      c = mul(c, 1 + 0.4 * gauss(Math.hypot(dx + 0.001, dy + 0.0014), 0.0031));
    }
    if (empty) c = mix(c, [46, 44, 41], sm(0.0062, 0.0038, Math.hypot((u - 0.5) * 0.03, (v - 0.72) * 0.042)));
    return [c, 255];
  });
  fill(WIRE, (u, v, X, Y) => [mul(zinc([u * 0.35, v * 0.02, -0.4], X, Y), 0.8), 255]);
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  v(pos, nor, R, u, v) {
    this.p.push(pos.x, pos.y, pos.z); this.n.push(nor.x, nor.y, nor.z);
    this.u.push((R.x + u * R.w) / TEX, 1 - (R.y + v * R.h) / TEX);
  }
  tri(a, b, c, R) { for (const q of [a, b, c]) this.v(q[0], q[1], R, q[2], q[3]); }
  quad(a, b, c, d, R) { this.tri(a, b, c, R); this.tri(a, c, d, R); }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const onRing = (r, y, th) => V(r * Math.sin(th), y, r * Math.cos(th));
const radial = (th, nr, ny) => V(nr * Math.sin(th), ny, nr * Math.cos(th)).normalize();

// one band of the turned body; lo and hi are [r, y, nr, ny, v]
function band(b, R, lo, hi, from, to, u0, u1, flip) {
  const corner = (e, th, u) => [onRing(e[0], e[1], th), radial(th, e[2], e[3]), u, e[4]];
  for (let i = from; i < to; i++) {
    const t0 = i * STEP, t1 = (i + 1) * STEP;
    const a0 = u0 + (u1 - u0) * (i - from) / (to - from), a1 = u0 + (u1 - u0) * (i + 1 - from) / (to - from);
    const q = [corner(lo, t0, a0), corner(lo, t1, a1), corner(hi, t1, a1), corner(hi, t0, a0)];
    if (flip) b.quad(q[1], q[0], q[3], q[2], R); else b.quad(...q, R);
  }
}

function buildBody(b) {
  const slope = (R_NECK - R_FOOT) / Y_NECK;
  // outside, in two halves for texture size
  const lo = [R_FOOT, 0, 1, -slope, 1], hi = [R_NECK, Y_NECK, 1, -slope, 0];
  band(b, OUT_A, lo, hi, -4, 4, 0, 1);
  band(b, OUT_B, lo, hi, 4, 12, 0, 1);
  // rolled rim
  const rim = [
    [R_NECK, Y_NECK, 0.55, -0.83, 0],
    [0.300, 0.2715, 1, 0.05, 0.34],
    [0.2925, H, 0.02, 1, 0.66],
    [R_IN_HI, Y_IN_HI, -0.95, 0.3, 1],
  ];
  for (let k = 0; k < 3; k++) {
    band(b, RIM, rim[k], rim[k + 1], 0, SIDES, 0, 1);
  }
  // inside wall, seen from within
  band(b, INNER, [R_IN_LO, Y_FLOOR, -1, slope, 1], [R_IN_HI, Y_IN_HI, -1, slope, 0], -8, 8, 0, 1, true);
  // floor and underside: fans from one rim point, no centre
  const disc = (R, r, y, up) => {
    const at = i => {
      const q = onRing(r, y, i * STEP);
      return [q, V(0, up ? 1 : -1, 0), 0.5 + q.x / 0.5, 0.5 + q.z / 0.5];
    };
    for (let i = 1; i < SIDES - 1; i++) {
      if (up) b.tri(at(0), at(i), at(i + 1), R); else b.tri(at(0), at(i + 1), at(i), R);
    }
  };
  disc(FLOOR, rOut(Y_FLOOR), Y_FLOOR, true);   // out to the outer wall, so the holes show no slit
  disc(UNDER, R_FOOT, 0, false);
}

// where an ear sits: a point on the flat facet of the outside wall, and that facet's normal
function onWall(th, y) {
  const mid = (Math.floor(th / STEP) + 0.5) * STEP;
  const slope = (R_NECK - R_FOOT) / Y_NECK;
  const dist = rOut(y) * Math.cos(STEP / 2);
  return { p: onRing(dist / Math.cos(th - mid), y, th), n: radial(mid, 1, -slope), t: V(Math.cos(mid), 0, -Math.sin(mid)) };
}

function ear(b, th, lean, R) {
  const Y0 = 0.203, Y1 = 0.248, W = 0.019, D = 0.012;
  const c = (side, y, out, shrink) => {
    const s = onWall(th, y);
    return s.p.addScaledVector(s.t, side * W * shrink + (y > 0.22 ? lean : 0)).addScaledVector(s.n, out ? D : -0.001);
  };
  const f = [c(-1, Y0, 1, 0.55), c(1, Y0, 1, 0.55), c(1, Y1, 1, 0.85), c(-1, Y1, 1, 0.85)];
  const k = [c(-1, Y0, 0, 0.68), c(1, Y0, 0, 0.68), c(1, Y1, 0, 1), c(-1, Y1, 0, 1)];
  const face = (q, uv) => {
    const n = V().crossVectors(q[1].clone().sub(q[0]), q[2].clone().sub(q[0])).normalize();
    b.quad(...q.map((p, i) => [p, n, uv[i][0], uv[i][1]]), R);
  };
  const full = [[0, 1], [1, 1], [1, 0], [0, 0]];
  const side = [[0.02, 0.6], [0.1, 0.6], [0.1, 0.4], [0.02, 0.4]];
  face(f, full);
  face([k[0], f[0], f[3], k[3]], side);
  face([f[1], k[1], k[2], f[2]], side);
  face([f[3], f[2], k[2], k[3]], [[0.2, 0.08], [0.8, 0.08], [0.8, 0.02], [0.2, 0.02]]);
  face([k[0], k[1], f[1], f[0]], [[0.2, 0.98], [0.8, 0.98], [0.8, 0.92], [0.2, 0.92]]);
}

// a three-sided wire through a list of points, ends buried in the ears
function wire(b, pts, out, radius) {
  const N = 3;
  const rings = pts.map((p, i) => {
    const a = i > 0 ? p.clone().sub(pts[i - 1]).normalize() : null;
    const c = i < pts.length - 1 ? pts[i + 1].clone().sub(p).normalize() : null;
    const dir = (a && c ? a.clone().add(c) : (a || c).clone()).normalize();
    const e1 = out.clone().addScaledVector(dir, -out.dot(dir)).normalize();
    const e2 = V().crossVectors(dir, e1);
    const miter = a && c ? 1 / Math.max(0.7, a.dot(dir)) : 1;
    return Array.from({ length: N }, (_, k) => {
      const t = k / N * Math.PI * 2;
      const n = e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t));
      return { p: p.clone().addScaledVector(n, radius * miter), n };
    });
  });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < N; k++) {
    const j = (k + 1) % N, u0 = i / (pts.length - 1), u1 = (i + 1) / (pts.length - 1);
    const q = (ri, rk, u, v) => [rings[ri][rk].p, rings[ri][rk].n, u, v];
    const v0 = k / N, v1 = (k + 1) / N;
    b.quad(q(i, k, u0, v0), q(i, j, u0, v1), q(i + 1, j, u1, v1), q(i + 1, k, u1, v0), WIRE);
  }
}

export default function make() {
  const map = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map, metalness: 0.38, roughness: 0.56, alphaTest: 0.5 });
  mat.name = "galvanised";

  const tub = new Builder();
  buildBody(tub);
  // both pairs of ears; the handle on the -X side is gone
  const spread = 13.5 * DEG;
  ear(tub, 90 * DEG - spread, 0, EAR); ear(tub, 90 * DEG + spread, 0, EAR);
  ear(tub, 270 * DEG - spread, 0, EAR_EMPTY); ear(tub, 270 * DEG + spread, 0.004, EAR_EMPTY);

  const handle = new Builder();
  const pivot = th => { const s = onWall(th, 0.224); return s.p.addScaledVector(s.n, 0.0068); };
  const a = pivot(90 * DEG - spread), c = pivot(90 * DEG + spread);
  const drop = (from, dy, dz, dx) => from.clone().add(V(dx, -dy, dz));
  wire(handle, [
    a, drop(a, 0.060, 0, 0.004), drop(a, 0.082, -0.022, 0.006),
    drop(c, 0.082, 0.022, 0.006), drop(c, 0.060, 0, 0.004), c,
  ], V(1, 0, 0), 0.0062);

  const group = new THREE.Group();
  group.name = "wash tub";
  group.add(tub.mesh(mat, "tub"), handle.mesh(mat, "handle"));
  return group;
}
