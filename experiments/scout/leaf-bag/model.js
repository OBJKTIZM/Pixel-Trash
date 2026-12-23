import * as THREE from "three";

// A tall kraft-paper yard-waste bag of dead leaves, left out to rot.
// One material, one 1024 canvas: the bag unwrapped on top, then leaves and flap below.

const TEX = 1024;
const BODY_H = 600;          // canvas rows used by the unwrapped bag
const Y_MAX = 0.78;          // height those rows cover
const R_MASS = [0, 610, 420, 414];
const R_FLAP = [432, 872, 400, 150];
const R_BASE = [842, 610, 180, 160];
const R_LEAF = [[432, 612], [536, 612], [640, 612], [744, 612], [432, 742], [536, 742]].map(p => [p[0], p[1], 100, 124]);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let xf = x - xi, yf = y - yi;
  xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------- shape ----------------
// Ring order runs left to right as seen from outside: front, right gusset, back, left gusset.
// 0 FL, 1 Fa, 2 Fb, 3 FR, 4 Rm, 5 BR, 6 Bb, 7 Ba, 8 BL, 9 Lm
function ring(y, hw, hd, bulge, gus) {
  return [
    V(-hw, y, hd), V(-hw * 0.36, y, hd + bulge), V(hw * 0.36, y, hd + bulge), V(hw, y, hd),
    V(hw - gus, y, 0),
    V(hw, y, -hd), V(hw * 0.36, y, -hd - bulge), V(-hw * 0.36, y, -hd - bulge), V(-hw, y, -hd),
    V(-hw + gus, y, 0),
  ];
}

function bagRings() {
  const R = [
    ring(0.000, 0.180, 0.122, 0.010, 0.004),
    ring(0.050, 0.193, 0.134, 0.020, 0.000),
    ring(0.170, 0.198, 0.132, 0.022, 0.006),
    ring(0.335, 0.207, 0.130, 0.024, 0.012),
    ring(0.500, 0.200, 0.122, 0.020, 0.020),
    ring(0.610, 0.189, 0.110, 0.013, 0.027),
    ring(0.700, 0.182, 0.098, 0.008, 0.035),
  ];
  // slumped, not machined: the soggy foot sags unevenly, the middle leans a little
  R[0][2].y = 0.004; R[0][7].y = 0.003; R[0][5].y = 0.002;
  R[1][1].z += 0.008; R[1][9].x -= 0.008; R[1][5].x += 0.006; R[1][5].z -= 0.006;
  R[2][4].x += 0.004; R[2][3].x += 0.006; R[2][7].z -= 0.008;
  R[3][2].z += 0.008; R[3][9].x -= 0.006;
  R[4][1].z -= 0.008; R[4][5].x += 0.004;
  // the rotted corner (front left) falls in
  R[1][0].set(-0.140, 0.052, 0.094);
  R[2][0].set(-0.190, 0.165, 0.126);
  // the rim, split down the front right corner
  const t = R[6];
  t[0].set(-0.180, 0.672, 0.092);
  t[1].set(-0.066, 0.668, 0.102);
  t[2].set(0.062, 0.690, 0.128);
  t[3].set(0.188, 0.528, 0.116);
  t[4].set(0.196, 0.690, 0.004);
  t[5].set(0.178, 0.738, -0.108);
  t[6].set(0.064, 0.712, -0.110);
  t[7].set(-0.066, 0.726, -0.100);
  t[8].set(-0.180, 0.712, -0.092);
  t[9].set(-0.146, 0.705, 0.000);
  R[5][3].set(0.188, 0.480, 0.108);
  R[4][3].y = 0.405;
  for (const r of R) for (const v of r) { v.x *= 0.975; v.z *= 0.95; }
  return R;
}

// shared perimeter positions of the ten corners, 0..1
function perimeter(r) {
  const s = [0];
  for (let i = 0; i < 10; i++) {
    const a = r[i], b = r[(i + 1) % 10];
    s.push(s[i] + Math.hypot(b.x - a.x, b.z - a.z));
  }
  return { s: s.map(v => v / s[10]), len: s[10] };
}

// ---------------- texture ----------------
const KRAFT = [120, 93, 65];
const GREEN = [44, 62, 41];
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

