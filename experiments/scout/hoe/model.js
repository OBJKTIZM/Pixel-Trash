import * as THREE from "three";

// Garden hoe, 1.5 m, resting on its blade's edge and the end of its handle.
// Tool frame: s runs along the handle axis (blade at s = 0, grip end at +s),
// v is up across the axis, w is across the blade.

const TEX = 512;
const BLADE_T = 0.005;
const V_EDGE = -0.165;                 // cutting edge, below the handle axis
const BLADE_H = 0.130;
const R = 0.016;                       // handle radius
const YAW = 35; // degrees the handle is swung from X towards Z
const S_FER0 = 0.034, S_FER1 = 0.135;  // socket ferrule
const S_SPLIT = 1.313, S_END = 1.433;  // split root, grip end
const BAND0 = 1.165, BAND1 = 1.255;    // painted band

// Blade outline (w, height above the edge). One lower corner is broken away.
const BLADE = [
  [-0.080, 0.049], [-0.063, 0.024], [-0.043, 0.020], [-0.028, 0.000], [0.080, 0.000],
  [0.080, 0.098], [0.076, 0.115], [0.066, 0.126], [0.050, 0.130],
  [-0.050, 0.130], [-0.066, 0.126], [-0.076, 0.115], [-0.080, 0.098],
];
const BROKEN = [0, 1, 2];              // outline segments that are the break

// Gooseneck centre line (s, v, radius): out past the blade, down, back into it.
const NECK = [
  [S_FER0, 0.000, 0.0088], [0.006, 0.0065, 0.0088], [-0.026, 0.0065, 0.0088], [-0.050, -0.007, 0.0088],
  [-0.062, -0.030, 0.0088], [-0.056, -0.053, 0.0088], [-0.040, -0.069, 0.0092], [-0.022, -0.074, 0.0100],
  [-BLADE_T / 2, -0.074, 0.0140],
];

/* ---------- texture ---------- */

function hash(x, y, k) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, k = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, k), b = hash(xi + 1, yi, k), c = hash(xi, yi + 1, k), d = hash(xi + 1, yi + 1, k);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, k = 0) =>
  noise(x, y, k) * 0.55 + noise(x * 2.3, y * 2.3, k + 1) * 0.3 + noise(x * 5.1, y * 5.1, k + 2) * 0.15;
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const grain = (x, y, k) => 1 + (noise(x / 1.6, y / 1.6, k) - 0.5) * 0.09 + (fbm(x / 34, y / 34, k + 7) - 0.5) * 0.13;

const STEEL = hex(0x59574f), RUBBED = hex(0x6f6b62), RUST = hex(0x4f3a2c), RUST2 = hex(0x5b4535);
const SOIL = hex(0x574937), WOOD = hex(0x5f584c), RED = hex(0x542e26);

// atlas areas, in pixels
const A_HANDLE = { x: 0, y: 2, w: 512, h: 92 };
const A_NECK = { x: 2, y: 106, w: 380, h: 90 };
const A_END = { x: 400, y: 106, w: 60, h: 60 };
const A_SPLIT = { x: 392, y: 178, w: 116, h: 22 };
const PPM = 1500; // blade pixels per metre
const A_BLADE = [{ x: 8, y: 212, w: 240, h: 195 }, { x: 264, y: 212, w: 240, h: 195 }];

const NECK_LEN = (() => {
  const l = [0];
  for (let i = 1; i < NECK.length; i++) l.push(l[i - 1] + Math.hypot(NECK[i][0] - NECK[i - 1][0], NECK[i][1] - NECK[i - 1][1]));
  return l;
})();
const NECK_TOTAL = NECK_LEN[NECK_LEN.length - 1];
const FER_LEN = S_FER1 - S_FER0;
const STEEL_LEN = NECK_TOTAL + FER_LEN; // strip: blade joint -> neck -> ferrule

