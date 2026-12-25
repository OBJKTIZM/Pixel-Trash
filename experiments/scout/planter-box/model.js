// Junk planter box: weathered boards, faded dusty-blue paint, sunken dry soil.
import * as THREE from "three";

// ---------- sizes (metres) ----------
const CAP = { x: 0.45, z: 0.17, w: 0.058, y0: 0.356, y1: 0.38 };
const POST = { x: 0.41, z: 0.13, h: 0.025 };          // centre and half width
const OUT = { x: 0.427, z: 0.147 };                   // outer face of the boards
const IN = { x: 0.407, z: 0.127 };                    // inner face of the boards
const Y0 = 0.065, Y1 = 0.356, BH = (Y1 - Y0) / 3;     // wall: three boards
const G1 = Y0 + BH, G2 = Y0 + 2 * BH, GW = 0.0045, GD = 0.007;
const LEDGE = G2 - GW;                                // top of the middle board
const SPAN = POST.x - POST.h;                         // half length of a long board
const ENDSPAN = POST.z - POST.h;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// ---------- noise ----------
function hash(i, j, k) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let fx = x - i, fy = y - j, fz = z - k;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(i, j, k), hash(i + 1, j, k), fx), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), fx), fy),
    l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), fx), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), fx), fy),
    fz);
}
const fbm = (p, f, s = 0) =>
  noise(p.x * f + s, p.y * f, p.z * f) * 0.6 +
  noise(p.x * f * 2.3, p.y * f * 2.3 + s, p.z * f * 2.3) * 0.28 +
  noise(p.x * f * 5.1, p.y * f * 5.1, p.z * f * 5.1 + s) * 0.12;

// ---------- paint ----------
const WOOD = [115, 103, 87], BLUE = [73, 91, 108], SOIL = [82, 69, 56];