function printMask(W, H, S, len, px, py) {
  // the invented print, drawn white on black, then weathered per pixel
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff"; g.strokeStyle = "#fff";
  g.textAlign = "center"; g.textBaseline = "middle";
  const text = (str, x, y, size, width, font = "Arial Narrow, Arial, sans-serif") => {
    g.font = `bold ${size}px ${font}`;
    const w = g.measureText(str).width;
    g.save(); g.translate(x, y); g.scale(Math.min(1.25, width / w), 1); g.fillText(str, 0, 0); g.restore();
  };
  const leaf = (x, y, h, ang) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.beginPath(); g.moveTo(0, -h / 2);
    g.bezierCurveTo(h * 0.46, -h * 0.28, h * 0.4, h * 0.22, 0, h / 2);
    g.bezierCurveTo(-h * 0.4, h * 0.22, -h * 0.46, -h * 0.28, 0, -h / 2);
    g.fill();
    g.strokeStyle = "#000"; g.lineWidth = h * 0.035; g.lineCap = "round";
    g.beginPath(); g.moveTo(0, -h * 0.34); g.lineTo(0, h * 0.5);
    for (const k of [-0.18, 0.02, 0.2]) {
      g.moveTo(0, h * k); g.lineTo(h * 0.2, h * (k - 0.14));
      g.moveTo(0, h * k); g.lineTo(-h * 0.2, h * (k - 0.14));
    }
    g.stroke();
    g.strokeStyle = "#fff"; g.lineWidth = h * 0.04;
    g.beginPath(); g.moveTo(0, h * 0.48); g.lineTo(h * 0.04, h * 0.62); g.stroke();
    g.restore();
  };
  for (const [s0, s1] of [[S[0], S[3]], [S[5], S[8]]]) {
    const cx = px((s0 + s1) / 2 * len), w = px((s1 - s0) * len) * 0.88;
    text("HOLLOWAY", cx, py(0.535), 66, w);
    leaf(cx, py(0.395), 128, 0.38);
    g.fillRect(cx - w / 2, py(0.292) - 22, w, 44);
    g.fillStyle = "#000"; text("LEAF & LAWN SACK", cx, py(0.292) + 1, 30, w * 0.9); g.fillStyle = "#fff";
    text("TWO-PLY  •  115 L", cx, py(0.232), 25, w * 0.72);
  }
  for (const [a, b] of [[3, 5], [8, 10]]) {
    const cx = px((S[a] + S[b]) / 2 * len);
    g.save(); g.translate(cx, py(0.39)); g.rotate(-Math.PI / 2);
    text("HOLLOWAY", 0, 0, 58, 250); g.restore();
  }
  return g.getImageData(0, 0, W, H).data;
}

