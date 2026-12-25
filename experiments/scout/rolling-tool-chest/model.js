import * as THREE from "three";

// Rolling tool chest: six drawers, lipped top, push handle, four casters.
// Cabinet coordinates: ground y=0 on good casters, front +Z. The whole chest is
// then tipped onto its three lowest wheels (front-left caster folded under).

const TEX = 1024;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- cabinet sizes ----
const HW = 0.33, ZB = -0.22, ZF = 0.212, Y0 = 0.135, Y1 = 0.912;   // body
const TW = 0.34, TZ = 0.228, TOP = 0.94, FLOOR = 0.927, LIP = 0.016; // top tray
const OX = 0.308, OY0 = 0.160, OY1 = 0.905, ZBK = 0.196, ZD = 0.220; // drawer opening
const DX = 0.303;
const DRAWERS = [ // [bottom, top], top drawer first
  [0.828, 0.898], [0.737, 0.821], [0.631, 0.730],
  [0.505, 0.624], [0.355, 0.498], [0.167, 0.348],
];
const OPEN = 2, MISSING = 4, PULL_OUT = 0.18;

// ---- atlas regions (canvas pixels) ----
const R = {
  front: { x: 2, y: 2, s: 640 },
  right: { x: 430, y: 2, s: 600 },
  left: { x: 700, y: 2, s: 600 },
  back: { x: 430, y: 476, s: 420 },
  top: { x: 2, y: 506, s: 600 },
  lipF: { x: 2, y: 788, w: 410, h: 20 },
  lipB: { x: 2, y: 814, w: 410, h: 20 },
  lipS: { x: 2, y: 840, w: 276, h: 20 },
  lipIn: { x: 286, y: 840, w: 130, h: 20 },
  pull: [0, 1, 2].map((i) => ({ x: 2, y: 868 + i * 46, w: 360, h: 40 })),
  edge: { x: 372, y: 872, w: 380, h: 36 },
  cavity: { x: 716, y: 482, w: 144, h: 144 },
  tray: { x: 716, y: 636, w: 144, h: 110 },
  steel: { x: 716, y: 756, w: 200, h: 60 },
  black: { x: 716, y: 826, w: 130, h: 60 },
  wheel: { x: 872, y: 482, w: 140, h: 140 },
  tread: { x: 872, y: 634, w: 140, h: 56 },
};

// ================= texture =================
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y) => (noise(x, y) * 4 + noise(x * 2.1 + 7, y * 2.1 + 3) * 2 + noise(x * 4.3 + 13, y * 4.3 + 11)) / 7;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, a) => [c[0] + (d[0] - c[0]) * a, c[1] + (d[1] - c[1]) * a, c[2] + (d[2] - c[2]) * a];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

const RED = hex(0x6f3a33), FADE = hex(0x744841), RUST = hex(0x533a2a), RUST2 = hex(0x705038);
const STEEL = hex(0x75726c), PULL = hex(0x7b7973), GREASE = hex(0x2c221d), DUST = hex(0x857e74);
const BLACK = hex(0x393836), IRON = hex(0x55524d);

