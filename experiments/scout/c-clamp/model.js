import * as THREE from "three";

// A cast C-clamp lying on its side. Built in millimetres in "clamp space":
// x = u along the screw, y = w through the thickness, z = v across the C (spine at the back).
// The posed model is converted to metres at the end.

const TEX = 512;
const V0 = 62;          // v of the model's middle
const AXIS_V = 108;     // the screw axis
const TR = 24, TW = 12; // rib and web thickness
const RW = 8, SL = 2.5; // rib width and the slope down to the web
const PITCH = 2.8;      // thread pitch

const V = (u, w, v) => new THREE.Vector3(u, w, v - V0);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- geometry
function chartSet() {
  const charts = [];
  return {
    charts,
    add(name, scale = 1) { const c = { name, scale, tris: [] }; charts.push(c); return c; },
  };
}

// A vertex: p position, n normal, st chart millimetres, q values for painting.
function tri(part, chart, kind, a, b, c) {
  const g = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p));
  const n = a.n.clone().add(b.n).add(c.n);
  const t = { kind, v: g.dot(n) < 0 ? [a, c, b] : [a, b, c] };
  chart.tris.push(t);
  part.tris.push(t);
}
const quad = (part, chart, kind, a, b, c, d) => { tri(part, chart, kind, a, b, c); tri(part, chart, kind, a, c, d); };

function frameStations() {
  const s = [];
  const add = (ou, ov, iu, iv) => s.push({ O: [ou, ov], I: [iu, iv] });
  add(3, 116, 21, 123);
  for (let k = 0; k <= 3; k++) {
    const t = Math.PI + (k / 3) * Math.PI / 2;
    add(36 + 36 * Math.cos(t), 36 + 36 * Math.sin(t), 45 + 18 * Math.cos(t), 48 + 18 * Math.sin(t));
  }
  for (let k = 0; k <= 3; k++) {
    const t = 1.5 * Math.PI + (k / 3) * Math.PI / 2;
    add(98 + 36 * Math.cos(t), 36 + 36 * Math.sin(t), 92 + 18 * Math.cos(t), 48 + 18 * Math.sin(t));
  }
  add(134, AXIS_V, 112, AXIS_V); // ends inside the boss
  let L = 0;
  s.forEach((st, i) => {
    st.W = Math.hypot(st.I[0] - st.O[0], st.I[1] - st.O[1]);
    st.e = [(st.I[0] - st.O[0]) / st.W, (st.I[1] - st.O[1]) / st.W];
    if (i) L += Math.hypot(st.O[0] - s[i - 1].O[0], st.O[1] - s[i - 1].O[1]);
    st.L = L;
  });
  return s;
}

function buildFrame(part, set) {
  const st = frameStations();
  const top = set.add("top", 1), bot = set.add("bottom", 0.5);
  const outer = [set.add("outer0"), set.add("outer1"), set.add("outer2")];
  const inner = [set.add("inner0"), set.add("inner1")];
  // section points: [distance in from the outer edge, height]
  const sec = (W) => [
    [0, -TR / 2], [0, TR / 2], [RW, TR / 2], [RW + SL, TW / 2],
    [W, TW / 2], [W, -TW / 2], [RW + SL, -TW / 2], [RW, -TR / 2],
  ];
  const faceN = (j, e) => {
    const k = Math.hypot(TR / 2 - TW / 2, SL), a = (TR / 2 - TW / 2) / k, b = SL / k;
    return [
      () => [-e[0], 0, -e[1]], () => [0, 1, 0], () => [e[0] * a, b, e[1] * a], () => [0, 1, 0],
      () => [e[0], 0, e[1]], () => [0, -1, 0], () => [e[0] * a, -b, e[1] * a], () => [0, -1, 0],
    ][j]();
  };
  let Li = 0;
  const innerL = st.map((s, i) => { if (i) Li += Math.hypot(s.I[0] - st[i - 1].I[0], s.I[1] - st[i - 1].I[1]); return Li; });
  const vert = (i, j, k, chartKind) => {
    const s = st[i], [d, w] = sec(s.W)[k];
    const u = s.O[0] + s.e[0] * d, v = s.O[1] + s.e[1] * d;
    const n = new THREE.Vector3(...faceN(j, s.e)).normalize();
    let coord;
    if (chartKind === "outer") coord = [s.L, -w];
    else if (chartKind === "inner") coord = [innerL[i], -w];
    else coord = [u, v];
    return { p: V(u, w, v), n, st: coord, q: [s.L, d, s.W] };
  };
  for (let i = 0; i < st.length - 1; i++) {
    for (let j = 0; j < 8; j++) {
      const k0 = j, k1 = (j + 1) % 8;
      let chart, ck = "plan", kind;
      if (j === 0) { chart = outer[i < 3 ? 0 : i < 6 ? 1 : 2]; ck = "outer"; kind = "outer"; }
      else if (j === 4) { chart = inner[i < 4 ? 0 : 1]; ck = "inner"; kind = "inner"; }
      else if (j < 4) { chart = top; kind = ["", "rib", "slope", "web"][j]; }
      else { chart = bot; kind = j === 5 ? "web" : j === 6 ? "slope" : "rib"; }
      quad(part, chart, kind, vert(i, j, k0, ck), vert(i + 1, j, k0, ck), vert(i + 1, j, k1, ck), vert(i, j, k1, ck));
    }
  }
  // the tip of the fixed jaw
  const cap = set.add("tipcap");
  const s = st[0];
  const c = sec(s.W).map(([d, w]) => {
    const u = s.O[0] + s.e[0] * d, v = s.O[1] + s.e[1] * d;
    return { p: V(u, w, v), n: new THREE.Vector3(-s.e[1], 0, s.e[0]), st: [d, -w], q: [0, d, s.W] };
  });
  for (const [a, b, d] of [[0, 1, 2], [0, 2, 7], [7, 2, 3], [7, 3, 6], [6, 3, 4], [6, 4, 5]]) tri(part, cap, "tip", c[a], c[b], c[d]);
  return st;
}

