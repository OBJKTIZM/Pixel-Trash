import * as THREE from "three";

// Terracotta flowerpot with dry soil and a dead stem, a curved piece broken from the rim.
const N = 20;                       // sides
const TOP = 0.210, SOIL = 0.170;
const R_IN_TOP = 0.099, R_IN_SOIL = 0.0935;

// outer profile [r, y], foot to rim
const OUT = [[0.0750, 0], [0.1040, 0.168], [0.1150, 0.172], [0.1150, TOP]];
// the broken bite: [column position, height of the broken edge]
const BREAK = [[8, TOP], [8.5, 0.180], [9, 0.161], [9.5, 0.149], [10, 0.142], [11, 0.137],
  [11.5, 0.139], [12, 0.145], [12.5, 0.161], [13, 0.166], [13.5, 0.183], [14, TOP]];

const ang = t => -Math.PI + (t / N) * Math.PI * 2;
const polar = (t, r, y) => new THREE.Vector3(r * Math.sin(ang(t)), y, r * Math.cos(ang(t)));
const innerLow = h => R_IN_SOIL - (SOIL - h) * 0.15;
function breakH(t) {
  for (let i = 0; i < BREAK.length - 1; i++) {
    const [a, ha] = BREAK[i], [b, hb] = BREAK[i + 1];
    if (t >= a && t <= b) return ha + (hb - ha) * (t - a) / (b - a);
  }
  return TOP;
}
// point on the flat facet of a column (straight chord between two corners)
function chord(t, r, y) {
  const j = Math.min(N - 1, Math.floor(t + 1e-9));
  return polar(j, r, y).lerp(polar(j + 1, r, y), t - j);
}

// ---------------- atlas layout (512 px) ----------------
const S = 512;
const A = {
  outer: [0, 0, 512, 200], inner: [0, 208, 512, 40], rim: [0, 256, 512, 20],
  brk: [0, 284, 512, 20], edge: [0, 312, 512, 30],
  soil: [4, 350, 156, 156], base: [172, 350, 156, 156], stem: [340, 350, 40, 156],
};
const uvIn = (reg, u, v) => {           // u,v in 0..1 inside a region, v down the canvas
  const [x, y, w, h] = A[reg];
  return [(x + u * w) / S, 1 - (y + v * h) / S];
};

const LEN = OUT.slice(1).map((p, i) => Math.hypot(p[0] - OUT[i][0], p[1] - OUT[i][1]));
const LTOT = LEN.reduce((a, b) => a + b, 0);

// ---------------- noise ----------------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = t => t * t * (3 - 2 * t);
  const xf = s(x - xi), yf = s(y - yi), zf = s(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), xf), L(c(0, 1, 0), c(1, 1, 0), xf), yf),
    L(L(c(0, 0, 1), c(1, 0, 1), xf), L(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
}
const at = (p, size, off = 0) => noise(p[0] / size + off, p[1] / size + off * 1.7, p[2] / size + off * 2.3);
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, k) => [c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k, c[2] + (d[2] - c[2]) * k];

const TERRA = [112, 81, 68];
function terracotta(p) {
  // fine grain and a slow soft unevenness
  const slow = (at(p, 0.055) - 0.5) * 0.13 + (at(p, 0.022, 7) - 0.5) * 0.07;
  const fine = (at(p, 0.0028, 3) - 0.5) * 0.09;
  const k = 1 + slow + fine;
  const warm = (at(p, 0.07, 11) - 0.5) * 3;
  return [TERRA[0] * k + warm, TERRA[1] * k, TERRA[2] * k - warm * 0.4];
}

// hairline: [arc angle in degrees, height, half width in metres]
const CRACK = [[18, 0.1372, 0.0016], [21, 0.126, 0.0014], [19.5, 0.114, 0.0012], [24, 0.099, 0.0009],
  [25, 0.088, 0.0007], [29, 0.073, 0.0002]];
