// Water heater: a tall electric home heater, found as junk. Metres, Y up, front +Z.
import * as THREE from "three";

const PI = Math.PI, TAU = PI * 2, D = PI / 180;
const R = 0.23, RC = 0.236, SIDES = 16, S = 1024;
const Y0 = 0.115, Y1 = 1.165;           // jacket
const FY = 0.05;                        // bottom of the foot cap
const HOLE = { th: 40 * D, y: 0.172 };  // rust hole, front right
const TAPTH = -8 * D, TAPY = 0.215, RUNTH = 28 * D;

// ---------- noise ----------
const hash = (x, y, z = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi;
  u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
  const q = (k) => lerp(lerp(hash(xi, yi, zi + k), hash(xi + 1, yi, zi + k), u), lerp(hash(xi, yi + 1, zi + k), hash(xi + 1, yi + 1, zi + k), u), v);
  return lerp(q(0), q(1), w);
}
const fbm = (p, f) => noise(p[0] * f, p[1] * f, p[2] * f) * 0.6 + noise(p[0] * f * 2.3 + 7, p[1] * f * 2.3, p[2] * f * 2.3) * 0.27 + noise(p[0] * f * 5.1, p[1] * f * 5.1 + 3, p[2] * f * 5.1) * 0.13;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (c, d) => [c[0] + d, c[1] + d, c[2] + d];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---------- paint ----------
const ENAMEL = [190, 186, 170], GRAY = [114, 117, 116];
const plain = (base, p, px, py, amp = 1) => add(base, ((fbm(p, 5) - 0.5) * 17 + (hash(px, py, 5) - 0.5) * 7) * amp);