// Turned parts. prof = [[along, radius], ...] along `axis` from `origin` (both in clamp space).
function turned(part, set, name, origin, axis, prof, sides, capStart, capEnd, scale = 1) {
  const A = axis.clone().normalize();
  const B = Math.abs(A.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  B.addScaledVector(A, -B.dot(A)).normalize();
  const C = new THREE.Vector3().crossVectors(A, B);
  const rmax = Math.max(...prof.map((p) => p[1]));
  const side = set.add(name + "-side", scale);
  const radial = (a) => B.clone().multiplyScalar(Math.cos(a)).addScaledVector(C, Math.sin(a));
  const at = (x, r, a) => origin.clone().addScaledVector(A, x).addScaledVector(radial(a), r);
  let len = 0;
  for (let k = 0; k < prof.length - 1; k++) {
    const [x0, r0] = prof[k], [x1, r1] = prof[k + 1];
    const seg = Math.hypot(x1 - x0, r1 - r0);
    const nr = (x1 - x0) / seg, na = (r0 - r1) / seg;
    const vert = (x, r, a, t) => ({
      p: at(x, r, a), n: radial(a).multiplyScalar(nr).addScaledVector(A, na).normalize(),
      st: [a * rmax, t], q: [x, a, r],
    });
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
      if (r1 === 0) tri(part, side, name, vert(x0, r0, a0, len), vert(x0, r0, a1, len), vert(x1, 0, (a0 + a1) / 2, len + seg));
      else quad(part, side, name, vert(x0, r0, a0, len), vert(x0, r0, a1, len), vert(x1, r1, a1, len + seg), vert(x1, r1, a0, len + seg));
    }
    len += seg;
  }
  const cap = (k, dir, tag) => {
    const [x, r] = prof[k];
    const chart = set.add(name + tag, scale);
    const vs = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      vs.push({ p: at(x, r, a), n: A.clone().multiplyScalar(dir), st: [r * Math.cos(a), r * Math.sin(a)], q: [x, a, r] });
    }
    for (let i = 1; i < sides - 1; i++) tri(part, chart, name + "-cap", vs[0], vs[i], vs[i + 1]);
  };
  if (capStart) cap(0, -1, "-c0");
  if (capEnd) cap(prof.length - 1, 1, "-c1");
}