function crackAt(deg, y, r) {
  let best = 0, side = 0;
  for (let i = 0; i < CRACK.length - 1; i++) {
    const [a0, y0, w0] = CRACK[i], [a1, y1, w1] = CRACK[i + 1];
    const k = r * Math.PI / 180;
    const ax = a0 * k, bx = a1 * k, px = deg * k;
    const dx = bx - ax, dy = y1 - y0;
    const t = clamp(((px - ax) * dx + (y - y0) * dy) / (dx * dx + dy * dy));
    const ex = px - ax - dx * t, ey = y - y0 - dy * t;
    const d = Math.hypot(ex, ey), w = w0 + (w1 - w0) * t;
    const c = clamp((w + 0.0006 - d) / 0.0012) * clamp(w / 0.0007);
    if (c > best) { best = c; side = ex; }
  }
  return [best, side];
}

function outerColour(deg, r, y) {
  const a = deg * Math.PI / 180;
  const p = [r * Math.sin(a), y, r * Math.cos(a)];
  let c = terracotta(p);
  // grey-green on the damp side, low down
  let d = Math.abs(((deg + 90 + 540) % 360) - 180);
  const gk = smooth(150, 30, d) * smooth(0.072, 0.006, y + (at(p, 0.02, 21) - 0.5) * 0.04)
    * (0.55 + 0.9 * (at(p, 0.008, 23) - 0.3));
  c = mix(c, [86, 100, 72], clamp(gk) * 0.72);
  // one soft, even lime film rising from the foot on one side
  d = Math.abs(((deg + 48 + 540) % 360) - 180);
  const reach = 0.120 * Math.pow(clamp(1 - (d / 76) ** 2), 0.8) + (at(p, 0.05, 31) - 0.5) * 0.012;
  if (reach > 0 && d < 76) {
    const lk = smooth(reach + 0.022, reach * 0.15, y) * smooth(76, 30, d);
    const fine = 1 + (at(p, 0.0028, 37) - 0.5) * 0.07;
    c = mix(c, [142 * fine, 128 * fine, 113 * fine], lk * 0.84);
  }
  // painted light and shade at the collar
  if (y > 0.150 && y <= 0.1681 && r < 0.1045) c = mix(c, [60, 43, 36], smooth(0.156, 0.168, y) * 0.3);
  if (r > 0.1147) {
    c = mix(c, [134, 108, 95], smooth(0.2055, 0.2095, y) * 0.22);
    c = mix(c, [68, 50, 42], smooth(0.1765, 0.1722, y) * 0.3);
  }
  const [k, side] = crackAt(deg, y, r);
  if (k > 0) c = mix(c, side > 0 ? [62, 38, 28] : [52, 31, 24], k * 0.92);
  return c;
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(112,81,68)";
  g.fillRect(0, 0, S, S);
  const fill = (reg, pad, fn) => {
    const [x, y, w, h] = A[reg];
    const x0 = Math.max(0, x - pad), y0 = Math.max(0, y - pad);
    const x1 = Math.min(S, x + w + pad), y1 = Math.min(S, y + h + pad);
    const img = g.createImageData(x1 - x0, y1 - y0);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const c = fn(clamp((i + 0.5 - x) / w), clamp((j + 0.5 - y) / h), i, j);
      const o = ((j - y0) * (x1 - x0) + (i - x0)) * 4;
      const n = (hash(i, j, 5) - 0.5) * 5;
      img.data[o] = c[0] + n; img.data[o + 1] = c[1] + n; img.data[o + 2] = c[2] + n; img.data[o + 3] = 255;
    }
    g.putImageData(img, x0, y0);
  };
  const degU = u => -180 + u * 360;
  const ring = (u, r, y) => [r * Math.sin(u * Math.PI * 2 - Math.PI), y, r * Math.cos(u * Math.PI * 2 - Math.PI)];

  fill("outer", 4, (u, v) => {
    let s = (1 - v) * LTOT, i = 0;
    while (i < LEN.length - 1 && s > LEN[i]) s -= LEN[i++];
    const t = clamp(s / LEN[i]);
    const r = OUT[i][0] + (OUT[i + 1][0] - OUT[i][0]) * t;
    const y = OUT[i][1] + (OUT[i + 1][1] - OUT[i][1]) * t;
    return outerColour(degU(u), r, y);
  });
  fill("inner", 4, (u, v) => {
    const c = terracotta(ring(u, 0.097, TOP - v * 0.04));
    return mix(c, [62, 45, 38], smooth(0.35, 1.0, v) * 0.34);
  });
  fill("rim", 3, (u, v) => {
    // v 0 = outer edge, 1 = inner edge
    let c = terracotta(ring(u, 0.115 - v * 0.016, TOP));
    c = mix(c, [108, 82, 70], 0.35 + (smooth(0.28, 0, v) + smooth(0.75, 1, v)) * 0.15);
    return c;
  });
  fill("brk", 3, (u, v, i, j) => {
    const p = ring(u, 0.11 - v * 0.012, breakH(u * N));
    let c = mix(terracotta(p), [109, 81, 67], 0.85);
    const k = 1 + (at(p, 0.0045, 41) - 0.5) * 0.18 + (hash(i >> 1, j >> 1, 9) - 0.5) * 0.08;
    c = [c[0] * k, c[1] * k, c[2] * k];
    return mix(c, [86, 63, 52], smooth(0.35, 0.0, Math.abs(v - 0.55)) * 0.3 * at(p, 0.014, 43));
  });
  const soil = p => {
    const k = 1 + (at(p, 0.035, 51) - 0.5) * 0.06 + (at(p, 0.0032, 55) - 0.5) * 0.18;
    return [86 * k, 70 * k, 55 * k];
  };
  fill("edge", 3, (u, v) => {
    const c = soil(ring(u, 0.09, SOIL - v * 0.032));
    return mix(mix(c, [104, 87, 69], smooth(0.2, 0.0, v) * 0.5), [50, 40, 31], smooth(0.08, 0.55, v) * 0.55);
  });
  fill("soil", 3, (u, v) => {
    const p = [(u - 0.5) * 0.2, SOIL, (v - 0.5) * 0.2];
    const rr = Math.hypot(p[0], p[2]);
    return mix(soil(p), [58, 47, 37], smooth(0.078, 0.095, rr) * 0.25);
  });
  // dry cracks in the soil: from the wall or the stem, thinning to nothing
  const [sx, sy, sw] = A.soil;
  const px = m => sx + (m / 0.2 + 0.5) * sw, pz = m => sy + (m / 0.2 + 0.5) * sw;
  const cracks = [
    [[-0.094, 0.012], [-0.068, 0.016], [-0.052, 0.004], [-0.030, 0.008], [-0.016, -0.004]],
    [[-0.052, 0.004], [-0.048, 0.030], [-0.031, 0.048], [-0.028, 0.064]],
    [[0.030, 0.090], [0.020, 0.062], [0.028, 0.044], [0.010, 0.022], [0.012, 0.006]],
    [[0.028, 0.044], [0.050, 0.030], [0.058, 0.010], [0.076, 0.002]],
    [[0.052, -0.078], [0.040, -0.054], [0.046, -0.036], [0.030, -0.018]],
    [[-0.040, -0.085], [-0.030, -0.060], [-0.012, -0.050], [-0.008, -0.030]],
  ];
  g.lineCap = "butt";
  for (const line of cracks) {
    for (let i = 0; i < line.length - 1; i++) {
      const n = line.length - 1;
      for (let q = 0; q < 8; q++) {
        const t0 = q / 8, t1 = (q + 1) / 8;
        const L = (t, k) => line[i][k] + (line[i + 1][k] - line[i][k]) * t
          + (noise(i * 3 + t * 3, line[0][0] * 90, k * 5) - 0.5) * 0.0028 * Math.sin(Math.PI * t);
        const left = 1 - (i + t0) / n;
        g.strokeStyle = `rgba(38,30,23,${0.35 + 0.5 * left})`;
        g.lineWidth = 0.3 + 2.4 * left;
        g.beginPath();
        g.moveTo(px(L(t0, 0)), pz(L(t0, 1)));
        g.lineTo(px(L(t1, 0)), pz(L(t1, 1)));
        g.stroke();
      }
    }
  }
  fill("base", 3, (u, v) => {
    const p = [(u - 0.5) * 0.16, 0, (v - 0.5) * 0.16];
    const rr = Math.hypot(p[0], p[2]);
    let c = terracotta(p);
    c = mix(c, [90, 100, 74], smooth(0.05, 0.075, rr) * 0.25);
    return mix(c, [38, 29, 24], smooth(0.0155, 0.0135, rr));
  });
  fill("stem", 3, (u, v, i, j) => {
    const k = 1 + (noise(i * 0.45, j * 0.03, 2) - 0.5) * 0.4 + (hash(i, j >> 2, 8) - 0.5) * 0.08;
    return [90 * k, 79 * k, 66 * k];
  });
  return cv;
}