function paintBody(img, rings, S, len, rest) {
  const W = TEX, H = BODY_H;
  const px = m => m / len * W;
  const py = y => H - y / Y_MAX * H;
  const mask = printMask(W, H, S, len, px, py);
  const d = img.data;
  const rim = rings[6];
  const rimAt = s => {
    let i = 0;
    while (i < 9 && s > S[i + 1]) i++;
    const t = (s - S[i]) / (S[i + 1] - S[i]);
    return rim[i].y + (rim[(i + 1) % 10].y - rim[i].y) * t;
  };
  const creases = [S[0], S[3], S[4], S[5], S[8], S[9], 1].map(s => s * len);
  // loose diagonal wrinkles: [metres round, height, to metres, to height, strength]
  const folds = [];
  const r = rng(11);
  const at = (i, y) => [S[i] * len, y];
  const fold = (a, b, w) => folds.push([a[0], a[1], b[0], b[1], w]);
  fold(at(0, 0.62), at(1, 0.56), 0.8); fold(at(3, 0.48), at(2, 0.41), 1);
  fold(at(3, 0.34), at(4, 0.47), 0.9); fold(at(4, 0.47), at(5, 0.36), 0.7);
  fold(at(5, 0.60), at(6, 0.52), 0.7); fold(at(8, 0.30), at(9, 0.45), 0.9);
  fold(at(9, 0.45), at(10, 0.58), 0.6); fold(at(0, 0.20), at(1, 0.30), 0.7);
  for (let i = 0; i < 12; i++) {
    const a = r() * len, y = 0.3 + r() * 0.34;
    const k = r() < 0.5 ? 1 : -1;
    fold([a, y], [a + 0.03 + r() * 0.06, y + k * (0.01 + r() * 0.04)], 0.35 + r() * 0.3);
  }
  const tear = S[3] * len;
  for (let j = 0; j < H; j++) {
    const y = (H - j - 0.5) / H * Y_MAX;
    for (let i = 0; i < W; i++) {
      const s = (i + 0.5) / W;
      const m = s * len;
      const o = (j * W + i) * 4;
      const c = [KRAFT[0], KRAFT[1], KRAFT[2]];
      // slow unevenness and paper grain
      let k = 1 + (fbm(m * 9, y * 9) - 0.5) * 0.17 + (noise(m * 60, y * 14) - 0.5) * 0.045;
      k += (hash(i >> 1, j >> 1) - 0.5) * 0.075 + (noise(i / 1.3, j / 3.5) - 0.5) * 0.05;
      // faded print
      const p = mask[o] / 255;
      if (p > 0) {
        const worn = clamp(0.26 + 0.78 * smooth(0.24, 0.70, fbm(m * 17 + 4, y * 17)) + (noise(m * 210, y * 210) - 0.5) * 0.22);
        mix(c, GREEN, p * worn * 0.9);
      }
      // creases rubbed pale, with a soft shade beside them
      let pale = 0, shade = 0;
      for (const cm of creases) {
        const dx = m - cm - (noise(y * 30, cm * 9) - 0.5) * 0.006;
        const patchy = smooth(0.25, 0.7, fbm(y * 13 + cm * 40, cm * 3));
        pale = Math.max(pale, Math.exp(-dx * dx / 0.000045) * (0.25 + 0.75 * patchy));
        shade = Math.max(shade, Math.exp(-(dx - 0.011) * (dx - 0.011) / 0.00007) * 0.5);
      }
      for (const [ax, ay, bx, by, w] of folds) {
        const vx = bx - ax, vy = by - ay;
        const t = clamp(((m - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy));
        const ex = m - ax - vx * t, ey = y - ay - vy * t;
        if (Math.abs(ex) > 0.03 || Math.abs(ey) > 0.03) continue;
        const side = (ex * -vy + ey * vx) / Math.hypot(vx, vy);
        const dist = Math.hypot(ex, ey) * Math.sign(side || 1);
        const taper = w * Math.sin(Math.PI * clamp(t, 0.04, 0.96));
        pale = Math.max(pale, Math.exp(-((dist - 0.003) ** 2) / 0.000018) * taper);
        shade = Math.max(shade, Math.exp(-((dist + 0.005) ** 2) / 0.00004) * taper);
      }
      pale *= 0.55 + 0.9 * noise(m * 150, y * 150);
      mix(c, [164, 141, 107], clamp(pale) * 0.62);
      k *= 1 - shade * 0.17;
      // soaked bottom third: a ragged tide line, darker again low down
      const line = 0.245 + (fbm(m * 11, 2.5) - 0.5) * 0.095 + (fbm(m * 55, y * 55) - 0.5) * 0.028;
      const wet = smooth(line + 0.008, line - 0.008, y);
      if (wet > 0) {
        const deep = 0.74 + 0.24 * smooth(line - 0.02, 0.02, y) + (fbm(m * 23, y * 23) - 0.5) * 0.28;
        mix(c, [56, 42, 30], clamp(wet * deep * 0.78));
      }
      const tide = Math.exp(-((y - line) ** 2) / 0.00009);
      mix(c, [78, 56, 36], tide * (0.2 + 0.5 * fbm(m * 30, y * 30)));
      // mould, only along the wet line
      const band = Math.exp(-((y - line + 0.012) ** 2) / 0.0012);
      const cluster = smooth(0.44, 0.66, fbm(m * 8 + 31, y * 8));
      const near = band * cluster;
      if (near > 0.04) {
        const sp = smooth(0.56, 0.80, noise(m * 110, y * 110) * 0.65 + noise(m * 270, y * 270) * 0.35);
        const halo = smooth(0.45, 0.75, noise(m * 55 + 3, y * 55));
        mix(c, [80, 83, 63], clamp(halo * near * 0.85));
        mix(c, [36, 40, 31], clamp(sp * near * 1.25));
      }
      // dirt at the foot
      mix(c, [58, 48, 36], smooth(0.05, 0.0, y + (fbm(m * 40, 8) - 0.5) * 0.04) * 0.55);
      // the rotted hole: soft pulpy rim, dark inside, ragged throughout
      let hx = m > len / 2 ? m - len : m;
      const rag = (fbm(m * 30 + 5, y * 30) - 0.5) * 0.75 + (noise(m * 120, y * 120) - 0.5) * 0.24;
      const hd = Math.hypot((hx - 0.010) / 0.104, (y - 0.090) / 0.098) + rag;
      mix(c, [70, 49, 30], smooth(1.55, 1.05, hd) * 0.8);
      mix(c, [142, 114, 80], Math.exp(-((hd - 1.08) ** 2) / 0.012) * (0.2 + 0.6 * fbm(m * 34, y * 34)));
      if (hd < 1) {
        // packed leaves in shadow, darkest under the paper's edge
        const q = ((R_MASS[1] + (j % R_MASS[3])) * TEX + R_MASS[0] + ((i + 150) % R_MASS[2])) * 4;
        const shadow = 0.66 - 0.44 * smooth(0.35, 0.95, hd);
        mix(c, [rest[q] * shadow, rest[q + 1] * shadow, rest[q + 2] * shadow], smooth(1.0, 0.9, hd));
      }
      // the split: stained, fibrous torn edge
      const top = rimAt(s);
      const dt = Math.abs(m - tear);
      const torn = smooth(0.17, 0.06, dt);
      const jag = (fbm(m * 60, 0.7) - 0.3) * (0.010 + 0.034 * torn) + noise(m * 260, 3) * (0.0015 + 0.006 * torn);
      const below = top - Math.max(0, jag) - y;
      mix(c, [170, 146, 110], Math.exp(-((below - 0.003) ** 2) / 0.00003) * (0.25 + 0.55 * torn));
      k *= 1 - 0.14 * Math.exp(-((below - 0.020) ** 2) / 0.0002);
      d[o] = clamp(c[0] * k, 0, 255); d[o + 1] = clamp(c[1] * k, 0, 255); d[o + 2] = clamp(c[2] * k, 0, 255);
      d[o + 3] = below < 0 ? 0 : 255;
    }
  }
}

const LEAF_TONES = ["#8d6b41", "#75492a", "#543620", "#9c7d4e", "#664627", "#80542d", "#46301d", "#907245"];

// one dead leaf, pointing up, centred, h tall
function leafShape(g, h, w, r, lobed) {
  const n = 22, L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const base = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.8) * w / 2;
    const tooth = lobed ? 1 - 0.34 * Math.abs(Math.sin(t * Math.PI * 4.2)) : (i % 2 ? 1 : 0.9);
    const y = h / 2 - t * h;
    L.push([-base * tooth * (0.9 + r() * 0.2), y]);
    R.push([base * tooth * (0.9 + r() * 0.2), y]);
  }
  g.beginPath();
  g.moveTo(0, h / 2);
  for (const p of R) g.lineTo(p[0], p[1]);
  for (const p of L.reverse()) g.lineTo(p[0], p[1]);
  g.closePath();
}
function drawLeaf(g, h, w, tone, r, lobed) {
  leafShape(g, h, w, r, lobed);
  g.fillStyle = tone; g.fill();
  g.save(); g.clip();
  for (let i = 0; i < 70; i++) {
    g.fillStyle = r() < 0.55 ? "rgba(48,30,16,0.10)" : "rgba(180,146,100,0.09)";
    g.beginPath(); g.arc((r() - 0.5) * w, (r() - 0.5) * h, 1.5 + r() * w * 0.11, 0, 7); g.fill();
  }
  g.fillStyle = "rgba(40,26,14,0.16)"; g.fillRect(0, -h / 2, w / 2, h);
  g.restore();
  g.strokeStyle = "rgba(182,148,100,0.45)"; g.lineCap = "round";
  g.lineWidth = Math.max(1.2, w * 0.028);
  g.beginPath(); g.moveTo(0, h * 0.5); g.quadraticCurveTo(w * 0.05, 0, 0, -h * 0.43); g.stroke();
  g.lineWidth = Math.max(1, w * 0.018); g.strokeStyle = "rgba(60,38,20,0.55)";
  g.beginPath();
  for (const k of [-0.2, 0.0, 0.2]) {
    g.moveTo(0, h * k); g.lineTo(w * 0.32, h * (k - 0.13));
    g.moveTo(0, h * (k + 0.04)); g.lineTo(-w * 0.32, h * (k - 0.09));
  }
  g.stroke();
}