function ball(part, set, name, centre, axis, r, sides) {
  const A = axis.clone().normalize();
  const B = new THREE.Vector3(1, 0, 0).addScaledVector(A, -A.x).normalize();
  const C = new THREE.Vector3().crossVectors(A, B);
  const chart = set.add(name);
  const rings = [-1, -0.48, 0.48, 1].map((h, k) => ({ h: h * r, rr: k === 0 || k === 3 ? 0 : r * 0.9, t: [0, 4.8, 12.2, 17][k] }));
  const vert = (k, a) => {
    const g = rings[k];
    const d = B.clone().multiplyScalar(Math.cos(a) * g.rr).addScaledVector(C, Math.sin(a) * g.rr).addScaledVector(A, g.h);
    return { p: centre.clone().add(d), n: d.clone().normalize(), st: [a * r, g.t], q: [g.h, a, r] };
  };
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, am = (a0 + a1) / 2;
    tri(part, chart, "ball", vert(0, am), vert(1, a0), vert(1, a1));
    quad(part, chart, "ball", vert(1, a0), vert(2, a0), vert(2, a1), vert(1, a1));
    tri(part, chart, "ball", vert(2, a0), vert(3, am), vert(2, a1));
  }
}

// The ball the swivel pad rocks on: two shallow cones are enough at this size.
function pivot(part, set, centre, r, half, sides) {
  const chart = set.add("pivot");
  const vert = (x, rr, a, t) => ({
    p: centre.clone().add(new THREE.Vector3(x, Math.cos(a) * rr, Math.sin(a) * rr)),
    n: new THREE.Vector3(x / half, (Math.cos(a) * rr) / r, (Math.sin(a) * rr) / r).normalize(),
    st: [a * r, t], q: [x, a, r],
  });
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, am = (a0 + a1) / 2;
    tri(part, chart, "pivot", vert(-half, 0, am, 0), vert(0, r, a0, 11), vert(0, r, a1, 11));
    tri(part, chart, "pivot", vert(0, r, a0, 11), vert(half, 0, am, 22), vert(0, r, a1, 11));
  }
}

// The bent sliding bar: one tube with a mitred bend.
function bentRod(part, set, pts, r, sides) {
  const chart = set.add("bar");
  const dirs = [];
  for (let i = 0; i < pts.length - 1; i++) dirs.push(pts[i + 1].clone().sub(pts[i]).normalize());
  const bendN = new THREE.Vector3().crossVectors(dirs[0], dirs[1]).normalize();
  const rings = pts.map((p, i) => {
    const d = i === 0 ? dirs[0] : i === pts.length - 1 ? dirs[dirs.length - 1] : dirs[0].clone().add(dirs[1]).normalize();
    const B = bendN.clone();
    const C = new THREE.Vector3().crossVectors(d, B).normalize();
    const stretch = i === 1 ? 1 / Math.max(0.7, d.dot(dirs[0])) : 1;
    return Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      const n = B.clone().multiplyScalar(Math.cos(a)).addScaledVector(C, Math.sin(a));
      const off = B.clone().multiplyScalar(Math.cos(a) * r).addScaledVector(C, Math.sin(a) * r * stretch);
      return { p: p.clone().add(off), n };
    });
  });
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const L = pts[i].distanceTo(pts[i + 1]);
    for (let k = 0; k < sides; k++) {
      const v = (ri, kk, t) => ({ ...rings[ri][kk % sides], st: [(kk / sides) * Math.PI * 2 * r, t], q: [t, (kk / sides) * Math.PI * 2, r] });
      quad(part, chart, "bar", v(i, k, len), v(i, k + 1, len), v(i + 1, k + 1, len + L), v(i + 1, k, len + L));
    }
    len += L;
  }
}