function bladePixel(px, py, side) {
  const w = (px - 120) / PPM, h = (195 - py) / PPM; // metres
  const k = 20 + side * 9;
  const X = w * 1000, Y = h * 1000; // mm
  let c = shade(STEEL, grain(px, py, k));
  // paler rubbed working edge, with a soft ragged upper limit
  const rub = 1 - smooth(8, 40, Y + (fbm(X / 22, Y / 14, k + 2) - 0.5) * 22);
  c = mix(c, shade(RUBBED, grain(px, py * 0.35, k + 3)), rub * 0.95);
  // rust film: one ragged band from the top and the shoulders, fading down
  const side01 = smooth(48, 80, Math.abs(X));
  const reach = Y + side01 * 34 + (fbm(X / 30, Y / 26, k + 4) - 0.5) * 62 + (noise(X / 6, Y / 9, k + 5) - 0.5) * 14;
  const rust = smooth(46, 104, reach);
  let rc = mix(RUST, RUST2, smooth(0.3, 0.75, fbm(X / 17, Y / 17, k + 6)));
  rc = shade(rc, grain(px, py, k + 8) * (noise(px / 2.2, py / 2.2, k + 9) > 0.8 ? 0.89 : 1));
  c = mix(c, rc, rust * (0.8 + 0.2 * smooth(80, 130, reach)));
  // thin warm haze running down from the band
  const haze = smooth(30, 80, Y + (fbm(X / 9, Y / 40, k + 10) - 0.5) * 50) * (1 - rust);
  c = mix(c, RUST2, haze * 0.28);
  // dry soil where the neck meets the face
  if (side === 0) {
    const d = Math.hypot(X / 1.45, (Y - (V_JOINT - V_EDGE) * 1000 + 7)) + (fbm(X / 11, Y / 11, 41) - 0.5) * 24;
    const soil = 1 - smooth(9, 30, d);
    c = mix(c, shade(SOIL, 1 + (noise(px / 2, py / 2, 43) - 0.5) * 0.26), soil * 0.9);
  }
  return c;
}
const V_JOINT = NECK[NECK.length - 1][1];

function steelPixel(px, py) {
  const l = (px / A_NECK.w) * STEEL_LEN; // metres from the blade joint
  const a = py / A_NECK.h;
  let c = shade(STEEL, grain(px, py, 60));
  // dry soil, thickest at the foot and in the bend of the neck
  const reach = l * 1000 + (fbm(px / 26, a * 5, 61) - 0.5) * 55 + (noise(px / 7, a * 17, 62) - 0.5) * 16;
  const soil = 1 - smooth(48, 118, reach);
  const crumb = 1 + (noise(px / 2, py / 2, 63) - 0.5) * 0.28 + (fbm(px / 9, py / 9, 64) - 0.5) * 0.18;
  c = mix(c, shade(SOIL, crumb), soil * 0.93);
  // ferrule: painted-in lip at each end and one rivet
  const f = (l - NECK_TOTAL) * 1000;
  if (f >= 0) {
    const L = FER_LEN * 1000;
    if ((f > L - 9 && f < L - 6.5) || (f > 7 && f < 9)) c = shade(c, 0.74);
    if ((f > L - 6.5 && f < L - 4) || (f > 9 && f < 11)) c = shade(c, 1.16);
    const dr = Math.hypot(f - L * 0.62, (a - 0.2) * 108);
    if (dr < 6) c = shade(c, dr < 4 ? ((a - 0.2) < 0 ? 1.18 : 0.93) : 0.68);
  }
  return c;
}