function paintRest(g) {
  const r = rng(5);
  // packed leaves, for the mound
  const [mx, my, mw, mh] = R_MASS;
  g.save();
  g.beginPath(); g.rect(mx, my, mw, mh); g.clip();
  g.fillStyle = "#3a2918"; g.fillRect(mx, my, mw, mh);
  const count = 330;
  for (let i = 0; i < count; i++) {
    const late = i / count;
    g.save();
    g.translate(mx + r() * mw, my + r() * mh);
    g.rotate(r() * 7);
    const h = 62 + r() * 44;
    g.shadowColor = "rgba(20,12,6,0.75)"; g.shadowBlur = 9; g.shadowOffsetY = 4;
    leafShape(g, h, h * 0.66, rng(i + 3), i % 3 === 0);
    g.fillStyle = "#2c1f12"; g.fill();
    g.shadowColor = "transparent";
    drawLeaf(g, h, h * 0.66, LEAF_TONES[(r() * LEAF_TONES.length) | 0], rng(i + 3), i % 3 === 0);
    if (late < 0.6) { leafShape(g, h, h * 0.66, rng(i + 3), i % 3 === 0); g.fillStyle = `rgba(30,18,8,${0.45 * (1 - late / 0.6)})`; g.fill(); }
    g.restore();
  }
  g.restore();
  // loose leaves with cut outlines
  R_LEAF.forEach(([x, y, w, h], i) => {
    g.save(); g.translate(x + w / 2, y + h / 2);
    const tone = ["#93713f", "#744726", "#a18454", "#583a22", "#86572c", "#7d5c36"][i];
    drawLeaf(g, h - 14, (w - 8) * (i % 2 ? 1 : 0.86), tone, rng(40 + i), i % 3 === 1);
    g.strokeStyle = "#6a4a2c"; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(0, h / 2 - 10); g.lineTo(3, h / 2 - 2); g.stroke();
    g.restore();
  });
}

