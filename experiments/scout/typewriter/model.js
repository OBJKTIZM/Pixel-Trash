import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Old manual typewriter. Built in millimetres, scaled to metres at the end.

const TEX = 1024;
const BODY_W = 150; // half width of the body
const INNER = 128; // half width of the key well
const SLIDE = 56; // how far the carriage has run to the right

// z, cheek height, floor height
const ST = [
  [175, 36, 36],
  [167, 50, 50],
  [154, 58, 42],
  [30, 118, 92],
  [-45, 155, 155],
  [-152, 152, 152],
  [-169, 138, 138],
  [-175, 116, 116],
];

// sloped cover face with the fan opening
const F0 = [30, 92], F1 = [-45, 155];
const FL = Math.hypot(F0[0] - F1[0], F1[1] - F0[1]);
const FD = [(F1[1] - F0[1]) / FL, (F1[0] - F0[0]) / FL]; // dy, dz per mm up the slope
const FN = [-FD[1], FD[0]]; // ny, nz
const FAN = [[0, 11], [30, 16], [56, 32], [74, 56], [82, 88], [-82, 88], [-74, 56], [-56, 32], [-30, 16]];
const DEEP = 15;
const facePt = (u, v, depth = 0) => [u, F0[1] + FD[0] * v - FN[0] * depth, F0[0] + FD[1] * v - FN[1] * depth];

const ROWS = ["234567890-", "QWERTYUIOP", "ASDFGHJKL;", "ZXCVBNM,./"].reverse(); // front row first
const ROW_Z = [134, 107, 80, 53];
const ROW_Y = [72, 87, 102, 117];
const ROW_X = [9, 3, -3, -9];
const GONE = new Set(["1:6", "2:1"]); // row:col of the two lost key tops

// ---------------------------------------------------------------- noise
function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const fade = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return mix(
    mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v),
    mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.3 + 7, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1 + 3, z * 5.1) * 0.15;
const smooth = (a, b, x) => fade(Math.min(1, Math.max(0, (x - a) / (b - a))));
const blend = (c, d, t) => [mix(c[0], d[0], t), mix(c[1], d[1], t), mix(c[2], d[2], t)];

const GREEN = [66, 88, 71];
const STEEL = [88, 85, 76];
const RUST = [101, 73, 52];
const RUST_D = [78, 55, 41];
const DUST = [146, 144, 136];

// slow unevenness plus fine grain, on any base colour, at a 3D point
function aged(base, p, px, py, slow = 0.13, grain = 0.075) {
  const s = (fbm(p[0] / 55 + 11, p[1] / 55, p[2] / 55) - 0.5) * slow * 2;
  const g = (noise(px / 1.7, py / 1.7, 9) - 0.5) * grain + (hash(px, py, 5) - 0.5) * grain * 0.6;
  const k = 1 + s + g;
  return [base[0] * k, base[1] * k * (1 + s * 0.04), base[2] * k * (1 - s * 0.12)];
}

// enamel with the two wear places that live on the shell
function enamel(p, px, py, lower = true) {
  let c = aged(GREEN, p, px, py);
  const n = fbm(p[0] / 13, p[1] / 13, p[2] / 13);
  const fine = fbm(p[0] / 4 + 31, p[1] / 4, p[2] / 4);
  // front corners rubbed through to steel
  const d = Math.hypot((Math.abs(p[0]) - 150) * 1.0, (p[1] - 42) * 1.15, (p[2] - 172) * 0.85);
  const w = d + (n - 0.5) * 50 + (fine - 0.5) * 16;
  if (w < 33) {
    const halo = 1 - smooth(24, 33, w);
    c = blend(c, aged([86, 80, 62], p, px, py, 0.05, 0.12), halo * 0.85);
    const bare = 1 - smooth(16, 24, w);
    let s = aged(STEEL, p, px, py, 0.1, 0.12);
    s = blend(s, RUST, smooth(0.46, 0.72, fbm(p[0] / 7, p[1] / 7 + 5, p[2] / 7)) * 0.7);
    c = blend(c, s, bare);
  }
  if (lower) {
    // one ragged rust band along the foot
    const edge = 15 + (fbm(p[0] / 26, 0.5, p[2] / 26) - 0.5) * 34 + (fine - 0.5) * 11;
    const t = 1 - smooth(edge - 6, edge + 5, p[1]);
    if (t > 0) {
      let r = blend(RUST, RUST_D, smooth(0.35, 0.7, fbm(p[0] / 9, p[1] / 9, p[2] / 9)));
      r = blend(r, [124, 90, 62], smooth(0.6, 0.8, fbm(p[0] / 5 + 9, p[1] / 5, p[2] / 5)) * 0.6);
      r = aged(r, p, px, py, 0.08, 0.16);
      c = blend(c, r, t * 0.95);
    }
    // faint runs and grime creeping above the band
    const g = 1 - smooth(edge, edge + 14, p[1]);
    c = blend(c, [84, 72, 52], g * (1 - t) * 0.45);
  }
  return c;
}

