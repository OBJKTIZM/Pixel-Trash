import * as THREE from "three";

// Coir doormat, 600 x 400 x 18 mm, rubber backed. Front (+Z) is the near side of the word.
const HW = 0.3, HD = 0.2, T = 0.018, TRUB = 0.006, FRINGE = 0.0032;
const S = 1024, TOPH = 683;          // texture: top face 0..683, edge strips, then underside
const ROW0 = 690, ROWH = 36, ROWS = 4;
const BOT = { x: 0, y: 862, w: 240, h: 160 };
const PXM = 1024 / 0.6;              // px per metre on top

// ---------- plan of the mat: name -> [x, z, thickness, warp] ----------
const P = {
  B0: [-0.300, -0.188, T, 0.0015], B1: [-0.288, -0.200, T, 0.0015], B2: [-0.050, -0.200, T, 0.0050],
  B4: [0.288, -0.200, T, 0.000], B5: [0.300, -0.188, T, 0.000],
  Fr: [0.300, 0.025, T, 0.0015], Ff: [0.125, 0.200, T, 0.000], FM: [-0.060, 0.200, T, 0.0025],
  I1: [-0.165, -0.065, T, 0.002], I2: [0.090, -0.075, 0.0172, 0.002], I4: [-0.075, 0.050, 0.0140, 0.001], I5: [0.090, 0.055, 0.0140, 0.001],
  // bald corner: pile edge (bf K1 K2 bl) and the rubber just beyond it (bf2 K12 K22 bl2)
  bf: [-0.180, 0.200, 0.0172, 0], K1: [-0.222, 0.158, 0.0168, 0], K2: [-0.258, 0.140, 0.0172, 0], bl: [-0.300, 0.092, T, 0],
  bf2: [-0.190, 0.200, TRUB, 0], K12: [-0.229, 0.166, TRUB, 0], K22: [-0.264, 0.148, TRUB, 0], bl2: [-0.300, 0.102, TRUB, 0],
  c1: [-0.288, 0.200, TRUB, 0], c2: [-0.300, 0.188, TRUB, 0],
};
// curled corner (front right): rings parallel to the fold line
const FOLD = 0.175, ring = a => [[HW - a, HD], [HW, HD - a]];
[["r1", 0.122], ["r2", 0.070], ["tp", 0.022]].forEach(([n, a]) => {
  const [f, r] = ring(a); P[n + "f"] = [f[0], f[1], T, 0]; P[n + "r"] = [r[0], r[1], T, 0];
});

// the plan above is drawn with the curl on the right; mirror it so the curl sits front left, seen in profile
for (const k in P) P[k][0] = -P[k][0];

// bend everything past the fold line up, along the diagonal
function place(x, z, h) {
  const s = FOLD - ((HW + x) + (HD - z));
  if (s <= 1e-9) return new THREE.Vector3(x, h, z);
  const d = s / Math.SQRT2, dmax = FOLD / Math.SQRT2, n = Math.SQRT1_2;
  const th = t => 1.18 * Math.pow(t / dmax, 1.35);
  let run = 0, rise = 0; const N = 80;
  for (let i = 0; i < N; i++) { const a = th((i + 0.5) / N * d); run += Math.cos(a) * d / N; rise += Math.sin(a) * d / N; }
  const a = th(d), along = run - Math.sin(a) * h - d;
  return new THREE.Vector3(x - n * along, rise + Math.cos(a) * h, z + n * along);
}
const top = k => { const p = P[k]; return place(p[0], p[1], p[3] + p[2]); };
const bot = k => { const p = P[k]; return place(p[0], p[1], p[3]); };

