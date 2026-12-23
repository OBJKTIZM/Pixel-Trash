import * as THREE from "three";

// A folding wooden drying rack, standing open, found as junk.
// Two crossed side frames (flat slats), ten dowels, two hinge pins. One 512 px atlas.

const TEX = 512;
const BASE_Z = 0.170;          // foot centre, front/back
const TOP_Y = 0.945;           // centre of the rounded slat end
const W = 0.040, T = 0.018;    // slat width and thickness
const HALF = 0.350;            // outer face of the outer frame
const DOWEL_R = 0.010;
const LEAN = 0.065;            // sideways sway, m per m of height
const S0 = -0.012, S1 = 1.030; // length of slat covered by the texture
const DOWELS = [0.11, 0.64, 0.755, 0.87, 0.98];

const LEN = Math.hypot(2 * BASE_Z, TOP_Y);
const PIN = { z: 0, y: TOP_Y / 2 };

// frame a: foot at the front, leaning back. frame b: the other way, inside a.
function frameDef(dir, xOut) {
  const d = [-dir * 2 * BASE_Z / LEN, TOP_Y / LEN]; // (z, y) up the slat
  const n = [d[1] * dir, -d[0] * dir];              // (z, y) across, towards the upper face
  const b = [dir * BASE_Z, 0];
  const at = (s, c = 0) => [b[0] + d[0] * s + n[0] * c, b[1] + d[1] * s + n[1] * c];
  return { d, n, b, at, xOut, xIn: xOut - T };
}
const FA = frameDef(1, HALF);
const FB = frameDef(-1, HALF - T);

// atlas columns (px)
const BROAD = { aOut: [0, 40], aIn: [40, 40], bOut: [80, 40], bIn: [120, 40] };
const EDGE = { aUp: [160, 20], aDn: [180, 20], bUp: [200, 20], bDn: [220, 20] };
const DOW = [240, 24]; // first column, width; 8 of them
const BREAK = [440, 0, 72, 96];
const METAL = [440, 104, 72, 72];