// plain paint: fine grain plus a slow soft unevenness, u,v in metres
function paint(u, v, px, py) {
  let c = mix(RED, FADE, smooth(0.35, 0.8, fbm(u * 6 + 3, v * 5)) * 0.8);
  const k = 1 + (fbm(u * 11, v * 9 + 20) - 0.5) * 0.12 + (noise(px / 1.7, py / 1.7) - 0.5) * 0.075;
  return mul(c, k);
}
// lay rust over c with strength a
function rust(c, u, v, a, px, py) {
  if (a <= 0) return c;
  let r = mix(RUST, RUST2, smooth(0.3, 0.75, fbm(u * 45 + 9, v * 45)));
  r = mul(r, 1 + (noise(px / 2.3, py / 2.3) - 0.5) * 0.16);
  if (noise(px / 2 + 40, py / 2) > 0.74) r = mul(r, 0.86);
  // thin stain halo round the solid rust
  const halo = smooth(0, 0.45, a) * 0.55;
  c = mix(c, RUST2, halo);
  return mix(c, r, smooth(0.25, 0.95, a));
}
// ragged band rising from the foot of the body
function footBand(u, y, seed) {
  const h = 0.028 + 0.04 * Math.pow(fbm(u * 9 + seed, 1.7), 2) + 0.008 * fbm(u * 38 + seed, 4);
  const d = y - Y0 - h + (fbm(u * 70 + seed, y * 70) - 0.5) * 0.026;
  return smooth(0.014, -0.012, d);
}
// thin brown film along a drawer's lower edge, thickest in the corner, fading out
function cornerFilm(x, y, side, lo, hi, reach, rise, seed) {
  const along = DX - side * x, up = y - lo;
  if (up < -0.004 || up > hi - lo || along < -0.028) return 0;
  const n = fbm(x * 55 + seed, y * 55) - 0.5;
  const t = clamp(1 - Math.max(0, along) / reach);       // fades away from the corner
  const low = 0.006 + 0.027 * t * t;                     // band on the lower edge
  const a = smooth(1.7, 0.0, Math.max(0, up) / low + n * 0.9) * smooth(0, 0.55, t);
  const u = clamp(1 - Math.max(0, up) / rise);           // fades going up the corner
  const b = smooth(1.7, 0.0, Math.max(0, along) / (0.004 + 0.017 * u) + n * 0.9) * smooth(0, 0.6, u);
  return Math.min(1, Math.max(a, b) * 1.05) * 0.93;
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const D = img.data;
  const put = (px, py, c) => {
    const i = (py * TEX + px) * 4;
    D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
  };
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) put(x, y, mul(RED, 1 + (noise(x / 1.7, y / 1.7) - 0.5) * 0.07));

  const fill = (x0, y0, w, h, fn) => {
    for (let py = y0 - 2; py < y0 + h + 2; py++) for (let px = x0 - 2; px < x0 + w + 2; px++) {
      if (px < 0 || py < 0 || px >= TEX || py >= TEX) continue;
      put(px, py, fn((px + 0.5 - x0) / w, (py + 0.5 - y0) / h, px, py));
    }
  };

  // ---- front: frame and drawer faces in cabinet x,y ----
  {
    const r = R.front, w = Math.round(HW * 2 * r.s), h = Math.round((Y1 - Y0) * r.s);
    fill(r.x, r.y, w, h, (a, b, px, py) => {
      const x = -HW + a * HW * 2, y = Y1 - b * (Y1 - Y0);
      let c = paint(x, y, px, py);
      // soft light and shade on drawer edges
      DRAWERS.forEach(([lo, hi], i) => {
        if (i === MISSING || y < lo || y > hi || Math.abs(x) > DX) return;
        c = mix(c, [190, 150, 135], smooth(0.005, 0, hi - y) * 0.3);
        c = mul(c, 1 - smooth(0.006, 0, y - lo) * 0.25);
        // greasy handling under the pull, heavier where the hand goes
        const gx = [0.05, -0.04, 0.02, -0.07, 0, 0.04][i];
        const n = fbm(x * 28 + i * 5, y * 40);
        const d = Math.hypot((x - gx) / 0.17, (y - (hi - 0.03)) / (i === 5 ? 0.06 : 0.042));
        c = mix(c, GREASE, smooth(1.4, 0.2, d + (n - 0.5) * 1.3) * 0.58);
      });
      let q = footBand(x, y, 0);
      let film = 0;
      // [drawer, side, reach along the edge, rise up the corner]
      [[5, -1, 0.21, 0.09], [5, 1, 0.14, 0.07], [3, 1, 0.19, 0.085],
       [1, -1, 0.15, 0.06], [OPEN, 1, 0.13, 0.06], [3, -1, 0.09, 0.05],
      ].forEach(([i, side, reach, rise], k) => {
        const [lo, hi] = DRAWERS[i];
        film = Math.max(film, cornerFilm(x, y, side, lo, hi, reach, rise, k * 17 + 2));
      });
      if (film > 0) {
        let r = mix(hex(0x50392a), RUST2, smooth(0.35, 0.7, fbm(x * 30 + 9, y * 30)));
        r = mul(r, 1 + (noise(px / 2.3, py / 2.3) - 0.5) * 0.14);
        c = mix(c, r, film);
      }
      return rust(c, x, y, q, px, py);
    });
  }

  // ---- sides: u = cabinet z ----
  for (const [key, sign] of [["right", 1], ["left", -1]]) {
    const r = R[key], w = Math.round((ZF - ZB) * r.s), h = Math.round((Y1 - Y0) * r.s);
    fill(r.x, r.y, w, h, (a, b, px, py) => {
      const z = sign > 0 ? ZF - a * (ZF - ZB) : ZB + a * (ZF - ZB);
      const y = Y1 - b * (Y1 - Y0);
      let c = paint(z + sign * 3, y, px, py);
      // pressed seam near each upright fold
      const e = Math.min(z - ZB, ZF - z);
      c = mul(c, 1 - smooth(0.004, 0, Math.abs(e - 0.02)) * 0.16);
      c = mix(c, [190, 150, 135], smooth(0.003, 0, Math.abs(e - 0.025)) * 0.12);
      c = mul(c, 1 - smooth(0.012, 0, Y1 - y) * 0.22);
      if (sign > 0) for (const hz of [-0.135, 0.135]) {
        const d = Math.hypot(z - hz, y - 0.80);
        if (d < 0.033) {
          c = mul(c, 1 - smooth(0.033, 0.024, d) * smooth(0.02, 0.026, d) * 0.35);
          c = mix(c, PULL, smooth(0.0255, 0.0225, d));
          c = mix(c, GREASE, smooth(0.022, 0.01, d) * 0.4);
        }
      }
      let q = footBand(z, y, sign > 0 ? 31 : 57);
      const corner = sign > 0 ? ZB : ZF;
      q = Math.max(q, smooth(1.2, 0.4, Math.hypot((z - corner) / 0.075, (y - Y0) / 0.12) + (fbm(z * 50, y * 50) - 0.5) * 1.3));
      return rust(c, z, y, q, px, py);
    });
  }

  // ---- back ----
  {
    const r = R.back, w = Math.round(HW * 2 * r.s), h = Math.round((Y1 - Y0) * r.s);
    fill(r.x, r.y, w, h, (a, b, px, py) => {
      const x = HW - a * HW * 2, y = Y1 - b * (Y1 - Y0);
      let c = paint(x + 9, y, px, py);
      c = mul(c, 1 - smooth(0.005, 0, Math.abs(Math.abs(x) - 0.30)) * 0.15);
      return rust(c, x, y, footBand(x, y, 83), px, py);
    });
  }

  // paint rubbed to steel along an edge; e = distance from the edge in metres
  const rub = (c, e, along, seed, px, py) => {
    const wd = -0.0035 + 0.019 * Math.pow(fbm(along * 13 + seed, 2.5), 2);
    const d = e - wd + (fbm(along * 90 + seed, e * 200) - 0.5) * 0.008;
    c = mix(c, hex(0x624a40), smooth(0.007, 0, d) * 0.7);
    return mix(c, mul(STEEL, 1 + (noise(px / 2, py / 2) - 0.5) * 0.1), smooth(0.002, -0.003, d));
  };

  // ---- top tray seen from above ----
  {
    const r = R.top, w = Math.round(TW * 2 * r.s), h = Math.round(TZ * 2 * r.s);
    fill(r.x, r.y, w, h, (a, b, px, py) => {
      const x = -TW + a * TW * 2, z = -TZ + b * TZ * 2;
      let c = paint(x + 5, z + 2, px, py);
      const ex = TW - Math.abs(x), ez = TZ - Math.abs(z), e = Math.min(ex, ez);
      if (e > LIP) {
        const inner = e - LIP;
        const haze = 0.1 + smooth(0.06, 0, inner) * 0.2 + (fbm(x * 9, z * 9) - 0.5) * 0.18;
        c = mix(c, DUST, clamp(haze));
        c = mul(c, 1 - smooth(0.012, 0, inner) * 0.28);
      }
      return rub(c, e, ex < ez ? z : x, ex < ez ? 40 : 11, px, py);
    });
  }
  for (const [key, len, seed] of [["lipF", TW * 2, 11], ["lipB", TW * 2, 23], ["lipS", TZ * 2, 40]]) {
    const r = R[key];
    fill(r.x, r.y, r.w, r.h, (a, b, px, py) => {
      const u = -len / 2 + a * len, down = b * (TOP - Y1);
      let c = paint(u, down + 4, px, py);
      c = mul(c, 1 - smooth(0.55, 1, b) * 0.22);
      c = rub(c, down, u, seed, px, py);
      // worn corners
      return rub(c, len / 2 - Math.abs(u), down * 4, seed + 5, px, py);
    });
  }
  { const r = R.lipIn; fill(r.x, r.y, r.w, r.h, (a, b, px, py) => mul(paint(a, b * 0.02, px, py), 0.72 - b * 0.12)); }

  // ---- pulls: v 0..0.4 top, 0.4..0.75 face, 0.75..1 underside ----
  R.pull.forEach((r, k) => fill(r.x, r.y, r.w, r.h, (a, b, px, py) => {
    const x = a * 0.58;
    let c = mul(PULL, 1 + (noise(px / 1.7, py / 1.7) - 0.5) * 0.07 + (fbm(x * 14 + k * 9, b * 3) - 0.5) * 0.14);
    if (b < 0.4) c = mul(c, 0.95);
    c = mix(c, [176, 172, 162], smooth(0.09, 0, Math.abs(b - 0.42)) * 0.45);
    if (b > 0.75) c = mul(c, 0.55);
    const gx = 0.29 + [0.05, -0.05, 0.02][k];
    const d = Math.abs(x - gx) / 0.17 + (fbm(x * 30 + k, b * 4) - 0.5) * 1.1;
    c = mix(c, GREASE, smooth(1.3, 0.2, d) * 0.62);
    const end = Math.min(x, 0.58 - x) + (fbm(x * 90, b * 9 + k) - 0.5) * 0.04;
    return mix(c, RUST2, smooth(0.05, 0.0, end) * 0.75);
  }));

  { const r = R.edge; fill(r.x, r.y, r.w, r.h, (a, b, px, py) => {
    const c = mul(paint(a * 0.6, b * 0.03, px, py), 0.8);
    return rust(c, a * 0.6, b * 0.03, smooth(0.62, 0.8, fbm(a * 9, b * 3 + 8)) * 0.8, px, py);
  }); }

  // ---- dim interiors: v = 0 at the mouth, 1 deep inside ----
  { const r = R.cavity; fill(r.x, r.y, r.w, r.h, (a, b, px, py) => {
    let c = mix(hex(0x42302b), hex(0x1d1716), smooth(0, 0.8, b));
    c = mul(c, 1 + (noise(px / 2, py / 2) - 0.5) * 0.09 + (fbm(a * 5, b * 5) - 0.5) * 0.25);
    return mix(c, RUST, smooth(0.55, 0.8, fbm(a * 6 + 4, b * 6)) * 0.45);
  }); }
  { const r = R.tray; fill(r.x, r.y, r.w, r.h, (a, b, px, py) => {
    // grey-red inside of the pulled drawer, darker toward the cabinet (b=1)
    let c = mix(hex(0x66453e), hex(0x2f221f), smooth(0.2, 1, b));
    c = mul(c, 1 + (noise(px / 2, py / 2) - 0.5) * 0.08 + (fbm(a * 7, b * 5) - 0.5) * 0.2);
    const e = Math.min(a, 1 - a, b) + (fbm(a * 14, b * 14) - 0.5) * 0.12;
    c = mix(c, DUST, smooth(0.2, 0, e) * 0.22 * (1 - b));
    return mix(c, RUST, smooth(0.14, 0.0, e) * 0.5);
  }); }

  // ---- bare steel, black iron, rubber ----
  { const r = R.steel; fill(r.x, r.y, r.w, r.h, (a, b, px, py) => {
    let c = mul(hex(0x76736d), 1 + (noise(px / 1.7, py / 1.7) - 0.5) * 0.08 + (fbm(a * 12, b * 4) - 0.5) * 0.16);
    c = mix(c, GREASE, smooth(0.3, 0.05, Math.abs(a - 0.5) + (fbm(a * 20, b * 6) - 0.5) * 0.25) * 0.55);
    const end = Math.min(a, 1 - a) + (fbm(a * 30, b * 8) - 0.5) * 0.14;
    return mix(c, RUST2, smooth(0.2, 0.02, end) * 0.8);
  }); }
  { const r = R.black; fill(r.x, r.y, r.w, r.h, (a, b, px, py) => {
    let c = mul(IRON, 1 + (noise(px / 1.7, py / 1.7) - 0.5) * 0.09 + (fbm(a * 8, b * 4) - 0.5) * 0.2);
    return mix(c, RUST, smooth(0.45, 0.75, fbm(a * 6 + 2, b * 3) + (b - 0.5) * 0.3) * 0.7);
  }); }
  { const r = R.wheel; fill(r.x, r.y, r.w, r.h, (a, b, px, py) => {
    const d = Math.hypot(a - 0.5, b - 0.5) * 2;
    let c = mul(BLACK, 1 + (noise(px / 2, py / 2) - 0.5) * 0.1 + (fbm(a * 6, b * 6) - 0.5) * 0.16);
    c = mix(c, [118, 112, 104], smooth(0.05, 0, Math.abs(d - 0.93)) * 0.25);
    c = mul(c, 1 - smooth(0.07, 0, Math.abs(d - 0.66)) * 0.4);
    if (d < 0.6) {
      c = mul(IRON, 1.12 + (noise(px / 2, py / 2) - 0.5) * 0.12 - smooth(0.4, 0.6, d) * 0.25);
      c = mix(c, RUST2, smooth(0.45, 0.72, fbm(a * 9, b * 9)) * 0.7);
    }
    c = mix(c, [150, 145, 135], smooth(0.2, 0.15, d) * 0.6);
    return mul(c, 1 - smooth(0.09, 0.05, d) * 0.45);
  }); }
  { const r = R.tread; fill(r.x, r.y, r.w, r.h, (a, b, px, py) => {
    let c = mul(BLACK, 1 + (noise(px / 2, py / 2) - 0.5) * 0.1 + (fbm(a * 9, b * 4) - 0.5) * 0.18);
    c = mix(c, [120, 112, 100], smooth(0.35, 0.05, Math.abs(b - 0.5) + (fbm(a * 14, b * 8) - 0.5) * 0.5) * 0.18);
    return mul(c, 1 - smooth(0.06, 0, Math.min(b, 1 - b) - 0.1) * 0.15);
  }); }

  ctx.putImageData(img, 0, 0);

  // small worn maker's plate on the deep bottom drawer
  {
    const r = R.front, X = (x) => r.x + (x + HW) * r.s, Y = (y) => r.y + (Y1 - y) * r.s;
    const cx = X(-0.17), cy = Y(0.256), w = 0.072 * r.s, h = 0.036 * r.s;
    ctx.fillStyle = "rgba(40,26,22,0.45)";
    ctx.fillRect(cx - w / 2 + 1, cy - h / 2 + 2, w, h);
    ctx.fillStyle = "#8a857a";
    ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.fillStyle = "#38332e";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("No 6", cx, cy + 1);
    for (let i = 0; i < 260; i++) {
      const px = cx - w / 2 + hash(i, 3) * w, py = cy - h / 2 + Math.pow(hash(i, 5), 0.6) * h;
      ctx.fillStyle = hash(i, 9) > 0.5 ? "rgba(95,70,54,0.28)" : "rgba(138,133,122,0.3)";
      ctx.fillRect(px, py, 2.5, 2);
    }
  }

  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ================= geometry =================
