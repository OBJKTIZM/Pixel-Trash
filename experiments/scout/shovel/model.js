import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A round-point digging shovel, lying face up. Metres.
// Built flat first: x runs from the blade's top edge (0) towards the point,
// y is up out of the blade's face, z runs across. Then laid down to rest.

const ALPHA = 8 * Math.PI / 180;            // the handle's lift off the blade
const AX = -Math.cos(ALPHA), AY = Math.sin(ALPHA);
const SOCKET_Y = 0.013;                      // socket axis height at the blade's top edge
const MOUTH = 0.22, END = 1.16;              // distances up the axis
const ROLL = 26 * Math.PI / 180, YAW = 30 * Math.PI / 180;
const DISH = 0.031, HALF = 0.1075, T = 0.004;

const U = [0, 0.05, 0.11, 0.165, 0.215, 0.255, 0.276, 0.2865];
const HW = [0.099, 0.1075, 0.106, 0.097, 0.080, 0.053, 0.032, 0.0165];
const RIDGE = [0.012, 0.0105, 0.0065, 0.0025, 0, 0, 0, 0];
const TIP = 0.290;
const BITE = [[0.226, 0.046], [0.244, 0.043]];   // [along, across], on the front edge

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function table(u, ys) {
  if (u <= U[0]) return ys[0];
  for (let i = 1; i < U.length; i++) if (u <= U[i]) return lerp(ys[i - 1], ys[i], (u - U[i - 1]) / (U[i] - U[i - 1]));
  return lerp(ys[U.length - 1], 0, clamp((u - U[U.length - 1]) / (TIP - U[U.length - 1])));
}
const face = (u, w) => DISH * (w / HALF) ** 2 + 0.003 * (u / TIP) ** 2;
const topU = w => 0.012 * (Math.abs(w) / HALF) ** 1.5;   // the top edge falls away to the corners

/* ---------- texture ---------- */

const SIZE = 1024;
const R = {
  front: [4, 4, 560, 396], back: [580, 4, 436, 308], wood: [4, 420, 1016, 140],
  socket: [4, 580, 600, 200], step: [620, 580, 300, 90], rim: [620, 690, 300, 40],
  cap: [930, 580, 90, 90], rivet: [930, 690, 60, 60],
};
const BU = [-0.02, 0.295], BW = [-0.112, 0.112];
const SK = [-0.115, 0.222];                   // socket, as distance up the axis

function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = xf * xf * (3 - 2 * xf), b = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), a), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), a), b);
}
const fbm = (x, y) => (noise(x, y) * 0.55 + noise(x * 2.13 + 7, y * 2.13 + 3) * 0.3 + noise(x * 4.7 + 1, y * 4.7 + 9) * 0.15) * 2 - 1;

const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const STEEL = hex("#4f4f4a"), WORN = hex("#66645d"), PAINT = hex("#495044"), RUST = hex("#49372a"),
  RUST2 = hex("#594231"), SOIL = hex("#493f33"), SOILD = hex("#362f26"), WOOD = hex("#685e50");
const mix = (c, d, a) => { for (let i = 0; i < 3; i++) c[i] += (d[i] - c[i]) * a; return c; };
const scale = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; return c; };

function paintRegion(ctx, rect, fn) {
  const [x0, y0, w, h] = rect, pad = 3;
  const img = ctx.createImageData(w + pad * 2, h + pad * 2);
  for (let j = 0; j < h + pad * 2; j++) for (let i = 0; i < w + pad * 2; i++) {
    const c = fn(clamp((i - pad + 0.5) / w), clamp((j - pad + 0.5) / h), x0 + i - pad, y0 + j - pad);
    const k = (j * (w + pad * 2) + i) * 4;
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, x0 - pad, y0 - pad);
}
// the fine grain and slow unevenness every plain area carries
function grain(c, px, py, mx, my, k = 1) {
  return scale(c, 1 + k * (0.035 * (noise(px / 1.6, py / 1.6) * 2 - 1) + 0.055 * fbm(mx / 45 + 11, my / 45 + 5)));
}
function rust(c, a, mx, my, px, py) {
  if (a <= 0) return c;
  const col = mix(RUST.slice(), RUST2, clamp(0.5 + fbm(mx / 11, my / 11)));
  const pit = noise(px / 2.3 + 40, py / 2.3) > 0.72 ? 0.9 : 1;
  scale(col, pit * (1 + 0.07 * fbm(mx / 4, my / 4)));
  return mix(c, col, clamp(a));
}

