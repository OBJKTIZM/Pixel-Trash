import * as THREE from "three";

const TAU = Math.PI * 2, D2R = Math.PI / 180;
const S = 1024;                       // atlas size
const DENT = { th: -62 * D2R, y: 0.175, depth: 0.029, half: 50 * D2R, lo: 0.12, hi: 0.16 };
const LID = { x: 0.004, y: 0.5816, rz: 1.5 * D2R, rx: -0.5 * D2R };

// ---------- shape ----------
const R = (r, n) => r * (1 + (1 - Math.cos(Math.PI / n)) / 2); // keep average width
// outer wall profile, bottom to top: [radius, y]
const OUT = [[0.178, 0], [0.170, 0.045], [0.170, 0.400], [0.100, 0.497], [0.100, 0.540], [0.128, 0.578]];
const ARC = [0];
for (let i = 1; i < OUT.length; i++) ARC.push(ARC[i - 1] + Math.hypot(OUT[i][0] - OUT[i - 1][0], OUT[i][1] - OUT[i - 1][1]));
const ARCL = ARC[ARC.length - 1];

function dent(th, y) {
  let a = th - DENT.th; a = Math.atan2(Math.sin(a), Math.cos(a));
  const u = a / DENT.half, v = (y - DENT.y) / (y < DENT.y ? DENT.lo : DENT.hi);
  const q = u * u + v * v;
  return q >= 1 ? 0 : DENT.depth * Math.pow(1 - q, 1.5);
}

// ---------- atlas regions (canvas pixels) ----------
const A = { y: 0, h: 618 }, IN = { y: 624, h: 88 }, BR = { y: 718, h: 28 };
const TOP = { x: 0, y: 752, w: 268, rad: 0.142 }, HN = { x: 280, y: 752, w: 512, f: 40 }, BOT = { x: 800, y: 752, w: 220, rad: 0.18 }, FLAT = { x: 290, y: 930, w: 120, h: 60 };
const uvp = (px, py) => [px / S, 1 - py / S];
const uvWall = (th, s) => uvp(th / TAU * S, A.y + A.h - s / ARCL * A.h);
const INTOP = 0.603, INBOT = 0.495;
const uvIn = (th, y) => uvp(th / TAU * S, IN.y + (INTOP - y) / (INTOP - INBOT) * IN.h);
const uvBr = (th, t) => uvp(th / TAU * S, BR.y + 2 + (1 - t) * (BR.h - 4));
const uvTop = (x, z) => uvp(TOP.x + (x / TOP.rad / 2 + 0.5) * TOP.w, TOP.y + (z / TOP.rad / 2 + 0.5) * TOP.w);
const uvBot = (x, z) => uvp(BOT.x + (x / BOT.rad / 2 + 0.5) * BOT.w, BOT.y + (z / BOT.rad / 2 + 0.5) * BOT.w);
const uvFlat = (x, z) => uvp(FLAT.x + (x / 0.3 + 0.5) * FLAT.w, FLAT.y + (z / 0.3 + 0.5) * FLAT.h);

