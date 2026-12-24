import * as THREE from "three";

// A junked earthenware mixing bowl: 230 across, 110 tall. Built in millimetres,
// scaled to metres at the end.

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const SIDES = 18;
const NOTCH = 30 * DEG;                 // middle of the broken wedge, front right
const HALF = Math.PI / SIDES;           // half a sector

// profile as [radius, height], from the underside out, up, over the rim and in
const P = {
  R: [40, 4.5], A: [51, 0], B: [55, 11], C: [86, 30], D: [104, 60], E: [108, 96],
  F: [115, 102.5], G: [109.5, 110], H: [101.5, 105.5], I: [94.5, 56], J: [62, 21],
};
const TIP_OUT = { a: NOTCH + 2 * DEG, y: 69 };
const TIP_IN = { a: NOTCH + 2 * DEG, y: 72 };

// ---------- texture atlas (pixels) ----------
const W = 512;
const OUTER = { top: 0, h: 212, path: ["A", "B", "C", "D", "E", "F", "G"] };
const INNER = { top: 216, h: 140, path: ["G", "H", "I", "J"] };
const FLOOR = { x: 0, y: 360, s: 152, rad: 66 };
const UNDER = { x: 156, y: 360, s: 152, rad: 56 };
const BREAK = { x: 312, y: 360, w: 200, h: 152, r0: 90, r1: 118, y0: 64, y1: 112 };

for (const reg of [OUTER, INNER]) {
  reg.len = [0];
  for (let i = 1; i < reg.path.length; i++) {
    const a = P[reg.path[i - 1]], b = P[reg.path[i]];
    reg.len.push(reg.len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  reg.total = reg.len[reg.len.length - 1];
}
// canvas row of arc position s (mm). Outer runs bottom to top, inner top to bottom.
const rowOuter = s => OUTER.top + 3 + (1 - s / OUTER.total) * (OUTER.h - 6);
const rowInner = s => INNER.top + 3 + (s / INNER.total) * (INNER.h - 6);

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const n = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(n(0,0,0), n(1,0,0), u), l(n(0,1,0), n(1,1,0), u), v),
           l(l(n(0,0,1), n(1,0,1), u), l(n(0,1,1), n(1,1,1), u), v), w);
}
const fbm = (p, s, o = 0) =>
  noise(p[0] / s + o, p[1] / s + o, p[2] / s + o) * 0.57 +
  noise(p[0] * 2.1 / s + o, p[1] * 2.1 / s, p[2] * 2.1 / s) * 0.29 +
  noise(p[0] * 4.4 / s, p[1] * 4.4 / s + o, p[2] * 4.4 / s) * 0.14;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// distance between the two nearest cell points: small on a crazing line
function craze(p, s) {
  const c = p.map(v => Math.floor(v / s));
  let a = 1e9, b = 1e9;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const x = c[0] + i, y = c[1] + j, z = c[2] + k;
    const d = Math.hypot((x + hash(x, y, z)) * s - p[0], (y + hash(y, z, x)) * s - p[1], (z + hash(z, x, y)) * s - p[2]);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return (b - a) / 2;
}

// ---------- hairline cracks, as [angle offset (mm along the wall), height] ----------
const CRACK_OUT = [[0, 69], [2.5, 62], [1.8, 56], [5.5, 48], [8.5, 43], [8, 37], [11, 29]];
const CRACK_IN = [[0, 72], [2, 65], [1.5, 58], [4.5, 52], [6, 45]];
// returns coverage 0..1 of a crack that thins to nothing
function crackAt(line, x, y, px) {
  let best = 0;
  const n = line.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    const along = (i + t) / n;
    const half = px * (0.6 - 0.45 * along);
    best = Math.max(best, (1 - smooth(half * 0.2, half + px * 0.8, d)) * (1 - 0.65 * along * along));
  }
  return best;
}

const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

function glaze(p) {
  const c = [202, 195, 176];
  const slow = fbm(p, 55, 3.1) - 0.5;
  mix(c, slow > 0 ? [216, 211, 196] : [178, 168, 146], Math.min(1, Math.abs(slow) * 1.15));
  return c;
}