function rustColor(p) {
  let c = mix([74, 50, 37], [120, 86, 59], sm(0.3, 0.72, fbm(p, 38)));
  c = mix(c, [48, 33, 27], sm(0.56, 0.75, fbm(p, 70)) * 0.8);
  return add(c, (hash(p[0] * 4000, p[1] * 4000, p[2] * 4000) - 0.5) * 16);
}
// the ragged band round the foot, taller near the hole
function footRust(c, p, th) {
  const near = Math.exp(-((angDiff(th, HOLE.th) * R / 0.11) ** 2));
  const tap = Math.exp(-((angDiff(th, TAPTH) * R / 0.06) ** 2));
  const h = 0.128 + (fbm([p[0], 0, p[2]], 11) - 0.5) * 0.13 + near * 0.11 - tap * 0.04;
  const d = h - p[1] + (fbm(p, 42) - 0.5) * 0.07;
  c = mix(c, [150, 122, 88], sm(-0.065, 0.005, d) * 0.55 * (0.5 + fbm(p, 90)));
  return mix(c, rustColor(p), sm(-0.009, 0.011, d));
}
function run(c, p, th, th0, top, len, width) {
  const t = (top - p[1]) / len;
  if (t < -0.1 || t > 1.05) return c;
  const s = angDiff(th, th0) * R + (noise(p[1] * 17, th0 * 9, 2) - 0.5) * 0.02;
  const w = width * (0.55 + noise(p[1] * 26, 4, th0 * 5)) * (1 - 0.45 * t);
  const fade = sm(-0.05, 0.03, t) * (1 - sm(0.45, 1, t));
  const a = sm(1.25, 0.15, Math.abs(s) / w) * fade * (0.7 + 0.6 * fbm(p, 55));
  c = mix(c, [146, 112, 74], Math.min(1, a * 1.1));
  return mix(c, [102, 68, 45], sm(0.55, 0, Math.abs(s) / w) * fade * 0.8);
}
// rust gathered where the long run starts, under the top cap
function capRust(c, p, th) {
  const s = angDiff(th, RUNTH) * R, dy = p[1] - 1.168;
  const d = Math.hypot(s / 0.052, dy / 0.024) + (fbm(p, 48) - 0.5) * 1.5;
  c = mix(c, [146, 114, 78], sm(1.7, 0.9, d) * 0.6);
  return mix(c, rustColor(p), sm(1.1, 0.75, d));
}
function jacketPixel(th, y, px, py) {
  const p = [R * Math.sin(th), y, R * Math.cos(th)], s = th * R;
  let c = plain(ENAMEL, p, px, py), alpha = 255;
  c = add(c, -26 * sm(Y1 - 0.022, Y1, y));                     // shade under the top cap
  const dd = Math.hypot(angDiff(th, -80 * D) * R / 0.15, (y - 0.9) / 0.21);
  c = add(c, (y > 0.9 ? -17 : 9) * sm(1.05, 0.15, dd));         // the dent's hollow
  // shade under the fixed upper plate
  if (Math.abs(th) < 23 * D) c = add(c, -30 * sm(0.772, 0.79, y) * (y < 0.792 ? 1 : 0));
  c = footRust(c, p, th);
  c = run(c, p, th, TAPTH, TAPY, 0.15, 0.024);
  c = run(c, p, th, RUNTH, Y1, 0.46, 0.024);
  c = run(c, p, th, RUNTH + 6.5 * D, Y1, 0.2, 0.011);
  c = capRust(c, p, th);
  // foam hole behind the lower plate
  const qx = Math.abs(s) - 0.058, qy = Math.abs(y - 0.402) - 0.043;
  const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 0.01;
  if (sd < 0) {
    let f = mix([136, 100, 50], [190, 156, 88], sm(0.3, 0.7, fbm(p, 55)));
    f = mix(f, [92, 62, 33], sm(0.55, 0.72, fbm(p, 95)));
    f = add(f, (hash(px, py, 9) - 0.5) * 20);
    const shade = Math.max(sm(0.425, 0.455, y), sm(-0.035, -0.066, s) * 0.8);
    c = mix(f, [45, 32, 22], shade * 0.75);
    c = mix(c, [60, 44, 30], sm(-0.006, 0, sd) * 0.7);
  } else if (sd < 0.008) c = y < 0.385 ? [214, 209, 192] : [112, 106, 94];
  for (const [sx, sy] of [[0.076, 0.45], [0.076, 0.354], [-0.076, 0.354]]) {
    const d = Math.hypot(s - sx, y - sy);
    if (d < 0.0065) c = d < 0.004 ? [54, 46, 38] : [140, 134, 120];
  }
  // rust hole
  const hs = angDiff(th, HOLE.th) * R, hd = Math.hypot(hs / 0.066, (y - HOLE.y) / 0.037) + (fbm(p, 37) - 0.5) * 1.3;
  if (hd < 1.6) c = mix(c, rustColor(p), sm(1.6, 1.25, hd));
  if (hd < 1.3) c = mix(c, [44, 28, 22], sm(1.3, 1.02, hd));
  if (hd > 0.98 && hd < 1.1 && y < HOLE.y) c = [160, 112, 72];
  if (hd < 0.98) { alpha = 0; c = [40, 26, 20]; }
  return [c[0], c[1], c[2], alpha];
}

