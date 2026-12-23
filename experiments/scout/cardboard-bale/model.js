import * as THREE from "three";

// A recycling bale of flattened boxes, 1.5 x 1.0 x 1.1 m.
// Body (stepped left end, four fanned slabs at the right), four wire straps,
// one snapped strap and a few loose flaps. One canvas atlas.

const TEX = 2048, S = 580; // px, px per metre

// Atlas regions: canvas x, y, then the world range each one covers.
const REG = {
  front:  { X: 0,    Y: 0,    a0: -0.80, a1: 0.95, b0: 0,     b1: 1.1 },
  back:   { X: 1024, Y: 0,    a0: -0.95, a1: 0.80, b0: 0,     b1: 1.1 },
  top:    { X: 0,    Y: 648,  a0: -0.80, a1: 0.95, b0: -0.68, b1: 0.68 },
  left:   { X: 1030, Y: 648,  a0: -0.65, a1: 0.65, b0: 0,     b1: 1.1 },
  right:  { X: 1030, Y: 1294, a0: -0.65, a1: 0.65, b0: 0,     b1: 1.1 },
  under:  { X: 680,  Y: 1750, a0: -0.80, a1: 0.95, b0: -0.68, b1: 0.68, s: 190 },
};
// Flap tiles (pixels) and the wire strip.
const TILE = {
  printA: [0, 1450, 330, 280], printB: [340, 1450, 330, 280], wet: [680, 1450, 330, 280],
  plain: [0, 1745, 330, 280], printC: [340, 1745, 330, 280], rust: [1800, 650, 240, 64],
};

/* ---------------- shape data ---------------- */
// Columns along x between the end of the left steps and the start of the fan.
const COLS  = [-0.60, -0.45, -0.30, -0.15, 0.00, 0.15, 0.30, 0.42];
const ZMID  = [0.528, 0.566, 0.527, 0.570, 0.530, 0.563, 0.532, 0.566]; // half depth at mid height
const ZLOW  = [0.528, 0.556, 0.527, 0.578, 0.530, 0.548, 0.532, 0.566]; // half depth at the foot
const TOPF  = [0.962, 0.988, 0.940, 0.880, 0.925, 0.990, 0.955, 0.965]; // top, front edge
const TOPM  = [0.955, 0.975, 0.900, 0.855, 0.915, 0.968, 0.935, 0.962]; // top, middle
const TOPB  = [0.975, 1.000, 0.965, 0.978, 0.950, 0.992, 0.970, 0.960]; // top, back edge
const ZTF   = [0.528, 0.556, 0.527, 0.588, 0.530, 0.548, 0.532, 0.566]; // front lip slumps forward

// Stepped layers of the left end: y bounds, how far each sticks out (front, back), depth.
const LY  = [0, 0.14, 0.295, 0.45, 0.60, 0.74, 0.865];
const LXF = [-0.738, -0.698, -0.748, -0.690, -0.726, -0.760, -0.680];
const LXB = [-0.718, -0.710, -0.732, -0.702, -0.742, -0.758, -0.668];
const LZF = [0.548, 0.522, 0.545, 0.515, 0.532, 0.552, 0.505];
const LZB = [0.535, 0.515, 0.550, 0.525, 0.545, 0.530, 0.500];
const LTOP = { f: 0.925, m: 0.905, b: 0.945 };

// Fanned slabs at the right end: root heights, a mid station and a tip.
const XR = 0.42, ZR = 0.566;
const SLABS = [
  { r: [0.000, 0.245], m: [0.57, 0.000, 0.215], t: [0.745, 0.000, 0.135], tb: 0.730, zf: 0.585, zb: 0.560 },
  { r: [0.245, 0.480], m: [0.59, 0.240, 0.440], t: [0.820, 0.180, 0.320], tb: 0.775, zf: 0.545, zb: 0.580 },
  { r: [0.480, 0.705], m: [0.60, 0.500, 0.690], t: [0.850, 0.440, 0.555], tb: 0.875, zf: 0.575, zb: 0.515 },
  { r: [0.705, TOPF[7]], m: [0.60, 0.760, 0.970], t: [0.835, 0.690, 0.800], tb: 0.785, zf: 0.515, zb: 0.540 },
];