// distance in mm from a point to the socket's foot on the blade
function toSocket(u, w) {
  const um = u * 1000, wm = Math.abs(w * 1000);
  const half = lerp(24, 7, clamp(um / 108));
  const dx = Math.max(0, um - 105), dw = Math.max(0, wm - half);
  return Math.hypot(dx, dw);
}
function segDist(px, py, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const t = clamp(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy));
  return Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t);
}
const biteLine = [[0.215, 0.080], ...BITE, [0.255, 0.052]].map(p => [p[0] * 1000, p[1] * 1000]);

function bladeColour(u, w, px, py, front) {
  const mx = u * 1000, my = w * 1000;
  const c = STEEL.slice();
  grain(c, px, py, mx, my);
  const hw = table(u, HW) * 1000, edge = hw - Math.abs(my);
  // the point, rubbed paler
  const tip = smooth(205, 282, mx + 20 * fbm(mx / 28, my / 14));
  mix(c, grain(WORN.slice(), px, py, mx * 3, my, 0.8), tip * 0.85);
  // what is left of the paint, high up
  const reach = (front ? 86 : 66) + 20 * (Math.abs(my) / 107) + 34 * fbm(mx / 34 + 2, my / 30 + 8) + 12 * fbm(mx / 9, my / 9);
  let p = smooth(-10, 10, reach - mx) * smooth(1, 7, edge + 3 * fbm(mx / 6, my / 6));
  p *= 1 - 0.8 * smooth(0.22, 0.62, fbm(mx / 19 + 31, my / 17 + 4));
  mix(c, grain(PAINT.slice(), px, py, mx, my), p * (front ? 0.93 : 0.7));
  // dry soil in the hollow
  if (front) {
    const e = Math.hypot((mx - 158) / 78, my / 70);
    const n = fbm(mx / 24 + 5, my / 20 + 1) * 0.55 + fbm(mx / 7, my / 7) * 0.22;
    const s = smooth(1.18, 0.55, e + n);
    if (s > 0) {
      const col = mix(SOIL.slice(), SOILD, smooth(-0.1, 0.6, fbm(mx / 17 + 9, my / 17)));
      const gx = mx + 1.8 * fbm(mx / 5 + 3, my / 5), gy = my + 1.8 * fbm(mx / 5, my / 5 + 8);
      const crumb = noise(gx / 3.1, gy / 3.1) - noise(gx / 3.1 - 0.4, gy / 3.1 - 0.3);
      scale(col, 1 + 0.26 * crumb + 0.12 * (noise(px / 1.7 + 3, py / 1.7) * 2 - 1));
      mix(c, col, clamp(s * 1.2) * 0.97);
    }
  }
  // brown rust film round the socket, a little run down the middle and along the top
  const d = toSocket(u, w) + 17 * fbm(mx / 19, my / 19 + 20) + 7 * fbm(mx / 5.5, my / 5.5);
  let r = smooth(36, 3, d) * 0.95;
  r = Math.max(r, 0.75 * smooth(1, 0, (mx - 105) / 55 + 0.4 * fbm(mx / 30, my / 4)) * smooth(24, 4, Math.abs(my) + 9 * fbm(mx / 16, my / 9)) * smooth(60, 110, mx));
  r = Math.max(r, 0.85 * smooth(17, 2, mx - topU(w) * 1000 + 8 * fbm(my / 13, mx / 9) + 3 * fbm(my / 4, mx / 4)));
  rust(c, r, mx, my, px, py);
  // the broken edge: thin and barely paler
  if (w > 0 && u > 0.2) {
    let bd = 1e9;
    for (let i = 1; i < biteLine.length; i++) bd = Math.min(bd, segDist(mx, my, biteLine[i - 1], biteLine[i]));
    mix(c, hex("#6f6b63"), smooth(3.5, 0.5, bd + 1.5 * fbm(mx / 3, my / 3)) * 0.55);
  }
  return c;
}