function paint() {
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#777"; g.fillRect(0, 0, S, S);
  const img = g.getImageData(0, 0, S, S), a = img.data;
  const fill = (x0, y0, w, h, fn) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const c = fn((x - x0 + 0.5) / w, (y - y0 + 0.5) / h, x, y), i = (y * S + x) * 4;
      a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = c[3] ?? 255;
    }
  };
  fill(0, 0, S, 692, (u, v, px, py) => jacketPixel(u * TAU - PI, Y1 - (py / 690) * (Y1 - Y0), px, py));
  // cap rims: top cap, then foot cap
  for (const [py0, ya, yb, foot] of [[694, 1.165, 1.218, false], [746, FY, Y0, true]]) {
    fill(0, py0, S, 50, (u, v, px, py) => {
      const th = u * TAU - PI, y = lerp(yb, ya, v), p = [RC * Math.sin(th), y, RC * Math.cos(th)];
      let c = plain(GRAY, p, px, py);
      if (v < 0.14) c = add(c, 30); if (v > 0.86) c = add(c, -32);
      return foot ? footRust(c, p, th) : capRust(c, p, th);
    });
  }
  // top dome, seen from above
  fill(0, 802, 220, 220, (u, v, px, py) => {
    const x = (u - 0.5) * 2 * RC, z = (v - 0.5) * 2 * RC, p = [x, 1.25, z], r = Math.hypot(x, z);
    let c = plain(GRAY, p, px, py);
    c = add(c, 20 * sm(0.204, 0.216, r) * sm(0.23, 0.219, r) - 18 * sm(0.228, 0.236, r));
    for (const [cx, k] of [[-0.095, 1], [0.095, 0.85]]) {
      const d = Math.hypot(x - cx, z * 0.9 - 0.008) / k + (fbm(p, 40) - 0.5) * 0.05;
      c = mix(c, [86, 120, 101], sm(0.075, 0.035, d) * 0.9);
      c = mix(c, [128, 162, 138], sm(0.048, 0.028, d) * sm(0.45, 0.62, fbm(p, 90)));
      c = mix(c, [52, 62, 52], sm(0.033, 0.022, d) * 0.7);
    }
    return c;
  });
  // swatches
  const flat = (x, y, w, h, base, amp = 1) => fill(x, y, w, h, (u, v, px, py) => plain(base, [u * 0.2, v * 0.2, 0.3], px, py, amp));
  fill(570, 802, 100, 220, (u, v, px, py) => {
    const p = [u * 0.09, v * 0.3, 0.7];
    let c = plain([150, 94, 66], p, px, py, 1.3);
    c = mix(c, [112, 74, 56], sm(0.45, 0.7, fbm(p, 25)) * 0.7);
    const d = 1 - v + (fbm(p, 60) - 0.5) * 0.28;   // green crust at the root
    return mix(c, mix([82, 126, 104], [132, 166, 140], fbm(p, 120)), sm(0.34, 0.2, d));
  });
  flat(680, 802, 100, 100, [138, 111, 66], 1.6);
  flat(680, 912, 100, 110, [84, 82, 76], 1.4);
  fill(790, 802, 100, 100, (u, v, px, py) => {
    const p = [u * 0.15, v * 0.15, 0.1];
    return mix(plain([88, 86, 82], p, px, py), rustColor(p), sm(0.35, 0.55, fbm(p, 30) + (v - 0.5) * 0.5));
  });
  fill(790, 912, 100, 110, (u, v, px, py) => add([30, 22, 18], (fbm([u * 0.2, v * 0.2, 0], 40) - 0.5) * 26));
  flat(900, 802, 60, 60, [34, 28, 24]);
  flat(900, 870, 50, 50, [128, 62, 48]);
  flat(960, 870, 50, 50, [46, 46, 48]);
  flat(230, 922, 160, 100, [124, 118, 104], 1.3);
  // cover plates
  for (const x of [230, 400]) fill(x, 802, 160, 116, (u, v, px, py) => plain([184, 180, 165], [u * 0.17 + x, v * 0.12, 0], px, py));
  g.putImageData(img, 0, 0);

  const plateDetail = (x0, w, h, screws = 4) => {
    g.save(); g.translate(x0, 802); g.scale(160 / w, 116 / h);
    g.lineWidth = 4;
    g.strokeStyle = "rgba(255,252,236,0.75)"; g.beginPath(); g.moveTo(3, h - 3); g.lineTo(3, 3); g.lineTo(w - 3, 3); g.stroke();
    g.strokeStyle = "rgba(60,54,44,0.6)"; g.beginPath(); g.moveTo(3, h - 3); g.lineTo(w - 3, h - 3); g.lineTo(w - 3, 3); g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = "rgba(70,64,52,0.35)"; g.strokeRect(17, 20, w - 34, h - 40);
    g.strokeStyle = "rgba(255,252,236,0.45)"; g.strokeRect(19.5, 22.5, w - 34, h - 40);
    for (const [sx, sy] of [[12, 12], [w - 12, 12], [w - 12, h - 12], [12, h - 12]]) {
      if (screws === 1 && (sx > 12 || sy > 12)) { g.fillStyle = "#4a4238"; g.beginPath(); g.arc(sx, sy, 3.5, 0, TAU); g.fill(); continue; }
      g.fillStyle = "rgba(255,250,232,0.8)"; g.beginPath(); g.arc(sx - 0.8, sy - 0.8, 7, 0, TAU); g.fill();
      g.fillStyle = "#6e675a"; g.beginPath(); g.arc(sx + 0.6, sy + 0.6, 6, 0, TAU); g.fill();
      g.strokeStyle = "#35302a"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(sx - 4, sy - 1.5); g.lineTo(sx + 4, sy + 1.5); g.stroke();
    }
    g.restore();
  };
  plateDetail(230, 176, 130); plateDetail(400, 170, 120, 1);

  // faded rating label, drawn in millimetres on the jacket
  const mx = 1024 / (TAU * R * 1000), my = 690 / ((Y1 - Y0) * 1000);
  g.save(); g.translate(512 - 85 * mx, (Y1 - 0.69) * 1000 * my); g.scale(mx, my);
  g.fillStyle = "#bfb89c"; g.fillRect(0, 0, 170, 122);
  g.fillStyle = "#5a666b"; g.fillRect(0, 0, 170, 34);
  g.fillStyle = "#d3c9a8"; g.font = "bold 24px sans-serif"; g.textAlign = "center"; g.fillText("OSTRAVAL", 85, 26);
  g.fillStyle = "#4a463c"; g.font = "bold 17px sans-serif"; g.fillText("ELECTRIC 180 L", 85, 57);
  g.fillStyle = "#6a6455";
  for (let i = 0; i < 4; i++) { g.fillRect(14, 68 + i * 11, 62, 4); g.fillRect(90, 68 + i * 11, i % 2 ? 46 : 62, 4); }
  g.fillStyle = "#8a5a44"; g.fillRect(14, 111, 142, 5);
  for (let i = 0; i < 260; i++) {             // sun fading
    g.fillStyle = `rgba(192,187,168,${0.05 + hash(i, 1) * 0.11})`;
    g.beginPath(); g.arc(hash(i, 2) * 160 + 5, hash(i, 3) * 112 + 5, 3 + hash(i, 4) * 9, 0, TAU); g.fill();
  }
  g.restore();
  // wire shadows on the foam
  g.save(); g.lineCap = "round"; g.strokeStyle = "rgba(40,26,14,0.3)"; g.lineWidth = 7;
  const at = (s, y) => [512 + s * 1000 * mx, (Y1 - y) * 1000 * my];
  for (const path of [[[0.022, 0.432], [0.046, 0.402], [0.056, 0.37]], [[0.052, 0.442], [0.068, 0.416], [0.07, 0.385]]]) {
    g.beginPath(); path.forEach((q, i) => g[i ? "lineTo" : "moveTo"](...at(...q))); g.stroke();
  }
  g.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const polar = (r, th, y) => V(r * Math.sin(th), y, r * Math.cos(th));
