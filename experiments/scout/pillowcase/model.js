import * as THREE from "three";

// An empty pillowcase lying limp: closed end at -X, hemmed mouth at +X,
// front side seam (+Z) slit open, front closed corner turned over.
// All lengths below are in millimetres and scaled to metres at the end.

const TEX = 1024;
const S = TEX / 660;                       // px per mm, top layer
const BOT = { y: 690, s: 0.75 };           // bottom layer in the atlas
const FLAP = { x: 520, y: 690, s: 1.6 };   // turned corner (120 x 120 mm)

// column positions along the length (nominal, on the flat cloth)
const X = [-330, -210, -125, -40, 45, 130, 210, 248, 330];

// z of every vertex of the top layer: rows run back to front, and the crest rows 2, 5, 7 lie diagonally
const Z = [
  [-222, -217, -223, -226, -222, -215, -217, -221, -224],
  [-188, -102, -114, -141, -170, -192, -202, -188, -171],
  [-150,  -64,  -84, -111, -140, -164, -184, -154, -122],
  [-112,  -30,  -52,  -80, -110, -135, -155, -110,  -73],
  [ -68,   92,   88,   48,    8,  -48, -108,  -62,  -24],
  [ -30,  140,  126,   88,   50,   -8,  -70,  -16,   24],
  [  12,  166,  146,  100,   62,   16,  -46,   34,   73],
  [  48,  193,  184,  166,  146,  108,   62,   80,  122],
  [  74,  208,  206,  198,  178,  140,   94,  138,  172],
  [ 100,  220,  223,  218,  221,  202,  214,  218,  222],
];
// heights
const Y = [
  [2,  2,  2,  2,  2,  2,  2,  2,  2],
  [2,  7,  7,  7,  8,  7,  7, 11, 17],
  [2,  9, 30, 40, 36, 23,  9, 19, 30],
  [2,  7,  8,  7,  7,  7,  7, 19, 41],
  [2,  7,  8,  7,  7,  8,  8, 22, 50],
  [2,  9, 33, 44, 48, 41, 22, 32, 56],
  [2,  8,  9,  9,  8,  7,  7, 29, 54],
  [2,  7,  8, 10, 28, 40, 42, 39, 46],
  [2,  7,  8,  8,  8, 13, 11, 18, 27],
  [2,  2,  2,  2,  2, 26, 19,  2,  2],
];
const NR = Z.length, NC = X.length;

// real position: the gaping upper lip draws back a little from the lower one
const topPos = (i, j) => {
  let x = X[i];
  if (i === 8) x = 330 - 0.55 * Y[j][8] + (j === 0 ? 3 : 0);
  if (i === 7) x = 248 - 0.16 * Y[j][7];
  let z = Z[j][i];
  if (j === NR - 1 && i === 5) z = 194;
  if (j === NR - 1 && i === 6) z = 199;
  if (i === 0) x += [-4, 3, 5, 1, -3, -4, 0, 3, 2, 0][j];
  return [x, Y[j][i], z];
};

// cloth coordinates: z unrolled along each column, so print follows the folds without stretching
const MZ = Y.map(r => r.slice());
for (let i = 0; i < NC; i++) {
  const len = [0];
  for (let j = 1; j < NR; j++) len.push(len[j - 1] + Math.hypot(Z[j][i] - Z[j - 1][i], Y[j][i] - Y[j - 1][i]));
  const a = -220, b = i === 0 ? 100 : 220;
  for (let j = 0; j < NR; j++) MZ[j][i] = a + (b - a) * len[j] / len[NR - 1];
}

const uvTop = (x, z) => [(x + 330) * S / TEX, 1 - (z + 220) * S / TEX];
const uvBot = (x, z) => [(x + 330) * BOT.s / TEX, 1 - (BOT.y + (z + 220) * BOT.s) / TEX];
const uvFlap = (x, z) => [(FLAP.x + (x + 330) * FLAP.s) / TEX, 1 - (FLAP.y + (z - 100) * FLAP.s) / TEX];

