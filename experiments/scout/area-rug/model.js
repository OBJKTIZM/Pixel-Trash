import * as THREE from "three";

// An area rug, half rolled and dumped. The roll runs along X, the flat flap comes out toward +Z.
// Rolled face-in, so the roll shows the tan back and the flap shows the red face.

const TEX = 2048, PPM = 1200, PAD = 64;
const HALF = 0.8;                      // half the rug's width
const FLAP_D = [0, 0.095, 0.225, 0.365, 0.5];
const D_END = FLAP_D[FLAP_D.length - 1];
const FRINGE_L = 0.052; // distances along the flap from the roll
const FLAP_Y0 = 8, BACK_Y0 = 680, CAPL_Y0 = 1716, CAPR_Y0 = 1816, CAP_H = 90;
const FRINGE_Y0 = 1920, FRINGE_H = 84, BIND_Y = 2016, DARK_Y = 2040;

const N = 14;            // segments per turn
const SEGS = 36;         // spiral segments
const Z0 = 0;            // roll axis

/* ---------- noise ---------- */
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < o; i++) { s += a * vnoise(x + i * 17.3, y - i * 9.1); n += a; x *= 2.13; y *= 2.13; a *= 0.55; }
  return s / n;
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

/* ---------- roll cross-section (z, y) ---------- */
const sgp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
function spiral(i) {
  const t = i / N, al = -Math.PI / 3 - t * Math.PI * 2;
  const a = 0.163 - 0.034 * t, b = 0.128 - 0.030 * t, cy = 0.112 - 0.007 * t;
  return { z: Z0 + a * sgp(Math.cos(al), 0.85), y: Math.max(t * 0.028, cy + b * sgp(Math.sin(al), 0.85)), cz: Z0, cy };
}
function inset(i, th) {
  const p = spiral(i), dz = p.cz - p.z, dy = p.cy - p.y, l = Math.hypot(dz, dy);
  return { z: p.z + dz / l * th, y: p.y + dy / l * th };
}
// sag and bend along the roll
const XS = [-0.8, -0.4, 0, 0.4, 0.8];
const bendZ = [0.0, -0.022, -0.03, -0.014, 0.006];
const squash = [1.0, 0.955, 0.91, 0.965, 1.02];
const lerpX = (arr, x) => {
  let k = 0; while (k < XS.length - 2 && x > XS[k + 1]) k++;
  const t = (x - XS[k]) / (XS[k + 1] - XS[k]);
  return arr[k] + (arr[k + 1] - arr[k]) * t;
};

// arc length round the outer loop, for the back texture
const LOOP = [];
for (let i = 0; i <= N; i++) LOOP.push(spiral(i));
LOOP.push(spiral(0));
const ARC = [0];
for (let i = 1; i < LOOP.length; i++) ARC.push(ARC[i - 1] + Math.hypot(LOOP[i].z - LOOP[i - 1].z, LOOP[i].y - LOOP[i - 1].y));
function heightAtArc(s) {
  let k = 0; while (k < ARC.length - 2 && s > ARC[k + 1]) k++;
  const t = clamp((s - ARC[k]) / (ARC[k + 1] - ARC[k]));
  return LOOP[k].y + (LOOP[k + 1].y - LOOP[k].y) * t;
}
const SPL = [0];
for (let i = 1; i <= SEGS; i++) {
  const a = spiral(i - 1), b = spiral(i);
  SPL.push(SPL[i - 1] + Math.hypot(a.z - b.z, a.y - b.y));
}
const capU = i => PAD + SPL[i] / SPL[SEGS] * (TEX - 2 * PAD);

/* ---------- texture ---------- */
const RED = [142, 74, 60], NAVY = [38, 41, 54], CREAM = [166, 146, 116], TAN = [138, 121, 98];
const DARK = [34, 28, 25];
const MUD = [88, 70, 50], CRUST = [138, 118, 88], DAMP = [92, 98, 78], DAMPRIM = [66, 66, 48];