// ---------------------------------------------------------------- texture atlas
function pack(charts) {
  const PAD = 3;
  const boxes = charts.map((c) => {
    const s = c.tris.flatMap((t) => t.v.map((v) => v.st[0])), t = c.tris.flatMap((tr) => tr.v.map((v) => v.st[1]));
    return { c, s0: Math.min(...s), s1: Math.max(...s), t0: Math.min(...t), t1: Math.max(...t) };
  });
  for (let S = 3.2; S > 1; S -= 0.04) {
    const occ = new Uint8Array(TEX * TEX);
    const order = [...boxes].sort((a, b) =>
      a.c.name === "top" ? -1 : b.c.name === "top" ? 1 :
      Math.max(b.s1 - b.s0, b.t1 - b.t0) * b.c.scale - Math.max(a.s1 - a.s0, a.t1 - a.t0) * a.c.scale);
    let ok = true;
    for (const b of order) {
      const k = S * b.c.scale;
      let placed = false;
      for (const rot of [false, true]) {
        const bw = Math.ceil((b.s1 - b.s0) * k) + 2 * PAD, bh = Math.ceil((b.t1 - b.t0) * k) + 2 * PAD;
        const w = rot ? bh : bw, h = rot ? bw : bh;
        if (w > TEX || h > TEX) continue;
        // summed area of what is taken
        const sum = new Int32Array((TEX + 1) * (TEX + 1));
        for (let y = 0; y < TEX; y++) {
          let row = 0;
          for (let x = 0; x < TEX; x++) { row += occ[y * TEX + x]; sum[(y + 1) * (TEX + 1) + x + 1] = sum[y * (TEX + 1) + x + 1] + row; }
        }
        const used = (x, y) => sum[(y + h) * (TEX + 1) + x + w] - sum[y * (TEX + 1) + x + w] - sum[(y + h) * (TEX + 1) + x] + sum[y * (TEX + 1) + x];
        for (let y = 0; y <= TEX - h && !placed; y++) for (let x = 0; x <= TEX - w; x++) {
          if (used(x, y) === 0) { b.x = x; b.y = y; b.rot = rot; b.k = k; placed = true; break; }
        }
        if (placed) break;
      }
      if (!placed) { ok = false; break; }
      b.px = (st) => {
        const a = (st[0] - b.s0) * b.k + PAD, c = (st[1] - b.t0) * b.k + PAD;
        return b.rot ? [b.x + c, b.y + a] : [b.x + a, b.y + c];
      };
      if (b.c.name === "top") {
        // only the C itself is taken, so small pieces nest inside it
        for (const t of b.c.tris) {
          const P = t.v.map((v) => b.px(v.st));
          const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
          for (let y = Math.floor(Math.min(...ys)) - PAD; y <= Math.max(...ys) + PAD; y++)
            for (let x = Math.floor(Math.min(...xs)) - PAD; x <= Math.max(...xs) + PAD; x++) {
              if (x < 0 || y < 0 || x >= TEX || y >= TEX) continue;
              const [l0, l1, l2, d] = bary(P, x + 0.5, y + 0.5);
              if ((l0 >= 0 && l1 >= 0 && l2 >= 0) || d <= PAD) occ[y * TEX + x] = 1;
            }
        }
      } else {
        const w = b.rot ? Math.ceil((b.t1 - b.t0) * b.k) + 2 * PAD : Math.ceil((b.s1 - b.s0) * b.k) + 2 * PAD;
        const h = b.rot ? Math.ceil((b.s1 - b.s0) * b.k) + 2 * PAD : Math.ceil((b.t1 - b.t0) * b.k) + 2 * PAD;
        for (let y = b.y; y < b.y + h; y++) occ.fill(1, y * TEX + b.x, y * TEX + b.x + w);
      }
    }
    if (ok) return boxes;
  }
  throw new Error("atlas does not fit");
}

// barycentric weights, and the distance outside the triangle in pixels
function bary(P, x, y) {
  const [a, b, c] = P;
  const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  if (Math.abs(den) < 1e-6) return [-1, -1, -1, 1e9];
  const l0 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
  const l1 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
  const l2 = 1 - l0 - l1;
  if (l0 >= 0 && l1 >= 0 && l2 >= 0) return [l0, l1, l2, 0];
  let d = 1e9;
  for (const [p, q] of [[a, b], [b, c], [c, a]]) {
    const ex = q[0] - p[0], ey = q[1] - p[1];
    const t = clamp01(((x - p[0]) * ex + (y - p[1]) * ey) / (ex * ex + ey * ey || 1));
    d = Math.min(d, Math.hypot(x - p[0] - ex * t, y - p[1] - ey * t));
  }
  return [l0, l1, l2, d];
}

// ---------------------------------------------------------------- noise
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const fx = f(x - xi), fy = f(y - yi), fz = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy),
    l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
const nz = (p, size, seed = 0) => noise(p.x / size + seed * 17.3, p.y / size + seed * 5.1, p.z / size + seed * 9.7);
const fbm = (p, size, seed = 0) => 0.55 * nz(p, size, seed) + 0.3 * nz(p, size / 2.2, seed + 1) + 0.15 * nz(p, size / 5, seed + 2);

// ---------------------------------------------------------------- paint
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const CAST = hex(0x55524d), BLUE = hex(0x566878), CHALK = hex(0x5e6d7a), STEEL = hex(0x6d6b67), WORN = hex(0x85827b);
const DARK = hex(0x3d3c3a), RUST = hex(0x5f4636), RUST2 = hex(0x6b5140), DUST = hex(0x8c887f);