function rimAge(c, p, y, outer) {
  if (y < 84) return;
  // grime gathered in the crease under the roll
  if (outer) {
    const g = Math.exp(-(((y - 96) / 3.2) ** 2)) * smooth(0.3, 0.7, fbm(p, 24, 7));
    mix(c, [128, 108, 80], g * 0.7);
  }
  const zone = smooth(87, 101, y + (fbm(p, 13, 2) - 0.5) * 14);
  const patch = smooth(0.43, 0.62, fbm(p, 62, 11.3));
  const k = zone * patch;
  if (k > 0.01) {
    mix(c, [156, 124, 82], k * (0.2 + 0.45 * smooth(0.3, 0.75, fbm(p, 15, 5))));
    // warp the cells so the net is never a honeycomb, and let lines fade out
    const w = p.map((v, i) => v + (fbm(p, 9, 40 + i * 7) - 0.5) * 11);
    const line = 1 - smooth(0.15, 0.95, craze(w, 9));
    const fade = smooth(0.32, 0.62, fbm(p, 8, 27));
    mix(c, [112, 82, 52], line * fade * smooth(0, 0.35, k) * (0.45 + 0.45 * k));
  }
  // brown gathered along the top of the roll, heavier in places
  const lip = smooth(104, 109.5, y + (fbm(p, 6, 33) - 0.5) * 5);
  mix(c, [126, 98, 66], lip * smooth(0.4, 0.65, fbm(p, 34, 36)) * 0.6);
  // worn-through glaze on the very top of the roll
  const bare = smooth(105, 110, y) * smooth(0.6, 0.75, fbm(p, 7, 9));
  mix(c, [150, 122, 90], bare * 0.8);
}

function paintOuter(p, a, y, s, px) {
  const c = glaze(p);
  // two hand-painted dull blue bands
  for (const [y0, y1, seed] of [[83.5, 89.5, 1], [74, 77.5, 5]]) {
    const k = smooth(y0 - 0.7, y0 + 0.5, y) * (1 - smooth(y1 - 0.5, y1 + 0.7, y));
    if (k > 0) mix(c, [82, 103, 124], k * (0.68 + 0.3 * fbm(p, 16, seed)));
  }
  rimAge(c, p, y, true);
  // grey scuffs round the foot: a continuous ragged band
  const top = 26 + 32 * smooth(0.3, 0.75, fbm(p, 42, 4.4));
  const band = 1 - smooth(top * 0.55, top, y + (fbm(p, 8, 8) - 0.5) * 16);
  if (band > 0) {
    mix(c, [114, 111, 103], band * (0.35 + 0.6 * smooth(0.3, 0.7, fbm(p, 12, 1.7))));
    const q = [p[0] / 4, p[1] * 1.5, p[2] / 4];
    mix(c, [78, 74, 67], band * smooth(0.52, 0.74, fbm(q, 3.2, 6)) * 0.7);
  }
  const foot = 1 - smooth(9.5, 12.5, y);
  mix(c, [138, 126, 108], foot * (0.35 + 0.4 * fbm(p, 9, 12)));
  // dirt in the corner where the body meets the foot
  mix(c, [96, 82, 62], Math.exp(-(((y - 11) / 2.4) ** 2)) * (0.3 + 0.5 * fbm(p, 15, 13)));
  return c;
}

function crackPaint(c, line, a, r, y, tip, px) {
  let da = a - tip.a;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  if (Math.abs(da) > 0.4) return;
  const x = da * r;
  // brown seep either side of the line
  const halo = crackAt(line, x, y, 3.6);
  mix(c, [150, 120, 84], halo * 0.28);
  mix(c, [72, 58, 44], crackAt(line, x, y, px) * 0.9);
}

