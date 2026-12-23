// Square tie-on chair cushion, 410 x 400 x 75 mm, found as junk.
import * as THREE from "three";

const A = 0.205, B = 0.200, RC = 0.068;   // half width, half depth, corner radius
const S = 1024, TOP = 704, SPAN = 0.47;   // texture, top panel, metres each panel covers
const BOT = { x: 704, y: 0, s: 320 };

// ---------- noise ----------
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.3, y * 2.3) * 0.3 + vnoise(x * 5.7, y * 5.7) * 0.15;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- shape ----------
// The outline, going round from the front: mids bow out, corners draw in a little.
function outline() {
  const c = 0.64, i = 0.004;
  const cx = A - RC, cz = B - RC;
  const dg = (sx, sz) => [sx * (cx + (RC - i) * c), sz * (cz + (RC - i) * c)];
  return [
    [0.028, B], [cx, B - i], dg(1, 1), [A - i, cz],
    [A, -0.012], [A - i, -cz], dg(1, -1), [cx, -B + i],
    [-0.006, -B], [-cx, -B + i], dg(-1, -1), [-A + i, -cz],
    [-A, 0.008], [-A + i, cz], dg(-1, 1), [-cx, B - i],
  ];
}
const OUT = outline();
const TORN = { 0: 1, 1: 0.3, 15: 0.3 };      // how far the seam has opened, by outline point
const isCorner = (i) => i % 4 === 2;

function at(i, inset, y) {
  const [x, z] = OUT[i];
  return new THREE.Vector3(x * (A - inset) / A, y, z * (B - inset) / B);
}
const lerp = (a, b, t) => a + (b - a) * t;

function ringL(i) { return at(i, isCorner(i) ? 0.010 : 0.006, 0.014); }
function ringT(i) {
  const t = TORN[i] || 0;
  return at(i, lerp(0, 0.008, t), lerp(0.031, 0.027, t));
}
function ringSH(i) {
  const t = TORN[i] || 0;
  const y = isCorner(i) ? 0.037 : 0.040;
  return at(i, lerp(0.0095, 0.006, t), lerp(y, 0.051, t));
}
function ringU(i) {
  const y = isCorner(i) ? 0.047 : [0.061, 0.054, 0, 0.054, 0.056, 0.054, 0, 0.054, 0.059, 0.054, 0, 0.054, 0.058, 0.054, 0, 0.054][i];
  return at(i, isCorner(i) ? 0.026 : 0.028, y);
}
// shoulder ring, 12 points
const SHOULDER = [
  [0.012, 0.124, 0.0765], [0.122, 0.119, 0.061], [0.132, 0.008, 0.075], [0.120, -0.116, 0.061],
  [0.000, -0.128, 0.077], [-0.123, -0.121, 0.062], [-0.134, -0.004, 0.0775], [-0.120, 0.118, 0.062],
  [-0.062, 0.135, 0.073], [0.078, 0.131, 0.071], [0.078, -0.129, 0.074], [-0.074, -0.132, 0.075],
].map(([x, z, y]) => new THREE.Vector3(x, y, z));
// the pulled ring round the button: ridges high, valleys low
const FOLDS = [
  [8, 0.060, 0.069], [50, 0.066, 0.053], [96, 0.060, 0.072], [142, 0.070, 0.055],
  [188, 0.062, 0.071], [229, 0.068, 0.054], [278, 0.058, 0.070], [322, 0.066, 0.053],
];
const BX = 0.004, BZ = 0.004, BR = 0.022;
const INNER = FOLDS.map(([deg, r, y]) => {
  const a = deg * Math.PI / 180;
  return new THREE.Vector3(BX + Math.cos(a) * r, y, BZ + Math.sin(a) * r);
});
const RIM = Array.from({ length: 10 }, (_, k) => {
  const a = k / 10 * Math.PI * 2 + 0.2;
  return new THREE.Vector3(BX + Math.cos(a) * BR, 0.0555, BZ + Math.sin(a) * BR);
});
const APEX = new THREE.Vector3(BX, 0.0645, BZ);