// ---------- geometry ----------
function sheet() {
  const pos = [], uv = [], idx = [], keys = new Map();
  return {
    v(p, t) {
      const k = p.join() + "|" + t.join();
      if (!keys.has(k)) { keys.set(k, pos.length / 3); pos.push(...p.map(n => n / 1000)); uv.push(...t); }
      return keys.get(k);
    },
    // triangle wound so that its face looks roughly along dir
    t(a, b, c, dir = [0, 1, 0]) {
      if (a === b || b === c || a === c) return;
      const P = n => new THREE.Vector3(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]);
      const n = P(b).sub(P(a)).cross(P(c).sub(P(a)));
      if (n.lengthSq() < 1e-14) return;
      if (n.dot(new THREE.Vector3(...dir)) < 0) idx.push(a, c, b); else idx.push(a, b, c);
    },
    f(a, b, c) { idx.push(a, b, c); },
    q(a, b, c, d, dir) { this.t(a, b, c, dir); this.t(a, c, d, dir); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    },
  };
}

function topLayer() {
  const s = sheet();
  const id = [];
  for (let j = 0; j < NR; j++) id.push(X.map((x, i) => s.v(topPos(i, j), uvTop(x, MZ[j][i]))));
  for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NC - 1; i++) {
    const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], d = id[j + 1][i];
    // split each cell along the diagonal that changes height least, so ridges stay smooth
    if (Math.abs(Y[j][i] - Y[j + 1][i + 1]) <= Math.abs(Y[j][i + 1] - Y[j + 1][i])) { s.f(a, c, b); s.f(a, d, c); }
    else { s.f(a, d, b); s.f(b, d, c); }
  }
  return s.geo();
}

// upper lip of the mouth: the hem rolls over and under
function topLip() {
  const s = sheet();
  const rows = [];
  for (let j = 0; j < NR; j++) {
    const p = topPos(8, j), end = j === 0 || j === NR - 1;
    const a = s.v(p, uvTop(330, MZ[j][8]));
    const b = end ? a : s.v([p[0] + 3, Math.max(1.5, p[1] - 4), p[2]], uvTop(326, MZ[j][8]));
    const c = end ? a : s.v([p[0] - 6, Math.max(1.5, p[1] - 8), p[2]], uvTop(314, MZ[j][8]));
    rows.push([a, b, c]);
  }
  for (let j = 0; j < NR - 1; j++) {
    const m = rows[j], n = rows[j + 1];
    s.q(m[0], n[0], n[1], m[1], [1, 0.3, 0]);
    s.q(m[1], n[1], n[2], m[2], [0.3, -1, 0]);
  }
  return s.geo();
}

function bottomLayer() {
  const s = sheet(), down = [0, -1, 0];
  const V = (x, y, z, ux = x, uz = z) => s.v([x, y, z], uvBot(ux, uz));
  const seam = (i, j) => { const p = topPos(i, j); return V(p[0], p[1], p[2], X[i], Z[j][i]); };
  const back = X.map((_, i) => seam(i, 0));
  // the front seam stays on the ground where the slit gapes above it
  const front = X.map((_, i) => i === 5 ? V(130, 1, 219) : i === 6 ? V(210, 1.5, 219) : seam(i, NR - 1));
  const mid = [null, -20, 6, -4, 8, 2, -6, 0].map((z, i) => z === null ? null : V(X[i], 0, z));
  // closed end
  const end = [];
  for (let j = 0; j < NR; j++) end.push(j === 0 ? back[0] : j === NR - 1 ? front[0] : seam(0, j));
  for (let j = 0; j < NR - 1; j++) s.t(end[j], end[j + 1], mid[1], down);
  s.t(back[0], back[1], mid[1], down);
  s.t(front[0], front[1], mid[1], down);
  for (let i = 1; i < 7; i++) {
    s.q(back[i], back[i + 1], mid[i + 1], mid[i], down);
    s.q(mid[i], mid[i + 1], front[i + 1], front[i], down);
  }
  // mouth, lower lip reaching past the upper one
  const mouth = [back[8], V(336, 0.5, -124), V(342, 0.5, -6), V(337, 0.5, 112), front[8]];
  s.t(back[7], mouth[0], mouth[1], down);
  s.t(back[7], mouth[1], mid[7], down);
  s.t(mid[7], mouth[1], mouth[2], down);
  s.t(mid[7], mouth[2], mouth[3], down);
  s.t(mid[7], mouth[3], front[7], down);
  s.t(front[7], mouth[3], mouth[4], down);
  // thickness of the lower hem, turned in
  const lip = [mouth[0], V(327, 6, -124, 318), V(332, 7, -6, 318), V(328, 6, 112, 318), mouth[4]];
  for (let k = 0; k < 4; k++) s.q(mouth[k], mouth[k + 1], lip[k + 1], lip[k], [0, 1, 0]);
  return s.geo();
}

