import * as THREE from "three";

// Floor speaker, 330 x 850 x 300 mm, found as junk. +Z is the front.
const W = 0.33, H = 0.85, D = 0.30, C = 0.008;
const OX = 0.145, OY0 = 0.105, OY1 = 0.830, ZF = D / 2, ZB = D / 2 - 0.022;
const WOOFER = { x: 0, y: 0.300, r: 0.114, n: 14 };
const MID = { x: 0, y: 0.543, r: 0.060, n: 12 };
const TWEET = { x: 0, y: 0.705, r: 0.031, n: 8 };
const GW = 0.284, GH = 0.725, GBAR = 0.022, GD = 0.013;

// ---------- atlas layout (px on a 1024 canvas) ----------
const S = 1150;
const uvPx = (px, py) => [px / 1024, 1 - py / 1024];
const uvFront = p => uvPx(546 + p.x * S, 978 - p.y * S);
const uvSideR = p => uvPx(172 - p.z * S, 978 - p.y * S);
const uvSideL = p => uvPx(172 + p.z * S, 978 - p.y * S);
const uvBack = p => uvPx(172 - p.x * 1040, 978 - p.y * S);
const uvTop = p => uvPx(884 + p.x * 825, 125 + p.z * 825);
const clothPx = (x, y) => [885 + x * 930, 300 + (GH / 2 - y) * 930];

// ---------- noise ----------
function rand(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.13 + 7, y * 2.13 + 3) * 0.28 + vnoise(x * 4.7 + 19, y * 4.7 + 11) * 0.17;
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------- the woofer's points (shared by geometry and paint) ----------
function ring(d, r, z, dx = 0, dy = 0) {
  return Array.from({ length: d.n }, (_, k) => {
    const a = (k / d.n) * Math.PI * 2;
    return new THREE.Vector3(d.x + dx + r * Math.cos(a), d.y + dy + r * Math.sin(a), z);
  });
}
function wooferPoints() {
  const outer = ring(WOOFER, WOOFER.r, ZB);
  const roll = ring(WOOFER, 0.096, ZB + 0.011);
  // the cone's centre is shoved back and down
  const inner = ring(WOOFER, 0.037, ZB - 0.030, -0.006, -0.008);
  for (const k of [0, 1, 13]) inner[k].z -= 0.012;
  const apex = new THREE.Vector3(WOOFER.x - 0.014, WOOFER.y - 0.012, ZB - 0.030);
  const lerp = (a, b, t) => a.clone().lerp(b, t);
  const mid = k => lerp(roll[k % 14], roll[(k + 1) % 14], 0.5);
  const tips = {
    13: lerp(mid(13), inner[13], 0.34),
    0: lerp(lerp(roll[0], roll[1], 0.72), inner[1], 0.52),
  };
  return { outer, roll, inner, apex, tips };
}