// ---------- flat pattern (metres on the cloth, from the middle) ----------
function radial(p, r) {
  const l = Math.hypot(p.x, p.z) || 1;
  return new THREE.Vector2(p.x / l * r, p.z / l * r);
}
const flat = { U: [], SH: [], T: [], L: [], BT: [] };
for (let i = 0; i < 16; i++) {
  const u = ringU(i), sh = ringSH(i), t = ringT(i), l = ringL(i);
  const ru = Math.hypot(u.x, u.z) + 0.004;
  const rsh = ru + u.distanceTo(sh);
  const rt = rsh + sh.distanceTo(t);
  flat.U[i] = radial(t, ru); flat.SH[i] = radial(t, rsh); flat.T[i] = radial(t, rt);
  const b = at(i, 0.036, 0);
  const rl = Math.hypot(b.x, b.z) + b.distanceTo(l);
  flat.L[i] = radial(t, rl);
  flat.BT[i] = radial(t, rl + l.distanceTo(t));
}
const plan = (p) => new THREE.Vector2(p.x, p.z);
const topPx = (v) => [(v.x / SPAN + 0.5) * TOP, (v.y / SPAN + 0.5) * TOP];
const botPx = (v) => [BOT.x + (v.x / SPAN + 0.5) * BOT.s, BOT.y + (v.y / SPAN + 0.5) * BOT.s];
const uvOf = ([px, py]) => new THREE.Vector2(px / S, 1 - py / S);