const radial = (th) => V(Math.sin(th), 0, Math.cos(th));
const thk = (k) => -PI + (k * TAU) / SIDES;
// radius of the flat-sided jacket in a given direction
const rPoly = (th) => { const step = TAU / SIDES, d = (((th + PI) % step) + step) % step - step / 2; return (R * Math.cos(step / 2)) / Math.cos(d); };

class Build {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  v(p, n, px, py) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(px / S, 1 - py / S); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  // corners in order, counter-clockwise from outside
  quad(ps, uvs, n) {
    const nn = n || V(0, 0, 0).subVectors(ps[1], ps[0]).cross(V(0, 0, 0).subVectors(ps[3], ps[0])).normalize();
    const ids = ps.map((p, k) => this.v(p, Array.isArray(nn) ? nn[k] : nn, ...uvs[k]));
    this.tri(ids[0], ids[1], ids[2]); this.tri(ids[0], ids[2], ids[3]);
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.name = name; return m;
  }
}
const mid = ([x, y, w, h]) => [x + w / 2, y + h / 2];
const SW = { copper: [572, 804, 96, 216], brass: [682, 804, 96, 96], steel: [682, 914, 96, 106], foot: [792, 804, 96, 96], inner: [792, 914, 96, 106], dark: [902, 804, 56, 56], red: [902, 872, 46, 46], black: [962, 872, 46, 46], back: [232, 924, 156, 96], drip: [572, 806, 96, 130] };

