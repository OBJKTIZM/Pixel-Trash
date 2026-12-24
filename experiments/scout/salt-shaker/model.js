import * as THREE from "three";

const S = 512;
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;

// ---------- glass profile (eight flat sides) ----------
// [height, corner radius]
const GLASS = [[0, 0.0222], [0.0032, 0.0240], [0.0615, 0.0183], [0.0665, 0.0161], [0.0740, 0.0157]];
// cap profile (twelve sides): ledge, edge, skirt top, shoulder, dome
const CAP = [[0.0712, 0.0148], [0.0708, 0.0187], [0.0828, 0.0182], [0.0886, 0.0166], [0.0929, 0.0113]];
const CAP_TOP = 0.095;

// atlas regions in pixels: x, y, w, h
const R_GLASS = [0, 0, 512, 240];
const R_SKIRT = [0, 244, 512, 80];
const R_DOME = [0, 328, 160, 160];
const R_SALTTOP = [164, 328, 128, 128];
const R_BASE = [296, 328, 100, 100];
const R_CHIP = [404, 328, 96, 96];
const R_SALT = [164, 460, 348, 52];

const uvPx = (x, y) => [x / S, 1 - y / S];
const polar = (r, th, y) => new THREE.Vector3(r * Math.sin(th), y, r * Math.cos(th));

// distance along the glass profile, for the texture's height
const GLEN = [0];
for (let i = 1; i < GLASS.length; i++) {
  GLEN.push(GLEN[i - 1] + Math.hypot(GLASS[i][0] - GLASS[i - 1][0], GLASS[i][1] - GLASS[i - 1][1]));
}
function glassAt(y) {
  for (let i = 1; i < GLASS.length; i++) {
    const [y0, r0] = GLASS[i - 1], [y1, r1] = GLASS[i];
    if (y <= y1 || i === GLASS.length - 1) {
      const t = (y - y0) / (y1 - y0);
      return { r: r0 + (r1 - r0) * t, len: GLEN[i - 1] + (GLEN[i] - GLEN[i - 1]) * t };
    }
  }
}
// canvas row of a glass height
const gy = (y) => R_GLASS[1] + R_GLASS[3] * (1 - glassAt(y).len / GLEN[GLEN.length - 1]);