// grain along u, across v (metres)
function grain(u, v, seed) {
  const wob = noise(u * 7, v * 30, seed) * 0.006;
  const fine = noise(u * 28, (v + wob) * 520, seed + 3) - 0.5;
  const broad = noise(u * 6, (v + wob) * 130, seed + 9) - 0.5;
  const speck = noise(u * 450, v * 450, seed + 5) - 0.5;
  return { fine, broad, k: 1 + fine * 0.13 + broad * 0.10 + speck * 0.07 };
}
function damp(c, p) {
  const edge = 0.162 + (fbm(p, 8, 4) - 0.5) * 0.08 + (fbm(p, 40, 8) - 0.5) * 0.022;
  const k = 1 - smooth(edge + 0.04, edge - 0.04, p.y) * 0.42;
  return [c[0] * k, c[1] * k, c[2] * k * 0.98];
}
// how much paint is left: thinned in long soft strokes along the grain
function paintLeft(u, v, seed, edge) {
  const n = noise(u * 5, v * 55, seed) * 0.65 + noise(u * 17, v * 170, seed + 1) * 0.35;
  return clamp(0.84 - edge * 0.75 - smooth(0.45, 0.85, n) * (0.32 + edge * 0.4));
}
// boards: thin paint over grey-brown wood; edge = 0..1 nearness to a worn arris
function wallPaint(u, v, p, o, edge = 0) {
  const seed = o.seed;
  const g = grain(u, v, seed);
  const bare = mul(WOOD, g.k * (0.96 + fbm(p, 5, seed) * 0.08));
  const paint = mul(BLUE, (0.96 + fbm(p, 5, seed + 2) * 0.08) * (1 + (g.k - 1) * 0.6));
  const cover = clamp(paintLeft(u, v, seed + 5, edge) - g.fine * 0.25);
  return damp(mix(bare, paint, cover), p);
}
function split(u, v, u0, v0, len, w, seed) {
  const t = (u - u0) / len;
  if (t < 0 || t > 1) return 0;
  const line = v0 + (noise(u * 30, seed, 0) - 0.5) * 0.008;
  return smooth(w * (1 - t) + 0.0006, w * (1 - t) * 0.3, Math.abs(v - line));
}
function nail(c, u, v, nu, nv) {
  const du = u - nu, dv = v - nv;
  if (Math.abs(du) > 0.02 || dv > 0.012 || dv < -0.06) return c;
  const run = smooth(0.0075, 0.001, Math.abs(du + (noise(v * 90, nu * 50, 1) - 0.5) * 0.004)) * smooth(-0.055, -0.004, dv) * (dv < 0 ? 1 : 0);
  c = mix(c, [86, 66, 52], run * 0.5);
  const r = Math.hypot(du, dv);
  c = mix(c, [88, 68, 54], smooth(0.012, 0.004, r) * 0.55);
  c = mix(c, [130, 120, 108], smooth(0.0062, 0.0045, Math.hypot(du, dv - 0.0015)) * 0.7);
  c = mix(c, [58, 50, 44], smooth(0.0052, 0.0038, r));
  return c;
}
// one whole wall: u along from the left end, v = height y
function wall(len, seed, splits) {
  return (u, v, p) => {
    const b = v < G1 ? 0 : v < G2 ? 1 : 2;
    const lo = v - (Y0 + b * BH), arris = Math.min(lo, BH - lo);
    const worn = Math.max(smooth(0.016, 0.002, arris), smooth(0.05, 0.0, Math.min(u, len - u))) * (0.35 + noise(u * 11, b * 5, seed) * 0.75);
    let c = wallPaint(u + b * 3.1, v, p, { seed: seed + b }, clamp(worn));
    c = mul(c, [0.96, 1.03, 0.99][b]);
    const e = Math.min(u, len - u);
    c = mix(c, [128, 119, 104], smooth(0.035, 0.0, e + (noise(v * 300, seed, 2) - 0.5) * 0.025) * 0.25);
    for (const [su, sv, sl] of splits) {
      const s = sl > 0 ? split(u, v, su, sv, sl, 0.0022, seed) : split(-u, v, -su, sv, -sl, 0.0022, seed);
      c = mix(c, [42, 37, 32], s * 0.85);
    }
    // grooves: shadow above and below, a lit lip on the lower board
    for (const g of [G1, G2]) {
      const d = v - g;
      if (Math.abs(d) < GW) c = mul(c, d > 0 ? 0.72 : 0.88);
      c = mix(c, [146, 140, 128], smooth(0.0045, 0.001, Math.abs(d + GW + 0.0025)) * 0.3);
      c = mul(c, 1 - smooth(0.008, 0.0, Math.abs(d - GW - 0.002)) * 0.18);
    }
    c = mul(c, 1 - smooth(Y1 - 0.028, Y1, v) * 0.28);        // under the cap
    c = mul(c, 1 - smooth(0.016, 0.0, e) * 0.22);             // against the post
    for (let i = 0; i < 3; i++) {
      const y = Y0 + BH * (i + 0.5);
      c = nail(c, u, v, 0.024, y + 0.018);
      c = nail(c, u, v, len - 0.024, y - 0.014);
    }
    return c;
  };
}
// cap: paint mostly gone, soft remains
function capPaint(top) {
  return (u, v, p) => {
    const g = grain(u, v, 31);
    const bare = mul(WOOD, g.k * (1.02 + fbm(p, 6, 33) * 0.08));
    const rim = Math.min(v, CAP.w - v);
    const n = noise(u * 5, v * 45, 35) * 0.65 + noise(u * 18, v * 150, 36) * 0.35 + g.fine * 0.2;
    let cover = smooth(0.34, 0.74, n) * (top ? 0.75 : 0.85);
    if (top) cover *= smooth(0.0, 0.028, rim);
    const paint = mul(BLUE, 1 + (g.k - 1) * 0.6);
    let c = mix(bare, paint, cover);
    if (top) c = mix(c, [142, 134, 120], smooth(0.008, 0.002, Math.min(v, CAP.w - v)) * 0.3);
    else c = mul(c, 0.9);
    const s = Math.max(split(u, v, 0.0, CAP.w * 0.55, 0.13, 0.0024, 4), split(-u, v, -0.9, CAP.w * 0.38, 0.17, 0.0022, 6),
      split(u, v, 0.34, 0.003, 0.11, 0.0018, 8));
    return mix(c, [42, 37, 32], s * 0.85);
  };
}
const endGrain = (u, v, p) => mul(WOOD, 0.82 + noise(p.x * 260, p.y * 260, p.z * 260) * 0.2 + Math.sin((u + noise(u * 60, v * 60, 1) * 0.01) * 600) * 0.05);
const postPaint = (seed) => (u, v, p) => {
  let c = wallPaint(v + seed, u, p, { seed: 20 + seed }, smooth(0.012, 0.001, Math.min(u, 2 * POST.h - u)) * 0.6);
  c = mul(c, 1.02);
  c = mix(c, [136, 130, 118], smooth(0.006, 0.0015, Math.min(u, 2 * POST.h - u)) * 0.28); // worn arris
  c = mul(c, 1 - smooth(Y1 - 0.02, Y1, v) * 0.22);
  c = mix(c, [42, 37, 32], split(v, u, 0.05, 0.028 + seed * 0.002, 0.11, 0.0018, seed) * 0.8);
  // empty nail holes where the loose board was fixed
  if (seed === 1) for (const y of [G2 + BH * 0.7, G2 + BH * 0.3]) c = mix(c, [46, 38, 32], smooth(0.0055, 0.003, Math.hypot(u - 0.014, v - y)));
  return c;
};
const footPaint = (u, v, p) => {
  const g = grain(u, v, 41);
  let c = mix(mul(WOOD, g.k), BLUE, paintLeft(u, v, 43, 0.5) * 0.6);
  c = damp(c, p);
  c = mix(c, [104, 92, 76], smooth(0.022, 0.0, p.y + (noise(p.x * 200, p.y * 200, p.z * 200) - 0.5) * 0.02) * 0.6); // dry mud
  return mul(c, 1 - smooth(0.006, 0.0, Math.abs(v - 0.052)) * 0.3);
};
const inside = (u, v, p) => {
  const g = grain(u, v, 51);
  let c = mul(WOOD, g.k * 0.86);
  c = mul(c, 1 - smooth(0.33, 0.29, p.y) * 0.3);
  c = mul(c, 1 - smooth(0.006, 0.0, Math.abs(p.y - G2)) * 0.4);
  return c;
};
const wallTop = (u, v, p) => {
  let c = mul(WOOD, grain(u, v, 61).k * 0.95);
  c = nail(c, u, v, 0.05, 0.01);
  return nail(c, u, v, ENDSPAN * 2 - 0.05, 0.01);
};
const underside = (u, v, p) => damp(mul(WOOD, grain(u, v, 71).k * 0.85), p);
const soilPaint = (u, v, p) => {
  const a = noise(p.x * 330, p.y * 330, p.z * 330) - 0.5, b = noise(p.x * 110, p.y * 110, p.z * 110) - 0.5;
  let c = mul(SOIL, 1 + a * 0.3 + b * 0.24 + (fbm(p, 9, 81) - 0.5) * 0.35);
  c = mix(c, [122, 108, 88], smooth(0.56, 0.8, fbm(p, 14, 83)) * 0.3);   // dry crust
  const edge = Math.min(IN.x - Math.abs(p.x), p.z + IN.z, p.x < 0.05 ? IN.z - p.z : 1);
  return mul(c, 1 - smooth(0.035, 0.0, edge) * 0.3);
};
const stem = (u, v) => {
  const n = noise(u * 900, v * 60, 91) - 0.5;
  return mul([98, 87, 73], 0.92 + n * 0.3 + noise(v * 25, u * 40, 92) * 0.18);
};
const leafPaint = (u, v) => mul([104, 91, 74], 0.9 + noise(u * 300, v * 300, 93) * 0.22 - smooth(0.004, 0.0, Math.abs(u - 0.03)) * 0.18);