function grain(px, py, amt) {
  return (vnoise(px / 2.1, py / 2.1) - 0.5) * amt + (hash(px, py) - 0.5) * amt * 0.5;
}

function flapHeight(x, d) {
  let r = 0; while (r < FLAP_D.length - 2 && d > FLAP_D[r + 1]) r++;
  const tr = clamp((d - FLAP_D[r]) / (FLAP_D[r + 1] - FLAP_D[r]));
  const fc = clamp((x + HALF) / 0.16, 0, 9.999), c = Math.floor(fc), tc = fc - c;
  const a = H[r][c] + (H[r][c + 1] - H[r][c]) * tc, b = H[r + 1][c] + (H[r + 1][c + 1] - H[r + 1][c]) * tc;
  return a + (b - a) * tr;
}

// the rug's face. x in metres across, d = metres from the roll toward the open end
function face(x, d, px, py) {
  const ex = HALF - Math.abs(x), ed = D_END - d;       // from side edge, from open end
  const e = Math.min(ex, ed);
  const wx = x + (vnoise(x * 60, d * 60) - 0.5) * 0.004, wd = d + (vnoise(x * 55 + 9, d * 55) - 0.5) * 0.004;
  let c = RED;
  if (e < 0.014) c = NAVY;                                  // bound edge
  else if (e < 0.04) c = RED;                               // guard stripe
  else if (e < 0.05) c = CREAM;
  else if (e < 0.135) {                                     // main border, with small diamonds
    c = NAVY;
    const along = ex < ed ? wd - 0.04 : wx;
    const across = e - 0.0925;
    const m = ((along % 0.11) + 0.11) % 0.11 - 0.055;
    const dm = Math.abs(m) / 0.036 + Math.abs(across) / 0.03;
    if (dm < 1) c = dm < 0.42 ? CREAM : mix(RED, NAVY, 0.12);
  }
  else if (e < 0.145) c = CREAM;
  else if (e < 0.163) c = NAVY;
  else {
    // half medallion running under the roll, stepped like a weave
    const qx = Math.floor(wx / 0.018) * 0.018 + 0.009, qd = Math.floor(wd / 0.018) * 0.018 + 0.009;
    const m = Math.abs(qx) / 0.46 + Math.abs(qd - 0.02) / 0.33;
    if (m < 1) {
      if (m > 0.87) c = NAVY;
      else if (m > 0.78) c = CREAM;
      else if (m < 0.40 && m > 0.29) c = NAVY;
      else if (m < 0.17) c = CREAM;
      else c = mix(RED, [110, 50, 44], 0.45);
    }
    // two small motifs out in the plain field
    for (const sx of [-0.55, 0.55]) {
      const k = Math.abs(qx - sx) / 0.075 + Math.abs(qd - 0.2) / 0.095;
      if (k < 1) c = k > 0.62 ? mix(NAVY, RED, 0.2) : k < 0.28 ? CREAM : c;
    }
  }
  // age: faded, uneven
  const fade = fbm(x * 3.2 + 4, d * 3.2, 4);
  c = mix(c, [158, 128, 112], smooth(0.48, 0.78, fade) * 0.34);
  c = mix(c, [128, 108, 96], 0.07);
  let k = 1 + (fbm(x * 7, d * 7 + 3, 3) - 0.5) * 0.16;
  // weave
  const rib = Math.sin(py * Math.PI * 2 / 6) * 0.028 + Math.sin(px * Math.PI * 2 / 5) * 0.012;
  k += rib + grain(px, py, 0.13);
  k *= 0.93 + clamp(flapHeight(x, d), 0, 0.05) * 3.4;   // paler on the fold tops, darker in the valleys
  c = [c[0] * k, c[1] * k, c[2] * k];
  // mud ground into the flap: one big trodden patch and a smaller one
  const blob = (cx, cd, rx, rd) => 1 - Math.hypot((x - cx) / rx, (d - cd) / rd);
  let m = Math.max(blob(-0.34, 0.37, 0.36, 0.2), blob(-0.08, 0.47, 0.2, 0.12), blob(0.31, 0.2, 0.15, 0.1));
  m += (fbm(x * 11, d * 11, 5) - 0.5) * 1.9;
  const mud = smooth(-0.05, 0.6, m);
  if (mud > 0) {
    const speck = fbm(x * 45 + 2, d * 45, 3);
    c = mix(c, MUD, mud * clamp(0.55 + speck * 0.6) * 0.92);
    c = mix(c, CRUST, smooth(0.42, 0.8, m) * smooth(0.45, 0.7, fbm(x * 22, d * 22 + 8, 4)) * 0.8);
  }
  return c;
}