class Build {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // one triangle; normals ns (per corner) or flat; wound to face `out`
  tri(pts, uvs, out, ns) {
    const f = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    let order = [0, 1, 2];
    if (f.dot(out) < 0) { order = [0, 2, 1]; f.negate(); }
    for (const i of order) {
      const q = pts[i], n = ns ? ns[i] : f;
      this.p.push(q.x, q.y, q.z);
      this.n.push(n.x, n.y, n.z);
      this.u.push(uvs[i][0] / TEX, 1 - uvs[i][1] / TEX);
    }
  }
  // convex polygon, corners in order; uv(point, i) gives canvas pixels
  face(pts, out, uv, ns) {
    const t = pts.map(uv);
    for (let i = 1; i < pts.length - 1; i++) {
      this.tri([pts[0], pts[i], pts[i + 1]], [t[0], t[i], t[i + 1]], out, ns && [ns[0], ns[i], ns[i + 1]]);
    }
  }
  mesh(name, material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name;
    return m;
  }
}

const uvFront = (p) => [R.front.x + (p.x + HW) * R.front.s, R.front.y + (Y1 - p.y) * R.front.s];
const uvRight = (p) => [R.right.x + (ZF - p.z) * R.right.s, R.right.y + (Y1 - p.y) * R.right.s];
const uvLeft = (p) => [R.left.x + (p.z - ZB) * R.left.s, R.left.y + (Y1 - p.y) * R.left.s];
const uvBack = (p) => [R.back.x + (HW - p.x) * R.back.s, R.back.y + (Y1 - p.y) * R.back.s];
const uvTop = (p) => [R.top.x + (p.x + TW) * R.top.s, R.top.y + (p.z + TZ) * R.top.s];
// quad stretched over a region: corners given as (0,0) (1,0) (1,1) (0,1)
const inRect = (r, st = [[0, 0], [1, 0], [1, 1], [0, 1]]) => (_, i) => [r.x + st[i][0] * r.w, r.y + st[i][1] * r.h];