// ---------- mesh helpers ----------
class Buf {
  constructor() { this.p = []; this.n = []; this.t = []; }
  tri(a, b, c) { for (const v of [a, b, c]) { this.p.push(...v.p); this.n.push(...v.n); this.t.push(...v.t); } }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m;
  }
}
const ring = (n, off = 0) => Array.from({ length: n }, (_, i) => ((off + i * 360 / n) % 360 + 360) % 360).sort((a, b) => a - b).map(d => d * D2R);
const pnorm = (a, b) => { const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy); return [dy / l, -dr / l]; };
const mix2 = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
const vert = (th, r, y, nn, t) => ({ p: [r * Math.sin(th), y, r * Math.cos(th)], n: [nn[0] * Math.sin(th), nn[1], nn[0] * Math.cos(th)], t });
// band from ring a (first in profile order) to ring b; uv(th, which, x, z)
function band(buf, a, b, uv) {
  const na = a.ang.length, nb = b.ang.length;
  const at = (R_, i) => R_.ang[i % R_.ang.length] + (i >= R_.ang.length ? TAU : 0);
  const mk = (R_, i, k) => { const th = at(R_, i); const x = R_.r * Math.sin(th), z = R_.r * Math.cos(th); return vert(th, R_.r, R_.y, R_.nn, uv(th, k, x, z)); };
  let i = 0, j = 0;
  while (i < na || j < nb) {
    if (j >= nb || (i < na && at(a, i + 1) <= at(b, j + 1))) { buf.tri(mk(a, i, 0), mk(a, i + 1, 0), mk(b, j, 1)); i++; }
    else { buf.tri(mk(a, i, 0), mk(b, j + 1, 1), mk(b, j, 1)); j++; }
  }
}
function cap(buf, ang, r, y, up, uv) {
  const v = ang.map(th => { const x = r * Math.sin(th), z = r * Math.cos(th); return { p: [x, y, z], n: [0, up ? 1 : -1, 0], t: uv(x, z) }; });
  // zigzag fill, no slivers
  let lo = 0, hi = v.length - 1, flip = true;
  while (hi - lo > 1) {
    const tri = flip ? [v[lo], v[lo + 1], v[hi]] : [v[lo], v[hi - 1], v[hi]];
    if (up) buf.tri(...tri); else buf.tri(tri[0], tri[2], tri[1]);
    if (flip) lo++; else hi--; flip = !flip;
  }
}

// ---------- can body ----------
function body(mat) {
  const b = new Buf();
  const dd = DENT.th / D2R;
  // 12 body columns, one down the dent's deepest line; it and its neighbours get two corners, so the dent bends in softly
  const cols = [];
  for (let k = 0; k < 12; k++) cols.push({ d: dd + k * 30, ys: k === 0 || k === 1 || k === 11 ? [0.125, 0.22] : [] });
  for (const c of cols) c.th = ((c.d % 360 + 360) % 360) * D2R;
  cols.sort((p, q) => p.th - q.th);
  const bodyAng = cols.map(c => c.th);
  const Rb = R(0.170, 12);
  const low = 0.045, high = 0.400;
  const cone = pnorm(OUT[2], OUT[3]);
  const nTop = mix2([1, 0], [1, 0.3]), nSh = mix2([1, 0], cone);

  const Rf = R(0.178, 14), foot = ring(14, 4);
  const wall = i => (th, k) => uvWall(th, ARC[i + k]);
  cap(b, foot, Rf, 0, false, uvBot);
  const n0 = pnorm(OUT[0], OUT[1]);
  band(b, { ang: foot, r: Rf, y: 0, nn: n0 }, { ang: bodyAng, r: Rb, y: low, nn: n0 }, wall(0));

  // dented wall
  const vtx = (th, y) => {
    const r = Rb - dent(th, y), e = 0.004;
    const drt = -(dent(th + e, y) - dent(th - e, y)) / (2 * e);
    const dry = -(dent(th, y + e) - dent(th, y - e)) / (2 * e);
    const s = Math.sin(th), c = Math.cos(th);
    let n = new THREE.Vector3(r * s - drt * c, -r * dry, r * c + drt * s).normalize();
    if (y === high) n.set(nTop[0] * s, nTop[1], nTop[0] * c);
    if (y === low) n.set(s, 0, c);
    const sArc = ARC[1] + (y - low) / (high - low) * (ARC[2] - ARC[1]);
    return { p: [r * s, y, r * c], n: n.toArray(), t: uvWall(th, sArc) };
  };
  for (let i = 0; i < cols.length; i++) {
    const L = cols[i], Q = cols[(i + 1) % cols.length];
    const tl = L.th, tr = Q.th + (i === cols.length - 1 ? TAU : 0);
    const ly = [low, ...L.ys, high], ry = [low, ...Q.ys, high];
    let a = 0, c = 0;
    while (a < ly.length - 1 || c < ry.length - 1) {
      if (c >= ry.length - 1 || (a < ly.length - 1 && ly[a + 1] <= ry[c + 1])) { b.tri(vtx(tl, ly[a]), vtx(tr, ry[c]), vtx(tl, ly[a + 1])); a++; }
      else { b.tri(vtx(tl, ly[a]), vtx(tr, ry[c]), vtx(tr, ry[c + 1])); c++; }
    }
  }

  // shoulder, neck, mouth
  const s10 = ring(10, 90), m14 = ring(14, 0), i8 = ring(8, 90);
  const rn = R(0.100, 10), rm = R(0.128, 14), flare = pnorm(OUT[4], OUT[5]);
  band(b, { ang: bodyAng, r: Rb, y: high, nn: nSh }, { ang: s10, r: rn, y: 0.497, nn: cone }, wall(2));
  band(b, { ang: s10, r: rn, y: 0.497, nn: [1, 0] }, { ang: s10, r: rn, y: 0.540, nn: mix2([1, 0], flare) }, wall(3));
  band(b, { ang: s10, r: rn, y: 0.540, nn: mix2([1, 0], flare) }, { ang: m14, r: rm, y: 0.578, nn: flare }, wall(4));
  // lip and inside, only as deep as it shows
  band(b, { ang: m14, r: rm, y: 0.578, nn: [0, 1] }, { ang: i8, r: 0.105, y: 0.580, nn: [0, 1] }, (th, k) => uvIn(th, k ? 0.580 : INTOP));
  const ni = pnorm([0.105, 0.580], [0.086, INBOT]);
  band(b, { ang: i8, r: 0.105, y: 0.580, nn: ni }, { ang: i8, r: 0.086, y: INBOT, nn: ni }, (th, k) => uvIn(th, k ? INBOT : 0.579));
  cap(b, i8, 0.086, INBOT, true, (x, z) => uvIn(Math.PI, INBOT));
  return b.mesh(mat, "can");
}