function handlePixel(px, py) {
  const s = S_FER1 + (px / A_HANDLE.w) * (S_END - S_FER1);
  const a = py / A_HANDLE.h; // 0..1 round the handle
  const ring = a * Math.PI * 2;
  // fine straight grain: long in s, narrow round the handle
  const g1 = noise(s * 9, a * 46, 80) - 0.5, g2 = noise(s * 26, a * 92, 81) - 0.5;
  let c = shade(WOOD, 1 + g1 * 0.2 + g2 * 0.11 + (fbm(s * 7, a * 4, 82) - 0.5) * 0.18 + (noise(px / 1.5, py / 1.5, 83) - 0.5) * 0.06);
  // darker and smoother where hands held it, paler at the end
  const hands = Math.max(
    smooth(0.46, 0.6, s) * (1 - smooth(0.72, 0.88, s)),
    smooth(0.98, 1.07, s) * (1 - smooth(1.12, 1.18, s)));
  c = mix(c, shade(hex(0x453c31), 1 + g1 * 0.08), hands * 0.62);
  c = mix(c, hex(0x7a7263), smooth(S_END - 0.12, S_END, s) * 0.45);
  // faded brick red band, rubbed through in soft places
  const e = (fbm(s * 60, a * 14, 84) - 0.5) * 0.014;
  const band = smooth(BAND0 - 0.004, BAND0 + 0.004, s + e) * (1 - smooth(BAND1 - 0.004, BAND1 + 0.004, s + e));
  if (band > 0) {
    const worn = smooth(0.54, 0.72, fbm(s * 34, a * 7, 85));
    const red = shade(RED, 1 + g1 * 0.16 + (noise(px / 1.5, py / 1.5, 86) - 0.5) * 0.08 + (fbm(s * 20, a * 5, 87) - 0.5) * 0.2);
    c = mix(c, red, band * (0.95 - worn * 0.5));
  }
  // the crack's two lips, only as long as the crack itself
  if (s > S_SPLIT) {
    const d = Math.min(a, Math.abs(a - 0.5), 1 - a) * A_HANDLE.h;
    c = shade(c, 1 - 0.42 * (1 - smooth(0.4, 2.0, d)) * smooth(S_SPLIT, S_SPLIT + 0.045, s));
  }
  return c;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const put = (x, y, c) => {
    const i = (y * TEX + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  };
  const fill = (A, pad, fn) => {
    for (let y = -pad; y < A.h + pad; y++) for (let x = -pad; x < A.w + pad; x++) {
      const X = A.x + x, Y = A.y + y;
      if (X >= 0 && Y >= 0 && X < TEX && Y < TEX) put(X, Y, fn(x + 0.5, y + 0.5));
    }
  };
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) put(x, y, STEEL);
  fill(A_HANDLE, 2, handlePixel);
  fill(A_NECK, 2, steelPixel);
  fill(A_BLADE[0], 5, (x, y) => bladePixel(x, y, 0));
  fill(A_BLADE[1], 5, (x, y) => bladePixel(x, y, 1));
  fill(A_END, 3, (x, y) => {
    const r = Math.hypot(x - 33, y - 34) + (noise(x / 7, y / 7, 95) - 0.5) * 4;
    return shade(hex(0x7b7162), 1 + Math.sin(r * 1.15) * 0.07 + (noise(x / 2, y / 2, 96) - 0.5) * 0.13 - smooth(20, 32, r) * 0.1);
  });
  fill(A_SPLIT, 2, (x, y) =>
    shade(hex(0x6b5945), 0.72 + 0.34 * (x / A_SPLIT.w) + (noise(x / 26, y / 1.7, 97) - 0.5) * 0.34));
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- geometry ---------- */

const V = (s, v, w) => new THREE.Vector3(s, v, w);
const uvAt = (A, fx, fy) => [(A.x + fx * A.w) / TEX, 1 - (A.y + fy * A.h) / TEX];

function Builder() {
  const pos = [], nor = [], uv = [];
  // add a triangle, wound to agree with the normals given
  const tri = (p, n, t) => {
    const face = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
    if (face.lengthSq() < 1e-14) return;
    const want = n[0].clone().add(n[1]).add(n[2]);
    const order = face.dot(want) >= 0 ? [0, 1, 2] : [0, 2, 1];
    for (const i of order) { pos.push(p[i].x, p[i].y, p[i].z); nor.push(n[i].x, n[i].y, n[i].z); uv.push(...t[i]); }
  };
  const quad = (p, n, t) => {
    tri([p[0], p[1], p[2]], [n[0], n[1], n[2]], [t[0], t[1], t[2]]);
    tri([p[0], p[2], p[3]], [n[0], n[2], n[3]], [t[0], t[2], t[3]]);
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { tri, quad, geometry };
}

// flat face with its own normal turned to agree with `out`
function flat(b, p, out, t) {
  const n = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0])).normalize();
  if (n.dot(out) < 0) n.negate();
  for (let i = 1; i < p.length - 1; i++) b.tri([p[0], p[i], p[i + 1]], [n, n, n], [t[0], t[i], t[i + 1]]);
}

