import * as THREE from "three";

// Oven mitt, palm down along X: cuff at -X, fingertips (burnt through) at +X, thumb to +Z.

const TEX = 1024, S = 2500; // texture size, pixels per metre of cloth

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = x - i, g = y - j, h = z - k;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h);
  const c = (a, b, d) => hash(i + a, j + b, k + d);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// -1..1, a few octaves; f is in features per metre
const fbm = (p, f, seed = 0) =>
  ((noise(p.x * f + seed, p.y * f, p.z * f) - 0.5) +
   (noise(p.x * f * 2.3, p.y * f * 2.3 + seed, p.z * f * 2.3) - 0.5) * 0.55 +
   (noise(p.x * f * 5.1, p.y * f * 5.1, p.z * f * 5.1 + seed) - 0.5) * 0.3) * 1.6;

// ---------- shape ----------

function build() {
  const tris = []; // { v: [{p, uv:[px,py], q:[..]}], paint, group }
  const tri = (a, b, c, paint, group = paint) => tris.push({ v: [a, b, c], paint, group });
  const quad = (a, b, c, d, paint, group) => { tri(a, b, c, paint, group); tri(a, c, d, paint, group); };

  // Cross-sections: x, centre z, half width, height, bottom lift.
  // Ring: 0 thumb-side seam, 1 upper, 2 top, 3 upper, 4 far seam, 5 lower, 6 lower.
  const R = [
    [-0.155, -0.027, 0.059, 0.050, 0],
    [-0.090, -0.028, 0.053, 0.046, 0],
    [-0.030, -0.027, 0.058, 0.055, 0],
    [ 0.040, -0.027, 0.060, 0.055, 0],
    [ 0.094, -0.027, 0.063, 0.053, 0],
    [ 0.136, -0.027, 0.052, 0.045, 0.001],
    [ 0.155, -0.027, 0.029, 0.033, 0.009],
  ].map(([x, zc, w, h, lo], i) => {
    const mid = lo + (h - lo) * 0.46;
    const pts = [
      V(x, mid, zc + w), V(x, h * 0.91, zc + w * 0.69), V(x, h, zc), V(x, h * 0.91, zc - w * 0.69),
      V(x, mid, zc - w), V(x, lo, zc - w * 0.73), V(x, lo, zc + w * 0.73),
    ];
    // the cuff is cut on a slant, so the dark inside shows from above
    if (i === 0) for (const p of pts) p.x += 0.011 * clamp(p.y / 0.05);
    return pts;
  });

  // unwrap each ring by arc length: a top chart and a bottom chart
  const chart = (p, x, arc, edge, cy) =>
    ({ p, uv: [8 + (x + 0.155) * S, cy + arc * S], q: [x, arc, edge - Math.abs(arc)] });
  const ringVerts = R.map((r) => {
    const d = (a, b) => r[a].distanceTo(r[b]);
    const t1 = d(2, 1), t0 = t1 + d(1, 0), t3 = d(2, 3), t4 = t3 + d(3, 4);
    const top = {
      0: chart(r[0], r[0].x, t0, t0, 200), 1: chart(r[1], r[1].x, t1, t0, 200), 2: chart(r[2], r[2].x, 0, t0, 200),
      3: chart(r[3], r[3].x, -t3, t4, 200), 4: chart(r[4], r[4].x, -t4, t4, 200),
    };
    const half = d(5, 6) / 2, b0 = half + d(6, 0), b4 = half + d(5, 4);
    const bot = {
      0: chart(r[0], r[0].x, b0, b0, 600), 6: chart(r[6], r[6].x, half, b0, 600),
      5: chart(r[5], r[5].x, -half, b4, 600), 4: chart(r[4], r[4].x, -b4, b4, 600),
    };
    return { top, bot };
  });

  const TOP = [[0, 1], [1, 2], [2, 3], [3, 4]], BOT = [[4, 5], [5, 6], [6, 0]];
  for (let i = 0; i < R.length - 1; i++) {
    const A = ringVerts[i], B = ringVerts[i + 1];
    for (const [k, l] of TOP) {
      if (i === 2 && k === 0) continue;              // thumb joins here
      if (i === 4 && (k === 1 || k === 2)) continue; // burnt hole
      quad(A.top[k], B.top[k], B.top[l], A.top[l], "cloth", "shell");
    }
    for (const [k, l] of BOT) {
      if (i === 2 && k === 6) continue;
      quad(A.bot[k], B.bot[k], B.bot[l], A.bot[l], "cloth", "shell");
    }
  }
  // fingertip cap
  {
    const E = ringVerts[R.length - 1];
    const t = E.top, b = E.bot;
    const flat = (v, k) => ({ ...v, uv: [v.uv[0] + (k === 2 ? 14 : k === 1 || k === 3 ? 11 : 5), v.uv[1]] });
    const c = [0, 1, 2, 3, 4].map((k) => flat(t[k], k));
    tri(c[0], c[2], c[1], "cloth", "shell"); tri(c[0], c[3], c[2], "cloth", "shell"); tri(c[0], c[4], c[3], "cloth", "shell");
    const bb = [b[4], b[5], b[6], b[0]].map((v, k) => ({ ...v, uv: [v.uv[0] + [4, 12, 12, 4][k], v.uv[1]] }));
    tri(bb[0], bb[2], bb[1], "cloth", "shell"); tri(bb[0], bb[3], bb[2], "cloth", "shell");
  }

  // ---------- thumb, grown out of the side of the hand ----------
  {
    // order: A0, A1, B1, B0, B6, A6 (A = wrist side, B = finger side)
    const base = [R[2][0], R[2][1], R[3][1], R[3][0], R[3][6], R[2][6]];
    const ring = (x, z, r, y0, y1, dx, dz) => {
      const d = V(dx, 0, dz).normalize(), s = V(d.z, 0, -d.x); // s points toward the fingers
      const c = V(x, 0, z), ym = lerp(y0, y1, 0.47);
      const at = (k, y) => c.clone().addScaledVector(s, k * r).setY(y);
      return [at(-1, ym), at(-0.6, y1), at(0.6, y1), at(1, ym), at(0.62, y0), at(-0.62, y0)];
    };
    const rings = [
      base,
      ring(0.036, 0.051, 0.027, 0.000, 0.044, 0.62, 0.78),
      ring(0.061, 0.066, 0.0235, 0.001, 0.038, 0.80, 0.60),
      ring(0.076, 0.075, 0.0125, 0.008, 0.031, 0.86, 0.50),
    ];
    let along = 0;
    const verts = rings.map((r, i) => {
      if (i) {
        const c = (g) => g.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / 6);
        along += c(r).distanceTo(c(rings[i - 1]));
      }
      const d = (a, b) => r[a].distanceTo(r[b]);
      const u = 806 + along * S;
      const mk = (k, arc, edge, cy) => ({ p: r[k], uv: [u, cy + arc * S], q: [r[k].x, arc, edge - Math.abs(arc), 1] });
      const th = d(1, 2) / 2, ta = th + d(1, 0), tb = th + d(2, 3);
      const bh = d(4, 5) / 2, ba = bh + d(5, 0), bbb = bh + d(4, 3);
      return {
        top: [mk(0, -ta, ta, 170), mk(1, -th, ta, 170), mk(2, th, tb, 170), mk(3, tb, tb, 170)],
        bot: { 3: mk(3, bbb, bbb, 500), 4: mk(4, bh, bbb, 500), 5: mk(5, -bh, ba, 500), 0: mk(0, -ba, ba, 500) },
      };
    });
    for (let i = 0; i < verts.length - 1; i++) {
      const A = verts[i], B = verts[i + 1];
      for (const k of [0, 1, 2]) quad(A.top[k], B.top[k], B.top[k + 1], A.top[k + 1], "cloth", "shell");
      for (const [k, l] of [[3, 4], [4, 5], [5, 0]]) quad(A.bot[k], B.bot[k], B.bot[l], A.bot[l], "cloth", "shell");
    }
    const E = verts[verts.length - 1];
    const nud = (v, n) => ({ ...v, uv: [v.uv[0] + n, v.uv[1]] });
    quad(nud(E.top[3], 3), nud(E.top[2], 9), nud(E.top[1], 9), nud(E.top[0], 3), "cloth", "shell");
    quad(nud(E.bot[0], 3), nud(E.bot[5], 9), nud(E.bot[4], 9), nud(E.bot[3], 3), "cloth", "shell");
  }

  // ---------- cuff: bound lip and the dark lining ----------
  {
    const O = R[0], n = O.length;
    const centre = V(0, 0.024, -0.027);
    const inset = O.map((p) => V(p.x + 0.001, centre.y + (p.y - centre.y) * 0.69, centre.z + (p.z - centre.z) * 0.87));
    const deep = O.map((p) => V(-0.098, centre.y + (p.y - centre.y) * 0.45, centre.z + (p.z - centre.z) * 0.72));
    let s = 0;
    for (let k = 0; k < n; k++) {
      const l = (k + 1) % n;
      const u0 = 10 + s * 1500; s += O[k].distanceTo(O[l]); const u1 = 10 + s * 1500;
      const at = (p, u, y, t) => ({ p, uv: [u, y], q: [t] });
      quad(at(O[k], u0, 926, 0), at(O[l], u1, 926, 0), at(inset[l], u1, 962, 1), at(inset[k], u0, 962, 1), "lip");
      quad(at(inset[k], u0, 815, 0), at(inset[l], u1, 815, 0), at(deep[l], u1, 890, 1), at(deep[k], u0, 890, 1), "lining");
    }
    const cap = (k) => ({ p: deep[k], uv: [600 + (deep[k].z + 0.027) * 900, 850 - (deep[k].y - 0.024) * 900], q: [1] });
    for (let k = 1; k < n - 1; k++) tri(cap(0), cap(k), cap(k + 1), "lining");
  }

  // ---------- burnt hole through the fingertips ----------
  {
    const loop = [R[4][1], R[4][2], R[4][3], R[5][3], R[5][2], R[5][1]];
    const c = V(0.117, 0.049, -0.029);
    const pull = [0.24, 0.40, 0.17, 0.32, 0.08, 0.36];
    const rim = loop.map((p, i) => {
      const r = c.clone().lerp(p, 1 - pull[i]);
      r.y = lerp(p.y, i === 1 || i === 4 ? p.y : c.y, pull[i] * 0.6) + 0.0005;
      return r;
    });
    const flatUV = (p) => ({ p, uv: [905 + (p.x - c.x) * 3000, 790 + (p.z - c.z) * 3000], q: [] });
    // surrounding cloth keeps the ring's own unwrap
    const L = [ringVerts[4].top[1], ringVerts[4].top[2], ringVerts[4].top[3], ringVerts[5].top[3], ringVerts[5].top[2], ringVerts[5].top[1]];
    const rimUV = rim.map((p, i) => {
      const t = pull[i], o = i < 3 ? i + 3 : i - 3;
      const mate = i === 1 || i === 4 ? L[o] : L[5 - i];
      const a = L[i], k = t * 0.5;
      return { p, uv: [lerp(a.uv[0], mate.uv[0], i === 1 || i === 4 ? k : 0) + (i < 3 ? 1 : -1) * t * 48, lerp(a.uv[1], i === 1 || i === 4 ? a.uv[1] : 200, t)], q: a.q };
    });
    // extra points on three edges, so the burnt edge is ragged and not a window
    const jag = { 0: [0.62, 0.0], 3: [0.34, 0.45], 5: [0.55, -0.32] }; // place along the edge, push out (+) or in
    const edge = []; // the whole ragged rim, in order
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      edge.push(rim[i]);
      if (!jag[i]) { quad(L[j], L[i], rimUV[i], rimUV[j], "cloth", "shell"); continue; }
      const [at, out] = jag[i];
      const on = rim[i].clone().lerp(rim[j], at);
      const to = out > 0 ? L[i].p.clone().lerp(L[j].p, at) : c;
      const m = on.clone().lerp(to, Math.abs(out));
      m.y = on.y;
      const mix2 = (u, v, t) => [lerp(u[0], v[0], t), lerp(u[1], v[1], t)];
      let muv = mix2(rimUV[i].uv, rimUV[j].uv, at);
      muv = mix2(muv, out > 0 ? mix2(L[i].uv, L[j].uv, at) : [muv[0], 200], Math.abs(out));
      const M = { p: m, uv: muv, q: rimUV[i].q.map((n, k) => lerp(n, rimUV[j].q[k], at)) };
      tri(L[j], L[i], M, "cloth", "shell");
      tri(L[i], rimUV[i], M, "cloth", "shell");
      tri(L[j], M, rimUV[j], "cloth", "shell");
      edge.push(m);
    }
    const deep = [0.70, 0.80, 0.64, 0.74, 0.60, 0.84, 0.66, 0.78, 0.70];
    const floor = edge.map((p, i) => {
      const f = c.clone().lerp(p, deep[i]);
      f.y = p.y - 0.013;
      return f;
    });
    const lump = V(0.113, 0.046, -0.033);
    for (let i = 0; i < edge.length; i++) {
      const j = (i + 1) % edge.length;
      quad(flatUV(edge[j]), flatUV(edge[i]), flatUV(floor[i]), flatUV(floor[j]), "char");
      tri(flatUV(floor[j]), flatUV(floor[i]), flatUV(lump), "wad");
    }
  }

  // ---------- hanging loop, a flat tape lying out on the ground ----------
  {
    const path = [
      V(-0.141, 0.024, 0.024), V(-0.151, 0.004, 0.045), V(-0.148, 0.000, 0.060),
      V(-0.136, 0.000, 0.066), V(-0.124, 0.001, 0.055), V(-0.121, 0.022, 0.021),
    ];
    let s = 0;
    const rings = path.map((p, i) => {
      if (i) s += p.distanceTo(path[i - 1]);
      const t = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).setY(0).normalize();
      const side = V(-t.z, 0, t.x).multiplyScalar(0.0052);
      return { s, pts: [p.clone().add(side), p.clone().add(V(0, 0.0045, 0)), p.clone().sub(side)] };
    });
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], B = rings[i + 1];
      for (let k = 0; k < 3; k++) {
        const l = (k + 1) % 3;
        const at = (r, j, row) => ({ p: r.pts[j], uv: [560 + r.s * 2400, 915 + row * 16], q: [0.4] });
        quad(at(A, k, k), at(A, l, k + 1), at(B, l, k + 1), at(B, k, k), "tape");
      }
    }
  }
  return tris;
}