// a tube along points; radii may differ at each point
function tube(B, pts, rad, sides, sw, { capA = false, capB = true, cut = null, capSw = sw } = {}) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const rings = [], tans = [];
  let n1 = null;
  for (let i = 0; i < pts.length; i++) {
    const a = i ? pts[i].clone().sub(pts[i - 1]).normalize() : null, b = i < pts.length - 1 ? pts[i + 1].clone().sub(pts[i]).normalize() : null;
    const t = a && b ? a.clone().add(b).normalize() : (a || b);
    if (!n1) n1 = Math.abs(t.y) < 0.9 ? V(0, 1, 0).cross(t).normalize() : V(1, 0, 0);
    n1 = n1.clone().addScaledVector(t, -n1.dot(t)).normalize();
    const n2 = t.clone().cross(n1), r = Array.isArray(rad) ? rad[i] : rad, ring = [];
    for (let j = 0; j <= sides; j++) {
      const q = (j / sides) * TAU, o = n1.clone().multiplyScalar(Math.cos(q)).addScaledVector(n2, Math.sin(q));
      const p = pts[i].clone().addScaledVector(o, r);
      if (cut && i === pts.length - 1) p.y += cut(j % sides);
      ring.push({ p, o, uv: [sw[0] + (j / sides) * sw[2], sw[1] + sw[3] * (1 - len[i] / len[len.length - 1])] });
    }
    rings.push(ring); tans.push(t);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const A = rings[i].map((q) => B.v(q.p, q.o, ...q.uv)), C = rings[i + 1].map((q) => B.v(q.p, q.o, ...q.uv));
    for (let j = 0; j < sides; j++) { B.tri(A[j], A[j + 1], C[j + 1]); B.tri(A[j], C[j + 1], C[j]); }
  }
  const cap = (i, dir) => {
    const n = tans[i].clone().multiplyScalar(dir), c = mid(capSw);
    const ids = rings[i].slice(0, sides).map((q, j) => B.v(q.p, n, c[0] + Math.cos((j / sides) * TAU) * 18, c[1] + Math.sin((j / sides) * TAU) * 18));
    for (let j = 1; j < sides - 1; j++) dir > 0 ? B.tri(ids[0], ids[j], ids[j + 1]) : B.tri(ids[0], ids[j + 1], ids[j]);
  };
  if (capA) cap(0, -1);
  if (capB) cap(pts.length - 1, 1);
}

function jacket(B) {
  // most columns are just top and bottom; three carry the dent as [height, depth], and the two beside it
  // get one point halfway so no long edge bridges the hollow
  const dent = { 2: [[0.90, 0]], 6: [[0.90, 0]], 3: [[0.72, 0], [0.85, 0.036], [0.99, 0.044], [1.11, 0]], 4: [[0.68, 0], [0.84, 0.064], [0.98, 0.068], [1.12, 0]], 5: [[0.70, 0], [0.84, 0.036], [0.96, 0.048], [1.10, 0]] };
  const cols = [];
  for (let k = 0; k <= SIDES; k++) {
    const th = thk(k);
    cols.push([[Y0, 0], ...(dent[k] || []), [Y1, 0]].map(([y, d]) => ({ p: polar(R - d, th, y), n: radial(th), th, y, d, sum: V(0, 0, 0) })));
  }
  const tris = [];
  for (let k = 0; k < SIDES; k++) {
    const L = cols[k], Q = cols[k + 1];
    let i = 0, j = 0;
    while (i < L.length - 1 || j < Q.length - 1) {
      if (j === Q.length - 1 || (i < L.length - 1 && L[i + 1].y <= Q[j + 1].y)) { tris.push([L[i], Q[j], L[i + 1]]); i++; }
      else { tris.push([L[i], Q[j], Q[j + 1]]); j++; }
    }
  }
  for (const [a, b, c] of tris) {
    const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    a.sum.add(n); b.sum.add(n); c.sum.add(n);
  }
  for (const col of cols) for (const q of col) {
    if (q.d > 0 || (q.y > Y0 && q.y < Y1)) q.n = q.sum.normalize();
    q.id = B.v(q.p, q.n, ((q.th + PI) / TAU) * S, ((Y1 - q.y) / (Y1 - Y0)) * 690);
  }
  for (const t of tris) B.tri(t[0].id, t[1].id, t[2].id);
}

