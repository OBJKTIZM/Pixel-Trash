import * as THREE from "three";
import { toCreasedNormals, mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const S = 1024;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

/* ---------- layout of the parts (metres) ---------- */
const COL = { z: -0.10, r: 0.038 };
const SPIN = 0.075;              // spindle axis, z
const MOTOR = { z: -0.215, r: 0.070, y0: 1.165, y1: 1.39 };
const BASE = [[-0.090, -0.205], [0.090, -0.205], [0.132, -0.125], [0.160, 0.232],
  [0.118, 0.275], [-0.118, 0.275], [-0.160, 0.232], [-0.132, -0.125]];
const COVER = [[-0.062, -0.270], [0, -0.284], [0.062, -0.270], [0.100, -0.228], [0.100, 0.122],
  [0.062, 0.164], [0, 0.178], [-0.062, 0.164], [-0.100, 0.122], [-0.100, -0.228]];
const TAB = { z: 0.085, h: 0.140, y0: 0.795, y1: 0.832, pivY: 0.755, tilt: -12 * PI / 180 };

/* ---------- atlas regions: x, y, w, h in pixels ---------- */
const R = {
  paint: [0, 0, 512, 440], baseSide: [0, 450, 512, 56], baseTop: [520, 8, 320, 480],
  column: [856, 8, 160, 624], tableTop: [8, 520, 300, 300], iron: [316, 520, 192, 188],
  motor: [316, 718, 520, 98], steel: [516, 520, 160, 180], black: [684, 520, 160, 180],
  alu: [848, 642, 168, 170], label: [8, 828, 180, 188], sw: [196, 828, 112, 180],
  chart: [316, 826, 312, 190], inside: [636, 826, 376, 190],
};
const uvp = (px, py) => [px / S, 1 - py / S];

/* ---------- noise ---------- */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.7 + 9, y * 2.7 + 3) * 0.3 + vnoise(x * 7.1 + 2, y * 7.1 + 8) * 0.15;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function polyDist(x, z, poly) {
  let d = 1e9;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const ex = bx - ax, ez = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return d;
}