function woodColour(s, phi, px, py) {
  const mx = s * 1000, my = phi * 17;          // mm along, mm round
  const c = WOOD.slice();
  const g = fbm(mx / 160, my / 2.6 + 0.6 * fbm(mx / 260, my / 14));
  const fine = fbm(mx / 45 + 13, my / 1.1);
  scale(c, 1 + 0.13 * g + 0.085 * fine + 0.05 * fbm(mx / 120, my / 30) + 0.03 * (noise(px / 1.5, py / 1.5) * 2 - 1));
  scale(c, 1 - 0.14 * smooth(0.28, 0.6, fbm(mx / 110 + 40, my / 1.9)));
  // darker and smoother where hands held it, paler at the ends
  const hands = Math.max(
    smooth(150, 40, Math.abs(mx - 520) + 35 * fbm(mx / 60, my / 9)),
    smooth(130, 40, Math.abs(mx - 1045) + 30 * fbm(mx / 55, my / 9 + 7)));
  mix(c, hex("#4a4035"), hands * 0.6);
  mix(c, hex("#81786a"), Math.max(smooth(1095, 1160, mx + 18 * fbm(mx / 20, my / 3)), 0.6 * smooth(290, 220, mx + 25 * fbm(mx / 20, my / 3))) * 0.7);
  // rust bleeding from the socket's mouth
  rust(c, smooth(250, 221, mx + 14 * fbm(my / 6, mx / 30)) * 0.6, mx, my, px, py);
  // one crack along the grain, 200 long, 4 mm open at the end and thinning to nothing
  if (mx > 955) {
    const t = clamp((mx - 960) / 200);
    const line = 0.62 * 17 + 1.6 * fbm(mx / 70, 3);
    const half = 2.0 * t ** 1.3, d = my - line;
    const a = smooth(0, 0.12, t);
    mix(c, hex("#81776a"), a * smooth(1.8, 0.2, Math.abs(d - half - 1.2)) * 0.35);
    mix(c, hex("#2f271f"), a * smooth(half + 0.8, half * 0.5, Math.abs(d)) * 0.95);
  }
  return c;
}