const rectZ = (x0, x1, y0, y1, z) => [V(x0, y1, z), V(x1, y1, z), V(x1, y0, z), V(x0, y0, z)];
const rectY = (x0, x1, z0, z1, y) => [V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)];
const rectX = (z0, z1, y0, y1, x) => [V(x, y1, z0), V(x, y1, z1), V(x, y0, z1), V(x, y0, z0)];

const PX = V(1, 0, 0), NX = V(-1, 0, 0), PY = V(0, 1, 0), NY = V(0, -1, 0), PZ = V(0, 0, 1), NZ = V(0, 0, -1);

function topTray(b) {
  const o = [[-TW, -TZ], [TW, -TZ], [TW, TZ], [-TW, TZ]];
  const inn = [[-TW + LIP, -TZ + LIP], [TW - LIP, -TZ + LIP], [TW - LIP, TZ - LIP], [-TW + LIP, TZ - LIP]];
  const body = [[-HW, ZB], [HW, ZB], [HW, ZF], [-HW, ZF]];
  const dirs = [NZ, PX, PZ, NX];
  const strips = [R.lipB, R.lipS, R.lipF, R.lipS];
  const P = (c, y) => V(c[0], y, c[1]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    // outer wall: texture left to right as seen from outside
    b.face([P(o[i], TOP), P(o[j], TOP), P(o[j], Y1), P(o[i], Y1)], dirs[i], inRect(strips[i], [[1, 0], [0, 0], [0, 1], [1, 1]]));
    b.face([P(o[i], TOP), P(o[j], TOP), P(inn[j], TOP), P(inn[i], TOP)], PY, uvTop);
    b.face([P(inn[i], TOP), P(inn[j], TOP), P(inn[j], FLOOR), P(inn[i], FLOOR)], dirs[i].clone().negate(), inRect(R.lipIn));
    b.face([P(o[i], Y1), P(o[j], Y1), P(body[j], Y1), P(body[i], Y1)], NY, inRect(R.lipIn));
  }
  b.face(inn.map((c) => P(c, FLOOR)), PY, uvTop);
}

