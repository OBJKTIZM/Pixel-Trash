import * as THREE from "three";

// A wooden toy yo-yo, 58 across and 34 thick, lying on one face. All build units are millimetres.
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

// Profile of one disc, [radius, height from the middle of the gap]. The other disc mirrors it.
const PA = [3.0, 16.5];   // small flat in the middle of the gently domed face
const PB = [24.0, 12.5];  // the dome is straight enough for the toy to rest tipped on it
const PC = [29.0, 9.3];   // rounded outer edge
const PD = [28.5, 2.7];   // lip of the 5 mm string gap
const PH = [24.0, 2.5];     // where the wound string fills the gap
const LEN = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const S_C = LEN(PB, PC), S_D = S_C + LEN(PC, PD), S_END = S_D + LEN(PD, PH);

// Atlas layout (pixels)
const SIZE = 512;
const TOP = { cx: 150, cy: 150, k: 150 / 26, x: 0, y: 0, w: 300, h: 300 };
const BOT = { cx: 406, cy: 102, k: 102 / 26, x: 304, y: 0, w: 204, h: 204 };
const CHIP = { x: 312, y: 216, w: 64, h: 64 };
const RIM_T = { y: 304, h: 64 };
const RIM_B = { y: 372, h: 64 };
const WOUND = { y: 440, h: 32 };
const LOOSE = { y: 478, h: 28 };
const PAD = 3;

const CHIP_AT = -18 * DEG; // azimuth of the bite out of the upper rim (0 = front)

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
    w
  ) * 2 - 1;
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- painting ----------
const RED = [108, 46, 40];
const CHALK = [126, 71, 62];
const WOOD = [116, 100, 82];
const CREAM = [166, 155, 128];

// Signed distance to a polygon in the plane (negative inside)
function polyDist(px, pz, pts) {
  let d = 1e9, inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[j];
    const ex = bx - ax, ez = bz - az;
    const t = clamp(((px - ax) * ex + (pz - az) * ez) / (ex * ex + ez * ez));
    d = Math.min(d, Math.hypot(px - ax - ex * t, pz - az - ez * t));
    if ((az > pz) !== (bz > pz) && px < ax + ex * (pz - az) / ez) inside = !inside;
  }
  return inside ? -d : d;
}
const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = i * TAU / 10, r = i % 2 ? 5.9 : 13.6;
  return [Math.sin(a) * r, -Math.cos(a) * r];
});

// The split: a hairline from the chip back across the face, with the grain, thinning to nothing.
const CRACK = [
  [Math.sin(CHIP_AT) * 29, Math.cos(CHIP_AT) * 29],
  [-8.1, 23.4], [-8.3, 20.6], [-6.9, 17.8], [-6.6, 14.9], [-5.0, 12.4], [-4.8, 9.3], [-3.2, 7.0],
  [-3.3, 3.9], [-1.7, 1.4], [-1.6, -1.6], [-0.2, -4.0], [-0.3, -7.2],
];
const CRACK_LEN = CRACK.slice(1).reduce((s, p, i) => s + LEN(CRACK[i], p), 0);
function crackAt(x, z) {
  let best = 1e9, along = 0, side = 0, run = 0;
  for (let i = 0; i < CRACK.length - 1; i++) {
    const [ax, az] = CRACK[i], [bx, bz] = CRACK[i + 1];
    const ex = bx - ax, ez = bz - az, l = Math.hypot(ex, ez);
    const t = clamp(((x - ax) * ex + (z - az) * ez) / (l * l));
    const d = Math.hypot(x - ax - ex * t, z - az - ez * t);
    if (d < best) { best = d; along = (run + t * l) / CRACK_LEN; side = Math.sign(ex * (z - az) - ez * (x - ax)); }
    run += l;
  }
  return { d: best, along, side };
}