function blade(b) {
  const pts = BLADE.map(([w, h]) => new THREE.Vector2(w, h));
  const faces = THREE.ShapeUtils.triangulateShape(pts, []);
  const faceUV = (i, side) => {
    const [w, h] = BLADE[i];
    return uvAt(A_BLADE[side], (120 + w * PPM) / 240, (195 - h * PPM) / 195);
  };
  [[-BLADE_T / 2, 0, -1], [BLADE_T / 2, 1, 1]].forEach(([s, side, dir]) => {
    const n = V(dir, 0, 0);
    for (const f of faces) {
      b.tri(f.map((i) => V(s, V_EDGE + BLADE[i][1], BLADE[i][0])), [n, n, n], f.map((i) => faceUV(i, side)));
    }
  });
  for (let i = 0; i < BLADE.length; i++) {
    const j = (i + 1) % BLADE.length;
    const [w0, h0] = BLADE[i], [w1, h1] = BLADE[j];
    const out = V(0, -(w1 - w0), h1 - h0).normalize(); // outline runs anticlockwise in (w, h)
    const inset = (t) => [t[0] - out.z * 5 / TEX, t[1] - out.y * 5 / TEX];
    const a = faceUV(i, 0), c = faceUV(j, 0);
    let t = [a, c, inset(c), inset(a)];
    if (BROKEN.includes(i)) t = t.map((q, k) => [q[0], q[1] - (k > 1 ? 0.002 : 0)]);
    flat(b, [
      V(-BLADE_T / 2, V_EDGE + h0, w0), V(-BLADE_T / 2, V_EDGE + h1, w1),
      V(BLADE_T / 2, V_EDGE + h1, w1), V(BLADE_T / 2, V_EDGE + h0, w0),
    ], out, t);
  }
}

function neck(b) {
  const N = 8;
  const P = NECK.map(([s, v]) => V(s, v, 0));
  const rings = P.map((p, i) => {
    let tan;
    if (i === P.length - 1) tan = V(1, 0, 0);                 // flush with the blade face
    else if (i === 0) tan = V(-1, 0, 0);                      // flush with the ferrule
    else tan = P[i + 1].clone().sub(P[i - 1]).normalize();
    const e1 = V(0, 0, 1);
    const e2 = new THREE.Vector3().crossVectors(tan, e1).normalize();
    const r = NECK[i][2];
    return [...Array(N + 1)].map((_, k) => {
      const a = (k / N) * Math.PI * 2;
      const n = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
      return { p: p.clone().addScaledVector(n, r), n };
    });
  });
  // strip u runs from the blade joint (0) to the ferrule
  const u = (i) => (NECK_TOTAL - NECK_LEN[i]) / STEEL_LEN;
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < N; k++) {
    const q = [rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1]];
    b.quad(q.map((x) => x.p), q.map((x) => x.n), [
      uvAt(A_NECK, u(i), k / N), uvAt(A_NECK, u(i + 1), k / N),
      uvAt(A_NECK, u(i + 1), (k + 1) / N), uvAt(A_NECK, u(i), (k + 1) / N),
    ]);
  }
}

// frame for everything round on the handle axis; e2 is the way the split opens
const LEAN = 0.47;
const E2 = V(0, Math.cos(LEAN), -Math.sin(LEAN));
const E1 = V(0, Math.sin(LEAN), Math.cos(LEAN));
const SIDES = 10;
const radial = (k) => {
  const a = (k / SIDES) * Math.PI * 2;
  return E1.clone().multiplyScalar(Math.cos(a)).addScaledVector(E2, Math.sin(a));
};
const ringPoint = (s, r, k, lift = 0) => V(s, 0, 0).addScaledVector(radial(k), r).addScaledVector(E2, lift);

// one band of a round body between two rings {s, r, lift, u}
function band(b, A, a, c, k0 = 0, k1 = SIDES) {
  const slope = Math.atan2(a.r - c.r, c.s - a.s);
  const nrm = (k) => radial(k).multiplyScalar(Math.cos(slope)).add(V(Math.sin(slope), 0, 0)).normalize();
  for (let k = k0; k < k1; k++) {
    b.quad(
      [ringPoint(a.s, a.r, k, a.lift), ringPoint(c.s, c.r, k, c.lift), ringPoint(c.s, c.r, k + 1, c.lift), ringPoint(a.s, a.r, k + 1, a.lift)],
      [nrm(k), nrm(k), nrm(k + 1), nrm(k + 1)],
      [uvAt(A, a.u, k / SIDES), uvAt(A, c.u, k / SIDES), uvAt(A, c.u, (k + 1) / SIDES), uvAt(A, a.u, (k + 1) / SIDES)]);
  }
}