function carcass(b) {
  b.face(rectX(ZB, ZF, Y0, Y1, HW), PX, uvRight);
  b.face(rectX(ZB, ZF, Y0, Y1, -HW), NX, uvLeft);
  b.face(rectZ(-HW, HW, Y0, Y1, ZB), NZ, uvBack);
  b.face(rectY(-HW, HW, ZB, ZF, Y0), NY, inRect(R.black));
  // front frame round the opening, and its reveal
  const o = rectZ(-HW, HW, Y0, Y1, ZF), i = rectZ(-OX, OX, OY0, OY1, ZF), k = rectZ(-OX, OX, OY0, OY1, ZBK);
  const inward = [NY, NX, PY, PX];
  for (let e = 0; e < 4; e++) {
    const f = (e + 1) % 4;
    b.face([o[e], o[f], i[f], i[e]], PZ, uvFront);
    b.face([i[e], i[f], k[f], k[e]], inward[e], inRect(R.edge));
  }
  // dim backing seen through the drawer gaps, open where a front is missing
  const [lo, hi] = DRAWERS[MISSING], m0 = lo - 0.0035, m1 = hi + 0.0035;
  const dim = (r0, r1) => inRect(R.cavity, [[0, r0], [1, r0], [1, r1], [0, r1]]);
  b.face(rectZ(-OX, OX, m1, OY1, ZBK), PZ, dim(0.85, 1));
  b.face(rectZ(-OX, OX, OY0, m0, ZBK), PZ, dim(0.85, 1));
  // the empty slot
  const zd = -0.17;
  b.face(rectZ(-OX, OX, m0, m1, zd), PZ, dim(0.72, 1));
  const run = inRect(R.cavity, [[0, 0], [0, 1], [1, 1], [1, 0]]);
  for (const s of [-1, 1]) {
    b.face([V(s * OX, m1, ZBK), V(s * OX, m1, zd), V(s * OX, m0, zd), V(s * OX, m0, ZBK)], V(-s, 0, 0), run);
  }
  b.face([V(-OX, m1, ZBK), V(-OX, m1, zd), V(OX, m1, zd), V(OX, m1, ZBK)], NY, run);
  b.face([V(-OX, m0, ZBK), V(-OX, m0, zd), V(OX, m0, zd), V(OX, m0, ZBK)], PY, run);
  // its two runners
  const ry0 = lo + 0.062, ry1 = lo + 0.084, z1 = ZF - 0.004;
  const st = (v0, v1) => inRect(R.steel, [[0.05, v0], [0.95, v0], [0.95, v1], [0.05, v1]]);
  for (const s of [-1, 1]) {
    const xa = s * OX, xb = s * (OX - 0.022);
    b.face([V(xb, ry1, z1), V(xb, ry1, zd), V(xb, ry0, zd), V(xb, ry0, z1)], V(-s, 0, 0), st(0, 0.6));
    b.face([V(xa, ry1, z1), V(xa, ry1, zd), V(xb, ry1, zd), V(xb, ry1, z1)], PY, st(0.2, 0.8));
    b.face([V(xa, ry0, z1), V(xa, ry0, zd), V(xb, ry0, zd), V(xb, ry0, z1)], NY, st(0.4, 1));
    b.face([V(xa, ry1, z1), V(xb, ry1, z1), V(xb, ry0, z1), V(xa, ry0, z1)], PZ, st(0, 0.5));
  }
}