// soft sag creases round the roll: they start somewhere and die out. +1 ridge, -1 valley
const CREASES = [ // x at the start, arc start, arc length, lean, width
  [-0.27, 0.08, 0.42, 0.11, 0.026],
  [0.2, 0.2, 0.44, -0.14, 0.03],
  [0.34, 0.36, 0.3, -0.08, 0.02],
];
function creases(x, s) {
  let v = 0;
  for (const [x0, s0, len, lean, w] of CREASES) {
    const t = (s - s0) / len;
    if (t <= 0 || t >= 1) continue;
    const u = (x - x0 - lean * t - Math.sin(t * 4) * 0.012) / w;
    v += Math.sin(t * Math.PI) * (Math.exp(-u * u) - 0.8 * Math.exp(-Math.pow(u - 1.5, 2)));
  }
  return clamp(v, -1, 1);
}

// the back of the rug, on the outside of the roll
function back(x, s, px, py) {
  const y = heightAtArc(s);
  const ex = HALF - Math.abs(x);
  let c = TAN;
  if (ex < 0.016) c = NAVY;
  else {
    // the dark border showing faintly through, soft edged
    const wx = ex + (fbm(x * 30, s * 14, 3) - 0.5) * 0.022;
    const band = smooth(0.045, 0.062, wx) * (1 - smooth(0.13, 0.15, wx));
    c = mix(c, [72, 64, 66], band * (0.22 + 0.34 * fbm(x * 12 + 5, s * 9, 3)));
  }
  let k = 1 + (fbm(x * 4, s * 6, 4) - 0.5) * 0.3 + (fbm(x * 13 + 7, s * 13, 3) - 0.5) * 0.1;
  k *= 1 + creases(x, s) * 0.2;
  c = mix(c, [146, 140, 128], smooth(0.5, 0.75, fbm(x * 2.3 + 11, s * 4, 4)) * 0.45);
  const weft = Math.sin(py * Math.PI * 2 / 7) * 0.045, warp = Math.sin(px * Math.PI * 2 / 6) * 0.025;
  k += weft + warp + grain(px, py, 0.14) + (vnoise(px / 26, py / 3) - 0.5) * 0.07;
  // soft shade into the crease and under the roll
  const arcEnd = ARC[N];
  if (s > arcEnd) k *= 0.6;
  else k *= 1 - 0.22 * smooth(arcEnd - 0.07, arcEnd, s);
  k *= 0.86 + 0.14 * smooth(0.0, 0.08, y);
  c = [c[0] * k, c[1] * k, c[2] * k];
  // damp wicking up from the ground, heaviest toward the left end
  const reach = 0.006 + 0.125 * Math.exp(-Math.pow((x + 0.5) / 0.34, 2));
  const w = (reach - y) / 0.05 + (fbm(x * 9, s * 9, 5) - 0.5) * 2.4 - (x > -0.02 ? (x + 0.02) * 4 : 0);
  const wet = smooth(-0.08, 0.22, w);
  if (wet > 0) {
    const mott = fbm(x * 24, s * 24, 4);
    c = mix(c, DAMP, wet * (0.66 + (mott - 0.5) * 0.7));
    const rim = smooth(-0.04, 0.1, w) * (1 - smooth(0.12, 0.34, w)) * smooth(0.4, 0.62, fbm(x * 6 + 3, s * 6, 3));
    c = mix(c, DAMPRIM, rim * 0.8);
  }
  return c;
}