// ---------- painting ----------
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  const R = rand(7);
  const img = g.createImageData(1024, 1024), px = img.data;
  const put = (x, y, c, a = 255) => { const i = (y * 1024 + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = a; };

  const grain = (x, y) => (hash(x >> 1, y >> 1) - 0.5) * 0.085 + (hash(x, y + 999) - 0.5) * 0.04;

  // veneer: dull dark wood, grain running up
  function wood(x, y, seed) {
    const warp = fbm(x / 90 + seed, y / 260) * 26;
    const band = fbm((x + warp) / 17 + seed * 3, y / 340) - 0.5;
    const fine = vnoise((x + warp) / 2.6 + seed, y / 46) - 0.5;
    const slow = fbm(x / 150 + seed, y / 190) - 0.5;
    const k = 1 + band * 0.42 + fine * 0.17 + slow * 0.24 + grain(x, y);
    return [84 * k, 59 * k, 42 * k];
  }
  // damp: the bottom 80 mm, swollen to greyed pale brown wood fibre, ragged soft edges
  function damp(c, x, y, seed) {
    const edge = 978 - 0.078 * S + (fbm(x / 36 + seed, 4.2) - 0.5) * 40 + (fbm(x / 7 + seed, y / 9) - 0.5) * 18;
    c = mix(c, [50, 41, 34], Math.exp(-(((y - edge + 3) / 9) ** 2)) * 0.5);
    const t = smooth(edge - 6, edge + 14, y);
    if (t <= 0) return c;
    const low = smooth(edge, 978, y);
    const k = 1 + grain(x, y) * 1.3 + (vnoise(x / 3, y / 15) - 0.5) * 0.18;
    const n = fbm(x / 26 + seed * 5, y / 34);
    let grey = mix([90, 80, 71], [116, 105, 94], clamp((n - 0.3) * 1.8));
    c = mix(c, [grey[0] * k, grey[1] * k, grey[2] * k], t * (0.68 + 0.24 * low));
    // where the veneer has flaked away: loose pale fibre
    const fl = y2 => fbm(x / 29 + seed * 9, y2 / 21) * 0.8 + (fbm(x / 6, y2 / 8) - 0.5) * 0.14 + smooth(915, 978, y2) * 0.32 - 0.01;
    const open = smooth(0.56, 0.66, fl(y)) * t;
    if (open > 0) {
      const ck = 1 + (hash(x >> 1, y >> 1) - 0.5) * 0.2 + (vnoise(x / 2.5, y / 9) - 0.5) * 0.24 + (fbm(x / 9, y / 9) - 0.5) * 0.18;
      const under = 1 - smooth(0.54, 0.66, fl(y - 6));
      const f = [142 * ck, 130 * ck, 117 * ck];
      c = mix(c, mix(f, [66, 57, 49], under * 0.65), open * 0.92);
    }
    return mix(c, [44, 38, 32], smooth(964, 978, y) * 0.6);
  }

  // sides (and back)
  for (let y = 0; y < 988; y++) for (let x = 0; x < 350; x++) {
    let c = damp(wood(x, y, 1.7), x, y, 2.3);
    // dust spilling over the top edge
    c = mix(c, [142, 138, 130], smooth(22, 0, y) * (0.25 + fbm(x / 34, 8) * 0.4));
    put(x, y, c);
  }
  // front: wood lip and rail, black recessed baffle
  for (let y = 0; y < 988; y++) for (let x = 350; x < 742; x++) {
    const mx = (x - 546) / S, my = (978 - y) / S;
    let c;
    if (Math.abs(mx) < OX && my > OY0 && my < OY1) {
      const slow = fbm(x / 110, y / 140) - 0.5;
      const k = 1 + grain(x, y) * 1.5 + slow * 0.22;
      c = [31 * k, 30 * k, 29 * k];
      // shade under the top and side lips, pale dust lying on the bottom ledge
      const sh = Math.max(smooth(OY1 - 0.03, OY1, my) * 0.55, smooth(OX - 0.012, OX, Math.abs(mx)) * 0.35);
      c = mix(c, [8, 8, 8], sh);
      const dust = smooth(OY0 + 0.022 + (fbm(x / 29, 3) - 0.5) * 0.02, OY0, my);
      c = mix(c, [120, 116, 108], dust * (0.45 + 0.35 * fbm(x / 6, y / 6)));
    } else {
      c = damp(wood(x, y, 6.1), x, y, 5.9);
      c = mix(c, [142, 138, 130], smooth(15, 0, y) * (0.2 + fbm(x / 30, 2) * 0.4));
    }
    put(x, y, c);
  }
  // top: veneer under one thin grey haze, thickest at the back edge and corners
  for (let y = 0; y < 255; y++) for (let x = 742; x < 1024; x++) {
    let c = wood(y + 400, x, 3.1);
    const u = clamp(Math.abs(x - 884) / 130), back = clamp(1 - y / 242), front = clamp(y / 242);
    const corner = smooth(0.45, 1, u) * smooth(0.45, 1, Math.abs(y - 121) / 121);
    const soft = (fbm(x / 85 + 4, y / 75 + 1) - 0.5) * 0.22;
    const d = clamp(0.27 + 0.40 * back * back + 0.24 * corner + 0.07 * u * u - 0.08 * smooth(0.55, 0.9, front) * (1 - u) + soft);
    const k = 1 + (hash(x >> 1, y >> 1) - 0.5) * 0.09 + (hash(x, y + 31) - 0.5) * 0.05;
    c = mix(c, [152 * k, 151 * k, 148 * k], d);
    put(x, y, c);
  }
  // dim inside of the cabinet, and grille frame sides
  for (let y = 255; y < 296; y++) for (let x = 742; x < 1024; x++) {
    const k = 1 + grain(x, y) * 2 + (fbm(x / 20, y / 12) - 0.5) * 0.5;
    put(x, y, x < 885 ? [25 * k, 22 * k, 19 * k] : [42 * k, 39 * k, 35 * k]);
  }
  // grille cloth: charcoal weave over its frame, faded and dusty toward the top
  for (let y = 296; y < 1000; y++) for (let x = 742; x < 1024; x++) {
    const lx = (x - 885) / 930, ly = GH / 2 - (y - 300) / 930;
    const weave = ((x % 3 === 0) ? 0.09 : 0) - ((y % 3 === 0) ? 0.09 : 0) + (hash(x, y) - 0.5) * 0.14;
    const slow = fbm(x / 80 + 11, y / 120) - 0.5;
    const k = 1 + weave + slow * 0.3;
    let c = [62 * k, 58 * k, 52 * k];
    const onBar = Math.abs(lx) > GW / 2 - GBAR || Math.abs(ly) > GH / 2 - GBAR;
    if (onBar) c = [c[0] * 1.2, c[1] * 1.2, c[2] * 1.2];
    const inx = GW / 2 - GBAR - Math.abs(lx), iny = GH / 2 - GBAR - Math.abs(ly);
    const step = Math.min(inx, iny);
    if (step < 0 && step > -0.004) c = [c[0] * 1.22, c[1] * 1.22, c[2] * 1.22];
    if (step >= 0 && step < 0.005) c = [c[0] * 0.66, c[1] * 0.66, c[2] * 0.66];
    const dust = smooth(330, 298, y) * 0.55 + smooth(0.52, 0.8, fbm(x / 55, y / 70)) * smooth(720, 300, y) * 0.3;
    c = mix(c, [132, 128, 118], dust);
    put(x, y, c);
  }
  // loose veneer flakes: the same greyed fibre, each with a ragged rounded free edge
  for (let y = 992; y < 1024; y++) for (let x = 0; x < 350; x++) {
    const u = x < 108 ? 20 : x < 218 ? 130 : 240;
    const t = (x - u) / 66, s = (y - 996) / 24;
    const reach = Math.pow(Math.max(0, Math.sin(Math.PI * clamp(t))), 0.2) * (0.68 + (fbm(x / 13 + u, 2.5) - 0.5) * 0.6) + (vnoise(x / 3, u) - 0.5) * 0.22;
    const k = 1 + grain(x, y) * 1.5 + (vnoise(x / 2.5, y / 9) - 0.5) * 0.24 + (fbm(x / 11, y / 8) - 0.5) * 0.2;
    const c = mix([68, 59, 51], [112, 101, 89], smooth(0.25, 1, s / Math.max(reach, 0.2)) * (0.5 + fbm(x / 7, y / 5) * 0.8));
    const top = fbm(x / 5 + 31, u) * 0.3 - 0.07; // the hinge line is broken too
    put(x, y, [c[0] * k, c[1] * k, c[2] * k], s >= top && s <= reach ? 255 : 0);
  }
  g.putImageData(img, 0, 0);

  const F = (x, y) => [546 + x * S, 978 - y * S];
  const disc = (x, y, r, style) => { g.fillStyle = style; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const arc = (x, y, r, a0, a1, style, w) => { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
  const screw = (x, y) => {
    disc(x, y + 1.2, 6, "rgba(0,0,0,0.7)"); disc(x, y, 4.6, "#6c675f");
    arc(x, y, 4, Math.PI * 1.05, Math.PI * 1.75, "rgba(200,196,184,0.7)", 1.5);
    g.strokeStyle = "#25221f"; g.lineWidth = 1.6; const a = R() * 3;
    g.beginPath(); g.moveTo(x - 3 * Math.cos(a), y - 3 * Math.sin(a)); g.lineTo(x + 3 * Math.cos(a), y + 3 * Math.sin(a)); g.stroke();
  };
  const dabs = (x, y, rx, ry, col, a, n, r) => {
    for (let i = 0; i < n; i++) {
      const t = R() * Math.PI * 2, q = Math.sqrt(R());
      disc(x + Math.cos(t) * q * rx, y + Math.sin(t) * q * ry, r * (0.4 + R()), `rgba(${col},${a * (0.4 + R() * 0.6)})`);
    }
  };

  // driver flanges, painted on the baffle round each driver
  for (const [d, extra] of [[WOOFER, 0.015], [MID, 0.011]]) {
    const [cx, cy] = F(d.x, d.y), r = (d.r + extra) * S;
    disc(cx, cy, r + 2, "rgba(0,0,0,0.55)");
    disc(cx, cy, r, "#2e2d2b");
    arc(cx, cy, r - 1, Math.PI * 1.05, Math.PI * 1.95, "rgba(150,146,136,0.55)", 2);
    arc(cx, cy, r - 1, Math.PI * 0.08, Math.PI * 0.92, "rgba(0,0,0,0.7)", 2);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; screw(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7)); }
  }
  // tweeter plate
  {
    const [cx, cy] = F(TWEET.x, TWEET.y);
    g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(cx - 54, cy - 50, 108, 104);
    g.fillStyle = "#32312f"; g.fillRect(cx - 53, cy - 52, 106, 103);
    g.fillStyle = "rgba(160,156,146,0.55)"; g.fillRect(cx - 53, cy - 52, 106, 2);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(cx + sx * 43, cy + sy * 42);
    disc(cx, cy, TWEET.r * S + 7, "#1d1c1b");
  }
  // cones, surrounds and caps (front projection of the real shapes)
  const shadeCone = (d, rOut, rRoll, rCap, dx, dy) => {
    const [cx, cy] = F(d.x, d.y), [ix, iy] = F(d.x + dx, d.y + dy);
    disc(cx, cy, rOut * S + 1, "#2b2a29");                       // surround
    arc(cx, cy, (rOut + rRoll) / 2 * S, Math.PI * 1.0, Math.PI * 1.8, "rgba(150,146,138,0.28)", 6);
    disc(cx, cy, rRoll * S, "#161615");
    disc(cx, cy, rRoll * S - 3, "#4b4a47");                       // dark grey cone
    const gr = g.createRadialGradient(ix, iy, rCap * S, cx, cy, rRoll * S);
    gr.addColorStop(0, "rgba(0,0,0,0.42)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    disc(cx, cy, rRoll * S - 3, gr);
    for (const q of [0.62, 0.8]) { arc(cx, cy, rRoll * S * q, 0, Math.PI * 2, "rgba(0,0,0,0.25)", 2); arc(cx, cy, rRoll * S * q + 2, 0.2, Math.PI - 0.2, "rgba(190,186,176,0.14)", 1.5); }
    disc(ix, iy, rCap * S + 3, "#1b1b1a");
    disc(ix, iy, rCap * S, "#373634");
    disc(ix - rCap * S * 0.25, iy - rCap * S * 0.3, rCap * S * 0.45, "rgba(150,147,139,0.2)");
    dabs(cx, cy + rRoll * S * 0.66, rRoll * S * 0.6, rRoll * S * 0.2, "134,129,117", 0.1, 260, 3.5);
  };
  shadeCone(WOOFER, WOOFER.r, 0.096, 0.036, -0.006, -0.008);
  shadeCone(MID, MID.r, 0.046, 0.020, 0, 0);
  {
    const [cx, cy] = F(TWEET.x, TWEET.y);
    disc(cx, cy, TWEET.r * S, "#2a2928"); disc(cx, cy, 0.022 * S, "#111110"); disc(cx, cy, 0.019 * S, "#575551");
    disc(cx - 6, cy - 7, 8, "rgba(190,187,178,0.35)");
  }
  // torn paper: pale ragged edge along the woofer's opening
  {
    const w = wooferPoints(), P = v => F(v.x, v.y);
    const edge = [w.inner[12], w.roll[13], w.tips[13], w.roll[0], w.tips[0], w.roll[1], w.inner[1]].map(P);
    for (let i = 0; i < edge.length - 1; i++) {
      const [ax, ay] = edge[i], [bx, by] = edge[i + 1];
      for (let j = 0; j < 46; j++) {
        const t = R();
        disc(ax + (bx - ax) * t + (R() - 0.5) * 5, ay + (by - ay) * t + (R() - 0.5) * 5, 1 + R() * 2.6, `rgba(${166 + R() * 30 | 0},${155 + R() * 25 | 0},${134 + R() * 20 | 0},${0.45 + R() * 0.45})`);
      }
    }
    // a split running on from the tear into the cone, thinning to nothing
    const [sx, sy] = P(w.roll[1]), [ex, ey] = P(w.inner[3]);
    g.fillStyle = "#0d0d0c";
    g.beginPath(); g.moveTo(sx + 5, sy); g.lineTo((sx + ex) / 2 + 3, (sy + ey) / 2 - 2); g.lineTo(ex, ey); g.lineTo((sx + ex) / 2 - 4, (sy + ey) / 2 + 4); g.lineTo(sx - 5, sy + 3); g.fill();
  }
  // empty grille sockets at the baffle's corners, and the maker's name
  for (const x of [-0.128, 0.128]) for (const y of [0.124, 0.808]) {
    const [cx, cy] = F(x, y);
    disc(cx, cy, 8, "#56534d"); disc(cx, cy, 5.5, "#070707"); arc(cx, cy, 7, 0.2, Math.PI - 0.2, "rgba(190,186,176,0.5)", 1.5);
  }
  {
    const [cx, cy] = F(0.052, 0.137);
    g.font = "bold 22px Helvetica, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(0,0,0,0.9)"; g.fillText("V E R R I N", cx, cy + 2);
    g.fillStyle = "#a9a390"; g.fillText("V E R R I N", cx, cy);
    dabs(cx + 30, cy, 34, 11, "40,39,37", 0.5, 45, 3);
  }
  // veneer edges: a worn pale line at the lip of the recess
  {
    const [x0, y0] = F(-OX, OY1), [x1, y1] = F(OX, OY0);
    g.strokeStyle = "rgba(150,118,88,0.45)"; g.lineWidth = 2; g.strokeRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
  }

  // ---------- the rip in the grille cloth (cut through to alpha) ----------
  const P = (x, y) => clothPx(x, y);
  const hole = [
    [0.119, 0.035], [0.066, 0.000], [0.045, -0.040], [-0.012, -0.056], [-0.030, -0.092], [-0.062, -0.118],
    [-0.038, -0.150], [-0.047, -0.205], [-0.004, -0.222], [0.020, -0.268], [0.064, -0.262], [0.084, -0.318], [0.119, -0.300],
  ];
  const jag = [];
  for (let i = 0; i < hole.length; i++) {
    const a = P(...hole[i]), b = P(...hole[(i + 1) % hole.length]);
    jag.push(a);
    if (i < hole.length - 1) for (let j = 1; j < 4; j++) jag.push([a[0] + (b[0] - a[0]) * j / 4 + (R() - 0.5) * 9, a[1] + (b[1] - a[1]) * j / 4 + (R() - 0.5) * 9]);
  }
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000"; g.beginPath(); jag.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
  g.restore();
  // frayed threads round the rip
  for (let i = 0; i < jag.length - 1; i++) {
    const [ax, ay] = jag[i], [bx, by] = jag[i + 1];
    for (let j = 0; j < 7; j++) {
      const t = R(), x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      disc(x, y, 1 + R() * 1.6, `rgba(128,120,104,${0.45 + R() * 0.45})`);
      if (j < 2) { g.strokeStyle = "rgba(108,101,89,0.85)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 + R() * 14, y + (R() - 0.3) * 12); g.stroke(); }
    }
  }
  // the bare frame where the cloth has torn off its right bar
  {
    const [x0, y0] = P(GW / 2 - GBAR, 0.040), [x1, y1] = P(GW / 2, -0.302);
    g.fillStyle = "#625950"; g.beginPath(); g.moveTo(x0, y0 + 8); g.lineTo(x1, y0 - 12); g.lineTo(x1, y1 + 10); g.lineTo(x0, y1 - 8); g.fill();
    dabs((x0 + x1) / 2, (y0 + y1) / 2, 8, (y1 - y0) / 2 - 8, "132,122,108", 0.4, 160, 3);
    dabs((x0 + x1) / 2, (y0 + y1) / 2, 9, (y1 - y0) / 2 - 8, "50,40,30", 0.35, 120, 3);
    g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(x0, y0 + 8, 2, y1 - y0 - 16);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry helpers ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const faceN = (a, b, c) => new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  const push = (p, n, f) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(...(Array.isArray(f) ? f : f(p))); };
  return {
    tri(a, b, c, f) { const n = faceN(a, b, c).normalize(); [a, b, c].forEach((p, i) => push(p, n, Array.isArray(f) ? f[i] : f)); },
    quad(a, b, c, d, f) {
      this.tri(a, b, c, Array.isArray(f) ? [f[0], f[1], f[2]] : f);
      this.tri(a, c, d, Array.isArray(f) ? [f[0], f[2], f[3]] : f);
    },
    smooth(tris, f) {
      const acc = new Map(), key = p => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
      for (const t of tris) { const n = faceN(...t); for (const p of t) { const k = key(p); if (!acc.has(k)) acc.set(k, new THREE.Vector3()); acc.get(k).add(n); } }
      for (const t of tris) for (const p of t) push(p, acc.get(key(p)).clone().normalize(), f);
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const band = (o, i) => o.flatMap((p, k) => { const j = (k + 1) % o.length; return [[p, o[j], i[j]], [p, i[j], i[k]]]; });
const fan = (r, c) => r.map((p, k) => [p, r[(k + 1) % r.length], c]);

function cabinet(b) {
  const x = W / 2, z = D / 2;
  const plan = [[-x, -z], [-x, z - C], [-x + C, z], [x - C, z], [x, z - C], [x, -z]];
  // swelling from damp, a little different at every corner
  const swell = [0.004, 0.008, 0.008, 0.005, 0.005, 0.003];
  const level = (y, s) => plan.map(([px, pz], i) => V(px * (1 + s * swell[i] / x), y, pz * (1 + s * swell[i] / z)));
  const L0 = level(0, 0.45), L1 = level(0.036, 1), L2 = level(0.092, 0), L3 = level(H - C, 0);
  const faceUV = [uvSideL, uvFront, uvFront, uvFront, uvSideR, uvBack];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    b.quad(L0[i], L0[j], L1[j], L1[i], faceUV[i]);
    b.quad(L1[i], L1[j], L2[j], L2[i], faceUV[i]);
    if (i !== 2) b.quad(L2[i], L2[j], L3[j], L3[i], faceUV[i]);
  }
  for (let i = 1; i < 5; i++) b.tri(L0[0], L0[i + 1], L0[i], uvTop);
  // front: wooden lip round the recess
  const o = [V(-x + C, 0.092, z), V(x - C, 0.092, z), V(x - C, H - C, z), V(-x + C, H - C, z)];
  const inr = zz => [V(-OX, OY0, zz), V(OX, OY0, zz), V(OX, OY1, zz), V(-OX, OY1, zz)];
  const i0 = inr(ZF), i1 = inr(ZB);
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; b.quad(o[k], o[j], i0[j], i0[k], uvFront); }
  // recess walls take a strip of the veneer
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4;
    const len = k % 2 ? OY1 - OY0 : OX * 2;
    b.quad(i0[k], i0[j], i1[j], i1[k], [uvPx(20, 800), uvPx(20, 800 - len * S), uvPx(44, 800 - len * S), uvPx(44, 800)]);
  }
  // top, with chamfers on the front and side edges
  const T0 = V(-x + C, H, -z), T1 = V(-x + C, H, z - C), T4 = V(x - C, H, z - C), T5 = V(x - C, H, -z);
  const [P0, P1, P2, P3, P4, P5] = L3;
  b.quad(P0, P1, T1, T0, uvSideL);
  b.tri(P1, P2, T1, uvFront);
  b.quad(P2, P3, T4, T1, uvFront);
  b.tri(P3, P4, T4, uvFront);
  b.quad(P4, P5, T5, T4, uvSideR);
  b.quad(P5, P0, T0, T5, uvBack);
  b.quad(T0, T1, T4, T5, uvTop);
  // baffle, holed for the woofer
  const contour = i1.map(p => new THREE.Vector2(p.x, p.y));
  const holeP = wooferPoints().outer.slice().reverse().map(p => new THREE.Vector2(p.x, p.y));
  const faces = THREE.ShapeUtils.triangulateShape(contour, [holeP]);
  const all = contour.concat(holeP);
  for (const f of faces) {
    let [p, q, r] = f.map(i => V(all[i].x, all[i].y, ZB));
    if ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) < 0) [q, r] = [r, q];
    b.tri(p, q, r, uvFront);
  }
}

