import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Racket space, in millimetres: u runs from the tip of the head (0) to the butt (690),
// v across the head (minus is the viewer's side), w up. Turned into world metres at the end.

const T = 1024;
// Texture areas: x, y, width, height in pixels
const R = {
  net: [8, 8, 756, 580], // 280 x 215 mm at 2.7 px/mm
  grip: [772, 8, 244, 492],
  butt: [772, 512, 74, 74],
  flap: [858, 512, 158, 60],
  topA: [12, 600, 1000, 30], outA: [12, 640, 1000, 46], inA: [12, 696, 1000, 40],
  topB: [12, 746, 1000, 30], outB: [12, 786, 1000, 46], inB: [12, 842, 1000, 40],
  armLt: [8, 894, 330, 34], armLs: [8, 938, 330, 46],
  shaftT: [350, 894, 310, 52], shaftS: [350, 956, 310, 46],
  armRt: [672, 894, 330, 34], armRs: [672, 938, 330, 46],
};
const uvOf = (r, s, t) => [(r[0] + s * r[2]) / T, 1 - (r[1] + t * r[3]) / T];

/* ---------- head outline ---------- */
const A = 150, B = 117.5, RIM = 12.5, D = 10;
const half = [0, 1, 2, 3, 4, 5, 6].map((i) => (i * 122) / 7).concat([122, 146, 163]);
const ANG = half.concat([180], half.slice(1).reverse().map((a) => 360 - a)).map((a) => (a * Math.PI) / 180);
const N = ANG.length; // 20
const nrm = ANG.map((a) => { const x = -Math.cos(a) / A, y = Math.sin(a) / B, l = Math.hypot(x, y); return [x / l, y / l]; });
const outer = ANG.map((a) => [A - A * Math.cos(a), B * Math.sin(a)]);
const inner = outer.map((p, i) => [p[0] - RIM * nrm[i][0], p[1] - RIM * nrm[i][1]]);

// The hole in the net, shared by the paint (net-space mm from the head's middle)
const HOLE = { x: 26, y: 20, r: 33 };

/* ---------- texture ---------- */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi;
  const p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
  return (hash(xi, yi) * (1 - p) + hash(xi + 1, yi) * p) * (1 - q) + (hash(xi, yi + 1) * (1 - p) + hash(xi + 1, yi + 1) * p) * q;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.29 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.16;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const bell = (x, m, s) => Math.exp(-((x - m) * (x - m)) / (2 * s * s));

const VARNISH = [101, 87, 71], BARE = [130, 119, 103], RED = [88, 50, 45], LEATHER = [84, 70, 57], GRIME = [45, 38, 32], GUT = [86, 78, 64];

// grain runs along x
function wood(x, y, base) {
  const g = (noise(x / 70, y / 1.5) - 0.5) * 0.13 + (noise(x / 26 + 40, y / 0.9) - 0.5) * 0.07;
  const soft = (fbm(x / 120, y / 34) - 0.5) * 0.16, fine = (hash(x | 0, y | 0) - 0.5) * 0.05;
  return mul(base, 1 + g + soft + fine);
}