const heightAt = (z) => {
  for (let i = 0; i < ST.length - 1; i++) {
    const [za, ha, fa] = ST[i], [zb, hb, fb] = ST[i + 1];
    if (z <= za && z >= zb) {
      const t = (za - z) / (za - zb);
      return [mix(ha, hb, t), mix(fa, fb, t)];
    }
  }
  return [40, 40];
};

// ---------------------------------------------------------------- texture
function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const img = g.createImageData(TEX, TEX);
  const D = img.data;
  const fill = (x0, y0, w, h, fn) => {
    for (let y = y0; y < y0 + h && y < TEX; y++)
      for (let x = x0; x < x0 + w && x < TEX; x++) {
        const c = fn(x, y), i = (y * TEX + x) * 4;
        D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
      }
  };
  fill(0, 0, TEX, TEX, (x, y) => aged(GREEN, [x / 2, y / 2, 0], x, y));

  // top chart: x, z seen from above
  fill(0, 0, 540, 632, (px, py) => {
    const x = px / 1.8 - 150, z = py / 1.8 - 175;
    const [h, f] = heightAt(z);
    const well = Math.abs(x) < INNER && z > 29 && z < 160;
    if (!well) return enamel([x, h, z], px, py);
    let c = aged([37, 43, 38], [x, f, z], px, py, 0.1, 0.09);
    const n = fbm(x / 22, z / 22, 4), fine = fbm(x / 5, z / 5, 8);
    const corner = Math.max(smooth(96, 128, Math.abs(x)), (1 - smooth(32, 60, z)) * 0.7, smooth(143, 157, z) * 0.7);
    const dust = smooth(0.2, 1.0, corner * 0.75 + (n - 0.5) * 1.1 + (fine - 0.5) * 0.6);
    return blend(c, aged(DUST, [x, f, z], px, py, 0.08, 0.22), dust * 0.5);
  });

  // side chart: z, y (front of the machine at the left)
  fill(0, 640, 632, 290, (px, py) => {
    const z = 175 - px / 1.8, y = (928 - py) / 1.8;
    return enamel([150, y, z], px, py);
  });
  // front chart
  fill(0, 932, 540, 92, (px, py) => {
    const x = px / 1.8 - 150, y = (1022 - py) / 1.8;
    return enamel([x, y, 173], px, py);
  });
  // back chart
  fill(544, 0, 452, 244, (px, py) => {
    const x = 150 - (px - 544) / 1.5, y = (240 - py) / 1.5;
    return enamel([x, y, -175], px, py);
  });
  // fan floor
  fill(544, 250, 340, 196, (px, py) => {
    const u = (px - 544) / 2 - 85, v = (446 - py) / 2;
    const c = aged([27, 28, 25], [u, v, 40], px, py, 0.12, 0.1);
    const t = smooth(0.45, 0.85, fbm(u / 17, v / 17, 2)) * 0.3;
    return blend(c, DUST, t);
  });
  // roller: faded black rubber
  fill(640, 650, 384, 90, (px, py) => {
    const p = [(px - 640) / 1.4, (py - 650) / 1.4, 70];
    let c = aged([37, 37, 36], p, px, py, 0.14, 0.14);
    c = blend(c, [66, 65, 61], smooth(0.48, 0.8, fbm(p[0] / 60, p[1] / 9, 3)) * 0.5);
    return c;
  });
  fill(640, 745, 384, 40, (px, py) => aged([39, 39, 37], [(px - 640) / 3, py / 3, 20], px, py, 0.1, 0.12));
  fill(640, 790, 96, 96, (px, py) => aged([40, 40, 38], [px / 3, py / 3, 30], px, py, 0.1, 0.12));
  // bare dark steel (rail, stems)
  fill(740, 790, 130, 130, (px, py) => aged([96, 95, 88], [px / 2, py / 2, 90], px, py, 0.14, 0.14));
  // space bar
  fill(640, 934, 304, 44, (px, py) => aged([40, 40, 37], [(px - 640) / 2, py / 2, 55], px, py, 0.14, 0.11));
  // rusty steel (lever, type bars)
  fill(640, 984, 384, 40, (px, py) => {
    const p = [(px - 640) / 2, py / 2, 12];
    let c = aged([124, 120, 110], p, px, py, 0.14, 0.14);
    const t = smooth(0.36, 0.58, fbm(p[0] / 14, p[1] / 14, 6));
    const r = blend(RUST, RUST_D, smooth(0.4, 0.7, fbm(p[0] / 5, p[1] / 5, 1)));
    return blend(c, aged(r, p, px, py, 0.1, 0.18), t * 0.95);
  });
  g.putImageData(img, 0, 0);

  const line = (x1, y1, x2, y2, col, w) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  const seam = (x1, y1, x2, y2) => {
    line(x1, y1, x2, y2, "rgba(16,22,17,0.7)", 2.4);
    line(x1, y1 + 2.4, x2, y2 + 2.4, "rgba(180,195,170,0.28)", 1.6);
  };
  const screw = (x, y, r, a) => {
    g.fillStyle = "rgba(18,22,18,0.75)"; g.beginPath(); g.arc(x, y, r + 1.6, 0, 7); g.fill();
    g.fillStyle = "rgb(116,113,102)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    line(x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, "rgb(45,44,38)", 2);
  };

  // key levers in the well, running back to the type basket
  const T = (x, z) => [(x + 150) * 1.8, (z + 175) * 1.8];
  for (let i = 0; i < 30; i++) {
    const x = -112 + i * (224 / 29);
    const a = T(x, 150), b = T(x * 0.62, 32);
    line(a[0] + 2, a[1], b[0] + 2, b[1], "rgba(4,5,4,0.6)", 3.4);
    line(a[0], a[1], b[0], b[1], `rgba(120,118,106,${0.18 + hash(i, 2, 3) * 0.3})`, 2);
  }
  for (const z of [145, 62]) { const a = T(-122, z), b = T(122, z); line(a[0], a[1], b[0], b[1], "rgba(100,98,88,0.45)", 5); }

  // top deck: cover seam, screws, maker
  const q = (x, z, x2, z2) => { const a = T(x, z), b = T(x2, z2); seam(a[0], a[1], b[0], b[1]); };
  q(-118, -52, 118, -52);
  for (const sx of [-1, 1]) { const a = T(sx * 112, -66); screw(a[0], a[1], 6, sx * 0.7); }
  const print = (text, x, y, size, col, space = 3) => {
    g.font = `bold ${size}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.letterSpacing = space + "px";
    g.fillStyle = "rgba(10,14,10,0.6)"; g.fillText(text, x + 1.5, y + 1.5);
    g.fillStyle = col; g.fillText(text, x, y);
    g.letterSpacing = "0px";
  };
  { const a = T(0, -69); print("CALDWIN", a[0], a[1], 25, "rgba(196,188,160,0.85)", 6); }

  // front face
  print("CALDWIN", 270, 1022 - 21 * 1.8, 23, "rgba(194,186,158,0.82)", 7);
  seam(62, 1022 - 33 * 1.8, 478, 1022 - 33 * 1.8);

  // sides: cover seam and screws
  const S = (z, y) => [(175 - z) * 1.8, 928 - y * 1.8];
  { const a = S(150, 34), b = S(-158, 34); seam(a[0], a[1], b[0], b[1]); }
  for (const [z, y] of [[112, 52], [-40, 98], [-140, 98]]) { const a = S(z, y); screw(a[0], a[1], 6.5, z / 37); }
  // back face
  const B = (x, y) => [544 + (150 - x) * 1.5, 240 - y * 1.5];
  { const a = B(128, 104), b = B(-128, 104); seam(a[0], a[1], b[0], b[1]); }
  for (const x of [-118, 118]) { const a = B(x, 60); screw(a[0], a[1], 6, x / 90); }
  print("CALDWIN  No. 4", 544 + 225, 240 - 78 * 1.5, 20, "rgba(190,182,154,0.75)", 4);

  // resting type bars in the basket, thinned where the jammed ones have left
  const Fp = (u, v) => [544 + (u + 85) * 2, 446 - v * 2];
  const apex = [0, 112];
  for (let i = 0; i < 31; i++) {
    if ([5, 10, 20, 24].includes(i)) continue;
    const a = Math.PI * (1.06 + (i / 30) * 0.88);
    const u = Math.cos(a) * 80, v = 88 + Math.sin(a) * 75;
    const p = Fp(u, v), e = Fp(mix(u, apex[0], 0.58), mix(v, apex[1], 0.58));
    const rusty = fbm(i * 0.7, 3, 1) > 0.5;
    line(p[0] + 2, p[1] + 2, e[0] + 2, e[1] + 2, "rgba(0,0,0,0.6)", 3.5);
    line(p[0], p[1], e[0], e[1], rusty ? "rgb(114,84,62)" : "rgb(122,120,110)", 2.8);
    line(e[0], e[1], mix(e[0], p[0], -0.09), mix(e[1], p[1], -0.09), rusty ? "rgb(116,82,58)" : "rgb(120,118,108)", 6);
    g.fillStyle = "rgb(100,98,90)"; g.beginPath(); g.arc(p[0], p[1], 3, 0, 7); g.fill();
  }

  // knob knurling and end face
  for (let x = 644; x < 1024; x += 12) {
    line(x, 748, x, 782, "rgba(5,5,5,0.85)", 4);
    line(x + 4, 748, x + 4, 782, "rgba(150,148,138,0.3)", 2);
  }
  const ring = (x, y, r, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  ring(688, 838, 38, "rgba(160,158,146,0.38)", 3);
  ring(688, 838, 24, "rgba(0,0,0,0.7)", 4);
  ring(688, 838, 21, "rgba(150,148,138,0.3)", 2);
  screw(688, 838, 9, 0.6);

  // space bar edges
  line(648, 938, 936, 938, "rgba(180,178,164,0.45)", 3);

  // key tops: off-white face in a dull chrome ring, round by cut-out
  const cell = (i, j) => [544 + i * 48, 452 + j * 48];
  const disc = (x0, y0, draw) => {
    g.save(); g.clearRect(x0, y0, 48, 48);
    g.beginPath(); g.arc(x0 + 24, y0 + 24, 23.2, 0, 7); g.clip(); draw(x0 + 24, y0 + 24); g.restore();
  };
  ROWS.forEach((row, j) => [...row].forEach((ch, i) => {
    const [x0, y0] = cell(i, j);
    disc(x0, y0, (cx, cy) => {
      g.fillStyle = "rgb(128,125,114)"; g.fillRect(x0, y0, 48, 48);
      ring(cx, cy, 21, "rgba(215,212,196,0.55)", 2);
      const tone = 0.95 + hash(i, j, 77) * 0.08;
      g.fillStyle = `rgb(${190 * tone | 0},${184 * tone | 0},${163 * tone | 0})`;
      g.beginPath(); g.arc(cx, cy, 18.6, 0, 7); g.fill();
      ring(cx, cy, 18.6, "rgba(50,48,40,0.55)", 1.6);
      for (let k = 0; k < 90; k++) {
        g.fillStyle = hash(i * 40 + j, k, 1) > 0.5 ? "rgba(90,80,58,0.10)" : "rgba(235,232,215,0.09)";
        g.fillRect(x0 + 8 + hash(i, k, j) * 32, y0 + 8 + hash(k, j, i) * 32, 2, 2);
      }
      g.fillStyle = "rgb(38,36,30)"; g.font = "bold 25px Georgia, serif";
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, cx, cy + 1);
    });
  }));
  // the underside of each key, seen as its thickness
  disc(900, 260, (cx, cy) => {
    g.fillStyle = "rgb(72,70,63)"; g.fillRect(900, 260, 48, 48);
    ring(cx, cy, 21.5, "rgba(160,157,143,0.7)", 2.5);
  });

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- geometry
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const uv = (px, py) => [px / TEX, 1 - py / TEX];

class Mesh {
  constructor() { this.p = []; this.t = []; }
  // out: a direction the face must look toward
  tri(a, b, c, ua, ub, uc, out) {
    const n = cross(sub(b, a), sub(c, a));
    if (Math.hypot(...n) < 1e-4) return;
    if (out && dot(n, out) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    this.p.push(...a, ...b, ...c);
    this.t.push(...ua, ...ub, ...uc);
  }
  quad(p, t, out) {
    this.tri(p[0], p[1], p[2], t[0], t[1], t[2], out);
    this.tri(p[0], p[2], p[3], t[0], t[2], t[3], out);
  }
  build(mat, name, crease = 40) {
    let geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    geo = toCreasedNormals(geo, (crease * Math.PI) / 180);
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// map a whole face into a rectangle of the atlas, by two axes of the face's own box
const rectQuad = (r) => [uv(r[0], r[1] + r[3]), uv(r[0] + r[2], r[1] + r[3]), uv(r[0] + r[2], r[1]), uv(r[0], r[1])];

function box(m, x0, x1, y0, y1, z0, z1, r, bottom = false, ends = true) {
  const t = rectQuad(r);
  m.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], t, [0, 0, 1]);
  m.quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], t, [0, 0, -1]);
  m.quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], t, [0, 1, 0]);
  if (ends) {
    m.quad([[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]], t, [-1, 0, 0]);
    m.quad([[x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]], t, [1, 0, 0]);
  }
  if (bottom) m.quad([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], t, [0, -1, 0]);
}

// cylinder lying along x
function drum(m, x0, x1, cy, cz, r, n, side, capRect, caps) {
  const ring = (x, i) => {
    const a = (i / n) * Math.PI * 2;
    return [x, cy + Math.cos(a) * r, cz + Math.sin(a) * r];
  };
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const u0 = side[0] + (i / n) * side[2], u1 = side[0] + ((i + 1) / n) * side[2];
    m.quad(
      [ring(x0, i), ring(x1, i), ring(x1, i + 1), ring(x0, i + 1)],
      [uv(u0, side[1]), uv(u0, side[1] + side[3]), uv(u1, side[1] + side[3]), uv(u1, side[1])],
      [0, Math.cos(a), Math.sin(a)],
    );
  }
  const capUv = (i) => {
    const a = (i / n) * Math.PI * 2;
    return uv(capRect[0] + capRect[2] / 2 + Math.sin(a) * capRect[2] / 2, capRect[1] + capRect[3] / 2 - Math.cos(a) * capRect[3] / 2);
  };
  for (const [x, dir] of caps)
    for (let i = 1; i < n - 1; i++)
      m.tri(ring(x, 0), ring(x, i), ring(x, i + 1), capUv(0), capUv(i), capUv(i + 1), [dir, 0, 0]);
}

// thin rod through points, n sides
function rod(m, pts, rad, n, r, capEnd = false) {
  const rings = pts.map((p, i) => {
    const d = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
    const a = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const b = cross(d, a);
    return Array.from({ length: n }, (_, k) => {
      const t = (k / n) * Math.PI * 2 + 0.5;
      return add(p, add(mul(a, Math.cos(t) * rad), mul(b, Math.sin(t) * rad)));
    });
  });
  for (let i = 0; i < pts.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % n;
      const mid = mul(add(rings[i][k], rings[i][k2]), 0.5);
      const u0 = r[0] + (i / (pts.length - 1)) * r[2], u1 = r[0] + ((i + 1) / (pts.length - 1)) * r[2];
      const v0 = r[1] + (k / n) * r[3], v1 = r[1] + ((k + 1) / n) * r[3];
      m.quad([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]], [uv(u0, v0), uv(u0, v1), uv(u1, v1), uv(u1, v0)], sub(mid, pts[i]));
    }
  if (capEnd) {
    const last = rings[pts.length - 1];
    const d = sub(pts[pts.length - 1], pts[pts.length - 2]);
    for (let k = 1; k < n - 1; k++) m.tri(last[0], last[k], last[k + 1], uv(r[0], r[1]), uv(r[0] + 12, r[1]), uv(r[0] + 12, r[1] + 12), d);
  }
}

function shell() {
  const m = new Mesh();
  const sec = ([z, h, f]) =>
    [[-BODY_W, 0], [-BODY_W, h - 13], [-146, h - 4], [-137, h], [-INNER, h], [-INNER, f], [INNER, f], [INNER, h], [137, h], [146, h - 4], [BODY_W, h - 13], [BODY_W, 0]]
      .map(([x, y]) => [x, y, z]);
  // planar charts, picked by the way the face looks
  const mapped = (a, b, c, out) => {
    let n = unit(cross(sub(b, a), sub(c, a)));
    if (dot(n, out) < 0) n = mul(n, -1);
    let f;
    if (Math.abs(n[0]) > 0.75) f = (p) => uv((175 - p[2]) * 1.8, 928 - p[1] * 1.8);
    else if (n[2] > 0.75) f = (p) => uv((p[0] + 150) * 1.8, 1022 - p[1] * 1.8);
    else if (n[2] < -0.75) f = (p) => uv(544 + (150 - p[0]) * 1.5, 240 - p[1] * 1.5);
    else f = (p) => uv((p[0] + 150) * 1.8, (p[2] + 175) * 1.8);
    m.tri(a, b, c, f(a), f(b), f(c), out);
  };
  for (let i = 0; i < ST.length - 1; i++) {
    const a = sec(ST[i]), b = sec(ST[i + 1]);
    const flat = i === 0 || i >= 4;
    const ids = flat ? [0, 1, 2, 3, 8, 9, 10, 11] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (let k = 0; k < ids.length - 1; k++) {
      const p = ids[k], q = ids[k + 1];
      if (i === 3 && p === 5) continue; // the fan face goes here
      const dx = a[q][0] - a[p][0] + b[q][0] - b[p][0], dy = a[q][1] - a[p][1] + b[q][1] - b[p][1];
      const out = [-dy, dx, 0];
      if (p === 4) out.splice(0, 3, 1, 0, 0);
      if (p === 6) out.splice(0, 3, -1, 0, 0);
      mapped(a[p], a[q], b[q], out);
      mapped(a[p], b[q], b[p], out);
    }
  }
  const capIds = [0, 1, 2, 3, 8, 9, 10, 11];
  for (const [st, dir] of [[ST[0], 1], [ST[ST.length - 1], -1]]) {
    const s = sec(st);
    for (let k = 1; k < capIds.length - 1; k++) mapped(s[capIds[0]], s[capIds[k]], s[capIds[k + 1]], [0, 0, dir]);
  }
  const zf = ST[0][0], zb = ST[ST.length - 1][0];
  const t = [uv(0, 700), uv(540, 700), uv(540, 760), uv(0, 760)];
  m.quad([[-150, 0, zf], [150, 0, zf], [150, 0, zb], [-150, 0, zb]], t, [0, -1, 0]);

  // fan face, its opening, walls and floor
  const outer = [[-INNER, 0], [INNER, 0], [INNER, FL], [-INNER, FL]];
  const all = outer.concat(FAN);
  const tris = THREE.ShapeUtils.triangulateShape(outer.map((p) => new THREE.Vector2(...p)), [FAN.map((p) => new THREE.Vector2(...p))]);
  const N = [0, FN[0], FN[1]];
  for (const [i, j, k] of tris) mapped(facePt(...all[i]), facePt(...all[j]), facePt(...all[k]), N);
  const fuv = ([u, v]) => uv(544 + (u + 85) * 2, 446 - v * 2);
  for (let i = 0; i < FAN.length; i++) {
    const p = FAN[i], q = FAN[(i + 1) % FAN.length];
    const inward = sub(facePt(0, 55), facePt((p[0] + q[0]) / 2, (p[1] + q[1]) / 2));
    // pale worn lip of the opening, fading into the dark
    m.quad([facePt(...p), facePt(...q), facePt(...q, DEEP), facePt(...p, DEEP)], [uv(770, 830), uv(830, 830), uv(830, 890), uv(770, 890)], inward);
  }
  const ft = THREE.ShapeUtils.triangulateShape(FAN.map((p) => new THREE.Vector2(...p)), []);
  for (const [i, j, k] of ft)
    m.tri(facePt(...FAN[i], DEEP), facePt(...FAN[j], DEEP), facePt(...FAN[k], DEEP), fuv(FAN[i]), fuv(FAN[j]), fuv(FAN[k]), N);
  return m;
}

export default function make() {
  const map = paintTexture();
  const std = (o) => new THREE.MeshStandardMaterial({ map, ...o });
  const enamelMat = std({ name: "enamel", roughness: 0.48, metalness: 0.15 });
  const keyMat = std({ name: "keys", roughness: 0.55, metalness: 0.05, alphaTest: 0.5, side: THREE.DoubleSide });
  const metalMat = std({ name: "steel", roughness: 0.5, metalness: 0.35 });
  const rubberMat = std({ name: "rubber", roughness: 0.68, metalness: 0 });

  const root = new THREE.Group();
  root.name = "typewriter";
  root.add(shell().build(enamelMat, "body", 42));

  // keys and their arms
  const keys = new Mesh(), stems = new Mesh();
  const R = 10.2;
  ROWS.forEach((row, j) => [...row].forEach((ch, i) => {
    const x = (i - 4.5) * 23.6 + ROW_X[j];
    const z = ROW_Z[j], y = ROW_Y[j];
    const floor = heightAt(z - 9)[1];
    const gone = GONE.has(`${j}:${i}`);
    const su = [uv(752, 800), uv(770, 800), uv(761, 900)];
    if (gone) {
      // a bare bent arm where the top has come off
      const a = [x - 2.2, floor, z - 9], b = [x + 2.2, floor, z - 9];
      const c = [x + 3, y - 3, z - 1], d = [x - 0.6, y - 3, z - 1];
      stems.quad([a, b, c, d], [su[0], su[1], su[2], su[2]], [0, 0.3, 1]);
      const t = [uv(660, 990), uv(700, 990), uv(700, 1020), uv(660, 1020)];
      stems.quad([[x - 4, y - 3, z + 3], [x + 6, y - 3, z + 3], [x + 5, y - 2, z - 4], [x - 3, y - 2, z - 4]], t, [0, 1, 0.2]);
      return;
    }
    stems.tri([x - 3.2, floor, z - 9], [x + 3.2, floor, z - 9], [x, y - 3, z], ...su, [0, 0.3, 1]);
    const tilt = 0.17 + (hash(i, j, 3) - 0.5) * 0.08;
    const card = (cy, r, t) => {
      const dz = Math.cos(tilt) * r, dy = Math.sin(tilt) * r;
      keys.quad([[x - r, cy - dy, z + dz], [x + r, cy - dy, z + dz], [x + r, cy + dy, z - dz], [x - r, cy + dy, z - dz]], t, [0, 1, 0.2]);
    };
    card(y, R, rectQuad([544 + i * 48, 452 + j * 48, 48, 48]));
    card(y - 4.6, R, rectQuad([900, 260, 48, 48]));
  }));
  root.add(keys.build(keyMat, "key_tops"));
  stems.p.length && root.add(stems.build(std({ name: "arms", roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }), "key_arms"));

  const bar = new Mesh();
  box(bar, -74, 74, 54, 62, 150, 163, [640, 934, 304, 44]);
  root.add(bar.build(rubberMat, "space_bar"));

  // jammed type bars: out of the basket, crossed in front of the roller
  const jam = new Mesh();
  const jams = [
    [[-52, 34], [-18, 163, -48], [9, 188, -83]],
    [[-28, 18], [-12, 154, -42], [-9, 196, -86]],
    [[26, 18], [9, 160, -50], [-20, 180, -80]],
    [[55, 36], [30, 162, -51], [15, 175, -79]],
  ];
  for (const [[u, v], knee, tip] of jams) {
    const foot = facePt(u, v, DEEP - 2);
    rod(jam, [foot, knee, tip], 2.3, 3, [640, 984, 384, 36]);
    // the type slug at the end
    const d = unit(sub(tip, knee));
    const side = unit(cross(d, [0, 0, 1]));
    const a = add(tip, mul(d, -2)), b = add(tip, mul(d, 11));
    jam.quad([add(a, mul(side, -4)), add(a, mul(side, 4)), add(b, mul(side, 5)), add(b, mul(side, -5))],
      [uv(900, 988), uv(920, 988), uv(920, 1016), uv(900, 1016)], [0, 0.3, 1]);
  }
  const jamMesh = jam.build(std({ name: "type_steel", roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide }), "type_bars");
  root.add(jamMesh);

  // fixed rail the carriage rides on
  const rail = new Mesh();
  box(rail, -130, 130, 150, 162, -132, -112, [642, 938, 290, 36]);
  root.add(rail.build(metalMat, "rail"));

  const carriage = new THREE.Group();
  carriage.name = "carriage";
  carriage.position.x = SLIDE;
  root.add(carriage);

  const frame = new Mesh();
  const green = [880, 794, 136, 100];
  box(frame, -129, 129, 161, 173, -148, -100, green, true, false); // ends sit against the plates
  // rounded end plates
  const prof = [[-96, 161], [-96, 196], [-108, 209], [-132, 209], [-148, 196], [-150, 161]];
  const pu = ([z, y]) => uv(880 + (-96 - z) * 2.2, 930 - (y - 161) * 2.6);
  for (const sx of [-1, 1]) {
    const x0 = sx * 129, x1 = sx * 142;
    const at = (x, [z, y]) => [x, y, z];
    for (let i = 0; i < prof.length - 1; i++) { // the underside is buried
      const p = prof[i], q = prof[(i + 1) % prof.length];
      const mid = [0, (p[1] + q[1]) / 2 - 185, (p[0] + q[0]) / 2 + 122];
      frame.quad([at(x0, p), at(x1, p), at(x1, q), at(x0, q)], [uv(890, 800), uv(920, 800), uv(920, 850), uv(890, 850)], mid);
    }
    for (const [x, d] of [[x0, -sx], [x1, sx]])
      for (let i = 1; i < prof.length - 1; i++)
        frame.tri(at(x, prof[0]), at(x, prof[i]), at(x, prof[i + 1]), pu(prof[0]), pu(prof[i]), pu(prof[i + 1]), [d, 0, 0]);
  }
  carriage.add(frame.build(enamelMat, "carriage_frame", 46));

  const roller = new Mesh();
  drum(roller, -129, 129, 189, -120, 24, 12, [640, 650, 384, 90], [640, 790, 96, 96], []);
  carriage.add(roller.build(rubberMat, "roller", 50));

  for (const [name, sx] of [["knob_left", -1], ["knob_right", 1]]) {
    const k = new Mesh();
    drum(k, Math.min(sx * 142, sx * 165), Math.max(sx * 142, sx * 165), 189, -120, 31, 12, [640, 745, 384, 40], [640, 790, 96, 96], [[sx * 165, sx], [sx * 142, -sx]]);
    carriage.add(k.build(rubberMat, name, 45));
  }

  // paper table, a thin curved sheet behind the roller
  const table = new Mesh();
  const tp = [[-146, 172], [-159, 196], [-172, 220]];
  for (let i = 0; i < 2; i++) {
    const [za, ya] = tp[i], [zb, yb] = tp[i + 1];
    const wa = 112, wb = i ? 94 : 112;
    const va = 894 - i * 45, vb = va - 45;
    table.quad([[-wa, ya, za], [wa, ya, za], [wb, yb, zb], [-wb, yb, zb]], [uv(882, va), uv(1014, va), uv(1014, vb), uv(882, vb)], [0, 0.5, 1]);
  }
  const tableMat = std({ name: "sheet_enamel", roughness: 0.48, metalness: 0.15, side: THREE.DoubleSide });
  carriage.add(table.build(tableMat, "paper_table"));

  // paper bail: a thin rod resting on the roller, held by the end plates
  const bail = new Mesh();
  rod(bail, [[-130, 210, -106], [130, 210, -106]], 2.6, 3, [740, 800, 128, 24]);
  carriage.add(bail.build(metalMat, "paper_bail"));

  // carriage return lever, swung out to the front left
  const lever = new Mesh();
  const lp = [[-136, 200, -99], [-146, 208, -81], [-188, 205, -52]];
  rod(lever, lp, 4.5, 3, [640, 984, 250, 36]);
  const d = unit(sub(lp[2], lp[1]));
  const side = unit(cross(d, [0, 1, 0]));
  const a = lp[2], b = add(lp[2], mul(d, 24));
  const paddle = [add(a, mul(side, -6)), add(b, mul(side, -11)), add(b, mul(side, 11)), add(a, mul(side, 6))];
  const low = paddle.map((p) => add(p, [0, -5, 0]));
  const hi = paddle.map((p) => add(p, [0, 3, 0]));
  const pt = rectQuad([790, 986, 90, 34]);
  lever.quad(hi, pt, [0, 1, 0]);
  lever.quad(low, pt, [0, -1, 0]);
  const centre = mul(add(a, b), 0.5);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    lever.quad([low[i], low[j], hi[j], hi[i]], pt, sub(mul(add(paddle[i], paddle[j]), 0.5), centre));
  }
  carriage.add(lever.build(metalMat, "lever"));

  // centre the box over the origin and go to metres
  const out = new THREE.Group();
  out.name = "typewriter";
  out.add(root);
  root.scale.setScalar(0.001);
  const bb = new THREE.Box3().setFromObject(root, true);
  root.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return out;
}