// ---------------- mesh ----------------
export default function make() {
  const pos = [], nor = [], uv = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
  // add a triangle, wound so that it faces along the hint; flat if no vertex normals
  function tri(a, b, c, hint) {
    fn.crossVectors(e1.subVectors(b.p, a.p), e2.subVectors(c.p, a.p));
    if (fn.length() < 2e-8) return;
    const h = hint || new THREE.Vector3().add(a.n).add(b.n).add(c.n);
    if (fn.dot(h) < 0) { [b, c] = [c, b]; fn.negate(); }
    const flat = fn.clone().normalize();
    for (const v of [a, b, c]) {
      pos.push(v.p.x, v.p.y, v.p.z);
      const n = v.n || flat;
      nor.push(n.x, n.y, n.z);
      uv.push(v.uv[0], v.uv[1]);
    }
  }

  // --- pot walls, clipped by the broken edge ---
  const outerEdge = [], innerEdge = [];
  const rows = [];
  let acc = 0;
  for (let i = 0; i < 3; i++) {
    const s0 = acc / LTOT, s1 = (acc += LEN[i]) / LTOT;
    rows.push({ a: OUT[i], b: OUT[i + 1], reg: "outer", va: 1 - s0, vb: 1 - s1, sign: 1, edge: outerEdge });
  }
  rows.push({ a: [0.115, TOP], b: [R_IN_TOP, TOP], reg: "rim", va: 0, vb: 1, sign: 1, edge: null });
  rows.push({ a: [R_IN_SOIL, SOIL], b: [R_IN_TOP, TOP], reg: "inner", va: 1, vb: 0, sign: -1, edge: innerEdge });

  for (const row of rows) {
    const [r0, y0] = row.a, [r1, y1] = row.b;
    const L = Math.hypot(r1 - r0, y1 - y0);
    const nr = row.sign * (y1 - y0) / L;
    const ny = row.reg === "rim" ? 1 : -row.sign * (r1 - r0) / L;
    for (let j = 0; j < N; j++) {
      const broken = j >= BREAK[0][0] && j < BREAK[BREAK.length - 1][0];
      const cuts = [0, 1];
      if (broken && BREAK.some(([t]) => t > j && t < j + 1)) cuts.splice(1, 0, 0.5);
      for (let q = 0; q < cuts.length - 1; q++) {
        const ua = cuts[q], ub = cuts[q + 1];
        const f = ([u, w]) => breakH(j + u) - (y0 + (y1 - y0) * w);
        const quad = [[ua, 0], [ub, 0], [ub, 1], [ua, 1]];
        const poly = [];
        for (let k = 0; k < 4; k++) {
          const P = quad[k], Q = quad[(k + 1) % 4], fp = f(P), fq = f(Q);
          if (fp >= -1e-9) poly.push(P);
          if ((fp > 1e-9 && fq < -1e-9) || (fp < -1e-9 && fq > 1e-9)) {
            const t = fp / (fp - fq);
            poly.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]);
          }
        }
        const vert = ([u, w]) => {
          const lo = polar(j, r0, y0).lerp(polar(j + 1, r0, y0), u);
          const hi = polar(j, r1, y1).lerp(polar(j + 1, r1, y1), u);
          const a = ang(j + u);
          const n = new THREE.Vector3(nr * Math.sin(a), ny, nr * Math.cos(a)).normalize();
          return { p: lo.lerp(hi, w), n, uv: uvIn(row.reg, (j + u) / N, row.va + (row.vb - row.va) * w), t: j + u };
        };
        const V = poly.map(vert);
        if (broken && row.edge) poly.forEach((P, k) => { if (Math.abs(f(P)) < 1e-7) row.edge.push(V[k]); });
        for (let k = 1; k < V.length - 1; k++) tri(V[0], V[k], V[k + 1]);
      }
    }
  }

  // --- the broken face: thick wall between the outer and inner edges ---
  for (const [t, h] of BREAK) {
    if (h < SOIL) innerEdge.push({ p: chord(t, innerLow(h), h), t });
  }
  const tidy = list => list.sort((a, b) => a.t - b.t || a.p.y - b.p.y)
    .filter((v, i, l) => i === 0 || v.p.distanceTo(l[i - 1].p) > 1e-5);
  const outE = tidy(outerEdge), inE = tidy(innerEdge);
  const brk = (v, side) => ({ p: v.p, uv: uvIn("brk", v.t / N, side) });
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0, k = 0; i < outE.length - 1 || k < inE.length - 1;) {
    const takeOuter = k >= inE.length - 1 || (i < outE.length - 1 && outE[i + 1].t <= inE[k + 1].t);
    if (takeOuter) { tri(brk(outE[i], 0), brk(outE[i + 1], 0), brk(inE[k], 1), up); i++; }
    else { tri(brk(outE[i], 0), brk(inE[k + 1], 1), brk(inE[k], 1), up); k++; }
  }

  // --- soil ---
  const soilUV = p => uvIn("soil", p.x / 0.2 + 0.5, p.z / 0.2 + 0.5);
  const sv = (p, t) => ({ p, t, n: new THREE.Vector3(0, 1, 0), uv: soilUV(p) });
  const slump = t => {
    const h = breakH(t), k = clamp((SOIL - h) / 0.02);
    return chord(t, innerLow(h) - 0.008 * k, SOIL - 0.005 * k);
  };
  const ringPts = [];
  for (let j = 0; j < N; j++) {
    ringPts.push(sv(breakH(j) >= SOIL ? polar(j, R_IN_SOIL, SOIL) : slump(j), j));
  }
  // where the broken edge dips through the soil level, and the half columns below it
  for (const v of inE) {
    if (Math.abs(v.p.y - SOIL) < 1e-6 && Math.abs(v.t - Math.round(v.t)) > 1e-6) ringPts.push(sv(v.p, v.t));
    if (v.p.y < SOIL - 1e-6 && Math.abs(v.t - Math.round(v.t)) > 1e-6) ringPts.push(sv(slump(v.t), v.t));
  }
  ringPts.sort((a, b) => a.t - b.t);
  const MID = 7;
  const mid = [];
  for (let i = 0; i < MID; i++) {
    const t = (i + 0.4) * N / MID;
    const r = [0.052, 0.046, 0.058, 0.050, 0.044, 0.055, 0.048][i];
    const y = SOIL + [0.004, -0.002, 0.003, -0.003, 0.005, 0.000, 0.003][i];
    mid.push(sv(polar(t, r, y), t));
  }
  const centre = sv(new THREE.Vector3(0.004, SOIL + 0.006, -0.008), 0);
  const M = ringPts.length;
  const ro = [...ringPts, { ...ringPts[0], t: ringPts[0].t + N }];
  const mi = [...mid, { ...mid[0], t: mid[0].t + N }, { ...mid[1], t: mid[1].t + N }];
  let k = 0;
  for (let i = 0; i < M; i++) {
    while (k < MID && mi[k + 1].t < ro[i].t) { tri(ro[i], mi[k + 1], mi[k], up); k++; }
    tri(ro[i], ro[i + 1], mi[k], up);
  }
  for (; k < MID; k++) tri(ro[M], mi[k + 1], mi[k], up);
  for (let i = 0; i < MID; i++) tri(mid[i], mid[(i + 1) % MID], centre, up);

  // --- the soil's cut edge showing in the break ---
  const low = inE.filter(v => v.p.y <= SOIL + 1e-6);
  for (let i = 0; i < low.length - 1; i++) {
    const a = low[i], b = low[i + 1];
    const top = v => Math.abs(v.p.y - SOIL) < 1e-6 ? v.p : slump(v.t);
    const E = (p, t, v) => ({ p, uv: uvIn("edge", t / N, v) });
    const out = polar((a.t + b.t) / 2, 1, 0.6);
    tri(E(a.p, a.t, 1), E(b.p, b.t, 1), E(top(b), b.t, 0), out);
    tri(E(a.p, a.t, 1), E(top(b), b.t, 0), E(top(a), a.t, 0), out);
  }

  // --- base, so it has a face if knocked over ---
  const base = j => {
    const p = polar(j, OUT[0][0], 0);
    return { p, uv: uvIn("base", p.x / 0.16 + 0.5, p.z / 0.16 + 0.5) };
  };
  const down = new THREE.Vector3(0, -1, 0);
  for (let j = 1; j < N - 1; j++) tri(base(0), base(j), base(j + 1), down);

  // --- dead stem ---
  function tube(path, radii, sides, v0, v1) {
    const rings = path.map((c, i) => {
      const d = new THREE.Vector3().subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize();
      const x = new THREE.Vector3(0, 0, 1).cross(d).normalize();
      const z = new THREE.Vector3().crossVectors(d, x);
      return Array.from({ length: sides + 1 }, (_, s) => {
        const a = (s / sides) * Math.PI * 2;
        const n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a));
        return { p: c.clone().addScaledVector(n, radii[i]), n, uv: uvIn("stem", s / sides, v0 + (v1 - v0) * i / (path.length - 1)) };
      });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < sides; s++) {
      tri(rings[i][s], rings[i][s + 1], rings[i + 1][s + 1]);
      tri(rings[i][s], rings[i + 1][s + 1], rings[i + 1][s]);
    }
    const end = rings[rings.length - 1];
    const dir = new THREE.Vector3().subVectors(path[path.length - 1], path[path.length - 2]);
    for (let s = 1; s < sides - 1; s++) {
      tri({ p: end[0].p, uv: end[0].uv }, { p: end[s].p, uv: end[s].uv }, { p: end[s + 1].p, uv: end[s + 1].uv }, dir);
    }
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  tube([V(-0.006, 0.172, -0.010), V(-0.002, 0.197, -0.012), V(-0.009, 0.217, -0.008), V(-0.006, 0.232, -0.004)],
    [0.0062, 0.0048, 0.0040, 0.0028], 5, 1, 0);
  tube([V(-0.002, 0.197, -0.012), V(0.018, 0.212, -0.006), V(0.031, 0.216, 0.002)],
    [0.0034, 0.0026, 0.0018], 3, 0.8, 0.3);
  tube([V(-0.009, 0.217, -0.008), V(-0.027, 0.225, -0.002)], [0.0028, 0.0016], 3, 0.5, 0.2);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "flowerpot";
  mesh.rotation.y = THREE.MathUtils.degToRad(12);
  const group = new THREE.Group();
  group.name = "flowerpot";
  group.add(mesh);
  return group;
}