// ---------- paint ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function valueNoise(seed) {
  const r = rng(seed), N = 64, g = new Float32Array(N * N);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x, y) => g[(((y % N) + N) % N) * N + (((x % N) + N) % N)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const slow = valueNoise(7), mid = valueNoise(19), fine = valueNoise(31), grain = rng(5);

  // fill a region pixel by pixel; fn returns [r,g,b,alpha 0..1]
  const fill = ([x0, y0, w, h], fn) => {
    for (let y = y0 - 2; y < y0 + h + 2; y++) {
      for (let x = x0 - 2; x < x0 + w + 2; x++) {
        if (x < 0 || y < 0 || x >= S || y >= S) continue;
        const c = fn(clamp(x - x0, 0, w - 1) + 0.5, clamp(y - y0, 0, h - 1) + 0.5);
        const g = (grain() - 0.5) * 9 + (fine(x / 2.2, y / 2.2) - 0.5) * 8;
        const i = (y * S + x) * 4;
        d[i] = c[0] + g; d[i + 1] = c[1] + g; d[i + 2] = c[2] + g;
        d[i + 3] = clamp(c[3] === undefined ? 1 : c[3]) * 255;
      }
    }
  };
  const ragged = (x, y) => (mid(x / 11, y / 11) - 0.5) * 1.3 + (fine(x / 3.5, y / 3.5) - 0.5) * 0.7;

  // ----- glass walls -----
  const stainY = gy(0.0485);
  fill(R_GLASS, (x, y) => {
    const haze = slow(x / 46, y / 46), cloud = mid(x / 17, y / 23);
    let col = mix([168, 180, 170], [190, 196, 184], haze);
    let a = 0.20 + (haze - 0.5) * 0.14 + (cloud - 0.5) * 0.06;
    const face = (x % 64) / 64;
    const fid = Math.floor(x / 64);
    // each flat catches the light a little differently
    const tone = [0, 0.03, -0.02, 0.035, -0.025, 0.02, -0.035, 0.015][fid % 8];
    col = col.map((v) => v * (1 + tone));
    // thick glass along the eight folds: a soft light and dark edge
    const e = Math.min(face, 1 - face) * 64;
    const fold = 1 - smooth(0, 7, e);
    col = mix(col, face < 0.5 ? [226, 232, 222] : [106, 122, 112], fold * 0.8);
    a += fold * 0.26;
    // thick foot
    const foot = smooth(gy(0.0095) - 4, gy(0.0065) + 4, y);
    col = mix(col, [128, 146, 132], foot * 0.8);
    a += foot * 0.27;
    const footLight = Math.exp(-(((y - gy(0.0082)) / 3) ** 2));
    col = mix(col, [218, 224, 212], footLight * 0.7); a += footLight * 0.15;
    // shoulder and screw neck
    const sh = Math.exp(-(((y - gy(0.0630)) / 4) ** 2));
    col = mix(col, [224, 230, 220], sh * 0.75); a += sh * 0.2;
    const neck = 1 - smooth(gy(0.0665) - 3, gy(0.0665) + 3, y);
    a += neck * 0.14;
    const thread = neck * Math.sin((y + x * 0.07) * 0.85);
    col = mix(col, thread > 0 ? [224, 228, 216] : [104, 118, 106], Math.abs(thread) * 0.55);
    // dust settled low and on the shoulder
    const dust = smooth(0.35, 0.8, mid(x / 26, y / 19)) *
      (smooth(gy(0.028), gy(0.004), y) * 0.9 + Math.exp(-(((y - gy(0.061)) / 14) ** 2)) * 0.8);
    col = mix(col, [158, 148, 122], dust * 0.55); a += dust * 0.16;
    // one ragged old level line with a faint wash below
    const lift = (slow(x / 70, 3.3) - 0.5) * 12 + (mid(x / 7, 9.1) - 0.5) * 3 + (fine(x / 3, 2) - 0.5) * 2.5;
    const dy = y - (stainY + lift);
    const strength = smooth(0.1, 0.85, mid(x / 33, 40)) * 0.75 + 0.2;
    const line = Math.exp(-((dy / (dy < 0 ? 2 : 6 + slow(x / 19, 7) * 9)) ** 2)) * strength;
    const wash = dy > 0 ? Math.exp(-dy / 30) * 0.4 * (0.6 + mid(x / 8, y / 30) * 0.8) : 0;
    const st = clamp(line * 0.75 + wash);
    col = mix(col, [146, 132, 98], clamp(st * 0.85));
    a += st * 0.2;
    return [...col, a];
  });

  // ----- salt cake, sides -----
  fill(R_SALT, (x, y) => {
    const haze = slow(x / 30, y / 24), lump = mid(x / 9, y / 8), k = fine(x / 3, y / 3);
    let col = mix([144, 144, 136], [184, 182, 171], haze);
    col = col.map((v) => v + (lump - 0.5) * 34 + (k - 0.5) * 16);
    // damp settled layer at the bottom, pale loose crust at the top
    col = mix(col, [128, 123, 105], smooth(30, 52, y + ragged(x, y) * 14) * 0.65);
    col = mix(col, [196, 194, 182], smooth(18, 2, y + ragged(x, y) * 14) * 0.75);
    // the cake's strata, soft and broken
    const band = Math.exp(-(((y - 24 - (slow(x / 25, 8) - 0.5) * 16) / 2.5) ** 2));
    col = mix(col, [134, 127, 106], band * 0.5 * smooth(0.3, 0.7, mid(x / 20, 2)));
    const face = (x % (R_SALT[2] / 8)) / (R_SALT[2] / 8);
    col = col.map((v) => v * (0.93 + 0.1 * Math.sin(face * Math.PI)));
    return col;
  });
  // salt top
  fill(R_SALTTOP, (x, y) => {
    const haze = slow(x / 26, y / 26), lump = mid(x / 10, y / 10), lit = mid((x - 3) / 10, (y - 3) / 10);
    let col = mix([164, 162, 151], [198, 196, 184], haze);
    col = col.map((v) => v + (lit - lump) * 80 + (fine(x / 3, y / 3) - 0.5) * 22);
    const rim = smooth(0.55, 1.0, Math.hypot(x - 64, y - 64) / 64);
    return mix(col, [140, 134, 114], rim * 0.55);
  });

  // ----- thick glass base -----
  fill(R_BASE, (x, y) => {
    const r = Math.hypot(x - 50, y - 50) / 50;
    const col = mix([128, 148, 136], [182, 192, 178], slow(x / 20, y / 20));
    const ring = Math.exp(-(((r - 0.72) / 0.08) ** 2));
    return [...mix(col, [214, 220, 206], ring * 0.7), 0.34 + ring * 0.2 + smooth(0.8, 1, r) * 0.2];
  });

  // ----- chip: broken glass, shell ridges, a pale thick edge -----
  fill(R_CHIP, (x, y) => {
    // distance out from the middle toward the five-sided edge
    const dx = x - 48, dy = y - 48;
    const ang = ((Math.atan2(dx, dy) / RAD + 360) % 72) - 36;
    const out = (Math.hypot(dx, dy) * Math.cos(ang * RAD)) / (46 * Math.cos(36 * RAD));
    const wave = Math.sin(Math.hypot(x - 40, y - 92) * 0.3 + (slow(x / 14, y / 14) - 0.5) * 5);
    let col = mix([112, 134, 120], [186, 200, 188], clamp(0.5 + wave * 0.6));
    const edge = smooth(0.6, 0.9, out + (mid(x / 9, y / 9) - 0.5) * 0.25);
    col = mix(col, [240, 243, 234], edge);
    return [...col, 0.78 + edge * 0.18];
  });

  // ----- cap skirt -----
  const SL = [0]; // ledge, edge, skirt top, shoulder
  for (let i = 1; i < 4; i++) SL.push(SL[i - 1] + Math.hypot(CAP[i][0] - CAP[i - 1][0], CAP[i][1] - CAP[i - 1][1]));
  const H = R_SKIRT[3];
  const edgeRow = H * (1 - SL[1] / SL[3]); // row of the cap's lower edge
  const metal = (x, y) => mix([124, 124, 116], [152, 150, 139], slow(x / 34 + 9, y / 30)).map((v) => v + (mid(x / 13, y / 13) - 0.5) * 10);
  const theta = (x) => (x / 512) * 360 + 180; // degrees from the front
  const near = (x, at, w) => { const t = ((theta(x) - at + 540) % 360) - 180; return Math.exp(-((t / w) ** 2)); };
  fill(R_SKIRT, (x, y) => {
    let col = metal(x, y);
    const up = edgeRow - y; // pixels above the lower edge
    // rolled edge and the pressed groove above it
    col = mix(col, [190, 188, 174], Math.exp(-(((up - 7) / 2.6) ** 2)) * 0.8);
    col = mix(col, [72, 70, 62], Math.exp(-(((up - 13) / 2.4) ** 2)) * 0.75);
    col = mix(col, [176, 175, 163], Math.exp(-(((up - 17) / 2.2) ** 2)) * 0.6);
    // soft sheen where the skirt turns into the dome
    col = mix(col, [180, 180, 169], Math.exp(-(((y - 6) / 6) ** 2)) * 0.45);
    // the dent: dark hollow, one lit side
    const dz = Math.exp(-(((y - 18) / 17) ** 2));
    col = mix(col, [76, 75, 68], near(x, 82, 15) * dz * 0.6);
    col = mix(col, [196, 195, 182], near(x, 110, 8) * dz * 0.6);
    // corrosion: one ragged band up from the edge
    const reach = 11 + slow(x / 29, 1.7) * 26 + near(x, -35, 40) * 9 + near(x, 120, 30) * 8;
    const rise = up + (mid(x / 15, y / 12) - 0.5) * 14 + (fine(x / 5, y / 5) - 0.5) * 9;
    const cor = smooth(reach + 9, reach - 10, rise);
    let cc = mix([106, 80, 52], [82, 108, 82], smooth(0.38, 0.62, mid(x / 27 + 4, y / 19)));
    cc = mix(cc, [124, 108, 74], smooth(0.5, 0.85, slow(x / 9, y / 9 + 20)) * 0.45);
    cc = mix(cc, [72, 60, 42], smooth(0.5, 0.95, fine(x / 4, y / 4)) * 0.5 + smooth(9, -2, up) * 0.35);
    col = mix(col, cc, cor * 0.92);
    col = mix(col, [128, 118, 84], smooth(reach + 22, reach - 4, rise) * 0.4 * (1 - cor));
    // white salt crust over the edge, thick on two sides
    const amount = clamp(near(x, -30, 36) + near(x, 25, 14) * 0.5 + near(x, 135, 34) + near(x, -150, 25) * 0.6);
    const top = -2 + amount * 19 + (slow(x / 16, 12) - 0.5) * 10;
    const cr = smooth(top + 6, top - 5, up + ragged(x + 70, y + 20) * 11) * smooth(0.04, 0.3, amount);
    const salt = mix([196, 193, 178], [234, 231, 218], mid(x / 6, y / 5));
    col = mix(col, salt, cr * 0.96);
    return col;
  });

  // ----- cap dome with its holes -----
  const holes = [[0, 0]];
  for (let i = 0; i < 6; i++) holes.push([0.0043, i * 60 + 15]);
  for (let i = 0; i < 11; i++) holes.push([0.0084, i * (360 / 11)]);
  const Rsh = CAP[3][1], K = 78 / Rsh;
  const hp = holes.map(([r, a]) => [80 + r * K * Math.sin(a * RAD), 80 + r * K * Math.cos(a * RAD)]);
  fill(R_DOME, (x, y) => {
    let col = metal(x + 200, y + 70);
    const r = Math.hypot(x - 80, y - 80) / 78;
    col = mix(col, [182, 182, 170], Math.exp(-(((r - 0.66) / 0.06) ** 2)) * 0.6);
    col = mix(col, [94, 93, 85], Math.exp(-(((r - 0.76) / 0.045) ** 2)) * 0.55);
    col = mix(col, [180, 180, 169], smooth(0.9, 1.0, r) * 0.45);
    // dent shading, seen from above (front is down)
    const dent = (a, rad, w) => Math.exp(-((Math.hypot(x - 80 - Math.sin(a * RAD) * rad, y - 80 - Math.cos(a * RAD) * rad) / w) ** 2));
    col = mix(col, [80, 79, 71], dent(85, 63, 18) * 0.65);
    col = mix(col, [198, 197, 184], dent(108, 56, 9) * 0.55);
    for (const [hx, hy] of hp) {
      const lip = Math.hypot(x - hx - 0.9, y - hy - 1.2);
      col = mix(col, [200, 198, 184], smooth(6.4, 4.6, lip) * 0.85);
      const h = Math.hypot(x - hx, y - hy);
      col = mix(col, [38, 34, 28], smooth(4.6, 3.0, h));
    }
    return col;
  });

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- mesh helpers ----------
class Tris {
  constructor() { this.p = []; this.t = []; }
  tri(a, b, c, ua, ub, uc) {
    this.p.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    this.t.push(...ua, ...ub, ...uc);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.computeVertexNormals(); // unshared corners: flat
    return g;
  }
}
// smooth shading across the rounds: each corner's faces weighted by their angle there
// (the group keeps a hard fold between the flat ledge and the walls)
function softNormals(g, groups) {
  const p = g.attributes.position, n = g.attributes.normal;
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  const sum = new Map(), keys = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (let f = 0; f < p.count; f += 3) {
    v.forEach((q, i) => q.fromBufferAttribute(p, f + i));
    const face = new THREE.Vector3().fromBufferAttribute(n, f);
    for (let i = 0; i < 3; i++) {
      e1.subVectors(v[(i + 1) % 3], v[i]); e2.subVectors(v[(i + 2) % 3], v[i]);
      const key = groups[f / 3] + ":" + v[i].toArray().map((c) => Math.round(c * 1e6)).join(",");
      keys.push(key);
      if (!sum.has(key)) sum.set(key, new THREE.Vector3());
      sum.get(key).addScaledVector(face, e1.angleTo(e2));
    }
  }
  keys.forEach((key, i) => {
    const s = sum.get(key).clone().normalize();
    n.setXYZ(i, s.x, s.y, s.z);
  });
  return g;
}

// ---------- glass body ----------
function glassGeometry() {
  const out = new Tris();
  const corner = (k) => (202.5 + 45 * k) * RAD;
  const V = (k, i) => polar(GLASS[i][1], corner(k), GLASS[i][0]);
  // texture place of a point lying on flat k
  const uv = (k, p) => {
    const th = corner(k) + 22.5 * RAD;
    const tangent = p.x * Math.cos(th) - p.z * Math.sin(th);
    const half = glassAt(p.y).r * Math.sin(22.5 * RAD);
    const f = clamp(0.5 + tangent / (2 * half));
    return uvPx(R_GLASS[0] + (k + 0.004 + f * 0.992) * 64, gy(p.y));
  };
  const poly = (k, pts, order) => {
    for (const [a, b, c] of order) out.tri(pts[a], pts[b], pts[c], uv(k, pts[a]), uv(k, pts[b]), uv(k, pts[c]));
  };

  // the chip, taken out of the front left corner at the foot
  const CK = 3; // corner index, 22.5 degrees left of the front
  const along = (a, b, dist) => a.clone().lerp(b, dist / a.distanceTo(b));
  const Plb = along(V(CK, 0), V(CK - 1, 0), 0.0082);
  const Prb = along(V(CK, 0), V(CK + 1, 0), 0.0068);
  const Pl = along(V(CK, 1), V(CK - 1, 1), 0.0112);
  const Pr = along(V(CK, 1), V(CK + 1, 1), 0.0084);
  const Pu = along(V(CK, 1), V(CK, 2), 0.0128);
  const C = polar(0.0194, corner(CK), 0.0042);

  for (let k = 0; k < 8; k++) {
    for (let i = 0; i < GLASS.length - 1; i++) {
      const b0 = V(k, i), b1 = V(k + 1, i), t1 = V(k + 1, i + 1), t0 = V(k, i + 1);
      const rightOfChip = k === CK, leftOfChip = k === CK - 1;
      if (leftOfChip && i === 0) poly(k, [b0, Plb, Pl, t0], [[0, 1, 2], [0, 2, 3]]);
      else if (rightOfChip && i === 0) poly(k, [Prb, b1, t1, Pr], [[0, 1, 2], [0, 2, 3]]);
      else if (leftOfChip && i === 1) poly(k, [b0, Pl, Pu, t1, t0], [[0, 1, 2], [0, 2, 4], [4, 2, 3]]);
      else if (rightOfChip && i === 1) poly(k, [Pr, b1, t1, t0, Pu], [[0, 1, 4], [4, 1, 2], [4, 2, 3]]);
      else poly(k, [b0, b1, t1, t0], [[0, 1, 2], [0, 2, 3]]);
    }
  }

  // chip faces: the middle of the picture at the hollow, its pale edge round the break
  const ring = [Plb, Prb, Pr, Pu, Pl];
  const ruv = (i) => {
    const t = (i % 5) * 72 * RAD;
    return uvPx(R_CHIP[0] + 48 + 46 * Math.sin(t), R_CHIP[1] + 48 + 46 * Math.cos(t));
  };
  const cuv = uvPx(R_CHIP[0] + 48, R_CHIP[1] + 48);
  for (let i = 0; i < ring.length; i++) out.tri(C, ring[i], ring[(i + 1) % 5], cuv, ruv(i), ruv(i + 1));

  // the face it stands on
  const base = [];
  for (let k = 0; k < 8; k++) {
    if (k === CK) base.push(Plb, Prb);
    else base.push(V(k, 0));
  }
  const buv = (p) => uvPx(R_BASE[0] + 50 + (p.x / GLASS[0][1]) * 49, R_BASE[1] + 50 + (p.z / GLASS[0][1]) * 49);
  // fan from a corner opposite the chip, facing down
  const start = base.indexOf(Plb) + 5;
  const at = (i) => base[(start + i) % base.length];
  for (let i = 1; i < base.length - 1; i++) out.tri(at(0), at(i + 1), at(i), buv(at(0)), buv(at(i + 1)), buv(at(i)));

  return out.geometry();
}

// ---------- the salt cake ----------
function saltGeometry() {
  const out = new Tris();
  const low = 0.0088, inset = 0.0021;
  const tops = [0.0318, 0.0296, 0.0262, 0.0280, 0.0300, 0.0352, 0.0366, 0.0324];
  const corner = (k) => (202.5 + 45 * k) * RAD;
  // the corner behind the chip is drawn further in, so the break never cuts the cake
  const bot = (k) => polar(glassAt(low).r - inset - (k % 8 === 3 ? 0.0015 : 0), corner(k), low);
  const top = (k) => polar(glassAt(tops[k % 8]).r - inset, corner(k), tops[k % 8]);
  const hMax = 0.0362;
  for (let k = 0; k < 8; k++) {
    const x0 = R_SALT[0] + (k * R_SALT[2]) / 8, x1 = x0 + R_SALT[2] / 8;
    const row = (p) => R_SALT[1] + R_SALT[3] * clamp((hMax - p.y) / (hMax - low));
    // the pale crust follows each corner's own level
    const b0 = bot(k), b1 = bot(k + 1), t0 = top(k), t1 = top(k + 1);
    const u = (x, p) => uvPx(x, row(p));
    const ut0 = uvPx(x0, R_SALT[1] + 3), ut1 = uvPx(x1, R_SALT[1] + 3);
    out.tri(b0, b1, t1, u(x0, b0), u(x1, b1), ut1);
    out.tri(b0, t1, t0, u(x0, b0), ut1, ut0);
  }
  const mid = new THREE.Vector3(0.0022, 0.0352, -0.0012);
  // the broken edge of the crust, drawn in from the wall
  const lip = (k) => {
    const j = k % 8;
    const p = polar(glassAt(tops[j]).r - inset - [0.0042, 0.0028, 0.0050, 0.0030, 0.0046, 0.0026, 0.0040, 0.0054][j],
      corner(j) + [0.1, -0.12, 0.05, 0.14, -0.08, 0.1, -0.14, 0.02][j], tops[j]);
    p.y += [0.0022, 0.0016, 0.0030, 0.0012, 0.0026, 0.0010, 0.0014, 0.0028][j];
    return p;
  };
  const tuv = (p) => uvPx(R_SALTTOP[0] + 64 + p.x * 3000, R_SALTTOP[1] + 64 + p.z * 3000);
  for (let k = 0; k < 8; k++) {
    const a = top(k), b = top(k + 1), c = lip(k + 1), e = lip(k);
    out.tri(a, b, c, tuv(a), tuv(b), tuv(c));
    out.tri(a, c, e, tuv(a), tuv(c), tuv(e));
    out.tri(mid, e, c, tuv(mid), tuv(e), tuv(c));
  }
  const buv = tuv;
  for (let k = 1; k < 7; k++) out.tri(bot(0), bot(k + 1), bot(k), buv(bot(0)), buv(bot(k + 1)), buv(bot(k)));
  return out.geometry();
}

// ---------- the screw cap ----------
function capGeometry() {
  const out = new Tris();
  const N = 12;
  const th = (i) => (180 + 30 * i) * RAD;
  const rest = (i, j) => polar(CAP[j][1], th(i), CAP[j][0]);
  // the knock: push a few corners in, on the right side
  const V = (i, j) => {
    const p = rest(i, j);
    const deg = ((180 + 30 * i) % 360 + 360) % 360;
    const push = (dr, dy) => {
      const r = Math.hypot(p.x, p.z);
      p.x *= (r - dr) / r; p.z *= (r - dr) / r; p.y -= dy;
    };
    if (deg === 90) {
      if (j === 2) push(0.0052, 0.0006);
      if (j === 3) push(0.0050, 0.0026);
      if (j === 4) push(0.0016, 0.0019);
    }
    if (deg === 60) { if (j === 2) push(0.0016, 0); if (j === 3) push(0.0020, 0.0011); }
    if (deg === 120) { if (j === 2) push(0.0009, 0); if (j === 3) push(0.0010, 0.0006); }
    return p;
  };

  const SL = [0];
  for (let j = 1; j < 4; j++) SL.push(SL[j - 1] + Math.hypot(CAP[j][0] - CAP[j - 1][0], CAP[j][1] - CAP[j - 1][1]));
  const suv = (i, j) => uvPx(R_SKIRT[0] + (i / N) * R_SKIRT[2], R_SKIRT[1] + R_SKIRT[3] * (1 - SL[j] / SL[3]));
  const K = 78 / CAP[3][1];
  const duv = (p) => uvPx(R_DOME[0] + 80 + p.x * K, R_DOME[1] + 80 + p.z * K);

  const groups = [];
  for (let i = 0; i < N; i++) {
    groups.push("ledge", "ledge");
    for (let k = 0; k < 7; k++) groups.push("wall");
    for (let j = 0; j < CAP.length - 1; j++) {
      const planar = j === 3;
      const u = (a, b) => (planar ? duv(rest(a, b)) : suv(a, b));
      out.tri(V(i, j), V(i + 1, j), V(i + 1, j + 1), u(i, j), u(i + 1, j), u(i + 1, j + 1));
      out.tri(V(i, j), V(i + 1, j + 1), V(i, j + 1), u(i, j), u(i + 1, j + 1), u(i, j + 1));
    }
    const apex = new THREE.Vector3(0, CAP_TOP, 0);
    const L = CAP.length - 1;
    out.tri(V(i, L), V(i + 1, L), apex, duv(rest(i, L)), duv(rest(i + 1, L)), duv(apex));
  }
  return softNormals(out.geometry(), groups);
}

export default function make() {
  const map = paint();
  const glassMat = new THREE.MeshStandardMaterial({
    map, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.22, metalness: 0,
  });
  const saltMat = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
  const capMat = new THREE.MeshStandardMaterial({ map, roughness: 0.56, metalness: 0.42, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "salt shaker";
  const salt = new THREE.Mesh(saltGeometry(), saltMat);
  salt.name = "salt cake";
  const glass = new THREE.Mesh(glassGeometry(), glassMat);
  glass.name = "glass body";
  const cap = new THREE.Mesh(capGeometry(), capMat);
  cap.name = "cap";
  group.add(salt, cap, glass);
  return group;
}