// the turned corner, showing the underside of the cloth
function flap() {
  const s = sheet();
  const n = [Math.SQRT1_2, -Math.SQRT1_2];  // across the fold line, toward the tip
  const A = [-330, 2, 100], B = [-210, 2, 220];
  const off = (p, d, y) => [p[0] + n[0] * d, y, p[2] + n[1] * d];
  const a = [A, off(A, -3, 5), off(A, 7, 9)], b = [B, off(B, -3, 5), off(B, 7, 9)];
  const T = [-200, 20, 92];
  const Ma = [-268, 10, 101], Mb = [-208, 10, 159];
  // the fold samples the edge of the flap texture
  const uvA = [uvFlap(-328, 102), uvFlap(-322, 108), uvFlap(-314, 116)];
  const uvB = [uvFlap(-212, 218), uvFlap(-218, 212), uvFlap(-226, 204)];
  const va = a.map((p, k) => s.v(p, uvA[k])), vb = b.map((p, k) => s.v(p, uvB[k]));
  s.q(va[0], vb[0], vb[1], va[1], [-1, 0.5, 1]);
  s.q(va[1], vb[1], vb[2], va[2], [-0.3, 1, 0.3]);
  const ma = s.v(Ma, uvFlap(-268, 100)), mb = s.v(Mb, uvFlap(-210, 159)), t = s.v(T, uvFlap(-210, 100));
  s.q(va[2], vb[2], mb, ma);
  s.t(ma, mb, t);
  return s.geo();
}

// ---------- texture ----------
function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + vnoise(x * 5.7 + 3, y * 5.7 + 41) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const CLOTH = [180, 176, 164];

// lines along fold crests and feet, in cloth millimetres, with a strength at every point
function foldLines() {
  const line = (j, k, gain, dz = 0) => X.map((x, i) => [x, MZ[j][i] + dz, i === 0 || i === 8 ? 0 : clamp((Y[k][i] - (Y[k - 1][i] + Y[k + 1][i]) / 2 - 2) / 28) * gain]);
  return {
    light: [line(2, 2, 1), line(5, 5, 1), line(7, 7, 1)],
    dark: [line(1, 2, 0.8, 6), line(3, 2, 1, -10), line(4, 5, 0.8, 10), line(6, 5, 1.25, -2), line(6, 7, 0.8, 4), line(8, 7, 1, -6)],
  };
}
function lineField(lines, x, z, width) {
  let best = 0;
  for (const l of lines) for (let i = 0; i < l.length - 1; i++) {
    const [ax, az, as] = l[i], [bx, bz, bs] = l[i + 1];
    if (!as && !bs) continue;
    const dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < width * 2.5) best = Math.max(best, (as + (bs - as) * t) * Math.exp(-d * d / (width * width)));
  }
  return best;
}