// ---------- paint ----------

const MUSTARD = [154, 125, 68], BROWN = [99, 76, 56], THREAD = [101, 77, 46];
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

function weave(px, py) {
  return (hash(px >> 1, py >> 1, 7) - 0.5) * 0.085 + (hash(px, py, 3) - 0.5) * 0.04 +
    ((px % 4 < 2) !== (py % 4 < 2) ? 0.016 : -0.016);
}

function scorch(c, p) {
  const n = fbm(p, 55, 11), fine = fbm(p, 190, 4);
  const hand = smooth(0.052, 0.132, p.x + n * 0.017 + fine * 0.006) * (p.z < 0.045 ? 1 : 0);
  const thumbD = Math.hypot(p.x - 0.077, (p.z - 0.078));
  const thumb = smooth(0.054, 0.010, thumbD + n * 0.013 + fine * 0.004);
  const a = Math.max(hand, thumb);
  if (a <= 0) return c;
  c = mix(c, [138, 92, 42], smooth(0.0, 0.34, a) * 0.85);
  c = mix(c, [82, 52, 29], smooth(0.26, 0.64, a));
  c = mix(c, [40, 29, 21], smooth(0.58, 0.95, a + fine * 0.1));
  return c;
}

function burnRim(c, p) {
  const d = Math.hypot((p.x - 0.117) * 1.25, p.z + 0.029) + fbm(p, 130, 9) * 0.008 + fbm(p, 400, 2) * 0.003;
  c = mix(c, [27, 20, 15], smooth(0.039, 0.025, d));
  // a little pale ash just outside the black
  const ash = smooth(0.006, 0.0, Math.abs(d - 0.033)) * smooth(0.05, 0.4, fbm(p, 210, 17));
  return mix(c, [104, 88, 70], ash * 0.55);
}