// drawer front panel plus its folded pull; z = front face
function drawerFront(b, i, z, depth, open) {
  const [lo, hi] = DRAWERS[i];
  const shift = open ? (p) => uvFront(p) : uvFront;
  b.face(rectZ(-DX, DX, lo, hi, z), PZ, shift);
  const zb = z - depth;
  // closed fronts have their edges shaded into the dark gaps
  const side = open ? inRect(R.edge) : inRect(R.lipIn, [[0, 0.7], [1, 0.7], [1, 1], [0, 1]]);
  const gap = open ? side : inRect(R.cavity, [[0, 0.55], [1, 0.55], [1, 0.8], [0, 0.8]]);
  b.face(rectY(-DX, DX, zb, z, hi), PY, gap);
  b.face(rectY(-DX, DX, zb, z, lo), NY, gap);
  b.face(rectX(zb, z, lo, hi, -DX), NX, side);
  b.face(rectX(zb, z, lo, hi, DX), PX, side);
  if (open) b.face(rectZ(-DX, DX, lo, hi, zb), NZ, inRect(R.tray, [[0, 0.2], [1, 0.2], [1, 0.6], [0, 0.6]]));
  // pull
  const X = 0.29, top = hi - 0.006, r = R.pull[i % 3];
  const prof = [[0, 0], [0.021, -0.003], [0.021, -0.019], [0, -0.010]];
  const at = (x, k) => V(x, top + prof[k][1], z + prof[k][0]);
  const vs = [0.02, 0.4, 0.75, 0.98];
  const outs = [V(0, 1, 0.14), PZ, V(0, -1, 0.43)];
  for (let k = 0; k < 3; k++) {
    b.face([at(-X, k), at(X, k), at(X, k + 1), at(-X, k + 1)], outs[k],
      inRect(r, [[0, vs[k]], [1, vs[k]], [1, vs[k + 1]], [0, vs[k + 1]]]));
  }
  for (const s of [-1, 1]) {
    b.face([0, 1, 2, 3].map((k) => at(s * X, k)), V(s, 0, 0),
      inRect(r, [[0.08, 0.1], [0.11, 0.1], [0.11, 0.7], [0.08, 0.7]]));
  }
}