// the spiral at an end: t 0 = outer side of a layer, 1 = next layer in
function capColour(u, t, px, py, wetSide) {
  const i = (() => { let k = 0; while (k < SEGS - 1 && u > capU(k + 1)) k++; return k + clamp((u - capU(k)) / (capU(k + 1) - capU(k))); })();
  const wob = (vnoise(u / 40, 3) - 0.5) * 0.08;
  const tt = t + wob;
  let c;
  if (tt < 0.08) c = mix(TAN, DARK, 0.45);
  else if (tt < 0.42) c = mix(TAN, [190, 174, 144], 0.3);
  else if (tt < 0.5) c = mix(TAN, DARK, 0.3);
  else if (tt < 0.77) c = mix(RED, [110, 90, 80], 0.15);
  else c = mix(DARK, TAN, 0.04);
  let k = 1 + grain(px, py, 0.18) + (fbm(u / 60, t * 4, 3) - 0.5) * 0.24 + Math.sin(u * Math.PI * 2 / 9) * 0.045;
  c = [c[0] * k, c[1] * k, c[2] * k];
  if (wetSide) {
    const p = spiral(i);
    const y = p.y - t * 0.03 * Math.sign(p.y - p.cy);
    const w = (0.085 - y) / 0.05 + (fbm(u / 45, t * 3, 4) - 0.5) * 1.8;
    c = mix(c, [68, 74, 56], smooth(-0.1, 0.5, w) * 0.62);
  }
  return c;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX), D = img.data;
  const put = (px, py, c, a = 255) => {
    const o = (py * TEX + px) * 4;
    D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = a;
  };
  // flap face, with the corner worn away
  for (let py = 0; py < BACK_Y0 - 8; py++) {
    const d = (py - FLAP_Y0) / PPM;
    for (let px = 0; px < TEX; px++) {
      const x = clamp((px - PAD) / PPM - HALF, -HALF, HALF);
      let c = face(x, d, px, py), a = 255;
      // frayed corner: distance into the lost patch
      const f = (x - 0.8) / 0.34 + (d - D_END) / 0.27 + 1 + (fbm(x * 18, d * 18, 4) - 0.5) * 0.9 + (vnoise(x * 170, 5) - 0.5) * 0.22;
      if (f > 0) a = 0;
      else if (f > -0.34) {
        const q = smooth(-0.34, -0.04, f);
        c = mix(c, [150, 130, 102], q * (0.55 + 0.6 * vnoise(px / 5, py / 14)));
      }
      put(px, py, c, a);
    }
  }
  for (let py = BACK_Y0 - 8; py < CAPL_Y0 - 5; py++) {
    const s = clamp((py - BACK_Y0) / PPM, 0, ARC[ARC.length - 1]);
    for (let px = 0; px < TEX; px++) {
      const x = clamp((px - PAD) / PPM - HALF, -HALF, HALF);
      put(px, py, back(x, s, px, py));
    }
  }
  for (const [y0, wet] of [[CAPL_Y0, true], [CAPR_Y0, false]]) {
    for (let py = y0 - 4; py < y0 + CAP_H + 4; py++) {
      const t = clamp((py - y0) / CAP_H);
      for (let px = 0; px < TEX; px++) put(px, py, capColour(clamp(px, PAD, TEX - PAD), t, px, py, wet));
    }
  }
  for (let py = BIND_Y - 6; py < BIND_Y + 18; py++) for (let px = 0; px < TEX; px++) {
    const k = 1 + grain(px, py, 0.2) + (((px + py * 2) % 14) < 4 ? 0.16 : 0);
    put(px, py, [NAVY[0] * k + 4, NAVY[1] * k + 4, NAVY[2] * k + 4]);
  }
  for (let py = DARK_Y - 4; py < TEX; py++) for (let px = 0; px < TEX; px++) {
    const k = 1 + grain(px, py, 0.25);
    put(px, py, [46 * k, 37 * k, 31 * k]);
  }
  g.putImageData(img, 0, 0);

  // fringe: little knotted tassels, uneven, thinner and gone toward the worn corner
  g.lineCap = "round";
  let r = 11;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let px = PAD + 6; px < TEX - PAD - 4; px += 14 + rnd() * 5) {
    const x = (px - PAD) / PPM - HALF;
    if (x > 0.47) break;
    if (rnd() < 0.07) continue;
    const len = FRINGE_H * (0.62 + rnd() * 0.34), lean = (rnd() - 0.5) * 16;
    const dirt = Math.max(0, 1 - Math.hypot((x + 0.34) / 0.45, 0));
    const col = mix(mix([186, 168, 136], [150, 132, 104], rnd()), MUD, dirt * 0.65);
    g.strokeStyle = `rgb(${col.map(v => v | 0)})`;
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(px, FRINGE_Y0 - 2); g.lineTo(px + lean * 0.3, FRINGE_Y0 + 16); g.stroke();
    for (let s = -1; s <= 1; s++) {
      g.lineWidth = 3.4;
      g.beginPath(); g.moveTo(px + lean * 0.3, FRINGE_Y0 + 14);
      g.quadraticCurveTo(px + lean * 0.6 + s * 3, FRINGE_Y0 + len * 0.6, px + lean + s * 6 + (rnd() - 0.5) * 5, FRINGE_Y0 + len * (0.85 + rnd() * 0.15));
      g.stroke();
    }
  }
  // bare warp threads where the corner has frayed away, and a couple of weft threads holding on
  const fx = x => PAD + (x + HALF) * PPM, fd = d => FLAP_Y0 + d * PPM;
  const thread = (pts, w, col) => {
    g.strokeStyle = col; g.lineWidth = w;
    g.beginPath(); g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); g.stroke();
  };
  const shades = ["rgb(156,144,122)", "rgb(130,118,98)", "rgb(106,96,80)"];
  const edgeD = x => D_END - 0.27 * clamp(1 - (0.8 - x) / 0.34);   // where the pile now stops
  for (let x = 0.492; x < 0.79; x += 0.019 + rnd() * 0.012) {
    const start = Math.max(0, edgeD(x) - 0.05), sway = (rnd() - 0.5) * 30, tipSway = (rnd() - 0.5) * 34;
    const col = shades[(rnd() * 3) | 0], w = 8 + rnd() * 3;
    // every warp thread runs from the pile to the old end, and many carry on past it
    thread([fx(x), fd(start), fx(x) + sway, fd((start + D_END) / 2), fx(x) + tipSway, fd(D_END) + 6], w, col);
    if (rnd() < 0.7) {
      const u = fx(x) + tipSway, len = FRINGE_H * (0.3 + rnd() * 0.65);
      thread([u, FRINGE_Y0 - 3, u + (rnd() - 0.5) * 24, FRINGE_Y0 + len * 0.5, u + (rnd() - 0.5) * 50, FRINGE_Y0 + len], w * 0.8, col);
    }
  }
  // weft threads still holding across the warp, sagging
  thread([fx(0.53), fd(0.452), fx(0.65), fd(0.482), fx(0.797), fd(0.445)], 9, shades[1]);
  thread([fx(0.64), fd(0.368), fx(0.73), fd(0.392), fx(0.799), fd(0.355)], 9, shades[0]);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// rounded ridge on each layer of the end spirals, and a groove between layers