function drivers(b, loose) {
  // woofer: surround, then a torn cone
  const w = wooferPoints(), { outer, roll, inner, apex, tips } = w;
  b.smooth(band(outer, roll), uvFront);
  const torn = new Set([12, 13, 0]);
  const cone = band(roll, inner).filter((_, t) => !torn.has(t >> 1));
  cone.push([roll[12], roll[13], inner[12]]);             // what is left of the torn part
  cone.push([roll[13], roll[0], tips[13]]);
  cone.push([roll[0], roll[1], tips[0]]);
  cone.push([roll[1], inner[1], tips[0]]);
  b.smooth(cone, uvFront);
  b.smooth(fan(inner, apex), uvFront);
  // the dim inside seen through the tear
  const back = V(WOOFER.x, WOOFER.y, ZB - 0.085);
  const dim = p => uvPx(752 + (p.x - WOOFER.x + 0.11) * 500, 262 + (p.y - WOOFER.y + 0.11) * 100);
  for (const k of [11, 12, 13, 0, 1]) b.tri(roll[k], roll[(k + 1) % 14], back, dim);
  // a flap of cone paper pushed out of the plane
  const a = inner[13].clone(), c = inner[0].clone();
  const tip = V(WOOFER.x + 0.064, WOOFER.y - 0.050, ZB + 0.012);
  loose.tri(a, tip, c, uvFront);

  // mid: raised surround, shallow cone
  const m0 = ring(MID, MID.r, ZB), m1 = ring(MID, 0.046, ZB + 0.011);
  b.smooth(band(m0, m1), uvFront);
  b.smooth(fan(m1, V(MID.x, MID.y, ZB + 0.001)), uvFront);
  // tweeter: collar and dome
  const t0 = ring(TWEET, TWEET.r, ZB), t1 = ring(TWEET, 0.019, ZB + 0.008);
  b.smooth(band(t0, t1), uvFront);
  b.smooth(fan(t1, V(TWEET.x, TWEET.y, ZB + 0.015)), uvFront);
}