function paint() {
  const cv = document.createElement("canvas"); cv.width = cv.height = T;
  const g = cv.getContext("2d", { willReadFrequently: true });

  // --- the net: strokes first, then its colour is carried on between the strings ---
  {
    const [X, Y, W, H] = R.net, k = 2.7, cx = X + W / 2, cy = Y + H / 2, rnd = rng(11);
    g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
    g.lineCap = "round";
    const col = (l) => `rgb(${GUT.map((c) => Math.round(c * l)).join(",")})`;
    const pull = (x, y) => { // strings beside the hole have gone slack and bow away from it
      const dx = x - HOLE.x, dy = y - HOLE.y, d = Math.hypot(dx, dy) || 1, f = 2.6 * bell(d, HOLE.r + 6, 10);
      return [x + (dx / d) * f, y + (dy / d) * f];
    };
    const line = (pts, l, w = 5) => {
      for (const [ww, ll] of [[w, l * 0.8], [w * 0.5, l * 1.08]]) {
        g.strokeStyle = col(ll); g.lineWidth = ww; g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(cx + p[0] * k, cy + p[1] * k) : g.moveTo(cx + p[0] * k, cy + p[1] * k)));
        g.stroke();
      }
    };
    const STEP = 12;
    for (const dir of [0, 1]) {
      const n = dir ? 9 : 12, L = dir ? 142 : 110;
      for (let i = -n; i <= n; i++) {
        const c = i * STEP, lum = 0.93 + rnd() * 0.14, hc = dir ? HOLE.y : HOLE.x, ha = dir ? HOLE.x : HOLE.y;
        const off = Math.abs(c - hc), P = (a) => (dir ? [a, c] : [c, a]);
        const run = (a, b) => { const o = [], m = Math.max(2, Math.ceil(Math.abs(b - a) / 4)); for (let j = 0; j <= m; j++) { const p = P(a + ((b - a) * j) / m); o.push(pull(p[0], p[1])); } return o; };
        if (off < HOLE.r) {
          const h = Math.sqrt(HOLE.r ** 2 - off ** 2);
          for (const sg of [-1, 1]) {
            const end = ha + sg * (h + (rnd() - 0.45) * 9), pts = run(sg * L, end);
            // the loose end curls round into the hole
            let [x, y] = pts[pts.length - 1], a = Math.atan2(P(-sg)[1] - P(0)[1], P(-sg)[0] - P(0)[0]);
            const turn = (rnd() < 0.5 ? -1 : 1) * (0.1 + rnd() * 0.2), len = 6 + rnd() * 9;
            for (let j = 0; j < len; j++) { a += turn * (0.4 + j / len); x += Math.cos(a) * 1.5; y += Math.sin(a) * 1.5; pts.push([x, y]); }
            line(pts, lum);
          }
        } else line(run(-L * 1.0, L * 1.0), lum);
      }
    }
    g.restore();
  }

  const im = g.getImageData(0, 0, T, T), d = im.data;
  const put = (x, y, c, a = 255) => { const i = (y * T + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; };
  { // net: dirt near the frame, fine grain, colour between the strings at low alpha
    const [X, Y, W, H] = R.net;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = (y * T + x) * 4;
      if (x < X + W + 4 && y < Y + H + 4) {
        const a = d[i + 3], rx = (x - X - W / 2) / 2.7 / 138, ry = (y - Y - H / 2) / 2.7 / 105;
        const m = 1 - 0.3 * ss(0.72, 1, Math.hypot(rx, ry) + (fbm(x / 40, y / 40) - 0.5) * 0.3) + (hash(x, y) - 0.5) * 0.08 + (fbm(x / 60, y / 60) - 0.5) * 0.2;
        const c = a > 150 ? [d[i], d[i + 1], d[i + 2]] : mul(GUT, 0.85);
        put(x, y, mul(c, m), Math.max(a, 40));
      } else put(x, y, wood(x, y, VARNISH));
    }
  }
  const area = (r, f, pad = 4) => {
    for (let y = r[1] - pad; y < r[1] + r[3] + pad; y++) for (let x = r[0] - pad; x < r[0] + r[2] + pad; x++) {
      if (x < 0 || y < 0 || x >= T || y >= T) continue;
      put(x, y, f(Math.min(1, Math.max(0, (x + 0.5 - r[0]) / r[2])), Math.min(1, Math.max(0, (y + 0.5 - r[1]) / r[3])), x, y));
    }
  };

  // Where the varnish has gone: two stretches of the tip half, one short one lower down.
  const flakeA = (s) => 1.1 * bell(s, 0.25, 0.1) + 1.0 * bell(s, 0.68, 0.08);
  const flakeB = (s) => 0.85 * bell(s, 0.5, 0.05);
  const flaked = (x, y, env, edge) => ss(0.5, 0.66, fbm(x / 34, y / 9) * 0.75 + env * 0.36 + edge * 0.12 * env - 0.02) * ss(0.12, 0.4, env);
  // The split: along the grain at the tip. Widest where it breaks through the inner edge (s 0.56),
  // it thins to nothing one way on the top face and the other way down the inner face.
  const CUT = 0.56;
  const split = (c, s, t, top) => {
    const q = top ? (CUT - s) / 0.21 : (s - CUT) / 0.22;
    if (q < -0.03 || q >= 1) return c;
    const wob = (noise(s * 50, 3) - 0.5) * 0.08 * ss(0, 0.1, q), at = top ? 1 - 0.62 * ss(-0.25, 1, q) + 0.06 + wob : 0.5 * ss(-0.2, 1, q) - 0.04 + wob;
    const w = (top ? 0.16 : 0.1) * Math.pow(1 - Math.max(0, q), 0.65) * (0.85 + 0.3 * noise(s * 90, 8)), dy = Math.abs(t - at);
    c = mul(c, 1 - 0.18 * ss(w + 0.16, w, dy));
    return mix(c, [30, 25, 21], ss(w + 0.035, w - 0.02, dy) * 0.95 * ss(1, 0.9, q));
  };

  const rimTop = (env, tip) => (s, t, x, y) => {
    // three laminations, told apart by tone and a thin dark glue line
    const lam = t < 0.34 ? 1.03 : t < 0.68 ? 0.95 : 1.01;
    let c = wood(x, y + (t < 0.34 ? 0 : t < 0.68 ? 300 : 600), mul(VARNISH, lam));
    c = mul(c, 1 - 0.13 * bell(t, 0.34, 0.025) - 0.13 * bell(t, 0.68, 0.025));
    const e = Math.max(ss(0.5, 0, t), ss(0.75, 1, t) * 0.5), f = flaked(x, y, env(s), e);
    c = mix(mul(c, 1 - 0.2 * ss(0.05, 0.6, env(s))), wood(x, y, BARE), f * 0.92); // old varnish has darkened where it is lifting
    c = mul(c, 1 + 0.1 * ss(0.12, 0.02, t) - 0.22 * ss(0.84, 1, t) * (0.6 + 0.8 * fbm(x / 30, y / 12)));
    if (tip) c = split(c, s, t, true);
    return c;
  };
  const rimOut = (env) => (s, t, x, y) => {
    let c = wood(x, y, VARNISH);
    const e = Math.max(ss(0.3, 0, t), ss(0.7, 1, t));
    c = mix(mul(c, 1 - 0.2 * ss(0.05, 0.6, env(s))), wood(x, y, BARE), flaked(x, y, env(s), e) * 0.92);
    c = mul(c, 1 + 0.08 * ss(0.08, 0.01, t) - 0.12 * ss(0.85, 1, t));
    // string groove, with the strings laid in it between every second pair of holes
    const gr = ss(0.13, 0.08, Math.abs(t - 0.5)); c = mul(c, 1 - 0.34 * gr);
    const m = (s * 420) % 24, st = ss(0, 1.2, m - 2) * ss(0, 1.2, 14 - m) * ss(0.055, 0.035, Math.abs(t - 0.5));
    return mix(c, mul(GUT, 1.25), st * 0.85);
  };
  const rimIn = (tip) => (s, t, x, y) => {
    let c = mul(wood(x, y, VARNISH), 0.92 - 0.1 * ss(0.6, 1, t));
    const m = ((s * 420) % 12) - 6, h = Math.hypot(m, (t - 0.5) * 20);
    c = mix(c, [38, 32, 27], ss(2.1, 1.0, h) * 0.85);
    return tip ? split(c, s, t, false) : c;
  };
  area(R.topA, rimTop(flakeA, true)); area(R.topB, rimTop(flakeB, false));
  area(R.outA, rimOut(flakeA)); area(R.outB, rimOut(flakeB)); area(R.inA, rimIn(true)); area(R.inB, rimIn(false));

  // Throat and shaft. The red band is one stretch, u 350 to 404, over both arms and the shaft.
  const banded = (c, u, x, y) => {
    const j = (fbm(x / 9, y / 5) - 0.5) * 3, on = ss(349 + j, 350.5 + j, u) * ss(405 + j, 403.5 + j, u);
    const worn = ss(0.6, 0.74, fbm(x / 22 + 5, y / 7) + 0.14 * Math.max(bell(u, 350, 5), bell(u, 404, 5)));
    const l = (c[0] + c[1] + c[2]) / (VARNISH[0] + VARNISH[1] + VARNISH[2]);
    c = mul(c, 1 - 0.14 * bell(u, 348, 1.4) - 0.14 * bell(u, 406, 1.4));
    return mix(c, mul(RED, l), on * (1 - 0.55 * worn));
  };
  const plank = (u0, u1, side) => (s, t, x, y) => {
    const u = u0 + s * (u1 - u0), e = Math.min(t, 1 - t);
    let c = banded(wood(x, y, VARNISH), u, x, y);
    c = mul(c, 1 + 0.09 * ss(0.12, 0.03, e) - (side ? 0.12 * ss(0.6, 1, t) : 0));
    return mul(c, 1 - 0.3 * ss(488, 501, u + (fbm(x / 14, y / 10) - 0.5) * 10)); // hand dirt creeping up from the grip
  };
  area(R.armLt, plank(225, 390)); area(R.armLs, plank(225, 390, 1));
  area(R.armRt, plank(225, 390)); area(R.armRs, plank(225, 390, 1));
  area(R.shaftT, plank(365, 505)); area(R.shaftS, plank(365, 505, 1));

  // Grip: a leather strip wound round, one turn every 62 px; the last turn has come off at the top.
  const hide = (x, y, base) => mul(base, 1 + (fbm(x / 46, y / 46) - 0.5) * 0.2 + (noise(x / 2.2, y / 2.2) - 0.5) * 0.09 + (hash(x, y) - 0.5) * 0.06);
  area(R.grip, (s, t, x, y) => {
    const py = t * R.grip[3], rel = py - s * 62, u = 500 + t * 190;
    if (rel < 0) { // the bare wood under the lost turn, with a dark lip where the leather still starts
      return mul(wood(y, x, mul(BARE, 0.8)), (1 - 0.45 * ss(-9, 0, rel)) * (1 - 0.2 * fbm(x / 12, y / 12)));
    }
    const q = rel % 62;
    let c = hide(x, y, LEATHER);
    const hand = Math.min(1, bell(u, 585, 38) * 1.15 + 0.35 * bell(u, 676, 9));
    c = mix(c, hide(x, y, GRIME), ss(0.28, 0.72, hand * 0.75 + (fbm(x / 30, y / 24) - 0.5) * 0.75) * 0.85);
    c = mul(c, 1 - 0.5 * ss(3.2, 0.8, q) - 0.2 * ss(12, 2, q) + 0.2 * bell(q, 58.5, 2)); // lap: dark step, pale worn edge
    return mul(c, 1 + 0.07 * bell((s * 8) % 1, 0, 0.05) + 0.07 * bell((s * 8) % 1, 1, 0.05)); // rubbed corners
  });
  area(R.butt, (s, t, x, y) => {
    const r = Math.hypot(s - 0.5, t - 0.5) * 2;
    return mul(wood(x, y, mul(VARNISH, 0.86)), 1 - 0.35 * ss(0.72, 0.95, r + (fbm(x / 9, y / 9) - 0.5) * 0.2));
  });
  area(R.flap, (s, t, x, y) => {
    const e = Math.min(t, 1 - t, (1 - s) * 2.4);
    return mul(hide(x, y, mul(LEATHER, 1.02)), 1 + 0.2 * ss(0.1, 0.02, e) - 0.15 * ss(0.25, 0, s) - 0.1 * bell(e, 0.16, 0.03));
  });

  g.putImageData(im, 0, 0);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  return tx;
}