function grease(c, p) {
  const n = fbm(p, 48, 23), f = fbm(p, 170, 31);
  const d = Math.hypot((p.x + 0.018) / 0.066, (p.z + 0.090) / 0.044) + n * 0.34 + f * 0.1;
  const d2 = Math.hypot((p.x - 0.026) / 0.024, (p.z + 0.059) / 0.019) + f * 0.35;
  const a = Math.max(smooth(1.12, 0.55, d), smooth(1.15, 0.6, d2) * 0.8);
  const ring = smooth(0.16, 0.0, Math.abs(d - 0.92)) * smooth(-0.1, 0.35, fbm(p, 65, 5));
  c = mix(c, [c[0] * 0.50, c[1] * 0.43, c[2] * 0.36], a * 0.95);
  return mix(c, mul(c, 0.66), ring * 0.75);
}

// returns [colour, height in metres]
function shade(t, p, q, px, py) {
  const slow = fbm(p, 30, 1), mid = fbm(p, 90, 41);
  if (t.paint === "cloth") {
    const [x, arc, edge, thumb] = q;
    const g = weave(px, py);
    let c, h = 0;
    const cuffX = -0.1365 + clamp(p.y / 0.05) * 0.0105;
    const bound = !thumb && x < cuffX;
    if (bound) {
      c = mul(BROWN, 1 + g * 1.2 + slow * 0.09 + mid * 0.04);
      const e = cuffX - x; // distance in from the binding's edge
      h = 0.0016 * smooth(0, 0.004, e);
      if (e > 0.0028 && e < 0.0046 && (arc * 1000 / 6 + 100) % 1 < 0.68) { c = mul(c, 0.68); h -= 0.0004; }
      c = mul(c, 1 - 0.16 * smooth(0.0022, 0, e));
    } else {
      c = mix(MUSTARD, [153, 139, 101], clamp(0.2 + slow * 0.6) * 0.55); // faded in slow patches
      c = mul(c, 1 + g + slow * 0.07 + mid * 0.035);
      // diamond quilting
      const s = 0.036, d1 = (x + arc) * Math.SQRT1_2, d2 = (x - arc) * Math.SQRT1_2;
      const off = (d) => Math.abs(((d / s) % 1 + 1) % 1 - 0.5) * s;
      const a = off(d1), b = off(d2), m = Math.min(a, b);
      const puff = Math.sqrt(smooth(0, 0.014, a) * smooth(0, 0.014, b));
      h = 0.0029 * puff;
      c = mul(c, 0.80 + 0.20 * smooth(0, 0.0065, m) + 0.06 * puff);
      const along = a < b ? d2 : d1;
      if (m < 0.00095 && (along / 0.0062 + 100) % 1 < 0.7) { c = mix(c, THREAD, 0.68); h -= 0.0005; }
      // side seam with its row of stitches
      const seam = smooth(0.0035, 0.0004, edge);
      c = mul(c, 1 - 0.28 * seam); h *= smooth(0.0, 0.008, edge);
      if (Math.abs(edge - 0.0056) < 0.0008 && (x / 0.0062 + 100) % 1 < 0.68) c = mix(c, THREAD, 0.55);
      // shadow under the binding
      if (!thumb) c = mul(c, 1 - 0.22 * smooth(0.006, 0, x - cuffX));
    }
    // crease where the thumb leaves the hand
    const crease = Math.hypot(p.x - 0.041, p.z - 0.036) + mid * 0.004;
    c = mul(c, 1 - 0.3 * smooth(0.022, 0.004, crease));
    // the palm side is a touch duller from resting and use
    c = mul(c, 0.9 + 0.1 * smooth(0.0, 0.022, p.y));
    c = grease(c, p);
    c = scorch(c, p);
    c = burnRim(c, p);
    return [c, h];
  }
  if (t.paint === "lip") {
    let c = mul(BROWN, 1 + weave(px, py) * 1.2 + slow * 0.09);
    c = mul(c, 1 - 0.38 * smooth(0.45, 1, q[0]));
    return [c, 0.0012 * Math.sin(Math.PI * clamp(q[0]))];
  }
  if (t.paint === "tape") {
    const c = mul(BROWN, 0.98 + weave(px, py) * 1.3 + mid * 0.08);
    return [c, 0];
  }
  if (t.paint === "lining") {
    const c = mix([66, 54, 43], [17, 14, 12], smooth(0, 0.85, q[0]));
    return [mul(c, 1 + weave(px, py) * 1.2 + mid * 0.1), 0];
  }
  // burnt edge and charred wadding
  const fibre = noise(p.x * 800, p.y * 500, p.z * 260) - 0.5 + (noise(p.x * 250, p.y * 500, p.z * 900) - 0.5);
  const clump = fbm(p, 170, 53);
  if (t.paint === "char") {
    let c = mix([22, 17, 13], [66, 47, 31], smooth(0.0, 0.5, clump + fibre * 0.4));
    return [mul(c, 1 + fibre * 0.5), fibre * 0.0012 + clump * 0.0012];
  }
  const d = Math.hypot(p.x - 0.113, p.z + 0.033);
  let c = mix([148, 128, 100], [78, 58, 40], smooth(0.004, 0.015, d + clump * 0.008));
  c = mix(c, [25, 19, 15], smooth(0.012, 0.023, d + clump * 0.01 + fibre * 0.004));
  c = mix(c, [30, 23, 18], smooth(0.05, 0.4, -clump) * 0.8);
  return [mul(c, 1 + fibre * 0.6), fibre * 0.0016 + clump * 0.002];
}

