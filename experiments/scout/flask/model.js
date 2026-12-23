// A 500 ml Erlenmeyer flask, years on a bench under a leaking roof.
// Built in millimetres, scaled to metres at the end. Front is +Z.
import * as THREE from "three";

const DEG = Math.PI / 180;
const SIDES = 18;
// Column angles: a face sits square to the front, the texture seam at the back.
const COL = Array.from({ length: SIDES + 1 }, (_, i) => (-170 + i * 20) * DEG);

// One line from base to lip: [radius, height].
const P = [
  [46.0, 0.0],   // 0 base edge
  [51.3, 2.6],   // 1 heel
  [52.5, 8.0],   // 2 foot of the cone
  [22.5, 113.0], // 3 head of the cone
  [18.6, 123.0], // 4 soft curve
  [17.5, 134.0], // 5 neck
  [17.5, 169.0], // 6 under the lip
  [21.4, 173.6], // 7 lip roll
  [20.3, 180.0], // 8 lip crown
  [15.3, 179.0], // 9 inner edge: the wall's thickness
];
// The chip: column angle (deg) -> new [radius, height] for the lip rings.
const CHIP = {
  10: { 8: [20.3, 177.0], 9: [15.4, 177.6], swing: 2 },
  30: { 7: [19.2, 170.2], 8: [18.7, 171.0], 9: [15.9, 170.3], swing: -7 },
  50: { 7: [21.3, 172.6], 8: [20.2, 173.0], 9: [15.4, 173.8], swing: -6 },
};
// Outward normal of the profile at each ring, as [radial, up].
const NRM = P.map((_, i) => {
  let nr = 0, ny = 0;
  for (const [a, b] of [[i - 1, i], [i, i + 1]]) {
    if (a < 0 || b >= P.length) continue;
    const dr = P[b][0] - P[a][0], dy = P[b][1] - P[a][1];
    const l = Math.hypot(dr, dy);
    nr += dy / l; ny -= dr / l;
  }
  const l = Math.hypot(nr, ny);
  return [nr / l, ny / l];
});

// The cone, unrolled flat so nothing on it is stretched.
const SLANT = Math.hypot(P[2][0] - P[3][0], P[3][1] - P[2][1]);
const SINA = (P[2][0] - P[3][0]) / SLANT;
const R1 = P[2][0] / SINA, R0 = P[3][0] / SINA;
const rhoAt = (y) => R1 - (y - P[2][1]) * SLANT / (P[3][1] - P[2][1]);
const coneR = (y) => P[2][0] + (y - P[2][1]) * (P[3][0] - P[2][0]) / (P[3][1] - P[2][1]);

const WALL = { k: 508 / (2 * R1 * Math.sin(Math.PI * SINA)), x: 256, y: 0, mid: 10 * DEG };
WALL.y = 2 - WALL.k * R0 * Math.cos(Math.PI * SINA);
const PRINT = { k: 2, x: 458, y: 0, mid: 0, lo: 20, hi: 105 };
PRINT.y = 253 - PRINT.k * rhoAt(PRINT.hi) * Math.cos(30 * DEG * SINA);

const unroll = (S, th, y) => {
  const ph = (th - S.mid) * SINA, rho = rhoAt(y) * S.k;
  return [S.x + rho * Math.sin(ph), S.y + rho * Math.cos(ph)];
};

// Atlas regions below the cone.
const NECK = { x: 0, w: 400, top: 252, k: 2 };
const HEEL = { x: 0, w: 400, top: 404, k: 2.3 };
const BASE = { x: 39, y: 473, r: 36 };
const CAP = { x: 119, y: 473, r: 36 };
const CRUST = { x: 164, w: 346, top: 439, h: 70 };