function paintPaper(img, [x0, y0, w, h], kind) {
  const d = img.data;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const o = ((y0 + j) * TEX + x0 + i) * 4;
      const u = i / w, v = j / h;
      const c = [KRAFT[0], KRAFT[1], KRAFT[2]];
      let k = 1 + (fbm(i / 70, j / 70) - 0.5) * 0.17 + (hash(i >> 1, j >> 1) - 0.5) * 0.075 + (noise(i / 1.3, j / 3.5) - 0.5) * 0.05;
      if (kind === "flap") {
        // v: 0 at the back rim, 1 at the hanging lip
        const n = fbm(i / 16, j / 16);
        k *= 0.91;
        const crest = Math.exp(-((v - 0.36 - (noise(u * 9, 1) - 0.5) * 0.04) ** 2) / 0.0022);
        const crest2 = Math.exp(-((v - 0.68 - (noise(u * 7, 5) - 0.5) * 0.05) ** 2) / 0.0018);
        mix(c, [164, 142, 108], clamp((crest * 0.8 + crest2 * 0.55) * (0.3 + 1.1 * n)));
        k *= 1 - 0.14 * Math.exp(-((v - 0.46) ** 2) / 0.004);
        mix(c, [164, 141, 107], Math.exp(-((1 - v) ** 2) / 0.0018) * (0.2 + 0.8 * n));
        mix(c, [164, 141, 107], Math.exp(-((u - 0.02) ** 2) / 0.0006) * n);
        // a crinkle or two
        const q = Math.exp(-((v - 0.2 - u * 0.35) ** 2) / 0.0009) * Math.sin(Math.PI * clamp(u * 1.5));
        mix(c, [162, 140, 106], q * 0.55);
        const q2 = Math.exp(-((u - 0.68 + v * 0.3) ** 2) / 0.0006) * Math.sin(Math.PI * clamp(v * 1.3));
        mix(c, [162, 140, 106], q2 * 0.5);
        k *= 1 - 0.13 * Math.exp(-((u - 0.71 + v * 0.3) ** 2) / 0.001) - 0.1 * q2;
      } else {
        mix(c, [56, 42, 30], 0.62 + (fbm(i / 25, j / 25) - 0.5) * 0.5);
        mix(c, [34, 37, 28], smooth(0.62, 0.8, fbm(i / 11 + 9, j / 11)) * 0.7);
      }
      d[o] = clamp(c[0] * k, 0, 255); d[o + 1] = clamp(c[1] * k, 0, 255); d[o + 2] = clamp(c[2] * k, 0, 255); d[o + 3] = 255;
    }
  }
}