/* ---------- geometry ---------- */
class Soup {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // each corner: [position, normal, uv]; wound to agree with its normals
  tri(a, b, c) {
    const [P, Q, S] = [a[0], b[0], c[0]], e = Q.map((v, i) => v - P[i]), f = S.map((v, i) => v - P[i]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const m = [0, 1, 2].map((i) => a[1][i] + b[1][i] + c[1][i]);
    if (g[0] * m[0] + g[1] * m[1] + g[2] * m[2] < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) { const l = Math.hypot(...v[1]); this.p.push(...v[0]); this.n.push(...v[1].map((x) => x / l)); this.t.push(...v[2]); }
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  build(M) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.applyMatrix4(M);
    return mergeVertices(g, 1e-6);
  }
}

export default function make() {
  const solid = new Soup(), sheet = new Soup();
  const OPEN = { 7: 1, 12: 1 }; // hoop segments whose outer face the throat arms grow from

  /* hoop */
  const strip = (from, to, top, out, inn) => {
    const len = [0];
    for (let i = from; i < to; i++) { const a = outer[i % N], b = outer[(i + 1) % N]; len.push(len[len.length - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
    const L = len[len.length - 1];
    for (let i = from; i < to; i++) {
      const ends = [i % N, (i + 1) % N], s = [len[i - from] / L, len[i - from + 1] / L];
      const V = (e, ring, w, n, r, t) => { const p = ring[ends[e]]; return [[p[0], p[1], w], n(nrm[ends[e]], ends[e]), uvOf(r, s[e], t)]; };
      const joint = (k) => k === 7 || k === 8 || k === 12 || k === 13;
      for (const u of [1, -1]) {
        const no = (n, k) => { const f = joint(k) ? 0 : 0.35; return [n[0] * f, n[1] * f, u]; }, ni = (n) => [-n[0] * 0.3, -n[1] * 0.3, u];
        solid.quad(V(0, outer, u * D, no, top, 0), V(1, outer, u * D, no, top, 0), V(1, inner, u * D, ni, top, 1), V(0, inner, u * D, ni, top, 1));
      }
      const side = (sg, w) => (n) => [sg * n[0], sg * n[1], w];
      if (!OPEN[ends[0]]) solid.quad(V(0, outer, D, side(1, 0.4), out, 0), V(1, outer, D, side(1, 0.4), out, 0), V(1, outer, -D, side(1, -0.4), out, 1), V(0, outer, -D, side(1, -0.4), out, 1));
      solid.quad(V(0, inner, D, side(-1, 0.3), inn, 0), V(1, inner, D, side(-1, 0.3), inn, 0), V(1, inner, -D, side(-1, -0.3), inn, 1), V(0, inner, -D, side(-1, -0.3), inn, 1));
    }
  };
  strip(15, 25, R.topA, R.outA, R.inA);
  strip(5, 15, R.topB, R.outB, R.inB);

  /* strings: one flat sheet to the rim's inner face */
  const S = (i) => { const p = inner[(i + N) % N]; return [[p[0], p[1], 0], [0, 0, 1], uvOf(R.net, (p[0] - A) / 280 + 0.5, p[1] / (R.net[3] / 2.7) + 0.5)]; };
  for (let i = 0; i < N / 2 - 1; i++) { sheet.tri(S(-i), S(i + 1), S(-i - 1)); if (i > 0) sheet.tri(S(-i), S(i), S(i + 1)); }
  sheet.tri(S(9), S(10), S(11));

  /* throat arms and shaft: flat top and bottom, softly rounded sides */
  const APEX = [384, 0], sh0 = [376, 22.5], sh1 = [421, 11.8], sh2 = [502, 11];
  const dep = (u) => D + 1 * ss(230, 420, u);
  for (const m of [1, -1]) {
    const top = m > 0 ? R.armLt : R.armRt, sd = m > 0 ? R.armLs : R.armRs;
    const O = [outer[7], [312, 57], sh0], I = [outer[8], [306.5, 46], APEX], us = (p) => (p[0] - 225) / 165;
    const on = [[0.44, 0.9], [0.46, 0.89], [0.36, 0.93]], inn = [[-0.55, -0.83], [-0.56, -0.83], [-0.5, -0.86]];
    for (let k = 0; k < 2; k++) {
      const C = (p, n, r, t, w) => [[p[0], p[1] * m, w * dep(p[0])], n, uvOf(r, us(p), t)];
      for (const u of [1, -1]) {
        const z = (p, q, t) => C(p, [q[0] * (k + 0 ? 0.2 : 0.1), q[1] * m * (k + 0 ? 0.2 : 0.1), u], top, t, u);
        solid.quad(z(O[k], on[k], 0), z(O[k + 1], on[k + 1], 0), z(I[k + 1], inn[k + 1], 1), z(I[k], inn[k], 1));
      }
      for (const [Q, q] of [[O, on], [I, inn]]) {
        const f = (j, w) => C(Q[j], [q[j][0], q[j][1] * m, w * 0.35], sd, w > 0 ? 0 : 1, w);
        solid.quad(f(k, 1), f(k + 1, 1), f(k + 1, -1), f(k, -1));
      }
    }
  }
  {
    const us = (u) => (u - 365) / 140;
    for (const u of [1, -1]) {
      const z = (p, m) => [[p[0], p[1] * m, u * dep(p[0])], [0, p[1] ? 0.3 * m : 0, u], uvOf(R.shaftT, us(p[0]), p[1] ? 0.5 + 0.5 * m : 0.5)];
      solid.tri(z(sh0, 1), z(APEX, 1), z(sh1, 1)); solid.tri(z(APEX, 1), z(sh1, -1), z(sh1, 1)); solid.tri(z(APEX, 1), z(sh0, -1), z(sh1, -1));
      solid.quad(z(sh1, 1), z(sh2, 1), z(sh2, -1), z(sh1, -1));
    }
    for (const m of [1, -1]) for (const [a, b] of [[sh0, sh1], [sh1, sh2]]) {
      const f = (p, w) => [[p[0], p[1] * m, w * dep(p[0])], [p === sh0 ? 0.36 : p === sh1 ? 0.12 : 0.01, m, w * 0.4], uvOf(R.shaftS, us(p[0]), w > 0 ? 0 : 1)];
      solid.quad(f(a, 1), f(b, 1), f(b, -1), f(a, -1));
    }
  }

  /* grip: eight flats, flat side up, flaring to the butt. a = half its thickness */
  const G = [[500, 14], [654, 14], [681, 16], [690, 14.6]], WIDE = 1.07;
  const corner = (k, a) => { const th = ((112.5 - 45 * k) * Math.PI) / 180, r = a / Math.cos(Math.PI / 8); return [r * Math.cos(th) * WIDE, r * Math.sin(th)]; };
  for (let j = 0; j < 3; j++) for (let k = 0; k < 8; k++) {
    const th = ((90 - 45 * k) * Math.PI) / 180, [u0, a0] = G[j], [u1, a1] = G[j + 1];
    const slope = (a0 - a1) / (u1 - u0), n = [slope, Math.cos(th), Math.sin(th)];
    const V = (u, a, q) => [[u, ...corner(q, a)], n, uvOf(R.grip, q / 8, (u - 500) / 190)];
    solid.quad(V(u0, a0, k), V(u1, a1, k), V(u1, a1, k + 1), V(u0, a0, k + 1));
  }
  for (const [u, a, nx] of [[500, 14, -1], [690, 14.6, 1]]) {
    const V = (k) => { const c = corner(k, a); return [[u, ...c], [nx, 0, 0], uvOf(R.butt, 0.5 + c[0] / 36, 0.5 - c[1] / 36)]; };
    for (let k = 1; k < 7; k++) solid.tri(V(0), V(k), V(k + 1));
  }

  /* the loose end of the wrap: leaves the top of the grip, falls to the ground on the viewer's side */
  {
    const P = [[-6.0, 14.1, 512], [-18, 12.2, 509], [-28, 1.5, 505], [-36, -12.6, 500.5], [-54, -14.1, 494]];
    let L = [0]; for (let i = 1; i < 5; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const V = (i, e) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(4, i + 1)], t = [b[0] - a[0], b[1] - a[1]];
      const w = [12, 12, 11.6, 11.4, 10][i], tip = i === 4 ? e * -2.5 : 0;
      return [[P[i][2] + e * w, P[i][0] + tip, P[i][1]], [0, t[1], -t[0]], uvOf(R.flap, L[i] / L[4], 0.5 + e * 0.5)];
    };
    for (let i = 0; i < 4; i++) sheet.quad(V(i, -1), V(i + 1, -1), V(i + 1, 1), V(i, 1));
  }

  /* lay it down: it rests on the tip of the head and the flare of the butt */
  const a = (28 * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), k = 0.001;
  const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(c, 0, s), new THREE.Vector3(s, 0, -c), new THREE.Vector3(0, 1, 0));
  M.multiply(new THREE.Matrix4().makeRotationY(-Math.atan((16 - D) / 681)));
  M.premultiply(new THREE.Matrix4().makeScale(k, k, k));
  const map = paint();
  const wood_ = new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0 });
  const net = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.4 });
  const g1 = solid.build(M), g2 = sheet.build(M);
  g1.computeBoundingBox();
  const bb = g1.boundingBox, off = [-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2];
  g1.translate(...off); g2.translate(...off);
  const frame = new THREE.Mesh(g1, wood_), strings = new THREE.Mesh(g2, net);
  frame.name = "frame"; strings.name = "strings";
  for (const m of [frame, strings]) m.castShadow = m.receiveShadow = true;
  const group = new THREE.Group(); group.name = "tennis racket";
  group.add(frame, strings);
  return group;
}