// ---------- mesh ----------
function geometry() {
  const pos = [], nor = [], uv = [];
  const topUV = k => [(P[k][0] + HW) / 0.6, 1 - (P[k][1] + HD) * PXM / S];
  const botUV = k => [(BOT.x + (P[k][0] + HW) / 0.6 * BOT.w) / S, 1 - (BOT.y + (HD - P[k][1]) / 0.4 * BOT.h) / S];

  // one smoothing group of faces, wound to face up (or down) in plan
  function group(tris, get, uvf, up) {
    const sum = {}, list = tris.map(t => {
      let [a, b, c] = t;
      const ny = (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]) - (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]);
      if ((ny > 0) !== up) [b, c] = [c, b];
      const A = get(a), n = get(b).sub(A).cross(get(c).sub(A));
      [a, b, c].forEach(k => (sum[k] ||= new THREE.Vector3()).add(n));
      return [a, b, c];
    });
    list.forEach(t => t.forEach(k => {
      const p = get(k), n = sum[k].clone().normalize();
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(...uvf(k));
    }));
  }
  const q = s => s.split(" ").map(t => t.split(","));
  const curl = q("Ff,r1f,r1r Ff,r1r,Fr r1f,r2f,r2r r1f,r2r,r1r r2f,tpf,tpr r2f,tpr,r2r");
  group(q("B0,B1,I1 B1,B2,I1 B2,I2,I1 B2,B4,I2 B4,B5,I2 B5,Fr,I2 Fr,I5,I2 Fr,Ff,I5 Ff,FM,I4 Ff,I4,I5 I5,I4,I2 I4,I1,I2 FM,bf,I4 bf,K1,I4 K1,K2,I4 K2,I1,I4 K2,bl,I1 bl,B0,I1").concat(curl), top, topUV, true);
  group(q("bf,bf2,K12 bf,K12,K1 K1,K12,K22 K1,K22,K2 K2,K22,bl2 K2,bl2,bl"), top, topUV, true);
  group(q("bf2,c1,K12 c1,c2,K12 c2,K22,K12 c2,bl2,K22"), top, topUV, true);
  group(q("B0,B1,B2 B2,B4,B5 B2,B5,Fr B2,Fr,Ff B2,Ff,FM B0,B2,bl bl,B2,FM bl,FM,bf bl,bf,bf2 bl,bf2,bl2 bl2,bf2,c1 bl2,c1,c2").concat(curl), bot, botUV, false);

  // edge wall; coir stands a little proud of the top face, cut ragged by the texture's alpha
  const out = "B0 B1 B2 B4 B5 Fr r1r r2r tpr tpf r2f r1f Ff FM bf bf2 c1 c2 bl2 bl".split(" ").reverse();
  const N = out.length;
  const segN = out.map((k, i) => {
    const a = bot(k), b = bot(out[(i + 1) % N]);
    return new THREE.Vector3(b.z - a.z, 0, -(b.x - a.x)).normalize();
  });
  const vN = (i, seg) => {   // smooth across gentle turns, hard at real corners
    const other = segN[(seg === i ? i - 1 + N : i) % N];
    return segN[seg].dot(other) > 0.6 ? segN[seg].clone().add(other).normalize() : segN[seg];
  };
  const bald = new Set(["bf2", "c1", "c2", "bl2"]);
  const wall = k => {
    const lo = bot(k), hi = top(k), rub = bald.has(k);
    const dir = hi.clone().sub(lo).normalize();
    if (!rub) hi.addScaledVector(dir, FRINGE);
    return { lo, hi, v: rub ? TRUB / (T + FRINGE) : 1 };
  };
  let row = 0, px = 2;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a = P[out[i]], b = P[out[j]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * PXM;
    if (px + len > S - 2) { row = (row + 1) % ROWS; px = 2; }
    const A = wall(out[i]), B = wall(out[j]), u0 = px / S, u1 = (px + len) / S;
    px += len;
    const y0 = ROW0 + row * (ROWH + 6) + ROWH, V = f => 1 - (y0 - f * ROWH) / S;
    const na = vN(i, i), nb = vN(j, i);
    const vs = [[A.lo, na, u0, V(0)], [B.lo, nb, u1, V(0)], [B.hi, nb, u1, V(B.v)], [A.hi, na, u0, V(A.v)]];
    let order = [0, 1, 2, 0, 2, 3];
    const fn = vs[1][0].clone().sub(vs[0][0]).cross(vs[2][0].clone().sub(vs[0][0]));
    if (fn.dot(segN[i]) < 0) order = [0, 2, 1, 0, 3, 2];
    order.forEach(o => { const [p, n, u, v] = vs[o]; pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, v); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeBoundingBox();
  g.translate(0, -g.boundingBox.min.y, 0);
  return g;
}

// ---------- paint ----------
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 17, y * 2.1 + 5) * 0.3 + vnoise(x * 4.7 + 3, y * 4.7 + 29) * 0.15;
const clamp = t => t < 0 ? 0 : t > 1 ? 1 : t;
const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (c, d, t) => { for (let i = 0; i < 3; i++) c[i] += (d[i] - c[i]) * t; };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