function makeTexture(rings, S, len) {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d", { willReadFrequently: true });
  // leaf colour under everything, so cut edges never pick up a dark or clear fringe
  g.clearRect(0, 0, TEX, TEX);
  paintRest(g);
  const img = g.getImageData(0, 0, TEX, TEX);
  for (const [x, y, w, h] of R_LEAF) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      const o = (j * TEX + i) * 4;
      if (img.data[o + 3] === 0) { img.data[o] = 112; img.data[o + 1] = 80; img.data[o + 2] = 48; }
    }
  }
  const body = g.createImageData(TEX, BODY_H);
  paintBody(body, rings, S, len, img.data);
  img.data.set(body.data, 0);
  paintPaper(img, R_FLAP, "flap");
  paintPaper(img, R_BASE, "base");
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------- mesh ----------------
function builder() {
  const tris = [];
  const uv = (x, y) => [x / TEX, 1 - y / TEX];
  return {
    tri(a, b, c, ua, ub, uc, group) { tris.push({ p: [a, b, c], uv: [uv(...ua), uv(...ub), uv(...uc)], group }); },
    quad(a, b, c, d, ua, ub, uc, ud, group) { this.tri(a, b, c, ua, ub, uc, group); this.tri(a, c, d, ua, uc, ud, group); },
    geometry(crease) {
      const key = (g, v) => `${g}|${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
      const map = new Map();
      for (const t of tris) {
        const [a, b, c] = t.p;
        t.area = b.clone().sub(a).cross(c.clone().sub(a));
        t.n = t.area.clone().normalize();
        for (const v of t.p) {
          const k = key(t.group, v);
          if (!map.has(k)) map.set(k, []);
          map.get(k).push(t);
        }
      }
      const pos = [], nor = [], uvs = [];
      const limit = Math.cos(crease * Math.PI / 180);
      for (const t of tris) {
        t.p.forEach((v, i) => {
          const n = V(0, 0, 0);
          for (const o of map.get(key(t.group, v))) if (o.n.dot(t.n) > limit) n.addScaledVector(o.n, Math.sqrt(o.area.length()));
          n.normalize();
          pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uvs.push(...t.uv[i]);
        });
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      return geo;
    },
  };
}

export default function make() {
  const rings = bagRings();
  const { s: S, len } = perimeter(rings[3]);
  const b = builder();
  const bodyUV = (i, y) => [S[i] * TEX, BODY_H - y / Y_MAX * BODY_H];

  // bag wall
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < 10; i++) {
      const i1 = (i + 1) % 10;
      const A = rings[j][i], B = rings[j][i1], C = rings[j + 1][i1], D = rings[j + 1][i];
      const ua = bodyUV(i, A.y), ub = bodyUV(i + 1, B.y), uc = bodyUV(i + 1, C.y), ud = bodyUV(i, D.y);
      // turn the diagonal toward the low end of the split
      if (i === 2 || (j === 0 && i === 9)) { b.tri(A, B, D, ua, ub, ud, "bag"); b.tri(B, C, D, ub, uc, ud, "bag"); }
      else b.quad(A, B, C, D, ua, ub, uc, ud, "bag");
    }
  }

  // flat bottom
  const foot = rings[0];
  const baseUV = p => [R_BASE[0] + (p.x / 0.42 + 0.5) * R_BASE[2], R_BASE[1] + (p.z / 0.34 + 0.5) * R_BASE[3]];
  const faces = THREE.ShapeUtils.triangulateShape(foot.map(p => new THREE.Vector2(p.x, p.z)), []);
  for (const f of faces) {
    let [x, y, z] = f.map(i => foot[i]);
    if (y.clone().sub(x).cross(z.clone().sub(x)).y > 0) [y, z] = [z, y];
    b.tri(x, y, z, baseUV(x), baseUV(y), baseUV(z), "base");
  }

  // the mound of leaves, stitched to the rim
  const rim = rings[6];
  const pick = rng(23);
  const mt = (a, c, d, grp = "mound") => {
    const ex = c.clone().sub(a), n = ex.clone().cross(d.clone().sub(a)).normalize();
    ex.normalize();
    const ey = n.clone().cross(ex);
    const flat = [a, c, d].map(p => [p.clone().sub(a).dot(ex), p.clone().sub(a).dot(ey)]);
    const xs = flat.map(f => f[0]), ys = flat.map(f => f[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const scale = Math.min(850, R_MASS[2] / w, R_MASS[3] / h);
    const ox = R_MASS[0] + pick() * (R_MASS[2] - w * scale), oy = R_MASS[1] + pick() * (R_MASS[3] - h * scale);
    const [ua, uc, ud] = flat.map(f => [ox + (f[0] - x0) * scale, oy + (f[1] - y0) * scale]);
    b.tri(a, c, d, ua, uc, ud, grp);
  };
  const q = [
    V(-0.095, 0.678, 0.050),  // 0 front left, under the flap
    V(0.040, 0.738, 0.072),   // 1 front middle
    V(0.178, 0.668, 0.092),   // 2 spilling through the split
    V(0.138, 0.772, -0.040),  // 3 back right
    V(0.010, 0.722, -0.040),  // 4 back middle
    V(-0.096, 0.700, -0.030), // 5 back left
    V(0.098, 0.796, 0.022),   // 6 crown
  ];
  const [t0, t1, t2, t3, t4, t5, t6, t7, t8, t9] = rim;
  mt(t0, t1, q[0]); mt(t1, q[1], q[0]); mt(t1, t2, q[1]);
  mt(t2, q[2], q[1]); mt(t2, t3, q[2]); mt(t3, t4, q[2]);
  mt(t4, q[3], q[2]); mt(t4, t5, q[3]); mt(t5, t6, q[3]);
  mt(t6, q[4], q[3]); mt(t6, t7, q[4]); mt(t7, q[5], q[4]);
  mt(t7, t8, q[5]); mt(t8, t9, q[5]); mt(t9, q[0], q[5]); mt(t9, t0, q[0]);
  mt(q[0], q[1], q[4]); mt(q[0], q[4], q[5]);
  mt(q[1], q[2], q[6]); mt(q[2], q[3], q[6]); mt(q[3], q[4], q[6]); mt(q[4], q[1], q[6]);

  // the top, folded loosely over from the back
  const flap = [
    [rim[8], rim[7], rim[6]],
    [V(-0.184, 0.778, -0.044), V(-0.070, 0.796, -0.040), V(0.052, 0.766, -0.052)],
    [V(-0.192, 0.752, 0.078), V(-0.066, 0.768, 0.084), V(0.066, 0.744, 0.062)],
    [V(-0.198, 0.648, 0.128), V(-0.060, 0.676, 0.140), V(0.050, 0.640, 0.152)],
  ];
  const flapUV = (i, j) => [R_FLAP[0] + 2 + [0, 0.48, 1][i] * (R_FLAP[2] - 4), R_FLAP[1] + 2 + [0, 0.36, 0.68, 1][j] * (R_FLAP[3] - 4)];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
    // rim runs right to left seen from the front, so flip to face up and out
    const A = flap[j][i + 1], B = flap[j][i], C = flap[j + 1][i], D = flap[j + 1][i + 1];
    b.quad(D, A, B, C, flapUV(i + 1, j + 1), flapUV(i + 1, j), flapUV(i, j), flapUV(i, j + 1), "flap");
  }
  // gathered left end of the fold
  const endUV = (u, v) => [R_FLAP[0] + u * R_FLAP[2] * 0.3, R_FLAP[1] + v * R_FLAP[3]];
  b.tri(rim[8], rim[9], flap[1][0], endUV(0.1, 0.1), endUV(0.9, 0.2), endUV(0.2, 0.45), "end");
  b.tri(rim[9], flap[2][0], flap[1][0], endUV(0.9, 0.2), endUV(0.3, 0.7), endUV(0.2, 0.45), "end");
  b.tri(rim[9], rim[0], flap[2][0], endUV(0.9, 0.2), endUV(0.8, 0.9), endUV(0.3, 0.7), "end");

  // a torn tongue of paper peeling out of the split
  {
    const a = rim[3], c = rim[4];
    const m = a.clone().lerp(c, 0.65);
    const tip = V(0.228, 0.498, 0.092);
    const u = (x, y) => [R_FLAP[0] + x * R_FLAP[2], R_FLAP[1] + y * R_FLAP[3]];
    b.tri(a, tip, m, u(0.45, 0.45), u(0.55, 0.99), u(0.75, 0.45), "tongue");
  }

  // loose leaves: two triangles each, creased along the midrib by the diagonal
  const leafCard = (cell, at, along, face, h, w, curl = 0.012) => {
    const up = V(...along).normalize();
    const n = V(...face);
    n.addScaledVector(up, -n.dot(up)).normalize();
    const side = up.clone().cross(n).normalize();
    const c = V(...at);
    const base = c.clone().addScaledVector(up, -h / 2), tip = c.clone().addScaledVector(up, h / 2);
    const left = c.clone().addScaledVector(side, -w / 2).addScaledVector(n, curl);
    const right = c.clone().addScaledVector(side, w / 2).addScaledVector(n, curl);
    const [x, y, cw, ch] = R_LEAF[cell];
    const uB = [x + cw / 2, y + ch - 1], uT = [x + cw / 2, y + 1], uL = [x + 1, y + ch / 2], uR = [x + cw - 1, y + ch / 2];
    const grp = "leaf" + at.join();
    b.tri(base, right, tip, uB, uR, uT, grp);
    b.tri(base, tip, left, uB, uT, uL, grp);
  };
  // on the mound
  leafCard(0, [0.082, 0.786, -0.002], [-0.5, 0.15, 1], [0, 1, 0.1], 0.122, 0.090, 0.018);
  leafCard(2, [0.138, 0.776, 0.000], [0.8, -0.12, -0.2], [0.1, 1, 0.3], 0.108, 0.082, -0.014);
  leafCard(1, [0.050, 0.751, 0.074], [0.3, -0.25, 1], [-0.2, 1, 0.3], 0.112, 0.090);
  leafCard(3, [0.112, 0.754, 0.074], [0.7, -0.35, 0.8], [0.2, 1, 0.3], 0.115, 0.080, 0.016);
  leafCard(4, [0.110, 0.768, -0.064], [0.1, 0.5, -1], [0.1, 1, 0.5], 0.105, 0.082);
  leafCard(5, [0.006, 0.739, 0.015], [-1, 0.1, 0.25], [0, 1, 0.1], 0.105, 0.080);
  // through the split
  leafCard(2, [0.172, 0.678, 0.098], [0.6, -0.55, 0.45], [0.5, 0.6, 0.7], 0.120, 0.088, 0.018);
  leafCard(0, [0.156, 0.630, 0.126], [0.1, -1, 0.25], [0.2, 0.1, 1], 0.112, 0.086);
  leafCard(5, [0.188, 0.668, 0.048], [0.25, -0.9, 0.0], [1, 0.4, 0.3], 0.110, 0.080);
  leafCard(1, [0.136, 0.714, 0.114], [-0.8, 0.3, 0.3], [0, 0.6, 0.8], 0.095, 0.074);
  leafCard(3, [0.174, 0.722, 0.052], [0.6, 0.6, 0.2], [0.3, 0.4, 0.9], 0.098, 0.068);

  // the wad shoving out of the rotted corner, down onto the ground
  const h = [
    V(-0.182, 0.066, 0.064),  // 0 left, on the wall
    V(-0.156, 0.090, 0.112),  // 1 top, inside the hole
    V(-0.100, 0.062, 0.138),  // 2 right, on the wall
    V(-0.208, 0.000, 0.078),  // 3 ground left
    V(-0.184, 0.000, 0.152),  // 4 ground out
    V(-0.104, 0.000, 0.142),  // 5 ground right
    V(-0.184, 0.048, 0.130),  // 6 the bulge
  ];
  mt(h[0], h[6], h[1], "wad"); mt(h[1], h[6], h[2], "wad");
  mt(h[0], h[3], h[6], "wad"); mt(h[3], h[4], h[6], "wad");
  mt(h[6], h[4], h[5], "wad"); mt(h[6], h[5], h[2], "wad");
  leafCard(3, [-0.190, 0.028, 0.134], [-0.75, -0.35, 0.65], [-0.3, 1, 0.5], 0.098, 0.074, 0.012);
  leafCard(1, [-0.136, 0.024, 0.154], [0.25, -0.35, 1], [0, 1, 0.45], 0.094, 0.076, 0.010);
  leafCard(0, [-0.195, 0.048, 0.088], [-0.8, -0.45, 0.05], [-0.4, 1, 0.3], 0.088, 0.066);
  leafCard(4, [-0.140, 0.074, 0.136], [-0.3, 0.25, 0.8], [-0.4, 0.8, 0.5], 0.080, 0.064);
  leafCard(5, [-0.096, 0.024, 0.150], [0.9, -0.15, 0.35], [0, 1, 0.3], 0.086, 0.066, 0.008);

  leafCard(1, [-0.168, 0.100, 0.116], [-0.55, -0.45, 0.75], [-0.3, 0.8, 0.55], 0.092, 0.068, 0.010);
  leafCard(3, [-0.132, 0.112, 0.130], [0.45, -0.2, 0.6], [-0.3, 0.6, 0.75], 0.078, 0.058, 0.008);
  leafCard(0, [-0.184, 0.092, 0.084], [-0.9, -0.2, 0.25], [-0.45, 0.85, 0.3], 0.078, 0.056, 0.008);

  const geo = b.geometry(48);
  // settle everything onto the ground
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);
  geo.scale(0.975, 1, 0.965);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(rings, S, len),
    roughness: 0.93,
    metalness: 0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "leaf bag";
  const group = new THREE.Group();
  group.name = "leaf bag";
  group.add(mesh);
  return group;
}
