import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// A plastic shower curtain pulled down in a heap. One thin sheet seen from both sides,
// plus two rings. Plan coordinates below are x (right) and z (front), in metres.

const TOP = 0.298;              // the straight top edge, at the front
const EYE_IN = 0.030;           // eyelet centre, in from the top edge
const EYES = [                  // x, state
  [-0.425, "torn"], [-0.318, "ring"], [-0.212, "torn"], [-0.105, "whole"],
  [0.002, "torn"], [0.108, "ring"], [0.214, "torn"], [0.320, "whole"],
];

// Folds. Each node: x, z, height, width to the front, width to the back, lean forward.
// A node of height 0 is where a fold starts (a pinch) or dies out.
const FOLDS = [
  // the big one, falling forward over itself
  [[-0.350, 0.168, 0], [-0.270, 0.100, 0.070, 0.050, 0.055, 0.015], [-0.165, 0.050, 0.128, 0.076, 0.070, 0.044],
   [-0.040, 0.012, 0.150, 0.090, 0.076, 0.068], [0.080, -0.008, 0.124, 0.082, 0.072, 0.052],
   [0.170, -0.052, 0.070, 0.064, 0.064, 0.016], [0.250, -0.112, 0]],
  // along the back
  [[-0.440, -0.105, 0], [-0.355, -0.150, 0.066, 0.048, 0.055, -0.006], [-0.245, -0.180, 0.098, 0.068, 0.064, -0.018],
   [-0.125, -0.168, 0.080, 0.056, 0.060, -0.006], [-0.010, -0.188, 0.090, 0.064, 0.066, -0.018],
   [0.110, -0.220, 0.058, 0.048, 0.050, 0], [0.205, -0.262, 0]],
  // across the right end, from a pinch near the eyelets
  [[0.165, 0.185, 0], [0.245, 0.118, 0.052, 0.046, 0.046, 0], [0.318, 0.040, 0.100, 0.062, 0.062, 0.006],
   [0.362, -0.060, 0.082, 0.062, 0.056, 0], [0.370, -0.155, 0.056, 0.050, 0.050, 0], [0.335, -0.245, 0]],
  // a low rope of a fold on the left
  [[-0.455, 0.140, 0], [-0.402, 0.046, 0.052, 0.038, 0.040, 0], [-0.320, -0.034, 0.062, 0.044, 0.042, 0],
   [-0.215, -0.072, 0.034, 0.032, 0.028, 0], [-0.105, -0.092, 0]],
  // a short wrinkle in the front flat
  [[-0.060, 0.192, 0], [0.035, 0.158, 0.034, 0.034, 0.036, 0.008], [0.110, 0.112, 0.026, 0.030, 0.032, 0], [0.165, 0.070, 0]],
];

// Outline, going round: the top edge, then the right and back (the bottom hem), then the left side.
const TOPX = [-0.475, -0.372, -0.265, -0.158, -0.052, 0.055, 0.161, 0.267, 0.388];
const HEM = [ // x, z, lift
  [0.445, 0.232, 0.004], [0.474, 0.140, 0.020], [0.448, 0.052, 0.006], [0.436, -0.045, 0.000],
  [0.458, -0.135, 0.012], [0.475, -0.222, 0.034], [0.420, -0.296, 0.012], [0.318, -0.318, 0.002],
  [0.215, -0.296, 0.000], [0.105, -0.283, 0.004], [-0.005, -0.306, 0.010], [-0.110, -0.325, 0.022],
  [-0.215, -0.312, 0.008], [-0.320, -0.276, 0.000], [-0.405, -0.284, 0.010], [-0.462, -0.250, 0.028],
];
const SIDE = [[-0.452, -0.160, 0.008], [-0.437, -0.062, 0.000], [-0.452, 0.030, 0.004], [-0.474, 0.118, 0.000], [-0.470, 0.210, 0.002]];
const FLAT = [ // loose points in the quiet cloth
  [-0.372, 0.230], [-0.265, 0.228], [-0.158, 0.232], [-0.052, 0.236], [0.055, 0.230], [0.161, 0.234], [0.267, 0.228], [0.375, 0.210],
  [0.160, 0.008, 0.004], [0.262, -0.190, 0.004], [-0.190, 0.165, 0.004], [-0.385, -0.060, 0.006], [0.405, 0.135, 0.008], [0.190, 0.130, 0.002],
];