function ferrule(b) {
  const u = (s) => (NECK_TOTAL + (s - S_FER0)) / STEEL_LEN;
  const r0 = 0.0125, r1 = 0.0188;
  // closed nose the neck comes out of
  flat(b, [...Array(SIDES)].map((_, k) => ringPoint(S_FER0, r0, k)), V(-1, 0, 0),
    [...Array(SIDES)].map((_, k) => uvAt(A_NECK, u(S_FER0) + 0.02 + Math.cos(k / SIDES * 6.283) * 0.018, 0.55 + Math.sin(k / SIDES * 6.283) * 0.075)));
  band(b, A_NECK, { s: S_FER0, r: r0, u: u(S_FER0) }, { s: S_FER1, r: r1, u: u(S_FER1) });
  // rim step down to the wood
  for (let k = 0; k < SIDES; k++) {
    const n = V(1, 0, 0);
    b.quad([ringPoint(S_FER1, r1, k), ringPoint(S_FER1, r1, k + 1), ringPoint(S_FER1, R, k + 1), ringPoint(S_FER1, R, k)], [n, n, n, n],
      [uvAt(A_NECK, 0.985, k / SIDES), uvAt(A_NECK, 0.985, (k + 1) / SIDES), uvAt(A_NECK, 0.997, (k + 1) / SIDES), uvAt(A_NECK, 0.997, k / SIDES)]);
  }
}

function handle(b) {
  const u = (s) => (s - S_FER1) / (S_END - S_FER1);
  const ring = (s, r, lift = 0) => ({ s, r, lift, u: u(s) });
  band(b, A_HANDLE, ring(S_FER1, R), ring(S_SPLIT, R));
  // split end: two halves, the upper one sprung open
  const HALF = SIDES / 2;
  for (const [k0, open] of [[0, 0.0036], [HALF, -0.0004]]) {
    const root = ring(S_SPLIT, R);
    const mid = ring(S_END - 0.012, R * 1.02, open * 0.84);
    const end = ring(S_END, R * 0.8, open);
    band(b, A_HANDLE, root, mid, k0, k0 + HALF);
    band(b, A_HANDLE, mid, end, k0, k0 + HALF);
    // end grain
    const ks = [...Array(HALF + 1)].map((_, i) => k0 + i);
    flat(b, ks.map((k) => ringPoint(end.s, end.r, k, end.lift)), V(1, 0, 0),
      ks.map((k) => uvAt(A_END, 0.5 + Math.cos(k / SIDES * 6.283) * 0.46, 0.5 - Math.sin(k / SIDES * 6.283) * 0.46)));
    // the torn face inside the split
    const inward = E2.clone().multiplyScalar(k0 === 0 ? -1 : 1);
    const at = (rg, k) => ringPoint(rg.s, rg.r, k, rg.lift);
    for (const [a, c] of [[root, mid], [mid, end]]) {
      const fa = (a.s - S_SPLIT) / (S_END - S_SPLIT), fc = (c.s - S_SPLIT) / (S_END - S_SPLIT);
      flat(b, [at(a, 0), at(c, 0), at(c, HALF), at(a, HALF)], inward,
        [uvAt(A_SPLIT, fa, 0), uvAt(A_SPLIT, fc, 0), uvAt(A_SPLIT, fc, 1), uvAt(A_SPLIT, fa, 1)]);
    }
  }
}

export default function make() {
  const map = makeTexture();
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.35 });
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0 });

  const s = Builder(), w = Builder();
  blade(s); neck(s); ferrule(s);
  handle(w);

  const head = new THREE.Mesh(s.geometry(), steel); head.name = "head";
  const shaft = new THREE.Mesh(w.geometry(), wood); shaft.name = "handle";

  // tip the tool about its cutting edge until the grip end touches the ground
  let tilt = Math.PI;
  for (const m of [head, shaft]) {
    m.geometry.translate(0, -V_EDGE, 0);
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) > 0.5) tilt = Math.min(tilt, Math.atan2(p.getY(i), p.getX(i)));
  }
  const group = new THREE.Group();
  group.name = "hoe";
  const box = new THREE.Box3();
  for (const m of [head, shaft]) {
    m.geometry.rotateZ(-tilt);
    // blade end to the right and nearest, its broad face to the front
    m.geometry.rotateY(Math.PI);
    m.geometry.rotateY(THREE.MathUtils.degToRad(-YAW));
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  for (const m of [head, shaft]) {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
    group.add(m);
  }
  return group;
}