// short fibres as a signed value field, -1..1
function fibres(w, h, count, len, wide, seed, angle) {
  const c = canvas(w, h), g = c.getContext("2d"), r = rng(seed);
  g.fillStyle = "rgb(128,128,128)"; g.fillRect(0, 0, w, h);
  g.lineCap = "round"; g.lineWidth = wide;
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h, a = angle(x, y, r), l = len * (0.5 + r()), v = r() < 0.5 ? 0 : 255;
    g.strokeStyle = `rgba(${v},${v},${v},0.6)`;
    g.beginPath(); g.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); g.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); g.stroke();
  }
  const d = g.getImageData(0, 0, w, h).data, f = new Float32Array(w * h);
  for (let i = 0; i < f.length; i++) f[i] = (d[i * 4] - 128) / 127;
  return f;
}

// the invented greeting, drawn as strokes so it needs no font
function wordMask() {
  const c = canvas(S, TOPH), g = c.getContext("2d");
  g.strokeStyle = "#fff"; g.lineWidth = 34; g.lineCap = "butt"; g.lineJoin = "round"; g.miterLimit = 2;
  const H = 188, gap = 36, widths = { W: 196, E: 104, L: 96, O: 150 };
  const word = ["W", "E", "L", "L", "O"];
  const total = word.reduce((s, ch) => s + widths[ch], 0) + gap * (word.length - 1);
  let x = (S - total) / 2; const y = (TOPH - H) / 2 - 4, t = 17;
  const line = pts => { g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b)); g.stroke(); };
  for (const ch of word) {
    const w = widths[ch];
    if (ch === "W") line([[16, 0], [w * 0.27, H - t], [w / 2, H * 0.3], [w * 0.73, H - t], [w - 16, 0]]);
    if (ch === "E") { line([[w, t], [t, t], [t, H - t], [w, H - t]]); line([[t, H * 0.49], [w - 14, H * 0.49]]); }
    if (ch === "L") line([[t, 0], [t, H - t], [w, H - t]]);
    if (ch === "O") { g.beginPath(); g.ellipse(x + w / 2, y + H / 2, w / 2 - t, H / 2 - t, 0, 0, 7); g.stroke(); }
    x += w + gap;
  }
  const d = g.getImageData(0, 0, S, TOPH).data, m = new Float32Array(S * TOPH);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255;
  return m;
}