// ---------- lid ----------
function lid(mat) {
  const b = new Buf();
  const b14 = ring(14, 0), t10 = ring(10, 0), t8 = ring(8, 0), p8 = ring(8, 90);
  const P = [[R(0.140, 14), 0], [R(0.137, 14), 0.013], [R(0.100, 10), 0.034], [R(0.052, 8), 0.049]];
  const e = pnorm(P[0], P[1]), d1 = pnorm(P[1], P[2]), d2 = pnorm(P[2], P[3]);
  band(b, { ang: b14, r: P[0][0], y: 0, nn: e }, { ang: b14, r: P[1][0], y: P[1][1], nn: e }, (th, k) => uvBr(th, k));
  const top = (th, k, x, z) => uvTop(x, z);
  band(b, { ang: b14, r: P[1][0], y: P[1][1], nn: d1 }, { ang: t10, r: P[2][0], y: P[2][1], nn: mix2(d1, d2) }, top);
  band(b, { ang: t10, r: P[2][0], y: P[2][1], nn: mix2(d1, d2) }, { ang: t8, r: P[3][0], y: P[3][1], nn: mix2(d2, [0, 1]) }, top);
  cap(b, t8, P[3][0], P[3][1], true, uvTop);
  // underside and the plug that sits in the mouth
  const flat = (th, k, x, z) => uvFlat(x, z);
  band(b, { ang: p8, r: 0.087, y: 0, nn: [0, -1] }, { ang: b14, r: P[0][0], y: 0, nn: [0, -1] }, flat);
  band(b, { ang: p8, r: 0.083, y: -0.030, nn: [1, 0] }, { ang: p8, r: 0.087, y: 0, nn: [1, 0] }, (th, k) => uvFlat(0.1 * Math.sin(th), k ? 0.1 : -0.1));
  cap(b, p8, 0.083, -0.030, false, uvFlat);
  const m = b.mesh(mat, "lid");
  m.position.set(LID.x, LID.y, 0); m.rotation.set(LID.rx, 0, LID.rz);
  return m;
}

