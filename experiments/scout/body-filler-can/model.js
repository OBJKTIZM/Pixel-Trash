// Body filler can, one US quart: 110 mm across, 125 mm to the top of a seated lid, here pried up on one side.
// 176 triangles, one 512 px colour texture and a normal map of the same size, both drawn in code.
import * as THREE from "three";

const N = 12, S = 512, TAU = Math.PI * 2, DEG = Math.PI / 180;
const angle = (i) => -Math.PI + 15 * DEG + i * (TAU / N);   // a flat faces the front; the seam is at the back
const PXMM = S / (TAU * 53.5);                              // side strip: the same scale both ways

// Body profile, foot to lid seat: [radius, height] in mm.
const PROF = [[55.2, 0], [55.2, 6.2], [53.5, 7.4], [53.5, 115], [56, 117.8], [51.5, 121]];
const RINGROW = (() => { // canvas row of each ring, by length along the profile
  const len = [0];
  for (let k = 1; k < PROF.length; k++) len[k] = len[k - 1] + Math.hypot(PROF[k][0] - PROF[k - 1][0], PROF[k][1] - PROF[k - 1][1]);
  return len.map((l) => 4 + (len[len.length - 1] - l) * PXMM);
})();
const LID = { cx: 102, cy: 308, r: 96 }, BOT = { cx: 282, cy: 284, r: 70 }, INS = { cx: 434, cy: 284, r: 70 };
const EDGE = { top: 424, bottom: 440 };
const DENT = -45, PRY = -52, RUN = 56;                       // degrees round from the front

// ---------- geometry ----------
function ringPoint(k, i) {
  let [r, y] = PROF[k];
  const a = angle(i), deg = Math.round(a / DEG);
  if (deg === DENT) { // one dent in the rim
    if (k === 3) { r -= 1.6; y -= 2.5; }
    if (k === 4) { r -= 6.2; y -= 5; }
    if (k === 5) { r -= 1.8; y -= 4.2; }
  }
  if (k === 4 && (deg === 15 || deg === 45)) { r += 1.1; y += 0.5; } // filler lies thick here
  if (k === 5 && (deg === 15 || deg === 45)) y += 0.9;
  return new THREE.Vector3(Math.sin(a) * r / 1000, y / 1000, Math.cos(a) * r / 1000);
}