/* ---------- texture ---------- */
function makeTexture() {
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const BLUE = hex(0x4b5866), IRON = hex(0x4c4945), STEEL = hex(0x74716c), BLACK = hex(0x343331),
    ALU = hex(0x7d7b76), RUST_A = hex(0x58402f), RUST_B = hex(0x6b5140);

  // every pixel: base colour, fine grain, slow unevenness, then an optional extra layer
  function fill(r, base, extra, amp = 1, seed = 0) {
    const [x0, y0, w, h] = r;
    const x1 = Math.max(0, x0 - 4), y1 = Math.max(0, y0 - 4);
    const W = Math.min(S, x0 + w + 4) - x1, H = Math.min(S, y0 + h + 4) - y1;
    const img = g.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const px = x1 + i, py = y1 + j;
      let c = base;
      if (extra) c = extra(px - x0, py - y0, c);
      const k = 1 + amp * ((fbm(px / 70 + seed, py / 70) - 0.5) * 0.14
        + (vnoise(px / 2.1, py / 2.1) - 0.5) * 0.075 + (hash(px, py) - 0.5) * 0.035);
      const o = (j * W + i) * 4;
      img.data[o] = c[0] * k; img.data[o + 1] = c[1] * k; img.data[o + 2] = c[2] * k; img.data[o + 3] = 255;
    }
    g.putImageData(img, x1, y1);
  }
  // one rust film: amount 0..1, soft and ragged, with tiny faint pits
  function rust(c, a, px, py) {
    if (a <= 0) return c;
    let col = mix(RUST_A, RUST_B, sm(0.3, 0.7, fbm(px / 23 + 5, py / 23)));
    const pit = hash(px >> 1, py >> 1);
    if (pit > 0.93) col = [col[0] * 0.84, col[1] * 0.84, col[2] * 0.84];
    return mix(c, col, a * (0.82 + 0.3 * (vnoise(px / 5, py / 5) - 0.5)));
  }
  const rag = (px, py) => (fbm(px / 34, py / 34) - 0.5) * 1.9 + (vnoise(px / 7, py / 7) - 0.5) * 0.5;

  g.fillStyle = "#4b5866"; g.fillRect(0, 0, S, S);
  fill(R.paint, BLUE);

  // base walls: rust from the foot and down from the top edge
  fill(R.baseSide, BLUE, (i, j, c) => {
    const n = rag(i, j * 1.6);
    const foot = sm(0.45, 0.95, j / 56 + n * 0.5);
    const top = sm(0.55, 1.0, 1 - j / 34 + n * 0.8);
    return rust(c, Math.max(foot, top * 0.85), i, j);
  });

  // base top: seen from above, u = x, v = z (front at the bottom)
  const bt = R.baseTop;
  fill(bt, BLUE, (i, j, c) => {
    const x = (i - bt[2] / 2) / 1000, z = (j - bt[3] / 2) / 1000 + 0.035;
    const n = rag(i, j);
    const edge = polyDist(x, z, BASE);
    const fl = Math.hypot(x, z - COL.z) - 0.066;
    let a = 1 - sm(0.006, 0.034, edge - n * 0.030);
    a = Math.max(a, 1 - sm(0.004, 0.030, fl - n * 0.028));
    a = Math.max(a, 0.75 * sm(0.55, 0.72, fbm(i / 85 + 3, j / 85 + 1) + n * 0.05)); // broad film, front half
    return rust(c, a, i, j);
  });
  {
    const X = (x) => bt[0] + bt[2] / 2 + x * 1000, Z = (z) => bt[1] + bt[3] / 2 + (z - 0.035) * 1000;
    // cast inner step
    g.lineJoin = "round"; g.lineCap = "round";
    const inset = [[-0.108, -0.04], [-0.136, 0.222], [-0.108, 0.250], [0.108, 0.250], [0.136, 0.222], [0.108, -0.04]];
    const path = (dy) => { g.beginPath(); inset.forEach(([x, z], k) => g[k ? "lineTo" : "moveTo"](X(x), Z(z) + dy)); };
    g.lineWidth = 3; g.strokeStyle = "rgba(20,18,16,0.32)"; path(0); g.stroke();
    g.strokeStyle = "rgba(190,185,175,0.20)"; path(3); g.stroke();
    // two long slots
    for (const s of [-1, 1]) {
      const seg = (w, col, dx, dy) => {
        g.lineWidth = w; g.strokeStyle = col; g.beginPath();
        g.moveTo(X(s * 0.062) + dx, Z(0.075) + dy); g.lineTo(X(s * 0.078) + dx, Z(0.218) + dy); g.stroke();
      };
      seg(30, "rgba(168,160,148,0.40)", 1.5, 2);
      seg(30, "rgba(20,19,18,0.55)", -1, -1.5);
      seg(23, "#282726", 0, 0);
      seg(11, "rgba(75,62,50,0.45)", 1, 2);
    }
    // bolt bosses at the back
    for (const s of [-1, 1]) {
      g.fillStyle = "rgba(20,18,16,0.55)"; g.beginPath(); g.arc(X(s * 0.078), Z(-0.150), 11, 0, 7); g.fill();
      g.fillStyle = "#4a443d"; g.beginPath(); g.arc(X(s * 0.078) - 1, Z(-0.150) - 1, 8, 0, 7); g.fill();
    }
  }

  // column: rubbed paler where the table bracket has slid; u round, v = height
  const cr = R.column;
  fill(cr, hex(0x696762), (i, j, c) => {
    const y = 0.09 + (1 - j / cr[3]) * 1.08;
    const n = (fbm(i / 18, j / 55) - 0.5) * 0.10;
    const band = sm(0.54, 0.68, y + n) * (1 - sm(0.90, 1.03, y + n));
    const streak = (vnoise(i / 3.2, j / 80) - 0.5) * 7;
    let col = mix(c, hex(0x827f77), band * (0.85 + (vnoise(i / 6, j / 60) - 0.5) * 0.3));
    return [col[0] + streak, col[1] + streak, col[2] + streak];
  }, 0.7, 4);

  // table top: cast iron, rust from the rim and round the centre hole
  const tt = R.tableTop;
  fill(tt, IRON, (i, j, c) => {
    const x = (i - 150) / 1050, z = (j - 150) / 1050;
    const n = rag(i + 300, j);
    const edge = TAB.h - Math.max(Math.abs(x), Math.abs(z));
    const corner = (TAB.h * 2 - 0.028 - Math.abs(x) - Math.abs(z)) * 0.707;
    let a = 1 - sm(0.004, 0.036, Math.min(edge, corner) - n * 0.028);
    a = Math.max(a, 0.9 * (1 - sm(0.022, 0.045, Math.hypot(x, z) - n * 0.02)));
    a = Math.max(a, 0.8 * sm(0.52, 0.72, fbm(i / 75 + 8, j / 75 + 4) + n * 0.05));
    return rust(c, a, i, j);
  }, 1, 7);
  {
    const cx = tt[0] + 150, cy = tt[1] + 150;
    g.lineCap = "round";
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const seg = (w, col, dx, dy) => {
        g.lineWidth = w; g.strokeStyle = col; g.beginPath();
        g.moveTo(cx + sx * 45 + dx, cy + sy * 45 + dy); g.lineTo(cx + sx * 108 + dx, cy + sy * 108 + dy); g.stroke();
      };
      seg(22, "rgba(175,166,152,0.40)", 1.5, 2);
      seg(22, "rgba(18,17,16,0.55)", -1, -1.5);
      seg(16, "#262524", 0, 0);
    }
    // faint turned rings and the centre hole
    for (const r of [31, 70]) {
      g.lineWidth = 2; g.strokeStyle = "rgba(20,18,16,0.20)"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    }
    g.fillStyle = "rgba(170,160,146,0.45)"; g.beginPath(); g.arc(cx + 1, cy + 2, 22, 0, 7); g.fill();
    g.fillStyle = "#232221"; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
  }

  fill(R.iron, IRON, null, 1, 11);

  // motor shell: cooling ribs painted round it
  fill(R.motor, BLUE, (i, j, c) => {
    const inBand = sm(12, 18, j) * (1 - sm(70, 78, j));
    const ph = (i % (520 / 28)) / (520 / 28);
    let k = 1;
    if (ph < 0.22) k = 1 - 0.30 * inBand; else if (ph < 0.42) k = 1 + 0.14 * inBand;
    if (j > 84 && j < 88) k = 0.72;
    if (j >= 88 && j < 91) k = 1.12;
    return [c[0] * k, c[1] * k, c[2] * k];
  });

  fill(R.steel, STEEL, null, 0.8, 2);
  fill(R.black, BLACK, null, 0.8, 5);
  fill(R.alu, ALU, null, 0.8, 9);
  {
    const x = R.alu[0] + R.alu[2] / 2, y = R.alu[1] + R.alu[3] / 2;
    const disc = (r, col, d = 0) => { g.fillStyle = col; g.beginPath(); g.arc(x + d, y + d, r, 0, 7); g.fill(); };
    disc(38, "rgba(30,28,26,0.45)"); disc(34, "#76746f"); disc(22, "rgba(30,28,26,0.55)", 2);
    disc(20, "#85827b"); disc(8, "#3d3c3a");
  }
  fill(R.inside, hex(0x35393e), null, 1, 6);

  // ---- print on the head's front ----
  const text = (s, x, y, size, col, weight = "bold") => {
    g.font = `${weight} ${size}px Arial, Helvetica, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = col; g.fillText(s, x, y);
  };
  fill(R.label, BLUE, null, 1, 0);
  {
    const x = R.label[0] + 90, y = R.label[1];
    g.fillStyle = "rgba(16,18,20,0.45)"; g.fillRect(x - 63, y + 30, 126, 84);
    g.fillStyle = "#a8a08a"; g.fillRect(x - 61, y + 31, 122, 80);
    g.fillStyle = "#3d3c3a"; g.fillRect(x - 57, y + 35, 114, 27);
    text("12 SPEED", x, y + 49, 21, "#b5ac96");
    text("DRILL PRESS", x, y + 75, 15, "#3d3c3a");
    text("1/2 HP  1725 r/min", x, y + 96, 11, "#3d3c3a");
    g.fillStyle = "#8f7a4c"; g.fillRect(x - 55, y + 126, 110, 34);
    text("WEAR EYE", x, y + 137, 13, "#33302b");
    text("PROTECTION", x, y + 151, 13, "#33302b");
  }
  // switch box face
  fill(R.sw, hex(0x3d3c3a), null, 0.8, 3);
  {
    const x = R.sw[0] + 56, y = R.sw[1];
    const button = (cy, col, label) => {
      g.fillStyle = "#222120"; g.beginPath(); g.arc(x, y + cy, 34, 0, 7); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(x, y + cy, 28, 0, 7); g.fill();
      text(label, x, y + cy + 1, 22, "#c2baa4");
    };
    button(48, "#525a4c", "ON");
    button(130, "#6f3a33", "OFF");
  }
  // speed chart under the lid
  fill(R.chart, BLUE, null, 1, 8);
  {
    const x = R.chart[0], y = R.chart[1];
    g.fillStyle = "rgba(16,18,20,0.45)"; g.fillRect(x + 28, y + 24, 260, 148);
    g.fillStyle = "#aca38d"; g.fillRect(x + 30, y + 24, 256, 144);
    text("SPINDLE SPEEDS  r/min", x + 158, y + 41, 18, "#35332f");
    g.fillStyle = "#35332f"; g.fillRect(x + 40, y + 54, 236, 2);
    const sp = ["250", "430", "620", "1100", "1700", "3100"];
    sp.forEach((s, k) => {
      const cx = x + 40 + (k % 3) * 80, cy = y + 62 + Math.floor(k / 3) * 52;
      // two stepped pulleys, the belt on one step
      for (let p = 0; p < 2; p++) for (let n = 0; n < 3; n++) {
        const w = 12 + (p ? 2 - n : n) * 6, px = cx + 16 + p * 40;
        g.fillStyle = "#6b665a"; g.fillRect(px - w / 2, cy + n * 8, w, 6);
      }
      g.fillStyle = "#35332f"; g.fillRect(cx + 16, cy + (k % 3) * 8 + 1, 40, 3);
      text(s, cx + 36, cy + 35, 15, "#35332f");
    });
  }

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/* ---------- mesh building ---------- */
class Part {
  constructor() { this.p = []; this.u = []; }
  // out: a direction the face must point towards
  tri(a, b, c, ua, ub, uc, out) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(out) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    this.p.push(a, b, c); this.u.push(ua, ub, uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud, out) {
    this.tri(a, b, c, ua, ub, uc, out); this.tri(a, c, d, ua, uc, ud, out);
  }
  poly(pts, uvf, out) {
    for (let i = 1; i < pts.length - 1; i++)
      this.tri(pts[0], pts[i], pts[i + 1], uvf(pts[0]), uvf(pts[i]), uvf(pts[i + 1]), out);
  }
  geo(crease = 40) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.flatMap((v) => [v.x, v.y, v.z]), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u.flat(), 2));
    g.computeVertexNormals();
    return toCreasedNormals(g, crease * PI / 180);
  }
}
// planar map of two coordinates into a region, centred on (cu, cv)
const planar = (r, ku, kv, cu, cv, su, sv = su, flipU = 1) => (p) =>
  uvp(r[0] + r[2] / 2 + flipU * (p[ku] - cu) * su, r[1] + r[3] / 2 - (p[kv] - cv) * sv);
// box map onto plain paint (or another plain region)
function box(r, c, scale = 900) {
  return (n) => {
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    const [ku, kv] = ax > ay && ax > az ? ["z", "y"] : ay > az ? ["x", "z"] : ["x", "y"];
    return planar(r, ku, kv, c[ku], c[kv], scale);
  };
}
const mean = (pts) => pts.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(pts.length);
// join two rings; faces point away from the line between the ring centres
function band(part, A, B, uvOf, hint) {
  const ca = mean(A.map((p) => p.clone())), cb = mean(B.map((p) => p.clone()));
  const n = A.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const q = [A[i], A[j], B[j], B[i]];
    const out = hint ? hint.clone() : mean(q.map((p) => p.clone())).sub(ca.clone().add(cb).multiplyScalar(0.5));
    const uv = uvOf(i, out);
    part.quad(...q, uv(q[0], 0), uv(q[1], 1), uv(q[2], 2), uv(q[3], 3), out);
  }
}
const plain = (f) => (i, out) => { const g = f(out); return (p) => g(p); };
function ring(c, axis, r, n, phase = 0) {
  const a = axis.clone().normalize();
  const u = (Math.abs(a.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).cross(a).normalize();
  const v = a.clone().cross(u);
  return Array.from({ length: n }, (_, i) => {
    const t = phase + i / n * PI * 2;
    return c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r);
  });
}
// wrap a region once round a band: u by side, v from ring A (bottom of region) to ring B
const wrap = (r, n, vA, vB) => (i) => (p, k) => {
  const s = (k === 0 || k === 3) ? i : i + 1;
  return uvp(r[0] + r[2] * s / n, k < 2 ? vA : vB);
};
// inset of a convex outline in the x-z plane
function inset(poly, d) {
  const n = poly.length;
  const cen = poly.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
  const lines = poly.map((a, i) => {
    const b = poly[(i + 1) % n];
    let nx = -(b[1] - a[1]), nz = b[0] - a[0];
    const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    if (nx * (cen[0] - a[0]) + nz * (cen[1] - a[1]) < 0) { nx = -nx; nz = -nz; }
    return { a: [a[0] + nx * d, a[1] + nz * d], e: [b[0] - a[0], b[1] - a[1]] };
  });
  return poly.map((_, i) => {
    const p = lines[(i + n - 1) % n], q = lines[i];
    const den = p.e[0] * q.e[1] - p.e[1] * q.e[0];
    const t = ((q.a[0] - p.a[0]) * q.e[1] - (q.a[1] - p.a[1]) * q.e[0]) / den;
    return [p.a[0] + p.e[0] * t, p.a[1] + p.e[1] * t];
  });
}
const at = (poly, y) => poly.map(([x, z]) => V(x, y, z));
const UP = V(0, 1, 0), DOWN = V(0, -1, 0);

export default function make() {
  const map = makeTexture();
  const paint = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.05 });
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.64, metalness: 0.3 });
  paint.name = "paint"; metal.name = "metal";

  const P = new Part();   // painted body
  const M = new Part();   // bare metal, fixed
  const BL = new Part();  // black rubber and oxide
  const geosPaint = [], geosMetal = [];

  /* base plate */
  {
    const B = new Part();
    const low = at(BASE, 0), mid = at(BASE, 0.044), top = at(inset(BASE, 0.011), 0.056);
    let run = 0;
    const lens = BASE.map((a, i) => { const b = BASE[(i + 1) % 8]; return Math.hypot(b[0] - a[0], b[1] - a[1]); });
    const total = lens.reduce((a, b) => a + b);
    const starts = lens.map((l) => { const s = run; run += l; return s; });
    const side = (y0, y1) => (i) => (p, k) => {
      const s = (k === 0 || k === 3) ? starts[i] : starts[i] + lens[i];
      const y = k < 2 ? y0 : y1;
      return uvp(R.baseSide[0] + s / total * R.baseSide[2], R.baseSide[1] + (1 - y / 0.056) * R.baseSide[3]);
    };
    band(B, low, mid, side(0, 0.044));
    const topUV = planar(R.baseTop, "x", "z", 0, 0.035, 1000, -1000);
    band(B, mid, top, () => (p) => topUV(p));
    B.poly(top, topUV, UP);
    B.poly(low, planar(R.iron, "x", "z", 0, 0.035, 380), DOWN);
    geosPaint.push(B.geo(32));
  }
  /* column socket */
  {
    const F = new Part();
    const A = ring(V(0, 0.056, COL.z), UP, 0.074, 8), B = ring(V(0, 0.106, COL.z), UP, COL.r + 0.006, 8);
    band(F, A, B, wrap(R.baseSide, 8, R.baseSide[1] + 54, R.baseSide[1] + 22));
    geosPaint.push(F.geo(40));
  }
  /* column */
  {
    const Cg = new Part();
    const A = ring(V(0, 0.09, COL.z), UP, COL.r, 12), B = ring(V(0, 1.17, COL.z), UP, COL.r, 12);
    band(Cg, A, B, wrap(R.column, 12, R.column[1] + R.column[3], R.column[1]));
    geosMetal.push(Cg.geo(40));
  }
  /* table bracket: collar, arm, pivot, clamp lever */
  {
    const Br = new Part();
    const c = (y) => V(0, y, COL.z);
    const rr = [ring(c(0.712), UP, COL.r, 10), ring(c(0.712), UP, 0.060, 10),
      ring(c(0.800), UP, 0.060, 10), ring(c(0.800), UP, COL.r, 10)];
    const uv = plain(box(R.iron, c(0.756), 800));
    band(Br, rr[0], rr[1], uv, DOWN);
    band(Br, rr[1], rr[2], uv);
    band(Br, rr[2], rr[3], uv, UP);
    // arm, tapering towards the pivot
    const sq = (z, hw, y0, y1) => [V(-hw, y0, z), V(hw, y0, z), V(hw, y1, z), V(-hw, y1, z)];
    band(Br, sq(-0.050, 0.040, 0.720, 0.792), sq(0.045, 0.032, 0.728, 0.782), plain(box(R.iron, V(0, 0.755, 0), 800)));
    // pivot drum
    const d0 = ring(V(0, TAB.pivY, 0.040), V(0, 0, 1), 0.042, 6), d1 = ring(V(0, TAB.pivY, 0.098), V(0, 0, 1), 0.042, 6);
    band(Br, d0, d1, uv);
    Br.poly(d1, planar(R.iron, "x", "y", 0, TAB.pivY, 900), V(0, 0, 1));
    geosMetal.push(Br.geo(40));
    // clamp lever
    const a = V(0.050, 0.745, -0.092), b = V(0.135, 0.723, -0.052), dir = b.clone().sub(a);
    const k1 = ring(b, dir, 0.010, 5);
    band(BL, ring(a, dir, 0.007, 5), k1, plain(box(R.black, a.clone(), 700)));
    BL.poly(k1, () => uvp(760, 610), dir);
  }

  /* head casting: rounded sections along z */
  {
    const H = new Part();
    const sec = [[-0.060, 1.150], [0.060, 1.150], [0.095, 1.185], [0.102, 1.270], [0.095, 1.362],
      [0.070, 1.392], [-0.070, 1.392], [-0.095, 1.362], [-0.102, 1.270], [-0.095, 1.185]];
    const st = (z, s) => sec.map(([x, y]) => V(x * s, 1.271 + (y - 1.271) * (s === 1 ? 1 : s + (y > 1.3 ? 0.08 : 0)), z));
    const rings = [st(-0.160, 0.82), st(-0.132, 1), st(0.108, 1), st(0.140, 0.82)];
    const uv = plain(box(R.paint, V(0, 1.27, 0)));
    for (let i = 0; i < 3; i++) band(H, rings[i], rings[i + 1], uv);
    H.poly(rings[0], planar(R.paint, "x", "y", 0, 1.27, 900), V(0, 0, -1));
    H.poly(rings[3], planar(R.label, "x", "y", 0, 1.272, 940), V(0, 0, 1));
    geosPaint.push(H.geo(50));
  }
  /* switch box, front left of the head */
  {
    const q = (z) => [V(-0.116, 1.140, z), V(-0.062, 1.140, z), V(-0.062, 1.226, z), V(-0.116, 1.226, z)];
    const a = q(0.110), b = q(0.156);
    band(P, a, b, plain(box(R.black, V(-0.089, 1.183, 0.13), 700)));
    P.poly(b, planar(R.sw, "x", "y", -0.089, 1.183, 2050), V(0, 0, 1));
    P.poly(a, planar(R.black, "x", "y", -0.089, 1.183, 700), V(0, 0, -1));
  }
  /* motor and its mount */
  {
    const Mo = new Part();
    const c = (y) => V(0, y, MOTOR.z);
    const A = ring(c(MOTOR.y0), UP, MOTOR.r - 0.018, 14), B = ring(c(MOTOR.y0 + 0.022), UP, MOTOR.r, 14),
      C = ring(c(MOTOR.y1), UP, MOTOR.r, 14);
    band(Mo, B, C, wrap(R.motor, 14, R.motor[1] + R.motor[3], R.motor[1]));
    band(Mo, A, B, plain(box(R.paint, c(1.18))));
    Mo.poly(A, planar(R.iron, "x", "z", 0, MOTOR.z, 800), DOWN);
    geosPaint.push(Mo.geo(36));
    const q = (z) => [V(-0.042, 1.235, z), V(0.042, 1.235, z), V(0.042, 1.330, z), V(-0.042, 1.330, z)];
    band(P, q(-0.175), q(-0.150), plain(box(R.iron, V(0, 1.28, -0.16), 800)));
  }

  /* belt cover: an open tray */
  {
    const T = new Part();
    const inner = inset(COVER, 0.008);
    const o0 = at(COVER, 1.388), o1 = at(COVER, 1.470), i1 = at(inner, 1.470), i0 = at(inner, 1.398);
    const uv = plain(box(R.paint, V(0, 1.43, -0.05)));
    band(T, o0, o1, uv);
    band(T, o1, i1, uv, UP);
    const cen = V(0, 0, -0.053);
    const insideUV = plain(box(R.inside, V(0, 1.43, -0.05), 750));
    for (let k = 0; k < i1.length; k++) {
      const j = (k + 1) % i1.length, q = [i0[k], i0[j], i1[j], i1[k]];
      const m = mean(q.map((p) => p.clone()));
      const out = V(cen.x - m.x, 0, cen.z - m.z);
      const f = insideUV(k, out);
      T.quad(...q, f(q[0]), f(q[1]), f(q[2]), f(q[3]), out);
    }
    T.poly(i0, planar(R.inside, "x", "z", 0, -0.053, 750), UP);
    T.poly(o0, planar(R.paint, "x", "z", 0, -0.053, 900), DOWN);
    geosPaint.push(T.geo(50));
  }
  /* pulleys, spindle nuts and belt */
  {
    const pulley = (z, r) => {
      const Pu = new Part();
      const c = (y) => V(0, y, z);
      const A = ring(c(1.398), UP, r, 10), B = ring(c(1.444), UP, r, 10);
      const uv = plain(box(R.alu, c(1.35), 900));
      band(Pu, A, B, uv);
      Pu.poly(B, planar(R.alu, "x", "z", 0, z, 1100), UP);
      geosMetal.push(Pu.geo(40));
    };
    pulley(-0.205, 0.048);
    pulley(SPIN, 0.064);
    const path = (extra) => {
      const out = [];
      for (const a of [-90, -45, 0, 45, 90]) out.push([Math.sin(a * PI / 180) * (0.064 + extra), SPIN + Math.cos(a * PI / 180) * (0.064 + extra)]);
      for (const a of [90, 135, 180, 225, 270]) out.push([Math.sin(a * PI / 180) * (0.048 + extra), -0.205 + Math.cos(a * PI / 180) * (0.048 + extra)]);
      return out;
    };
    const o = path(0.010), i = path(0);
    const uv = plain(box(R.black, V(0, 1.42, -0.06), 400));
    band(BL, at(o, 1.412), at(o, 1.442), uv);
    for (let k = 0; k < 10; k++) {
      const j = (k + 1) % 10;
      const q = [V(o[k][0], 1.442, o[k][1]), V(o[j][0], 1.442, o[j][1]), V(i[j][0], 1.442, i[j][1]), V(i[k][0], 1.442, i[k][1])];
      const f = uv(k, UP);
      BL.quad(...q, f(q[0]), f(q[1]), f(q[2]), f(q[3]), UP);
    }
  }

  /* quill, chuck, bit */
  const chuck = new Part(), bit = new Part();
  {
    const c = (y) => V(0, y, SPIN);
    band(M, ring(c(1.096), UP, 0.027, 8), ring(c(1.155), UP, 0.027, 8), plain(box(R.steel, c(1.12), 900)));
    const A = ring(c(1.020), UP, 0.017, 10), B = ring(c(1.064), UP, 0.033, 10), C = ring(c(1.098), UP, 0.030, 10);
    band(chuck, A, B, plain(box(R.steel, c(1.06), 900)));
    band(chuck, B, C, plain(box(R.black, c(1.08), 900)));
    chuck.poly(A, planar(R.black, "x", "z", 0, SPIN, 900), DOWN);
    chuck.poly(C, planar(R.black, "x", "z", 0, SPIN, 900), UP);
    const e = ring(c(0.918), UP, 0.009, 3), f = ring(c(1.022), UP, 0.009, 3), tip = c(0.900);
    band(bit, e, f, plain(box(R.black, c(0.97), 700)));
    for (let k = 0; k < 3; k++)
      bit.tri(tip.clone(), e[k], e[(k + 1) % 3], uvp(770, 600), uvp(765, 615), uvp(780, 615),
        e[k].clone().add(e[(k + 1) % 3]).multiplyScalar(0.5).sub(c(0.93)));
  }

  /* feed handle: hub on the right, three spokes, one broken off */
  const hub = new Part(), knobs = new Part();
  {
    const h = V(0.128, 1.250, 0.030), X = V(1, 0, 0);
    const A = ring(V(0.095, h.y, h.z), X, 0.036, 10), B = ring(V(0.142, h.y, h.z), X, 0.034, 10);
    const uv = plain(box(R.steel, h.clone(), 900));
    band(hub, A, B, uv);
    hub.poly(B, planar(R.steel, "z", "y", h.z, h.y, 900), X);
    for (const [deg, broken] of [[22, false], [142, true], [262, false]]) {
      const t = deg * PI / 180;
      const d = V(0.24, Math.sin(t), Math.cos(t)).normalize();
      const s = h.clone().addScaledVector(V(0, Math.sin(t), Math.cos(t)), 0.022);
      if (broken) {
        const a = ring(s, d, 0.0095, 5), b = ring(s.clone().addScaledVector(d, 0.040), d, 0.0095, 5);
        b[1].addScaledVector(d, 0.009); b[2].addScaledVector(d, 0.013); b[4].addScaledVector(d, -0.004);
        band(hub, a, b, uv);
        hub.poly(b, () => uvp(600, 600), d);
        continue;
      }
      const end = h.clone().addScaledVector(d, 0.160);
      band(hub, ring(s, d, 0.0085, 5), ring(end, d, 0.0085, 5), plain(box(R.steel, s.clone().lerp(end, 0.5), 500)));
      // round knob, no hidden underside
      const r0 = ring(end, d, 0.010, 10), r1 = ring(end.clone().addScaledVector(d, 0.010), d, 0.025, 10),
        r2 = ring(end.clone().addScaledVector(d, 0.031), d, 0.021, 10), top = end.clone().addScaledVector(d, 0.044);
      const ku = plain(box(R.black, end.clone(), 900));
      band(knobs, r0, r1, ku);
      band(knobs, r1, r2, ku);
      for (let k = 0; k < 10; k++) {
        const j = (k + 1) % 10, out = r2[k].clone().add(r2[j]).multiplyScalar(0.5).sub(end);
        const f = ku(k, out);
        knobs.tri(r2[k], r2[j], top.clone(), f(r2[k]), f(r2[j]), f(top), out);
      }
    }
  }

  /* table, tilted on its pivot */
  const table = new Part();
  {
    const h = TAB.h, c = 0.028, z = TAB.z;
    const out = [[-h + c, z - h], [h - c, z - h], [h, z - h + c], [h, z + h - c],
      [h - c, z + h], [-h + c, z + h], [-h, z + h - c], [-h, z - h + c]];
    const a = at(out, TAB.y0), b = at(out, TAB.y1 - 0.007), t = at(inset(out, 0.007), TAB.y1);
    const side = plain(box(R.iron, V(0, TAB.y0 + 0.02, z), 650));
    const topUV = planar(R.tableTop, "x", "z", 0, z, 1050, -1050);
    band(table, a, b, side);
    band(table, b, t, () => (p) => topUV(p));
    table.poly(t, topUV, UP);
    table.poly(a, planar(R.iron, "x", "z", 0, z, 600), DOWN);
  }

  /* lid: hinged on the left edge, open, and bent */
  const lid = new Part();
  {
    // z, half width, opening angle
    const st = [[-0.284, 0.040, 49], [-0.232, 0.102, 49], [-0.045, 0.102, 49], [0.122, 0.102, 63], [0.178, 0.045, 71]];
    const hinge = -0.102, y = 1.473, th = 0.007;
    const rows = st.map(([z, hw, deg]) => {
      const a = deg * PI / 180, u = V(Math.cos(a), Math.sin(a), 0), n = V(-Math.sin(a), Math.cos(a), 0);
      const w0 = 0.102 - hw, w1 = 0.102 + hw;
      const low = [w0, w1].map((w) => V(hinge, y, z).addScaledVector(u, w));
      return { low, high: low.map((p) => p.clone().addScaledVector(n, th)), n, u };
    });
    const topUV = (p) => uvp(256 + (p.z + 0.05) * 900, 220 + (p.x) * 900);
    const chartUV = (z, s) => uvp(R.chart[0] + (0.178 - z) / 0.462 * R.chart[2], R.chart[1] + (1 - s) * R.chart[3]);
    for (let k = 0; k < 4; k++) {
      const A = rows[k], B = rows[k + 1], n = A.n.clone().add(B.n);
      const q = [A.high[0], B.high[0], B.high[1], A.high[1]];
      lid.quad(...q, ...q.map(topUV), n);
      const sA = [(0.102 - st[k][1]) / 0.204, (0.102 + st[k][1]) / 0.204];
      const sB = [(0.102 - st[k + 1][1]) / 0.204, (0.102 + st[k + 1][1]) / 0.204];
      lid.quad(A.low[0], B.low[0], B.low[1], A.low[1], chartUV(st[k][0], sA[0]), chartUV(st[k + 1][0], sB[0]),
        chartUV(st[k + 1][0], sB[1]), chartUV(st[k][0], sA[1]), n.clone().negate());
      for (const e of [0, 1]) {
        const o = A.u.clone().multiplyScalar(e ? 1 : -1);
        const s = [A.low[e], B.low[e], B.high[e], A.high[e]];
        lid.quad(...s, uvp(20, 20), uvp(200, 20), uvp(200, 27), uvp(20, 27), o);
      }
    }
    for (const [k, dz] of [[0, -1], [4, 1]]) {
      const A = rows[k];
      lid.quad(A.low[0], A.low[1], A.high[1], A.high[0], uvp(20, 40), uvp(100, 40), uvp(100, 47), uvp(20, 47), V(0, 0, dz));
    }
  }

  /* ---------- assemble ---------- */
  const inner = new THREE.Group();
  const add = (name, geo, mat) => {
    const m = new THREE.Mesh(geo, mat); m.name = name;
    m.castShadow = m.receiveShadow = true; inner.add(m); return m;
  };
  geosPaint.push(P.geo(40));
  geosMetal.push(M.geo(75));
  add("body", mergeGeometries(geosPaint), paint);
  add("steel", mergeGeometries(geosMetal), metal);
  add("belt", BL.geo(50), paint);
  add("chuck", chuck.geo(36), metal);
  add("bit", bit.geo(65), metal);
  add("feed handle", mergeGeometries([hub.geo(65), knobs.geo(65)]), metal);

  const tg = table.geo(32);
  tg.translate(0, -TAB.pivY, 0).rotateZ(TAB.tilt).translate(0, TAB.pivY, 0);
  add("table", tg, metal);
  add("lid", lid.geo(30), paint);

  const turned = new THREE.Group();
  turned.add(inner);
  const b = new THREE.Box3().setFromObject(inner, true), c = b.getCenter(V(0, 0, 0));
  inner.position.set(-c.x, -b.min.y, -c.z);
  turned.rotation.y = -15 * PI / 180;
  const root = new THREE.Group();
  root.name = "drill press";
  root.add(turned);
  return root;
}