// Red paint over wood, evaluated in the yo-yo's own space so face and rim agree at the seam.
function paint(x, y, z) {
  const sun = clamp(0.42 + (y > 0 ? 0.28 : -0.1) + x / 90 - z / 140 + noise(x / 17, y / 17, z / 17) * 0.45);
  let c = mix(RED, CHALK, sun);
  const slow = noise(x / 9 + 7, y / 9, z / 9) * 0.06 + noise(x / 4, y / 4 + 3, z / 4) * 0.03;
  const grain = noise(x / 7, y / 1.1, z / 0.75) * 0.04 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.055;
  return shade(c, 1 + slow + grain);
}
function wood(x, y, z) {
  const g = noise(x / 6, y / 0.8, z / 0.7) * 0.09 + noise(x * 1.9, y * 1.9, z * 1.9) * 0.06 + noise(x / 5, y / 5, z / 5) * 0.07;
  return shade(WOOD, 1 + g);
}

// Paint rubbed off the widest edge in a few stretches: [middle, half length] in degrees.
const RUBS_TOP = [[34, 30], [-78, 36], [152, 34]];
const RUBS_BOT = [[-8, 26], [96, 34], [-142, 30]];
// s = distance down the rim profile from the face.
function rimWear(c, s, x, y, z) {
  const deg = Math.atan2(x, z) / DEG + noise(x / 6, 6, z / 6) * 9;
  let here = 0;
  for (const [mid, half] of y > 0 ? RUBS_TOP : RUBS_BOT) {
    const off = Math.abs(((deg - mid + 540) % 360) - 180);
    here = Math.max(here, 1 - smooth(half * 0.45, half, off));
  }
  if (here <= 0) return c;
  const sMid = S_C + 0.6;
  const w = (1.7 + noise(x / 5, y > 0 ? 4 : 9, z / 5) * 0.8) * here;
  const d = Math.abs(s - sMid) + noise(x * 0.9, y * 0.9, z * 0.9) * 0.55 + noise(x * 2.2, y * 2.2, z * 2.2) * 0.3;
  // thinned, slightly paler paint first, then bare wood
  c = mix(c, [142, 92, 80], (1 - smooth(w, w + 1.6, d)) * 0.55 * smooth(0, 0.5, here));
  return mix(c, wood(x, y, z), (1 - smooth(w - 0.55, w + 0.45, d)) * smooth(0.05, 0.45, here));
}

function facePixel(x, z, top) {
  const r = Math.hypot(x, z);
  const t = clamp((r - PA[0]) / (PB[0] - PA[0]));
  const y = (top ? 1 : -1) * (PA[1] + (PB[1] - PA[1]) * t);
  let c = paint(x, y, z);
  if (top) {
    // worn cream print: a star inside a ring
    const ring = Math.abs(r - 19.6) - 1.25;
    const d = Math.min(ring, polyDist(x, z, STAR));
    const wob = noise(x * 1.4, 5, z * 1.4) * 0.22;
    const ink = 1 - smooth(-0.2, 0.3, d + wob);
    if (ink > 0) {
      const thin = smooth(0.0, 0.75, noise(x / 5.5, 11, z / 5.5) + noise(x / 1.8, 13, z / 1.8) * 0.45);
      const cream = shade(CREAM, 1 + noise(x * 2.1, 8, z * 2.1) * 0.07 + noise(x / 6, 3, z / 6) * 0.06);
      c = mix(c, cream, ink * (0.93 - thin * 0.5));
    }
    const k = crackAt(x, z);
    const width = 0.24 * Math.pow(1 - k.along, 0.6);
    const a = (1 - smooth(width * 0.55, width + 0.16, k.d + noise(x * 1.3, 2, z * 1.3) * 0.12)) * (1 - smooth(0.86, 1.0, k.along));
    const lip = (1 - smooth(0.12, 0.45, Math.abs(k.d - width - 0.25))) * (k.side > 0 ? 1 : 0) * (1 - k.along);
    c = mix(c, [146, 100, 84], lip * 0.35);
    c = mix(c, [56, 31, 26], a * 0.88);
  }
  // a little grey in the middle button and at the shoulder
  const haze = (1 - smooth(3.0, 5.5, r)) * 0.14;
  return mix(c, [150, 140, 128], haze);
}