function lettering() {
  // raised cast letters, drawn in plan (u right, v down) at 6 px per mm
  const k = 6, cv = document.createElement("canvas");
  cv.width = 140 * k; cv.height = 130 * k;
  const g = cv.getContext("2d");
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const word = (text, u, v, size, turn, spacing) => {
    g.save();
    g.translate(u * k, v * k);
    g.rotate(turn);
    g.font = `bold ${size * k}px "Arial Narrow", Arial, sans-serif`;
    g.letterSpacing = `${spacing * k}px`;
    g.fillText(text, (spacing * k) / 2, 0);
    g.restore();
  };
  word("MALLEABLE", 67.5, 20.5, 11.5, 0, 0.9);
  word("No 3", 16, 74, 11, -Math.PI / 2, 0.8);
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  return (u, v) => {
    const x = u * k, y = v * k;
    if (x < 0 || y < 0 || x >= cv.width - 1 || y >= cv.height - 1) return 0;
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const a = (dx, dy) => d[((yi + dy) * cv.width + xi + dx) * 4 + 3] / 255;
    return (a(0, 0) * (1 - fx) + a(1, 0) * fx) * (1 - fy) + (a(0, 1) * (1 - fx) + a(1, 1) * fx) * fy;
  };
}

function shade(kind, p, q, chart, letters) {
  const u = p.x, w = p.y, v = p.z + V0;
  let col, h = 0;
  const grain = (nz(p, 0.9, 30) - 0.5) * 0.11 + (nz(p, 2.1, 31) - 0.5) * 0.05;
  const slow = (fbm(p, 30, 33) - 0.5) * 0.17;
  const ragged = fbm(p, 9, 3) - 0.5 + (nz(p, 2.2, 8) - 0.5) * 0.35;
  const isFrame = ["rib", "slope", "web", "outer", "inner", "tip"].includes(kind);
  const isBoss = kind.startsWith("boss");

  if (isFrame || isBoss) {
    const d = q[1], W = q[2];
    // one coat of paint on the flats, worn back to the cast iron along every edge
    let dist = 9, band = 2.4;
    if (kind === "rib") { dist = Math.min(d, RW - d); band = 1.7; }
    if (kind === "slope") { dist = d - RW + 0.6; band = 1.5; }
    if (kind === "web") { dist = Math.min(d - RW - SL + 4, W - d); band = 2.6; }
    if (kind === "outer") { dist = TR / 2 - Math.abs(w); band = 3.8; }
    if (kind === "inner") { dist = TW / 2 - Math.abs(w); band = 1.9; }
    if (kind === "tip") { dist = Math.min(d, W - d, (d < RW + SL ? TR / 2 : TW / 2) - Math.abs(w)); band = 2.2; }
    if (isFrame) dist = Math.min(dist, q[0] * 0.45 + 0.6); // the jaw tip gets knocked
    if (isBoss) {
      dist = kind === "boss-cap" ? 15 - Math.hypot(w, v - AXIS_V) : Math.min(q[0] - 106, 138 - q[0]);
      band = 3.2;
    }
    // wide where hands and knocks fell, nearly whole elsewhere
    const wide = band * (0.2 + 1.7 * smooth(0.28, 0.72, fbm(p, 34, 15)));
    const border = dist - wide + (fbm(p, 9, 11) - 0.5) * 5 + (nz(p, 2.3, 14) - 0.5) * 1.8;
    const paint = smooth(-1.3, 1.4, border);
    const iron = mix(CAST, hex(0x5b5852), smooth(0.45, 0.75, fbm(p, 11, 17)));
    const blue = mix(BLUE, CHALK, smooth(0.45, 0.8, fbm(p, 17, 19)));
    col = mix(iron, blue, paint);
    h += paint * 0.14;
    // light and shade painted onto the folds
    if (kind === "rib") col = mix(col, WORN, 0.28 * (1 - smooth(0.2, 1.3, d)));
    if (kind === "outer") col = mix(col, WORN, 0.22 * (1 - smooth(0.2, 1.4, TR / 2 - w)));
    if (kind === "slope") col = mix(col, DARK, 0.22 * smooth(RW + 0.6, RW + SL, d));
    if (kind === "web") col = mix(col, DARK, 0.4 * (1 - smooth(RW + SL, RW + SL + 2.6, d)));
    // thin pale dust in the hollow under the rib
    if (kind === "web" && w > 0) col = mix(col, DUST, 0.18 * (1 - smooth(RW + SL + 1, RW + SL + 9, d)) * smooth(0.3, 0.7, fbm(p, 14, 23)));

    // rust in the inner corners of the C: one soft ragged film each
    let rust = 0;
    if (isFrame) {
      const c1 = Math.hypot(u - 32, v - 35), c2 = Math.hypot(u - 105, v - 35);
      const reach = (c, R) => c / R + ragged * 0.8;
      rust = Math.max(1 - smooth(0.4, 1.15, reach(c1, 24)), 0.85 * (1 - smooth(0.45, 1.12, reach(c2, 18))));
    }
    const rc = mix(RUST, RUST2, smooth(0.35, 0.7, fbm(p, 5, 25)));
    const pit = smooth(0.62, 0.8, nz(p, 1.3, 27));
    col = mix(col, mix(rc, DARK, pit * 0.35), rust * 0.93);
    h += rust * (nz(p, 1.4, 28) - 0.5) * 0.3;

    // raised letters on the upper face
    if (kind === "web" && w > 0 && chart === "top") {
      const m = letters(u, v), lit = letters(u + 0.55, v + 0.55), dim = letters(u - 0.55, v - 0.55);
      col = mix(col, WORN, m * (0.42 + 0.4 * smooth(0.35, 0.6, fbm(p, 5, 29))) * (1 - rust * 0.7));
      col = mix(col, hex(0xaaa69c), clamp01(m - lit) * 0.6);
      col = mix(col, hex(0x262624), clamp01(m - dim) * 0.75 + clamp01(dim - m) * 0.55);
      h += m * 0.9;
    }
    h += (nz(p, 1.6, 40) - 0.5) * 0.14;
  } else if (kind === "screw") {
    const a = q[1];
    const ph = (((u + (PITCH * a) / (Math.PI * 2)) / PITCH) % 1 + 1) % 1;
    const crest = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2); // 0 in the groove, 1 on the crest
    col = mix(hex(0x5c5a55), hex(0x77746d), crest);
    // brown film along the thread, a little heavier in the grooves
    const where = u < 120 ? smooth(68, 88, u) * 0.3 + 0.65 : 1 - 0.5 * smooth(150, 176, u);
    const film = smooth(0.28, 0.68, fbm(p, 13, 41) + ragged * 0.25) * where;
    const rc = mix(RUST, RUST2, smooth(0.35, 0.7, fbm(p, 4, 43)));
    col = mix(col, rc, clamp01(film * (0.95 - crest * 0.25)));
    h = crest * 0.4;
  } else {
    // pads, head, bar, balls: bare dull steel
    col = mix(STEEL, WORN, smooth(0.4, 0.75, fbm(p, 16, 45)) * 0.6);
    if (kind === "fixedpad" || kind === "swivel") col = mix(col, CAST, 0.55);
    if (kind === "fixedpad-cap" || kind === "swivel-cap") {
      // the working face, rubbed smoother and paler, with a turned rim
      const r = q[2];
      const rr = chart.startsWith("fixed") ? Math.hypot(w, v - AXIS_V) : p.distanceTo(SWIVEL_FACE);
      col = mix(WORN, STEEL, smooth(0.45, 0.8, fbm(p, 6, 46)));
      col = mix(col, DARK, 0.55 * smooth(r * 0.62, r * 0.7, rr) * (1 - smooth(r * 0.72, r * 0.8, rr)));
      h -= 0.3 * smooth(r * 0.62, r * 0.7, rr) * (1 - smooth(r * 0.72, r * 0.8, rr));
    }
    if (kind === "bar" || kind === "ball") col = mix(col, WORN, 0.35);
    if (kind === "head") {
      const x = q[0];
      col = mix(col, DARK, 0.45 * (1 - smooth(0.6, 1.4, Math.abs(x - 3.2))));       // turned groove
      col = mix(col, WORN, 0.55 * (1 - smooth(0.4, 2, Math.min(x, 20 - x))));       // rubbed ends
      h -= 0.5 * (1 - smooth(0.6, 1.4, Math.abs(x - 3.2)));
      // the cross hole the bar slides in
      for (const s of [1, -1]) {
        const dir = BAR_DIR.clone().multiplyScalar(s);
        const rel = p.clone().sub(HEAD_C);
        if (rel.dot(dir) > 6) {
          const off = rel.addScaledVector(dir, -rel.dot(dir)).length();
          col = mix(col, DARK, 1 - smooth(5, 6.4, off));
          col = mix(col, hex(0x262624), 1 - smooth(4.2, 5.2, off));
        }
      }
    }
    if (kind === "head-cap") {
      const rr = Math.hypot(w, v - AXIS_V);
      col = mix(col, WORN, 0.5 * smooth(8, 10.5, rr));
      col = mix(col, DARK, 0.5 * (1 - smooth(1.6, 2.6, rr)));
    }
  }
  const k = 1 + grain + slow;
  return [col[0] * k, col[1] * k, col[2] * k, h];
}