// ---------------- texture ----------------
function hash(x, y, k) {
  let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, k) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, k), b = hash(xi + 1, yi, k), c = hash(xi, yi + 1, k), e = hash(xi + 1, yi + 1, k);
  return (a + (b - a) * fx) * (1 - fy) + (c + (e - c) * fx) * fy;
}
const smooth = (e0, e1, v) => {
  const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const mix = (col, to, a) => { for (let i = 0; i < 3; i++) col[i] += (to[i] - col[i]) * a; };

const WOOD = [144, 136, 122];

// plain old softwood: u across (m), s along (m)
function wood(u, s, k) {
  const col = WOOD.slice();
  const tone = (noise(s * 7, u * 30, k) - 0.5) * 0.13 + (noise(s * 23, u * 70, k + 1) - 0.5) * 0.06;
  const streak = noise(u * 420 + noise(s * 4, 0, k + 2) * 3, s * 9, k + 3) - 0.5;
  const fine = noise(u * 900, s * 140, k + 4) - 0.5;
  const f = 1 + tone + streak * 0.17 + fine * 0.10;
  for (let i = 0; i < 3; i++) col[i] *= f;
  // bleached silver in slow patches
  mix(col, [148, 147, 141], smooth(0.45, 0.9, noise(s * 5, u * 25, k + 5)) * 0.5);
  return col;
}

// black mildew: a ragged merged mass at the feet, breaking into specks above
function mildew(col, u, y, k) {
  if (y > 0.25) return;
  const ragged = (noise(u * 95, y * 55, k + 20) - 0.5) * 0.085 + (noise(u * 300, y * 230, k + 21) - 0.5) * 0.045;
  // grey-green bloom under the black
  mix(col, [94, 93, 78], smooth(0.19, 0.04, y + ragged) * 0.42);
  mix(col, [38, 38, 32], smooth(0.100, 0.038, y + ragged) * (0.74 + 0.22 * noise(u * 260, y * 200, k + 22)));
  // specks: uneven sizes, in clusters, thinning upward
  const du = u + (noise(u * 380, y * 380, k + 27) - 0.5) * 0.004;
  const dy = y + (noise(u * 380, y * 380, k + 28) - 0.5) * 0.004;
  let a = 0;
  for (const [cell, size, odds, j0] of [[0.0125, 0.0050, 0.55, 23], [0.0062, 0.0027, 0.75, 43]]) {
    const cu = Math.floor(du / cell), cy = Math.floor(dy / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const x = cu + i, z = cy + j;
      const h = (z + 0.5) * cell;
      const clump = smooth(0.3, 0.7, noise(x * cell * 45, z * cell * 30, k + j0 + 6));
      if (hash(x, z, k + j0) > smooth(0.23, 0.05, h) * odds * (0.3 + clump)) continue;
      const ex = du - (x + hash(x, z, k + j0 + 1) * 1.2 - 0.1) * cell, ey = dy - (z + hash(x, z, k + j0 + 2) * 1.2 - 0.1) * cell;
      const r = size * (0.35 + 0.65 * hash(x, z, k + j0 + 3)) * (0.5 + 0.5 * smooth(0.2, 0.06, h));
      a = Math.max(a, smooth(r * 1.45, r * 0.3, Math.hypot(ex, ey * 0.8)) * (0.6 + 0.4 * hash(x, z, k + j0 + 4)));
    }
  }
  mix(col, [32, 32, 27], a * 0.88);
}

// rust bled from a hinge pin: soft ragged halo and a run down the wood
function rust(col, f, c, z, y, k) {
  const dz = z - PIN.z, dy = y - PIN.y;
  if (dy > 0.07 || dy < -0.19) return;
  const rag = (noise(z * 150, y * 150, k + 30) - 0.5) * 0.022 + (noise(z * 420, y * 420, k + 31) - 0.5) * 0.011;
  const r = Math.hypot(dz, dy * 0.85) + rag;
  const halo = smooth(0.050, 0.016, r);
  // the run falls straight down until it meets the slat edge, then follows it
  const h = -dy;
  let run = 0;
  if (h > 0) {
    const pc = -h * f.n[1] / f.d[1] * 0.9;
    const cc = Math.max(-W / 2 + 0.008, Math.min(W / 2 - 0.008, pc));
    const wide = 0.012 * (1 - smooth(0.03, 0.17, h) * 0.65);
    run = smooth(wide + 0.005, wide - 0.006, Math.abs(c - cc) + rag * 0.55) * (1 - smooth(0.06, 0.18, h + rag));
  }
  const a = Math.max(halo, run * 0.92);
  const mott = noise(z * 260, y * 190, k + 32);
  mix(col, [103 + mott * 16, 70 + mott * 11, 46 + mott * 7], a * (0.72 + 0.24 * mott));
  mix(col, [68, 47, 34], smooth(0.028, 0.010, r) * 0.8);
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const put = (px, py, col) => {
    const i = (py * TEX + px) * 4;
    const grit = (hash(px, py, 99) - 0.5) * 7;
    img.data[i] = col[0] + grit; img.data[i + 1] = col[1] + grit; img.data[i + 2] = col[2] + grit;
    img.data[i + 3] = 255;
  };
  const sOf = (py) => S0 + (1 - (py + 0.5) / TEX) * (S1 - S0);

  // background
  for (let py = 0; py < TEX; py++) for (let px = 0; px < TEX; px++) put(px, py, WOOD);

  // broad faces, painted in the rack's own (z, y) so stains hang true
  const broad = [[BROAD.aOut, FA, 1, true], [BROAD.aIn, FA, 2, false], [BROAD.bOut, FB, 3, true], [BROAD.bIn, FB, 4, false]];
  for (const [[x0, wpx], f, k, outer] of broad) {
    const rusted = (f === FA && outer) || (f === FB && !outer) || (f === FA && !outer);
    for (let py = 0; py < TEX; py++) for (let i = 0; i < wpx; i++) {
      const c = ((i + 0.5) / wpx - 0.5) * W, s = sOf(py);
      const [z, y] = f.at(s, c);
      const col = wood(c, s, k * 11);
      // softened arrises
      const e = Math.abs(c) / (W / 2);
      const lift = smooth(0.74, 0.92, e) * (c * f.n[1] > 0 ? 1 : -1);
      for (let q = 0; q < 3; q++) col[q] *= 1 + lift * 0.09;
      // dowel ends showing through the outer faces
      if (outer) for (const t of DOWELS) {
        const ds = s - t * LEN, r = Math.hypot(ds, c);
        if (r > 0.014) continue;
        mix(col, [116, 106, 91], smooth(0.0110, 0.0080, r) * 0.6);
        mix(col, [78, 70, 59], smooth(0.0030, 0.0008, Math.abs(r - 0.0096)) * 0.4);
        mix(col, [196, 188, 172], smooth(0.0025, 0.0005, Math.abs(r - 0.0122)) * (ds < 0 ? 0.5 : 0));
      }
      if (rusted) rust(col, f, c, z, y, k * 7);
      mildew(col, c + k * 0.31, y, k * 13);
      put(x0 + i, py, col);
    }
  }

  // narrow edges
  const edges = [[EDGE.aUp, FA, 1, 5], [EDGE.aDn, FA, -1, 6], [EDGE.bUp, FB, 1, 7], [EDGE.bDn, FB, -1, 8]];
  for (const [[x0, wpx], f, side, k] of edges) {
    for (let py = 0; py < TEX; py++) for (let i = 0; i < wpx; i++) {
      const u = ((i + 0.5) / wpx - 0.5) * T, s = sOf(py);
      const [z, y] = f.at(s, side * W / 2);
      const col = wood(u, s, k * 11);
      // a little of the rust creeps round the edge
      const near = smooth(0.05, 0.012, Math.hypot(z - PIN.z, y - PIN.y + 0.02) + (noise(u * 300, s * 160, k) - 0.5) * 0.03);
      mix(col, [110, 79, 55], near * 0.6);
      mildew(col, u + k * 0.31, y, k * 13);
      put(x0 + i, py, col);
    }
  }

  // dowels: plain, each with its own tone
  for (let v = 0; v < 8; v++) {
    const [x0, wpx] = [DOW[0] + v * DOW[1], DOW[1]];
    const tone = 1.02 + (hash(v, 3, 7) - 0.5) * 0.1;
    for (let py = 0; py < TEX; py++) for (let i = 0; i < wpx; i++) {
      const u = ((i + 0.5) / wpx) * 0.063, s = (py / TEX) * 0.68;
      const col = wood(u, s, 200 + v * 9);
      // hand-darkened where it meets the slats
      const end = Math.min(s, 0.68 - s);
      for (let q = 0; q < 3; q++) col[q] *= tone * (1 - smooth(0.05, 0.01, end) * 0.1);
      put(x0 + i, py, col);
    }
  }

  // broken wood: long fibres, paler and warmer than the weathered skin
  for (let py = 0; py < BREAK[3]; py++) for (let i = 0; i < BREAK[2]; i++) {
    const fib = noise(i * 0.55, py * 0.07, 300) - 0.5, soft = noise(i * 0.08, py * 0.06, 301) - 0.5;
    const col = [158, 138, 113].map((v) => v * (1 + fib * 0.42 + soft * 0.2));
    put(BREAK[0] + i, BREAK[1] + py, col);
  }

  // rusty pin head: dull brown, a worn paler crown
  for (let py = 0; py < METAL[3]; py++) for (let i = 0; i < METAL[2]; i++) {
    const r = Math.hypot(i - 36, py - 36) / 36;
    const col = [94, 70, 54];
    mix(col, [60, 45, 36], smooth(0.45, 0.8, noise(i * 0.13, py * 0.13, 400)) * 0.8);
    mix(col, [128, 92, 62], smooth(0.55, 0.85, noise(i * 0.09, py * 0.09, 401)) * 0.6);
    mix(col, [128, 122, 114], smooth(0.5, 0.1, r + (noise(i * 0.2, py * 0.2, 402) - 0.5) * 0.3) * 0.75);
    mix(col, [42, 32, 26], smooth(0.1, 0.03, Math.abs(r - 0.66)) * 0.7);
    put(METAL[0] + i, METAL[1] + py, col);
  }

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------- geometry ----------------
function Builder() {
  const pos = [], nor = [], uv = [];
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3(), N = new THREE.Vector3();
  // v: { p:[x,y,z], n?:[x,y,z], t:[px,py] }. Winding is fixed to face `out`.
  function tri(a, b, c, out) {
    P.fromArray(a.p); Q.fromArray(b.p).sub(P); R.fromArray(c.p).sub(P);
    N.crossVectors(Q, R).normalize();
    if (N.x * out[0] + N.y * out[1] + N.z * out[2] < 0) { [b, c] = [c, b]; N.negate(); }
    for (const v of [a, b, c]) {
      pos.push(...v.p);
      nor.push(...(v.n || [N.x, N.y, N.z]));
      uv.push(v.t[0] / TEX, 1 - v.t[1] / TEX);
    }
  }
  const quad = (a, b, c, d, out) => { tri(a, b, c, out); tri(a, c, d, out); };
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  return { tri, quad, geometry };
}

const pyOf = (s) => (1 - (s - S0) / (S1 - S0)) * TEX;

// one slat: flat cut foot, rounded top
function slat(m, f, side, outerStrip, innerStrip, upStrip, dnStrip) {
  const r = W / 2;
  const slope = f.n[1] / f.d[1];
  // outline in (s, c): foot+, shoulder+, two arc points, shoulder-, foot-
  const arc = (deg) => {
    const a = deg * Math.PI / 180;
    return { s: LEN + r * Math.sin(a), c: r * Math.cos(a), nd: [Math.sin(a), Math.cos(a)] };
  };
  const pts = [
    { s: -r * slope, c: r },
    { ...arc(0) }, { ...arc(60) }, { ...arc(120) }, { ...arc(180) },
    { s: r * slope, c: -r },
  ];
  const xa = side * f.xIn, xb = side * f.xOut;
  // broad faces
  for (const [x, strip, out] of [[xb, outerStrip, side], [xa, innerStrip, -side]]) {
    const v = pts.map((p) => {
      const [z, y] = f.at(p.s, p.c);
      return { p: [x, Math.abs(y) < 1e-9 ? 0 : y, z], t: [strip[0] + 0.5 + (p.c / W + 0.5) * (strip[1] - 1), pyOf(p.s)] };
    });
    for (let i = 1; i < v.length - 1; i++) m.tri(v[0], v[i], v[i + 1], [out, 0, 0]);
  }
  // the rim
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const foot = i === pts.length - 1;
    const strip = (a.c + b.c >= 0) ? upStrip : dnStrip;
    const vert = (p, x, u) => {
      const [z, y] = f.at(p.s, p.c);
      let n;
      if (!foot) {
        const nd = p.nd || [0, Math.sign(p.c)]; // (along, across)
        n = [0, f.d[1] * nd[0] + f.n[1] * nd[1], f.d[0] * nd[0] + f.n[0] * nd[1]];
      }
      const t = foot ? [strip[0] + 1 + u * (strip[1] - 2), pyOf(p.c > 0 ? 0.004 : 0.022)]
                     : [strip[0] + 0.5 + u * (strip[1] - 1), pyOf(p.s)];
      return { p: [x, Math.abs(y) < 1e-9 ? 0 : y, z], n, t };
    };
    let out;
    if (foot) out = [0, -1, 0];
    else {
      const ms = (a.s + b.s) / 2 - LEN, mc = (a.c + b.c) / 2;
      const along = i === 0 || i === 4 ? 0 : ms, across = mc;
      out = [0, f.d[1] * along + f.n[1] * across, f.d[0] * along + f.n[0] * across];
    }
    m.quad(vert(a, xa, 0), vert(b, xa, 0), vert(b, xb, 1), vert(a, xb, 1), out);
  }
}

// a six-sided dowel from p0 to p1; an end with `jag` offsets is splintered
function dowel(m, p0, p1, strip, sFrom, sTo, jag0, jag1) {
  const N = 6;
  const A = new THREE.Vector3(...p0), B = new THREE.Vector3(...p1);
  const axis = B.clone().sub(A).normalize();
  const e1 = new THREE.Vector3(0, 0, 1).cross(axis).normalize();
  const e2 = axis.clone().cross(e1).normalize();
  const x0 = DOW[0] + strip * DOW[1];
  const rim = (base, i, off) => {
    const a = (i / N) * Math.PI * 2 + 0.3;
    const n = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
    const p = base.clone().addScaledVector(n, DOWEL_R).addScaledVector(axis, off);
    return { p: p.toArray(), n: n.toArray() };
  };
  const ring0 = [], ring1 = [];
  for (let i = 0; i <= N; i++) {
    ring0.push(rim(A, i % N, jag0 ? jag0[i % N] : 0));
    ring1.push(rim(B, i % N, jag1 ? jag1[i % N] : 0));
    const u = x0 + 0.5 + (i / N) * (DOW[1] - 1);
    ring0[i].t = [u, 4 + sFrom * 750];
    ring1[i].t = [u, 4 + sTo * 750];
  }
  for (let i = 0; i < N; i++) m.quad(ring0[i], ring0[i + 1], ring1[i + 1], ring1[i], ring0[i].n.map((v, k) => v + ring0[i + 1].n[k]));
  for (const [ring, jag, base, sign] of [[ring0, jag0, A, -1], [ring1, jag1, B, 1]]) {
    if (!jag) continue;
    const tip = base.clone().addScaledVector(axis, jag[6]).addScaledVector(e2, 0.003);
    const bt = (v, i) => {
      const a = (i / N) * Math.PI * 2;
      return { p: v.p, t: [BREAK[0] + 36 + Math.cos(a) * 30, BREAK[1] + 48 + Math.sin(a) * 40 - jag[i % N] * 700] };
    };
    const c = { p: tip.toArray(), t: [BREAK[0] + 36, BREAK[1] + 48] };
    const out = axis.clone().multiplyScalar(sign).toArray();
    for (let i = 0; i < N; i++) m.tri(bt(ring[i], i), bt(ring[i + 1], i + 1), c, out);
  }
}

// a ten-sided pin head standing on a face, pointing along x
function pin(m, x, dir) {
  const N = 10, r = 0.0125, h = 0.0055;
  const v = (i, xx, n) => {
    const a = (i / N) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    const k = xx === x ? 0.98 : 0.66;
    return {
      p: [xx, PIN.y + s * r, PIN.z + c * r],
      n: n ? [0, s, c] : undefined,
      t: [METAL[0] + 36 + c * 35 * k, METAL[1] + 36 - s * 35 * k],
    };
  };
  const top = x + dir * h;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    m.quad(v(i, x, true), v(i + 1, x, true), v(i + 1, top, true), v(i, top, true), [0, Math.sin(a), Math.cos(a)]);
  }
  for (let i = 1; i < N - 1; i++) m.tri(v(0, top), v(i, top), v(i + 1, top), [dir, 0, 0]);
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.86, metalness: 0 });
  const a = Builder(), b = Builder(), hang = Builder();

  for (const side of [-1, 1]) {
    slat(a, FA, side, BROAD.aOut, BROAD.aIn, EDGE.aUp, EDGE.aDn);
    slat(b, FB, side, BROAD.bOut, BROAD.bIn, EDGE.bUp, EDGE.bDn);
    pin(a, side * FA.xOut, side);
    pin(b, side * FB.xIn, -side);
  }

  let strip = 0;
  for (const [f, m, name] of [[FA, a, "a"], [FB, b, "b"]]) {
    const x = f.xIn + 0.004; // socketed into the slats
    DOWELS.forEach((t, i) => {
      const [z, y] = f.at(t * LEN);
      const k = strip++ % 8;
      const at = (xx) => [xx, y, z];
      const s = (xx) => (xx + x) / (2 * x) * 0.66;
      if (name === "a" && i === 2) {
        // snapped through, the middle gone
        const l = -0.085, r = 0.205;
        dowel(m, at(-x), at(l), k, s(-x), s(l), null, [0.026, 0.006, -0.006, 0.000, 0.012, 0.002, 0.004]);
        dowel(m, at(r), at(x), k, s(r), s(x), [-0.004, 0.004, -0.028, -0.010, 0.006, -0.002, -0.006], null);
      } else if (name === "b" && i === 3) {
        // snapped near the right; the long piece drops from its left socket
        const r = 0.165;
        dowel(m, at(r), at(x), k, s(r), s(x), [-0.030, -0.006, 0.004, -0.002, -0.014, 0.002, -0.004], null);
        const drop = 57 * Math.PI / 180, len = 0.455;
        const p0 = [-f.xIn - T / 2, y, z];
        const p1 = [p0[0] + Math.cos(drop) * len, y - Math.sin(drop) * len, z + 0.012];
        dowel(hang, p0, p1, k, 0, len, null, [0.004, 0.030, 0.008, -0.006, 0.002, 0.014, 0.006]);
      } else {
        dowel(m, at(-x), at(x), k, 0, 0.66, null, null);
      }
    });
  }

  // loose joints: the whole rack sways to one side, feet still flat on the ground
  const sway = new THREE.Matrix4().set(
    1, LEAN, 0, -LEAN * TOP_Y / 2,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  );
  const group = new THREE.Group();
  group.name = "drying rack";
  for (const [builder, name] of [[a, "frame_front_foot"], [b, "frame_back_foot"], [hang, "hanging_dowel"]]) {
    const geo = builder.geometry();
    geo.applyMatrix4(sway);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