function paint(tris) {
  const colour = new Uint8ClampedArray(TEX * TEX * 4), height = new Float32Array(TEX * TEX);
  const done = new Uint8Array(TEX * TEX);
  const P = V(0, 0, 0);
  const PAD = 4;
  for (const inside of [true, false]) {
    for (const t of tris) {
      const [a, b, c] = t.v;
      const [ax, ay] = a.uv, [bx, by] = b.uv, [cx, cy] = c.uv;
      const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(den) < 1e-6) continue;
      const pad = inside ? 0 : PAD;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - pad)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx) + pad));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - pad)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy) + pad));
      // barycentric slack worth PAD pixels
      const area = Math.abs(den);
      const e = [Math.hypot(bx - cx, by - cy), Math.hypot(cx - ax, cy - ay), Math.hypot(ax - bx, ay - by)].map((l) => (pad * l) / area);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * TEX + x;
        if (done[i]) continue;
        const X = x + 0.5, Y = y + 0.5;
        const u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / den;
        const v = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / den;
        const w = 1 - u - v;
        if (u < -e[0] - 1e-6 || v < -e[1] - 1e-6 || w < -e[2] - 1e-6) continue;
        P.set(0, 0, 0).addScaledVector(a.p, u).addScaledVector(b.p, v).addScaledVector(c.p, w);
        const q = a.q.map((n, k) => n * u + b.q[k] * v + c.q[k] * w);
        const [col, h] = shade(t, P, q, x, y);
        colour.set([col[0], col[1], col[2], 255], i * 4);
        height[i] = h;
        done[i] = 1;
      }
    }
  }
  const canvas = (data) => {
    const el = document.createElement("canvas");
    el.width = el.height = TEX;
    el.getContext("2d").putImageData(new ImageData(data, TEX, TEX), 0, 0);
    return el;
  };
  const normal = new Uint8ClampedArray(TEX * TEX * 4);
  const hAt = (x, y, i) => {
    const j = y * TEX + x;
    return x >= 0 && y >= 0 && x < TEX && y < TEX && done[j] ? height[j] : height[i];
  };
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const i = y * TEX + x;
    if (!done[i]) { colour.set([120, 95, 55, 255], i * 4); normal.set([128, 128, 255, 255], i * 4); continue; }
    const step = 2 / S; // two pixels apart, in metres
    const du = (hAt(x + 1, y, i) - hAt(x - 1, y, i)) / step;
    const dv = (hAt(x, y - 1, i) - hAt(x, y + 1, i)) / step;
    const n = V(-du, -dv, 1).normalize();
    normal.set([n.x * 127.5 + 127.5, n.y * 127.5 + 127.5, n.z * 127.5 + 127.5, 255], i * 4);
  }
  const map = new THREE.CanvasTexture(canvas(colour));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(canvas(normal));
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- assembly ----------