function makeNormal() {
  const S = TEX / 2;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, S, S);
  const h = t => t < 0.78 ? Math.sin(clamp(t / 0.78) * Math.PI) : -0.25;
  const y1 = BACK_Y0 / 2, rows = Math.floor(ARC[N] * PPM / 2);
  const img = g.getImageData(0, y1, S, rows);
  const hgt = (px, py) => creases((px * 2 - PAD) / PPM - HALF, py * 2 / PPM) * 0.0065;
  const step = 2 / PPM;
  for (let y = 0; y < rows; y++) for (let x = 0; x < S; x++) {
    const nx = -(hgt(x + 1, y) - hgt(x - 1, y)) / (2 * step);
    const ny = (hgt(x, y + 1) - hgt(x, y - 1)) / (2 * step);   // canvas rows run against uv v
    const l = Math.hypot(nx, ny, 1), o = (y * S + x) * 4;
    img.data[o] = (nx / l) * 127 + 128; img.data[o + 1] = (ny / l) * 127 + 128; img.data[o + 2] = (1 / l) * 127 + 128;
  }
  g.putImageData(img, 0, y1);
  for (const y0 of [CAPL_Y0, CAPR_Y0]) {
    for (let y = y0 / 2; y < (y0 + CAP_H) / 2; y++) {
      const t = (y * 2 - y0) / CAP_H;
      const ny = clamp((h(t + 0.05) - h(t - 0.05)) / 0.1 * 0.34, -0.9, 0.9);
      const nz = Math.sqrt(1 - ny * ny);
      g.fillStyle = `rgb(128,${(ny * 127 + 128) | 0},${(nz * 127 + 128) | 0})`;
      g.fillRect(0, y, S, 1);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

/* ---------- geometry ---------- */
function part() {
  const pos = [], uv = [], idx = [];
  return {
    pos, uv, idx,
    v(p, px, py) { pos.push(p[0], p[1], p[2]); uv.push(px / TEX, 1 - py / TEX); return pos.length / 3 - 1; },
    tri(a, b, c) { idx.push(a, b, c); },
    quad(a, b, c, d) { idx.push(a, b, c, a, c, d); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
  };
}

const rollPoint = (x, p) => [x, p.y * lerpX(squash, x), p.z + lerpX(bendZ, x)];
const U = x => PAD + (x + HALF) * PPM;

function shell() {
  const smoothPart = part(), crease = part();
  const rows = LOOP.length - 1;           // N outer segments + the crease strip
  for (const [P, from, to] of [[smoothPart, 0, N], [crease, N, rows]]) {
    const ids = XS.map(x => {
      const col = [];
      for (let i = from; i <= to; i++) col[i] = P.v(rollPoint(x, LOOP[i]), U(x), BACK_Y0 + ARC[i] * PPM);
      return col;
    });
    for (let k = 0; k < XS.length - 1; k++)
      for (let i = from; i < to; i++) P.quad(ids[k][i], ids[k][i + 1], ids[k + 1][i + 1], ids[k + 1][i]);
  }
  return [smoothPart, crease];
}

// one end: the band between each turn and the next, inner turns pushed out (or sunk) a little
function cap(side, tele, y0) {
  const P = part();
  const x = side * HALF;
  const depth = i => tele * smooth(N, SEGS, i);
  const at = (p, i) => { const q = rollPoint(x, p); q[0] += side * depth(i); return q; };
  const outer = [], innerIns = [];
  for (let i = 0; i <= SEGS; i++) outer[i] = P.v(at(spiral(i), i), capU(i), y0);
  const inner = [];
  for (let i = 0; i <= SEGS; i++) {
    if (i + N <= SEGS) inner[i] = P.v(at(spiral(i + N), i + N), capU(i), y0 + CAP_H);
    else { innerIns[i] = inset(i, 0.043); inner[i] = P.v(at(innerIns[i], SEGS), capU(i), y0 + CAP_H); }
  }
  const add = (a, b, c) => side > 0 ? P.tri(a, c, b) : P.tri(a, b, c);
  // orientation: at the +X end the outward normal is +X
  for (let i = 0; i < SEGS; i++) {
    add(outer[i], inner[i], inner[i + 1]);
    add(outer[i], inner[i + 1], outer[i + 1]);
  }
  // the dark eye of the roll
  const hole = [{ p: spiral(SEGS), d: SEGS }];
  for (let i = SEGS - N + 1; i <= SEGS; i++) hole.push({ p: innerIns[i], d: SEGS });
  const flat = hole.map(h => new THREE.Vector2(h.p.z, h.p.y));
  const hv = hole.map((h, k) => P.v(at(h.p, h.d), PAD + k * 40, DARK_Y + 3));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat.slice(), [])) {
    const ax = flat[b].x - flat[a].x, ay = flat[b].y - flat[a].y, bx = flat[c].x - flat[a].x, by = flat[c].y - flat[a].y;
    const ccw = ax * by - ay * bx > 0;           // ccw in (z,y) faces -X
    if (ccw === (side < 0)) P.tri(hv[a], hv[b], hv[c]); else P.tri(hv[a], hv[c], hv[b]);
  }
  return P;
}

/* the flat flap */
const COLS = [-0.8, -0.64, -0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48, 0.64, 0.8];
const ZJ = spiral(0).z;
// heights, row by row from the roll to the open end; edges wave and curl, two soft ripples die out
const H = [
  //  -.8   -.64  -.48  -.32  -.16    0    .16   .32   .48   .64   .8
  [  .001, .001, .001, .001, .001, .001, .001, .001, .001, .001, .001],
  [  .020, .004, .003, .004, .006, .012, .056, .012, .004, .006, .022],
  [  .046, .008, .003, .003, .008, .050, .012, .003, .003, .010, .030],
  [  .012, .003, .003, .014, .046, .008, .003, .003, .012, .006, .004],
  [  .006, .008, .044, .014, .004, .003, .016, .050, .016, .004, .003],
];
const WZ = [ // the open end wanders a little
  [0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0],
  [0, .006, -.008, -.016, .004, .016, .012, -.006, -.010, .002, 0],
];
const WX = [0, .004, .018, -.004, 0];
function flapPos(r, c) {
  const x = COLS[c], d = FLAP_D[r];
  const edge = c === 0 ? -WX[r] : c === COLS.length - 1 ? WX[r] * 0.8 : 0;
  return [x + edge, H[r][c], ZJ + lerpX(bendZ, x) * (1 - d / D_END) + d + WZ[r][c]];
}
const flapUV = r => (c => [U(COLS[c]), FLAP_Y0 + FLAP_D[r] * PPM]);

// reflect a flat (x,z) point over the line a-b
function reflect(q, a, b) {
  const dx = b[0] - a[0], dz = b[2] - a[2], t = ((q[0] - a[0]) * dx + (q[2] - a[2]) * dz) / (dx * dx + dz * dz);
  const fx = a[0] + dx * t, fz = a[2] + dz * t;
  return [2 * fx - q[0], q[1], 2 * fz - q[2]];
}

function flap() {
  const P = part(), F = part(), B = part();
  const ids = FLAP_D.map((d, r) => COLS.map((x, c) => P.v(flapPos(r, c), ...flapUV(r)(c))));
  const last = FLAP_D.length - 1;
  for (let r = 0; r < last; r++) for (let c = 0; c < COLS.length - 1; c++) {
    if (r === last - 1 && c === 0) continue;
    // split along the line of the ripples
    if ((r + c) % 2) P.quad(ids[r][c], ids[r + 1][c], ids[r + 1][c + 1], ids[r][c + 1]);
    else { P.tri(ids[r][c], ids[r + 1][c], ids[r][c + 1]); P.tri(ids[r + 1][c], ids[r + 1][c + 1], ids[r][c + 1]); }
  }
  // the near-left corner has turned over, showing the tan back
  const b = ids[last - 1][0], a = ids[last][1], n = ids[last - 1][1];
  P.tri(b, a, n);
  const pb = flapPos(last - 1, 0), pa = flapPos(last, 1), pc = flapPos(last, 0);
  const tip = reflect(pc, pb, pa); tip[1] = 0.05;
  const lift = (p, q, t, y) => [p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t];
  const outB = lift(pb, pc, 0.2, 0.034), outA = lift(pa, pc, 0.2, 0.03);
  const bk = (x, s) => [U(x), BACK_Y0 + s * PPM];
  // the bend: face side outward and up, then the underside lying back over the rug
  const vb = F.v(pb, ...flapUV(last - 1)(0)), va = F.v(pa, ...flapUV(last)(1));
  const vob = F.v(outB, U(-0.775), FLAP_Y0 + 0.43 * PPM), voa = F.v(outA, U(-0.66), FLAP_Y0 + 0.505 * PPM);
  F.quad(vb, vob, voa, va);
  const t0 = B.v(outB, ...bk(-0.79, 0.30)), t1 = B.v(outA, ...bk(-0.64, 0.30)), t2 = B.v(tip, ...bk(-0.72, 0.42));
  B.tri(t0, t1, t2);
  // fringe along the folded corner, lying on the back of it
  const fr = (p, q, u0, u1) => {
    const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz);
    let nx = -dz / l, nz = dx / l;
    const mx = (p[0] + q[0]) / 2 - pb[0], mz = (p[2] + q[2]) / 2 - pb[2];
    if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
    const e = v => [v[0] + nx * 0.055, v[1] * 0.4 + 0.006, v[2] + nz * 0.048];
    const i0 = B.v(p, U(u0), FRINGE_Y0), i1 = B.v(q, U(u1), FRINGE_Y0);
    const i2 = B.v(e(q), U(u1), FRINGE_Y0 + FRINGE_H), i3 = B.v(e(p), U(u0), FRINGE_Y0 + FRINGE_H);
    B.quad(i0, i3, i2, i1);
  };
  fr(outA, tip, -0.55, -0.34);

  // fringe at the open end
  const fid = [], fod = [];
  for (let c = 1; c < COLS.length; c++) {
    const p = flapPos(last, c);
    fid[c] = P.v(p, U(COLS[c]), FRINGE_Y0);
    fod[c] = P.v([p[0] + (c === COLS.length - 1 ? 0.004 : 0), 0.001, p[2] + FRINGE_L], U(COLS[c]), FRINGE_Y0 + FRINGE_H);
  }
  for (let c = 1; c < COLS.length - 1; c++) P.quad(fid[c], fod[c], fod[c + 1], fid[c + 1]);

  // the bound side edges: a low dark wall gives the rug its thickness
  const S = part();
  for (const c of [0, COLS.length - 1]) {
    for (let r = 0; r < (c === 0 ? last - 1 : last - 2); r++) {
      const p = flapPos(r, c), q = flapPos(r + 1, c);
      const low = v => [v[0], Math.max(0, v[1] - 0.012), v[2]];
      const u0 = PAD + FLAP_D[r] * PPM, u1 = PAD + FLAP_D[r + 1] * PPM;
      const top = v => [v[0], v[1] + 0.0004, v[2]];
      const i0 = S.v(top(p), u0, BIND_Y), i1 = S.v(top(q), u1, BIND_Y), i2 = S.v(low(q), u1, BIND_Y + 12), i3 = S.v(low(p), u0, BIND_Y + 12);
      if (c === 0) S.quad(i0, i3, i2, i1); else S.quad(i0, i1, i2, i3);
    }
  }
  return [P, F, B, S];
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: makeTexture(), normalMap: makeNormal(), roughness: 0.96, metalness: 0,
    side: THREE.DoubleSide, alphaTest: 0.38
  });

  const parts = [...shell(), cap(-1, -0.012, CAPL_Y0), cap(1, 0.035, CAPR_Y0), ...flap()];
  const pos = [], nor = [], uv = [], idx = [];
  for (const P of parts) {
    const g = P.geo(), base = pos.length / 3;
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + base);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const mesh = new THREE.Mesh(geo, material);
  mesh.name = "rug";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "area rug";
  group.add(mesh);
  return group;
}