function rimPixel(theta, s, top) {
  let a, b, f;
  if (s < S_C) { a = PB; b = PC; f = s / S_C; }
  else if (s < S_D) { a = PC; b = PD; f = (s - S_C) / (S_D - S_C); }
  else { a = PD; b = PH; f = (s - S_D) / (S_END - S_D); }
  const r = a[0] + (b[0] - a[0]) * f;
  const y = (top ? 1 : -1) * (a[1] + (b[1] - a[1]) * f);
  const x = Math.sin(theta) * r, z = Math.cos(theta) * r;
  let c = paint(x, y, z);
  c = rimWear(c, s, x, y, z);
  // full, grimy colour down in the gap
  const gap = smooth(S_D - 0.6, S_END, s);
  c = mix(c, [92, 50, 42], gap * 0.55);
  c = mix(c, [96, 82, 68], smooth(S_END - 2.2, S_END, s) * (0.45 + noise(x / 3, y, z / 3) * 0.3));
  if (top) {
    const k = crackAt(x, z);
    if (k.along < 0.2) c = mix(c, [58, 36, 30], (1 - smooth(0.2, 0.55, k.d)) * (1 - smooth(S_C * 0.6, S_C + 1, s)));
  }
  return c;
}

function woundPixel(theta, v) {
  // v: -1..1 across the gap
  const x = Math.sin(theta), z = Math.cos(theta);
  const turns = v * 2.3 + theta / TAU + noise(x * 6, v * 3, z * 6) * 0.22;
  const ridge = Math.abs((((turns % 1) + 1) % 1) - 0.5) * 2; // 0 on a strand, 1 between
  let c = mix([154, 150, 138], [112, 105, 93], smooth(0.35, 1.0, ridge));
  const dirt = smooth(-0.15, 0.7, noise(x * 3, v * 1.5, z * 3) + noise(x * 9, v * 4, z * 9) * 0.4);
  c = mix(c, [108, 95, 79], dirt * 0.55);
  c = shade(c, 1 - smooth(0.7, 1.0, Math.abs(v)) * 0.2 + noise(x * 40, v * 9, z * 40) * 0.07);
  return c;
}

function loosePixel(u, v) {
  // u: along the string, v: round it
  const twist = Math.sin((u * 70 + v * 1.5) * TAU);
  let c = shade([138, 134, 125], 1 + twist * 0.03 + noise(u * 200, v * 6, 1) * 0.03);
  const dirt = smooth(-0.3, 0.75, noise(u * 9, v * 1.5, 5) + noise(u * 28, v * 3, 9) * 0.35);
  return mix(c, [108, 98, 84], dirt * 0.6);
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE);
  const put = (px, py, c) => {
    const i = (py * SIZE + px) * 4;
    img.data[i] = clamp(c[0], 0, 255);
    img.data[i + 1] = clamp(c[1], 0, 255);
    img.data[i + 2] = clamp(c[2], 0, 255);
    img.data[i + 3] = 255;
  };
  for (let py = 0; py < SIZE; py++) for (let px = 0; px < SIZE; px++) put(px, py, RED);
  for (const [F, top] of [[TOP, true], [BOT, false]]) {
    for (let py = F.y; py < F.y + F.h; py++) for (let px = F.x; px < F.x + F.w; px++) {
      const x = (px + 0.5 - F.cx) / F.k;
      const z = ((py + 0.5 - F.cy) / F.k) * (top ? 1 : -1);
      put(px, py, facePixel(x, z, top));
    }
  }
  for (let py = CHIP.y; py < CHIP.y + CHIP.h; py++) for (let px = CHIP.x; px < CHIP.x + CHIP.w; px++) {
    const a = (px - CHIP.x) / 6, b = (py - CHIP.y) / 6;
    put(px, py, mix(wood(a, b * 0.6, b), [130, 108, 87], 0.55));
  }
  for (const [R, top] of [[RIM_T, true], [RIM_B, false]]) {
    for (let py = R.y; py < R.y + R.h; py++) for (let px = 0; px < SIZE; px++) {
      const theta = ((px + 0.5) / SIZE) * TAU - Math.PI;
      const s = clamp((py + 0.5 - R.y - PAD) / (R.h - PAD * 2)) * S_END;
      put(px, py, rimPixel(theta, s, top));
    }
  }
  for (let py = WOUND.y; py < WOUND.y + WOUND.h; py++) for (let px = 0; px < SIZE; px++) {
    const theta = ((px + 0.5) / SIZE) * TAU - Math.PI;
    const v = clamp((py + 0.5 - WOUND.y - PAD) / (WOUND.h - PAD * 2)) * 2 - 1;
    put(px, py, woundPixel(theta, v));
  }
  for (let py = LOOSE.y; py < LOOSE.y + LOOSE.h; py++) for (let px = 0; px < SIZE; px++) {
    put(px, py, loosePixel(px / SIZE, (py - LOOSE.y - PAD) / (LOOSE.h - PAD * 2)));
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uv = (px, py) => [px / SIZE, 1 - py / SIZE];

function builder() {
  const pos = [], nor = [], tex = [];
  // corners: {p, n, t}. The winding is fixed so the face looks the way its normals do.
  function tri(a, b, c) {
    const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const want = a.n.clone().add(b.n).add(c.n);
    if (face.dot(want) < 0) [b, c] = [c, b];
    for (const q of [a, b, c]) {
      pos.push(q.p.x, q.p.y, q.p.z);
      nor.push(q.n.x, q.n.y, q.n.z);
      tex.push(q.t[0], q.t[1]);
    }
  }
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
    return g;
  };
  return { tri, geometry, pos };
}