function caps(B) {
  const strip = (k, py) => [(k / SIDES) * S, py];
  const disc = (p) => [110 + (p.x / RC) * 110, 912 + (p.z / RC) * 110];
  const flatUV = (p) => [mid(SW.steel)[0] + p.x * 180, mid(SW.steel)[1] + p.z * 180];
  const up = V(0, 1, 0), down = V(0, -1, 0);
  const tilt = (th, h, v) => radial(th).multiplyScalar(h).setY(v).normalize();
  for (let k = 0; k < SIDES; k++) {
    const a = thk(k), b = thk(k + 1);
    const band = (r0, y0, r1, y1, uv, n) => {
      const ps = [polar(r0, a, y0), polar(r0, b, y0), polar(r1, b, y1), polar(r1, a, y1)];
      B.quad(ps, uv(ps), n);
    };
    // foot cap side and its ledge
    band(RC, FY, RC, Y0, () => [strip(k, 796), strip(k + 1, 796), strip(k + 1, 746), strip(k, 746)], [radial(a), radial(b), radial(b), radial(a)]);
    band(RC, Y0, R - 0.001, Y0, () => [strip(k, 752), strip(k + 1, 752), strip(k + 1, 747), strip(k, 747)], up);
    // top cap: lip, edge, bevel
    band(R - 0.001, Y1, RC, Y1, () => [strip(k, 744), strip(k + 1, 744), strip(k + 1, 739), strip(k, 739)], down);
    const e = [tilt(a, 1, 0.2), tilt(b, 1, 0.2)];
    band(RC, Y1, RC, 1.217, () => [strip(k, 744), strip(k + 1, 744), strip(k + 1, 694), strip(k, 694)], [radial(a), radial(b), e[1], e[0]]);
    band(RC, 1.217, 0.214, 1.235, (ps) => ps.map(disc), [e[0], e[1], tilt(b, 0.22, 1), tilt(a, 0.22, 1)]);
    const ps = [polar(0.214, a, 1.235), polar(0.214, b, 1.235), V(0, 1.251, 0)];
    const ns = [tilt(a, 0.22, 1), tilt(b, 0.22, 1), up];
    B.tri(...ps.map((p, i) => B.v(p, ns[i], ...disc(p))));
  }
  const under = [];
  for (let k = 0; k < SIDES; k++) { const p = polar(RC, thk(k), FY); under.push(B.v(p, down, ...flatUV(p))); }
  for (let k = 1; k < SIDES - 1; k++) B.tri(under[0], under[k + 1], under[k]);
}

// the upper plate, fixed: two faces that follow the jacket, and its edge
function upperPlate(B) {
  const ths = [-22 * D, 0, 22 * D], ya = 0.792, yb = 0.922;
  const P = (i, y, lift) => polar(rPoly(ths[i]) + lift, ths[i], y);
  const uv = (i, y) => [232 + (i / 2) * 156, 804 + ((yb - y) / (yb - ya)) * 112];
  for (let i = 0; i < 2; i++) B.quad([P(i, ya, 0.007), P(i + 1, ya, 0.007), P(i + 1, yb, 0.007), P(i, yb, 0.007)], [uv(i, ya), uv(i + 1, ya), uv(i + 1, yb), uv(i, yb)], [radial(ths[i]), radial(ths[i + 1]), radial(ths[i + 1]), radial(ths[i])]);
  const loop = [[0, ya], [1, ya], [2, ya], [2, yb], [1, yb], [0, yb]];
  loop.forEach(([i, y], k) => {
    const [j, z] = loop[(k + 1) % loop.length], top = y === yb && z === yb;
    const u = top ? [[240, 807], [380, 807], [380, 806], [240, 806]] : [[240, 1000], [380, 1000], [380, 960], [240, 960]];
    B.quad([P(i, y, -0.002), P(j, z, -0.002), P(j, z, 0.007), P(i, y, 0.007)], u);
  });
}