// Put a point halfway along each stretch of a fold, on a smooth curve, so crests run round.
function smooth(fold, skip = []) {
  const out = [];
  fold.forEach((n, i) => {
    out.push(n);
    if (i === fold.length - 1 || skip.includes(i)) return;
    const a = fold[Math.max(0, i - 1)], b = fold[i + 1], c = fold[Math.min(fold.length - 1, i + 2)];
    out.push([0, 1, 2, 3, 4, 5].map((k) => {
      const p0 = a[k] || 0, p1 = n[k] || 0, p2 = b[k] || 0, p3 = c[k] || 0;
      const mid = (9 * (p1 + p2) - p0 - p3) / 16;
      if (k < 2) return mid;
      const end = !n[2] || !b[2];                  // near a pinch, grow gently
      return k === 5 ? mid : Math.max(0, end ? mid * (k === 2 ? 1 : 1.1) : mid);
    }));
  });
  return out;
}

function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

/* ---------- mesh ---------- */

function buildSheet() {
  const P = [], fixed = [], boundary = [];
  const lines = { crest: [], front: [], back: [] };
  const add = (x, z, y = 0.0015, dx = 0, dz = 0) => P.push({ x, z, X: x + dx, Y: y, Z: z + dz }) - 1;
  const chain = (ids) => { for (let i = 1; i < ids.length; i++) if (ids[i - 1] !== ids[i]) fixed.push([ids[i - 1], ids[i]]); };

  for (const x of TOPX) boundary.push(add(x, TOP, 0.0015));
  const nTop = boundary.length;
  for (const [x, z, y] of HEM) boundary.push(add(x, z, y + 0.0015));
  const hemEnd = boundary.length;
  for (const [x, z, y] of SIDE) boundary.push(add(x, z, y + 0.0015));
  chain([...boundary, boundary[0]]);

  const folds = [smooth(FOLDS[0]), smooth(FOLDS[1], [0, 5]), smooth(FOLDS[2], [4]), FOLDS[3], FOLDS[4]];
  for (const fold of folds) {
    const rows = [[], [], [], [], []]; // front foot, front shoulder, crest, back shoulder, back foot
    fold.forEach((n, i) => {
      const [x, z, h, wf, wb, lean] = n;
      if (!h) { const id = add(x, z, 0.002); rows.forEach((r) => r.push(id)); return; }
      const a = fold[Math.max(0, i - 1)], b = fold[Math.min(fold.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1];
      const l = Math.hypot(tx, tz); tx /= l; tz /= l;
      const nx = -tz, nz = tx;                     // across the fold, to its front side
      const at = (off, y, lz) => add(x + nx * off, z + nz * off, y, nx * lz * 0.5, lz);
      rows[0].push(at(wf, 0.0035, 0));
      rows[1].push(at(wf * 0.46, h * 0.71, lean * 0.82));
      rows[2].push(at(0, h, lean));
      rows[3].push(at(-wb * 0.45, h * 0.76, lean * 0.62));
      rows[4].push(at(-wb, 0.0035, 0));
    });
    rows.forEach(chain);
    lines.front.push(rows[0]); lines.crest.push(rows[2]); lines.back.push(rows[4]);
  }
  for (const [x, z, y] of FLAT) add(x, z, (y || 0) + 0.0015);

  const tris = triangulate(P, fixed, boundary);
  return { P, tris, boundary, nTop, hemEnd, lines };
}

// Delaunay in plan, with the fold lines and outline forced in as edges.
function triangulate(P, fixed, boundary) {
  const pt = P.map((p) => [p.x, p.z]);
  const n = pt.length;
  pt.push([-10, -10], [10, -10], [0, 10]);
  const orient = (a, b, c) => (pt[b][0] - pt[a][0]) * (pt[c][1] - pt[a][1]) - (pt[b][1] - pt[a][1]) * (pt[c][0] - pt[a][0]);
  const ccw = (a, b, c) => (orient(a, b, c) > 0 ? [a, b, c] : [a, c, b]);
  const inCircle = ([a, b, c], d) => {
    const m = [a, b, c].map((i) => {
      const x = pt[i][0] - pt[d][0], y = pt[i][1] - pt[d][1];
      return [x, y, x * x + y * y];
    });
    return m[0][0] * (m[1][1] * m[2][2] - m[2][1] * m[1][2]) - m[0][1] * (m[1][0] * m[2][2] - m[2][0] * m[1][2])
      + m[0][2] * (m[1][0] * m[2][1] - m[2][0] * m[1][1]) > 1e-15;
  };
  let T = [ccw(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const bad = T.filter((t) => inCircle(t, i));
    const edges = new Map();
    for (const t of bad) for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3], key = a < b ? a + "_" + b : b + "_" + a;
      edges.set(key, edges.has(key) ? null : [a, b]);
    }
    T = T.filter((t) => !bad.includes(t));
    for (const e of edges.values()) if (e) T.push(ccw(e[0], e[1], i));
  }
  const find = (a, b) => T.findIndex((t) => { const k = t.indexOf(a); return k >= 0 && t[(k + 1) % 3] === b; });
  const cross = (a, b, c, d) => orient(a, b, c) * orient(a, b, d) < -1e-14 && orient(c, d, a) * orient(c, d, b) < -1e-14;
  const isFixed = new Set();
  const key = (a, b) => (a < b ? a + "_" + b : b + "_" + a);
  const flip = (a, b) => {
    const i = find(a, b), j = find(b, a);
    if (i < 0 || j < 0) return null;
    const c = T[i].find((v) => v !== a && v !== b), d = T[j].find((v) => v !== a && v !== b);
    if (!(orient(c, a, d) > 1e-14 && orient(d, b, c) > 1e-14)) return null;
    T[i] = [c, a, d]; T[j] = [d, b, c];
    return [c, d];
  };
  for (const [u, v] of fixed) {
    for (let guard = 0; guard < 500 && find(u, v) < 0 && find(v, u) < 0; guard++) {
      let done = false;
      for (const t of T) {
        for (let k = 0; k < 3 && !done; k++) {
          const a = t[k], b = t[(k + 1) % 3];
          if (cross(u, v, a, b) && !isFixed.has(key(a, b)) && flip(a, b)) done = true;
        }
        if (done) break;
      }
      if (!done) break;
    }
    if (find(u, v) < 0 && find(v, u) < 0) console.warn("edge not made", u, v);
    isFixed.add(key(u, v));
  }
  for (let pass = 0; pass < 20; pass++) {
    let changed = false;
    for (let i = 0; i < T.length; i++) for (let k = 0; k < 3; k++) {
      const a = T[i][k], b = T[i][(k + 1) % 3];
      if (isFixed.has(key(a, b))) continue;
      const j = find(b, a);
      if (j < 0) continue;
      const d = T[j].find((v) => v !== a && v !== b);
      if (inCircle(T[i], d) && flip(a, b)) changed = true;
    }
    if (!changed) break;
  }
  const poly = boundary.map((i) => pt[i]);
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  return T.filter((t) => t.every((v) => v < n) && inside((pt[t[0]][0] + pt[t[1]][0] + pt[t[2]][0]) / 3, (pt[t[0]][1] + pt[t[1]][1] + pt[t[2]][1]) / 3))
    .map(([a, b, c]) => [a, c, b]); // counter-clockwise seen from above
}