const at = (r, y, th) => V(Math.sin(th) * r, y, Math.cos(th) * r);
// outward normal of a profile segment going from the face towards the gap
function segN(a, b) {
  const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy);
  return [-dy / l, dr / l];
}
const avgN = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };

function buildDisc(B, top) {
  const m = top ? 1 : -1;
  const F = top ? TOP : BOT, R = top ? RIM_T : RIM_B;
  const nAB = segN(PA, PB), nBC = segN(PB, PC), nCD = segN(PC, PD), nDH = segN(PD, PH);
  // weighted so the face stays nearly flat and the rounding sits at the outer edge
  const N = { a: avgN([0, 1], nAB), b: avgN(nAB, avgN(nAB, nBC)), c: avgN(nBC, nCD), d: avgN(nCD, avgN(nCD, nDH)), e: nDH, h: nDH };
  const norm = (n, th) => V(Math.sin(th) * n[0], n[1] * m, Math.cos(th) * n[0]);
  const faceV = (P, n, th) => {
    const p = at(P[0], P[1] * m, th);
    return { p, n: norm(n, th), t: uv(F.cx + p.x * F.k, F.cy + p.z * F.k * m) };
  };
  const rimV = (P, s, n, th) => ({
    p: at(P[0], P[1] * m, th), n: norm(n, th),
    t: uv(((th + Math.PI) / TAU) * SIZE, R.y + PAD + (s / S_END) * (R.h - PAD * 2)),
  });

  const thA = (j) => (j + 0.5) * 36 * DEG;
  const thB = (i) => (i + 0.5) * 18 * DEG;
  // flat middle, no centre point
  for (let j = 1; j < 9; j++) {
    B.tri(faceV(PA, N.a, thA(0)), faceV(PA, N.a, thA(j)), faceV(PA, N.a, thA(j + 1)));
  }
  // face: 10 corners in the middle, 20 at the edge
  for (let j = 0; j < 10; j++) {
    const i = 2 * j;
    const a0 = faceV(PA, N.a, thA(j)), a1 = faceV(PA, N.a, thA(j + 1));
    const b0 = faceV(PB, N.b, thB(i)), b1 = faceV(PB, N.b, thB(i + 1)), b2 = faceV(PB, N.b, thB(i + 2));
    B.tri(a0, b0, b1);
    B.tri(a0, b1, b2);
    B.tri(a0, b2, a1);
  }
  for (let i = 0; i < 20; i++) {
    const t0 = thB(i), t1 = thB(i + 1);
    const b0 = rimV(PB, 0, N.b, t0), b1 = rimV(PB, 0, N.b, t1);
    const c0 = rimV(PC, S_C, N.c, t0), c1 = rimV(PC, S_C, N.c, t1);
    const d0 = rimV(PD, S_D, N.d, t0), d1 = rimV(PD, S_D, N.d, t1);
    const e0 = rimV(PD, S_D, N.e, t0), e1 = rimV(PD, S_D, N.e, t1); // lip, on the flat inner face
    const h0 = rimV(PH, S_END, N.h, t0), h1 = rimV(PH, S_END, N.h, t1);
    const chipped = top && Math.abs(Math.atan2(Math.sin((t0 + t1) / 2 - CHIP_AT), Math.cos((t0 + t1) / 2 - CHIP_AT))) < 8 * DEG;
    if (!chipped) {
      B.tri(b0, b1, c1); B.tri(b0, c1, c0);
      B.tri(c0, c1, d1); B.tri(c0, d1, d0);
    } else {
      const lerpV = (u, v, f) => ({
        p: u.p.clone().lerp(v.p, f), n: u.n.clone().lerp(v.n, f).normalize(),
        t: [u.t[0] + (v.t[0] - u.t[0]) * f, u.t[1] + (v.t[1] - u.t[1]) * f],
      });
      const pa = lerpV(c0, c1, 0.07), pb = lerpV(c0, c1, 0.93);
      const q = lerpV(lerpV(b0, b1, 0.56), lerpV(c0, c1, 0.56), 0.22);
      const rr = lerpV(lerpV(c0, c1, 0.4), lerpV(d0, d1, 0.4), 0.55);
      // bottom of the bite, inside the wood
      const mid = c0.p.clone().lerp(c1.p, 0.45);
      const th = Math.atan2(mid.x, mid.z), rad = Math.hypot(mid.x, mid.z) - 3.6;
      const sp = at(rad, mid.y - 1.5, th);
      B.tri(b0, pa, c0); B.tri(b0, q, pa); B.tri(b0, b1, q); B.tri(b1, pb, q); B.tri(b1, c1, pb);
      B.tri(d0, c0, pa); B.tri(d0, pa, rr); B.tri(d0, rr, d1); B.tri(d1, rr, pb); B.tri(d1, pb, c1);
      const hint = at(1, 0.6, th).normalize();
      const corners = [pa, q, pb, rr];
      const spots = [[6, 20], [30, 4], [58, 22], [34, 56]];
      for (let k = 0; k < 4; k++) {
        const u = corners[k], v = corners[(k + 1) % 4];
        let n = u.p.clone().sub(sp).cross(v.p.clone().sub(sp)).normalize();
        if (n.dot(hint) < 0) n.negate();
        const f = (p, s) => ({ p, n, t: uv(CHIP.x + s[0], CHIP.y + s[1]) });
        B.tri(f(u.p, spots[k]), f(v.p, spots[(k + 1) % 4]), f(sp, [32, 32]));
      }
    }
    B.tri(e0, e1, h1); B.tri(e0, h1, h0);
  }
}

