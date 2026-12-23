import * as THREE from "three";

// A heap of broken cut stone from a sandstone building.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SIZE = V(0.78, 0.34, 0.60);

// ---------- noise ----------
function hash(x, y, z, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041) + Math.imul(s | 0, 1013904223);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function noise(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k, s);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
function fbm(p, f, oct, s) {
  let a = 0.5, sum = 0, tot = 0;
  for (let i = 0; i < oct; i++) {
    sum += a * noise(p.x * f, p.y * f, p.z * f, s + i * 17);
    tot += a; a *= 0.55; f *= 2.13;
  }
  return sum / tot;
}

// ---------- solids: a list of planar faces ----------
function box(lx, ly, lz, tags) {
  const x = lx / 2, y = ly / 2, z = lz / 2;
  const f = (tag, ...pts) => ({ tag, pts: pts.map((p) => V(...p)) });
  return [
    f(tags.px || "sawn", [x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]),
    f(tags.nx || "sawn", [-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]),
    f(tags.py || "sawn", [-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]),
    f(tags.ny || "sawn", [-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]),
    f(tags.pz || "sawn", [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]),
    f(tags.nz || "sawn", [x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]),
  ];
}
// Cut away everything past the plane through `at` with outward normal `n`.
function cut(faces, n, at, tag = "break") {
  const nn = V(...n).normalize();
  const d = nn.dot(V(...at));
  const out = [], segs = [];
  for (const face of faces) {
    const res = [], on = [];
    const P = face.pts;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const da = nn.dot(a) - d, db = nn.dot(b) - d;
      if (da <= 0) res.push(a.clone());
      if ((da <= 0) !== (db <= 0)) {
        const q = a.clone().lerp(b, da / (da - db));
        res.push(q);
        on.push({ q, leaving: da <= 0 });
      }
    }
    if (res.length >= 3) out.push({ ...face, pts: res });
    if (on.length === 2) {
      const l = on.find((o) => o.leaving), e = on.find((o) => !o.leaving);
      segs.push([e.q, l.q]); // the cap runs the other way round
    }
  }
  if (segs.length >= 3) {
    const loop = [segs[0][0]];
    let cur = segs[0][1];
    const used = new Set([0]);
    while (used.size < segs.length) {
      loop.push(cur);
      let best = -1, bd = 1e9;
      for (let i = 0; i < segs.length; i++) {
        if (used.has(i)) continue;
        const dd = segs[i][0].distanceTo(cur);
        if (dd < bd) { bd = dd; best = i; }
      }
      used.add(best); cur = segs[best][1];
    }
    const clean = loop.filter((p, i) => p.distanceTo(loop[(i + 1) % loop.length]) > 0.0015);
    if (clean.length >= 3) out.push({ tag, pts: clean });
  }
  return out;
}
function newell(pts) {
  const n = V(0, 0, 0);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    n.x += (a.y - b.y) * (a.z + b.z);
    n.y += (a.z - b.z) * (a.x + b.x);
    n.z += (a.x - b.x) * (a.y + b.y);
  }
  return n.normalize();
}
function triangulate(face) {
  const n = face.n;
  const u = (Math.abs(n.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).cross(n).normalize();
  const v = n.clone().cross(u);
  const flat = face.pts.map((p) => new THREE.Vector2(p.dot(u), p.dot(v)));
  return THREE.ShapeUtils.triangulateShape(flat, []).map((t) => {
    const [a, b, c] = t.map((i) => face.pts[i]);
    return b.clone().sub(a).cross(c.clone().sub(a)).dot(n) >= 0 ? [a, b, c] : [a, c, b];
  });
}

// ---------- the pieces ----------
function mouldingBlock() {
  // cross-section (z, y), run along x
  const prof = [
    [-0.082, -0.075], [0.030, -0.075], [0.030, -0.030], [0.036, -0.002], [0.054, 0.015],
    [0.084, 0.020], [0.084, 0.036], [0.104, 0.047], [0.102, 0.065], [0.084, 0.075], [-0.082, 0.075],
  ];
  const n = prof.length, x0 = -0.215, x1 = 0.30;
  const tags = ["sawn", "outer", "outer", "outer", "outer", "outer", "outer", "outer", "outer", "top", "sawn"];
  const group = [0, 0, 1, 1, 1, 0, 2, 2, 2, 0, 0];
  const faces = [];
  for (let i = 0; i < n; i++) {
    const [za, ya] = prof[i], [zb, yb] = prof[(i + 1) % n];
    faces.push({ tag: tags[i], group: group[i], pts: [V(x0, ya, za), V(x1, ya, za), V(x1, yb, zb), V(x0, yb, zb)] });
  }
  faces.push({ tag: "sawn", pts: prof.map(([z, y]) => V(x0, y, z)) });
  faces.push({ tag: "sawn", pts: prof.map(([z, y]) => V(x1, y, z)).reverse() });
  let s = faces;
  s = cut(s, [1, 0.42, 0.30], [0.185, 0.0, 0.0]);
  s = cut(s, [1, -0.55, -0.35], [0.190, -0.005, -0.01]);
  return s;
}

function blocks() {
  const list = [];
  const add = (name, faces, size, pos, rot, extra = {}) => list.push({ name, faces, size, pos, rot, ...extra });

  add("moulding", mouldingBlock(), [0.43, 0.15, 0.17], [-0.012, 0.236, -0.030], [-0.20, -0.14, 0.16]);

  // chiselled-border block, leaning back against the heap, face up and forward
  let b = box(0.30, 0.205, 0.13, { pz: "border" });
  b = cut(b, [1, 0.25, 0.32], [0.105, 0, 0]);
  b = cut(b, [0.8, -0.75, -0.2], [0.118, -0.045, 0]);
  b = cut(b, [-1, 1, 0.8], [-0.132, 0.085, 0.048]);
  add("border", b, [0.30, 0.205, 0.13], [-0.165, 0.125, 0.155], [-0.55, -0.22, -0.09], { grime: [-1, -0.6, 0], off: -0.20 });

  let c = box(0.25, 0.14, 0.17, { px: "outer" });
  c = cut(c, [-1, 0.30, 0.45], [-0.080, 0, 0]);
  c = cut(c, [-0.75, -0.4, -0.7], [-0.095, 0, -0.03]);
  c = cut(c, [0.6, 1, 0.7], [0.105, 0.052, 0.068], "break");
  add("right", c, [0.25, 0.14, 0.17], [0.245, 0.140, 0.02], [0.12, -0.55, 0.36], { grime: [0.2, -1, -0.5], off: 0.20 });

  let d = box(0.23, 0.17, 0.15, { pz: "outer", nz: "sawn" });
  d = cut(d, [1, 0.55, -0.2], [0.070, 0.01, 0]);
  d = cut(d, [0.7, -0.3, 0.75], [0.082, 0, 0.038]);
  d = cut(d, [-0.7, 1, 0.5], [-0.095, 0.064, 0.055]);
  add("backleft", d, [0.23, 0.17, 0.15], [-0.225, 0.150, -0.095], [-0.20, -0.62, -0.30], { grime: [-1, 0.5, 0], off: 0.10 });

  let e = box(0.19, 0.105, 0.12, { py: "outer" });
  e = cut(e, [-1, 0.45, -0.35], [-0.055, 0, 0]);
  e = cut(e, [0.6, 0.7, 0.8], [0.072, 0.033, 0.040]);
  add("front", e, [0.19, 0.105, 0.12], [0.135, 0.085, 0.180], [0.16, 0.42, -0.22], { grime: [1, 0, -0.6], off: 0.02 });

  let f = box(0.23, 0.13, 0.15, { nz: "outer" });
  f = cut(f, [1, -0.3, -0.55], [0.070, 0, 0]);
  f = cut(f, [1, 0.6, 0.5], [0.085, 0.02, 0.02]);
  add("back", f, [0.23, 0.13, 0.15], [0.105, 0.125, -0.175], [-0.34, 0.28, 0.13], { grime: [0.5, 1, 0], off: 0.10 });

  // three lesser lumps that break the foot line
  const lump = (name, sx, sy, sz, pos, rot, tag) => {
    let g = box(sx, sy, sz, { py: tag });
    g = cut(g, [1, 0.8, 0.4], [sx * 0.22, sy * 0.25, 0]);
    g = cut(g, [-0.6, 0.5, -1], [-sx * 0.2, sy * 0.2, -sz * 0.3]);
    add(name, g, [sx, sy, sz], pos, rot, { grime: [1, 0, 0.5], off: -0.05 });
  };
  lump("lumpL", 0.105, 0.065, 0.085, [-0.340, 0.050, -0.010], [0.22, 0.6, 0.28], "sawn");
  lump("lumpR", 0.095, 0.060, 0.075, [0.010, 0.040, 0.262], [-0.2, -0.3, -0.25], "break");
  lump("lumpB", 0.110, 0.070, 0.080, [0.300, 0.050, -0.150], [0.15, 0.9, 0.3], "outer");
  return list;
}

// ---------- the bed: one closed, ledged mound ----------
function mound() {
  const N = 13;
  const rings = [
    { r: [1.00, 0.91, 1.04, 0.87, 0.98, 1.05, 0.90, 1.00, 0.86, 1.02, 0.95, 1.06, 0.89], h: Array(N).fill(0) },
    { r: [0.84, 0.70, 0.83, 0.72, 0.85, 0.74, 0.70, 0.88, 0.64, 0.86, 0.74, 0.84, 0.68], h: [0.062, 0.034, 0.066, 0.048, 0.040, 0.076, 0.058, 0.026, 0.072, 0.036, 0.022, 0.068, 0.040] },
    { r: [0.46, 0.56, 0.45, 0.50, 0.46, 0.38, 0.58, 0.40, 0.52, 0.34, 0.60, 0.44, 0.40], h: [0.112, 0.096, 0.126, 0.112, 0.128, 0.152, 0.100, 0.142, 0.104, 0.134, 0.088, 0.108, 0.136] },
  ];
  const P = rings.map((ring, k) => Array.from({ length: N }, (_, i) => {
    const a = (i + (k === 1 ? 0.45 : k === 2 ? 0.1 : 0)) / N * Math.PI * 2;
    return V(Math.cos(a) * ring.r[i] * 0.40, ring.h[i], Math.sin(a) * ring.r[i] * 0.31);
  }));
  const top = V(0.02, 0.165, -0.01);
  const faces = [];
  const tri = (a, b, c) => faces.push({ tag: "bed", group: 9, pts: [a, b, c] });
  // an extra foot point between each pair, so the foot line wanders
  const step = [0.07, -0.08, 0.05, 0.09, -0.06, 0.08, -0.07, 0.06, 0.10, -0.05, 0.07, -0.08, 0.06];
  const foot = [];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const m = P[0][i].clone().lerp(P[0][j], 0.5).multiplyScalar(1 + step[i]);
    foot.push(P[0][i], m);
    tri(P[0][i], P[1][i], m);
    tri(m, P[1][i], P[1][j]);
    tri(m, P[1][j], P[0][j]);
  }
  for (let k = 1; k < 2; k++) for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    tri(P[k][i], P[k + 1][i], P[k][j]);
    tri(P[k][j], P[k + 1][i], P[k + 1][j]);
  }
  for (let i = 0; i < N; i++) tri(P[2][i], top, P[2][(i + 1) % N]);
  faces.push({ tag: "base", pts: foot });
  return faces;
}

