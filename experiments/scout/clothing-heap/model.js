import * as THREE from "three";

// A heap of dumped clothes. One soft closed mound, its garments meeting along rounded valleys,
// and four flattened cloth tubes trailing from it: a sweatshirt sleeve, a jeans leg turned
// inside out, a khaki sleeve and a shirt tail.

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const bump = (d, w) => Math.exp(-((d / w) ** 2));

function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

const NAVY = [52, 60, 78], DENIM = [86, 102, 122], MAROON = [100, 58, 58], GREY = [96, 95, 91],
  WHITE = [170, 160, 137], KHAKI = [118, 105, 74], LINING = [138, 142, 148];

// ---------- garments: who owns each patch of the mound ----------
// seed, weight, layer (the higher one has the hem on top), colour
const GARMENTS = [
  { at: [0.17, -0.24], w: 0.012, layer: 1, lift: 0.0, c: NAVY },
  { at: [0.27, 0.15], w: 0.0, layer: 3, lift: 0.012, c: GREY },
  { at: [-0.06, 0.25], w: 0.0, layer: 2, lift: -0.004, c: WHITE },
  { at: [-0.27, -0.05], w: 0.0, layer: 0, lift: -0.016, c: DENIM },
  { at: [-0.045, -0.045], w: 0.004, layer: 4, lift: -0.006, c: MAROON },
];
// the nearest garment, the next one and the distance to the line between them
function patch(x, z) {
  const qx = x + (noise(x * 7, 1, z * 7) - 0.5) * 0.09, qz = z + (noise(x * 7, 5, z * 7) - 0.5) * 0.09;
  let a = -1, b = -1, da = 9, db = 9;
  GARMENTS.forEach((g, i) => {
    const d = (qx - g.at[0]) ** 2 + (qz - g.at[1]) ** 2 - g.w;
    if (d < da) { b = a; db = da; a = i; da = d; } else if (d < db) { b = i; db = d; }
  });
  const A = GARMENTS[a].at, B = GARMENTS[b].at;
  return { g: a, other: b, d: (db - da) / (2 * Math.hypot(A[0] - B[0], A[1] - B[1])), up: GARMENTS[a].layer > GARMENTS[b].layer };
}

// ---------- the mound ----------
const footR = (th) => {
  const c = Math.cos(th), s = Math.sin(th);
  const e = 1 / Math.hypot(c / 0.47, s / 0.425);
  return e * (1 + 0.075 * Math.sin(th * 3 + 0.6) + 0.045 * Math.sin(th * 5 + 2.1));
};
function mound(x, z) {
  const rho = Math.min(1, Math.hypot(x, z) / footR(Math.atan2(z, x)));
  const f = Math.pow(1 - Math.pow(rho, 2.3), 0.72);
  const g = (cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (s * s));
  const swell = 0.312 + 0.035 * g(-0.11, -0.11, 0.17) + 0.075 * g(0.23, -0.14, 0.13) + 0.055 * g(0.21, 0.16, 0.12)
    + 0.02 * g(-0.22, 0.14, 0.11) - 0.05 * g(0.07, 0.08, 0.1) - 0.02 * g(-0.27, 0.04, 0.12);
  const p = patch(x, z);
  const top = p.g === 4 || p.other === 4;
  const valley = (top ? 0.055 : 0.115) * bump(p.d, 0.062) * (1 - 0.5 * smooth(0.78, 1, rho));
  const puff = GARMENTS[p.g].lift * smooth(0, 0.07, p.d) + 0.014 * smooth(0.02, 0.11, p.d);
  return Math.max(0, f * (swell + puff) - valley * Math.min(1, f * 1.25));
}

// ---------- texture atlas ----------
const SIZE = 1024, TOP = 728, SCALE = 650;
function unroll(x, z) {
  const r = Math.hypot(x, z), th = Math.atan2(z, x);
  let arc = 0, prev = mound(0, 0);
  for (let i = 1; i <= 14; i++) {
    const s = (r * i) / 14, h = mound(s * Math.cos(th), s * Math.sin(th));
    arc += Math.hypot(r / 14, h - prev);
    prev = h;
  }
  const s = r + 0.6 * (arc - r);
  return [TOP / 2 + s * Math.cos(th) * SCALE, TOP / 2 + s * Math.sin(th) * SCALE];
}
function shelf(x0, y0, w, h) {
  const rows = [];
  let cy = 0;
  return (rw, rh) => {
    rw = Math.ceil(rw) + 6; rh = Math.ceil(rh) + 6;
    let row = rows.find((r) => rh <= r.h && r.x + rw <= w);
    if (!row) {
      if (cy + rh > h || rw > w) return null;
      rows.push(row = { x: 0, y: cy, h: rh });
      cy += rh;
    }
    const out = [x0 + row.x + 3, y0 + row.y + 3];
    row.x += rw;
    return out;
  };
}