// triangles: [{p:[v,v,v], uv:[[u,v]..], keys:[..]}]; corners sharing a key share a normal
function build(tris) {
  const sums = new Map(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
  for (const t of tris) {
    ab.subVectors(t.p[1], t.p[0]); ac.subVectors(t.p[2], t.p[0]);
    const n = new THREE.Vector3().crossVectors(ab, ac).normalize();
    t.keys.forEach((key, c) => {
      const u = new THREE.Vector3().subVectors(t.p[(c + 1) % 3], t.p[c]), w = new THREE.Vector3().subVectors(t.p[(c + 2) % 3], t.p[c]);
      if (!sums.has(key)) sums.set(key, new THREE.Vector3());
      sums.get(key).addScaledVector(n, u.angleTo(w));
    });
  }
  const pos = [], nor = [], uvs = [];
  for (const t of tris) t.p.forEach((p, c) => {
    const n = sums.get(t.keys[c]).clone().normalize();
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z);
    uvs.push(t.uv[c][0] / S, 1 - t.uv[c][1] / S);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

const sideX = (i) => (0.5 + angle(i) / TAU) * S;
function band(tris, lower, upper, rowLo, rowHi, keyLo, keyHi) {
  for (let i = 0; i < N; i++) {
    const a = lower(i), b = lower(i + 1), c = upper(i + 1), d = upper(i);
    const ua = [sideX(i), rowLo], ub = [sideX(i + 1), rowLo], uc = [sideX(i + 1), rowHi], ud = [sideX(i), rowHi];
    const k = (key, j) => `${key}:${j % N}`;
    tris.push({ p: [a, b, c], uv: [ua, ub, uc], keys: [k(keyLo, i), k(keyLo, i + 1), k(keyHi, i + 1)] });
    tris.push({ p: [a, c, d], uv: [ua, uc, ud], keys: [k(keyLo, i), k(keyHi, i + 1), k(keyHi, i)] });
  }
}
const planar = (disc, R) => (p) => [disc.cx + p.x / R * disc.r, disc.cy + p.z / R * disc.r];

function bodyGeometry() {
  const tris = [], ring = (k) => (i) => ringPoint(k, i);
  // foot bead, its shoulder, the straight wall, then the rolled rim (smooth over its outer corner)
  const keys = [["foot0", "foot1"], ["sh0", "sh1"], ["wall0", "wall1"], ["under", "roll"], ["roll", "seat"]];
  keys.forEach(([lo, hi], k) => band(tris, ring(k), ring(k + 1), RINGROW[k], RINGROW[k + 1], lo, hi));
  // the bottom it stands on
  const b = [...Array(N)].map((_, i) => ringPoint(0, i)), buv = planar(BOT, 0.0552);
  for (let i = 1; i < N - 1; i++) {
    const p = [b[0], b[i + 1], b[i]];
    tris.push({ p, uv: p.map(buv), keys: ["bot", "bot", "bot"] });
  }
  // the inside, seen under the pried lid: a dark shallow cone
  const c = new THREE.Vector3(0, 0.094, 0), iuv = planar(INS, 0.0515);
  for (let i = 0; i < N; i++) {
    const p = [ringPoint(5, i), ringPoint(5, i + 1), c];
    tris.push({ p, uv: p.map(iuv), keys: [`in:${i}`, `in:${(i + 1) % N}`, "in:c"] });
  }
  return build(tris);
}

const LIDR = 0.0505, SKIRT = 0.0065;
function lidGeometry() {
  const tris = [];
  const at = (r, y) => (i) => new THREE.Vector3(Math.sin(angle(i)) * r, y, Math.cos(angle(i)) * r);
  const top = at(LIDR, 0), low = at(0.0472, -SKIRT);
  band(tris, low, top, EDGE.bottom, EDGE.top, "ledge0", "ledge1");
  const v = [...Array(N)].map((_, i) => top(i)), uv = planar(LID, LIDR);
  for (let i = 1; i < N - 1; i++) {
    const p = [v[0], v[i], v[i + 1]];
    tris.push({ p, uv: p.map(uv), keys: ["top", "top", "top"] });
  }
  return build(tris);
}

// ---------- paint ----------
function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function noise(seed, cell) {
  const rand = rng(seed), G = 64, g = Float32Array.from({ length: G * G }, rand);
  const at = (x, y) => g[(y & (G - 1)) * G + (x & (G - 1))];
  return (x, y) => {
    const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy);
    let tx = fx - ix, ty = fy - iy; tx *= tx * (3 - 2 * tx); ty *= ty * (3 - 2 * ty);
    return (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty;
  };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const degX = (deg) => (0.5 + deg / 360) * S;

function paint() {
  const col = document.createElement("canvas"); col.width = col.height = S;
  const g = col.getContext("2d", { willReadFrequently: true });
  let rand = rng(7); // re-seeded below so each group of details keeps its own place in the stream
  const TAN = "#a68d5c", BROWN = "#4a3425", STEEL = "#8b8c86";

  g.fillStyle = STEEL; g.fillRect(0, 0, S, S);   // nothing left white to bleed into the mips
  g.fillStyle = TAN; g.fillRect(0, 0, S, 204);

  // ---- print ----
  const bandTop = 66, bandBot = 146;
  g.fillStyle = BROWN; g.fillRect(0, bandTop, S, bandBot - bandTop);
  g.fillStyle = "#7d6644"; g.fillRect(0, bandTop - 6, S, 3); g.fillRect(0, bandBot + 3, S, 3);
  const text = (s, x, y, size, color, width, weight = 900, font = "Arial Narrow, Arial, sans-serif") => {
    g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle";
    const w = g.measureText(s).width;
    g.save(); g.translate(x, y); if (width) g.scale(width / w, 1); g.fillText(s, 0, 0); g.restore();
  };
  const cx = S / 2;
  text("SMOOTHSET", cx, 90, 30, "#c0a772", 128);
  g.fillStyle = "#b29a68"; g.fillRect(cx - 64, 106, 128, 2);
  text("BODY FILLER", cx, 120, 19, "#c6b48b", 112);
  text("LIGHTWEIGHT \u00b7 TWO PART", cx, 138, 10, "#a89370", 108, 700);
  // the size, under the band
  text("1 QT  \u00b7  946 mL", cx, 159, 12, BROWN, 82, 700);
  text("SANDS SMOOTH", cx, 42, 13, BROWN, 92, 900);
  // the back: directions and a warning box
  const bx = 62;
  text("DIRECTIONS", bx, 80, 12, "#bca576", 66);
  for (let k = 0; k < 6; k++) {
    let x = bx - 36; const y = 93 + k * 8;
    while (x < bx + (k === 5 ? 4 : 34)) { const w = 4 + rand() * 11; g.fillStyle = "#94805c"; g.fillRect(x, y, Math.min(w, bx + 36 - x), 3); x += w + 3; }
  }
  g.strokeStyle = "#8f7a54"; g.lineWidth = 2; g.strokeRect(422, 84, 66, 44);
  text("CAUTION", 455, 94, 11, "#bca576", 48);
  for (let k = 0; k < 3; k++) { g.fillStyle = "#94805c"; g.fillRect(428, 104 + k * 7, 54 - k * 8, 3); }

  // ---- steel parts ----
  g.fillStyle = "#8a7a57"; g.fillRect(0, 0, S, RINGROW[3]);          // rim: bare-ish, lacquer gone dull
  g.fillStyle = "#8d7a52"; g.fillRect(0, RINGROW[2], S, 204 - RINGROW[2]);
  g.fillStyle = STEEL; g.fillRect(0, 204, 204, 208);                 // lid
  g.fillStyle = "#83827a"; g.fillRect(204, 204, 160, 165);           // bottom
  g.fillStyle = "#45433e"; g.fillRect(356, 204, 156, 165);           // inside
  g.fillStyle = "#83847e"; g.fillRect(0, EDGE.top - 8, S, 34);       // lid edge

  // painted folds: light above, dark below
  const line = (y, color, h, a = 1) => { g.globalAlpha = a; g.fillStyle = color; g.fillRect(0, y, S, h); g.globalAlpha = 1; };
  line(RINGROW[4] - 1.5, "#d2c49d", 2.5, 0.55);
  line(RINGROW[3] - 1, "#3b2f1f", 3, 0.6); line(RINGROW[3] + 2, "#3b2f1f", 3, 0.2);
  line(RINGROW[2] - 4, "#453722", 3, 0.45); line(RINGROW[1] - 1, "#cdbd94", 2, 0.6);
  line(RINGROW[0] + 5, "#3b2f1f", 2, 0.35);
  // side seam, at the back
  const seamX = degX(166);
  g.globalAlpha = 0.55; g.fillStyle = "#4a3b25"; g.fillRect(seamX, RINGROW[3], 2, RINGROW[2] - RINGROW[3]);
  g.fillStyle = "#cbb98c"; g.fillRect(seamX + 2.5, RINGROW[3], 2, RINGROW[2] - RINGROW[3]); g.globalAlpha = 1;

  // ---- lid: stepped ring ----
  const ring = (r, color, w, a, dy = 0) => { g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.arc(LID.cx, LID.cy + dy, r, 0, TAU); g.stroke(); g.globalAlpha = 1; };
  ring(LID.r - 4, "#b9bab2", 3, 0.6);
  ring(LID.r * 0.8, "#4c4c47", 5, 0.55, -1);
  ring(LID.r * 0.75, "#c3c4bc", 3, 0.65);
  ring(LID.r * 0.55, "#55554f", 2, 0.35);
  ring(LID.r * 0.53, "#b6b7af", 2, 0.35);

  // ---- age on every surface: soft unevenness, fine grain ----
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const big = noise(3, 46), mid = noise(5, 15), grain = noise(9, 1.7), fade = noise(13, 33);
  const height = new Float32Array(S * S);
  const mix = (i, c, a) => { d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    if (y < 204) mix(i, [160, 148, 122], 0.04 + 0.2 * smooth(0.4, 0.85, fade(x, y)));   // sun fade
    const k = 1 + (big(x, y) - 0.5) * 0.17 + (mid(x, y) - 0.5) * 0.08 + (grain(x, y) - 0.5) * 0.09 + (rand() - 0.5) * 0.035;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    height[y * S + x] = (grain(x, y) - 0.5) * 0.12;
  }

  // ---- masks built from many small dabs ----
  const field = () => new Float32Array(S * S);
  const dab = (m, x, y, r, a, wrap) => {
    for (let py = Math.floor(y - r); py <= y + r; py++) for (let px = Math.floor(x - r); px <= x + r; px++) {
      const t = 1 - ((px - x) ** 2 + (py - y) ** 2) / (r * r);
      if (t <= 0 || py < 0 || py >= S) continue;
      const qx = wrap ? (px + S) % S : px;
      if (qx < 0 || qx >= S) continue;
      m[py * S + qx] += a * t * t;
    }
  };
  const n1 = noise(21, 6), n2 = noise(23, 2.6), n3 = noise(25, 13);

  // grime under the rim
  const grime = field();
  rand = rng(-324026873);
  for (let k = 0; k < 220; k++) dab(grime, rand() * S, RINGROW[3] + rand() ** 3 * 24, 2 + rand() * 7, 0.11, true);

  // rust at the foot: one uneven band growing out of the seam, ragged tongues up, stains running down into it
  const crust = field(), stain = field(), own = rng(101);
  const seam = (RINGROW[1] + RINGROW[2]) / 2, mm = PXMM, wrapDx = (dx) => ((dx % S) + S * 1.5) % S - S / 2;
  const roll = noise(31, 8), warpX = noise(33, 4), warpY = noise(35, 4);
  const tongues = [...Array(15)].map((_, k) => ({ x: (k + own() * 0.9) * S / 15, h: (13 + own() * 13) * mm, w: 6 + own() * 10 }));
  const climb = (x) => {
    let h = (5.5 + 6 * roll(x, 3)) * mm;
    for (const t of tongues) h = Math.max(h, t.h * Math.exp(-((wrapDx(x - t.x) / t.w) ** 2)));
    return h * (1 - 0.25 * (1 - smooth(45, 85, Math.abs(x - S / 2)))); // a little lower under the size line
  };
  for (let y = Math.floor(seam - 24 * mm); y < 204; y++) for (let x = 0; x < S; x++) {
    const qx = (x + (warpX(x, y) - 0.5) * 9 + S) % S, qy = y + (warpY(x, y) - 0.5) * 7;
    const v = qy <= seam ? 1 - Math.max(0, seam - 2 - qy) / climb(qx) : 1 - Math.max(0, qy - seam - 2) / (4 + 8 * roll(x, 40));
    crust[y * S + x] = Math.max(0, v);
  }
  for (let k = 0; k < 13; k++) {
    let x = (k + 0.15 + own() * 0.7) * S / 13;
    const len = 34 + own() * 30, w = 1.7 + own() * 1.2;
    for (let t = 0; t < len; t += 1) {
      x += (own() - 0.5) * 0.7;
      dab(stain, x, seam - 4 - len + t, w * (0.7 + 0.5 * t / len), 0.34 * smooth(0, len * 0.7, t), true);
    }
  }

  // rust at the pried place on the can's rim
  const rust = field(), px = degX(PRY);
  rand = rng(9002300);
  for (let k = 0; k < 190; k++) dab(rust, px + (rand() - 0.5) * (rand() * 62), 4 + rand() * 18, 1.5 + rand() * 4.5, 0.5);
  for (const [off, len] of [[-7, 34], [5, 52], [13, 20]]) {
    let x = px + off;
    for (let t = 0; t < len; t += 2) { x += (rand() - 0.5) * 1.6; dab(rust, x, 18 + t, 3.6 * (1 - t / len) + 1.1, 0.3); }
  }
  for (let k = 0; k < 130; k++) { const x = rand() * S; if (n3(x, 90) > 0.5) dab(rust, x, 9 + rand() * 9, 1.5 + rand() * 3.5, 0.3, true); }
  // rust along the lid's pried edge: from the rim inward, fading; the same way down its side
  const away = (deg) => ((deg - PRY + 540) % 360) - 180, spread = (deg) => Math.exp(-((away(deg) / 42) ** 2));
  const lick = noise(37, 7), fine = noise(39, 3);
  for (let y = 204; y < 412; y++) for (let x = 0; x < 204; x++) {
    const dx = x - LID.cx, dy = y - LID.cy, r = Math.hypot(dx, dy), deg = Math.atan2(dx, dy) / DEG;
    const fromRim = LID.r * Math.cos(15 * DEG) - r * Math.cos((deg - 30 * Math.round(deg / 30)) * DEG); // to the 12-sided edge
    const depth = spread(deg) * (10 + 20 * lick(x, y) + 8 * fine(x, y));
    if (depth > 0.5) crust[y * S + x] = Math.max(0, 1 - Math.max(0, fromRim - 1) / depth) * smooth(0.04, 0.45, spread(deg));
  }
  for (let y = EDGE.top - 8; y < EDGE.bottom + 8; y++) for (let x = 0; x < S; x++) {
    const deg = (x / S - 0.5) * 360, w = spread(deg), depth = w * (5 + 15 * lick(x, 11) + 5 * fine(x, y));
    if (depth > 0.5) crust[y * S + x] = Math.max(0, 1 - Math.max(0, y - EDGE.top - 1) / depth) * smooth(0.04, 0.45, w);
  }
  // bottom: a ring of rust where it sat in the wet; inside: a little
  rand = rng(-132531309);
  for (let k = 0; k < 520; k++) {
    const a = rand() * TAU, r = BOT.r - rand() ** 2 * 28;
    dab(rust, BOT.cx + Math.cos(a) * r, BOT.cy + Math.sin(a) * r, 2 + rand() * 6, 0.24);
  }

  // filler: thick over the rim, one run down the side
  const fill = field();
  const smear = (from, to, n, depth, r) => {
    for (let k = 0; k < n; k++) {
      const t = rand(), end = Math.sin(Math.PI * (0.08 + 0.84 * t));
      dab(fill, degX(from + (to - from) * t), 3 + rand() ** 1.3 * depth * end, r * (0.55 + rand() * 0.8), 0.42, true);
    }
  };
  smear(-14, 82, 190, 22, 7);
  smear(20, 80, 80, 31, 6.5);
  smear(-128, -92, 40, 15, 5.5);
  smear(128, 160, 30, 13, 5);
  { // the run: a fat start, a thinning neck, a heavy drop
    let x = degX(RUN);
    const end = 118;
    for (let y = 14; y < end; y += 1.5) {
      const t = (y - 14) / (end - 14);
      x += (rand() - 0.53) * 1.5;
      const w = 12.5 * (1 - smooth(0, 0.35, t)) + 6.3 + 1.8 * (n3(9, y) - 0.5) * 2;
      dab(fill, x + (rand() - 0.5) * 2, y, w * (1 - 0.2 * smooth(0.45, 0.8, t)), 0.42);
    }
    for (let k = 0; k < 14; k++) dab(fill, x + (rand() - 0.5) * 4, end + (rand() - 0.4) * 8, 6.5, 0.36);
    for (let y = 22; y < 46; y += 1.5) dab(fill, degX(RUN - 11) + (rand() - 0.5) * 2, y, 6.5 - y / 12, 0.4); // a short second lick
  }
  // a smear inside, and dried lumps in the bottom of the can
  for (let k = 0; k < 90; k++) {
    const a = rand() * TAU, r = rand() ** 0.8 * 34;
    dab(fill, INS.cx + Math.cos(a) * r, INS.cy + Math.sin(a) * r, 4 + rand() * 9, 0.22);
  }

  // ---- lay them over the colour ----
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const j = y * S + x, i = j * 4;
    const inside = x >= 356 && y >= 204 && y < 369;
    if (grime[j] > 0) mix(i, [66, 55, 40], Math.min(0.5, grime[j]) * (0.55 + 0.9 * n1(x, y)));
    if (rust[j] > 0.02) {
      const v = rust[j] + (n1(x, y) - 0.5) * 0.7 + (n2(x, y) - 0.5) * 0.5;
      const a = smooth(0.12, 0.8, v) * smooth(0.02, 0.25, rust[j]);
      const tone = n3(x, y) + (n2(x + 50, y) - 0.5) * 0.7;
      const c = tone > 0.62 ? [114, 78, 51] : tone > 0.4 ? [93, 64, 44] : [68, 49, 38];
      mix(i, [120, 92, 60], smooth(0.02, 0.6, rust[j]) * 0.35);  // thin stain round it
      mix(i, c, a * 0.93);
      height[j] += a * (n2(x, y) - 0.3) * 0.7;
    }
    if (stain[j] > 0) mix(i, [108, 76, 50], Math.min(0.55, stain[j]) * (0.6 + 0.8 * n1(x, y)));
    if (crust[j] > 0) { // noise only scales it, so it can't leave specks beyond the band
      const v = crust[j] * (1 + (n1(x, y) - 0.5) * 0.65 + (n2(x, y) - 0.5) * 0.5);
      const deep = smooth(0.35, 0.95, v + (n3(x, y) - 0.5) * 0.4), t = (n2(x + 50, y) - 0.5) * 16;
      mix(i, [118 - 50 * deep + t, 85 - 38 * deep + t * 0.7, 56 - 21 * deep + t * 0.4], smooth(0, 0.75, v) * 0.94);
      height[j] += smooth(0.3, 0.8, v) * (n2(x, y) - 0.3) * 0.7;
    }
    if (fill[j] > 0.05) {
      const v = fill[j] + (n1(x + 31, y) - 0.5) * 0.45 + (n2(x, y + 17) - 0.5) * 0.25;
      const a = smooth(0.34, 0.54, v), halo = smooth(0.1, 0.5, v);
      if (!inside) mix(i, [78, 62, 46], halo * (1 - a) * 0.3);
      const k = 1 + (n3(x, y) - 0.5) * 0.22 + (n2(x, y) - 0.5) * 0.17 + (rand() - 0.5) * 0.06;
      const base = inside ? [128, 110, 103] : [163, 142, 133];
      mix(i, [base[0] * k, base[1] * k, base[2] * k], a * 0.97);
      if (!inside) mix(i, [116, 101, 88], smooth(0.42, 0.78, n3(x + 90, y + 20)) * a * 0.55);      // dust in it
      if (!inside) mix(i, [108, 90, 78], smooth(0.35, 0.5, v) * (1 - smooth(0.5, 0.75, v)) * 0.45); // its dirty edge
      height[j] += a * (0.9 + 1.4 * smooth(0.45, 1.6, fill[j]) + (n1(x, y) - 0.5) * 1.3 + (n2(x, y) - 0.5) * 0.6);
    }
  }
  g.putImageData(img, 0, 0);

  // shadow thrown under the thick filler, and a light catch on its upper side
  const out = g.getImageData(0, 0, S, S), o = out.data;
  const edge = (j) => smooth(0.3, 0.55, fill[j]);
  for (let y = 4; y < 196; y++) for (let x = 0; x < S; x++) {
    const j = y * S + x, i = j * 4;
    const under = Math.max(0, edge(j - 4 * S) - edge(j)), over = Math.max(0, edge(j) - edge(j - 3 * S));
    const k = 1 - 0.3 * under + 0.13 * over;
    o[i] *= k; o[i + 1] *= k; o[i + 2] *= k;
  }
  g.putImageData(out, 0, 0);
  // the inside of the can darkens toward its wall
  g.save(); g.beginPath(); g.arc(INS.cx, INS.cy, INS.r + 3, 0, TAU); g.clip();
  const sh = g.createRadialGradient(INS.cx, INS.cy, 20, INS.cx, INS.cy, INS.r);
  sh.addColorStop(0, "rgba(20,18,15,0.1)"); sh.addColorStop(0.75, "rgba(20,18,15,0.55)"); sh.addColorStop(1, "rgba(20,18,15,0.2)");
  g.fillStyle = sh; g.fillRect(356, 204, 156, 165); g.restore();

  // ---- heights: lid step and side seam, then the normal map ----
  for (let y = 204; y < 412; y++) for (let x = 0; x < 204; x++) {
    const r = Math.hypot(x - LID.cx, y - LID.cy) / LID.r;
    height[y * S + x] += 2.2 * smooth(0.9, 0.95, r) - 1.6 * smooth(0.72, 0.76, r) * (1 - smooth(0.8, 0.84, r)) + 1.4 * (1 - smooth(0.52, 0.56, r));
  }
  for (let y = Math.ceil(RINGROW[3]); y < RINGROW[2]; y++)
    for (let dx = 0; dx < 5; dx++) height[y * S + Math.floor(seamX) + dx] += 1.1 * Math.sin(Math.PI * (dx + 0.5) / 5);

  const nc = document.createElement("canvas"); nc.width = nc.height = S;
  const ng = nc.getContext("2d"), ni = ng.createImageData(S, S), p = ni.data;
  const h = (x, y) => height[Math.min(S - 1, Math.max(0, y)) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = -(h(x + 1, y) - h(x - 1, y)) * 0.55, ny = (h(x, y + 1) - h(x, y - 1)) * 0.55, l = Math.hypot(nx, ny, 1), i = (y * S + x) * 4;
    p[i] = (nx / l * 0.5 + 0.5) * 255; p[i + 1] = (ny / l * 0.5 + 0.5) * 255; p[i + 2] = (1 / l * 0.5 + 0.5) * 255; p[i + 3] = 255;
  }
  ng.putImageData(ni, 0, 0);
  return { col, nc };
}
export default function make() {
  const { col, nc } = paint();
  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.anisotropy = 4;

  const steel = new THREE.MeshStandardMaterial({ name: "printed steel", map, normalMap, metalness: 0.28, roughness: 0.56 });
  // the lid is one pressed sheet, so it is drawn from both sides
  const lidSteel = new THREE.MeshStandardMaterial({ name: "lid steel", map, normalMap, metalness: 0.45, roughness: 0.5, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "body filler can";
  const can = new THREE.Mesh(bodyGeometry(), steel);
  can.name = "can";

  // lid: low side just inside the seat, the other side levered up
  const lid = new THREE.Mesh(lidGeometry(), lidSteel);
  lid.name = "lid";
  const lift = 0.013, tilt = Math.asin(lift / (2 * LIDR));
  const toward = new THREE.Vector3(Math.sin(PRY * DEG), 0, Math.cos(PRY * DEG));
  lid.quaternion.setFromAxisAngle(new THREE.Vector3().crossVectors(toward, new THREE.Vector3(0, 1, 0)), tilt);
  lid.position.set(0, 0.1201 + lift / 2, 0);

  group.add(can, lid);
  return group;
}