// Unfold the sheet flat, so the print keeps its true size over the folds.
// Each point moves toward its true distances, never so far that a triangle turns over.
function unfold({ P, tris, nTop }) {
  const uv = P.map((p) => [p.x, p.z]);
  const near = P.map(() => new Set()), around = P.map(() => []);
  const room = tris.map((t) => {
    const [a, b, c] = t.map((i) => P[i]);
    const e = [b.X - a.X, b.Y - a.Y, b.Z - a.Z], f = [c.X - a.X, c.Y - a.Y, c.Z - a.Z];
    t.forEach((i, k) => { near[i].add(t[(k + 1) % 3]).add(t[(k + 2) % 3]); });
    return 0.45 * Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); // twice the area
  });
  tris.forEach((t, n) => t.forEach((i) => around[i].push(n)));
  const area = (n) => {
    const [a, b, c] = tris[n].map((i) => uv[i]);
    return (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
  };
  for (let it = 0; it < 500; it++) {
    for (let i = nTop; i < P.length; i++) {
      let mx = 0, my = 0;
      for (const j of near[i]) {
        const L = Math.hypot(P[i].X - P[j].X, P[i].Y - P[j].Y, P[i].Z - P[j].Z);
        const dx = uv[j][0] - uv[i][0], dy = uv[j][1] - uv[i][1], d = Math.hypot(dx, dy) || 1e-6;
        mx += (dx * (d - L)) / d; my += (dy * (d - L)) / d;
      }
      const old = uv[i].slice(), was = around[i].map(area);
      uv[i][0] += (mx * 0.6) / (near[i].size || 1); uv[i][1] += (my * 0.6) / (near[i].size || 1);
      if (around[i].some((n, k) => area(n) < Math.min(was[k], room[n]))) uv[i] = old;
    }
  }
  return uv;
}