// ---------- handles: a bent strap, path in [radius, y] ----------
const HPATH = [[0.1003, 0.532], [0.155, 0.546], [0.184, 0.522], [0.185, 0.474], [0.143, 0.431]];
const HW = 0.016, HT = 0.0048;
const HLEN = [0];
for (let i = 1; i < HPATH.length; i++) HLEN.push(HLEN[i - 1] + Math.hypot(HPATH[i][0] - HPATH[i - 1][0], HPATH[i][1] - HPATH[i - 1][1]));
function handle(mat, side, name) {
  const b = new Buf();
  const N = HPATH.map((p, i) => {
    const a = i > 0 ? pnorm(HPATH[i - 1], p) : null, c = i < HPATH.length - 1 ? pnorm(p, HPATH[i + 1]) : null;
    if (!a) return { n: c, k: 1 }; if (!c) return { n: a, k: 1 };
    const m = mix2(a, c); return { n: m, k: 1 / (m[0] * a[0] + m[1] * a[1]) };
  });
  // corners of the section at each joint: outer(+n) / inner(-n), front(+z) / back(-z)
  const pt = (i, o, z) => { const q = HPATH[i], m = N[i]; return [side * (q[0] + o * HT * m.n[0] * m.k), q[1] + o * HT * m.n[1] * m.k, z * HW]; };
  const faces = [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]];
  faces.forEach((f, fi) => {
    const nrm = i => fi === 0 ? [side * N[i].n[0], N[i].n[1], 0] : fi === 2 ? [-side * N[i].n[0], -N[i].n[1], 0] : [0, 0, fi === 1 ? -1 : 1];
    for (let i = 0; i < HPATH.length - 1; i++) {
      const v = (j, k) => ({ p: pt(j, ...f[k]), n: nrm(j), t: uvp(HN.x + 4 + HLEN[j] / HLEN[HLEN.length - 1] * (HN.w - 8), HN.y + fi * HN.f + 3 + k * (HN.f - 6)) });
      const q = [v(i, 0), v(i, 1), v(i + 1, 1), v(i + 1, 0)];
      if (side > 0) { b.tri(q[0], q[1], q[2]); b.tri(q[0], q[2], q[3]); }
      else { b.tri(q[0], q[2], q[1]); b.tri(q[0], q[3], q[2]); }
    }
  });
  return b.mesh(mat, name);
}

// ---------- paint ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(X, Y, Z), hash(X + 1, Y, Z), u), L(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
    L(L(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), L(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w);
}
const fbm = (p, f, o = 0) => noise(p[0] * f + o, p[1] * f + o * 2, p[2] * f) * 0.6 + noise(p[0] * f * 2.3 + o, p[1] * f * 2.3, p[2] * f * 2.3 + 7) * 0.28 + noise(p[0] * f * 5.1, p[1] * f * 5.1 + o, p[2] * f * 5.1) * 0.12;
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const tone = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

function tin(p) {
  const k = 1 + (fbm(p, 9, 3) - 0.5) * 0.2 + (fbm(p, 28, 11) - 0.5) * 0.09 + (noise(p[0] * 260, p[1] * 260, p[2] * 260) - 0.5) * 0.09;
  return tone([128, 131, 128], k);
}
// ragged edged rust: m is how far inside the rust (0 at the edge), returns [colour, amount]
function rustMix(p, col, m) {
  const ragged = m + (fbm(p, 38, 5) - 0.5) * 1.9 + (fbm(p, 110, 9) - 0.5) * 0.8;
  const a = sm(-0.25, 0.45, ragged), stain = sm(-1.0, 0.3, ragged) * 0.35;
  let r = mix([98, 73, 55], [62, 46, 38], sm(0.35, 0.7, fbm(p, 24, 21)));
  r = mix(r, [115, 87, 64], sm(0.56, 0.78, fbm(p, 55, 33)) * 0.7);
  r = tone(r, 1 + (noise(p[0] * 300, p[1] * 300, p[2] * 300) - 0.5) * 0.22);
  return [mix(mix(col, [108, 97, 84], stain), r, a * 0.96), a];
}
const groove = d => (Math.abs(d) < 0.011 ? (d > 0 ? 1 : -1) * Math.sin(Math.min(1, Math.abs(d) / 0.008) * Math.PI) : 0); // +above, -below