/* ---------------- noise ---------------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.7 + 11, y * 2.7 + 5) * 0.3 + vnoise(x * 7.3 + 3, y * 7.3 + 17) * 0.15;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function lerpTable(xs, ys, x) {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
}

/* ---------------- texture ---------------- */
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const R = rng(4127);
  const rand = (a, b) => a + (b - a) * R();
  const BASE = [142, 119, 92];
  const col = (k, a = 1, warm = 0) => `rgba(${BASE[0] * k + warm | 0},${BASE[1] * k | 0},${BASE[2] * k - warm | 0},${a})`;
  g.fillStyle = col(1); g.fillRect(0, 0, TEX, TEX);

  // A tapered stroke with soft, pointed ends.
  function streak(x, y, len, w, style) {
    const n = 10, top = [], bot = [];
    const slant = rand(-0.012, 0.012);
    for (let i = 0; i <= n; i++) {
      const t = i / n, px = x + len * t, py = y + len * t * slant + (vnoise(px / 45, y / 7) - 0.5) * 3;
      const h = w * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), 0.5) * (0.65 + 0.7 * vnoise(px / 30, y));
      top.push([px, py - h]); bot.push([px, py + h]);
    }
    g.fillStyle = style; g.beginPath();
    top.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    bot.reverse().forEach((p) => g.lineTo(p[0], p[1]));
    g.closePath(); g.fill();
  }
  // The cut edge of corrugated board: two liners and a ragged run of flutes.
  function flutes(x, y, len) {
    streak(x, y - 4, len, 3.5, col(1.2, 0.75));
    streak(x, y + 5, len * rand(0.8, 1), 3.5, col(1.12, 0.65));
    for (let px = x + 6; px < x + len - 6; px += rand(7, 10)) {
      g.fillStyle = col(0.5, rand(0.35, 0.75));
      g.beginPath(); g.ellipse(px, y + rand(-0.5, 1.5), rand(2, 3.2), rand(2, 3), 0, 0, 7); g.fill();
    }
  }
  // Pressed layers over one region. bounds = heights (m) that must show a shadow.
  function strata(reg, bounds, ragged) {
    const W = (reg.a1 - reg.a0) * S, H = (reg.b1 - reg.b0) * S, base = reg.Y + H;
    g.save(); g.beginPath(); g.rect(reg.X, reg.Y, W, H); g.clip();
    let y = 0;
    while (y < 1.1) {
      const th = rand(0.026, 0.068);
      let x = -rand(0, 200);
      while (x < W) {
        const len = rand(0.22, 0.75) * S;
        g.fillStyle = col(rand(0.86, 1.13), 1, rand(-4, 5));
        g.fillRect(reg.X + x, base - (y + th) * S, len + 1, th * S + 1);
        x += len;
      }
      // shadow lines under some layers, broken into pieces
      let sx = rand(-60, 120);
      while (sx < W) {
        const len = rand(70, 330);
        if (R() < (ragged ? 0.85 : 0.68)) {
          const yy = base - y * S;
          streak(reg.X + sx, yy, len, rand(3.5, ragged ? 10 : 7.5), col(0.46, rand(0.55, 0.9)));
          streak(reg.X + sx + 6, yy + rand(4, 6), len * 0.85, 3, col(1.3, 0.55));
        }
        sx += len + rand(10, 150);
      }
      if (R() < (ragged ? 0.6 : 0.28)) flutes(reg.X + rand(0, W - 120), base - (y + th * 0.5) * S, rand(60, ragged ? 260 : 190));
      y += th;
    }
    for (const b of bounds) {
      streak(reg.X - 10, base - b * S + 3, W + 20, 11, col(0.4, 0.8));
      streak(reg.X + rand(0, 60), base - b * S - 4, W * 0.9, 4, col(1.3, 0.6));
    }
    g.restore();
  }
  // A flat face of a flattened box lying across the layers: a plain patch.
  function panel(px, py, w, h, tone, warm = 0) {
    g.fillStyle = col(0.45, 0.35); g.fillRect(px + 2, py + 5, w, h);
    g.fillStyle = col(tone, 1, warm);
    g.beginPath();
    g.moveTo(px + rand(0, 6), py + rand(0, 4)); g.lineTo(px + w * 0.5, py + rand(-2, 3));
    g.lineTo(px + w, py + rand(0, 7)); g.lineTo(px + w - rand(0, 9), py + h);
    g.lineTo(px + w * rand(0.3, 0.7), py + h - rand(0, 6)); g.lineTo(px + rand(0, 8), py + h - rand(0, 5));
    g.closePath(); g.fill();
    streak(px, py + 2, w, 3, col(1.24, 0.6));
    streak(px, py + h, w, 4.5, col(0.55, 0.65));
  }
  function tape(px, py, w, h) {
    g.fillStyle = "rgba(122,88,52,0.55)"; g.fillRect(px, py, w, h);
    streak(px, py + 2, w, 2.5, "rgba(190,162,120,0.5)");
    streak(px + 3, py + h - 1, w - 6, 2.5, "rgba(70,50,32,0.5)");
  }
  const ink = { red: "rgba(112,48,36,0.80)", blue: "rgba(44,62,84,0.78)", black: "rgba(48,40,33,0.78)" };
  function text(str, px, py, size, colour, maxW) {
    g.font = `900 ${size}px "Arial Narrow", Arial, Helvetica, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = colour;
    g.fillText(str, px, py, maxW);
  }
  function arrowsUp(px, py, s, colour) {
    g.fillStyle = colour;
    for (const dx of [-s * 0.38, s * 0.38]) {
      g.beginPath(); g.moveTo(px + dx, py - s * 0.5); g.lineTo(px + dx + s * 0.3, py - s * 0.1); g.lineTo(px + dx + s * 0.11, py - s * 0.1);
      g.lineTo(px + dx + s * 0.11, py + s * 0.34); g.lineTo(px + dx - s * 0.11, py + s * 0.34); g.lineTo(px + dx - s * 0.11, py - s * 0.1);
      g.lineTo(px + dx - s * 0.3, py - s * 0.1); g.closePath(); g.fill();
    }
    g.fillRect(px - s * 0.7, py + s * 0.42, s * 1.4, s * 0.1);
  }
  function umbrella(px, py, s, colour) {
    g.fillStyle = colour; g.strokeStyle = colour; g.lineWidth = s * 0.09;
    g.beginPath(); g.arc(px, py, s * 0.55, Math.PI, 0); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(px, py); g.lineTo(px, py + s * 0.45); g.arc(px - s * 0.12, py + s * 0.45, s * 0.12, 0, Math.PI); g.stroke();
  }

  /* side faces */
  strata(REG.front, [], false);
  strata(REG.back, [], false);
  strata(REG.left, LY.slice(1), true);
  strata(REG.right, [0.245, 0.48, 0.705], true);

  const P = (reg, a, y) => [reg.X + (a - reg.a0) * S, reg.Y + (reg.b1 - reg.b0) * S - y * S];
  function facePanel(reg, a, y, w, h, tone, warm) { const [px, py] = P(reg, a, y + h); panel(px, py, w * S, h * S, tone, warm); return [px, py, w * S, h * S]; }

  // front
  let p = facePanel(REG.front, -0.56, 0.36, 0.47, 0.29, 1.05);
  text("HOLLOWFIELD", p[0] + p[2] / 2, p[1] + 58, 52, ink.blue, p[2] - 30);
  text("PANTRY GOODS", p[0] + p[2] / 2, p[1] + 101, 29, ink.blue, p[2] - 50);
  streak(p[0] + 22, p[1] + 126, p[2] - 44, 7, ink.blue);
  text("12 x 450 g", p[0] + p[2] / 2, p[1] + 148, 23, ink.black);
  facePanel(REG.front, -0.02, 0.56, 0.44, 0.17, 0.98);
  p = facePanel(REG.front, 0.07, 0.24, 0.36, 0.22, 1.08, 3);
  arrowsUp(p[0] + 62, p[1] + p[3] / 2 - 4, 66, ink.red);
  text("THIS", p[0] + 148, p[1] + 46, 33, ink.red); text("WAY UP", p[0] + 150, p[1] + 84, 33, ink.red, 100);
  p = P(REG.front, -0.14, 0.52); tape(p[0], p[1], 0.3 * S, 30);
  facePanel(REG.front, -0.72, 0.17, 0.3, 0.1, 0.95);

  // back
  p = facePanel(REG.back, -0.2, 0.40, 0.5, 0.3, 1.04);
  text("MERIDIAN", p[0] + p[2] / 2, p[1] + 66, 60, ink.red, p[2] - 30);
  text("APPLIANCE WORKS", p[0] + p[2] / 2, p[1] + 112, 29, ink.black, p[2] - 30);
  p = facePanel(REG.back, -0.66, 0.26, 0.38, 0.26, 0.98);
  umbrella(p[0] + p[2] / 2, p[1] + 60, 62, ink.black);
  text("KEEP DRY", p[0] + p[2] / 2, p[1] + 122, 36, ink.black);
  facePanel(REG.back, 0.34, 0.55, 0.36, 0.18, 1.07);
  p = P(REG.back, 0.02, 0.33); tape(p[0], p[1], 0.36 * S, 28);

  // ends
  facePanel(REG.left, -0.38, 0.47, 0.44, 0.11, 1.08);
  facePanel(REG.left, 0.02, 0.17, 0.4, 0.09, 0.96);
  facePanel(REG.right, -0.32, 0.27, 0.45, 0.09, 1.05);

  // Where the wires bite in: a soft shaded crease and a little rust bled from them.
  function bite(reg, a, y0, y1, k) {
    const [px] = P(reg, a, 0), top = P(reg, a, y1)[1], bot = P(reg, a, y0)[1];
    const gr = g.createLinearGradient(px - 26, 0, px + 26, 0);
    gr.addColorStop(0, "rgba(40,30,20,0)"); gr.addColorStop(0.5, `rgba(40,30,20,${0.55 * k})`);
    gr.addColorStop(0.72, `rgba(225,200,165,${0.16 * k})`); gr.addColorStop(1, "rgba(225,200,165,0)");
    g.fillStyle = gr; g.fillRect(px - 26, top, 52, bot - top);
    for (let i = 0; i < 170; i++) {
      const low = R() < 0.55;
      const yy = low ? y0 + Math.pow(R(), 1.6) * 0.3 : y1 - Math.pow(R(), 1.5) * 0.38;
      const [qx, qy] = P(reg, a + rand(-0.014, 0.014) + (R() - 0.5) * (R() * 0.03), yy);
      g.fillStyle = `rgba(92,54,32,${rand(0.05, 0.16) * k})`;
      g.beginPath(); g.ellipse(qx, qy, rand(2, 7), rand(5, 17), 0, 0, 7); g.fill();
    }
  }
  for (const x of [-0.6, -0.3, 0, 0.3]) { bite(REG.front, x, 0, 1.0, 1); bite(REG.back, -x, 0, 1.0, 1); }
  bite(REG.front, 0.56, 0.0, 0.9, 0.55); bite(REG.back, -0.56, 0.0, 0.9, 0.55);

  /* top: overlapping soggy faces of boxes */
  {
    const reg = REG.top, W = (reg.a1 - reg.a0) * S, H = (reg.b1 - reg.b0) * S;
    g.save(); g.beginPath(); g.rect(reg.X, reg.Y, W, H); g.clip();
    g.fillStyle = col(0.95); g.fillRect(reg.X, reg.Y, W, H);
    for (let i = 0; i < 17; i++) {
      const w = rand(0.25, 0.6) * S, h = rand(0.18, 0.42) * S;
      g.save(); g.translate(reg.X + rand(0, W), reg.Y + rand(0, H)); g.rotate(rand(-0.16, 0.16));
      panel(-w / 2, -h / 2, w, h, rand(0.86, 1.08), rand(-3, 3));
      if (R() < 0.3) tape(-w / 2, rand(-8, 8), w, 28);
      if (R() < 0.35) flutes(-w / 2, h / 2 - 3, w);
      g.restore();
    }
    for (const x of [-0.6, -0.3, 0, 0.3]) bite(reg, x, -0.6 + 0.0, 0.6, 0);
    for (const x of [-0.6, -0.3, 0, 0.3]) {
      const px = reg.X + (x - reg.a0) * S;
      const gr = g.createLinearGradient(px - 30, 0, px + 30, 0);
      gr.addColorStop(0, "rgba(20,14,8,0)"); gr.addColorStop(0.5, "rgba(20,14,8,0.65)"); gr.addColorStop(1, "rgba(20,14,8,0)");
      g.fillStyle = gr; g.fillRect(px - 30, reg.Y, 60, H);
    }
    g.restore();
  }

  /* under side: plain layers */
  g.fillStyle = col(0.78); g.fillRect(680, 1750, 340, 290);
  for (let i = 0; i < 40; i++) streak(680 + rand(0, 250), 1750 + rand(0, 290), rand(40, 140), rand(3, 7), col(0.45, 0.5));

  /* flap tiles */
  function tile(name, tone) {
    const [x, y, w, h] = TILE[name];
    g.fillStyle = col(tone); g.fillRect(x, y, w, h);
    return [x, y, w, h];
  }
  function fold(x, y, w, h) { // creases and a torn lower edge
    streak(x, y + 14, w, 8, col(0.55, 0.5)); streak(x + 4, y + 23, w - 8, 4, col(1.25, 0.5));
    flutes(x + rand(0, 40), y + h - 10, w * rand(0.55, 0.8));
    streak(x + 7, y, h * 0.01 + 1, 2, col(0.6, 0.5));
  }
  let t = tile("printA", 1.08);
  text("BRAMBLE", t[0] + 165, t[1] + 92, 70, ink.red, 290); text("& SONS", t[0] + 165, t[1] + 152, 44, ink.red);
  streak(t[0] + 40, t[1] + 190, 250, 9, ink.red); text("ORCHARD PRODUCE", t[0] + 165, t[1] + 222, 27, ink.black, 280);
  fold(...t);
  t = tile("printB", 1.02);
  umbrella(t[0] + 92, t[1] + 112, 80, ink.black); arrowsUp(t[0] + 232, t[1] + 122, 82, ink.black);
  text("HANDLE WITH CARE", t[0] + 165, t[1] + 218, 33, ink.black, 290);
  fold(...t);
  t = tile("printC", 1.0);
  text("No. 7", t[0] + 165, t[1] + 95, 82, ink.blue); text("LANTERN SOAP", t[0] + 165, t[1] + 176, 42, ink.blue, 290);
  fold(...t);
  fold(...tile("plain", 1.04));
  t = tile("wet", 0.9); fold(...t); tape(t[0] + 130, t[1], 34, t[3]);

  /* wire */
  {
    const [x, y, w, h] = TILE.rust;
    g.fillStyle = "rgb(84,62,49)"; g.fillRect(x, y, w, h);
    for (let i = 0; i < 420; i++) {
      const c = R() < 0.45 ? "rgba(118,76,48,0.35)" : R() < 0.6 ? "rgba(46,32,26,0.35)" : "rgba(130,118,104,0.3)";
      g.fillStyle = c; g.beginPath(); g.ellipse(x + rand(4, w - 4), y + rand(4, h - 4), rand(2, 9), rand(2, 5), 0, 0, 7); g.fill();
    }
  }

  /* ageing and grain, pixel by pixel */
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  const mix = (i, c, k) => { d[i] += (c[0] - d[i]) * k; d[i + 1] += (c[1] - d[i + 1]) * k; d[i + 2] += (c[2] - d[i + 2]) * k; };
  const mul = (i, r, gg, b, k) => { d[i] *= 1 + (r - 1) * k; d[i + 1] *= 1 + (gg - 1) * k; d[i + 2] *= 1 + (b - 1) * k; };
  const topFront = (x) => x < -0.6 ? LTOP.f : x > 0.42 ? lerpTable([0.42, 0.60, 0.84], [0.965, 0.970, 0.80], x) : lerpTable(COLS, TOPF, x);
  const topBack = (x) => x < -0.6 ? LTOP.b : x > 0.42 ? topFront(x) : lerpTable(COLS, TOPB, x);
  // Damp up from the ground and rot down from the top, on an upright face.
  function weather(i, u, y, top, seed) {
    const edge = 0.10 + 0.17 * fbm(u * 4.2 + seed, seed) + 0.05 * (fbm(u * 17, y * 17 + seed) - 0.5);
    const damp = 1 - smooth(edge - 0.018, edge + 0.03, y);
    mul(i, 0.54, 0.53, 0.52, damp);
    mul(i, 0.76, 0.75, 0.72, (1 - smooth(0.01, 0.09, y)) * 0.9);
    // tide mark just above the damp
    mul(i, 0.82, 0.77, 0.68, Math.max(0, 1 - Math.abs(y - edge - 0.035) / 0.028) * vnoise(u * 9, seed + 2));
    const depth = 0.075 + 0.2 * fbm(u * 3.3 + seed * 3, 7) + 0.07 * (fbm(u * 15, y * 15) - 0.5);
    const run = smooth(0.52, 0.9, fbm(u * 13 + seed, y * 2.2)) * 0.09;
    const rot = smooth(-0.07, 0.07, y - (top - depth - run));
    mul(i, 0.5, 0.46, 0.4, rot);
    mix(i, [46, 40, 29], rot * smooth(0.35, 0.75, fbm(u * 8 + 5, y * 14 + seed)) * 0.6);
    mix(i, [68, 68, 47], rot * smooth(0.55, 0.82, fbm(u * 21 + seed, y * 21)) * 0.35);
    mul(i, 0.62, 0.6, 0.56, smooth(-0.045, 0.0, y - top) * 0.8);
  }
  const each = (x0, y0, w, h, fn) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) fn((y * TEX + x) * 4, x - x0, y - y0); };
  const side = (reg, fn) => {
    const w = Math.floor((reg.a1 - reg.a0) * S), h = Math.floor((reg.b1 - reg.b0) * S);
    each(reg.X, reg.Y, w, h, (i, px, py) => fn(i, reg.a0 + px / S, reg.b0 + (h - py) / S));
  };
  side(REG.front, (i, a, y) => weather(i, a, y, topFront(a), 1));
  side(REG.back, (i, a, y) => weather(i, a, y, topBack(-a), 9));
  side(REG.left, (i, a, y) => weather(i, a, y, a > 0 ? LTOP.f : LTOP.b, 17));
  side(REG.right, (i, a, y) => weather(i, a, y, 0.9, 23));
  side(REG.top, (i, x, z) => {
    const wet = fbm(x * 3.1 + 4, z * 3.1);
    mul(i, 0.66, 0.62, 0.55, 0.45 + 0.55 * smooth(0.34, 0.6, wet));
    // rot heaviest round the rim, thinning to one drier patch
    const rim = smooth(0.3, 0.58, Math.abs(z) + (fbm(x * 6, z * 6) - 0.5) * 0.45) * 0.65 + smooth(0.46, 0.66, wet) * 0.75;
    mix(i, [42, 37, 27], Math.min(1, rim) * (0.3 + 0.6 * fbm(x * 9 + 1, z * 9 + 9)));
    mix(i, [76, 76, 54], smooth(0.6, 0.85, fbm(x * 19, z * 19 + 3)) * Math.min(1, rim) * 0.45);
  });
  side({ ...REG.under, X: 680, Y: 1750, a0: 0, a1: 340 / S, b0: 0, b1: 290 / S }, (i, a, b) => mul(i, 0.8, 0.79, 0.76, fbm(a * 9, b * 9)));
  {
    const [x, y, w, h] = TILE.wet;
    each(x, y, w, h, (i, px, py) => {
      const n = fbm(px / 70, py / 70);
      mul(i, 0.6, 0.55, 0.48, 0.55 + 0.45 * smooth(0.35, 0.65, n));
      mix(i, [44, 38, 28], smooth(0.3, 0.8, fbm(px / 85 + 8, py / 85)) * 0.6);
    });
    for (const [nm, amt] of [["printA", 1], ["printB", 1], ["printC", 1], ["plain", 1]]) {
      const [tx, ty, tw, th] = TILE[nm];
      each(tx, ty, tw, th, (i, px, py) => {
        const n = smooth(0.0, 1.0, (py / th - 0.55) * 1.6 + (fbm(px / 50, py / 50) - 0.5) * 1.4);
        mul(i, 0.66, 0.62, 0.56, n * amt);
      });
    }
  }
  // fine grain and slow unevenness everywhere
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const i = (y * TEX + x) * 4;
    const k = 1 + (vnoise(x / 1.8, y / 1.8) - 0.5) * 0.11 + (vnoise(x / 9, y / 3) - 0.5) * 0.05 + (fbm(x / 130, y / 130) - 0.5) * 0.14;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(img, 0, 0);
  return cv;
}

/* ---------------- geometry ---------------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvPx = (px, py) => [px / TEX, 1 - py / TEX];
function project(name) {
  const r = REG[name], s = r.s || S;
  const at = (a, b) => uvPx(r.X + (a - r.a0) * s, r.Y + (r.b1 - r.b0) * s - (b - r.b0) * s);
  return {
    front: (p) => at(p.x, p.y), back: (p) => at(-p.x, p.y),
    left: (p) => at(p.z, p.y), right: (p) => at(-p.z, p.y),
    top: (p) => at(p.x, -p.z), under: (p) => at(p.x, p.z),
  }[name];
}

// One mesh, built from patches: smooth inside a patch, hard between patches.
class Builder {
  constructor() { this.pos = []; this.nor = []; this.uv = []; }
  patch(uvf, fn) {
    const tris = [];
    const tri = (a, b, c, hint, uvs) => {
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      if (n.length() < 1e-7) return;
      let pts = [a, b, c], u = uvs || pts.map(uvf);
      if (n.dot(hint) < 0) { pts = [a, c, b]; u = [u[0], u[2], u[1]]; n.negate(); }
      tris.push({ pts, u, n });
    };
    const quad = (a, b, c, d, hint, uvs) => {
      tri(a, b, c, hint, uvs && [uvs[0], uvs[1], uvs[2]]);
      tri(a, c, d, hint, uvs && [uvs[0], uvs[2], uvs[3]]);
    };
    fn(tri, quad);
    const key = (p) => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
    const sum = new Map();
    for (const t of tris) for (const p of t.pts) {
      const k = key(p); if (!sum.has(k)) sum.set(k, V(0, 0, 0)); sum.get(k).add(t.n);
    }
    for (const t of tris) t.pts.forEach((p, i) => {
      const n = sum.get(key(p)).clone().normalize();
      this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(...t.u[i]);
    });
  }
  mesh(material, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

const UP = V(0, 1, 0), DOWN = V(0, -1, 0), FRONT = V(0, 0, 1), BACK = V(0, 0, -1), LEFT = V(-1, 0, 0), RIGHT = V(1, 0, 0);

function body(mat) {
  const B = new Builder();
  const n = COLS.length;
  // front and back faces, bulging between the wires
  for (const s of [1, -1]) {
    const top = s > 0 ? TOPF : TOPB;
    const rows = COLS.map((x, i) => [
      V(x, 0, s * ZLOW[i]),
      V(x, 0.45, s * ZMID[i]),
      V(x, top[i], s * (s > 0 ? ZTF[i] : ZLOW[i])),
    ]);
    B.patch(project(s > 0 ? "front" : "back"), (tri, quad) => {
      const h = s > 0 ? FRONT : BACK;
      for (let i = 0; i < n - 1; i++) {
        if (i === n - 2) { // last cell meets the fan, which needs no middle point
          tri(rows[i][0], rows[i + 1][0], rows[i + 1][2], h); tri(rows[i][0], rows[i + 1][2], rows[i][2], h);
          continue;
        }
        const wire = i % 2 === 0 ? i : i + 1, mid = i % 2 === 0 ? i + 1 : i;
        const [a0, , a2] = rows[wire], [b0, b1, b2] = rows[mid];
        tri(a0, b0, b1, h); tri(a0, b1, a2, h); tri(a2, b1, b2, h);
      }
    });
  }
  // slumped top
  const topRow = COLS.map((x, i) => [V(x, TOPF[i], ZTF[i]), V(x, TOPM[i], 0), V(x, TOPB[i], -ZLOW[i])]);
  const lt = [V(LXF[6], LTOP.f, LZF[6]), V((LXF[6] + LXB[6]) / 2 - 0.012, LTOP.m, 0), V(LXB[6], LTOP.b, -LZB[6])];
  B.patch(project("top"), (tri, quad) => {
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < 2; j++)
      quad(topRow[i][j], topRow[i + 1][j], topRow[i + 1][j + 1], topRow[i][j + 1], UP);
    for (let j = 0; j < 2; j++) quad(lt[j], topRow[0][j], topRow[0][j + 1], lt[j + 1], UP);
  });
  // the face it rests on
  B.patch(project("under"), (tri, quad) => {
    for (let i = 0; i < n - 1; i++)
      quad(V(COLS[i], 0, ZLOW[i]), V(COLS[i + 1], 0, ZLOW[i + 1]), V(COLS[i + 1], 0, -ZLOW[i + 1]), V(COLS[i], 0, -ZLOW[i]), DOWN);
    quad(V(LXF[0], 0, LZF[0]), V(COLS[0], 0, ZLOW[0]), V(COLS[0], 0, -ZLOW[0]), V(LXB[0], 0, -LZB[0]), DOWN);
  });

  // stepped left end
  const K = LXF.length;
  const yTop = (k, s) => k + 1 < K ? LY[k + 1] : (s > 0 ? LTOP.f : LTOP.b);
  for (const s of [1, -1]) {
    const xs = s > 0 ? LXF : LXB, zs = s > 0 ? LZF : LZB, i0 = 0;
    const pts = [V(COLS[i0], 0, s * ZLOW[0])];
    for (let k = 0; k < K; k++) {
      pts.push(V(xs[k], LY[k], s * zs[k]));
      pts.push(V(xs[k], yTop(k, s), s * zs[k]));
    }
    pts.push(V(COLS[0], s > 0 ? TOPF[0] : TOPB[0], s * ZLOW[0]));
    const faces = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p.x, p.y)), []);
    B.patch(project(s > 0 ? "front" : "back"), (tri) => {
      for (const f of faces) tri(pts[f[0]], pts[f[1]], pts[f[2]], s > 0 ? FRONT : BACK);
    });
  }
  for (let k = 0; k < K; k++) {
    B.patch(project("left"), (tri, quad) => {
      const a = V(LXF[k], LY[k], LZF[k]), b = V(LXB[k], LY[k], -LZB[k]), c = V(LXB[k], yTop(k, -1), -LZB[k]), d = V(LXF[k], yTop(k, 1), LZF[k]);
      if (k + 1 < K) quad(a, b, c, d, LEFT);
      else { tri(a, b, lt[1], LEFT); tri(a, lt[1], d, LEFT); tri(b, c, lt[1], LEFT); }
    });
    if (k + 1 < K) {
      const up = LXF[k] < LXF[k + 1];
      B.patch(project(up ? "top" : "under"), (tri, quad) => {
        const y = LY[k + 1];
        quad(V(LXF[k], y, LZF[k]), V(LXF[k + 1], y, LZF[k + 1]), V(LXB[k + 1], y, -LZB[k + 1]), V(LXB[k], y, -LZB[k]), up ? UP : DOWN);
      });
    }
  }

  // the right end, fanning open
  SLABS.forEach((sl, k) => {
    const last = k === SLABS.length - 1;
    const sec = (s) => {
      const zr = s * ZR, zt = s * (s > 0 ? sl.zf : sl.zb), zm = (zr + zt) / 2 + s * 0.012;
      const xm = sl.m[0], xt = s > 0 ? sl.t[0] : sl.tb;
      return {
        rb: V(XR, sl.r[0], zr), rt: V(XR, last ? (s > 0 ? TOPF[7] : TOPB[7]) : sl.r[1], zr),
        mb: V(xm, sl.m[1], zm), mt: V(xm, sl.m[2], zm),
        tb: V(xt, sl.t[1], zt), tt: V(xt - (k ? 0.012 : 0.03), sl.t[2], zt),
      };
    };
    const F = sec(1), R = sec(-1);
    for (const [q, s] of [[F, 1], [R, -1]]) {
      B.patch(project(s > 0 ? "front" : "back"), (tri, quad) => {
        quad(q.rb, q.mb, q.mt, q.rt, s > 0 ? FRONT : BACK);
        quad(q.mb, q.tb, q.tt, q.mt, s > 0 ? FRONT : BACK);
      });
    }
    B.patch(project("top"), (tri, quad) => {
      if (last) {
        const c = V(XR, TOPM[7], 0);
        tri(F.rt, F.mt, c, UP); tri(c, F.mt, R.mt, UP); tri(c, R.mt, R.rt, UP);
      } else quad(F.rt, F.mt, R.mt, R.rt, UP);
      quad(F.mt, F.tt, R.tt, R.mt, UP);
    });
    B.patch(project("under"), (tri, quad) => {
      quad(F.rb, F.mb, R.mb, R.rb, DOWN);
      quad(F.mb, F.tb, R.tb, R.mb, DOWN);
    });
    B.patch(project("right"), (tri, quad) => quad(F.tb, R.tb, R.tt, F.tt, RIGHT));
  });
  return B.mesh(mat, "bale");
}

const rustUV = (u, v) => { const [x, y, w, h] = TILE.rust; return uvPx(x + 3 + u * (w - 6), y + 3 + v * (h - 6)); };

// Intact wires: a two-faced ridge lying in its crease, no hidden underside.
function straps(mat) {
  const B = new Builder();
  const W = 0.012, H = 0.014, SINK = 0.003;
  for (const c of [0, 2, 4, 6]) {
    const x = COLS[c];
    const path = [
      [V(x, 0, ZLOW[c]), V(0, 0, 1)],
      [V(x, TOPF[c], ZTF[c]), V(0, 0.71, 0.71)],
      [V(x, TOPM[c], 0), V(0, 1, 0)],
      [V(x, TOPB[c], -ZLOW[c]), V(0, 0.71, -0.71)],
      [V(x, 0, -ZLOW[c]), V(0, 0, -1)],
    ];
    const ring = path.map(([p, n]) => {
      const off = (dx, dn) => { const q = p.clone().addScaledVector(n, dn); q.x += dx; q.y = Math.max(0, q.y); return q; };
      return [off(-W, -SINK), off(0, H), off(W, -SINK)];
    });
    B.patch(null, (tri, quad) => {
      for (let i = 0; i < path.length - 1; i++) {
        const n = path[i][1].clone().add(path[i + 1][1]).normalize();
        for (const [e, sx] of [[0, -1], [1, 1]]) {
          const u0 = i / 4, u1 = (i + 1) / 4, v0 = e * 0.5, v1 = v0 + 0.5;
          quad(ring[i][e], ring[i + 1][e], ring[i + 1][e + 1], ring[i][e + 1], n.clone().add(V(sx * 0.8, 0, 0)),
            [rustUV(u0, v0), rustUV(u1, v0), rustUV(u1, v1), rustUV(u0, v1)]);
        }
      }
    });
  }
  return B.mesh(mat, "straps");
}

// The fifth wire, snapped: two loose ends sprung out from the fan.
function tube(B, pts, r) {
  let side = V(1, 0, 0);
  const rings = pts.map((p, i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    side.addScaledVector(t, -side.dot(t)).normalize();
    const b = t.clone().cross(side);
    return [0, 1, 2].map((k) => {
      const a = k / 3 * Math.PI * 2 + Math.PI / 2;
      return p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r);
    });
  });
  B.patch(null, (tri, quad) => {
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 3; k++) {
      const k2 = (k + 1) % 3;
      const hint = rings[i][k].clone().add(rings[i][k2]).multiplyScalar(0.5).sub(pts[i]);
      const u0 = i / pts.length, u1 = (i + 1) / pts.length;
      quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2], hint,
        [rustUV(u0, k / 3), rustUV(u1, k / 3), rustUV(u1, (k + 1) / 3), rustUV(u0, (k + 1) / 3)]);
    }
  });
  const end = rings[rings.length - 1], dir = pts[pts.length - 1].clone().sub(pts[pts.length - 2]);
  B.patch(null, (tri) => tri(end[0], end[1], end[2], dir, [rustUV(0, 0), rustUV(0.05, 0), rustUV(0, 0.3)]));
}
function snapped(mat) {
  const B = new Builder();
  const r = 0.0085;
  // front end: up the lowest layer, then sprung forward and down to the ground
  tube(B, [V(0.545, 0.006, 0.590), V(0.555, 0.250, 0.594), V(0.605, 0.405, 0.610), V(0.725, 0.505, 0.630), V(0.875, 0.485, 0.635)], r);
  // back end: still up the back, over the top, then whipped up into the air
  tube(B, [V(0.55, 0.006, -0.578), V(0.56, 0.975, -0.565), V(0.57, 0.985, -0.06),
    V(0.71, 1.075, 0.02), V(0.85, 1.045, 0.14), V(0.885, 0.880, 0.24)], r);
  return B.mesh(mat, "snapped_strap");
}

function flaps(mat) {
  const B = new Builder();
  // rows from the fixed edge to the loose tip: [left point, right point]
  const flap = (tileName, rows) => {
    const [x, y, w, h] = TILE[tileName];
    const len = [0];
    for (let i = 1; i < rows.length; i++) len.push(len[i - 1] + rows[i][0].distanceTo(rows[i - 1][0]));
    const uv = rows.map((_, i) => {
      const py = y + 3 + (h - 6) * len[i] / len[len.length - 1];
      return [uvPx(x + 3, py), uvPx(x + w - 3, py)];
    });
    const nrm = rows[1][1].clone().sub(rows[1][0]).cross(rows[0][0].clone().sub(rows[1][0])).normalize();
    B.patch(null, (tri, quad) => {
      for (let i = 0; i < rows.length - 1; i++)
        quad(rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0], nrm, [uv[i][0], uv[i][1], uv[i + 1][1], uv[i + 1][0]]);
    });
  };
  // printed flap peeling off the front
  flap("printA", [
    [V(0.020, 0.820, 0.545), V(0.335, 0.792, 0.548)],
    [V(0.010, 0.690, 0.614), V(0.335, 0.655, 0.590)],
    [V(0.025, 0.525, 0.625), V(0.320, 0.540, 0.592)],
  ]);
  // soaked flap curling over the front lip
  flap("wet", [
    [V(-0.470, 0.972, 0.42), V(-0.165, 0.884, 0.43)],
    [V(-0.480, 1.000, 0.575), V(-0.155, 0.904, 0.598)],
    [V(-0.485, 0.865, 0.615), V(-0.170, 0.825, 0.622)],
    [V(-0.460, 0.770, 0.580), V(-0.205, 0.760, 0.622)],
  ]);
  // another curling up at the back of the top
  flap("wet", [
    [V(-0.04, 0.938, -0.34), V(0.28, 0.958, -0.36)],
    [V(-0.05, 0.965, -0.53), V(0.29, 0.985, -0.55)],
    [V(-0.03, 1.040, -0.60), V(0.26, 0.915, -0.615)],
  ]);
  // sodden sheet curling up off the top of the stepped end
  flap("wet", [
    [V(-0.52, 0.935, 0.34), V(-0.54, 0.925, -0.02)],
    [V(-0.69, 0.935, 0.36), V(-0.69, 0.920, -0.03)],
    [V(-0.760, 1.035, 0.37), V(-0.745, 0.940, -0.02)],
  ]);
  // and the tip of the top fanned layer lifting
  flap("wet", [
    [V(0.66, 0.925, 0.50), V(0.66, 0.925, 0.14)],
    [V(0.795, 0.835, 0.52), V(0.795, 0.832, 0.12)],
    [V(0.875, 0.905, 0.54), V(0.860, 0.835, 0.13)],
  ]);
  // hanging off the stepped end
  flap("printC", [
    [V(-0.700, 0.742, 0.06), V(-0.702, 0.742, 0.40)],
    [V(-0.760, 0.700, 0.05), V(-0.757, 0.715, 0.41)],
    [V(-0.770, 0.490, 0.07), V(-0.762, 0.545, 0.39)],
  ]);
  // on the back
  flap("printB", [
    [V(-0.305, 0.630, -0.552), V(-0.580, 0.655, -0.540)],
    [V(-0.295, 0.505, -0.598), V(-0.580, 0.515, -0.580)],
    [V(-0.315, 0.350, -0.600), V(-0.560, 0.375, -0.585)],
  ]);
  // drooping from the fanned end
  flap("plain", [
    [V(0.818, 0.320, 0.42), V(0.795, 0.320, 0.10)],
    [V(0.862, 0.265, 0.45), V(0.848, 0.280, 0.08)],
    [V(0.872, 0.120, 0.44), V(0.864, 0.175, 0.11)],
  ]);
  // a box slid out from under the front, lying on the ground
  flap("plain", [
    [V(-0.245, 0.034, 0.53), V(0.175, 0.034, 0.53)],
    [V(-0.190, 0.000, 0.632), V(0.160, 0.000, 0.610)],
  ]);
  return B.mesh(mat, "flaps");
}

export default function make() {
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const board = new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0 });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  const wire = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0.3 });
  const group = new THREE.Group();
  group.name = "cardboard_bale";
  group.add(body(board), straps(wire), snapped(wire), flaps(sheet));
  for (const m of group.children) m.geometry.translate(-0.045, 0, -0.008).scale(0.99, 1, 0.965); // origin under the middle, true size
  return group;
}