let BAR_DIR, HEAD_C, SWIVEL_FACE;

function paintAtlas(boxes) {
  const map = document.createElement("canvas"), nrm = document.createElement("canvas");
  map.width = map.height = nrm.width = nrm.height = TEX;
  const mg = map.getContext("2d"), ng = nrm.getContext("2d");
  const img = mg.createImageData(TEX, TEX), nimg = ng.createImageData(TEX, TEX);
  const height = new Float32Array(TEX * TEX), owner = new Int16Array(TEX * TEX).fill(-1);
  const best = new Float32Array(TEX * TEX).fill(1e9);
  const pxmm = new Float32Array(boxes.length);
  const letters = lettering();
  boxes.forEach((b, bi) => {
    pxmm[bi] = b.k;
    for (const t of b.c.tris) {
      const P = t.v.map((v) => b.px(v.st));
      const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
      const x0 = Math.max(0, Math.floor(Math.min(...xs) - 3)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(...xs) + 3));
      const y0 = Math.max(0, Math.floor(Math.min(...ys) - 3)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(...ys) + 3));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const [l0, l1, l2, d] = bary(P, x + 0.5, y + 0.5);
        const i = y * TEX + x;
        if (d > 2.8 || d >= best[i]) continue;
        best[i] = d;
        const [a, c, e] = t.v;
        const p = new THREE.Vector3().addScaledVector(a.p, l0).addScaledVector(c.p, l1).addScaledVector(e.p, l2);
        const q = a.q.map((_, k) => a.q[k] * l0 + c.q[k] * l1 + e.q[k] * l2);
        const [r, g, bl, h] = shade(t.kind, p, q, b.c.name, letters);
        img.data.set([r, g, bl, 255], i * 4);
        height[i] = h;
        owner[i] = bi;
      }
    }
  });
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const i = y * TEX + x, o = owner[i];
    let nx = 0, ny = 0;
    if (o >= 0) {
      const at = (xx, yy) => (xx >= 0 && yy >= 0 && xx < TEX && yy < TEX && owner[yy * TEX + xx] === o ? height[yy * TEX + xx] : height[i]);
      nx = -((at(x + 1, y) - at(x - 1, y)) / 2) * pxmm[o];
      ny = ((at(x, y + 1) - at(x, y - 1)) / 2) * pxmm[o]; // canvas y runs against v
    } else {
      img.data.set([...CAST, 255], i * 4);
    }
    const l = Math.hypot(nx, ny, 1);
    nimg.data.set([127.5 + (127.5 * nx) / l, 127.5 + (127.5 * ny) / l, 127.5 + 127.5 / l, 255], i * 4);
  }
  mg.putImageData(img, 0, 0);
  ng.putImageData(nimg, 0, 0);
  const tmap = new THREE.CanvasTexture(map);
  tmap.colorSpace = THREE.SRGBColorSpace;
  tmap.anisotropy = 8;
  const tn = new THREE.CanvasTexture(nrm);
  tn.anisotropy = 8;
  return [tmap, tn];
}