// the box of the pulled-out drawer: thin walls, open top
function drawerBox(b) {
  const [lo, hi] = DRAWERS[OPEN];
  const xo = 0.292, xi = 0.283, y0 = lo + 0.007, yf = lo + 0.015, y1 = hi - 0.017;
  const z0 = ZBK, z1 = ZD + PULL_OUT - 0.02;
  const floorUv = inRect(R.tray, [[0, 1], [1, 1], [1, 0], [0, 0]]);
  for (const s of [-1, 1]) {
    b.face(rectX(z0, z1, y0, y1, s * xo), V(s, 0, 0), inRect(R.edge));
    b.face([V(s * xi, y1, z0), V(s * xi, y1, z1), V(s * xi, yf, z1), V(s * xi, yf, z0)], V(-s, 0, 0),
      inRect(R.tray, [[0, 0.9], [1, 0.25], [1, 0.55], [0, 1]]));
    b.face([V(s * xi, y1, z0), V(s * xo, y1, z0), V(s * xo, y1, z1), V(s * xi, y1, z1)], PY,
      inRect(R.steel, [[0.1, 0.1], [0.2, 0.1], [0.2, 0.9], [0.1, 0.9]]));
  }
  b.face(rectY(-xo, xo, z0, z1, y0), NY, inRect(R.edge));
  b.face(rectY(-xi, xi, z0, z1, yf), PY, floorUv);
}

// round push handle on the right side
function handle(b) {
  const y = 0.80, rad = 0.0115, N = 8;
  const path = [[0.33, -0.135], [0.366, -0.135], [0.385, -0.116], [0.385, 0.116], [0.366, 0.135], [0.33, 0.135]]
    .map(([x, z]) => V(x, y, z));
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const rings = path.map((p, i) => {
    const a = i > 0 ? p.clone().sub(path[i - 1]).normalize() : path[1].clone().sub(p).normalize();
    const c = i < path.length - 1 ? path[i + 1].clone().sub(p).normalize() : a;
    const t = a.clone().add(c).normalize();
    const side = V(0, 1, 0).cross(t).normalize();
    const miter = 1 / Math.max(0.5, t.dot(a));
    return Array.from({ length: N }, (_, k) => {
      const g = (k / N) * Math.PI * 2;
      const n = side.clone().multiplyScalar(Math.cos(g)).add(V(0, Math.sin(g), 0));
      const q = p.clone().addScaledVector(side, Math.cos(g) * rad * miter).add(V(0, Math.sin(g) * rad, 0));
      return { q, n };
    });
  });
  const r = R.steel;
  for (let i = 0; i < path.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      const j = (k + 1) % N;
      const c = [rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]];
      const uv = [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]].map(([a, m]) =>
        [r.x + (len[a] / len[len.length - 1]) * r.w, r.y + (m / N) * r.h]);
      const out = c[0].n.clone().add(c[1].n);
      for (const tri of [[0, 1, 2], [0, 2, 3]]) {
        b.tri(tri.map((m) => c[m].q), tri.map((m) => uv[m]), out, tri.map((m) => c[m].n));
      }
    }
  }
}