// one rectangle of cloth: x0,z0 = mm at its top left corner, s = px per mm
function cloth(ctx, px, py, w, h, x0, z0, s, opt) {
  // ground colour with a slow soft unevenness
  const img = ctx.createImageData(w, h), D = img.data;
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const x = x0 + u / s, z = z0 + v / s, o = (v * w + u) * 4;
    const k = 1 + (fbm(x / 95, z / 95) - 0.5) * 0.11 + (fbm(x / 30 + 9, z / 30) - 0.5) * 0.04;
    D[o] = CLOTH[0] * k; D[o + 1] = CLOTH[1] * k; D[o + 2] = CLOTH[2] * k; D[o + 3] = 255;
  }
  ctx.putImageData(img, px, py);

  ctx.save();
  ctx.beginPath(); ctx.rect(px, py, w, h); ctx.clip();
  ctx.translate(px - x0 * s, py - z0 * s);
  ctx.scale(s, s);                                  // draw in millimetres from here
  flowers(ctx, opt.printMaxX ?? 1e4);
  ctx.restore();

  // grain, folds, stain and dirt over the print
  const out = ctx.getImageData(px, py, w, h), P = out.data;
  const mix = (o, c, a) => { for (let n = 0; n < 3; n++) P[o + n] += (c[n] - P[o + n]) * a; };
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const x = x0 + u / s, z = z0 + v / s, o = (v * w + u) * 4;
    const grain = 1 + (vnoise((u + px) / 1.6, (v + py) / 1.6) - 0.5) * 0.075 + ((hash(u + px, 7) + hash(11, v + py)) - 1) * 0.022;
    for (let n = 0; n < 3; n++) P[o + n] *= grain;
    if (opt.folds) {
      const hi = lineField(opt.folds.light, x, z, 15), lo = lineField(opt.folds.dark, x, z, 17);
      if (hi) mix(o, [214, 210, 198], hi * 0.55);
      if (lo) mix(o, [96, 92, 92], Math.min(1, lo) * 0.46);
    }
    if (opt.stain) stain(P, o, x, z, mix);
    if (opt.shade) { const a = opt.shade(x, z); if (a > 0) mix(o, [96, 88, 76], a); }
    if (opt.dirt) {
      const d = opt.dirt(x, z);                      // mm in from a dirty edge
      if (d < 80) {
        const reach = 14 + 46 * smooth(0.25, 0.8, fbm(x / 60 + 31, z / 60 + 7));
        const ragged = d + (fbm(x / 13, z / 13) - 0.5) * 30;
        const a = smooth(reach, 0, ragged) * (0.55 + 0.6 * fbm(x / 7 + 60, z / 7));
        mix(o, [96, 80, 58], clamp(a * 0.92));
        if (hash(u * 3, v * 5) > 0.985) mix(o, [90, 76, 58], clamp(a));
      }
    }
  }
  ctx.putImageData(out, px, py);
}

function flowers(ctx, maxX) {
  const r = rng(12);
  const petalCol = ["112,134,164", "128,147,172", "100,121,152"];
  for (let row = 0; row < 11; row++) for (let col = -1; col < 14; col++) {
    const x = -340 + col * 54 + (row % 2) * 27 + (r() - 0.5) * 12;
    const z = -222 + row * 45 + (r() - 0.5) * 11;
    const rot = r() * 6.28, size = 0.86 + r() * 0.3, fade = 0.62 + r() * 0.26, c = petalCol[(r() * 3) | 0];
    const leaf = r() * 6.28, bud = r() * 6.28;
    if (x > maxX) continue;
    ctx.save(); ctx.translate(x, z); ctx.scale(size, size);
    // two small leaves
    ctx.fillStyle = `rgba(128,140,124,${fade * 0.75})`;
    for (const a of [leaf, leaf + 2.3]) {
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 11, Math.sin(a) * 11, 6, 2.7, a, 0, 7); ctx.fill();
    }
    ctx.fillStyle = `rgba(${c},${fade})`;
    for (let k = 0; k < 5; k++) {
      const a = rot + k * Math.PI * 2 / 5;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 5.6, Math.sin(a) * 5.6, 5, 3.9, a, 0, 7); ctx.fill();
    }
    ctx.fillStyle = `rgba(205,192,150,0.95)`;
    ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, 7); ctx.fill();
    // a bud beside it
    ctx.fillStyle = `rgba(${c},${fade * 0.8})`;
    ctx.beginPath(); ctx.arc(Math.cos(bud) * 21, Math.sin(bud) * 21, 2.4, 0, 7); ctx.fill();
    ctx.restore();
  }
}