function buildWound(B) {
  for (let i = 0; i < 20; i++) {
    const t0 = (i + 0.5) * 18 * DEG, t1 = (i + 1.5) * 18 * DEG;
    const v = (th, s) => ({
      p: at(PH[0], PH[1] * s, th), n: V(Math.sin(th), 0, Math.cos(th)),
      t: uv(((th + Math.PI) / TAU) * SIZE, WOUND.y + PAD + ((1 - s) / 2) * (WOUND.h - PAD * 2)),
    });
    B.tri(v(t0, 1), v(t1, 1), v(t1, -1));
    B.tri(v(t0, 1), v(t1, -1), v(t0, -1));
  }
}

// The string has a triangular section. Where it lies on the ground it has no underside.
function buildString(B, pts, radius, grounded) {
  const dist = [0];
  for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = dist[dist.length - 1];
  const rings = pts.map((p, i) => {
    const before = pts[Math.max(0, i - 1)], after = pts[Math.min(pts.length - 1, i + 1)];
    const t = after.clone().sub(before).normalize();
    let up = V(0, 1, 0).addScaledVector(t, -t.y);
    if (up.length() < 0.35) up = V(p.x, 0, p.z).normalize().addScaledVector(t, -V(p.x, 0, p.z).normalize().dot(t));
    up.normalize();
    const side = t.clone().cross(up).normalize();
    // [up, side] offsets: edge, ridge, other edge, edge again
    return [[-0.85, -1.15], [1, 0], [-0.85, 1.15], [-0.85, -1.15]].map(([u, w], k) => {
      const off = up.clone().multiplyScalar(u).addScaledVector(side, w);
      return {
        p: p.clone().addScaledVector(off, radius),
        n: up.clone().multiplyScalar(u > 0 ? 1 : 0.25).addScaledVector(side, w * 0.7).normalize(),
        t: uv((dist[i] / total) * SIZE, LOOSE.y + PAD + (k / 3) * (LOOSE.h - PAD * 2)),
      };
    });
  });
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < (i >= grounded ? 2 : 3); k++) {
      const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k];
      B.tri(a, b, c);
      B.tri(a, c, d);
    }
  }
}