// a swivel caster, pivot on the y axis; fold > 0 bends fork and wheel inward
const WR = 0.05, WH = 0.019, AXLE_Y = 0.05, TRAIL = -0.022;
function caster(x, z, yaw, fold) {
  const pivot = V(0, 0.104, 0);
  const yawQ = new THREE.Quaternion().setFromAxisAngle(PY, yaw);
  const foldQ = new THREE.Quaternion().setFromAxisAngle(PZ, fold);
  const base = V(x, 0, z);
  const fix = (p) => p.clone().applyQuaternion(yawQ).add(base);
  const bent = (p) => p.clone().sub(pivot).applyQuaternion(foldQ).add(pivot).applyQuaternion(yawQ).add(base);
  const dir = (d) => d.clone().applyQuaternion(foldQ).applyQuaternion(yawQ);
  const b = new Build();
  const black = (u0, u1, v0, v1) => inRect(R.black, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);

  // swivel block under the cabinet (top face left off)
  const s = 0.034, ya = 0.104, yb = Y0;
  const c = [V(-s, 0, -s), V(s, 0, -s), V(s, 0, s), V(-s, 0, s)];
  const at = (i, y) => fix(V(c[i].x, y, c[i].z));
  [NZ, PX, PZ, NX].forEach((d, i) => {
    const j = (i + 1) % 4;
    b.face([at(i, yb), at(j, yb), at(j, ya), at(i, ya)], d.clone().applyQuaternion(yawQ), black(0, 0.6, 0, 0.5));
  });
  b.face([0, 1, 2, 3].map((i) => at(i, ya)), NY, black(0, 0.6, 0.4, 1));

  // fork legs: side profile [z, y]
  const leg = [[0.027, 0.106], [-0.030, 0.106], [-0.037, 0.043], [-0.008, 0.038]];
  for (const sx of [-1, 1]) {
    const xi = sx * (WH + 0.002), xo = sx * (WH + 0.008);
    const L = (xx, k) => bent(V(xx, leg[k][1], leg[k][0]));
    b.face([0, 1, 2, 3].map((k) => L(xo, k)), dir(V(sx, 0, 0)), black(0.2, 0.9, 0, 1));
    b.face([0, 1, 2, 3].map((k) => L(xi, k)), dir(V(-sx, 0, 0)), black(0, 0.7, 0, 1));
    const edges = [[1, 2, V(0, 0, -1)], [2, 3, V(0, -1, 0)], [3, 0, V(0, 0, 1)]];
    for (const [a, d, n] of edges) b.face([L(xi, a), L(xo, a), L(xo, d), L(xi, d)], dir(n), black(0.6, 1, 0, 0.6));
  }

  // wheel, 14 sides, a corner straight down
  const N = 14, ring = [];
  for (let k = 0; k < N; k++) {
    const g = -Math.PI / 2 + (k / N) * Math.PI * 2;
    ring.push({ z: Math.cos(g), y: Math.sin(g) });
  }
  const W = (sx, k) => bent(V(sx * WH, AXLE_Y + ring[k].y * WR, TRAIL + ring[k].z * WR));
  for (let k = 0; k < N; k++) {
    const j = (k + 1) % N;
    const na = dir(V(0, ring[k].y, ring[k].z)), nb = dir(V(0, ring[j].y, ring[j].z));
    b.face([W(-1, k), W(1, k), W(1, j), W(-1, j)], na.clone().add(nb),
      inRect(R.tread, [[k / N, 0], [k / N, 1], [(k + 1) / N, 1], [(k + 1) / N, 0]]), [na, na, nb, nb]);
  }
  const wr = R.wheel;
  for (const sx of [-1, 1]) {
    b.face(ring.map((_, k) => W(sx, k)), dir(V(sx, 0, 0)),
      (_, k) => [wr.x + wr.w * (0.5 + ring[k].z * 0.5 * sx), wr.y + wr.h * (0.5 - ring[k].y * 0.5)]);
  }
  return b;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.72, metalness: 0.12 });
  const chest = new THREE.Group();
  chest.name = "chest";

  const body = new Build();
  topTray(body);
  carcass(body);
  DRAWERS.forEach((_, i) => { if (i !== OPEN && i !== MISSING) drawerFront(body, i, ZD, ZD - ZBK, false); });
  chest.add(body.mesh("cabinet", material));

  const drawer = new Build();
  drawerFront(drawer, OPEN, ZD + PULL_OUT, 0.02, true);
  drawerBox(drawer);
  chest.add(drawer.mesh("drawer", material));

  const h = new Build();
  handle(h);
  chest.add(h.mesh("handle", material));

  const casters = [
    ["caster_front_left", caster(-0.268, 0.158, -0.12, 0.88)],
    ["caster_front_right", caster(0.268, 0.158, 0.55, 0)],
    ["caster_back_left", caster(-0.268, -0.150, -0.35, 0)],
    ["caster_back_right", caster(0.268, -0.150, 0.2, 0)],
  ];
  const meshes = casters.map(([name, b]) => b.mesh(name, material));
  meshes.forEach((m) => chest.add(m));

  // settle onto the three wheels that carry it: folded one, front right, back left
  const lowest = (m) => {
    const p = m.geometry.attributes.position;
    let best = V(0, 1e9, 0);
    for (let i = 0; i < p.count; i++) if (p.getY(i) < best.y) best.fromBufferAttribute(p, i);
    return best;
  };
  const [a, b, c] = [lowest(meshes[0]), lowest(meshes[1]), lowest(meshes[2])];
  const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  if (n.y < 0) n.negate();
  chest.quaternion.setFromUnitVectors(n, PY);
  const mid = V(0, 0, 0).applyQuaternion(chest.quaternion);
  const onGround = a.clone().applyQuaternion(chest.quaternion);
  chest.position.set(-mid.x, -onGround.y, -mid.z);

  // nothing may sink below the ground
  chest.updateMatrixWorld(true);
  let min = 1e9;
  const q = V(0, 0, 0);
  chest.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) min = Math.min(min, q.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).y);
  });
  chest.position.y -= min;

  const group = new THREE.Group();
  group.name = "rolling_tool_chest";
  group.add(chest);
  return group;
}