function wallPaint(th, s) {
  let i = 0; while (i < OUT.length - 2 && s > ARC[i + 1]) i++;
  const t = (s - ARC[i]) / (ARC[i + 1] - ARC[i]);
  const y = OUT[i][1] + (OUT[i + 1][1] - OUT[i][1]) * t;
  let r = OUT[i][0] + (OUT[i + 1][0] - OUT[i][0]) * t;
  r -= dent(th, y);
  const p = [r * Math.sin(th), y, r * Math.cos(th)];
  let col = tin(p);
  // painted seams and beads: light above, dark below
  for (const [at, k] of [[0.390, 0.2], [0.501, 0.2], [0.570, 0.22], [0.012, 0.16]]) col = tone(col, 1 + groove(y - at) * k);
    const back = Math.atan2(Math.sin(th - 162 * D2R), Math.cos(th - 162 * D2R)) * r; // side seam at the back
  if (y > 0.05 && y < 0.39) col = tone(col, 1 + (Math.abs(back) < 0.008 ? Math.sin(back / 0.008 * Math.PI) * 0.18 : 0));
  col = tone(col, 1 - dent(th, y) / DENT.depth * 0.1);

  // rust band above the foot, running down over it
  const top = 0.088 + (fbm([p[0], 0, p[2]], 14, 2) - 0.5) * 0.085;
  let m = (top - y) / 0.022;
  if (y < 0.045) m = 0.3 + (fbm(p, 16, 4) - 0.5) * 3.6 - (y > 0.030 ? 0.35 : 0);
  // under the handles' ends
  for (const side of [1, -1]) {
    const a = Math.atan2(Math.sin(th - side * Math.PI / 2), Math.cos(th - side * Math.PI / 2)) * r;
    for (const [yy, w, len] of [[0.437, 0.034, 0.12], [0.530, 0.024, 0.055]]) {
      const h = yy - y;
      if (h < -0.025 || h > len || Math.abs(a) > 0.08) continue;
      const wide = h < 0 ? w * (1 + h / 0.025) : w * (1 - 0.3 * h / len);
      let k = (wide - Math.abs(a + (fbm(p, 24, 8) - 0.5) * 0.04)) / 0.015;
      k -= Math.max(0, h / len - 0.15) * 2 + (h > 0.02 ? (noise(th * 90, y * 14, 3) - 0.4) * 1.4 : 0);
      m = Math.max(m, k);
    }
  }
  // round the mouth, with short runs down the neck
  m = Math.max(m, (y - (0.564 - (fbm([p[0], 0, p[2]], 20, 13) - 0.45) * 0.035)) / 0.009);
  const out = rustMix(p, col, m);
  // the foot band's step, over the rust so the band still reads thick
  if (y > 0.033 && y <= 0.045) out[0] = tone(out[0], 1.22);
  if (y > 0.045 && y < 0.060) out[0] = tone(out[0], 0.74 + 0.26 * sm(0.047, 0.060, y));
  return out;
}