// ---------- paint helpers ----------
function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return [Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), t, Math.sign(dx * (pz - a[1]) - dz * (px - a[0]))];
}
function near(x, z, path) {
  let d = 9, side = 1, along = 0, total = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const L = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    const [dd, t, s] = segDist(x, z, path[i], path[i + 1]);
    if (dd < d) { d = dd; side = s; along = total + t * L; }
    total += L;
  }
  return { d, s: side, along, t: along / total };
}
// a smooth curve through a start, a pull and an end
const bend = (a, b, c) => Array.from({ length: 9 }, (_, i) => {
  const t = i / 8;
  return [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]);
});

// long soft wrinkles, lying along the swells: [garment, curve, width, strength]
const WRINKLES = [
  [0, bend([0.02, -0.36], [0.24, -0.33], [0.37, -0.12]), 0.017, 1],
  [0, bend([0.04, -0.27], [0.21, -0.23], [0.29, -0.07]), 0.02, 0.9],
  [0, bend([-0.22, -0.3], [-0.05, -0.24], [0.08, -0.18]), 0.015, 0.8],
  [0, bend([0.34, -0.24], [0.41, -0.13], [0.42, 0.0]), 0.012, 0.7],
  [1, bend([0.15, 0.06], [0.3, 0.05], [0.4, 0.13]), 0.016, 1],
  [1, bend([0.13, 0.17], [0.23, 0.22], [0.27, 0.34]), 0.017, 0.9],
  [1, bend([0.22, 0.02], [0.33, -0.02], [0.43, 0.04]), 0.012, 0.8],
  [2, bend([-0.22, 0.2], [-0.12, 0.3], [0.04, 0.33]), 0.015, 0.9],
  [2, bend([-0.17, 0.14], [-0.04, 0.18], [0.07, 0.27]), 0.018, 0.8],
  [3, bend([-0.4, -0.13], [-0.3, -0.19], [-0.18, -0.2]), 0.014, 1],
  [3, bend([-0.42, -0.02], [-0.3, -0.09], [-0.17, -0.09]), 0.018, 0.9],
  [3, bend([-0.36, 0.1], [-0.27, 0.04], [-0.16, 0.06]), 0.014, 0.8],
  [4, bend([-0.12, -0.08], [-0.02, -0.11], [0.08, -0.05]), 0.015, 0.9],
  [4, bend([-0.11, 0.04], [-0.01, -0.01], [0.09, 0.03]), 0.018, 0.8],
];

// the four pieces that run out: [name, stations of [x, z, half width, height]]
const TUBES = [
  ["grey", [[0.2, 0.1, 0.088, 0.075], [0.275, 0.2, 0.084, 0.09], [0.345, 0.26, 0.07, 0.062], [0.392, 0.3, 0.078, 0.076],
    [0.445, 0.308, 0.064, 0.055], [0.48, 0.29, 0.05, 0.048], [0.515, 0.258, 0.057, 0.052]]],
  ["leg", [[-0.2, 0.02, 0.092, 0.075], [-0.29, 0.085, 0.098, 0.09], [-0.365, 0.13, 0.08, 0.062], [-0.425, 0.19, 0.096, 0.082],
    [-0.44, 0.27, 0.082, 0.058], [-0.432, 0.34, 0.074, 0.068], [-0.4, 0.405, 0.078, 0.062]]],
  ["khaki", [[0.12, -0.25, 0.08, 0.05], [0.17, -0.32, 0.078, 0.07], [0.172, -0.39, 0.062, 0.052], [0.135, -0.445, 0.068, 0.064],
    [0.072, -0.475, 0.056, 0.05], [0.032, -0.484, 0.046, 0.046], [-0.022, -0.488, 0.05, 0.048]]],
  ["tail", [[-0.02, 0.21, 0.105, 0.04], [-0.025, 0.29, 0.11, 0.034], [-0.033, 0.362, 0.098, 0.022], [-0.043, 0.428, 0.106, 0.028],
    [-0.053, 0.48, 0.09, 0.018], [-0.06, 0.51, 0.058, 0.012]]],
];
const SHADOWS = TUBES.map(([, st]) => [st.map((s) => [s[0], s[1]]), st.reduce((t, s) => t + s[2], 0) / st.length]);