// ---------- paint ----------
function paint() {
  const col = document.createElement("canvas"), hgt = document.createElement("canvas");
  col.width = col.height = hgt.width = hgt.height = S;
  const g = col.getContext("2d"), h = hgt.getContext("2d");
  const R = rng(41);
  g.fillStyle = "#6a775a"; g.fillRect(0, 0, S, S);
  h.fillStyle = "#808080"; h.fillRect(0, 0, S, S);

  // small printed sprigs, faded, some nearly gone
  function sprigs(x0, y0, w, hh, ppm) {
    const step = 0.033 * ppm, k = ppm / 1500;
    g.save(); g.beginPath(); g.rect(x0, y0, w, hh); g.clip();
    for (let row = 0; row * step * 0.87 < hh + step; row++) {
      for (let c = 0; c * step < w + step; c++) {
        const x = x0 + c * step + (row % 2) * step / 2 + (R() - 0.5) * 4 * k;
        const y = y0 + row * step * 0.87 + (R() - 0.5) * 4 * k;
        const mx = (x - x0 - w / 2) / ppm, my = (y - y0 - hh / 2) / ppm;
        const worn = smooth(0.05, 0.11, Math.hypot(mx - 0.005, my - 0.015));
        const a = (0.32 + 0.5 * fbm(x / 90, y / 90)) * (0.2 + 0.8 * worn);
        g.save(); g.translate(x, y); g.rotate((row % 2 ? 0.7 : -0.5) + (R() - 0.5) * 0.3); g.scale(k, k);
        g.strokeStyle = `rgba(66,76,50,${a})`; g.lineWidth = 2.6; g.lineCap = "round";
        g.beginPath(); g.moveTo(0, 13); g.quadraticCurveTo(3, 3, 0, -6); g.stroke();
        g.fillStyle = `rgba(66,76,50,${a})`;
        for (const [lx, ly, rot] of [[-6, 3, 0.75], [7, -1, -0.75]]) {
          g.beginPath(); g.ellipse(lx, ly, 3.4, 7, rot, 0, 7); g.fill();
        }
        g.fillStyle = `rgba(184,180,146,${a})`;
        for (const [dx, dy] of [[0, -11], [-4.5, -7], [4.5, -7.5]]) {
          g.beginPath(); g.arc(dx, dy, 3.6, 0, 7); g.fill();
        }
        g.restore();
      }
    }
    g.restore();
  }
  sprigs(0, 0, TOP, TOP, TOP / SPAN);
  sprigs(BOT.x, BOT.y, BOT.s, BOT.s, BOT.s / SPAN);

  // folds pulled into the button: a dark valley with a pale shoulder, pinched and dying out
  const [bx, by] = topPx(new THREE.Vector2(BX, BZ));
  const ppm = TOP / SPAN;
  function soft(ctx, x, y, r, rgb, a) {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function fold(deg, len, str, bend, width) {
    const a0 = deg * Math.PI / 180;
    for (let k = 0; k <= 70; k++) {
      const t = k / 70;
      const a = a0 + bend * t * t;
      const r = (BR * 0.8 + len * t) * ppm;
      const x = bx + Math.cos(a) * r, y = by + Math.sin(a) * r;
      const nx = -Math.sin(a), ny = Math.cos(a);
      const w = (width * (0.45 + 1.1 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.1)))) * ppm;
      const f = str * Math.pow(1 - t, 0.7);
      soft(g, x, y, w, "34,40,24", 0.13 * f);
      soft(g, x + nx * w * 1.15, y + ny * w * 1.15, w * 1.3, "178,183,150", 0.07 * f);
      soft(h, x, y, w * 1.25, "20,20,20", 0.16 * f);
      soft(h, x + nx * w * 1.3, y + ny * w * 1.3, w * 1.5, "232,232,232", 0.11 * f);
    }
  }
  fold(50, 0.150, 1.0, 0.34, 0.0075);
  fold(142, 0.130, 0.85, -0.45, 0.0070);
  fold(229, 0.165, 0.95, 0.24, 0.0080);
  fold(322, 0.135, 1.0, -0.36, 0.0075);
  fold(12, 0.060, 0.65, 0.35, 0.0050);
  fold(184, 0.075, 0.6, -0.4, 0.0050);
  fold(100, 0.050, 0.55, 0.3, 0.0045);
  soft(g, bx, by, BR * 2.0 * ppm, "28,28,16", 0.7);

  // piping and the seam groove above it
  const ring = (ctx, pts, map, width, style, blur, skip) => {
    ctx.save(); ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.filter = blur ? `blur(${blur}px)` : "none";
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const j = (i + 1) % 16;
      if (skip && (i === 15 || i === 0)) continue;
      ctx.moveTo(...map(pts[i])); ctx.lineTo(...map(pts[j]));
    }
    ctx.stroke(); ctx.restore();
  };
  const inset = (pts, d) => pts.map((p) => p.clone().multiplyScalar(1 - d / p.length()));
  for (const [outer, groove, map, k] of [[flat.T, flat.SH, topPx, 1], [flat.BT, flat.BT, botPx, 0.55]]) {
    ring(g, inset(outer, 0.004), map, 13 * k, "rgba(150,156,126,0.55)", 2, true);
    ring(g, inset(groove, k === 1 ? 0 : 0.009), map, 7 * k, "rgba(40,45,30,0.62)", 1.5, true);
    ring(h, inset(outer, 0.004), map, 15 * k, "#d8d8d8", 3, true);
    ring(h, inset(groove, k === 1 ? 0 : 0.009), map, 6 * k, "#303030", 2, true);
    g.setLineDash([7 * k, 6 * k]);
    ring(g, inset(groove, k === 1 ? 0.006 : 0.015), map, 2 * k, "rgba(196,194,162,0.5)", 0, true);
    g.setLineDash([]);
  }

  // per-pixel: slow unevenness, grime, damp, foam, weave and grain
  const img = g.getImageData(0, 0, S, S), him = h.getImageData(0, 0, S, S);
  const d = img.data, hd = him.data;
  const mix = (o, rgb, a) => { for (let c = 0; c < 3; c++) d[o + c] += (rgb[c] - d[o + c]) * a; };
  // the open seam, in cloth metres
  const along = (pts, x) => {
    const [p, q] = x < pts[0].x ? [pts[15], pts[0]] : [pts[0], pts[1]];
    const t = Math.min(1, Math.max(0, (x - p.x) / (q.x - p.x)));
    return { z: lerp(p.y, q.y, t), t };
  };
  const x0 = OUT[15][0] * 1.02, x1 = OUT[1][0] * 1.05;
  const openAt = (x) => x <= x0 || x >= x1 ? 0 : Math.pow(Math.sin(Math.PI * (x - x0) / (x1 - x0)), 0.55);

  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const o = (py * S + px) * 4;
      let mx = null, mz, top = false;
      if (px < TOP && py < TOP) { mx = (px / TOP - 0.5) * SPAN; mz = (py / TOP - 0.5) * SPAN; top = true; }
      else if (px >= BOT.x && py < BOT.s) { mx = ((px - BOT.x) / BOT.s - 0.5) * SPAN; mz = ((py - BOT.y) / BOT.s - 0.5) * SPAN; }

      if (mx !== null) {
        const slow = fbm(mx * 17 + 3, mz * 17 + 9) - 0.5;
        for (let c = 0; c < 3; c++) d[o + c] *= 1 + slow * 0.2;
        const faded = smooth(0.45, 0.8, fbm(mx * 9 + 20, mz * 9 + 4));
        mix(o, [132, 135, 114], faded * 0.26);

        const n = fbm(mx * 34, mz * 34) - 0.5, n2 = fbm(mx * 110 + 7, mz * 110) - 0.5;
        if (top) {
          // the sat-on middle: greasy, dark, rubbed
          const e = Math.hypot((mx - 0.006) / 0.105, (mz - 0.018) / 0.098) + n * 0.85 + n2 * 0.3;
          const grime = 1 - smooth(0.45, 1.2, e);
          mix(o, [52, 44, 27], grime * (0.66 + n2 * 0.35));
          const sheen = 1 - smooth(0.1, 1, Math.hypot((mx + 0.012) / 0.078, (mz - 0.048) / 0.028) + n * 1.2 + n2 * 0.5);
          mix(o, [166, 156, 118], sheen * grime * 0.46);
          const sheen2 = 1 - smooth(0.1, 1, Math.hypot((mx - 0.046) / 0.030, (mz + 0.022) / 0.055) + n * 1.2 + n2 * 0.5);
          mix(o, [158, 148, 112], sheen2 * grime * 0.36);
        }
        // damp in from the right side
        const de = Math.hypot((mx - 0.215) / 0.130, (mz - 0.052) / 0.155)
          + (fbm(mx * 17 + 31, mz * 17 + 5) - 0.5) * 0.55 + n2 * 0.08;
        if (de < 1.06) {
          const body = 1 - smooth(0.9, 1.06, de);
          mix(o, [82, 62, 38], body * (0.46 + 0.28 * smooth(0.3, 0.8, fbm(mx * 30, mz * 30 + 12))));
          const tide = Math.exp(-Math.pow((de - 0.92) / 0.05, 2));
          mix(o, [56, 40, 22], tide * 0.6 * smooth(0.36, 0.62, vnoise(mx * 22 + 2, mz * 22)));
          const core = 1 - smooth(0.3, 0.8, de);
          mix(o, [52, 40, 25], core * 0.4);
        }
        // grime settled low along the seam, heavier in places
        const edge = Math.max(Math.abs(mx) / 0.215, Math.abs(mz) / 0.212);
        mix(o, [78, 68, 46], smooth(0.9, 1.04, edge + n * 0.12) * 0.34 * smooth(0.3, 0.7, fbm(mx * 8, mz * 8 + 40)));

        // the torn seam: ragged cloth lips and foam between them
        const open = openAt(mx);
        if (open > 0 && mz > 0.13) {
          const rag = (fbm(mx * 75, 2.5) - 0.5) * 0.010 + (vnoise(mx * 260, 8) - 0.5) * 0.004;
          let gap; // metres past the torn lip
          if (top) gap = mz - (along(flat.SH, mx).z - 0.006 * open + rag);
          else gap = mz - (along(flat.BT, mx).z - 0.011 * open + rag);
          gap += (open - 1) * 0.008;
          if (gap > 0) {
            const lump = fbm(mx * 130, mz * 130);
            const pore = smooth(0.62, 0.78, vnoise(mx * 620, mz * 620));
            const k = 0.8 + lump * 0.42 - pore * 0.28;
            const shade = lerp(0.55, 1, smooth(0, 0.007, gap));
            d[o] = 183 * k * shade; d[o + 1] = 157 * k * shade; d[o + 2] = 105 * k * shade;
            mix(o, [128, 92, 48], smooth(0.55, 0.8, fbm(mx * 40 + 9, mz * 40)) * 0.5);
            hd[o] = hd[o + 1] = hd[o + 2] = 90 + lump * 110 - pore * 60;
          } else if (gap > -0.0045) {
            mix(o, [160, 162, 132], (1 + gap / 0.0045) * 0.55 * Math.min(1, open * 2));
          }
        }
      }
      // weave and fine grain
      const weave = (((px >> 1) & 1) ^ ((py >> 1) & 1)) ? 1 : -1;
      const grain = hash(px >> 1, py >> 1) - 0.5 + (hash(px, py) - 0.5) * 0.5;
      const k = 1 + weave * 0.018 + grain * 0.075;
      for (let c = 0; c < 3; c++) d[o + c] *= k;
      const bump = weave * 3 + grain * 10;
      hd[o] += bump; hd[o + 1] += bump; hd[o + 2] += bump;
    }
  }
  g.putImageData(img, 0, 0);

  // a few loose threads over the foam
  g.lineCap = "round";
  for (let k = 0; k < 26; k++) {
    const mx = lerp(x0 + 0.02, x1 - 0.02, R());
    const z = along(flat.SH, mx).z - 0.005;
    const [x, y] = topPx(new THREE.Vector2(mx, z));
    g.strokeStyle = R() < 0.6 ? "rgba(118,126,96,0.85)" : "rgba(186,180,148,0.8)";
    g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + (R() - 0.5) * 14, y + 7 + R() * 7, x + (R() - 0.5) * 20, y + 9 + R() * 14);
    g.stroke();
  }

  // the covered button: its own dirty face
  g.fillStyle = "rgba(92,94,66,0.8)"; g.beginPath(); g.arc(bx, by, BR * ppm * 0.9, 0, 7); g.fill();
  soft(g, bx - 4, by - 5, BR * ppm * 0.85, "158,154,116", 0.7);
  for (let k = 0; k < 40; k++) {
    soft(g, bx + (R() - 0.3) * BR * ppm, by + (R() - 0.3) * BR * ppm, 3 + R() * 7, "56,48,28", 0.2);
  }
  g.save(); g.filter = "blur(1.5px)"; g.strokeStyle = "rgba(38,40,24,0.7)"; g.lineWidth = 4;
  g.beginPath(); g.arc(bx, by, BR * ppm * 0.93, 0, 7); g.stroke(); g.restore();
  soft(h, bx, by, BR * ppm * 0.9, "240,240,240", 0.5);

  // tie tape (y 340-400) and loose piping cord (y 420-480)
  for (const [y, base] of [[340, "#748063"], [420, "#838c70"]]) {
    g.fillStyle = base; g.fillRect(704, y - 8, 320, 76);
    for (let k = 0; k < 500; k++) {
      soft(g, 704 + R() * 320, y + R() * 60, 4 + R() * 14, R() < 0.5 ? "60,54,36" : "160,162,134", 0.09);
    }
    for (let k = 0; k < 2600; k++) {
      g.fillStyle = R() < 0.5 ? "rgba(40,44,28,0.16)" : "rgba(196,198,168,0.14)";
      g.fillRect(704 + R() * 320, y - 6 + R() * 72, 2, 2);
    }
    soft(g, 1010, y + 30, 90, "76,60,36", 0.55);
  }
  for (let k = 0; k < 130; k++) {
    const x = 978 + Math.pow(R(), 0.6) * 46, y = 420 + R() * 60;
    g.strokeStyle = `rgba(190,176,138,${0.35 + 0.6 * smooth(978, 1012, x)})`; g.lineWidth = 2 + R() * 3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + R() * 18, y + (R() - 0.5) * 8); g.stroke();
  }
  g.strokeStyle = "rgba(44,50,32,0.6)"; g.lineWidth = 3; g.setLineDash([9, 7]);
  for (const y of [351, 389]) { g.beginPath(); g.moveTo(704, y); g.lineTo(1024, y); g.stroke(); }
  g.setLineDash([]);
  h.fillStyle = "#808080"; h.fillRect(704, 332, 320, 160);

  // normal map from the height painting
  const out = document.createElement("canvas");
  out.width = out.height = S;
  const n = out.getContext("2d"), nim = n.createImageData(S, S);
  const H = new Float32Array(S * S);
  // soften once so the relief does not sparkle
  for (let i = 0; i < S * S; i++) H[i] = (hd[i * 4] + hd[i * 4 + 4 < hd.length ? i * 4 + 4 : i * 4] + hd[i * 4 + S * 4 < hd.length ? i * 4 + S * 4 : i * 4]) / 3;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const dx = (H[y * S + Math.min(S - 1, x + 1)] - H[y * S + Math.max(0, x - 1)]) / 255;
      const dy = (H[Math.min(S - 1, y + 1) * S + x] - H[Math.max(0, y - 1) * S + x]) / 255;
      const v = new THREE.Vector3(-dx * 3.2, dy * 3.2, 1).normalize();
      nim.data[i * 4] = (v.x * 0.5 + 0.5) * 255;
      nim.data[i * 4 + 1] = (v.y * 0.5 + 0.5) * 255;
      nim.data[i * 4 + 2] = (v.z * 0.5 + 0.5) * 255;
      nim.data[i * 4 + 3] = 255;
    }
  }
  n.putImageData(nim, 0, 0);
  return { col, nrm: out };
}