// one soft yellow-brown stain in the middle, with a darker dried rim along part of it
function stain(P, o, x, z, mix) {
  const blob = (cx, cz, rx, rz) => Math.hypot((x - cx) / rx, (z - cz) / rz);
  let d = Math.min(blob(-48, 8, 98, 74), blob(30, 52, 56, 46) + 0.04, blob(-100, -34, 40, 34) + 0.08);
  if (d > 1.7) return;
  d += (fbm(x / 44 + 3, z / 44 + 8) - 0.5) * 0.75 + (fbm(x / 11, z / 11) - 0.5) * 0.16;
  if (d > 1.08) return;
  const inside = smooth(1.06, 0.93, d);
  const body = 0.24 + 0.34 * fbm(x / 32 + 50, z / 32) + 0.14 * smooth(0.45, 0, blob(-62, 2, 98, 74));
  mix(o, [148, 108, 50], inside * body);
  const rim = Math.exp(-(((d - 0.95) / 0.065) ** 2)) * smooth(0.48, 0.7, fbm(x / 70 + 80, z / 70 + 2));
  mix(o, [118, 86, 44], rim * 0.72);
}

function stitch(ctx, pts, dash = [4.5, 2.5]) {
  ctx.lineCap = "round";
  const path = (dx, dz) => { ctx.beginPath(); pts.forEach(([x, z], i) => i ? ctx.lineTo(x + dx, z + dz) : ctx.moveTo(x + dx, z + dz)); ctx.stroke(); };
  ctx.setLineDash([]); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(100,90,74,0.16)"; path(0, 0);
  ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(236,232,220,0.5)"; path(1.4, 1.4);
  ctx.setLineDash(dash); ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(104,94,76,0.75)"; path(0, 0);
  ctx.setLineDash([]);
}

function hemBand(ctx, inside) {
  // deep plain hem across the mouth: stepped edge, two rows of stitching, one faded blue band
  const g = ctx.createLinearGradient(240, 0, 256, 0);
  g.addColorStop(0, "rgba(90,82,68,0)"); g.addColorStop(0.45, "rgba(90,82,68,0.34)");
  g.addColorStop(0.55, "rgba(238,234,222,0.7)"); g.addColorStop(1, "rgba(238,234,222,0)");
  ctx.fillStyle = g; ctx.fillRect(240, -222, 16, 446);
  if (!inside) {
    ctx.fillStyle = "rgba(108,130,160,0.62)"; ctx.fillRect(268, -222, 12, 446);
    ctx.fillStyle = "rgba(108,130,160,0.55)"; ctx.fillRect(285, -222, 3.5, 446);
  }
  stitch(ctx, [[257, -222], [257, 222]]);
  stitch(ctx, [[317, -222], [317, 222]]);
  ctx.fillStyle = "rgba(100,90,74,0.22)"; ctx.fillRect(324, -222, 6, 446);
}