export default function make() {
  const set = chartSet();
  const part = (name) => ({ name, tris: [] });
  const frame = part("frame"), screw = part("screw"), pad = part("swivel pad"), bar = part("bar");

  buildFrame(frame, set);
  const X = new THREE.Vector3(1, 0, 0);
  turned(frame, set, "boss", V(106, 0, AXIS_V), X, [[0, 15], [32, 15]].map(([a, r]) => [a, r]), 10, true, true);
  // the boss's values are read in clamp space
  for (const t of frame.tris) if (t.kind.startsWith("boss")) for (const v of t.v) if (!v.moved) { v.q = [v.q[0] + 106, 0, 15]; v.moved = true; }
  turned(frame, set, "fixedpad", V(22, 0, AXIS_V), X, [[0, 11], [9, 11]], 10, false, true);

  // screw and its head
  turned(screw, set, "screw", V(0, 0, AXIS_V), X, [[66.5, 7.6], [107, 7.6]], 8, false, false, 1.3);
  turned(screw, set, "screw", V(0, 0, AXIS_V), X, [[137, 7.6], [179, 7.6]], 8, false, false, 1.3);
  turned(screw, set, "head", V(178, 0, AXIS_V), X, [[0, 11], [20, 11]], 10, true, true);

  // swivel pad on the screw's line, facing the fixed pad, tipped a little on its ball
  const tilt = new THREE.Vector3(1, -0.13, -0.14).normalize();
  SWIVEL_FACE = V(61, 0, AXIS_V).addScaledVector(tilt, -7);
  turned(pad, set, "swivel", SWIVEL_FACE, tilt, [[0, 12.5], [7, 12.5]], 10, true, true);
  pivot(screw, set, V(66.5, 0, AXIS_V), 8.8, 6.8, 7);

  // the sliding bar: slid down until its top ball stops on the head, and bent
  const phi = (19 * Math.PI) / 180, bend = (19 * Math.PI) / 180;
  HEAD_C = V(188.5, 0, AXIS_V);
  BAR_DIR = new THREE.Vector3(0, -Math.sin(phi), -Math.cos(phi));
  const d2 = BAR_DIR.clone().multiplyScalar(Math.cos(bend)).add(new THREE.Vector3(-Math.sin(bend), 0, 0));
  const A = HEAD_C.clone().addScaledVector(BAR_DIR, -16);
  const B = HEAD_C.clone().addScaledVector(BAR_DIR, 34);
  const C = B.clone().addScaledVector(d2, 38);
  bentRod(bar, set, [A, B, C], 4.6, 6);
  ball(bar, set, "ball0", A, BAR_DIR, 6.8, 8);
  ball(bar, set, "ball1", C, d2, 6.8, 8);

  const boxes = pack(set.charts);
  const [map, normalMap] = paintAtlas(boxes);
  const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.68, metalness: 0.28 });
  for (const b of boxes) for (const t of b.c.tris) t.uv = t.v.map((v) => { const [x, y] = b.px(v.st); return [x / TEX, 1 - y / TEX]; });

  // settle it: the outer edge of the fixed jaw and the bar's low end on the ground
  const lowest = (tris, near) => {
    let best = null;
    for (const t of tris) for (const v of t.v) if (near(v.p) && (!best || v.p.y < best.y)) best = v.p;
    return best;
  };
  const p1 = V(3, -TR / 2, 116), p2 = V(0, -TR / 2, 36);
  let p3 = null, up = null;
  const barPts = bar.tris.flatMap((t) => t.v.map((v) => v.p));
  for (const q of barPts) {
    const n = new THREE.Vector3().subVectors(p2, p1).cross(new THREE.Vector3().subVectors(q, p1)).normalize();
    if (n.y < 0) n.negate();
    if (barPts.every((o) => n.dot(o.clone().sub(p1)) > -1e-4)) { p3 = q; up = n; break; }
  }
  if (!p3) { p3 = lowest(bar.tris, () => true); up = new THREE.Vector3(0, 1, 0); }
  const level = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0));
  const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-15 * Math.PI) / 180);
  const pose = yaw.multiply(level);

  const all = [frame, screw, pad, bar];
  const box = new THREE.Box3();
  for (const part of all) for (const t of part.tris) for (const v of t.v) box.expandByPoint(v.p.clone().applyQuaternion(pose));
  const shift = new THREE.Vector3(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);

  const group = new THREE.Group();
  group.name = "C-clamp";
  for (const part of all) {
    const pos = [], nor = [], uv = [];
    for (const t of part.tris) t.v.forEach((v, i) => {
      const p = v.p.clone().applyQuaternion(pose).add(shift).multiplyScalar(0.001);
      const n = v.n.clone().applyQuaternion(pose);
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      uv.push(...t.uv[i]);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(g, material);
    mesh.name = part.name;
    group.add(mesh);
  }
  return group;
}