const arc = (from, to) => {
  const s = [0];
  for (let i = from + 1; i <= to; i++) s.push(s[s.length - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return s;
};
const NECK_S = arc(3, 9), HEEL_S = arc(0, 2);

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const c = (a, b, d) => hash(xi + a, yi + b, zi + d);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.14;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- what lies on the glass ----------
// Where the liquid stood longest: one tide line, just above the crust.
const TIDE = 32;
// Fainter marks higher up, only part of the way round: [height, strength, mid angle (deg), half span (rad)].
const OLD_TIDES = [[49, 0.85, -8, 1.3], [50, 0.6, 150, 0.8], [77, 0.55, 55, 0.95]];
// Thin runs down from the tide line: angle (deg), length, width (mm), strength.
const RUNS = [[-39, 21, 1.6, 1.0], [-11, 13, 1.2, 0.85], [24, 17, 1.7, 1.0], [79, 22, 1.4, 0.9], [133, 15, 1.7, 0.9], [-118, 21, 1.4, 0.9]];
// Glints: angle (deg), bottom, top, width (mm), strength.
const GLINTS = [[-48, 14, 108, 3.2, 0.62], [-37, 30, 82, 0.9, 0.5], [66, 20, 92, 2.0, 0.42], [-34, 134, 167, 1.8, 0.6], [150, 25, 95, 3.0, 0.35]];

function glass(th, r, y, up) {
  const x3 = r * Math.sin(th), z3 = r * Math.cos(th);
  const n = (s, o = 0) => fbm(x3 / s + o, y / s + o, z3 / s + o);
  let c = [172, 189, 181], a = 0.14;
  const over = (col, t) => {
    t = clamp(t);
    c = c.map((v, i) => lerp(v, col[i], t));
    a = a + (0.95 - a) * t * 0.62;
  };
  // Thick glass at heel and lip: darker, more solid, grey-green.
  const thick = 0.92 * Math.max(1 - smooth(4, 13, y), smooth(167.5, 172, y));
  c = c.map((v, i) => lerp(v, [104, 128, 114][i], thick));
  a = lerp(a, 0.47, thick);
  const clean = 1 - 0.85 * smooth(166, 172, y);

  // Cloud in soft uneven patches.
  const cloud = smooth(0.47, 0.76, n(24, 3));
  over([201, 204, 193], cloud * 0.34 * clean);

  // Dust: a soft haze on what faces up, heaviest on the shoulder, with wiped streaks.
  const wipe = Math.exp(-Math.pow((y - 62 - wrap(th + 0.35) * 34) / 7, 2)) * Math.exp(-Math.pow(wrap(th + 0.35) / 0.75, 2));
  let dust = (0.2 + 0.55 * smooth(55, 120, y) * (1 - smooth(128, 140, y)) + 0.35 * up) * (0.35 + 1.15 * smooth(0.3, 0.75, n(10, 11)));
  dust *= 0.8 + 0.4 * noise(x3 / 2.5, y / 14, z3 / 2.5);
  dust *= 1 - 0.85 * wipe;
  over([163, 149, 122], dust * 0.42 * clean);

  // The tide line: a sharp ragged top, dark under it, then an amber wash fading down to the crust.
  const edge = TIDE + 1.6 * Math.cos(th - 0.4) + (n(15, 30) - 0.5) * 4 + (n(4.5, 60) - 0.5) * 2.8 + (n(1.8, 61) - 0.5) * 1.6;
  const d = edge - y; // positive below the line
  if (d > -2) {
    const wet = smooth(-0.6, 0.6, d);
    const wash = wet * Math.exp(-Math.max(d - 2, 0) / 14) * (0.6 + 0.8 * smooth(0.3, 0.72, n(7, 80)));
    over([166, 98, 20], wash * 0.7);
    over([176, 126, 52], wet * (0.12 + 0.12 * n(11, 81)));
    const wide = 2.0 + 3.0 * smooth(0.28, 0.72, n(10, 40));
    const line = wet * Math.exp(-Math.pow(Math.max(d - 1, 0) / wide, 2));
    over([92, 46, 8], line * (0.72 + 0.5 * n(5, 41)));
    for (const [deg, len, w, st] of RUNS) {
      const t = d / len;
      if (t < 0 || t > 1) continue;
      const dx = wrap(th - deg * DEG) * r + (noise(y / 6, deg, 0) - 0.5) * 2.4;
      const run = Math.exp(-Math.pow(dx / (w * (1 - 0.45 * t)), 2)) * (1 - t * t * t);
      over([86, 42, 6], run * st);
    }
  }
  // Older, fainter lines: broken, and missing for long stretches.
  for (let i = 0; i < OLD_TIDES.length; i++) {
    const [h, st, deg, span] = OLD_TIDES[i];
    const at = h + 2.2 * Math.sin(th + i * 2) + (n(13, 130 + i * 7) - 0.5) * 5 + (n(3, 140 + i) - 0.5) * 1.6;
    const below = at - y;
    if (below < -2 || below > 8) continue;
    const arcMask = 1 - smooth(span * 0.4, span, Math.abs(wrap(th - deg * DEG)));
    const gaps = smooth(0.34, 0.62, n(7, 150 + i * 3));
    const line = Math.exp(-Math.pow(below / (below < 0 ? 0.6 : 2.4), 2));
    over([140, 86, 26], line * st * arcMask * gaps);
  }

  // The crust in the bottom: ragged top edge, climbing in places.
  const lip = 8 + 15 * Math.pow(n(17, 90), 2.2) + (n(3, 91) - 0.5) * 5;
  const crust = 1 - smooth(lip - 3.5, lip + 1.5, y);
  if (crust > 0 && y < 60) {
    const g = n(3.2, 100), h = n(1.4, 101);
    const col = [78, 42, 14].map((v, i) => lerp(v, [160, 102, 32][i], smooth(0.38, 0.62, g)));
    const t = crust * clamp(0.55 + 0.8 * (lip - y) / 14 + (h - 0.5) * 0.8);
    c = c.map((v, i) => lerp(v, col[i] * (0.85 + 0.3 * h), t));
    a = lerp(a, 0.86, t * (0.5 + 0.5 * smooth(3, 9, y)));
  }

  // Grime caught under the lip roll and where the neck turns.
  over([116, 100, 66], Math.exp(-Math.pow((y - 168.5) / 2.2, 2)) * smooth(0.35, 0.7, n(5, 110)) * 0.75);
  // One faint smear in the neck.
  over([150, 110, 56], Math.exp(-Math.pow((y - 147 - 9 * (n(14, 111) - 0.5)) / 5, 2)) * smooth(0.42, 0.72, n(7, 112))
    * (1 - smooth(0.4, 1.3, Math.abs(wrap(th + 0.25)))) * 0.34);

  // Fingerprints in the dust.
  for (const [deg, fy, rot] of [[-22, 100, 0.5], [-33, 92, 0.1], [118, 66, -0.6]]) {
    const dx = wrap(th - deg * DEG) * r, dy = y - fy;
    const u = dx * Math.cos(rot) + dy * Math.sin(rot), v = -dx * Math.sin(rot) + dy * Math.cos(rot);
    const d = Math.hypot(u / 6, v / 8.5);
    if (d > 1.15) continue;
    const ridge = smooth(-0.1, 0.7, Math.sin(Math.hypot(u, v * 0.75) * 3.4 + n(3, 120) * 3));
    over([214, 214, 202], (1 - smooth(0.4, 1.1, d)) * (0.1 + 0.1 * ridge) * (0.3 + 1.4 * n(4, 121)));
  }

  // Soft glints, fading out at both ends.
  for (const [deg, lo, hi, w, st] of GLINTS) {
    if (y < lo || y > hi) continue;
    const dx = wrap(th - deg * DEG) * r;
    const g = Math.exp(-Math.pow(dx / w, 2)) * Math.pow(Math.sin(Math.PI * (y - lo) / (hi - lo)), 0.8) * st;
    c = c.map((v, i) => lerp(v, [240, 248, 244][i], clamp(g * 1.35)));
    a = a + (0.9 - a) * g * 0.55;
  }
  return [c[0], c[1], c[2], a * 255];
}

// ---------- the atlas ----------
function paint() {
  const W = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = W;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(W, W);
  const put = (x, y, rgba) => {
    if (x < 0 || y < 0 || x >= W || y >= W) return;
    const i = (y * W + x) * 4;
    for (let k = 0; k < 4; k++) img.data[i + k] = clamp(rgba[k], 0, 255);
  };

  // Cone.
  for (let py = 0; py < 249; py++) for (let px = 0; px < W; px++) {
    const dx = (px + 0.5 - WALL.x) / WALL.k, dy = (py + 0.5 - WALL.y) / WALL.k;
    const rho = Math.hypot(dx, dy);
    if (rho < R0 - 2.5 || rho > R1 + 2.5) continue;
    const th = WALL.mid + Math.atan2(dx, dy) / SINA;
    if (Math.abs(th - WALL.mid) > Math.PI + 0.12) continue;
    const y = P[2][1] + (R1 - rho) * (P[3][1] - P[2][1]) / SLANT;
    put(px, py, glass(th, coneR(y), y, 0.15));
  }

  // Shoulder, neck and lip; then the heel.
  const strip = (R, from, S, lipEdge) => {
    const total = S[S.length - 1], h = Math.ceil(total * R.k);
    for (let py = -2; py < h + 2; py++) for (let px = 0; px < R.w; px++) {
      const s = clamp(total - (py + 0.5) / R.k, 0, total);
      let i = 0;
      while (i < S.length - 2 && s > S[i + 1]) i++;
      const t = (s - S[i]) / (S[i + 1] - S[i]);
      const r = lerp(P[from + i][0], P[from + i + 1][0], t), y = lerp(P[from + i][1], P[from + i + 1][1], t);
      const th = COL[0] + (px + 0.5) / R.w * Math.PI * 2;
      let col = glass(th, r, y, lerp(NRM[from + i][1], NRM[from + i + 1][1], t));
      if (lipEdge) {
        // The pale broken edge of the chip.
        const deg = th / DEG;
        const broken = smooth(-6, 4, deg) * (1 - smooth(54, 66, deg));
        const band = smooth(total - 6.2, total - 4.6, s);
        const edge = broken * band * (0.75 + 0.5 * noise(deg / 4, s, 0));
        if (edge > 0) col = col.map((v, k) => lerp(v, [208, 232, 217, 225][k], clamp(edge)));
      }
      put(R.x + px, R.top + py, col);
    }
  };
  strip(NECK, 3, NECK_S, true);
  strip(HEEL, 0, HEEL_S, false);

  // The base, seen through the glass: a dark thick ring round a stained floor.
  for (let py = -BASE.r - 2; py <= BASE.r + 2; py++) for (let px = -BASE.r - 2; px <= BASE.r + 2; px++) {
    const d = Math.hypot(px, py) / BASE.r;
    if (d > 1.06) continue;
    const g = fbm(px / 7, py / 7, 2);
    const rim = smooth(0.7, 0.95, d);
    const c = [lerp(132, 96, rim), lerp(108, 118, rim), lerp(66, 104, rim)].map((v) => v * (0.82 + 0.36 * g));
    put(BASE.x + px, BASE.y + py, [...c, 255 * lerp(0.4, 0.55, rim)]);
  }

  // The dried crust itself: opaque, cracked, amber where it is thin.
  const crustColour = (x, y, thin) => {
    const g = fbm(x / 9, y / 9, 4), h = fbm(x / 3, y / 3, 8), f = noise(x / 1.6, y / 1.6, 5);
    let c = [92, 52, 20];
    c = c.map((v, i) => lerp(v, [138, 88, 30][i], smooth(0.46, 0.68, g)));
    c = c.map((v, i) => lerp(v, [56, 33, 16][i], smooth(0.52, 0.34, g)));
    c = c.map((v, i) => lerp(v, [162, 112, 46][i], thin * smooth(0.4, 0.65, h)));
    c = c.map((v, i) => lerp(v, [156, 140, 106][i], smooth(0.6, 0.74, fbm(x / 13, y / 13, 15)) * 0.65));
    const crack = 1 - smooth(0.01, 0.04, Math.abs(fbm(x / 12, y / 12, 9) - 0.5));
    c = c.map((v) => v * (1 - 0.45 * crack) * (0.8 + 0.4 * f));
    return [...c, 255];
  };
  for (let py = -3; py < CRUST.h + 3; py++) for (let px = -2; px < CRUST.w + 2; px++)
    put(CRUST.x + px, CRUST.top + py, crustColour(px, py, 1 - smooth(0, 0.45, py / CRUST.h)));
  for (let py = -CAP.r - 2; py <= CAP.r + 2; py++) for (let px = -CAP.r - 2; px <= CAP.r + 2; px++)
    if (Math.hypot(px, py) <= CAP.r + 2.5) put(CAP.x + px, CAP.y + py, crustColour(px + 200, py + 40, 0));

  ctx.putImageData(img, 0, 0);

  // ---------- cracks ----------
  // Draw in millimetres on a flat patch of the cone or neck.
  const onCone = (deg, y, draw) => {
    const th = deg * DEG, ph = (th - WALL.mid) * SINA, [x, yy] = unroll(WALL, th, y);
    ctx.save();
    ctx.setTransform(WALL.k * Math.cos(ph), -WALL.k * Math.sin(ph), WALL.k * Math.sin(ph), WALL.k * Math.cos(ph), x, yy);
    draw();
    ctx.restore();
  };
  const fine = (pts, w) => {
    ctx.lineCap = "round"; ctx.lineJoin = "miter";
    for (const [dx, style, k] of [[0.55, "rgba(40,44,36,0.62)", 0.8], [0, "rgba(234,248,240,0.84)", 0.66]]) {
      ctx.strokeStyle = style;
      // Each leg thinner than the last, so the tips die away.
      for (let i = 1; i < pts.length; i++) {
        ctx.lineWidth = w * k * (1 - 0.55 * (i - 1) / pts.length);
        ctx.beginPath();
        ctx.moveTo(pts[i - 1][0] + dx, pts[i - 1][1] + dx * 0.6);
        ctx.lineTo(pts[i][0] + dx, pts[i][1] + dx * 0.6);
        ctx.stroke();
      }
    }
  };
  // A star crack low on the right: local y runs down the glass.
  onCone(52, 35, () => {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 3.6);
    g.addColorStop(0, "rgba(232,244,236,0.95)"); g.addColorStop(0.45, "rgba(232,244,236,0.55)"); g.addColorStop(1, "rgba(232,244,236,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 7); ctx.fill();
    fine([[0, 0], [4.5, -3.5], [6.5, -9], [10, -13], [11, -19]], 1.2);
    fine([[6.5, -9], [11, -9.5]], 0.6);
    fine([[0, 0], [-4, -3.5], [-10, -6], [-13, -11]], 1.15);
    fine([[0, 0], [5.5, 2.5], [9, 6.5], [14, 7]], 0.85);
    fine([[0, 0], [-6, 2.5], [-11, 2]], 0.8);
    fine([[0, 0], [-1.5, 5.5], [-4, 9], [-3.5, 13]], 0.75);
    fine([[0, 0], [1, -5], [-0.5, -8]], 0.65);
    fine([[4.5, -3.5], [1, -5], [-4, -3.5]], 0.45);
    fine([[5.5, 2.5], [2, 5], [-1.5, 5.5]], 0.45);
  });
  // A crack running down the neck from the chip.
  {
    const at = (deg, y) => [NECK.x + (deg * DEG - COL[0]) / (Math.PI * 2) * NECK.w,
      NECK.top + (NECK_S[NECK_S.length - 1] - (NECK_S[2] + y - 134)) * NECK.k];
    ctx.save();
    ctx.setTransform(1.3, 0, 0, 1.3, 0, 0);
    const line = (a, w) => fine(a.map(([d, y]) => at(d, y).map((v) => v / 1.3)), w);
    line([[29, 169], [25, 162], [31, 156], [27, 149], [29, 142]], 1.25);
    line([[31, 156], [38, 152], [40, 147]], 0.85);
    ctx.restore();
  }

  // ---------- printing, on its own front-only sheet ----------
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = W;
  const s = sheet.getContext("2d", { willReadFrequently: true });
  // x is millimetres across from the front centre line, at height y.
  const onFront = (y, x, draw) => {
    const th = x / coneR(y), ph = th * SINA, [px, py] = unroll(PRINT, th, y);
    s.save();
    s.setTransform(PRINT.k * Math.cos(ph), -PRINT.k * Math.sin(ph), PRINT.k * Math.sin(ph), PRINT.k * Math.cos(ph), px, py);
    draw();
    s.restore();
  };
  const white = "rgb(236,238,228)";
  const word = (y, x, text, size) => onFront(y, x, () => {
    s.scale(0.1, 0.1);
    s.font = `bold ${size * 10}px Arial, Helvetica, sans-serif`;
    s.textAlign = "center"; s.textBaseline = "middle"; s.fillStyle = white;
    s.fillText(text, 0, 0);
  });
  const tick = (y, x0, len, h) => onFront(y, x0, () => { s.fillStyle = white; s.fillRect(0, -h / 2, len, h); });
  word(98, 0, "TARNLO", 5.2);
  onFront(93.6, 0, () => { s.fillStyle = white; s.fillRect(-9, -0.4, 18, 0.9); });
  word(87, 0, "500 ml", 7);
  for (const [y, label] of [[73, "400"], [53, "300"], [34, "200"]]) {
    tick(y, -5, 11, 1.4);
    word(y, 13, label, 5.6);
  }
  for (const y of [63, 43.5, 26]) tick(y, -1, 7, 1.0);
  // The frosted writing patch, with a pencilled sample number.
  onFront(62, -15, () => {
    s.fillStyle = "rgba(226,226,212,0.93)";
    s.beginPath(); s.roundRect(-7.5, -6.5, 15, 13, 2); s.fill();
    s.strokeStyle = "rgba(70,66,58,0.75)"; s.lineWidth = 0.8; s.lineCap = "round";
    s.beginPath();
    s.moveTo(-3.5, -1.8); s.lineTo(-1.8, -3); s.lineTo(-1.8, 3);
    s.moveTo(1, -3); s.lineTo(4.5, -3); s.lineTo(2, 3);
    s.stroke();
  });
  const d = s.getImageData(0, 0, W, W);
  for (let py = 250; py < 436; py++) for (let px = 404; px < W; px++) {
    const i = (py * W + px) * 4 + 3;
    if (!d.data[i]) continue;
    const wear = fbm(px / 11, py / 11, 3), flake = fbm(px / 3, py / 3, 6);
    const words = py < 300 ? 1 : 0;
    const keep = smooth(0.31, 0.43, wear * 0.7 + flake * 0.3 + 0.07 * words);
    d.data[i] *= keep * (0.72 + 0.28 * flake);
    const dirt = smooth(0.4, 0.7, fbm(px / 8, py / 8, 12)) * (words ? 0.5 : 1);
    d.data[i - 3] = lerp(d.data[i - 3], 172, dirt);
    d.data[i - 2] = lerp(d.data[i - 2], 152, dirt);
    d.data[i - 1] = lerp(d.data[i - 1], 108, dirt);
  }
  s.putImageData(d, 0, 0);
  ctx.drawImage(sheet, 0, 0);
  return canvas;
}

// ---------- meshes ----------
function mesh(name, verts, tris, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(verts.flatMap((v) => v.p.map((c) => c * 0.001)), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(verts.flatMap((v) => [v.uv[0] / 512, 1 - v.uv[1] / 512]), 2));
  if (verts[0].n) g.setAttribute("normal", new THREE.Float32BufferAttribute(verts.flatMap((v) => v.n), 3));
  g.setIndex(tris.flat());
  let out = g;
  if (!verts[0].n) { out = g.toNonIndexed(); out.computeVertexNormals(); }
  const m = new THREE.Mesh(out, material);
  m.name = name;
  return m;
}
const around = (th, r, y) => [r * Math.sin(th), y, r * Math.cos(th)];

export default function make() {
  const texture = new THREE.CanvasTexture(paint());
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const glassMat = new THREE.MeshStandardMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthWrite: false, metalness: 0, roughness: 0.1 });
  const crustMat = new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, metalness: 0, roughness: 0.75 });
  const printMat = new THREE.MeshStandardMaterial({ map: texture, transparent: true, depthWrite: false, metalness: 0, roughness: 0.6 });

  // The wall: one surface, band by band.
  const verts = [], tris = [];
  const vert = (ring, i, uv) => {
    const th = COL[i];
    const chip = CHIP[Math.round(th / DEG)];
    const [r, y] = (chip && chip[ring]) || P[ring];
    // The break's points sit off the grid on the lip rings only.
    const at = chip && ring >= 7 ? th + chip.swing * DEG : th;
    const [nr, ny] = NRM[ring];
    verts.push({ p: around(at, r, y), n: [nr * Math.sin(at), ny, nr * Math.cos(at)], uv });
    return verts.length - 1;
  };
  const band = (a, b) => {
    for (let i = 0; i < SIDES; i++) tris.push([a[i], a[i + 1], b[i + 1]], [a[i], b[i + 1], b[i]]);
  };
  const row = (ring, uv) => COL.map((th, i) => vert(ring, i, uv(th, i)));
  const stripUV = (R, from, S) => (ring) => row(ring, (th, i) => [R.x + R.w * i / SIDES, R.top + (S[S.length - 1] - S[ring - from]) * R.k]);

  const heel = [0, 1, 2].map(stripUV(HEEL, 0, HEEL_S));
  band(heel[0], heel[1]); band(heel[1], heel[2]);
  band(row(2, (th) => unroll(WALL, th, P[2][1])), row(3, (th) => unroll(WALL, th, P[3][1])));
  const neck = [3, 4, 5, 6, 7, 8, 9].map(stripUV(NECK, 3, NECK_S));
  for (let i = 0; i + 1 < neck.length; i++) band(neck[i], neck[i + 1]);

  // Base.
  const first = verts.length;
  for (let i = 0; i < SIDES; i++) {
    const th = COL[i];
    verts.push({ p: around(th, P[0][0], 0), n: [0, -1, 0], uv: [BASE.x + BASE.r * Math.sin(th), BASE.y + BASE.r * Math.cos(th)] });
  }
  for (let i = 1; i < SIDES - 1; i++) tris.push([first, first + i + 1, first + i]);
  const wall = mesh("glass", verts, tris, glassMat);
  wall.renderOrder = 1;

  // The crust in the bottom: lumpy, thick at one side, creeping up the wall.
  const climb = [9, 8, 10, 9, 13, 18, 23, 19, 12, 8, 8, 9, 11, 10, 15, 12, 9, 8];
  const lump = [6.5, 8, 7.5, 6, 6, 7, 9.5, 11, 9, 6.5, 6, 7.5, 6.5, 6, 8, 7.5, 6, 6];
  const cv = [], ct = [];
  for (let i = 0; i <= SIDES; i++) {
    const th = COL[i], y = climb[i % SIDES];
    cv.push({ p: around(th, Math.min(coneR(y), 52) - 1.1, y), uv: [CRUST.x + CRUST.w * i / SIDES, CRUST.top] });
  }
  for (let i = 0; i <= SIDES; i++) {
    const th = COL[i];
    const r = 33 + [0, 3, -4, 2, 4, -2, 1, -5, 3][i % 9];
    cv.push({ p: around(th, r, lump[i % SIDES]), uv: [CRUST.x + CRUST.w * i / SIDES, CRUST.top + CRUST.h] });
  }
  for (let i = 0; i < SIDES; i++) {
    const a = i, b = i + 1, c = i + SIDES + 2, d = i + SIDES + 1;
    ct.push([a, b, c], [a, c, d]);
  }
  const cap = cv.length;
  for (let i = 0; i < SIDES; i++) {
    const p = cv[SIDES + 1 + i].p;
    cv.push({ p, uv: [CAP.x + p[0] * CAP.r / 38, CAP.y + p[2] * CAP.r / 38] });
  }
  for (let i = 1; i < SIDES - 1; i++) ct.push([cap, cap + i, cap + i + 1]);
  const crust = mesh("residue", cv, ct, crustMat);

  // The print: a front-only sheet a hair outside the glass, so it never reads backwards.
  const pv = [], pt = [];
  const front = [-30, -10, 10, 30].map((v) => v * DEG);
  for (const y of [PRINT.lo, PRINT.hi]) {
    const t = (y - P[2][1]) / (P[3][1] - P[2][1]);
    const nr = lerp(NRM[2][0], NRM[3][0], t), ny = lerp(NRM[2][1], NRM[3][1], t), l = Math.hypot(nr, ny);
    for (const th of front)
      pv.push({ p: around(th, coneR(y) + 0.3, y), n: [nr / l * Math.sin(th), ny / l, nr / l * Math.cos(th)], uv: unroll(PRINT, th, y) });
  }
  for (let i = 0; i < 3; i++) pt.push([i, i + 1, i + 5], [i, i + 5, i + 4]);
  const print = mesh("marks", pv, pt, printMat);
  print.renderOrder = 2;

  const group = new THREE.Group();
  group.name = "flask";
  group.add(crust, wall, print);
  return group;
}