function paint() {
  const cv = document.createElement("canvas"), rm = document.createElement("canvas");
  cv.width = cv.height = rm.width = rm.height = S;
  const g = cv.getContext("2d"), h = rm.getContext("2d");
  const img = g.createImageData(S, S), rim = h.createImageData(S, S);
  const put = (x, y, c, rust) => {
    const i = (y * S + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    rim.data[i] = 0; rim.data[i + 1] = 255 * (0.6 + 0.32 * rust); rim.data[i + 2] = 255 * 0.5 * (1 - rust); rim.data[i + 3] = 255;
  };
  const area = (x0, y0, w, hh, fn) => { for (let y = Math.max(0, y0); y < Math.min(S, y0 + hh); y++) for (let x = x0; x < x0 + w; x++) { const [c, r] = fn(x + 0.5, y + 0.5); put(x, y, c, r); } };

  area(0, 0, S, IN.y - 3, (x, y) => wallPaint(x / S * TAU, clamp((A.y + A.h - y) / A.h) * ARCL));
  area(0, IN.y - 3, S, BR.y - IN.y + 1, (x, py) => {
    const th = x / S * TAU, y = INTOP - clamp((py - IN.y) / IN.h) * (INTOP - INBOT);
    const lip = y > 0.5797, r = lip ? 0.105 + (y - 0.580) : 0.105;
    const p = [r * Math.sin(th), lip ? 0.58 : y, r * Math.cos(th)];
    const [c, a] = rustMix(p, tin(p), lip ? (y - 0.592 - (fbm(p, 18, 41) - 0.5) * 0.035) / 0.008 : -0.4);
    const k = 0.06 + 0.94 * Math.pow(sm(0.49, 0.58, y), 1.6);
    return [tone(c, lip ? 0.95 : k * 0.75), a];
  });
  area(0, BR.y - 2, S, BR.h + 4, (x, py) => {
    const th = x / S * TAU, t = clamp(1 - (py - BR.y - 2) / (BR.h - 4));
    const p = [0.14 * Math.sin(th), 0.59 + t * 0.013, 0.14 * Math.cos(th)];
    const [c, a] = rustMix(p, tone(tin(p), t > 0.7 ? 1.14 : t < 0.2 ? 0.8 : 1), (fbm(p, 17, 61) - 0.47) * 5);
    return [c, a];
  });
  area(TOP.x, TOP.y, TOP.w, TOP.w, (x, y) => {
    const X = ((x - TOP.x) / TOP.w - 0.5) * 2 * TOP.rad, Z = ((y - TOP.y) / TOP.w - 0.5) * 2 * TOP.rad;
    const d = Math.hypot(X, Z), p = [X, 0.62, Z];
    let col = tin(p);
    col = tone(col, 1 + groove(0.068 - d) * 0.2);
    col = tone(col, 1 + groove(d - 0.118) * 0.12);
    return rustMix(p, col, (d - 0.122 - (fbm(p, 15, 51) - 0.5) * 0.05) / 0.011);
  });
  area(HN.x, HN.y, HN.w, HN.f * 4, (x, y) => {
    const s = clamp((x - HN.x - 4) / (HN.w - 8)) * HLEN[HLEN.length - 1];
    const fi = Math.floor((y - HN.y) / HN.f), v = ((y - HN.y) % HN.f - 3) / (HN.f - 6);
    const p = [s, fi * 0.05 + v * 0.03, 0.4];
    let col = tone(tin(p), fi % 2 ? (Math.abs(v - 0.5) > 0.3 ? 1.1 : 0.9) : 1.02);
    const end = Math.min(s, HLEN[HLEN.length - 1] - s);
    return rustMix(p, col, (0.028 - end) / 0.012);
  });
  area(BOT.x, BOT.y, BOT.w, BOT.w, (x, y) => {
    const X = ((x - BOT.x) / BOT.w - 0.5) * 2 * BOT.rad, Z = ((y - BOT.y) / BOT.w - 0.5) * 2 * BOT.rad;
    const d = Math.hypot(X, Z), p = [X, 0, Z];
    return rustMix(p, tone(tin(p), 0.8), (d - 0.14) / 0.02);
  });
  area(FLAT.x - 8, FLAT.y - 8, FLAT.w + 16, FLAT.h + 16, (x, y) => { const p = [x / 900, 0.3, y / 900]; return [tone(tin(p), 0.45), 0]; });

  g.putImageData(img, 0, 0); h.putImageData(rim, 0, 0);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = 8;
  const orm = new THREE.CanvasTexture(rm); orm.wrapS = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });
}

export default function make(step) {
  if (step === "under") return null;
  const mat = paint(); mat.name = "tinned steel";
  const g = new THREE.Group(); g.name = "milk can";
  g.add(body(mat), lid(mat), handle(mat, 1, "handle right"), handle(mat, -1, "handle left"));
  return g;
}