function stain(c, p) {
  const dx = p[0] - 7, dz = p[2] + 5;
  const d = Math.hypot(dx, dz);
  const q = [p[0], 0, p[2]];
  const edge = 39 + 30 * (fbm(q, 30, 2.2) - 0.5) + 10 * (fbm(q, 9, 6) - 0.5);
  const body = 1 - smooth(edge - 5, edge + 4, d);
  if (body > 0) {
    mix(c, [124, 92, 56], body * (0.45 + 0.4 * smooth(0.25, 0.75, fbm(q, 22, 9))));
    mix(c, [82, 58, 36], body * smooth(0.45, 0.75, fbm([p[0] + 90, 0, p[2]], 34, 1)) * 0.6);
  }
  // uneven tide mark where it dried
  const tide = Math.exp(-(((d - edge + 3) / 3.4) ** 2)) * smooth(0.28, 0.65, fbm(q, 25, 15));
  mix(c, [86, 62, 38], tide * 0.7);
  // faint older wash beyond it
  mix(c, [160, 132, 94], (1 - smooth(edge + 2, edge + 24, d)) * smooth(0.35, 0.7, fbm(q, 26, 21)) * 0.35);
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = W;
  const g = cv.getContext("2d");
  const img = g.createImageData(W, W);
  const d = img.data;
  const put = (x, y, c, p) => {
    // fine low grain, one to three pixels
    const gr = 1 + (hash(x, y, 7) - 0.5) * 0.045 + (noise(x / 2.3, y / 2.3, 0.5) - 0.5) * 0.05;
    const i = (y * W + x) * 4;
    d[i] = c[0] * gr; d[i + 1] = c[1] * gr; d[i + 2] = c[2] * gr; d[i + 3] = 255;
  };
  const along = (reg, s) => {
    let i = 1;
    while (i < reg.path.length - 1 && s > reg.len[i]) i++;
    const a = P[reg.path[i - 1]], b = P[reg.path[i]];
    const t = (s - reg.len[i - 1]) / (reg.len[i] - reg.len[i - 1]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  for (const reg of [OUTER, INNER]) {
    for (let row = reg.top; row < reg.top + reg.h + 2; row++) {
      let t = (row + 0.5 - reg.top - 3) / (reg.h - 6);
      if (reg === OUTER) t = 1 - t;
      const s = Math.min(1, Math.max(0, t)) * reg.total;
      const [r, y] = along(reg, s);
      for (let x = 0; x < W; x++) {
        const a = (x + 0.5) / W * TAU;
        const p = [r * Math.sin(a), y, r * Math.cos(a)];
        const px = TAU * r / W;          // mm per pixel
        let c;
        if (reg === OUTER) {
          c = paintOuter(p, a, y, s, px);
          crackPaint(c, CRACK_OUT, a, r, y, TIP_OUT, px);
        } else {
          c = glaze(p);
          rimAge(c, p, y, false);
          stain(c, p);
          crackPaint(c, CRACK_IN, a, r, y, TIP_IN, px);
        }
        put(x, row, c, p);
      }
    }
  }
  // floor of the inside, seen from above
  for (let j = 0; j < FLOOR.s; j++) for (let i = 0; i < FLOOR.s; i++) {
    const p = [((i + 0.5) / FLOOR.s * 2 - 1) * FLOOR.rad, 21, ((j + 0.5) / FLOOR.s * 2 - 1) * FLOOR.rad];
    const c = glaze(p);
    stain(c, p);
    put(FLOOR.x + i, FLOOR.y + j, c, p);
  }
  // underside: bare clay ring, glazed hollow
  for (let j = 0; j < UNDER.s; j++) for (let i = 0; i < UNDER.s; i++) {
    const p = [((i + 0.5) / UNDER.s * 2 - 1) * UNDER.rad, 0, ((j + 0.5) / UNDER.s * 2 - 1) * UNDER.rad];
    const r = Math.hypot(p[0], p[2]);
    const c = glaze(p);
    mix(c, [138, 120, 94], smooth(0.4, 0.75, fbm(p, 22, 17)) * 0.55);
    const ring = smooth(39, 42, r);
    mix(c, [160, 138, 108], ring);
    mix(c, [112, 104, 92], ring * smooth(0.35, 0.7, fbm(p, 11, 19)) * 0.75);
    mix(c, [92, 78, 58], Math.exp(-(((r - 39) / 2.5) ** 2)) * 0.5);
    put(UNDER.x + i, UNDER.y + j, c, p);
  }
  // broken face: coarse tan clay body with the glaze as a pale skin at each side
  for (let j = 0; j < BREAK.h; j++) for (let i = 0; i < BREAK.w; i++) {
    const r = BREAK.r0 + (i + 0.5) / BREAK.w * (BREAK.r1 - BREAK.r0);
    const y = BREAK.y1 - (j + 0.5) / BREAK.h * (BREAK.y1 - BREAK.y0);
    const p = [r, y, 200];
    const c = [178, 148, 112];
    mix(c, [146, 116, 84], smooth(0.35, 0.7, fbm(p, 6, 23)));
    mix(c, [196, 172, 138], smooth(0.55, 0.8, fbm(p, 3, 29)) * 0.7);
    mix(c, [112, 90, 66], smooth(0.45, 0.75, fbm(p, 13, 31)) * 0.55);
    put(BREAK.x + i, BREAK.y + j, c, p);
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

// ---------- mesh ----------
const polar = (a, r, y) => new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a));

// smooth normal (radial, up) of a profile point, from the segments given
function pnorm(...keys) {
  let nr = 0, ny = 0;
  for (let i = 1; i < keys.length; i++) {
    const a = P[keys[i - 1]], b = P[keys[i]];
    const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy);
    nr += dy / l; ny += -dr / l;
  }
  const l = Math.hypot(nr, ny);
  return [nr / l, ny / l];
}

function ring(key, n, offset = NOTCH - HALF) {
  const [r, y] = P[key];
  const out = [];
  for (let k = 0; k < n; k++) out.push({ a: offset + k / n * TAU, r, y, key });
  return out;
}

function makeGeometry() {
  const pos = [], nor = [], uv = [];
  const push = (v, n, t) => { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(t[0], t[1]); };
  const toUV = (x, y) => [x / W, 1 - y / W];

  // one triangle of the turned wall
  function wall(vs, normals, region) {
    let angs = vs.map(v => v.a);
    const a0 = angs[0];
    angs = angs.map(a => a0 + Math.atan2(Math.sin(a - a0), Math.cos(a - a0)));
    const mid = (angs[0] + angs[1] + angs[2]) / 3;
    const shift = Math.floor(mid / TAU) * TAU;
    vs.forEach((v, i) => {
      const p = polar(v.a, v.r, v.y);
      const [nr, ny] = normals[i];
      const n = new THREE.Vector3(nr * Math.sin(v.a), ny, nr * Math.cos(v.a));
      let t;
      if (region === "floor") t = toUV(FLOOR.x + (p.x / FLOOR.rad + 1) / 2 * FLOOR.s, FLOOR.y + (p.z / FLOOR.rad + 1) / 2 * FLOOR.s);
      else if (region === "under") t = toUV(UNDER.x + (p.x / UNDER.rad + 1) / 2 * UNDER.s, UNDER.y + (p.z / UNDER.rad + 1) / 2 * UNDER.s);
      else {
        const reg = region === "outer" ? OUTER : INNER;
        let s;
        if (v.s !== undefined) s = v.s;
        else s = reg.len[reg.path.indexOf(v.key)];
        t = toUV((angs[i] - shift) / TAU * W, (region === "outer" ? rowOuter : rowInner)(s));
      }
      push(p, n, t);
    });
  }

  // join two rings (any side counts), in profile order
  function band(A, B, nA, nB, region, skip) {
    const norm = a => ((a - (NOTCH - HALF)) % TAU + TAU) % TAU;
    const na = A.length, nb = B.length;
    const ang = (R, i) => norm(R[0].base ?? R[0].a) + i / R.length * TAU;
    let i = 0, j = 0;
    while (i < na || j < nb) {
      const stepA = j >= nb || (i < na && ang(A, i + 1) <= ang(B, j + 1) + 1e-6);
      if (na === nb) {
        const a = A[i], a1 = A[(i + 1) % na], b = B[i], b1 = B[(i + 1) % nb];
        if (!(skip && i === 0)) {
          wall([a, a1, b1], [nA, nA, nB], region);
          wall([a, b1, b], [nA, nB, nB], region);
        }
        i++; j++;
        continue;
      }
      if (stepA) { wall([A[i % na], A[(i + 1) % na], B[j % nb]], [nA, nA, nB], region); i++; }
      else { wall([A[i % na], B[(j + 1) % nb], B[j % nb]], [nA, nB, nB], region); j++; }
    }
  }
  function cap(R, n, region, flip) {
    for (let k = 1; k < R.length - 1; k++) {
      const vs = flip ? [R[0], R[k + 1], R[k]] : [R[0], R[k], R[k + 1]];
      wall(vs, [n, n, n], region);
    }
  }

  const R = ring("R", 8), A = ring("A", 12), B = ring("B", 12);
  const C = ring("C", SIDES), D = ring("D", SIDES), E = ring("E", SIDES), F = ring("F", SIDES);
  const G = ring("G", SIDES), H = ring("H", SIDES), I = ring("I", SIDES), J = ring("J", 12);

  // the wedge: vertices 0 and 1 of the upper rings are the sides of the break
  const close = (rg, half) => {
    rg[0].base = NOTCH - HALF;
    rg[0].a = NOTCH - half; rg[1].a = NOTCH + half;
  };
  close(E, 5.5 * DEG); close(F, 8 * DEG); close(G, 10.5 * DEG); close(H, 9.5 * DEG);
  // the chips' edges are not quite even
  E[1].a += 1 * DEG; F[1].a += 0.8 * DEG; G[0].a -= 0.8 * DEG;

  // underside: a shallow hollow inside the foot ring
  cap(R, [0, -1], "under", true);
  band(R, A, [0, -1], pnorm("R", "A"), "under");
  // foot wall, with a hard edge above and below
  band(A, B, pnorm("A", "B"), pnorm("A", "B"), "outer");
  band(B, C, pnorm("B", "C"), pnorm("B", "C", "D"), "outer");
  band(C, D, pnorm("B", "C", "D"), pnorm("C", "D", "E"), "outer");
  band(D, E, pnorm("C", "D", "E"), pnorm("D", "E"), "outer", true);
  // rolled rim
  band(E, F, pnorm("E", "F"), pnorm("E", "F", "G"), "outer", true);
  band(F, G, pnorm("E", "F", "G"), pnorm("F", "G", "H"), "outer", true);
  const gi = G.map(v => ({ ...v }));
  band(gi, H, pnorm("F", "G", "H"), pnorm("G", "H", "I"), "inner", true);
  band(H, I, pnorm("G", "H", "I"), pnorm("H", "I", "J"), "inner", true);
  const [jr, jy] = pnorm("I", "J"), jl = Math.hypot(jr, jy + 1);
  const nJ = [jr / jl, (jy + 1) / jl];
  band(I, J, pnorm("H", "I", "J"), nJ, "inner");
  cap(J, nJ, "floor", false);

  // tips of the wedge, on the flat facets so the outline stays round
  const onFacet = (tip, lo, hi, reg) => {
    const [r0, y0] = P[lo], [r1, y1] = P[hi];
    const t = (tip.y - y0) / (y1 - y0);
    const r = (r0 + (r1 - r0) * t) * Math.cos(HALF) / Math.cos(tip.a - NOTCH);
    const i = reg.path.indexOf(lo);
    return { a: tip.a, r, y: tip.y, s: reg.len[i] + (reg.len[i + 1] - reg.len[i]) * t };
  };
  const Po = onFacet(TIP_OUT, "D", "E", OUTER);
  const Qi = onFacet(TIP_IN, "H", "I", INNER);
  const no = pnorm("C", "D", "E"), ni = pnorm("H", "I");
  wall([D[0], D[1], Po], [no, no, no], "outer");
  wall([D[1], E[1], Po], [no, pnorm("D", "E"), no], "outer");
  wall([D[0], Po, E[0]], [no, no, pnorm("D", "E")], "outer");
  const nH = pnorm("G", "H", "I"), nI = pnorm("H", "I", "J");
  wall([H[0], Qi, I[0]], [nH, ni, nI], "inner");
  wall([Qi, I[1], I[0]], [ni, nI, nI], "inner");
  wall([Qi, H[1], I[1]], [ni, nH, nI], "inner");

  // the two broken faces, flat, with the clay showing
  const brk = v => {
    const p = polar(v.a, v.r, v.y);
    return { p, t: toUV(BREAK.x + (v.r - BREAK.r0) / (BREAK.r1 - BREAK.r0) * BREAK.w,
                        BREAK.y + (BREAK.y1 - v.y) / (BREAK.y1 - BREAK.y0) * BREAK.h) };
  };
  const face = (tri, want) => {
    const q = tri.map(brk);
    const n = new THREE.Vector3().subVectors(q[1].p, q[0].p)
      .cross(new THREE.Vector3().subVectors(q[2].p, q[0].p)).normalize();
    if (n.dot(want) < 0) { [q[1], q[2]] = [q[2], q[1]]; n.negate(); }
    for (const v of q) push(v.p, n, v.t);
  };
  const tangent = new THREE.Vector3(Math.cos(NOTCH), 0, -Math.sin(NOTCH));
  [0, 1].forEach(k => {
    const want = tangent.clone().multiplyScalar(k ? -1 : 1).add(new THREE.Vector3(0, 0.3, 0));
    face([G[k], F[k], H[k]], want);
    face([F[k], E[k], H[k]], want);
    face([E[k], Qi, H[k]], want);
    face([E[k], Po, Qi], want);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos.map(v => v / 1000), 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.3, metalness: 0 });
  const bowl = new THREE.Mesh(makeGeometry(), mat);
  bowl.name = "bowl";
  const group = new THREE.Group();
  group.name = "bowl";
  group.add(bowl);
  return group;
}