function paintColour() {
  const c = document.createElement("canvas"); c.width = c.height = TEX;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "rgb(180,176,164)"; ctx.fillRect(0, 0, TEX, TEX);

  const topH = Math.round(440 * S);
  cloth(ctx, 0, 0, TEX, topH, -330, -220, S, {
    printMaxX: 236, folds: foldLines(), stain: true,
    dirt: (x, z) => Math.min(x + 330, 220 - z),     // closed end and front seam
  });
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, TEX, topH); ctx.clip();
  ctx.translate(330 * S, 220 * S); ctx.scale(S, S);
  // hem, a touch cleaner at the back than at the front where the dirt reaches
  ctx.globalCompositeOperation = "source-over";
  hemBand(ctx);
  stitch(ctx, [[-318, -209], [244, -209]]);
  stitch(ctx, [[-318, -209], [-318, 92]]);
  stitch(ctx, [[-206, 209], [42, 209]]);
  stitch(ctx, [[212, 209], [244, 209]]);
  // the slit: stitches burst, edge frayed
  const r = rng(5);
  ctx.lineCap = "round";
  const edge = x => 221 - 26 * Math.sin(Math.PI * clamp((x - 45) / 185));
  for (let x = 48; x < 228; x += 2.5 + r() * r() * 14) {
    const k = Math.sin(Math.PI * (x - 45) / 185);
    ctx.strokeStyle = r() < 0.55 ? "rgba(232,226,208,0.8)" : "rgba(92,76,56,0.7)";
    ctx.lineWidth = 0.9 + r() * 0.7;
    ctx.beginPath(); ctx.moveTo(x, 222);
    ctx.lineTo(x + (r() - 0.5) * 7, edge(x) + 8 - (2 + r() * r() * 24) * k); ctx.stroke();
  }
  const sg = ctx.createLinearGradient(0, 188, 0, 222);
  sg.addColorStop(0, "rgba(70,56,40,0)"); sg.addColorStop(1, "rgba(70,56,40,0.6)");
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.moveTo(45, 222); ctx.quadraticCurveTo(135, 160, 230, 222); ctx.fill();
  ctx.restore();

  // bottom layer: seen inside the mouth and when turned over
  cloth(ctx, 0, BOT.y, Math.round(660 * BOT.s), Math.round(440 * BOT.s), -330, -220, BOT.s, {
    printMaxX: 236,
    dirt: (x, z) => Math.min(x + 330, 220 - z),
  });
  ctx.save(); ctx.beginPath(); ctx.rect(0, BOT.y, 660 * BOT.s, 440 * BOT.s); ctx.clip();
  ctx.translate(330 * BOT.s, BOT.y + 220 * BOT.s); ctx.scale(BOT.s, BOT.s);
  hemBand(ctx, true);
  ctx.save();
  ctx.translate(135, 222); ctx.scale(115, 62);
  const hole = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  hole.addColorStop(0, "rgba(38,32,25,0.86)"); hole.addColorStop(0.7, "rgba(38,32,25,0.75)"); hole.addColorStop(1, "rgba(38,32,25,0)");
  ctx.fillStyle = hole; ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  // the other side of the split seam: a worn edge with loose threads, still on the ground
  const rb = rng(9);
  ctx.strokeStyle = "rgba(150,137,112,0.9)"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(44, 219); ctx.quadraticCurveTo(135, 213, 228, 219); ctx.stroke();
  for (let x = 50; x < 224; x += 3.5 + rb() * rb() * 22) {
    ctx.strokeStyle = "rgba(172,160,134,0.7)"; ctx.lineWidth = 1 + rb();
    ctx.beginPath(); ctx.moveTo(x, 217); ctx.lineTo(x + (rb() - 0.5) * 9, 214 - rb() * rb() * 22); ctx.stroke();
  }
  // shadow inside the bag, darker the further in
  const dg = ctx.createLinearGradient(200, 0, 330, 0);
  dg.addColorStop(0, "rgba(52,46,38,0.72)"); dg.addColorStop(0.75, "rgba(52,46,38,0.62)"); dg.addColorStop(0.92, "rgba(52,46,38,0.3)"); dg.addColorStop(1, "rgba(52,46,38,0.12)");
  ctx.fillStyle = dg; ctx.fillRect(200, -222, 130, 446);
  ctx.restore();

  // turned corner: its two free edges are z = 100 (the closed end) and x = -210 (the side seam)
  const fw = Math.round(120 * FLAP.s);
  cloth(ctx, FLAP.x, FLAP.y, fw, fw, -330, 100, FLAP.s, {
    dirt: (x, z) => Math.min(z - 100, -210 - x) + 3,
    shade: (x, z) => 0.22 * smooth(22, 0, Math.abs((x + 330) - (z - 100)) * Math.SQRT1_2 - 6),
  });
  ctx.save(); ctx.beginPath(); ctx.rect(FLAP.x, FLAP.y, fw, fw); ctx.clip();
  ctx.translate(FLAP.x + 330 * FLAP.s, FLAP.y - 100 * FLAP.s); ctx.scale(FLAP.s, FLAP.s);
  stitch(ctx, [[-320, 111], [-221, 111], [-221, 208]]);
  ctx.restore();
  return c;
}