/* ---------- paint ---------- */

const SIZE = 1024, SWATCH = 64;

function paint(mesh, uv) {
  const { boundary, nTop, hemEnd, lines } = mesh;
  const us = uv.map((p) => p[0]), vs = uv.map((p) => p[1]);
  const u0 = Math.min(...us) - 0.006, v0 = Math.min(...vs) - 0.006;
  const S = Math.min(SIZE / (Math.max(...us) + 0.006 - u0), (SIZE - SWATCH) / (Math.max(...vs) + 0.006 - v0)); // px per metre
  const px = (i) => [(uv[i][0] - u0) * S, (uv[i][1] - v0) * S];
  const at = (x, z) => [(x - u0) * S, (z - v0) * S];
  const m = (v) => v * S;
  const rand = rng(8123);

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const hcan = document.createElement("canvas");
  hcan.width = hcan.height = SIZE / 2;
  const h = hcan.getContext("2d");
  h.scale(0.5, 0.5);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, SIZE, SIZE);

  g.fillStyle = "rgb(169,166,149)";
  g.fillRect(0, 0, SIZE, SIZE);

  // soft dab
  const dab = (x, y, r, col, a, ctx = g) => {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(0.55, `rgba(${col},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // slow unevenness
  for (let i = 0; i < 170; i++) {
    const c = rand() < 0.5 ? "124,122,108" : "186,186,180";
    dab(rand() * SIZE, rand() * SIZE, 40 + rand() * 110, c, 0.09 + rand() * 0.1);
  }

  // print: faded blue-grey leaf sprigs, half-dropped
  const leaf = (len, wid) => {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(len * 0.25, -wid, len * 0.7, -wid * 0.75, len, 0);
    g.bezierCurveTo(len * 0.7, wid * 0.7, len * 0.3, wid * 0.95, 0, 0);
    g.fill();
    g.strokeStyle = "rgba(172,172,160,0.75)";
    g.lineWidth = m(0.0022);
    g.beginPath(); g.moveTo(len * 0.08, 0); g.quadraticCurveTo(len * 0.5, -wid * 0.1, len * 0.86, 0); g.stroke();
  };
  const pitch = 0.148;
  let col = 0;
  for (let x = u0 + 0.05; x < u0 + SIZE / S + 0.05; x += pitch, col++) {
    let row = 0;
    for (let z = v0 + 0.02 + (col % 2) * pitch * 0.5; z < v0 + SIZE / S; z += pitch, row++) {
      g.save();
      g.translate(...at(x + (rand() - 0.5) * 0.01, z + (rand() - 0.5) * 0.01));
      g.rotate(((col + row) % 2 ? -0.85 : -2.25) + (rand() - 0.5) * 0.15);
      const tone = (row + col * 2) % 3 === 0 ? "82,110,118" : "76,98,120";
      g.strokeStyle = `rgba(${tone},0.74)`;
      g.lineWidth = m(0.0045);
      g.lineCap = "round";
      g.beginPath(); g.moveTo(m(-0.052), m(0.004)); g.quadraticCurveTo(0, m(-0.010), m(0.042), m(0.002)); g.stroke();
      g.fillStyle = `rgba(${tone},0.72)`;
      for (const [lx, ly, a, l] of [[-0.030, -0.004, -0.85, 0.046], [-0.012, -0.006, 0.80, 0.044], [0.014, -0.006, -0.75, 0.040], [0.040, 0.001, 0.05, 0.038]]) {
        g.save(); g.translate(m(lx), m(ly)); g.rotate(a); leaf(m(l), m(l * 0.30)); g.restore();
      }
      g.restore();
    }
  }
  // the print rubbed pale here and there
  for (let i = 0; i < 60; i++) dab(rand() * SIZE, rand() * SIZE, 30 + rand() * 80, "171,168,153", 0.2 + rand() * 0.35);

  // lines through unfolded points
  const spline = (pts, step) => {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), k = Math.max(1, Math.ceil(L / step));
      for (let j = 0; j < k; j++) out.push([ax + ((bx - ax) * j) / k, ay + ((by - ay) * j) / k, (i + j / k) / (pts.length - 1), -(by - ay) / L, (bx - ax) / L]);
    }
    return out;
  };

  // fold tops paler, valleys darker and grimier
  lines.crest.forEach((row) => {
    for (const [x, y, t] of spline(row.map(px), 6)) dab(x, y, m(0.028), "206,206,198", 0.12 * Math.sin(Math.PI * t));
  });
  [lines.front, lines.back].forEach((set, s) => set.forEach((row) => {
    for (const [x, y, t] of spline(row.map(px), 7)) dab(x, y, m(0.032), "70,68,58", (s ? 0.12 : 0.19) * Math.sin(Math.PI * t));
  }));

  // packing creases: straight, and a few sharp wrinkles from the pinches
  const crease = (x1, y1, x2, y2, a) => {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    for (const [ctx, off, colr, w] of [[g, 1.6, `rgba(206,206,196,${a})`, 2.4], [g, -1.4, `rgba(112,100,74,${a * 0.75})`, 2], [h, 2.5, `rgba(190,190,190,${a * 1.6})`, 5], [h, -2.5, `rgba(70,70,70,${a * 1.6})`, 5]]) {
      ctx.fillStyle = colr;
      ctx.beginPath();
      ctx.moveTo(x1 + nx * off, y1 + ny * off);
      ctx.lineTo((x1 + x2) / 2 + nx * (off + w), (y1 + y2) / 2 + ny * (off + w));
      ctx.lineTo(x2 + nx * off, y2 + ny * off);
      ctx.lineTo((x1 + x2) / 2 + nx * (off - w), (y1 + y2) / 2 + ny * (off - w));
      ctx.fill();
    }
  };
  for (const x of [-0.265, -0.05, 0.165]) crease(...at(x, TOP), ...at(x - 0.008, -0.34), 0.30);
  crease(...at(-0.48, 0.195), ...at(0.47, 0.188), 0.30);
  for (const f of [0, 2, 3]) {
    const row = lines.crest[f], [ax, ay] = px(row[0]), [bx, by] = px(row[1]);
    const dir = Math.atan2(ay - by, ax - bx);
    for (const k of [-1.3, 0.9]) {
      const a = dir + k * 0.42, L = m(0.06 + rand() * 0.05);
      crease(ax + Math.cos(a) * m(0.02), ay + Math.sin(a) * m(0.02), ax + Math.cos(a) * L, ay + Math.sin(a) * L, 0.3);
    }
  }

  // one long, faint, pale tan water line, a hand's width in from the bottom hem
  const hemIds = boundary.slice(nTop - 1, hemEnd);
  const hemPts = spline(hemIds.map(px), 4);
  const inward = (p, d) => { // toward the sheet
    const sgn = p[3] * (at(-0.05, 0.02)[0] - p[0]) + p[4] * (at(-0.05, 0.02)[1] - p[1]) > 0 ? 1 : -1;
    return [p[0] + p[3] * sgn * d, p[1] + p[4] * sgn * d];
  };
  const wob = (t, s) => Math.sin(t * 23 + s) * 0.5 + Math.sin(t * 57 + s * 2.3) * 0.3 + Math.sin(t * 131 + s * 4.1) * 0.2;
  const water = [[0.425, 0.175], [0.345, 0.075], [0.322, -0.040], [0.315, -0.140], [0.235, -0.185], [0.095, -0.165],
    [-0.040, -0.142], [-0.170, -0.190], [-0.300, -0.200], [-0.440, -0.160]].map((q) => at(...q));
  const curve = []; // a smooth curve through those points
  for (let i = 0; i < water.length - 1; i++) {
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((k) => water[Math.max(0, Math.min(water.length - 1, k))]);
    for (let j = 0; j < 12; j++) {
      const t = j / 12;
      curve.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
  }
  for (const [x, y, t, nx, ny] of spline(curve, 2)) {
    const o = wob(t, 1) * m(0.005), w = 0.8 + wob(t, 5) * 0.35, ends = Math.min(1, t * 8, (1 - t) * 8);
    // a faint wash on the hem side of the line, and the dried edge itself
    dab(x + nx * (o - m(0.006)), y + ny * (o - m(0.006)), m(0.011) * w, "156,126,84", 0.06 * ends);
    dab(x + nx * o + rand() - 0.5, y + ny * o + rand() - 0.5, 2.2 + w * 1.6, "146,112,70", (0.19 + 0.1 * Math.max(0, wob(t, 9))) * ends);
  }

  // mildew: tiny grey-black specks, crowded on the bottom hem and in the two valleys beside it,
  // gone within 120 mm of the hem, and never up on a fold
  const flat = mesh.tris.map((t) => ({ q: t.map(px), y: t.map((i) => mesh.P[i].Y) }));
  const height = (x, y) => {
    for (const { q: [a, b, c], y: h3 } of flat) {
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d;
      const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) return u * h3[0] + v * h3[1] + (1 - u - v) * h3[2];
    }
    return null;
  };
  const bottom = hemPts.filter((p) => p[2] > 1 / (hemIds.length - 1)); // not the corner by the eyelets
  const hemDist = (x, y) => bottom.reduce((best, p) => Math.min(best, Math.hypot(x - p[0], y - p[1])), 1e9);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(rand() * 6.283);
  const colony = (cx, cy, count, spread, strength, thin = 1) => {
    for (let i = 0; i < count; i++) {
      const x = cx + gauss() * spread, y = cy + gauss() * spread;
      const far = hemDist(x, y) / m(0.120);
      if (far >= 1 || rand() < far * far * thin) continue;
      const h3 = height(x, y);
      if (h3 === null || h3 > 0.014 + Math.pow(rand(), 0.8) * 0.038) continue; // thins up the flank, no hard edge
      const r = 1.2 + Math.pow(rand(), 2.0) * 1.8 * (1 - far * 0.5);
      dab(x, y, r, rand() < 0.7 ? "30,31,29" : "58,60,56", (0.7 + rand() * 0.3) * strength * (1 - far * 0.4 * thin));
    }
  };
  for (let i = 0; i < 1500; i++) {
    const p = bottom[Math.floor(rand() * bottom.length)];
    const thick = 0.55 + 0.45 * wob(p[2], 3);
    if (rand() > 0.25 + thick) continue;
    const [x, y] = inward(p, Math.pow(rand(), 1.8) * m(0.115));
    colony(x, y, 4 + Math.floor(rand() * 15 * (0.4 + thick)), m(0.004 + rand() * 0.008), 1);
    if (i % 9 === 0 && hemDist(x, y) < m(0.06)) dab(x, y, m(0.012 + rand() * 0.014), "62,64,58", 0.10);
  }
  for (const row of [lines.front[2], lines.back[1]]) { // the right end's outer valley, and the one behind the back fold
    const s = spline(row.map(px), 3);
    for (let i = 0; i < 520; i++) {
      const p = s[Math.floor(rand() * s.length)];
      if (rand() > 0.25 + Math.sin(Math.PI * p[2])) continue;
      const off = gauss() * m(0.010);
      colony(p[0] + p[3] * off, p[1] + p[4] * off, 3 + Math.floor(rand() * 13), m(0.004 + rand() * 0.006), 1, 0.35);
    }
  }

  // hems: a welded band with a soft lit edge and a shaded one
  const band = (pts, width, colr, a, wd) => {
    g.strokeStyle = `rgba(${colr},${a})`;
    g.lineWidth = wd;
    g.lineJoin = g.lineCap = "round";
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
  };
  const offsetIn = (ids, d) => ids.map((id, i) => {
    const a = px(ids[Math.max(0, i - 1)]), b = px(ids[Math.min(ids.length - 1, i + 1)]), p = px(id);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return inward([p[0], p[1], 0, -(b[1] - a[1]) / L, (b[0] - a[0]) / L], d);
  });
  for (const ids of [hemIds, boundary.slice(hemEnd - 1).concat(boundary[0])]) {
    band(offsetIn(ids, m(0.011)), 0, "200,200,190", 0.16, m(0.022));
    band(offsetIn(ids, m(0.025)), 0, "84,82,68", 0.42, m(0.0042));
    band(offsetIn(ids, m(0.029)), 0, "208,208,198", 0.55, m(0.0036));
  }
  // top hem: a doubled strip, a little yellower, holding the eyelets
  const topY = at(0, TOP)[1];
  g.fillStyle = "rgba(148,140,112,0.28)";
  g.fillRect(0, topY - m(0.060), SIZE, m(0.060));
  const rule = (y, colr, w) => { g.fillStyle = colr; g.fillRect(0, y - w / 2, SIZE, w); h.fillStyle = colr; h.fillRect(0, y - w / 2, SIZE, w); };
  rule(topY - m(0.061), "rgba(82,78,62,0.60)", m(0.0045));
  rule(topY - m(0.056), "rgba(208,208,198,0.70)", m(0.0040));
  rule(topY - m(0.004), "rgba(208,208,198,0.45)", m(0.0040));

  // fine grain over everything
  const img = g.getImageData(0, 0, SIZE, SIZE), d = img.data;
  const cell = new Float32Array((SIZE / 2) * (SIZE / 2)).map(() => rand() - 0.5);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const n = cell[(y >> 1) * (SIZE / 2) + (x >> 1)] * 9 + (rand() - 0.5) * 5, i = (y * SIZE + x) * 4;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);

  // eyelets and torn slots
  for (const [ex, state] of EYES) {
    const [x, y] = at(ex, TOP - EYE_IN);
    if (state === "torn") {
      // the hole pulled out to the edge: cut clear through, each one torn its own way
      const top = topY + 3, lean = (rand() - 0.5) * m(0.022), wd = 0.8 + rand() * 0.75;
      const side = (sgn) => [[0.0080, -0.004], [0.0062, 0.008], [0.0085, 0.015], [0.0090, 0.021], [0.0135, 0.026]]
        .map(([dx, dy], k) => [x + sgn * m(dx) * wd * (0.7 + rand() * 0.65) + lean * k / 5, y + m(dy + (rand() - 0.5) * 0.004)]);
      const cut = [...side(-1), [x - m(0.016) * wd + lean, top], [x + m(0.015) * wd + lean, top], ...side(1).reverse()];
      const shape = () => {
        g.beginPath();
        g.moveTo(...cut[0]);
        cut.slice(1).forEach((q) => g.lineTo(...q));
        g.quadraticCurveTo(x, y - m(0.016), ...cut[0]);
        g.closePath();
      };
      dab(x, y - m(0.004), m(0.030), "120,88,52", 0.45);
      shape();
      g.lineJoin = "round";
      // grime caught round the torn edge, in soft uneven dabs
      for (const [qx, qy] of cut) dab(qx, qy, m(0.006 + rand() * 0.007), "104,82,52", 0.3 + rand() * 0.35);
      shape();
      g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.fill(); g.restore();
    } else {
      dab(x, y, m(0.030), "140,100,54", 0.40);
      g.fillStyle = "rgb(120,116,104)";
      g.beginPath(); g.arc(x, y, m(0.0165), 0, 7); g.fill();
      g.strokeStyle = "rgba(190,188,176,0.9)"; g.lineWidth = m(0.0042);
      g.beginPath(); g.arc(x, y, m(0.0125), 3.3, 5.6); g.stroke();
      g.strokeStyle = "rgba(78,62,44,0.8)";
      g.beginPath(); g.arc(x, y, m(0.0130), 0.2, 2.6); g.stroke();
      g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
      g.beginPath(); g.arc(x, y, m(0.0085), 0, 7); g.fill(); g.restore();
      h.fillStyle = "rgb(200,200,200)";
      h.beginPath(); h.arc(x, y, m(0.0165), 0, 7); h.fill();
    }
  }

  // swatch for the rings: dull plated metal, browned in patches
  g.fillStyle = "rgb(112,108,98)";
  g.fillRect(0, SIZE - SWATCH + 8, SIZE, SWATCH - 8);
  for (let i = 0; i < 260; i++) {
    const x = rand() * SIZE, y = SIZE - SWATCH + 8 + rand() * (SWATCH - 8);
    dab(x, y, 5 + rand() * 16, rand() < 0.6 ? "92,66,46" : "160,158,148", 0.25 + rand() * 0.3);
  }

  // normal map from the height picture
  const W = SIZE / 2;
  const hd = h.getImageData(0, 0, W, W).data;
  const ncan = document.createElement("canvas");
  ncan.width = ncan.height = W;
  const nc = ncan.getContext("2d");
  const out = nc.createImageData(W, W);
  const H = (x, y) => hd[(Math.min(W - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 2.2, dy = (H(x, y - 1) - H(x, y + 1)) * 2.2;
    const l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    out.data[i] = 128 - (127 * dx) / l; out.data[i + 1] = 128 - (127 * dy) / l; out.data[i + 2] = 128 + 127 / l; out.data[i + 3] = 255;
  }
  nc.putImageData(out, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(ncan);
  return { map, normalMap, toUV: (i) => { const [x, y] = px(i); return [x / SIZE, 1 - y / SIZE]; } };
}

/* ---------- assembly ---------- */

export default function make() {
  const group = new THREE.Group();
  group.name = "shower_curtain";

  const sheet = buildSheet();
  const uv = unfold(sheet);
  const { map, normalMap, toUV } = paint(sheet, uv);

  const pos = [], tuv = [];
  for (const t of sheet.tris) for (const i of t) {
    const p = sheet.P[i];
    pos.push(p.X, p.Y, p.Z);
    tuv.push(...toUV(i));
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(tuv, 2));
  geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(62));

  const vinyl = new THREE.MeshStandardMaterial({
    name: "vinyl", map, normalMap, roughness: 0.38, metalness: 0,
    side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const curtain = new THREE.Mesh(geo, vinyl);
  curtain.name = "curtain";
  group.add(curtain);

  const metal = new THREE.MeshStandardMaterial({ name: "ring_metal", map, roughness: 0.38, metalness: 0.45 });
  const R = 0.032, r = 0.0048;
  // Each ring passes down through its eyelet, then lies over toward the front edge.
  const rings = [[-0.318, 0.75, 0.07], [0.108, -0.55, 0.13]]; // eyelet x, heading, tilt
  rings.forEach(([ex, head, tilt], k) => {
    const g = new THREE.TorusGeometry(R, r, 3, 12);
    const a = g.attributes.uv;
    for (let i = 0; i < a.count; i++) a.setXY(i, 0.05 + a.getX(i) * 0.3 + k * 0.45, (8 + a.getY(i) * 40) / SIZE);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, R);                                   // its far side sits at the origin
    g.rotateX(-tilt);                                       // lift it a little off the sheet
    g.rotateY(head);
    const ring = new THREE.Mesh(g, metal);
    ring.name = "ring_" + (k + 1);
    ring.position.set(ex, r, TOP - EYE_IN);
    group.add(ring);
  });

  // set it on the ground
  group.updateMatrixWorld(true);
  const low = new THREE.Box3().setFromObject(group, true).min.y;
  for (const c of group.children) c.position.y -= low;
  return group;
}