// ---------- mesh building ----------
function builder() {
  const tris = [];
  const centre = new THREE.Vector3(0, 0.034, 0);
  return {
    tris,
    // group: faces in one group share smooth normals; orient: turn faces away from the middle
    tri(group, v, uv, orient = true) {
      let [a, b, c] = v, [ua, ub, uc] = uv;
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      const out = a.clone().add(b).add(c).divideScalar(3).sub(centre);
      if (orient && n.dot(out) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; n.negate(); }
      tris.push({ group, v: [a, b, c], uv: [ua, ub, uc], n });
    },
    geometry() {
      const key = (g, p) => `${g}|${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
      const sum = new Map();
      for (const t of tris) for (const p of t.v) {
        const k = key(t.group, p);
        if (!sum.has(k)) sum.set(k, new THREE.Vector3());
        sum.get(k).add(t.n);
      }
      const pos = [], nor = [], uv = [];
      for (const t of tris) for (let i = 0; i < 3; i++) {
        const n = sum.get(key(t.group, t.v[i])).clone().normalize();
        pos.push(...t.v[i].toArray()); nor.push(...n.toArray()); uv.push(...t.uv[i].toArray());
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return geo;
    },
  };
}
// join two closed rings of any size by walking round both
function stitch(m, group, a, ua, b, ub) {
  const ang = (p) => Math.atan2(p.x - BX, p.z - BZ);
  const rel = (p, from) => { let d = ang(p) - from; while (d < -1e-6) d += Math.PI * 2; while (d >= Math.PI * 2 - 1e-6) d -= Math.PI * 2; return d; };
  // make both rings run the same way, starting side by side
  const order = (ring, uvs) => {
    let turn = 0;
    for (let i = 0; i < ring.length; i++) {
      let d = ang(ring[(i + 1) % ring.length]) - ang(ring[i]);
      d = Math.atan2(Math.sin(d), Math.cos(d));
      turn += d;
    }
    return turn < 0 ? [[...ring].reverse(), [...uvs].reverse()] : [ring, uvs];
  };
  [a, ua] = order(a, ua); [b, ub] = order(b, ub);
  let best = 0, bd = 9;
  b.forEach((p, i) => { let d = Math.abs(Math.atan2(Math.sin(ang(p) - ang(a[0])), Math.cos(ang(p) - ang(a[0])))); if (d < bd) { bd = d; best = i; } });
  b = [...b.slice(best), ...b.slice(0, best)]; ub = [...ub.slice(best), ...ub.slice(0, best)];
  const from = ang(a[0]);
  const place = (ring, k) => k === ring.length ? Math.PI * 2 : (k === 0 ? 0 : rel(ring[k], from));
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    const stepA = j >= b.length || (i < a.length && place(a, i + 1) <= place(b, j + 1));
    const p = a[i % a.length], q = b[j % b.length], up = ua[i % a.length], uq = ub[j % b.length];
    if (stepA) { m.tri(group, [p, a[(i + 1) % a.length], q], [up, ua[(i + 1) % a.length], uq]); i++; }
    else { m.tri(group, [p, b[(j + 1) % b.length], q], [up, ub[(j + 1) % b.length], uq]); j++; }
  }
}

function body(m) {
  const idx = [...Array(16).keys()];
  const bottom = [0, 2, 4, 6, 8, 10, 12, 14].map((i) => at(i, 0.036, 0));
  const bUv = bottom.map((p) => uvOf(botPx(plan(p))));
  for (let k = 1; k < 7; k++) m.tri("low", [bottom[0], bottom[k], bottom[k + 1]], [bUv[0], bUv[k], bUv[k + 1]]);
  const L = idx.map(ringL), T = idx.map(ringT), SH = idx.map(ringSH), U = idx.map(ringU);
  const uvL = flat.L.map((v) => uvOf(botPx(v))), uvBT = flat.BT.map((v) => uvOf(botPx(v)));
  const uvT = flat.T.map((v) => uvOf(topPx(v))), uvSH = flat.SH.map((v) => uvOf(topPx(v))), uvU = flat.U.map((v) => uvOf(topPx(v)));
  stitch(m, "low", bottom, bUv, L, uvL);
  stitch(m, "low", L, uvL, T, uvBT);
  // above the piping tip; the torn front has a crisp edge of its own
  for (let i = 0; i < 16; i++) {
    const j = (i + 1) % 16;
    const g = i === 15 || i === 0 ? "torn" : "low";
    m.tri(g, [T[i], T[j], SH[j]], [uvT[i], uvT[j], uvSH[j]]);
    m.tri(g, [T[i], SH[j], SH[i]], [uvT[i], uvSH[j], uvSH[i]]);
  }
  const uvp = (list) => list.map((p) => uvOf(topPx(plan(p))));
  const sUv = SHOULDER.map((p) => uvOf(topPx(radial(p, Math.hypot(p.x, p.z) + 0.002))));
  // shoulder points in going-round order
  const order = SHOULDER.map((p, i) => [Math.atan2(p.x - BX, p.z - BZ), i]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  const sh = order.map((i) => SHOULDER[i]), su = order.map((i) => sUv[i]);
  stitch(m, "top", SH, uvSH, U, uvU);
  stitch(m, "top", U, uvU, sh, su);
  stitch(m, "top", sh, su, INNER, uvp(INNER));
  stitch(m, "top", INNER, uvp(INNER), RIM, uvp(RIM));
  const rUv = uvp(RIM), aUv = uvOf(topPx(plan(APEX)));
  for (let k = 0; k < 10; k++) m.tri("button", [APEX, RIM[k], RIM[(k + 1) % 10]], [aUv, rUv[k], rUv[(k + 1) % 10]]);
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// a flat tape along a path; each point carries its own width direction
function tape(m, group, pts, sides, y0) {
  const half = 0.0095;
  const edge = pts.map((p, i) => {
    const d = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]);
    const w = V(-d.z, 0, d.x).normalize();
    w.y = sides[i]; w.normalize().multiplyScalar(half);
    const a = p.clone().add(w), b = p.clone().sub(w);
    a.y = Math.max(0.0006, a.y); b.y = Math.max(0.0006, b.y);
    return [a, b];
  });
  for (let i = 0; i < pts.length - 1; i++) {
    const u0 = i / (pts.length - 1), u1 = (i + 1) / (pts.length - 1);
    const uv = (u, v) => uvOf([708 + u * 312, y0 + v * 56]);
    const [a, b] = edge[i], [c, d] = edge[i + 1];
    m.tri(group, [a, c, d], [uv(u0, 0), uv(u1, 0), uv(u1, 1)], false);
    m.tri(group, [a, d, b], [uv(u0, 0), uv(u1, 1), uv(u0, 1)], false);
  }
}

function ties(m) {
  const right = ringT(6), left = ringT(10);
  tape(m, "t1", [right, V(0.204, 0.006, -0.181), V(0.214, 0.0012, -0.148), V(0.209, 0.0012, -0.100)], [0.3, 0.35, 0.05, 0.3], 342);
  tape(m, "t2", [right, V(0.175, 0.006, -0.204), V(0.143, 0.0012, -0.215), V(0.100, 0.0012, -0.209)], [-0.3, 0.15, 0, 0.05], 342);
  tape(m, "t3", [left, V(-0.203, 0.006, -0.180), V(-0.216, 0.0012, -0.150), V(-0.217, 0.0012, -0.112)], [0.3, 0.3, 0, 0], 342);
  tape(m, "t4", [left, V(-0.178, 0.007, -0.205), V(-0.142, 0.0012, -0.212), V(-0.092, 0.003, -0.217)], [-0.2, 0.1, 0.25, 0.7], 342);
}

// the piping pulled away: a three-sided cord from the seam down onto the ground
function cord(m) {
  const r = 0.0048;
  const start = ringT(15);
  const pts = [start, V(-0.110, 0.019, 0.213), V(-0.068, 0.00245, 0.220), V(-0.018, 0.00245, 0.218), V(0.030, 0.00245, 0.224), V(0.072, 0.00245, 0.214)];
  let side = null;
  const rings = pts.map((p, i) => {
    const d = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
    side = V(-d.z, 0, d.x).normalize();
    const up = side.clone().cross(d).normalize();
    if (up.y < 0) up.negate();
    return [0, 1, 2].map((k) => {
      const a = k * Math.PI * 2 / 3 + Math.PI / 2;
      const q = p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
      q.y = Math.max(0.0002, q.y);
      return q;
    });
  });
  const uv = (i, k) => uvOf([708 + i / (pts.length - 1) * 312, 422 + k * 18]);
  for (let i = 0; i < pts.length - 1; i++) {
    const mid = pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5);
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3;
      for (const [v, u] of [
        [[rings[i][k], rings[i + 1][k], rings[i + 1][j]], [uv(i, k), uv(i + 1, k), uv(i + 1, k + 1)]],
        [[rings[i][k], rings[i + 1][j], rings[i][j]], [uv(i, k), uv(i + 1, k + 1), uv(i, k + 1)]],
      ]) {
        let [a, b, c] = v, [ua, ub, uc] = u;
        const n = b.clone().sub(a).cross(c.clone().sub(a));
        const out = a.clone().add(b).add(c).divideScalar(3).sub(mid);
        if (n.dot(out) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
        m.tri("cord", [a, b, c], [ua, ub, uc], false);
      }
    }
  }
  // close the torn end, facing on along the cord
  const n = pts.length - 1;
  let [a, b, d] = rings[n];
  const ahead = pts[n].clone().sub(pts[n - 1]);
  if (b.clone().sub(a).cross(d.clone().sub(a)).dot(ahead) < 0) [b, d] = [d, b];
  m.tri("cap", [a, b, d], [uv(n, 0), uv(n, 1), uv(n, 2)], false);
}

export default function make() {
  const { col, nrm } = paint();
  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nrm);
  normalMap.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.86, metalness: 0, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "seat cushion";
  for (const [name, build] of [["pad", body], ["ties", ties], ["piping", cord]]) {
    const m = builder();
    build(m);
    const mesh = new THREE.Mesh(m.geometry(), mat);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