// the lower plate, hanging by its top left screw: laid out flat, turned, then wrapped on the jacket
function lowerPlate(B) {
  const W = 0.17, H = 0.12, N = 4, turn = -47 * D;
  const P = (i, row, r) => {
    const a = (i / N) * W - 0.012, b = (row ? 0 : -H) + 0.012;
    const s = -0.073 + a * Math.cos(turn) - b * Math.sin(turn), y = 0.45 + a * Math.sin(turn) + b * Math.cos(turn);
    return polar(r, s / R, y);
  };
  const OUT = R + 0.012, IN = R + 0.006;
  const nrm = (p) => V(p.x, 0, p.z).normalize();
  const uv = (i, row) => [401 + (i / N) * 158, row ? 803 : 917];
  const bk = (i, row) => [240 + (i / N) * 140, row ? 930 : 1015];
  for (let i = 0; i < N; i++) {
    const f = [P(i, 0, OUT), P(i + 1, 0, OUT), P(i + 1, 1, OUT), P(i, 1, OUT)];
    B.quad(f, [uv(i, 0), uv(i + 1, 0), uv(i + 1, 1), uv(i, 1)], f.map(nrm));
    const g = [P(i + 1, 0, IN), P(i, 0, IN), P(i, 1, IN), P(i + 1, 1, IN)];
    B.quad(g, [bk(i + 1, 0), bk(i, 0), bk(i, 1), bk(i + 1, 1)], g.map((p) => nrm(p).negate()));
  }
  const loop = [];
  for (let i = 0; i <= N; i++) loop.push([i, 0]);
  for (let i = N; i >= 0; i--) loop.push([i, 1]);
  loop.forEach(([i, r], k) => {
    const [j, q] = loop[(k + 1) % loop.length];
    B.quad([P(i, r, IN), P(j, q, IN), P(j, q, OUT), P(i, r, OUT)], [[240, 960], [300, 960], [300, 940], [240, 940]]);
  });
}