function textures() {
  const col = canvas(S, S), cg = col.getContext("2d");
  const img = cg.createImageData(S, S), px = img.data;
  const hgt = new Float32Array(S * S);
  const set = (x, y, c, a = 255) => { const i = (y * S + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = a; };

  const COIR = [126, 98, 70], PALE = [156, 131, 100], INK = [52, 45, 39], MUD = [82, 70, 58], CRUST = [112, 100, 83], RUB = [42, 40, 38];
  // fibres stand every which way on the sound pile and lie flattened across the worn middle
  const tuft = fibres(S, TOPH, 46000, 7, 1.8, 11, (x, y, r) => r() * Math.PI);
  const flat = fibres(S, TOPH, 16000, 11, 2.0, 23, (x, y, r) => (vnoise(x / 90, y / 90) - 0.5) * 1.6 + (r() - 0.5) * 0.5);
  const word = wordMask();

  // pile edge of the bald corner, in mat millimetres
  const edge = ["bf2", "K12", "K22", "bl2"].map(k => [(P[k][0] + HW) * 1000, (P[k][1] + HD) * 1000]);
  const lineDist = (x, y) => {   // + inside the bald corner
    const pts = [[edge[0][0] - 6, 406], ...edge, [606, edge[3][1] - 6]];
    let best = 1e9, side = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
      const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      if (d < best) { best = d; side = dx * (y - ay) - dy * (x - ax); }
    }
    return side > 0 ? best : -best;
  };

  const CRACKS = [[236, 292, 272, 246], [272, 246, 268, 222], [404, 182, 362, 204], [362, 204, 346, 232], [338, 132, 330, 168]];
  for (let y = 0; y < TOPH; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, mx = x / PXM * 1000, my = y / PXM * 1000;   // mm from back-left corner
    const inset = Math.min(mx, 600 - mx, my, 400 - my);

    // where feet wiped: a lopsided patch, ragged at its edge
    const ex = (mx - 292) / 172, ey = (my - 222) / 122;
    const reach = Math.hypot(ex, ey) + (fbm(mx / 46, my / 46) - 0.5) * 0.9 + (fbm(mx / 13, my / 13) - 0.5) * 0.3;
    const worn = 1 - smooth(0.72, 1.18, reach);

    const slow = (fbm(mx / 85 + 9, my / 85 + 2) - 0.5);
    const c = COIR.slice();
    mix(c, [128, 108, 84], smooth(0.45, 0.75, fbm(mx / 140 + 31, my / 140)));   // greyed by weather
    const nap = tuft[i] * (1 - worn) + flat[i] * worn * 0.65;
    const k = 1 + slow * 0.17 + nap * 0.13 + (hash(x >> 1, y >> 1) - 0.5) * 0.09;
    for (let j = 0; j < 3; j++) c[j] *= k;
    let h = tuft[i] * (1 - worn) * 1.0 + flat[i] * worn * 0.4 - worn * 0.5;

    // faded black border and word, dyed into the fibre
    const wob = (fbm(mx / 9, my / 9) - 0.5) * 4;
    const band = smooth(22.5, 26, inset + wob) * (1 - smooth(52, 55.5, inset + wob));
    const fade = 0.9 - 0.42 * smooth(0.42, 0.72, fbm(mx / 70 + 4, my / 70 + 8));
    const ink = [INK[0], INK[1], INK[2]]; for (let j = 0; j < 3; j++) ink[j] *= 1 + nap * 0.2;
    mix(c, ink, band * fade * (1 - worn * 0.7));
    const gone = 1 - smooth(0.62, 1.38, reach);     // the word is nearly rubbed out in the middle
    const speck = smooth(0.3, 0.75, fbm(mx / 7 + 50, my / 7));
    const letter = word[i] * (0.94 - 0.14 * speck);
    mix(c, ink, letter * (1 - gone * (0.42 + 0.34 * speck)));

    // worn pile: paler, greyer, then mud trodden into it
    mix(c, [136, 120, 98], worn * 0.25);
    const spread = Math.hypot((mx - 304) / 146, (my - 214) / 100)
      + (fbm(mx / 52 + 70, my / 52 + 11) - 0.5) * 1.15 + (fbm(mx / 15, my / 15 + 40) - 0.5) * 0.5 + (vnoise(mx / 4.5, my / 4.5) - 0.5) * 0.22;
    const cake = 1 - smooth(0.70, 1.08, spread);
    const mud = MUD.slice();
    mix(mud, CRUST, smooth(0.40, 0.72, fbm(mx / 46 + 5, my / 46 + 90)));
    for (let j = 0; j < 3; j++) mud[j] *= 1 + (hash(x >> 1, y >> 1) - 0.5) * 0.10 + tuft[i] * 0.05 + (fbm(mx / 8, my / 8) - 0.5) * 0.16;
    mix(c, mud, cake * (0.96 - 0.3 * Math.max(0, nap) * (1 - cake)));
    // trodden crumbs thrown off the edge of the cake
    mix(c, MUD, (1 - smooth(1.0, 1.55, spread)) * (1 - cake) * smooth(0.60, 0.78, vnoise(mx / 6.5 + 4, my / 6.5)) * 0.6);
    const rim = smooth(0.06, 0.35, cake) * (1 - smooth(0.35, 0.8, cake)) * smooth(0.42, 0.68, fbm(mx / 55, my / 55 + 33));
    mix(c, [62, 50, 39], rim * 0.7);
    for (const [ax, ay, bx, by] of CRACKS) {
      const dx = bx - ax, dy = by - ay, t = clamp(((mx - ax) * dx + (my - ay) * dy) / (dx * dx + dy * dy));
      const j = (fbm(mx / 10 + ax, my / 10) - 0.5) * 9;
      const line = (1 - smooth(0.3, 1.5, Math.hypot(mx + j - ax - dx * t, my + j - ay - dy * t) + t * 1.2)) * cake;
      mix(c, [50, 41, 33], line * 0.75); h -= line * 2;
    }
    mix(c, ink, letter * cake * (0.44 - 0.2 * speck));   // the word still ghosts through
    mix(c, [110, 94, 74], worn * (1 - cake) * 0.28);
    h = h * (1 - cake * 0.85) + cake * (1.2 + fbm(mx / 11, my / 11) * 4.0 + vnoise(mx / 4, my / 4) * 0.9);

    // cut edge of the pile: tips catch the light, a soft shade just inside
    mix(c, PALE, (1 - smooth(1.5, 7, inset + wob)) * 0.25);
    mix(c, [84, 66, 46], smooth(4, 9, inset + wob) * (1 - smooth(9, 17, inset + wob)) * 0.22);

    // bald corner: tufts pulled out, black rubber left
    const d = lineDist(mx, my) + (fbm(mx / 11 + 8, my / 11) - 0.5) * 17 + tuft[i] * 3.5;
    if (d > -16) {
      mix(c, [112, 88, 62], smooth(-16, -5, d) * 0.5);
      const bare = smooth(-2.5, 1.5, d);
      const r = RUB.slice(), dimple = vnoise(mx / 4.2, my / 4.2);
      for (let j = 0; j < 3; j++) r[j] *= 1 + (dimple - 0.5) * 0.3 + slow * 0.25;
      mix(r, [88, 76, 62], smooth(0.5, 0.8, fbm(mx / 24, my / 24 + 60)) * 0.55);   // dust
      mix(r, [130, 104, 72], smooth(0.55, 0.9, tuft[i]) * smooth(0.45, 0.7, fbm(mx / 15, my / 15 + 2)) * 0.8);   // stubs of fibre
      mix(r, [20, 18, 16], (1 - smooth(1, 9, d)) * 0.6);   // shade under the pile
      mix(c, r, bare);
      h = h * (1 - bare) + bare * (dimple * 0.7 - 1);
    }
    set(x, y, c); hgt[i] = h;
  }

  // edge strips: rubber sole, cut coir, ragged tips
  for (let row = 0; row < ROWS; row++) {
    const y0 = ROW0 + row * (ROWH + 6);
    const up = fibres(S, ROWH + 6, 2600, 11, 1.9, 101 + row, (x, y, r) => Math.PI / 2 + (r() - 0.5) * 0.7);
    for (let y = -3; y < ROWH + 3; y++) for (let x = 0; x < S; x++) {
      const i = (y + 3) * S + x, mm = (ROWH - y) / ROWH * (T + FRINGE) * 1000;   // height above the sole
      const c = COIR.slice();
      mix(c, [84, 66, 46], 1 - smooth(6, 14, mm));
      mix(c, PALE, smooth(14, 18, mm) * 0.35);
      const k = 1 + up[i] * 0.3 + (vnoise(x / 60, row * 9) - 0.5) * 0.18 + (hash(x >> 1, (y + y0) >> 1) - 0.5) * 0.1;
      for (let j = 0; j < 3; j++) c[j] *= k;
      const sole = 1 - smooth(4.6, 6.2, mm + (vnoise(x / 7, row) - 0.5) * 1.6);
      const r = RUB.slice(); for (let j = 0; j < 3; j++) r[j] *= 1 + (vnoise(x / 5, y / 5) - 0.5) * 0.3 + (mm > 3.5 ? 0.18 : 0);
      mix(c, r, sole);
      const tip = 17.4 + vnoise(x / 3.3, row * 31) * 3.0 + (vnoise(x / 19, row * 7) - 0.5) * 1.4;
      set(x, y0 + y, c, mm > tip ? 0 : 255);
      hgt[(y0 + y) * S + x] = up[i] * 0.9 * (1 - sole);
    }
  }

  // underside: moulded rubber
  for (let y = BOT.y - 4; y < S; y++) for (let x = 0; x < BOT.w + 6; x++) {
    const c = RUB.slice(), n = 1 + (vnoise(x / 2.2, y / 2.2) - 0.5) * 0.28 + (fbm(x / 30, y / 30) - 0.5) * 0.3;
    for (let j = 0; j < 3; j++) c[j] *= n * 1.06;
    mix(c, [96, 82, 64], smooth(0.48, 0.8, fbm(x / 38 + 3, y / 38 + 41)) * 0.6);
    set(x, y, c); hgt[y * S + x] = vnoise(x / 2.2, y / 2.2);
  }
  cg.putImageData(img, 0, 0);

  const nrm = canvas(S, S), ng = nrm.getContext("2d"), nd = ng.createImageData(S, S);
  const at = (x, y) => hgt[Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * 0.55, ny = (at(x, y + 1) - at(x, y - 1)) * 0.55;
    const l = Math.hypot(nx, ny, 1), i = (y * S + x) * 4;
    nd.data[i] = 128 + 127 * nx / l; nd.data[i + 1] = 128 + 127 * ny / l; nd.data[i + 2] = 128 + 127 / l; nd.data[i + 3] = 255;
  }
  ng.putImageData(nd, 0, 0);
  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nrm); normalMap.anisotropy = 8;
  return { map, normalMap };
}

export default function make() {
  const { map, normalMap } = textures();
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.97, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  mat.name = "coir";
  const mesh = new THREE.Mesh(geometry(), mat);
  mesh.name = "doormat";
  const group = new THREE.Group();
  group.name = "doormat";
  group.add(mesh);
  return group;
}