function socketColour(s, phi, px, py) {
  const mx = s * 1000, my = phi * 22;
  const c = STEEL.slice();
  grain(c, px, py, mx, my);
  const p = smooth(-0.25, 0.1, fbm(mx / 40 + 3, my / 17 + 12) + 0.35 * fbm(mx / 9, my / 9)) * smooth(20, 70, mx) * smooth(215, 196, mx);
  mix(c, grain(PAINT.slice(), px, py, mx, my), p * 0.85);
  const n = 34 * fbm(mx / 30, my / 14) + 9 * fbm(mx / 7, my / 7);
  let r = smooth(95, 0, mx + n) * 0.95;
  r = Math.max(r, smooth(24, 4, MOUTH * 1000 - mx + 0.4 * n) * 0.9);
  r = Math.max(r, smooth(13, 6, Math.hypot(mx - 180, my) + 2 * fbm(mx / 3, my / 3)) * 0.85);
  rust(c, r, mx, my, px, py);
  // the pressed seam underneath
  const seam = Math.abs(Math.abs(phi) - Math.PI) * 22;
  if (mx > 0) mix(c, hex("#2e2722"), smooth(3, 0.5, seam) * 0.7);
  return c;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#4f4f4a"; ctx.fillRect(0, 0, SIZE, SIZE);

  for (const [key, front] of [["front", true], ["back", false]])
    paintRegion(ctx, R[key], (a, b, px, py) => bladeColour(lerp(BU[0], BU[1], a), lerp(BW[0], BW[1], b), px, py, front));

  paintRegion(ctx, R.wood, (a, b, px, py) => woodColour(lerp(MOUTH, END, a), lerp(-Math.PI, Math.PI, b), px, py));
  paintRegion(ctx, R.socket, (a, b, px, py) => socketColour(lerp(SK[0], SK[1], a), lerp(-Math.PI, Math.PI, b), px, py));

  // foot steps: a across the step, b round the roll (from the face, over the top, to the back)
  paintRegion(ctx, R.step, (a, b, px, py) => {
    const mx = a * 80, my = b * 48;
    const c = grain(STEEL.slice(), px, py, mx, my);
    const p = smooth(-0.35, 0.05, fbm(mx / 18 + 6, my / 14) + 0.3 * fbm(mx / 5, my / 5));
    mix(c, PAINT, p * 0.85);
    // paint gone from the fold: a thin soft strip of steel
    mix(c, WORN, smooth(3.6, 0.8, Math.abs(my - 24 + 2.5 * fbm(mx / 7, 2))) * 0.8);
    rust(c, smooth(30, 4, mx + 14 * fbm(mx / 9, my / 9) + 6 * fbm(mx / 3, my / 3)) * 0.92, mx, my, px, py);
    rust(c, smooth(6, 0, my + 4 * fbm(mx / 8, 5)) * 0.7, mx, my, px, py);
    // soft shade under the roll and light on its crest
    scale(c, 1 + 0.07 * smooth(8, 0, Math.abs(my - 19)) - 0.14 * smooth(8, 0, my));
    return c;
  });
  paintRegion(ctx, R.rim, (a, b, px, py) => {
    const c = grain(STEEL.slice(), px, py, a * 300, b * 30);
    mix(c, WORN, smooth(0.6, 1, a) * 0.8);
    return c;
  });
  paintRegion(ctx, R.cap, (a, b, px, py) => {
    const x = (a - 0.5) * 36, y = (0.5 - b) * 39;
    const c = grain(hex("#776d5e"), px, py, x * 4, y * 4);
    const ring = Math.hypot(x + 9, y + 13) + 1.2 * fbm(x / 6, y / 6);
    scale(c, 1 + 0.045 * Math.sin(ring * 1.5) - 0.18 * smooth(10, 19, Math.hypot(x, y)));
    const sx = Math.sin(0.62), sy = Math.cos(0.62);
    const d = segDist(x, y, [sx * 8, sy * 8], [sx * 20, sy * 20]), t = clamp((x * sx + y * sy - 8) / 10);
    mix(c, hex("#2f271f"), smooth(0.5 + 1.5 * t, 0.1, d) * 0.95);
    return c;
  });
  paintRegion(ctx, R.rivet, (a, b, px, py) => {
    const d = Math.hypot(a - 0.5, b - 0.5) * 2;
    const c = grain(hex("#65625b"), px, py, a * 20, b * 20);
    scale(c, 1 + 0.16 * (0.5 - b));
    rust(c, smooth(0.55, 0.95, d + 0.2 * fbm(a * 7, b * 7)) * 0.9, a * 20, b * 20, px, py);
    return c;
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const uvIn = (key, a, b) => {
  const [x, y, w, h] = R[key];
  return [(x + clamp(a) * w) / SIZE, 1 - (y + clamp(b) * h) / SIZE];
};

/* ---------- mesh ---------- */

// a smooth-shaded piece; each triangle is wound to face its hint
class Part {
  constructor() { this.p = []; this.uv = []; this.i = []; }
  v(pos, uv) { this.p.push(new THREE.Vector3(...pos)); this.uv.push(uv); return this.p.length - 1; }
  tri(a, b, c, out) {
    const [A, B, C] = [this.p[a], this.p[b], this.p[c]];
    const n = B.clone().sub(A).cross(C.clone().sub(A));
    if (n.dot(new THREE.Vector3(...out)) < 0) [b, c] = [c, b];
    this.i.push(a, b, c);
  }
  quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.flatMap(v => [v.x, v.y, v.z]), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv.flat(), 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
}

const planar = (key, u, w) => uvIn(key, (u - BU[0]) / (BU[1] - BU[0]), (w - BW[0]) / (BW[1] - BW[0]));

function bladeSurface(part, cols, front, key) {
  const up = [0, front ? 1 : -1, 0];
  const add = (u, w, y) => part.v([u, y, w], planar(key, u, w));
  const at = (u, w, ridge = 0) => add(u, w, face(u, w) + (front ? ridge : -T));
  const rows = U.map((u0, i) => cols.map(t => {
    const w = t * HW[i], u = i === 0 ? topU(w) : u0;
    return at(u, w, t === 0 ? RIDGE[i] : 0);
  }));
  const last = cols.length - 1;
  const tip = at(TIP, 0);
  const bite = BITE.map(([u, w]) => at(u, w));
  // the face is split down the middle so the ridge stays crisp
  const mid = cols.indexOf(0);
  const dup = front ? rows.map(r => part.v(part.p[r[mid]].toArray(), part.uv[r[mid]])) : null;
  const col = (i, j, half) => (front && j === mid && half) ? dup[i] : rows[i][j];
  for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < last; j++) {
    const half = j >= mid;
    const a = col(i, j, half), b = col(i, j + 1, half), c = col(i + 1, j + 1, half), d = col(i + 1, j, half);
    if (i === 4 && j === last - 1) {                       // the bitten cell
      part.tri(a, b, bite[0], up); part.tri(a, bite[0], bite[1], up);
      part.tri(a, bite[1], d, up); part.tri(d, bite[1], c, up);
    } else part.quad(a, b, c, d, up);
  }
  for (let j = 0; j < last; j++) part.tri(col(U.length - 1, j, j >= mid), col(U.length - 1, j + 1, j >= mid), tip, up);
  const pts = ids => ids.map(k => part.p[k].toArray());
  const left = [...rows.map(r => r[0]), tip];
  const right = rows.map(r => r[last]); right.splice(5, 0, ...bite); right.push(tip);
  return { left: pts(left), right: pts(right), top: rows[0].map(k => part.p[k].toArray()) };
}

function blade() {
  const front = new Part(), back = new Part();
  const F = bladeSurface(front, [-1, -0.55, -0.16, 0, 0.16, 0.55, 1], true, "front");
  const B = bladeSurface(back, [-1, -0.55, 0, 0.55, 1], false, "back");
  const rim = new Part();
  const ruv = p => uvIn("rim", p[0] / TIP, 0.5 + p[2]);
  const strip = (f, b, out) => {
    const a = f.map(p => rim.v(p, ruv(p))), c = b.map(p => rim.v(p, ruv(p)));
    for (let i = 0; i + 1 < a.length; i++) rim.quad(a[i], a[i + 1], c[i + 1], c[i], out);
  };
  strip(F.left, B.left, [0.3, 0, -1]);
  strip(F.right, B.right, [0.3, 0, 1]);
  // top edge: seven points on the face, five behind
  const a = F.top.map(p => rim.v(p, ruv(p))), c = B.top.map(p => rim.v(p, ruv(p)));
  const out = [-1, 0, 0];
  rim.quad(a[0], a[1], c[1], c[0], out);
  rim.tri(a[1], a[2], c[1], out); rim.tri(a[2], c[2], c[1], out); rim.tri(a[2], a[3], c[2], out);
  rim.tri(a[3], a[4], c[2], out); rim.tri(a[4], c[3], c[2], out); rim.tri(a[4], a[5], c[3], out);
  rim.quad(a[5], a[6], c[4], c[3], out);
  return [front, back, rim];
}

// rolled foot step on one side of the socket
function step(side) {
  const part = new Part();
  const prof = [[0.013, -0.0005, 0], [0.007, 0.0085, 0.3], [-0.008, 0.0095, 0.52], [-0.014, 0.003, 0.74], [-0.002, -0.0045, 1]];
  const ws = [0.022, 0.098];
  const rings = ws.map((aw, e) => prof.map(([du, dy, b]) => {
    const w = side * aw, u = topU(w), k = e ? 0.85 : 1;
    return part.v([u + du * k, face(u, w) + dy * k, w], uvIn("step", e, b));
  }));
  const centre = new THREE.Vector3(topU(0.06 * side), face(0, 0.06) + 0.003, 0);
  for (let j = 0; j < 4; j++) {
    const [a, b, c, d] = [rings[0][j], rings[0][j + 1], rings[1][j + 1], rings[1][j]];
    const m = part.p[a].clone().add(part.p[b]).multiplyScalar(0.5);
    part.quad(a, b, c, d, [m.x - centre.x, m.y - (face(0, 0.022) + 0.003), 0]);
  }
  const parts = [part];
  rings.forEach((ring, e) => {
    const cap = new Part();
    const ids = ring.map(k => cap.v(part.p[k].toArray(), part.uv[k]));
    for (let j = 1; j < 4; j++) cap.tri(ids[0], ids[j], ids[j + 1], [0, 0, side * (e ? 1 : -1)]);
    parts.push(cap);
  });
  return parts;
}

const axisAt = s => [s * AX, SOCKET_Y + s * AY, 0];
const NORMAL = [Math.sin(ALPHA), Math.cos(ALPHA), 0];   // "up", square to the handle
function ringPoint(s, k, rz, ry) {
  const phi = k * Math.PI / 5, c = axisAt(s);
  return [c[0] + NORMAL[0] * ry * Math.cos(phi), c[1] + NORMAL[1] * ry * Math.cos(phi), rz * Math.sin(phi)];
}
const radial = k => [NORMAL[0] * Math.cos(k * Math.PI / 5), NORMAL[1] * Math.cos(k * Math.PI / 5), Math.sin(k * Math.PI / 5)];
function band(part, A, B, k0 = -5) {
  for (let j = 0; j + 1 < A.length; j++) part.quad(A[j], A[j + 1], B[j + 1], B[j], radial(k0 + j + 0.5));
}
const KS = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

function socket() {
  const sk = (s, k) => uvIn("socket", (s - SK[0]) / (SK[1] - SK[0]), (k + 5) / 10);
  const tube = new Part();
  const r0 = KS.map(k => tube.v(ringPoint(MOUTH, k, 0.0196, 0.0208), sk(MOUTH, k)));
  const r1 = KS.map(k => tube.v(ringPoint(0, k, 0.0250, 0.0205), sk(0, k)));
  // over the blade the tube flattens into the ridge
  const r2 = KS.map(k => {
    const phi = k * Math.PI / 5, u = 0.050, w = 0.0185 * Math.sin(phi);
    const lo = face(u, w) - T - 0.0006;
    const y = Math.abs(k) <= 2 ? face(u, w) + 0.0045 + 0.0185 * Math.cos(phi)
      : Math.abs(k) === 3 ? face(u, w) - 0.0008 : lo;
    return tube.v([u, y, w], sk(-0.05, k));
  });
  band(tube, r0, r1);
  band(tube, r1, r2);
  const near = r2.slice(2, 9);
  const r3 = [-3, -2, -1, 0, 1, 2, 3].map(k => {
    const u = 0.112, w = 0.0085 * k / 3;
    const y = face(u, w) + [0.0066, 0.0052, 0.0028, -0.0008][3 - Math.min(3, 3 - Math.abs(k))] ;
    return tube.v([u, k === 0 ? face(u, 0) + 0.0066 : Math.abs(k) === 3 ? face(u, w) - 0.0008 : face(u, w) + (Math.abs(k) === 1 ? 0.0058 : 0.0034), w], sk(-0.112, k));
  });
  for (let j = 0; j < 6; j++) tube.quad(near[j], near[j + 1], r3[j + 1], r3[j], radial(j - 2.5));

  // the lip of the mouth, closing down onto the wood
  const lip = new Part();
  const a = KS.map(k => lip.v(ringPoint(MOUTH, k, 0.0196, 0.0208), sk(MOUTH - 0.001, k)));
  const b = KS.map(k => lip.v(ringPoint(MOUTH, k, 0.0164, 0.0178), sk(MOUTH - 0.007, k)));
  for (let j = 0; j < 10; j++) lip.quad(a[j], a[j + 1], b[j + 1], b[j], [AX, AY, 0]);

  const rivet = new Part();
  const s = 0.18, lift = 0.0204, c = axisAt(s), rr = 0.0072;
  const onTop = (ds, dz, h) => [c[0] + AX * ds + NORMAL[0] * h, c[1] + AY * ds + NORMAL[1] * h, dz];
  const apex = rivet.v(onTop(0, 0, lift + 0.0042), uvIn("rivet", 0.5, 0.5));
  const hexa = [0, 1, 2, 3, 4, 5].map(k => {
    const t = k * Math.PI / 3;
    return rivet.v(onTop(Math.cos(t) * rr, Math.sin(t) * rr, lift - 0.0012), uvIn("rivet", 0.5 + 0.5 * Math.sin(t), 0.5 - 0.5 * Math.cos(t)));
  });
  for (let k = 0; k < 6; k++) rivet.tri(apex, hexa[k], hexa[(k + 1) % 6], NORMAL);
  return [tube, lip, rivet];
}

function handle() {
  const wuv = (s, k) => uvIn("wood", (s - MOUTH) / (END - MOUTH), (k + 5) / 10);
  const part = new Part();
  // the split opens the end a little: one corner of the last two rings is drawn in
  const ring = (s, rz, ry, pinch = 1) => KS.map(k => {
    const f = k === 1 ? pinch : 1;
    return part.v(ringPoint(s, k, rz * f, ry * f), wuv(s, k));
  });
  const a = ring(MOUTH, 0.0164, 0.0178), b = ring(END - 0.016, 0.0172, 0.0187), c = ring(END, 0.0128, 0.0142, 0.9);
  band(part, a, b); band(part, b, c);
  const cap = new Part();
  const ids = KS.slice(0, 10).map(k => {
    const f = k === 1 ? 0.9 : 1;
    const x = Math.sin(k * Math.PI / 5) * f, y = Math.cos(k * Math.PI / 5) * f;
    return cap.v(ringPoint(END, k, 0.0128 * f, 0.0142 * f), uvIn("cap", 0.5 + x * 0.47, 0.5 - y * 0.47));
  });
  // no centre point; fan from the notch so it stays inside the outline
  const n = 6;
  for (let i = 1; i < 9; i++) cap.tri(ids[n], ids[(n + i) % 10], ids[(n + i + 1) % 10], [AX, AY, 0]);
  return [part, cap];
}

export default function make() {
  const map = makeTexture();
  const steel = new THREE.MeshStandardMaterial({ name: "steel", map, roughness: 0.66, metalness: 0.3 });
  const wood = new THREE.MeshStandardMaterial({ name: "wood", map, roughness: 0.86, metalness: 0 });

  const headGeo = mergeGeometries([...blade(), ...step(-1), ...step(1), ...socket()].map(p => p.geometry()));
  const woodGeo = mergeGeometries(handle().map(p => p.geometry()));

  // lay it down: rolled to the front onto the blade's side, then pitched until blade and handle end both touch
  const geos = [headGeo, woodGeo];
  geos.forEach(g => g.rotateX(ROLL));
  const lowest = (g, th) => {
    const p = g.attributes.position;
    let m = Infinity;
    for (let i = 0; i < p.count; i++) m = Math.min(m, p.getX(i) * Math.sin(th) + p.getY(i) * Math.cos(th));
    return m;
  };
  let lo = 0, hi = 0.5;
  for (let i = 0; i < 40; i++) {
    const th = (lo + hi) / 2;
    if (lowest(woodGeo, th) > lowest(headGeo, th)) lo = th; else hi = th;
  }
  geos.forEach(g => g.rotateZ(lo));
  const box = new THREE.Box3();
  geos.forEach(g => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const c = box.getCenter(new THREE.Vector3());
  geos.forEach(g => { g.translate(-c.x, -box.min.y, -c.z); g.rotateY(-YAW); });

  const group = new THREE.Group();
  group.name = "shovel";
  const head = new THREE.Mesh(headGeo, steel); head.name = "head";
  const shaft = new THREE.Mesh(woodGeo, wood); shaft.name = "handle";
  group.add(head, shaft);
  return group;
}