export default function make() {
  const list = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const nrm = (a, b, c) => {
    const u = sub(b, a), v = sub(c, a);
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  };
  function tri(p, uv, loc, paint, out, keys) {
    const f = nrm(...p);
    if (Math.hypot(...f) < 1e-7) return;
    const o = out && f[0] * out[0] + f[1] * out[1] + f[2] * out[2] < 0 ? [0, 2, 1] : [0, 1, 2];
    list.push({ p: o.map((i) => p[i]), uv: o.map((i) => uv[i]), loc: o.map((i) => loc[i]), keys: o.map((i) => keys[i]), paint });
  }
  const low = shelf(0, TOP, SIZE, SIZE - TOP), right = shelf(TOP, 0, SIZE - TOP, TOP);
  const need = (a) => { if (!a) throw new Error("atlas overflow"); return a; };

  // ----- the mound: rings of corners, pulled onto the valley lines where one is near -----
  const N = 20, RINGS = [1, 0.93, 0.82, 0.68, 0.52, 0.35, 0.18];
  const verts = [];
  const rings = RINGS.map((rho, i) => Array.from({ length: N }, (_, j) => {
    const th = ((j + (i % 2) * 0.5) / N) * Math.PI * 2;
    const edge = footR(th) * (i === 0 ? 1 - 0.11 * bump(patch(Math.cos(th) * footR(th), Math.sin(th) * footR(th)).d, 0.045) + 0.05 * (hash(j, 3, 7) - 0.4) : 1);
    let x = Math.cos(th) * edge * rho, z = Math.sin(th) * edge * rho;
    if (i > 1) for (let it = 0; it < 2; it++) {
      const d = patch(x, z).d;
      if (d > 0.044) break;
      const gx = patch(x + 0.008, z).d - patch(x - 0.008, z).d, gz = patch(x, z + 0.008).d - patch(x, z - 0.008).d;
      const L = Math.hypot(gx, gz) || 1;
      x -= (gx / L) * d * 0.85; z -= (gz / L) * d * 0.85;
    }
    verts.push([x, i === 0 ? 0 : mound(x, z), z]);
    return verts.length - 1;
  }));
  verts.push([-0.015, mound(-0.015, -0.02) - 0.012, -0.02]);
  const apex = verts.length - 1;
  const faces = [];
  for (let i = 0; i + 1 < RINGS.length; i++) for (let j = 0; j < N; j++) {
    const a = rings[i][j], b = rings[i][(j + 1) % N], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % N];
    if (i % 2 === 0) faces.push([a, b, c], [b, d, c]); else faces.push([a, d, c], [a, b, d]);
  }
  for (let j = 0; j < N; j++) faces.push([rings[RINGS.length - 1][j], rings[RINGS.length - 1][(j + 1) % N], apex]);
  const uvs0 = verts.map((v) => unroll(v[0], v[2]));
  for (const f of faces)
    tri(f.map((i) => verts[i]), f.map((i) => uvs0[i]), f.map(() => [0, 0]), (p, l, up) => cloth(p, up), [0, 1, 0], f.map((i) => "m" + i));
  {
    const foot = rings[0].map((i) => verts[i]);
    const [ux, uy] = need(right(48, 48));
    const contour = foot.map((v) => new THREE.Vector2(v[0], v[2]));
    for (const f of THREE.ShapeUtils.triangulateShape(contour, [])) {
      const q = f.map((i) => foot[i]);
      tri(q, q.map((v) => [ux + 24 + v[0] * 46, uy + 24 + v[2] * 46]), q.map(() => [0, 0]),
        (p) => [...mul(NAVY, 0.45), 0], [0, -1, 0], [null, null, null]);
    }
  }

  function surf(x, z) {
    let best = 0;
    for (const f of faces) {
      const [a, b, c] = f.map((i) => verts[i]);
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(d) < 1e-9) continue;
      const wa = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
      const wb = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (wa < -1e-6 || wb < -1e-6 || wa + wb > 1 + 1e-6) continue;
      best = Math.max(best, wa * a[1] + wb * b[1] + (1 - wa - wb) * c[1]);
    }
    return best;
  }

  // ----- flattened cloth tubes -----
  // around the section: across (-1..1), height (0..1); the first edge is the flat underside
  const SEC = [[-0.6, 0], [0.6, 0], [1, 0.36], [0.74, 0.84], [0.27, 1], [-0.3, 0.96], [-0.76, 0.8], [-1, 0.34]];
  const around = [0];
  for (let k = 1; k <= 8; k++) {
    const a = SEC[k - 1], b = SEC[k % 8];
    around.push(around[k - 1] + Math.hypot((b[0] - a[0]) * 0.075, (b[1] - a[1]) * 0.055));
  }
  // stations: [x, z, half width, height]
  function tube(name, st, paint, opening) {
    const n = st.length;
    let len = [0];
    for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]));
    const total = len[n - 1];
    const sides = st.map((s, i) => {
      const a = st[Math.max(0, i - 1)], b = st[Math.min(n - 1, i + 1)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    });
    const flatAt = st.map((s, i) => SEC.map(([u]) => [s[0] + sides[i][0] * u * s[2], s[1] + sides[i][1] * u * s[2]]));
    const rows = st.map((s, i) => SEC.map(([, v], k) => {
      const [x, z] = flatAt[i][k];
      // the first station sits inside the heap, so the tube grows out of it
      if (i === 0) return [x, Math.max(0, surf(x, z) - 0.09) + v * s[3] * 0.6, z];
      let under = surf(x, z);
      for (const q of [flatAt[i - 1][k], flatAt[i + 1]?.[k]]) {
        if (!q) continue;
        for (const t of [0.25, 0.5]) under = Math.max(under, surf(lerp(x, q[0], t), lerp(z, q[1], t)) - 0.012 * t);
      }
      return [x, Math.max(0, under - 0.008) + v * s[3], z];
    }));
    const [ux, uy] = need(right(total * 520, around[8] * 520) || low(total * 520, around[8] * 520));
    const uv = (i, k) => [ux + len[i] * 520, uy + around[k] * 520];
    const loc = (i, k) => [around[k] / around[8], len[i] / total];
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k < 8; k++) {
      const ids = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]];
      const P = ids.map(([a, b]) => rows[a][b % 8]);
      for (const t of [[0, 1, 2], [0, 2, 3]])
        tri(t.map((q) => P[q]), t.map((q) => uv(...ids[q])), t.map((q) => loc(...ids[q])), paint, null,
          t.map((q) => (k === 0 ? `${name}f${ids[q][0]}_${ids[q][1] % 8}` : `${name}_${ids[q][0]}_${ids[q][1] % 8}`)));
    }
    // the far end: a rolled lip and a dark mouth set back inside it, or a closed hem
    const end = rows[n - 1];
    const mid = [0, 1, 2].map((c) => end.reduce((t, p) => t + p[c] / 8, 0));
    const dir = [st[n - 1][0] - st[n - 2][0], 0, st[n - 1][1] - st[n - 2][1]];
    const L = Math.hypot(dir[0], dir[2]); dir[0] /= L; dir[2] /= L;
    const w = st[n - 1][2], h = st[n - 1][3];
    const [ex, ey] = need(low(2 * w * 420, h * 420 + 8) || right(2 * w * 420, h * 420 + 8));
    const flat = (p) => [ex + (((p[0] - mid[0]) * sides[n - 1][0] + (p[2] - mid[2]) * sides[n - 1][1]) / w + 1) * w * 420, ey + 4 + (end[4][1] - p[1]) * 420];
    const inset = opening ? end.map((p) => [0, 1, 2].map((c) => mid[c] + (p[c] - mid[c]) * 0.68 - dir[c] * 0.022)) : null;
    if (opening) for (let k = 0; k < 8; k++) {
      const P = [end[(k + 1) % 8], end[k], inset[k], inset[(k + 1) % 8]];
      for (const t of [[0, 1, 2], [0, 2, 3]])
        tri(t.map((q) => P[q]), t.map((q) => flat(P[q])), t.map((q) => [q < 2 ? 0 : 1, 0]),
          (p, l, up) => [...wear(mul(opening, 1 - 0.55 * l[0]), p, 0.3), 0], null, [null, null, null]);
    }
    const cap = inset || end;
    for (let k = 1; k + 1 < 8; k++) {
      const q = [cap[0], cap[k], cap[k + 1]];
      tri(q, q.map(flat), q.map(() => [0, 0]), (p) => [...wear(mul(opening || WHITE, opening ? 0.2 : 0.72), p, 0.2), 0], dir, [null, null, null]);
    }
  }

  // ---------- paint ----------
  function wear(c, p, up, hollow = 0) {
    const [x, y, z] = p;
    c = mul(c, 0.9 + 0.2 * noise(x * 9 + 3, y * 9, z * 9));
    // dust and sun on top
    const patchy = noise(x * 14, y * 14, z * 14) * 0.65 + noise(x * 46, y * 46, z * 46) * 0.35;
    const dust = clamp(smooth(0.23, 0.37, y) * clamp(up * 1.4 - 0.3) * smooth(0.3, 0.72, patchy) + hollow * smooth(0.35, 0.7, patchy));
    if (dust > 0) c = mix(c, [146, 132, 104], dust * 0.5);
    // damp dark foot with a little mould
    const line = y + (noise(x * 12, y * 12, z * 12) - 0.5) * 0.075 + (noise(x * 38, y * 38, z * 38) - 0.5) * 0.03;
    const damp = 1 - smooth(0.045, 0.125, line);
    if (damp > 0) {
      c = mix(c, [c[0] * 0.38, c[1] * 0.39, c[2] * 0.34], damp);
      const mould = smooth(0.5, 0.75, noise(x * 16 + 31, y * 16, z * 16)) * smooth(0.45, 0.8, noise(x * 85, y * 85, z * 85));
      c = mix(c, [86, 92, 72], mould * damp * 0.32);
    }
    return c;
  }
  // thin uneven stitching: short threads of varying length
  const stitch = (d, along) => d < 0.0016 && noise(along * 210, 4.5, 1) > 0.42;
  function weave(g, x, y, z) {
    if (g === 3) return 0.95 + 0.1 * noise((x + z) * 330, y * 120, (x - z) * 70); // twill
    if (g === 4 || g === 1) return 0.94 + 0.12 * noise(x * 220, y * 90, z * 220); // knit
    return 0.96 + 0.08 * noise(x * 260 + y * 100, z * 70, 0) * 0.5 + 0.04 * noise(x * 70, z * 260 + y * 100, 0);
  }

  function cloth(p, up) {
    const [x, y, z] = p;
    const q = patch(x, z), g = q.g;
    let c = mul(GARMENTS[g].c, weave(g, x, y, z));
    let h = 0;
    for (const [owner, path, w, k] of WRINKLES) {
      if (owner !== g) continue;
      const r = near(x, z, path);
      if (r.d > w * 3) continue;
      const fade = smooth(0, 0.35, r.t) * (1 - smooth(0.65, 1, r.t)) * k * smooth(0.012, 0.045, q.d);
      const d = r.d * r.s + (noise(x * 30, 9, z * 30) - 0.5) * w * 0.7;
      const ridge = bump(d - w * 0.7, w), groove = bump(d + w * 0.7, w * 0.8);
      h += fade * (0.014 * ridge - 0.011 * groove);
      c = mul(c, 1 + fade * (0.16 * ridge - 0.3 * groove));
    }
    // the few sewn details
    if (g === 3) { // jeans: one pocket, one seam
      const pocket = [[-0.33, -0.07], [-0.24, -0.075], [-0.23, -0.005], [-0.28, 0.03], [-0.335, 0.0], [-0.33, -0.07]];
      const a = near(x, z, pocket);
      if (a.d < 0.0035) { c = mul(c, 0.68); h -= 0.003; }
      if (stitch(Math.abs(a.d - 0.008), a.along)) c = mix(c, [150, 130, 94], 0.6);
      const s = near(x, z, bend([-0.43, -0.07], [-0.28, -0.16], [-0.1, -0.14]));
      if (s.d < 0.0025) { c = mul(c, 0.66); h -= 0.003; }
      if (stitch(Math.abs(s.d - 0.006), s.along)) c = mix(c, [150, 130, 94], 0.55);
    }
    if (g === 2) { // shirt: a button band, torn open above the last button
      const band = bend([-0.11, 0.33], [-0.11, 0.23], [-0.06, 0.12]);
      const b = near(x, z, band);
      if (b.d < 0.017) { c = mul(c, 1.06); h += 0.0025; }
      if (stitch(Math.abs(b.d - 0.017), b.along)) c = mul(c, 0.68);
      for (const at of [[-0.109, 0.29], [-0.104, 0.235], [-0.09, 0.18]]) {
        const d = Math.hypot(x - at[0], z - at[1]);
        if (d < 0.01) { c = d < 0.0035 ? [74, 66, 56] : [120, 110, 94]; h += 0.004; } else if (d < 0.015) c = mul(c, 0.76);
      }
      const rip = near(x, z, [[-0.13, 0.11], [-0.182, 0.17], [-0.16, 0.22], [-0.23, 0.295]]);
      const wide = 0.021 * Math.sin(Math.PI * clamp(rip.t * 0.92 + 0.04)) * (0.55 + 0.9 * noise(x * 80, 3, z * 80));
      if (rip.d < wide) { c = mul([74, 70, 66], 0.55 + 0.6 * (rip.d / wide)); h -= 0.008; }
      else if (rip.d < wide + 0.012) { c = mul(c, 0.86 + 0.4 * noise(x * 390, 6, z * 390)); h += 0.004; }
    }
    if (g === 1) { // sweatshirt: a ribbed waistband above the foot
      const r = near(x, z, bend([0.17, 0.33], [0.36, 0.27], [0.43, 0.06]));
      if (r.d < 0.042) {
        const rib = 0.5 + 0.5 * Math.sin(r.along * 520);
        c = mul(c, 0.8 + 0.28 * rib); h += 0.003 * rib + 0.004;
      }
    }
    if (g === 0) { // coat: one long zip
      const r = near(x, z, bend([-0.02, -0.39], [0.2, -0.27], [0.27, -0.14]));
      if (r.d < 0.012) c = mul(c, 0.72);
      if (r.d < 0.0045) { c = noise(r.along * 420, 1, 2) > 0.5 ? [126, 122, 108] : [52, 52, 50]; h += 0.002; }
    }
    c = mul(c, 1 - 0.18 * bump(q.d, 0.045) * smooth(0.04, 0.12, y));
    // the edge: a rolled hem on the upper cloth, a contact shadow on the lower
    let hollow = 0.3 * bump(q.d - 0.045, 0.022) * smooth(0.1, 0.2, y);
    if (q.up) {
      if (q.d < 0.024) {
        const roll = Math.sin(Math.PI * clamp(q.d / 0.024));
        h += 0.012 * roll;
        c = mul(c, 0.78 + 0.44 * roll);
      }
      if (stitch(Math.abs(q.d - 0.029), x * 1.3 + z)) c = mul(c, 0.7);
    } else {
      c = mul(c, 1 - 0.55 * Math.exp(-q.d / 0.022));
      h -= 0.008 * Math.exp(-q.d / 0.018);
    }
    let close = 9;
    for (const [path, w] of SHADOWS) close = Math.min(close, near(x, z, path).d - w);
    c = mul(c, 1 - 0.45 * Math.exp(-Math.max(0, close) / 0.02));
    return [...wear(c, p, up, hollow), h];
  }

  // ribbed cuff and cross wrinkles shared by the tubes; a is around, t along
  function sleeveCloth(col, g, p, a, t, creases) {
    let c = mul(col, weave(g, ...p)), h = 0;
    for (const [at, slant, k] of creases) {
      const d = t - at - slant * Math.sin(a * 6.283) + (noise(a * 9, at * 20, 0) - 0.5) * 0.04;
      const fade = k * smooth(0.25, 0.6, noise(a * 5 + at * 9, 2, 0) + 0.2);
      h += fade * (0.007 * bump(d - 0.02, 0.022) - 0.006 * bump(d + 0.014, 0.018));
      c = mul(c, 1 + fade * (0.09 * bump(d - 0.02, 0.022) - 0.17 * bump(d + 0.014, 0.018)));
    }
    return [c, h];
  }
  const sleeve = (col, g, cuff, seamAt, button) => (p, l, up) => {
    const [a, t] = l;
    let [c, h] = sleeveCloth(col, g, p, a, t, [[0.3, 0.05, 1], [0.44, -0.04, 0.8], [0.67, 0.03, 0.9]]);
    const s = Math.abs(a - seamAt) * 0.34;
    if (s < 0.0022) { c = mul(c, 0.7); h -= 0.002; }
    if (stitch(Math.abs(s - 0.006), t * 0.45)) c = mul(c, 1.28);
    if (t > cuff) {
      const rib = 0.5 + 0.5 * Math.sin(a * 250);
      if (!button) { c = mul(c, 0.78 + 0.3 * rib); h += 0.0025 * rib; }
      else if (stitch(Math.abs(t - cuff - 0.03) * 0.4, a * 0.34)) c = mul(c, 0.7);
      if (t < cuff + 0.022) { c = mul(c, 0.62); h -= 0.004; }
      if (t > 0.975) c = mul(c, 1.16);
      if (button) {
        const d = Math.hypot((a - 0.54) * 0.34, (t - (cuff + 1) / 2) * 0.42);
        if (d < 0.011) { c = d < 0.004 ? [66, 60, 46] : [104, 96, 74]; h += 0.004; } else if (d < 0.015) c = mul(c, 0.72);
      }
    }
    return [...wear(c, p, up), h];
  };
  // turned inside out half way: the outside cloth first, rolled back to the pale lining
  const leg = (p, l, up) => {
    const [a, t] = l;
    const roll = 0.33 + 0.025 * Math.sin(a * 6.283 + 1) + 0.02 * (noise(a * 11, 3, 0) - 0.5);
    const inside = t > roll && t < 0.9;
    let [c, h] = sleeveCloth(inside ? LINING : DENIM, 3, p, a, t, [[0.2, 0.04, 0.8], [0.52, -0.05, 1], [0.74, 0.04, 0.8]]);
    const s = Math.abs(a - 0.55 - 0.012 * Math.sin(t * 9)) * 0.4;
    if (inside) {
      if (s < 0.012) { c = mul(c, a < 0.55 ? 1.14 : 0.74); h += 0.004; }
      if (s < 0.0026 || Math.abs(s - 0.0125) < 0.0018) c = [70, 80, 98];
      if (stitch(Math.abs(s - 0.018), t * 0.45)) c = mix(c, [132, 108, 74], 0.85);
    } else {
      if (s < 0.002) c = mul(c, 0.7);
      if (stitch(Math.abs(s - 0.007), t * 0.45)) c = mix(c, [146, 126, 90], 0.6);
    }
    const lip = bump(t - roll, 0.022);
    h += 0.008 * lip;
    c = mul(c, 1 + 0.14 * lip - 0.34 * bump(t - roll - 0.032, 0.016) - 0.26 * bump(t - 0.9, 0.012));
    if (t > 0.92 && stitch(Math.abs(t - 0.945) * 0.45, a * 0.4)) c = [146, 126, 90];
    return [...wear(c, p, up), h];
  };
  const tail = (p, l, up) => {
    const [a, t] = l;
    let [c, h] = sleeveCloth(WHITE, 2, p, a, t, [[0.34, 0.06, 0.9], [0.62, -0.05, 0.8]]);
    const b = Math.abs(a - 0.52) * 0.34;
    if (b < 0.014) { c = mul(c, 1.07); h += 0.0025; }
    if (stitch(Math.abs(b - 0.014), t * 0.3)) c = mul(c, 0.68);
    for (const at of [0.42, 0.72]) {
      const d = Math.hypot(b, (t - at) * 0.3);
      if (d < 0.01) { c = d < 0.0035 ? [74, 66, 56] : [120, 110, 94]; h += 0.004; } else if (d < 0.015) c = mul(c, 0.78);
    }
    if (stitch(Math.abs(t - 0.93) * 0.3, a * 0.34)) c = mul(c, 0.66);
    if (t > 0.96) c = mul(c, 1.1);
    return [...wear(c, p, up), h];
  };

  TUBES.forEach(([name, st]) => {
    const [paint, mouth] = {
      grey: [sleeve(GREY, 1, 0.83, 0.72, false), mul(GREY, 0.75)], leg: [leg, mul(DENIM, 0.75)],
      khaki: [sleeve(KHAKI, 0, 0.82, 0.3, true), mul(KHAKI, 0.7)], tail: [tail, null],
    }[name];
    tube(name, st, paint, mouth);
  });

  // ---------- rasterise colour and relief ----------
  const color = new ImageData(SIZE, SIZE), height = new Float32Array(SIZE * SIZE), done = new Uint8Array(SIZE * SIZE);
  const sums = new Map();
  for (const t of list) {
    t.n = nrm(...t.p);
    for (const k of t.keys) {
      if (!k) continue;
      const s = sums.get(k) || [0, 0, 0];
      s[0] += t.n[0]; s[1] += t.n[1]; s[2] += t.n[2];
      sums.set(k, s);
    }
  }
  for (const pass of [2, 1]) for (const t of list) {
    const [a, b, c] = t.uv;
    const den = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(den) < 1e-3) continue;
    const up = t.n[1] / Math.hypot(...t.n);
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 3)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 3));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 3)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 3));
    const e = [Math.hypot(c[0] - b[0], c[1] - b[1]), Math.hypot(a[0] - c[0], a[1] - c[1]), Math.hypot(b[0] - a[0], b[1] - a[1])];
    const reach = pass === 2 ? 0.01 : 2.8;
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const i = py * SIZE + px;
      if (done[i]) continue;
      const qx = px + 0.5, qy = py + 0.5;
      const wa = ((b[0] - qx) * (c[1] - qy) - (b[1] - qy) * (c[0] - qx)) / den;
      const wb = ((c[0] - qx) * (a[1] - qy) - (c[1] - qy) * (a[0] - qx)) / den;
      const wc = 1 - wa - wb;
      if (wa * Math.abs(den) / e[0] < -reach || wb * Math.abs(den) / e[1] < -reach || wc * Math.abs(den) / e[2] < -reach) continue;
      const p = [0, 1, 2].map((k) => wa * t.p[0][k] + wb * t.p[1][k] + wc * t.p[2][k]);
      const l = [0, 1].map((k) => wa * t.loc[0][k] + wb * t.loc[1][k] + wc * t.loc[2][k]);
      const out = t.paint(p, l, up);
      const grain = 0.95 + 0.1 * (0.65 * hash(px >> 1, py >> 1, 5) + 0.35 * hash(px, py, 9));
      for (let k = 0; k < 3; k++) color.data[i * 4 + k] = out[k] * grain;
      color.data[i * 4 + 3] = 255;
      height[i] = out[3] + 0.0005 * hash(px >> 1, py >> 1, 11);
      done[i] = 1;
    }
  }
  const normals = new ImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x;
    if (!done[i]) for (let k = 0; k < 4; k++) color.data[i * 4 + k] = [70, 68, 66, 255][k];
    const at = (dx, dy) => {
      const j = Math.min(SIZE - 1, Math.max(0, y + dy)) * SIZE + Math.min(SIZE - 1, Math.max(0, x + dx));
      return done[j] && done[i] ? height[j] : height[i];
    };
    // slopes per metre; canvas rows run against v
    const du = (at(1, 0) - at(-1, 0)) * 0.5 * 600, dv = (at(0, -1) - at(0, 1)) * 0.5 * 600;
    const L = Math.hypot(du, dv, 1);
    normals.data[i * 4] = 127.5 - (du / L) * 127.5;
    normals.data[i * 4 + 1] = 127.5 - (dv / L) * 127.5;
    normals.data[i * 4 + 2] = 127.5 + 127.5 / L;
    normals.data[i * 4 + 3] = 255;
  }
  const texture = (data) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    canvas.getContext("2d").putImageData(data, 0, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.anisotropy = 8;
    return t;
  };
  const map = texture(color);
  map.colorSpace = THREE.SRGBColorSpace;

  const pos = [], nor = [], uvs = [];
  for (const t of list) for (let j = 0; j < 3; j++) {
    pos.push(...t.p[j]);
    const n = t.keys[j] ? sums.get(t.keys[j]) : t.n;
    const L = Math.hypot(...n) || 1;
    nor.push(n[0] / L, n[1] / L, n[2] / L);
    uvs.push(t.uv[j][0] / SIZE, 1 - t.uv[j][1] / SIZE);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  geo.translate(-(box.min.x + box.max.x) / 2, 0, -(box.min.z + box.max.z) / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, normalMap: texture(normals), roughness: 0.96, metalness: 0 }));
  mesh.name = "clothing_heap";
  const group = new THREE.Group();
  group.name = "clothing_heap";
  group.add(mesh);
  return group;
}