export default function make() {
  const tris = build();

  // smooth normals within a group, hard edges between groups
  const key = (t, p) => `${t.group === "wad" ? "wad" : t.group}|${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
  const sum = new Map(), e1 = V(0, 0, 0), e2 = V(0, 0, 0);
  for (const t of tris) {
    const [a, b, c] = t.v.map((v) => v.p);
    t.n = V(0, 0, 0).crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)).normalize();
    t.v.forEach((v, i) => {
      const p = v.p, o = t.v[(i + 1) % 3].p, r = t.v[(i + 2) % 3].p;
      const angle = e1.subVectors(o, p).angleTo(e2.subVectors(r, p));
      const k = key(t, p);
      if (!sum.has(k)) sum.set(k, V(0, 0, 0));
      sum.get(k).addScaledVector(t.n, angle);
    });
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris) for (const v of t.v) {
    pos.push(v.p.x, v.p.y, v.p.z);
    const flat = t.group === "tape" || t.group === "char";
    const n = flat ? t.n : sum.get(key(t, v.p)).clone().normalize();
    nor.push(n.x, n.y, n.z);
    uv.push(v.uv[0] / TEX, 1 - v.uv[1] / TEX);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);

  const { map, normalMap } = paint(tris);
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "mitt";
  const group = new THREE.Group();
  group.name = "oven-mitt";
  group.add(mesh);
  return group;
}