// veneer lifting and curling off the damp foot
function flakes(loose) {
  const pale = (u, v) => uvPx(u, v);
  const x = W / 2, z = D / 2;
  const flake = (a, b, c, d, u) => loose.quad(a, b, c, d, [pale(u, 996), pale(u + 66, 996), pale(u + 66, 1020), pale(u, 1020)]);
  // front rail, right
  flake(V(0.070, 0.064, z + 0.0052), V(0.136, 0.070, z + 0.0034), V(0.134, 0.042, z + 0.015), V(0.080, 0.046, z + 0.012), 20);
  // right side
  flake(V(x + 0.0042, 0.071, 0.096), V(x + 0.0042, 0.064, 0.020), V(x + 0.013, 0.036, 0.022), V(x + 0.016, 0.042, 0.092), 130);
  // left side, toward the back
  flake(V(-x - 0.003, 0.060, -0.098), V(-x - 0.0038, 0.068, -0.030), V(-x - 0.014, 0.042, -0.034), V(-x - 0.012, 0.038, -0.096), 240);
}

function grille(mats) {
  const g = new THREE.Group();
  g.name = "grille";
  const x = GW / 2, y = GH / 2, ix = x - GBAR, iy = y - GBAR;
  const rect = (a, b, z) => [V(-a, -b, z), V(a, -b, z), V(a, b, z), V(-a, b, z)];
  const o0 = rect(x, y, 0), o1 = rect(x, y, GD), n0 = rect(ix, iy, 0), n1 = rect(ix, iy, GD);
  const fr = builder();
  const dark = [uvPx(892, 260), uvPx(1016, 260), uvPx(1016, 292), uvPx(892, 292)];
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4;
    fr.quad(o0[k], o0[j], o1[j], o1[k], dark);       // outer edge
    fr.quad(n1[k], n1[j], n0[j], n0[k], dark);       // inner edge
    fr.quad(o0[j], o0[k], n0[k], n0[j], dark);       // back
  }
  const frame = new THREE.Mesh(fr.geo(), mats.solid);
  frame.name = "grille frame";
  const cl = builder();
  const cuv = p => uvPx(...clothPx(p.x, p.y));
  cl.quad(o1[0], o1[1], o1[2], o1[3], cuv);
  // a torn tongue of cloth sagging out of the rip
  const sw = (px, py) => uvPx(...clothPx(px, py));
  const a = V(-0.045, -0.203, GD), b = V(-0.004, -0.221, GD), t = V(-0.006, -0.292, GD + 0.020);
  cl.tri(a, t, b, [sw(-0.095, 0.21), sw(-0.075, 0.12), sw(-0.050, 0.21)]);
  const c = V(-0.030, -0.092, GD), d = V(-0.012, -0.057, GD), e = V(0.030, -0.112, GD + 0.018);
  cl.tri(c, e, d, [sw(-0.095, 0.10), sw(-0.055, 0.03), sw(-0.050, 0.10)]);
  const cloth = new THREE.Mesh(cl.geo(), mats.loose);
  cloth.name = "grille cloth";
  g.add(frame, cloth);

  // hang it by its top left corner, its low corner standing on the floor
  const peg = V(-x + 0.013, y - 0.013, 0);
  for (const m of [frame, cloth]) m.geometry.translate(-peg.x, -peg.y, 0);
  g.rotation.order = "ZXY";
  g.rotation.z = -THREE.MathUtils.degToRad(12.5);
  g.rotation.x = -THREE.MathUtils.degToRad(1.5);
  let low = Infinity;
  for (const p of [...o0, ...o1]) low = Math.min(low, p.clone().sub(peg).applyEuler(g.rotation).y);
  g.position.set(-0.130, -low, ZF + 0.0015);
  return g;
}

export default function make() {
  const tex = paint();
  const mats = {
    solid: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0 }),
    loose: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 }),
  };
  const b = builder(), loose = builder();
  cabinet(b);
  drivers(b, loose);
  flakes(loose);
  const group = new THREE.Group();
  group.name = "floor speaker";
  const body = new THREE.Mesh(b.geo(), mats.solid);
  body.name = "cabinet";
  const bits = new THREE.Mesh(loose.geo(), mats.loose);
  bits.name = "loose bits";
  group.add(body, bits, grille(mats));
  // the hanging grille widens the outline to one side; keep the cabinet on the origin
  group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return group;
}