function box(B, c, ax, ay, az, sw) {
  const P = (i, j, k) => c.clone().addScaledVector(ax, i).addScaledVector(ay, j).addScaledVector(az, k);
  const u = [[sw[0], sw[1] + sw[3]], [sw[0] + sw[2], sw[1] + sw[3]], [sw[0] + sw[2], sw[1]], [sw[0], sw[1]]];
  for (const f of [
    [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]],
    [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
    [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
  ]) B.quad(f.map((q) => P(...q)), u);
}

function fittings(B) {
  // three feet
  for (const th of [58 * D, -58 * D, PI]) {
    const c = polar(0.196, th, 0);
    tube(B, [c.clone(), c.clone().setY(FY + 0.004)], [0.024, 0.033], 6, SW.foot, { capA: true, capB: false });
  }
  // copper pipes on their nuts
  for (const x of [-0.095, 0.095]) tube(B, [V(x, 1.236, 0), V(x, 1.267, 0)], 0.025, 6, SW.brass);
  tube(B, [V(-0.095, 1.25, 0), V(-0.095, 1.322, 0)], 0.0145, 6, SW.copper, { capSw: SW.dark, cut: (j) => [0.012, 0.005, -0.009, -0.014, -0.006, 0.007][j] });
  tube(B, [V(0.095, 1.25, 0), V(0.095, 1.322, 0), V(0.124, 1.354, 0.003), V(0.228, 1.356, 0.02)], 0.0145, 6, SW.copper, { capSw: SW.dark });
  // drain tap
  const tap = (r, y, side = 0) => polar(r, TAPTH, y).addScaledVector(V(Math.cos(TAPTH), 0, -Math.sin(TAPTH)), side);
  tube(B, [tap(0.222, TAPY), tap(0.247, TAPY)], 0.026, 6, SW.brass);
  tube(B, [tap(0.245, TAPY), tap(0.282, TAPY)], 0.017, 6, SW.brass);
  tube(B, [tap(0.27, TAPY), tap(0.294, TAPY - 0.01), tap(0.297, TAPY - 0.045)], 0.011, 5, SW.brass, { capSw: SW.dark });
  tube(B, [tap(0.266, TAPY + 0.012), tap(0.266, TAPY + 0.034)], 0.007, 3, SW.brass, { capB: false });
  tube(B, [tap(0.266, TAPY + 0.03), tap(0.266, TAPY + 0.042)], 0.03, 6, SW.red, { capA: true });
  // relief valve with its lever and drip pipe
  const th = 77 * D, side = V(Math.cos(th), 0, -Math.sin(th)), out = radial(th);
  tube(B, [polar(0.218, th, 1.06), polar(0.258, th, 1.06)], 0.021, 6, SW.brass, { capB: false });
  tube(B, [polar(0.266, th, 1.032), polar(0.266, th, 1.09)], 0.026, 6, SW.brass, { capA: true });
  const lever = out.clone().multiplyScalar(0.93).setY(0.36).normalize();
  const flat = side.clone(), thin = lever.clone().cross(flat).normalize();
  box(B, polar(0.29, th, 1.104), lever.clone().multiplyScalar(0.038), thin.multiplyScalar(thin.y < 0 ? -0.0045 : 0.0045), flat.multiplyScalar(thin.y < 0 ? -0.011 : 0.011), SW.steel);
  tube(B, [polar(0.268, th, 0.07), polar(0.268, th, 1.04)], 0.011, 4, SW.drip, { capA: true, capB: false });
  // two wires out of the foam
  const w = (s, y, r) => polar(r, s / R, y);
  tube(B, [w(0.012, 0.442, 0.22), w(0.028, 0.434, 0.258), w(0.049, 0.408, 0.256), w(0.05, 0.368, 0.243)], 0.0055, 3, SW.red, { capSw: SW.brass });
  tube(B, [w(0.045, 0.45, 0.22), w(0.066, 0.43, 0.255), w(0.066, 0.378, 0.244)], 0.0055, 3, SW.black, { capSw: SW.brass });
  // dark wall seen through the rust hole, sloping out at its foot to meet the jacket, so no ground shows from above
  for (let k = 0; k < 3; k++) {
    const a = HOLE.th - 45 * D + k * 30 * D, b = a + 30 * D, r = R - 0.036, f = R - 0.006;
    const ps = [polar(f, a, 0.075), polar(f, b, 0.075), polar(r, b, 0.275), polar(r, a, 0.275)];
    const [x, y, ww, h] = SW.inner;
    B.quad(ps, [[x + (k / 3) * ww, y + h], [x + ((k + 1) / 3) * ww, y + h], [x + ((k + 1) / 3) * ww, y], [x + (k / 3) * ww, y]], [radial(a), radial(b), radial(b), radial(a)]);
  }
  for (const [th2, flip] of [[HOLE.th - 45 * D, false], [HOLE.th + 45 * D, true]]) {
    const ps = [polar(R - 0.006, th2, 0.075), polar(R - 0.036, th2, 0.275), polar(R - 0.003, th2, 0.275)];
    const [x, y, ww, h] = SW.inner, uvs = [[x, y + h], [x + ww, y], [x, y]];
    const n = V(0, 0, 0).subVectors(ps[1], ps[0]).cross(V(0, 0, 0).subVectors(ps[2], ps[0])).normalize().multiplyScalar(flip ? -1 : 1);
    const id = ps.map((p, k) => B.v(p, n, ...uvs[k]));
    flip ? B.tri(id[0], id[2], id[1]) : B.tri(id[0], id[1], id[2]);
  }
}

export default function make(step) {
  if (step === "under") return null;
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.62, metalness: 0.08, alphaTest: 0.5 });
  const body = new Build(), plate = new Build();
  jacket(body); caps(body); upperPlate(body); fittings(body); lowerPlate(plate);
  const g = new THREE.Group(); g.name = "water heater";
  g.add(body.mesh(mat, "body"), plate.mesh(mat, "cover plate"));
  return g;
}