// ---------- ray parity, for hidden faces ----------
const RAY = V(0.5377, 0.7193, 0.4405).normalize();
function inside(p, tris) {
  const ray = new THREE.Ray(p, RAY), hit = V(0, 0, 0);
  let n = 0;
  for (const t of tris) if (ray.intersectTriangle(t[0], t[1], t[2], false, hit)) n++;
  return n % 2 === 1;
}

export default function make() {
  // build and place
  const solids = blocks();
  const bed = mound();
  for (const s of solids) {
    s.m = new THREE.Matrix4().compose(V(...s.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...s.rot, "YXZ")), V(1, 1, 1));
    s.inv = s.m.clone().invert();
    s.world = s.faces.map((f) => ({ ...f, local: f.pts, pts: f.pts.map((p) => p.clone().applyMatrix4(s.m)) }));
    let low = 1e9;
    for (const f of s.world) for (const p of f.pts) low = Math.min(low, p.y);
    if (low < 0.004) { // never through the floor
      const lift = 0.004 - low;
      for (const f of s.world) for (const p of f.pts) p.y += lift;
      s.m.elements[13] += lift;
      s.inv = s.m.clone().invert();
    }
  }
  const all = [{ name: "bed", world: bed.map((f) => ({ ...f, local: f.pts, pts: f.pts.map((p) => p.clone()) })) }, ...solids];

  // fit the box to the given size
  const bb = new THREE.Box3();
  for (const s of all) for (const f of s.world) for (const p of f.pts) bb.expandByPoint(p);
  const sz = bb.getSize(V(0, 0, 0)), mid = bb.getCenter(V(0, 0, 0));
  const k = V(SIZE.x / sz.x, SIZE.y / sz.y, SIZE.z / sz.z);
  const fit = (p) => p.set((p.x - mid.x) * k.x, (p.y - bb.min.y) * k.y, (p.z - mid.z) * k.z);
  for (const s of all) for (const f of s.world) f.pts.forEach(fit);
  const fitM = new THREE.Matrix4().makeScale(k.x, k.y, k.z).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -bb.min.y, -mid.z));
  for (const s of solids) { s.m.premultiply(fitM); s.inv = s.m.clone().invert(); }

  // triangles
  for (const s of all) {
    s.tris = [];
    for (const f of s.world) {
      f.n = newell(f.pts);
      for (const t of triangulate(f)) {
        const n = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0]));
        if (n.length() < 2e-6) continue;
        s.tris.push(Object.assign(t, { face: f, owner: s, n: n.normalize() }));
      }
    }
  }
  // drop triangles wholly buried in another piece
  const shown = [];
  const G = 9;
  for (const s of all) for (const t of s.tris) {
    let hidden = t.face.tag !== "base";
    for (let i = 0; i <= G && hidden; i++) for (let j = 0; j <= G - i && hidden; j++) {
      const a = lerp(0.01, 0.98, i / G), b = lerp(0.01, 0.98, j / G) * (i === G ? 0 : 1);
      const c = Math.max(0, 1 - a - b);
      const p = V(0, 0, 0).addScaledVector(t[0], a).addScaledVector(t[1], b).addScaledVector(t[2], c).multiplyScalar(1 / (a + b + c)).addScaledVector(t.n, 0.0007);
      if (p.y < 0) continue;
      if (!all.some((o) => o !== s && inside(p, o.tris))) hidden = false;
    }
    if (!hidden) shown.push(t);
  }

  // ---------- charts: coplanar triangles of one face share a chart ----------
  const charts = [];
  const byFace = new Map();
  for (const t of shown) {
    if (!byFace.has(t.face)) byFace.set(t.face, []);
    byFace.get(t.face).push(t);
  }
  for (const [face, tris] of byFace) {
    const n = face.n;
    let best = null;
    const P = face.pts;
    for (let i = 0; i < P.length; i++) { // tightest box along one of the edges
      const u = P[(i + 1) % P.length].clone().sub(P[i]);
      if (u.length() < 0.004) continue;
      u.addScaledVector(n, -u.dot(n)).normalize();
      const v = n.clone().cross(u);
      const us = P.map((p) => p.dot(u)), vs = P.map((p) => p.dot(v));
      const c = { u, v, u0: Math.min(...us), v0: Math.min(...vs), w: Math.max(...us) - Math.min(...us), h: Math.max(...vs) - Math.min(...vs) };
      if (!best || c.w * c.h < best.w * best.h) best = c;
    }
    if (best.h > best.w) best = { u: best.v, v: best.u.clone().negate(), u0: best.v0, v0: -(best.u0 + best.w), w: best.h, h: best.w };
    Object.assign(best, { face, tris, n, origin: n.clone().multiplyScalar(n.dot(P[0])), owner: tris[0].owner });
    // the underside is never seen at rest: give it fewer texels
    best.q = face.tag === "base" ? 0.3 : n.y < -0.6 ? 0.5 : 1;
    charts.push(best);
  }
  const W = 1024, PAD = 3;
  charts.sort((a, b) => b.h * b.q - a.h * a.q);
  function pack(scale) {
    const shelves = [];
    let y = 0;
    for (const c of charts) {
      const cw = Math.ceil(c.w * c.q * scale) + PAD * 2, ch = Math.ceil(c.h * c.q * scale) + PAD * 2;
      let sh = shelves.find((s) => s.x + cw <= W && ch <= s.h);
      if (!sh) {
        if (y + ch > W || cw > W) return false;
        sh = { x: 0, y, h: ch }; shelves.push(sh); y += ch;
      }
      c.px = sh.x; c.py = sh.y; c.pw = cw; c.ph = ch; c.s = scale * c.q;
      sh.x += cw;
    }
    return true;
  }
  let lo = 100, hi = 2000;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (pack(m)) lo = m; else hi = m; }
  pack(lo);

  // ---------- paint ----------
  const canvas = document.createElement("canvas"), ncanvas = document.createElement("canvas");
  canvas.width = canvas.height = ncanvas.width = ncanvas.height = W;
  const ctx = canvas.getContext("2d"), nctx = ncanvas.getContext("2d");
  const img = ctx.createImageData(W, W), nimg = nctx.createImageData(W, W);
  for (let i = 0; i < W * W * 4; i += 4) {
    img.data.set([150, 134, 108, 255], i);
    nimg.data.set([128, 128, 255, 255], i);
  }
  const height = new Float32Array(W * W);

  const bedTris = all[0].tris.filter((t) => t.face.tag === "bed");
  const down = new THREE.Ray(V(0, 1, 0), V(0, -1, 0)), hit = V(0, 0, 0);
  const hcache = new Map();
  function node(gx, gz) {
    const key = gx * 1000 + gz;
    let h = hcache.get(key);
    if (h === undefined) {
      h = 0; down.origin.set(gx / 100 + 0.0003, 1, gz / 100 + 0.0007);
      for (const t of bedTris) if (down.intersectTriangle(t[0], t[1], t[2], false, hit)) h = Math.max(h, hit.y);
      hcache.set(key, h);
    }
    return h;
  }
  function bedHeight(x, z) {
    const gx = Math.floor(x * 100), gz = Math.floor(z * 100), u = x * 100 - gx, v = z * 100 - gz;
    return lerp(lerp(node(gx, gz), node(gx + 1, gz), u), lerp(node(gx, gz + 1), node(gx + 1, gz + 1), u), v);
  }
  const lp = V(0, 0, 0);
  function nearBlocks(p, skip) { // distance to the nearest other piece's box
    let best = 1;
    for (const s of solids) {
      if (s === skip) continue;
      lp.copy(p).applyMatrix4(s.inv);
      const dx = Math.max(Math.abs(lp.x) - s.size[0] / 2 * (s.name === "moulding" ? 0.92 : 0.82), 0);
      const dy = Math.max(Math.abs(lp.y) - s.size[1] / 2, 0);
      const dz = Math.max(Math.abs(lp.z) - s.size[2] / 2, 0);
      best = Math.min(best, Math.hypot(dx, dy, dz));
    }
    return best;
  }

  const STONE = [149, 130, 101], WEATHER = [136, 121, 97], PALE = [183, 162, 125], SOOT = [34, 31, 29], DUST = [137, 122, 98];
  const mix = (c, d, t) => { c[0] = lerp(c[0], d[0], t); c[1] = lerp(c[1], d[1], t); c[2] = lerp(c[2], d[2], t); };
  const shade = (c, f) => { c[0] *= f; c[1] *= f; c[2] *= f; };

  // soot crust: one continuous coat over part of a face, with a soft ragged edge
  function soot(c, p, where) {
    const n = where + (fbm(p, 17, 3, 41) - 0.5) * 0.62 + (fbm(p, 62, 3, 7) - 0.5) * 0.30 + (noise(p.x * 210, p.y * 210, p.z * 210, 5) - 0.5) * 0.10;
    const a = smooth(-0.035, 0.065, n);
    mix(c, [112, 99, 82], smooth(-0.20, 0.06, n) * 0.5);
    if (a > 0) {
      const s = SOOT.slice();
      mix(s, [62, 54, 47], smooth(0.45, 0.74, fbm(p, 30, 3, 91)) * 0.8);
      shade(s, 1 + (noise(p.x * 260, p.y * 260, p.z * 260, 14) - 0.5) * 0.30 + (noise(p.x * 85, p.y * 85, p.z * 85, 15) - 0.5) * 0.30);
      const flake = smooth(0.66, 0.74, fbm(p, 55, 3, 33)) * (1 - smooth(0.05, 0.22, n));
      mix(c, s, a * 0.97 * (1 - flake * 0.7));
    }
    return a * (0.0010 + 0.0022 * noise(p.x * 130, p.y * 130, p.z * 130, 12));
  }

  // loose shards: small angular solids scattered in space, seen where the bed cuts them
  const shardCache = new Map();
  function shard(a, b, c, seed, share) {
    const key = `${a},${b},${c},${seed}`;
    let o = shardCache.get(key);
    if (o === undefined) {
      o = null;
      if (hash(a, b, c, seed + 9) < share) {
        const planes = [];
        const R = 0.34 + 0.34 * hash(a, b, c, seed + 8);
        const spin = hash(a, b, c, seed + 7) * 6.283;
        for (let i = 0; i < 8; i++) {
          const j = [hash(a, b, c, seed + 20 + i) - 0.5, hash(a, b, c, seed + 30 + i) - 0.5, hash(a, b, c, seed + 40 + i) - 0.5];
          const t = i < 6 ? [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][i].map((e, n) => e + j[n] * 0.9) : j;
          const l = Math.hypot(...t) || 1;
          const x = t[0] / l, y = t[1] / l, z = t[2] / l;
          planes.push([x * Math.cos(spin) - z * Math.sin(spin), y, x * Math.sin(spin) + z * Math.cos(spin), R * (0.5 + 0.7 * hash(a, b, c, seed + 50 + i))]);
        }
        o = { x: a + 0.2 + 0.6 * hash(a, b, c, seed), y: b + 0.2 + 0.6 * hash(a, b, c, seed + 1), z: c + 0.2 + 0.6 * hash(a, b, c, seed + 2), planes, id: (a * 73856093) ^ (b * 19349663) ^ (c * 83492791) };
      }
      shardCache.set(key, o);
    }
    return o;
  }
  const found = { in: 0, o: null };
  function lookup(x, y, z, seed, share) { // how far inside the nearest shard
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    found.in = -9; found.o = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const o = shard(xi + i, yi + j, zi + k, seed, share);
      if (!o) continue;
      const dx = x - o.x, dy = y - o.y, dz = z - o.z;
      if (dx * dx + dy * dy + dz * dz > 1) continue;
      let d = 9;
      for (const q of o.planes) d = Math.min(d, q[3] - (dx * q[0] + dy * q[1] + dz * q[2]));
      if (d > found.in) { found.in = d; found.o = o; }
    }
    return found;
  }
  function chips(c, p, size, share, seed) {
    const w = size * 0.10;
    const x = (p.x + (noise(p.x * 60, p.y * 60, p.z * 60, seed + 3) - 0.5) * w) / size;
    const y = (p.y + (noise(p.x * 60, p.y * 60, p.z * 60, seed + 4) - 0.5) * w) / size;
    const z = (p.z + (noise(p.x * 60, p.y * 60, p.z * 60, seed + 5) - 0.5) * w) / size;
    const above = lookup(x, y + 0.0065 / size, z + 0.002 / size, seed, share).in;
    const here = lookup(x, y, z, seed, share);
    const body = smooth(-0.015, 0.02, here.in);
    shade(c, 1 - smooth(-0.04, 0.04, above) * (1 - body) * 0.24);
    if (body <= 0) return 0;
    const o = here.o;
    const kind = hash(o.id, 3, 4, seed);
    const col = (kind < 0.36 ? PALE : kind < 0.72 ? STONE : WEATHER).slice();
    mix(col, DUST, 0.12);
    const tx = x - o.x, ty = y - o.y, tz = z - o.z;
    const ax = hash(o.id, 5, 0, seed) - 0.5, az = hash(o.id, 6, 0, seed) - 0.5;
    shade(col, 0.93 + hash(o.id, 7, 0, seed) * 0.14 + (tx * ax + tz * az) * 0.2);
    shade(col, 1 + (1 - smooth(-0.04, 0.05, above)) * 0.13); // lit upper arris
    if (kind > 0.94) mix(col, [66, 58, 50], 0.6); // a few lie sooted side up
    mix(c, col, body);
    return body * (smooth(-0.02, 0.09, here.in) * size * 0.07 + (tx * ax + tz * az) * size * 0.10);
  }

  const p = V(0, 0, 0), L = V(0, 0, 0);
  for (const c of charts) {
    const tag = c.face.tag, s = c.owner, isBed = s.name === "bed";
    for (let py = c.py; py < c.py + c.ph; py++) for (let px = c.px; px < c.px + c.pw; px++) {
      const u = c.u0 + (px + 0.5 - c.px - PAD) / c.s, v = c.v0 + (py + 0.5 - c.py - PAD) / c.s;
      p.copy(c.origin).addScaledVector(c.u, u).addScaledVector(c.v, v);
      if (!isBed) L.copy(p).applyMatrix4(s.inv);
      const col = STONE.slice();
      let h = 0;
      const soft = fbm(p, 9, 3, 2) - 0.5, soft2 = fbm(p, 24, 2, 19) - 0.5;
      // bedding of the sandstone, faint, in each block's own frame
      const bedq = isBed ? p : L;
      const band = noise(bedq.y * 75 + fbm(bedq, 7, 2, 30) * 3, 0.5, 0.5, 61) - 0.5;

      if (tag === "break") {
        mix(col, PALE, 1);
        shade(col, 1 + band * 0.11);
        h = (fbm(p, 42, 3, 77) - 0.5) * 0.004;
      } else if (tag === "bed" || tag === "base") {
        mix(col, DUST, 1);
        if (tag === "bed") {
          h = (fbm(p, 60, 2, 88) - 0.5) * 0.003;
          h += chips(col, p, 0.030, 0.26, 200);
          const h1 = chips(col, p, 0.074, 0.55, 100);
          if (h1 !== 0) h = h1;
        }
      } else {
        if (tag === "outer" || tag === "border") mix(col, WEATHER, 1);
        if (tag === "top") mix(col, WEATHER, 0.6);
        shade(col, 1 + band * 0.045);
      }

      if (tag === "border") {
        // chiselled margin along the block's own edges; the middle stays plain
        const hx = s.size[0] / 2, hy = s.size[1] / 2, M = 0.040;
        const dx = hx - Math.abs(L.x), dy = hy - Math.abs(L.y);
        const d = Math.min(dx, dy);
        if (d < M) {
          shade(col, 1.05);
          const along = dx < dy ? L.y : L.x, side = dx < dy ? 1 : 2;
          const t = (along + d * (0.25 + 0.5 * noise(along * 18, side, 0.5, 21)) + (noise(L.x * 120, L.y * 120, 0.5, 22) - 0.5) * 0.004) / 0.0135 + (noise(along * 34, side * 3, 0.5, 9) - 0.5) * 2.0;
          const cell = Math.floor(t), f = t - cell;
          const depth = 0.3 + 0.7 * hash(cell, side, 0, 4);
          const ends = smooth(0.001, 0.008, d - hash(cell, side, 1, 4) * 0.006) * smooth(M, M - 0.008, d + hash(cell, side, 2, 4) * 0.008);
          const groove = Math.sin(f * Math.PI * 2);
          shade(col, 1 + groove * 0.24 * depth * ends);
          h += -Math.cos(f * Math.PI * 2) * 0.0018 * depth * ends;
        }
        const step = d - M - (noise(L.x * 90, L.y * 90, 0.5, 8) - 0.5) * 0.003;
        shade(col, 1 - 0.38 * Math.exp(-((step / 0.0036) ** 2)) + 0.20 * Math.exp(-(((step - 0.006) / 0.0035) ** 2)));
        h += smooth(-0.002, 0.005, step) * 0.003;
      }
      if (s.name === "moulding" && (tag === "outer" || tag === "top")) {
        // carved lines: soft light on the arrises, shade tucked in the hollows
        const y = L.y, z = L.z;
        const ridge = (yy, zz) => Math.exp(-(((y - yy) ** 2 + (z - zz) ** 2) / (0.0042 ** 2)));
        shade(col, 1 + 0.30 * (ridge(0.036, 0.084) + ridge(0.065, 0.102) + ridge(0.020, 0.084) + ridge(-0.030, 0.030)));
        shade(col, 1 - 0.32 * (ridge(0.044, 0.091) + ridge(0.010, 0.050)));
      }

      // soot, only on what once faced the street
      if (tag === "outer" || tag === "border" || tag === "top") {
        let where;
        if (s.name === "moulding") {
          // heavy toward the sawn end and tucked under the lip; rain kept the rest
          where = -L.x / 0.34 - 0.04 + (L.y > -0.035 && L.y < 0.018 && L.z > 0.02 ? 0.34 : 0) - (tag === "top" ? 0.16 : 0);
          const arris = Math.exp(-(((L.y - 0.036) / 0.006) ** 2)) + Math.exp(-(((L.y - 0.066) / 0.007) ** 2));
          where -= arris * (L.z > 0.08 ? 0.22 : 0);
        } else {
          const g = s.grime;
          where = (g[0] * L.x / s.size[0] + g[1] * L.y / s.size[1] + g[2] * L.z / s.size[2]) / Math.hypot(...g) + s.off;
        }
        h += soot(col, p, where);
      }

      // plain areas: fine grain and slow unevenness
      const g1 = noise(p.x * 420, p.y * 420, p.z * 420, 55) - 0.5, g2 = hash(px, py, 0, 3) - 0.5;
      shade(col, 1 + soft * (isBed ? 0.09 : 0.17) + soft2 * 0.08 + g1 * 0.11 + g2 * 0.045);
      const grey = smooth(0.5, 0.72, fbm(p, 6, 3, 123));
      if (tag !== "break") mix(col, [138, 132, 118], grey * (isBed ? 0.10 : 0.28));
      h += g1 * 0.0005;

      // shade where pieces meet each other and the ground
      let ao = 1;
      if (tag !== "base") {
        ao *= lerp(0.72, 1, smooth(0, 0.035, p.y));
        if (isBed) ao *= lerp(0.74, 1, smooth(0.0, 0.065, nearBlocks(p, null)));
        else {
          ao *= lerp(0.76, 1, smooth(-0.01, 0.05, p.y - bedHeight(p.x, p.z)));
          ao *= lerp(0.82, 1, smooth(0.0, 0.045, nearBlocks(p, s)));
        }
      }
      shade(col, ao);

      const i = (py * W + px) * 4;
      img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2];
      height[py * W + px] = h * c.s;
    }
    // normal map from the same relief
    for (let py = c.py; py < c.py + c.ph; py++) for (let px = c.px; px < c.px + c.pw; px++) {
      const at = (x, y) => height[Math.min(c.py + c.ph - 1, Math.max(c.py, y)) * W + Math.min(c.px + c.pw - 1, Math.max(c.px, x))];
      const nx = -(at(px + 1, py) - at(px - 1, py)) / 2, ny = (at(px, py + 1) - at(px, py - 1)) / 2;
      const l = Math.hypot(nx, ny, 1), i = (py * W + px) * 4;
      nimg.data[i] = 128 + 127 * nx / l; nimg.data[i + 1] = 128 + 127 * ny / l; nimg.data[i + 2] = 128 + 127 / l;
    }
  }
  ctx.putImageData(img, 0, 0);
  nctx.putImageData(nimg, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(ncanvas);
  normalMap.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0 });
  material.name = "sandstone";

  // ---------- geometry: smooth only within a rounded run or the bed ----------
  const pos = [], nor = [], uv = [];
  const key = (v) => `${Math.round(v.x * 2000)},${Math.round(v.y * 2000)},${Math.round(v.z * 2000)}`;
  const sum = new Map();
  for (const s of all) for (const t of s.tris) if (t.face.group) for (let i = 0; i < 3; i++) {
    const a = t[(i + 1) % 3].clone().sub(t[i]), b = t[(i + 2) % 3].clone().sub(t[i]);
    const k2 = s.name + t.face.group + ":" + key(t[i]);
    if (!sum.has(k2)) sum.set(k2, []);
    sum.get(k2).push({ n: t.n, w: a.angleTo(b) });
  }
  for (const c of charts) for (const t of c.tris) for (const v of t) {
    pos.push(v.x, v.y, v.z);
    let n = t.n;
    if (t.face.group) {
      const limit = Math.cos(THREE.MathUtils.degToRad(t.face.group === 9 ? 48 : 62));
      n = V(0, 0, 0);
      for (const e of sum.get(c.owner.name + t.face.group + ":" + key(v))) if (e.n.dot(t.n) > limit) n.addScaledVector(e.n, e.w);
      n.normalize();
    }
    nor.push(n.x, n.y, n.z);
    const x = c.px + PAD + (v.dot(c.u) - c.u0) * c.s, y = c.py + PAD + (v.dot(c.v) - c.v0) * c.s;
    uv.push(x / W, 1 - y / W);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = "rubble";
  const group = new THREE.Group();
  group.name = "stone_rubble";
  group.add(mesh);
  return group;
}