// fine weave, small wrinkles, hem step and stitch grooves, as a normal map
function paintNormal() {
  const h = document.createElement("canvas"); h.width = h.height = TEX;
  const ctx = h.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "rgb(128,128,128)"; ctx.fillRect(0, 0, TEX, TEX);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, TEX, Math.round(440 * S)); ctx.clip();
  ctx.translate(330 * S, 220 * S); ctx.scale(S, S);
  ctx.lineCap = "round";
  // soft wrinkles that fan from the pinches, the slit ends and the mouth
  const r = rng(31);
  const fan = (x, z, a0, spread, n, len) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / (n - 1) - 0.5) * spread + (r() - 0.5) * 0.2, L = len * (0.6 + r() * 0.6), bend = (r() - 0.5) * L * 0.3;
      for (let k = 0; k < 12; k++) {
        const t0 = k / 12, t1 = (k + 1) / 12;
        const at = t => [x + Math.cos(a) * L * t - Math.sin(a) * bend * Math.sin(Math.PI * t), z + Math.sin(a) * L * t + Math.cos(a) * bend * Math.sin(Math.PI * t)];
        ctx.strokeStyle = `rgba(255,255,255,${0.4 * Math.sin(Math.PI * (t0 + t1) / 2)})`;
        ctx.lineWidth = 7 * (1 - t0 * 0.7);
        ctx.filter = "blur(3px)";
        ctx.beginPath(); ctx.moveTo(...at(t0)); ctx.lineTo(...at(t1)); ctx.stroke();
      }
    }
  };
  fan(-205, -66, -0.45, 1.3, 4, 95);
  fan(-200, 145, -0.65, 1.1, 4, 90);
  fan(25, 170, -0.5, 1.0, 3, 75);
  fan(232, -105, 2.75, 1.2, 4, 90);
  fan(244, 20, 3.1, 1.4, 4, 80);
  fan(44, 214, 3.9, 0.9, 3, 55);
  ctx.filter = "blur(2px)";
  ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.fillRect(249, -222, 84, 446);
  ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 3;
  for (const x of [257, 317]) { ctx.beginPath(); ctx.moveTo(x, -222); ctx.lineTo(x, 222); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(244, -209); ctx.lineTo(-318, -209); ctx.lineTo(-318, 92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-206, 209); ctx.lineTo(42, 209); ctx.stroke();
  ctx.filter = "none";
  ctx.restore();

  const src = ctx.getImageData(0, 0, TEX, TEX).data;
  const H = new Float32Array(TEX * TEX);
  for (let v = 0; v < TEX; v++) for (let u = 0; u < TEX; u++) {
    const i = v * TEX + u;
    H[i] = (src[i * 4] - 128) / 127 * 2.6 + (vnoise(u / 1.7, v / 1.7) - 0.5) * 0.7 + (fbm(u / 38, v / 38) - 0.5) * 2.2;
  }
  const out = document.createElement("canvas"); out.width = out.height = TEX;
  const o = out.getContext("2d");
  const img = o.createImageData(TEX, TEX), D = img.data;
  for (let v = 0; v < TEX; v++) for (let u = 0; u < TEX; u++) {
    const i = v * TEX + u;
    const dx = H[v * TEX + Math.min(TEX - 1, u + 1)] - H[v * TEX + Math.max(0, u - 1)];
    const dy = H[Math.min(TEX - 1, v + 1) * TEX + u] - H[Math.max(0, v - 1) * TEX + u];
    const nx = -dx * 0.55, ny = dy * 0.55, l = Math.hypot(nx, ny, 1);
    D[i * 4] = 128 + 127 * nx / l; D[i * 4 + 1] = 128 + 127 * ny / l; D[i * 4 + 2] = 128 + 127 / l; D[i * 4 + 3] = 255;
  }
  o.putImageData(img, 0, 0);
  return out;
}

export default function make() {
  const map = new THREE.CanvasTexture(paintColour());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(paintNormal());
  normalMap.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.94, metalness: 0, side: THREE.DoubleSide });
  mat.name = "cotton";

  const group = new THREE.Group();
  group.name = "pillowcase";
  const parts = { "top layer": topLayer(), "hem": topLip(), "bottom layer": bottomLayer(), "turned corner": flap() };
  for (const [name, g] of Object.entries(parts)) {
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