function buildKnot(B, c, r) {
  const axes = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];
  for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
    const dirs = [axes[0].clone().multiplyScalar(sx), axes[1].clone().multiplyScalar(sy), axes[2].clone().multiplyScalar(sz)];
    const q = dirs.map((n, i) => ({
      p: c.clone().addScaledVector(n, i === 1 ? r * 0.8 : r * 1.15), n,
      t: uv(200 + i * 9 + (i === 2 ? 3 : 0), LOOSE.y + PAD + (i === 1 ? 14 : 4)),
    }));
    B.tri(q[0], q[1], q[2]);
  }
}

export default function make() {
  const body = builder();
  buildDisc(body, true);
  buildDisc(body, false);
  buildWound(body);
  const bodyGeo = body.geometry();

  // Tip it towards the front until the cone of the lower face lies flat on the ground.
  const tilt = Math.atan((PA[1] - PB[1]) / (PB[0] * Math.cos(9 * DEG) - PA[0] * Math.cos(18 * DEG)));
  const M = new THREE.Matrix4().makeRotationX(tilt);
  bodyGeo.applyMatrix4(M);
  bodyGeo.computeBoundingBox();
  const lift = -bodyGeo.boundingBox.min.y;
  bodyGeo.translate(0, lift, 0);

  // The loose end: out of the gap, over the lower lip, one soft curl and a finger loop.
  const phi = 58 * DEG;
  const local = (r, y) => at(r, y, phi).applyMatrix4(M).add(V(0, lift, 0));
  const R = 0.8, floor = R * 0.85;
  const g = (x, z, h = floor) => V(x, h, z);
  const drape = [local(23.4, -0.6), local(28.3, -1.6), local(30.2, -3.8), local(31.4, -8.8)];
  const spline = (p) => new THREE.CatmullRomCurve3(p, false, "centripetal");
  const landing = local(33.4, -12).setY(3.0);
  const curl = spline(
    [landing, g(36.5, 21.6), g(44, 25.5), g(49.5, 34), g(48.8, 44), g(42, 51), g(33, 53.3), g(25, 50.5)]
  ).getSpacedPoints(14);
  const loop = spline(
    [g(25, 50.5), g(19.5, 56.8), g(11, 59.3), g(3.8, 55), g(2.8, 47), g(9, 41.8), g(18, 43.5), g(25, 50.5, floor + 1.3)]
  ).getSpacedPoints(15);
  const tail = g(28.4, 55);
  const cord = builder();
  buildString(cord, [...drape, ...curl, ...loop.slice(1), tail], R, drape.length);
  buildKnot(cord, g(25, 50.5, 1.3), 1.4);
  const cordGeo = cord.geometry();

  // origin under the middle of the whole thing
  const box = new THREE.Box3();
  for (const geo of [bodyGeo, cordGeo]) { geo.computeBoundingBox(); box.union(geo.boundingBox); }
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;

  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.58, metalness: 0 });
  const group = new THREE.Group();
  group.name = "yo-yo";
  for (const [geo, name] of [[bodyGeo, "body"], [cordGeo, "string"]]) {
    geo.translate(-cx, 0, -cz);
    geo.scale(0.001, 0.001, 0.001);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