// ---------- atlas ----------
const SIZE = 1024, PAD = 4;
function makeAtlas(regions) {
  let S = 1300, ok = false;
  const list = Object.values(regions);
  while (!ok) {
    S -= 10;
    for (const r of list) { r.pw = Math.ceil(r.w * S * r.q) + PAD * 2; r.ph = Math.ceil(r.h * S * r.q) + PAD * 2; }
    const order = [...list].sort((a, b) => b.ph - a.ph || b.pw - a.pw);
    const shelves = [];
    let y = 0; ok = true;
    for (const r of order) {
      let s = shelves.find((s) => s.x + r.pw <= SIZE && r.ph <= s.h);
      if (!s) {
        if (y + r.ph > SIZE || r.pw > SIZE) { ok = false; break; }
        s = { x: 0, y, h: r.ph }; y += r.ph; shelves.push(s);
      }
      r.px = s.x; r.py = s.y; s.x += r.pw;
    }
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#5d5850"; ctx.fillRect(0, 0, SIZE, SIZE);
  const img = ctx.getImageData(0, 0, SIZE, SIZE), d = img.data;
  const p = V(0, 0, 0);
  for (const r of list) {
    const s = S * r.q;
    for (let j = 0; j < r.ph; j++) for (let i = 0; i < r.pw; i++) {
      const u = clamp((i + 0.5 - PAD) / s, 0, r.w), v = clamp(r.h - (j + 0.5 - PAD) / s, 0, r.h);
      p.copy(r.o).addScaledVector(r.a, u).addScaledVector(r.b, v);
      const c = r.fn(u + r.u0, v + r.v0, p);
      const k = ((r.py + j) * SIZE + r.px + i) * 4;
      d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  for (const r of list) {
    const s = S * r.q;
    r.uv = (q) => {
      const t = V(0, 0, 0).subVectors(q, r.o);
      const u = clamp(t.dot(r.a), 0, r.w), v = clamp(t.dot(r.b), 0, r.h);
      return [(r.px + PAD + u * s) / SIZE, 1 - (r.py + PAD + (r.h - v) * s) / SIZE];
    };
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
// region: origin, u axis, v axis, width, height, painter
const R = (o, a, b, w, h, fn, q = 1, u0 = 0, v0 = 0) => ({ o, a, b, w, h, fn, q, u0, v0 });

// ---------- geometry ----------
class Mesher {
  constructor() { this.pos = []; this.uv = []; this.nor = []; }
  tri(a, b, c, uvs, ns) {
    const n = V(0, 0, 0).subVectors(b, a).cross(V(0, 0, 0).subVectors(c, a)).normalize();
    [a, b, c].forEach((p, i) => {
      this.pos.push(p.x, p.y, p.z);
      this.uv.push(...uvs[i]);
      const m = ns ? ns[i] : n;
      this.nor.push(m.x, m.y, m.z);
    });
  }
  // quad in ring order; turned so it faces `out`
  quad(pts, region, out) {
    const n = V(0, 0, 0).subVectors(pts[2], pts[0]).cross(V(0, 0, 0).subVectors(pts[3], pts[1]));
    if (n.dot(out) < 0) pts = [...pts].reverse();
    const uv = pts.map((p) => region.uv(p));
    this.tri(pts[0], pts[1], pts[2], [uv[0], uv[1], uv[2]]);
    this.tri(pts[0], pts[2], pts[3], [uv[0], uv[2], uv[3]]);
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// soil surface: sunken, slumped to the gap at the front right
const SLUMP = (x) => smooth(-0.06, 0.27, x);
function soilPoint(x, zi) {
  const t = zi / 4;                                    // 0 back .. 1 front
  const zf = IN.z + 0.018 * SLUMP(x);
  const z = -IN.z + (zf + IN.z) * t;
  let y = 0.322 + (noise(x * 14 + 3, t * 4, 5) - 0.5) * 0.03;
  if (zi > 0 && zi < 4 && Math.abs(x) < IN.x - 0.01) y += 0.006;
  if (zi === 0) y -= 0.008;
  y -= SLUMP(x) * smooth(0.2, 1, t) * 0.062;
  return V(x, Math.max(y, LEDGE + 0.006), z);
}
function soilHeight(x, z) {
  const t = clamp((z + IN.z) / (2 * IN.z + 0.018 * SLUMP(x)));
  const i = Math.min(3, Math.floor(t * 4));
  return soilPoint(x, i).y + (soilPoint(x, i + 1).y - soilPoint(x, i).y) * (t * 4 - i);
}

export default function make() {
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const nX = V(-1, 0, 0), nY = V(0, -1, 0), nZ = V(0, 0, -1);
  const L = 2 * SPAN, E = 2 * ENDSPAN;

  const reg = {
    front: R(V(-SPAN, Y0, OUT.z), X, Y, L, LEDGE - Y0, wall(L, 100, [[0, 0.20, 0.14], [L, 0.12, -0.1]]), 1, 0, Y0),
    loose: R(V(-SPAN, G2 + GW, OUT.z), X, Y, L, Y1 - G2 - GW, wall(L, 100, [[L, G2 + 0.05, -0.19]]), 1, 0, G2 + GW),
    back: R(V(SPAN, Y0, -OUT.z), nX, Y, L, Y1 - Y0, wall(L, 200, [[0, 0.29, 0.12], [L, 0.19, -0.15]]), 0.8, 0, Y0),
    left: R(V(-OUT.x, Y0, -ENDSPAN), Z, Y, E, Y1 - Y0, wall(E, 300, [[0, 0.3, 0.08]]), 1, 0, Y0),
    right: R(V(OUT.x, Y0, ENDSPAN), nZ, Y, E, Y1 - Y0, wall(E, 400, [[E, 0.21, -0.09]]), 1, 0, Y0),
    capF: R(V(-CAP.x, CAP.y1, CAP.z), X, nZ, 2 * CAP.x, CAP.w, capPaint(true)),
    capB: R(V(CAP.x, CAP.y1, -CAP.z), nX, Z, 2 * CAP.x, CAP.w, capPaint(true)),
    capR: R(V(CAP.x, CAP.y1, CAP.z), nZ, nX, 2 * CAP.z, CAP.w, capPaint(true)),
    lipF: R(V(-CAP.x, CAP.y0, CAP.z), X, Y, 2 * CAP.x, CAP.y1 - CAP.y0, capPaint(false), 1, 0.13),
    lipB: R(V(CAP.x, CAP.y0, -CAP.z), nX, Y, 2 * CAP.x, CAP.y1 - CAP.y0, capPaint(false), 0.7, 0.41),
    lipR: R(V(CAP.x, CAP.y0, CAP.z), nZ, Y, 2 * CAP.z, CAP.y1 - CAP.y0, capPaint(false), 1, 0.27),
    capUnder: R(V(-CAP.x, CAP.y0, CAP.z - CAP.w), X, Z, 2 * CAP.x, CAP.w, inside, 0.35),
    mitre: R(V(-CAP.x, CAP.y0, CAP.z), V(1, 0, -1).normalize(), Y, CAP.w * Math.SQRT2, CAP.y1 - CAP.y0, endGrain),
    insB: R(V(-IN.x, LEDGE - 0.005, -IN.z), X, Y, 2 * IN.x, Y1 - LEDGE + 0.005, inside, 0.45),
    insE: R(V(IN.x, LEDGE - 0.005, -IN.z), Z, Y, 2 * IN.z, Y1 - LEDGE + 0.005, inside, 0.45),
    ledge: R(V(-SPAN, LEDGE, OUT.z), X, nZ, L, OUT.z - IN.z, inside, 0.6),
    topL: R(V(-OUT.x, Y1, ENDSPAN), nZ, X, E, OUT.x - IN.x, wallTop),
    post0: R(V(0, 0, 0), X, Y, 2 * POST.h, Y1 - 0.052, postPaint(0), 1, 0, 0.052),
    post1: R(V(0, 0, 0), X, Y, 2 * POST.h, Y1 - 0.052, postPaint(1), 1, 0, 0.052),
    postTop: R(V(-POST.x - POST.h, Y1, POST.z + POST.h), X, nZ, 2 * POST.h, 2 * POST.h, wallTop),
    foot: R(V(-0.03, 0, 0), X, Y, 0.06, 0.056, footPaint),
    under: R(V(-IN.x, Y0, -IN.z), X, Z, 2 * IN.x, 2 * IN.z, underside, 0.25),
    soil: R(V(-IN.x, 0.31, -IN.z), X, Z, 2 * IN.x, 2 * IN.z + 0.018, soilPaint, 0.7),
    skirt: R(V(-IN.x, LEDGE, IN.z), X, Y, 2 * IN.x, 0.09, soilPaint, 0.6),
    stem: R(V(0, 0, 0), X, Y, 0.03, 0.2, stem),
    leaf: R(V(0, 0, 0), X, Y, 0.06, 0.06, leafPaint),
  };
  // damp and grain on posts and feet are looked up in a world place: give them one
  reg.post0.o = V(-POST.x - 0.025, 0.052, POST.z + 0.025);
  reg.post1.o = V(POST.x - 0.025, 0.052, POST.z + 0.025);
  reg.foot.o = V(POST.x - 0.03, 0, POST.z + 0.03);
  const tex = makeAtlas(reg);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
  const thin = mat.clone(); thin.side = THREE.DoubleSide;

  const box = new Mesher();

  // walls, with a V groove between boards
  const wallStrip = (region, a, b, out, rows) => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const [y0, d0] = rows[i], [y1, d1] = rows[i + 1];
      const pt = (q, y, d) => V(q.x, y, q.z).addScaledVector(out, -d);
      box.quad([pt(a, y0, d0), pt(b, y0, d0), pt(b, y1, d1), pt(a, y1, d1)], region, out);
    }
  };
  const rows = [[Y0, 0], [G1 - GW, 0], [G1, GD], [G1 + GW, 0], [G2 - GW, 0], [G2, GD], [G2 + GW, 0], [Y1, 0]];
  wallStrip(reg.front, V(-SPAN, 0, OUT.z), V(SPAN, 0, OUT.z), Z, rows.slice(0, 5));
  wallStrip(reg.back, V(SPAN, 0, -OUT.z), V(-SPAN, 0, -OUT.z), nZ, rows);
  wallStrip(reg.left, V(-OUT.x, 0, -ENDSPAN), V(-OUT.x, 0, ENDSPAN), nX, rows);
  wallStrip(reg.right, V(OUT.x, 0, ENDSPAN), V(OUT.x, 0, -ENDSPAN), X, rows);

  // inner faces seen above the soil
  const yi = LEDGE - 0.004;
  box.quad([V(-IN.x, yi, -IN.z), V(IN.x, yi, -IN.z), V(IN.x, Y1, -IN.z), V(-IN.x, Y1, -IN.z)], reg.insB, Z);
  box.quad([V(IN.x, yi, -IN.z), V(IN.x, yi, IN.z), V(IN.x, Y1, IN.z), V(IN.x, Y1, -IN.z)], reg.insE, nX);
  const insL = { uv: (p) => reg.insE.uv(V(IN.x, p.y, -p.z)) };
  box.quad([V(-IN.x, yi, -IN.z), V(-IN.x, yi, IN.z), V(-IN.x, Y1, IN.z), V(-IN.x, Y1, -IN.z)], insL, X);
  // ledge in the gap, open top of the left end
  box.quad([V(-SPAN, LEDGE, OUT.z), V(SPAN, LEDGE, OUT.z), V(SPAN, LEDGE, IN.z), V(-SPAN, LEDGE, IN.z)], reg.ledge, Y);
  box.quad([V(-OUT.x, Y1, ENDSPAN), V(-OUT.x, Y1, -ENDSPAN), V(-IN.x, Y1, -ENDSPAN), V(-IN.x, Y1, ENDSPAN)], reg.topL, Y);
  // bottom: board edges and floor
  const flat = (x0, x1, z0, z1) => box.quad([V(x0, Y0, z0), V(x1, Y0, z0), V(x1, Y0, z1), V(x0, Y0, z1)], reg.under, nY);
  flat(-SPAN, SPAN, IN.z, OUT.z); flat(-SPAN, SPAN, -OUT.z, -IN.z);
  flat(-OUT.x, -IN.x, -ENDSPAN, ENDSPAN); flat(IN.x, OUT.x, -ENDSPAN, ENDSPAN);
  flat(-IN.x, IN.x, -IN.z, IN.z);

  // corner posts and shaped feet
  const ring = (cx, cz, h, y) => [V(cx - h, y, cz + h), V(cx + h, y, cz + h), V(cx + h, y, cz - h), V(cx - h, y, cz - h)];
  const sides = [Z, X, nZ, nX];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * POST.x, cz = sz * POST.z;
    const lo = ring(cx, cz, POST.h, 0.052), hi = ring(cx, cz, POST.h, Y1);
    const src = sx * sz > 0 ? (sx > 0 ? reg.post1 : reg.post0) : (sx > 0 ? reg.post0 : reg.post1);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const edge = V(0, 0, 0).subVectors(lo[j], lo[i]).normalize();
      const rg = { uv: (p) => src.uv(V(src.o.x + V(0, 0, 0).subVectors(p, lo[i]).dot(edge), p.y, src.o.z)) };
      box.quad([lo[i], lo[j], hi[j], hi[i]], rg, sides[i]);
    }
    if (sx < 0) {
      const top = { uv: (p) => reg.postTop.uv(V(reg.postTop.o.x + (p.x - cx) + POST.h, Y1, reg.postTop.o.z + (p.z - cz) - POST.h)) };
      box.quad(hi, top, Y);
    }
    const f0 = ring(cx, cz, 0.026, 0), f1 = ring(cx, cz, 0.031, 0.04), f2 = ring(cx, cz, POST.h, 0.052);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const edge = V(0, 0, 0).subVectors(f1[j], f1[i]).normalize();
      const rg = { uv: (p) => reg.foot.uv(V(reg.foot.o.x + V(0, 0, 0).subVectors(p, f1[i]).dot(edge), p.y, reg.foot.o.z)) };
      box.quad([f0[i], f0[j], f1[j], f1[i]], rg, sides[i]);
      box.quad([f1[i], f1[j], f2[j], f2[i]], rg, sides[i]);
    }
    const sole = { uv: (p) => reg.foot.uv(V(reg.foot.o.x + p.x - cx + 0.03, (p.z - cz + 0.03) * 0.5, reg.foot.o.z)) };
    box.quad(f0, sole, nY);
  }

  // cap rim, mitred; the left piece is gone
  const O = [[-CAP.x, CAP.z], [CAP.x, CAP.z], [CAP.x, -CAP.z], [-CAP.x, -CAP.z]];
  const I = O.map(([x, z]) => [x - Math.sign(x) * CAP.w, z - Math.sign(z) * CAP.w]);
  const P = (q, y) => V(q[0], y, q[1]);
  [[reg.capF, reg.lipF, Z], [reg.capR, reg.lipR, X], [reg.capB, reg.lipB, nZ]].forEach(([top, lip, out], i) => {
    const a = O[i], b = O[i + 1], c = I[i + 1], d = I[i];
    box.quad([P(a, CAP.y1), P(b, CAP.y1), P(c, CAP.y1), P(d, CAP.y1)], top, Y);
    box.quad([P(a, CAP.y0), P(b, CAP.y0), P(b, CAP.y1), P(a, CAP.y1)], lip, out);
    const inner = { uv: (p) => lip.uv(V(0, 0, 0).copy(p).addScaledVector(out, CAP.w)) };
    box.quad([P(d, CAP.y0), P(c, CAP.y0), P(c, CAP.y1), P(d, CAP.y1)], inner, out.clone().negate());
    const under = { uv: (p) => reg.capUnder.uv(V(out.x ? p.z * 2.5 : p.x, CAP.y0, CAP.z - CAP.w + Math.abs(out.x ? p.x : p.z) - (out.x ? CAP.x : CAP.z) + CAP.w)) };
    box.quad([P(a, CAP.y0), P(b, CAP.y0), P(c, CAP.y0), P(d, CAP.y0)], under, nY);
  });
  // bare mitre ends beside the missing piece
  for (const [k, sz] of [[0, 1], [3, -1]]) {
    const end = { uv: (p) => reg.mitre.uv(V(p.x, p.y, sz * p.z)) };
    box.quad([P(O[k], CAP.y0), P(I[k], CAP.y0), P(I[k], CAP.y1), P(O[k], CAP.y1)], end, V(-1, 0, -sz));
  }

  // the sprung board: still nailed at its left end, right end dropped and out
  const loose = new Mesher();
  {
    const y0 = G2 + GW, y1 = Y1 - 0.001, x0 = -SPAN, x1 = SPAN - 0.004;
    const c = [];
    for (const z of [IN.z, OUT.z]) c.push(V(x0, y0, z), V(x1 - 0.012, y0, z), V(x1, y1, z), V(x0, y1, z));
    const pivot = V(x0, (y0 + y1) / 2 - 0.004, OUT.z);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.09, -0.07, -0.145, "YZX"));
    const move = (p) => p.clone().sub(pivot).applyQuaternion(q).add(pivot).add(V(0.004, -0.003, 0.004));
    const m = c.map(move);
    const face = (ids, region, out, uvmap) => {
      const flatPts = ids.map((i) => c[i]);
      const uvs = flatPts.map((p) => region.uv(uvmap ? uvmap(p) : p));
      let order = [0, 1, 2, 3];
      const n = V(0, 0, 0).subVectors(flatPts[2], flatPts[0]).cross(V(0, 0, 0).subVectors(flatPts[3], flatPts[1]));
      if (n.dot(out) < 0) order = [3, 2, 1, 0];
      const [a, b, d, e] = order.map((i) => m[ids[i]]), [ua, ub, ud, ue] = order.map((i) => uvs[i]);
      loose.tri(a, b, d, [ua, ub, ud]); loose.tri(a, d, e, [ua, ud, ue]);
    };
    face([4, 5, 6, 7], reg.loose, Z);
    face([0, 1, 2, 3], reg.insB, nZ, (p) => V(p.x, p.y, -IN.z));
    face([3, 2, 6, 7], reg.ledge, Y, (p) => V(p.x, LEDGE, p.z));
    face([0, 1, 5, 4], reg.ledge, nY, (p) => V(p.x, LEDGE, p.z));
    face([1, 2, 6, 5], reg.mitre, X, (p) => V(-CAP.x + (p.z - IN.z) * 0.7, CAP.y0 + (p.y - y0) * 0.24, CAP.z - (p.z - IN.z) * 0.7));
    face([0, 3, 7, 4], reg.mitre, nX, (p) => V(-CAP.x + (p.z - IN.z) * 0.7, CAP.y0 + (p.y - y0) * 0.24, CAP.z - (p.z - IN.z) * 0.7));
  }

  // soil
  const soil = new Mesher();
  const xs = [-IN.x, -0.3, -0.19, -0.08, 0.03, 0.13, 0.23, 0.32, IN.x];
  const grid = xs.map((x) => [0, 1, 2, 3, 4].map((j) => soilPoint(x, j)));
  const normal = (i, j) => {
    const a = grid[Math.min(i + 1, xs.length - 1)][j], b = grid[Math.max(i - 1, 0)][j];
    const c = grid[i][Math.min(j + 1, 4)], d = grid[i][Math.max(j - 1, 0)];
    return V(0, 0, 0).subVectors(c, d).cross(V(0, 0, 0).subVectors(a, b)).normalize();
  };
  for (let i = 0; i + 1 < xs.length; i++) {
    for (let j = 0; j < 4; j++) {
      const ids = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
      const p = ids.map(([a, b]) => grid[a][b]), n = ids.map(([a, b]) => normal(a, b));
      const uv = p.map((q) => reg.soil.uv(q));
      soil.tri(p[0], p[1], p[2], [uv[0], uv[1], uv[2]], [n[0], n[1], n[2]]);
      soil.tri(p[0], p[2], p[3], [uv[0], uv[2], uv[3]], [n[0], n[2], n[3]]);
    }
    const a = grid[i][4], b = grid[i + 1][4];
    soil.quad([V(a.x, LEDGE, a.z), V(b.x, LEDGE, b.z), b, a], reg.skirt, Z);
  }

  // dead stalks and shrivelled leaves
  const stalks = new Mesher(), leaves = new Mesher();
  const tube = (pts, r0) => {
    const rings = pts.map((p, k) => {
      const dir = V(0, 0, 0).subVectors(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]).normalize();
      const u = V(0, 0, 1).cross(dir).normalize(), v = dir.clone().cross(u);
      const r = r0 * (1 - 0.7 * k / (pts.length - 1));
      return [0, 1, 2].map((s) => {
        const a = (s / 3) * Math.PI * 2 + 0.5;
        const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
        return { p: p.clone().addScaledVector(n, r), n };
      });
    });
    for (let k = 0; k + 1 < pts.length; k++) for (let s = 0; s < 3; s++) {
      const t = (s + 1) % 3, last = k + 2 === pts.length;
      const uv = (a, b) => reg.stem.uv(V(a * 0.01, b * 0.06, 0));
      const A = rings[k][s], B = rings[k][t], C = rings[k + 1][t], D = rings[k + 1][s];
      if (last) {
        const tip = pts[k + 1];
        stalks.tri(A.p, B.p, tip, [uv(s, k), uv(s + 1, k), uv(s + 0.5, k + 1)], [A.n, B.n, A.n]);
      } else {
        stalks.tri(A.p, B.p, C.p, [uv(s, k), uv(s + 1, k), uv(s + 1, k + 1)], [A.n, B.n, C.n]);
        stalks.tri(A.p, C.p, D.p, [uv(s, k), uv(s + 1, k + 1), uv(s, k + 1)], [A.n, C.n, D.n]);
      }
    }
  };
  const leaf = (at, dir, len, wid) => {
    const d = V(...dir).normalize();
    const side = d.clone().cross(V(0.25, 0.35, 1)).normalize();
    const along = (t, s) => at.clone().addScaledVector(d, len * t).addScaledVector(side, wid * s)
      .add(V(0, -len * 0.55 * t * t, Math.abs(s) * 0.006));
    const ring = [[0, 0], [0.28, 0.85], [0.62, 0.8], [1, 0.1], [0.68, -1], [0.3, -0.65]];
    const pts = ring.map(([t, s]) => along(t, s));
    const uvs = ring.map(([t, s]) => reg.leaf.uv(V(0.03 + s * 0.028, t * 0.058, 0)));
    for (const [a, b, c] of [[0, 1, 5], [5, 1, 4], [1, 2, 4], [4, 2, 3]])
      leaves.tri(pts[a], pts[b], pts[c], [uvs[a], uvs[b], uvs[c]]);
  };
  const plant = (x, z, offs, r, lv = []) => {
    const y = soilHeight(x, z) - 0.006;
    const pts = [V(x, y, z), ...offs.map(([a, b, c]) => V(x + a, y + b, z + c))];
    tube(pts, r);
    for (const [k, dir, len] of lv) leaf(pts[k], dir, len, len * 0.2);
  };
  plant(-0.25, -0.03, [[-0.008, 0.085, 0.004], [-0.028, 0.155, 0.012], [-0.075, 0.19, 0.02]], 0.0065,
    [[1, [1, -0.3, 0.5], 0.062], [2, [-0.4, -0.7, 0.5], 0.055]]);
  plant(-0.215, -0.045, [[0.014, 0.07, -0.006], [0.045, 0.125, -0.01], [0.052, 0.17, -0.012]], 0.0055,
    [[2, [0.7, -0.4, 0.6], 0.05]]);
  plant(-0.04, 0.02, [[0.006, 0.072, 0.014], [0.03, 0.11, 0.05], [0.075, 0.088, 0.108]], 0.006,
    [[2, [-0.7, -0.5, 0.4], 0.058], [3, [0.3, -1, 0.3], 0.042]]);
  plant(0.11, -0.055, [[-0.006, 0.09, 0], [0.004, 0.165, 0.004], [0.04, 0.2, 0.008]], 0.0055,
    [[1, [-1, -0.2, 0.6], 0.055], [3, [0.8, -0.7, 0.2], 0.045]]);
  plant(-0.33, 0.045, [[-0.02, 0.05, 0.012], [-0.05, 0.07, 0.035], [-0.095, 0.056, 0.05]], 0.0048);
  plant(0.19, -0.02, [[0.01, 0.04, 0.004], [0.014, 0.078, 0.006]], 0.0048);

  const body = new THREE.Group();
  body.add(box.mesh("box", mat), loose.mesh("loose board", mat), soil.mesh("soil", mat),
    stalks.mesh("stalks", mat), leaves.mesh("leaves", thin));
  body.rotation.y = THREE.MathUtils.degToRad(15);
  const group = new THREE.Group();
  group.name = "planter box";
  group.add(body);
  return group;
}
