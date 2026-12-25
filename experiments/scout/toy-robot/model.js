import * as THREE from "three";

// Tin wind-up robot, 230 mm, found as junk. Units are metres, front is +Z.

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- geometry
// Every triangle carries its own place in a "chart" (flat coords in metres).
// The charts are packed into one atlas, then painted from the 3D position.

function makeBuilder() {
  const tris = [];
  let chartId = 0;
  return {
    tris,
    chart: () => chartId++,
    // p: 3 points, n: 3 normals, c: 3 chart coords. Winding follows the normals.
    tri(mesh, tag, chart, p, n, c) {
      const face = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
      const mean = n[0].clone().add(n[1]).add(n[2]);
      if (face.dot(mean) < 0) {
        p = [p[0], p[2], p[1]]; n = [n[0], n[2], n[1]]; c = [c[0], c[2], c[1]];
      }
      tris.push({ mesh, tag, chart, p, n, c });
    },
  };
}

// Box with chamfered edges; face normals on the flat faces make the edges shade round.
// flatBottom keeps the bottom edges sharp, so it sits square on the floor.
function roundBox(B, mesh, tag, centre, hx, hy, hz, r, { deform, flatBottom } = {}) {
  const h = [hx, hy, hz];
  const verts = new Map();
  const vert = (sx, sy, sz, axis) => {
    const k = `${sx}${sy}${sz}${axis}`;
    if (!verts.has(k)) {
      const s = [sx, sy, sz];
      const q = [0, 1, 2].map((i) => {
        let inset = i === axis ? 0 : r;
        if (flatBottom && i === 1 && sy < 0) inset = 0;
        return s[i] * (h[i] - inset);
      });
      const v = V(q[0], q[1], q[2]);
      if (deform) deform(v);
      verts.set(k, v.add(centre));
    }
    return verts.get(k);
  };
  // face normals, measured after any deform
  const normals = {};
  for (let axis = 0; axis < 3; axis++) {
    for (const s of [-1, 1]) {
      const o = [0, 1, 2].filter((i) => i !== axis);
      const q = [[-1, -1], [1, -1], [1, 1]].map(([a, b]) => {
        const sg = [0, 0, 0];
        sg[axis] = s; sg[o[0]] = a; sg[o[1]] = b;
        return vert(sg[0], sg[1], sg[2], axis);
      });
      const n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
      const out = V(0, 0, 0).setComponent(axis, s);
      if (n.dot(out) < 0) n.negate();
      normals[`${axis}${s}`] = n;
    }
  }
  const charts = {};
  const chartOf = (axis, s) => (charts[`${axis}${s}`] ??= B.chart());
  const flat = (p, axis, s) => {
    const x = p.x - centre.x, y = p.y - centre.y, z = p.z - centre.z;
    if (axis === 2) return [s * x, y];
    if (axis === 0) return [-s * z, y];
    return [x, -s * z];
  };
  // list: [sx,sy,sz,axis]; owner picks the chart the triangle is painted in
  const emit = (list, owner) => {
    const [axis, s] = owner;
    for (let i = 1; i + 1 < list.length; i++) {
      const t = [list[0], list[i], list[i + 1]];
      const p = t.map((a) => vert(...a));
      const n = t.map((a) => normals[`${a[3]}${a[a[3]]}`]);
      B.tri(mesh, tag, chartOf(axis, s), p, n, p.map((q) => flat(q, axis, s)));
    }
  };
  for (const s of [-1, 1]) {
    if (flatBottom && s === -1) {
      // eight-sided sole
      emit([[-1, -1, -1, 0], [-1, -1, -1, 2], [1, -1, -1, 2], [1, -1, -1, 0],
            [1, -1, 1, 0], [1, -1, 1, 2], [-1, -1, 1, 2], [-1, -1, 1, 0]], [1, -1]);
    } else {
      emit([[-1, s, -1, 1], [1, s, -1, 1], [1, s, 1, 1], [-1, s, 1, 1]], [1, s]);
    }
    emit([[s, -1, -1, 0], [s, 1, -1, 0], [s, 1, 1, 0], [s, -1, 1, 0]], [0, s]);
    emit([[-1, -1, s, 2], [1, -1, s, 2], [1, 1, s, 2], [-1, 1, s, 2]], [2, s]);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    // upright edges (x = a, z = b)
    emit([[a, -1, b, 0], [a, 1, b, 0], [a, 1, b, 2], [a, -1, b, 2]], [2, b]);
    // edges along x (y = a, z = b)
    if (!(flatBottom && a === -1)) emit([[-1, a, b, 1], [1, a, b, 1], [1, a, b, 2], [-1, a, b, 2]], [2, b]);
    // edges along z (x = a, y = b)
    if (!(flatBottom && b === -1)) emit([[a, b, -1, 0], [a, b, 1, 0], [a, b, 1, 1], [a, b, -1, 1]], [0, a]);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
    if (flatBottom && b === -1) continue;
    emit([[a, b, c, 0], [a, b, c, 1], [a, b, c, 2]], [2, c]);
  }
}

function frame(dir, hint) {
  const d = dir.clone().normalize();
  const h = hint ?? (Math.abs(d.y) < 0.9 ? V(0, 1, 0) : V(0, 0, 1));
  const a = h.clone().sub(d.clone().multiplyScalar(h.dot(d))).normalize();
  return [a, d.clone().cross(a)];
}

// Round tube or cone through a path. radii per point; caps at either end have no centre point.
function tube(B, mesh, tag, path, radii, sides, { capStart, capEnd, capTag, inward, twist = 0 } = {}) {
  const dirs = path.map((p, i) => {
    const a = i > 0 ? p.clone().sub(path[i - 1]).normalize() : V(0, 0, 0);
    const b = i < path.length - 1 ? path[i + 1].clone().sub(p).normalize() : V(0, 0, 0);
    return a.add(b).normalize();
  });
  let [a, b] = frame(dirs[0]);
  const rings = path.map((p, i) => {
    [a, b] = frame(dirs[i], a);
    return Array.from({ length: sides }, (_, k) => {
      const t = (k / sides) * Math.PI * 2 + twist;
      const radial = a.clone().multiplyScalar(Math.cos(t)).add(b.clone().multiplyScalar(Math.sin(t)));
      return { p: p.clone().add(radial.clone().multiplyScalar(radii[i])), radial };
    });
  });
  const side = B.chart();
  const rmax = Math.max(...radii);
  const step = (Math.PI * 2 * rmax) / sides;
  let len = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const seg = path[i + 1].distanceTo(path[i]);
    const slant = Math.hypot(seg, radii[i + 1] - radii[i]);
    const tilt = (radii[i] - radii[i + 1]) / (seg || 1e-6);
    const axis = path[i + 1].clone().sub(path[i]).normalize();
    for (let k = 0; k < sides; k++) {
      const k1 = (k + 1) % sides;
      const q = [rings[i][k], rings[i][k1], rings[i + 1][k1], rings[i + 1][k]];
      const n = q.map((v) => {
        const m = v.radial.clone().add(axis.clone().multiplyScalar(tilt)).normalize();
        return inward ? m.negate() : m;
      });
      const c = [[k * step, len], [(k + 1) * step, len], [(k + 1) * step, len + slant], [k * step, len + slant]];
      B.tri(mesh, tag, side, [q[0].p, q[1].p, q[2].p], [n[0], n[1], n[2]], [c[0], c[1], c[2]]);
      B.tri(mesh, tag, side, [q[0].p, q[2].p, q[3].p], [n[0], n[2], n[3]], [c[0], c[2], c[3]]);
    }
    len += slant;
  }
  const cap = (i, sign) => {
    const ch = B.chart();
    const n = dirs[i].clone().multiplyScalar(sign);
    const [u, w] = frame(n);
    const flat = (p) => { const r = p.clone().sub(path[i]); return [r.dot(u), r.dot(w)]; };
    const ring = rings[i];
    for (let k = 1; k + 1 < sides; k++) {
      const p = [ring[0].p, ring[k].p, ring[k + 1].p];
      B.tri(mesh, capTag ?? tag, ch, p, [n, n, n], p.map(flat));
    }
  };
  if (capStart) cap(0, -1);
  if (capEnd) cap(path.length - 1, 1);
}

// Flat outline given in (u, w) around an origin.
function plate(B, mesh, tag, origin, u, w, outline, holes) {
  const n = u.clone().cross(w).normalize();
  const at = ([s, t]) => origin.clone().add(u.clone().multiplyScalar(s)).add(w.clone().multiplyScalar(t));
  const contour = outline.map(([s, t]) => new THREE.Vector2(s, t));
  const hs = holes.map((h) => h.map(([s, t]) => new THREE.Vector2(s, t)));
  const faces = THREE.ShapeUtils.triangulateShape(contour, hs);
  const all = [...contour, ...hs.flat()];
  const ch = B.chart();
  for (const f of faces) {
    const c = f.map((i) => [all[i].x, all[i].y]);
    B.tri(mesh, tag, ch, c.map(at), [n, n, n], c);
  }
}

// C-shaped pressed-tin claw: arc opening along d, lying in the (side, d) plane.
function claw(B, mesh, centre, d, side, R, r, half, open) {
  const x = side.clone().sub(d.clone().multiplyScalar(side.dot(d))).normalize();
  const th = d.clone().cross(x).normalize();
  const N = 6;
  const angles = Array.from({ length: N }, (_, i) => open + ((Math.PI * 2 - 2 * open) * i) / (N - 1));
  const radial = (a) => d.clone().multiplyScalar(Math.cos(a)).add(x.clone().multiplyScalar(Math.sin(a)));
  // jaws taper to their tips
  const thick = (i) => (i === 0 || i === N - 1 ? 0.6 : 1);
  const outer = angles.map((a, i) => [a, r + (R - r) * thick(i)]);
  const inner = angles.map((a) => [a, r]);
  const pt = ([a, rr], z) => centre.clone().add(radial(a).multiplyScalar(rr)).add(th.clone().multiplyScalar(z));
  const flat = ([a, rr]) => [rr * Math.sin(a), rr * Math.cos(a)];
  for (const s of [-1, 1]) {
    const ch = B.chart();
    const n = th.clone().multiplyScalar(s);
    for (let i = 0; i + 1 < N; i++) {
      for (const t of [[outer[i], outer[i + 1], inner[i + 1]], [outer[i], inner[i + 1], inner[i]]]) {
        B.tri(mesh, "claw", ch, t.map((q) => pt(q, s * half)), [n, n, n], t.map(flat));
      }
    }
  }
  const strip = (q0, q1, n0, n1, ch, l0, l1) => {
    const p = [pt(q0, -half), pt(q1, -half), pt(q1, half), pt(q0, half)];
    const c = [[l0, -half], [l1, -half], [l1, half], [l0, half]];
    B.tri(mesh, "claw", ch, [p[0], p[1], p[2]], [n0, n1, n1], [c[0], c[1], c[2]]);
    B.tri(mesh, "claw", ch, [p[0], p[2], p[3]], [n0, n1, n0], [c[0], c[2], c[3]]);
  };
  const co = B.chart(), ci = B.chart();
  for (let i = 0; i + 1 < N; i++) {
    const step = (angles[1] - angles[0]) * R;
    strip(outer[i], outer[i + 1], radial(angles[i]), radial(angles[i + 1]), co, i * step, (i + 1) * step);
    strip(inner[i], inner[i + 1], radial(angles[i]).negate(), radial(angles[i + 1]).negate(), ci, i * step, (i + 1) * step);
  }
  for (const i of [0, N - 1]) {
    const a = angles[i];
    const tangent = d.clone().multiplyScalar(-Math.sin(a)).add(x.clone().multiplyScalar(Math.cos(a)));
    if (i === 0) tangent.negate();
    strip(inner[i], outer[i], tangent, tangent, B.chart(), 0, R - r);
  }
}

// ---------------------------------------------------------------- the robot

const BODY = { c: V(0, 0.100, 0), hx: 0.040, hy: 0.050, hz: 0.030, r: 0.0065 };
const HEAD = { c: V(0, 0.196, 0), hx: 0.033, hy: 0.034, hz: 0.028, r: 0.0058 };
const EYE_Y = 0.206, EYE_X = 0.0148;

function build() {
  const B = makeBuilder();

  for (const s of [-1, 1]) {
    // heavy block feet with the toe sloped down
    roundBox(B, "body", "foot", V(s * 0.029, 0.016, 0.005), 0.0235, 0.016, 0.039, 0.0055, {
      flatBottom: true,
      deform: (v) => { if (v.y > 0 && v.z > 0) v.y -= 0.0075 * Math.min(1, v.z / 0.034); },
    });
    // square leg posts
    const leg = [V(s * 0.022, 0.024, -0.002), V(s * 0.022, 0.053, -0.002)];
    tube(B, "body", "leg", leg, [0.0125, 0.0125], 4, { twist: Math.PI / 4 });
  }
  // the post normals come out rounded; make them flat
  for (const t of B.tris) if (t.tag === "leg") {
    const n = t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0])).normalize();
    t.n = [n, n, n];
  }

  roundBox(B, "body", "body", BODY.c, BODY.hx, BODY.hy, BODY.hz, BODY.r);
  tube(B, "body", "neck", [V(0, 0.149, 0), V(0, 0.163, 0)], [0.0125, 0.0125], 8);
  roundBox(B, "head", "head", HEAD.c, HEAD.hx, HEAD.hy, HEAD.hz, HEAD.r);

  // eyes: one glass, one gone
  const z0 = HEAD.hz;
  for (const s of [-1, 1]) {
    const c = V(s * EYE_X, EYE_Y, z0);
    const at = (dz) => c.clone().add(V(0, 0, dz));
    tube(B, "head", "bezel", [at(0), at(0.0046)], [0.0118, 0.0092], 12);
    if (s === 1) {
      // lens dome
      const ch = B.chart();
      const rim = Array.from({ length: 12 }, (_, k) => {
        const [a, b] = frame(V(0, 0, 1));
        const t = (k / 12) * Math.PI * 2;
        return a.multiplyScalar(Math.cos(t)).add(b.multiplyScalar(Math.sin(t)));
      });
      const tip = at(0.0075);
      for (let k = 0; k < 12; k++) {
        const e = [rim[k], rim[(k + 1) % 12]];
        const p = e.map((q) => at(0.0046).add(q.clone().multiplyScalar(0.0092)));
        const n = e.map((q) => q.clone().multiplyScalar(0.55).add(V(0, 0, 0.83)).normalize());
        const flat = (q) => [q.x - c.x, q.y - c.y];
        B.tri("head", "lens", ch, [p[0], p[1], tip], [n[0], n[1], V(0, 0, 1)], [p[0], p[1], tip].map(flat));
      }
    } else {
      // empty socket: short wall and a dim floor
      tube(B, "head", "recess", [at(0.0046), at(0.0007)], [0.0092, 0.0072], 12, { inward: true, capEnd: false });
      const [a, b] = frame(V(0, 0, -1));
      const ring = Array.from({ length: 12 }, (_, k) => {
        const t = (k / 12) * Math.PI * 2;
        return at(0.0007).add(a.clone().multiplyScalar(Math.cos(t) * 0.0072)).add(b.clone().multiplyScalar(Math.sin(t) * 0.0072));
      });
      const ch = B.chart(), n = V(0, 0, 1);
      for (let k = 1; k < 11; k++) {
        const p = [ring[0], ring[k], ring[k + 1]];
        B.tri("head", "hole", ch, p, [n, n, n], p.map((q) => [q.x - c.x, q.y - c.y]));
      }
    }
  }

  // good arm: down and forward
  const sy = 0.132;
  tube(B, "body", "shoulder", [V(-0.040, sy, 0), V(-0.055, sy, 0)], [0.012, 0.012], 10, { capEnd: true });
  const arm = (mesh, pts, side, loose) => {
    tube(B, mesh, "arm", pts, [0.0072, loose ? 0.0072 : 0.0084, 0.0072], 6, { capStart: loose, capTag: "armtop" });
    const d = pts[2].clone().sub(pts[1]).normalize();
    const w0 = pts[2].clone().addScaledVector(d, -0.002), w1 = pts[2].clone().addScaledVector(d, 0.0075);
    tube(B, mesh, "wrist", [w0, w1], [0.0095, 0.0095], 6, { capStart: true, capEnd: true });
    claw(B, mesh, pts[2].clone().addScaledVector(d, 0.0165), d, side, 0.0122, 0.0064, 0.0036, 0.66);
  };
  arm("arm_right", [V(-0.048, sy - 0.004, 0), V(-0.0535, 0.106, 0.002), V(-0.0535, 0.099, 0.027)], V(1, 0, 0), false);

  // loose arm: dropped from its socket, hanging on a bent pin
  tube(B, "body", "socket", [V(0.040, sy, 0), V(0.0455, sy, 0)], [0.012, 0.012], 10, { capEnd: true });
  tube(B, "arm_left", "pin", [V(0.0448, sy - 0.001, 0), V(0.0535, 0.1155, 0)], [0.0023, 0.0023], 3);
  arm("arm_left", [V(0.0528, 0.119, 0), V(0.0575, 0.0905, 0.001), V(0.0568, 0.073, 0.009)], V(1, 0, -0.7), true);

  // wind-up key, left a little turned
  const ky = 0.072, kz = -0.017;
  tube(B, "key", "stem", [V(0.0398, ky, kz), V(0.0562, ky, kz)], [0.003, 0.003], 4);
  const u = V(1, 0, 0), w = V(0, Math.cos(0.38), Math.sin(0.38));
  const loop = (cy) => Array.from({ length: 5 }, (_, k) => {
    const a = (k / 5) * Math.PI * 2 + (cy > 0 ? Math.PI / 2 : -Math.PI / 2);
    return [0.0084 + 0.0043 * Math.cos(a), cy + 0.0047 * Math.sin(a)];
  });
  plate(B, "key", "key", V(0.0552, ky, kz), u, w, [
    [0, -0.0042], [0.0025, -0.0145], [0.0085, -0.0182], [0.0145, -0.0148], [0.0158, -0.0072], [0.0115, 0],
    [0.0158, 0.0072], [0.0145, 0.0148], [0.0085, 0.0182], [0.0025, 0.0145], [0, 0.0042],
  ], [loop(0.0095), loop(-0.0095)]);

  return B;
}

// ---------------------------------------------------------------- atlas

function pack(tris, size, pad) {
  const charts = new Map();
  for (const t of tris) {
    let c = charts.get(t.chart);
    if (!c) charts.set(t.chart, (c = { id: t.chart, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, k: 1, tris: [] }));
    c.tris.push(t);
    if (t.tag === "foot" && t.n.every((n) => n.y < -0.9)) c.k = 0.4;
    for (const [x, y] of t.c) {
      c.x0 = Math.min(c.x0, x); c.y0 = Math.min(c.y0, y);
      c.x1 = Math.max(c.x1, x); c.y1 = Math.max(c.y1, y);
    }
  }
  const list = [...charts.values()].sort((a, b) => (b.y1 - b.y0) * b.k - (a.y1 - a.y0) * a.k);
  const tryScale = (s) => {
    // skyline packing
    const sky = new Int32Array(size);
    for (const c of list) {
      const w = Math.ceil((c.x1 - c.x0) * s * c.k) + pad * 2;
      const h = Math.ceil((c.y1 - c.y0) * s * c.k) + pad * 2;
      let bx = -1, by = 1e9;
      for (let x = 0; x + w <= size; x += 2) {
        let y = 0;
        for (let i = x; i < x + w; i++) if (sky[i] > y) y = sky[i];
        if (y < by) { by = y; bx = x; }
      }
      if (bx < 0 || by + h > size) return false;
      sky.fill(by + h, bx, bx + w);
      c.px = bx + pad; c.py = by + pad; c.s = s * c.k;
    }
    return true;
  };
  let lo = 500, hi = 9000;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (tryScale(mid)) lo = mid; else hi = mid;
  }
  tryScale(lo);
  for (const c of list) for (const t of c.tris) {
    t.px = t.c.map(([x, y]) => [c.px + (x - c.x0) * c.s, c.py + (c.y1 - y) * c.s]);
  }
}

// ---------------------------------------------------------------- paint

const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;
const fade = (t) => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// about -1..1, f = features per metre
const fbm = (p, f, seed = 0) =>
  (noise(p.x * f + seed, p.y * f, p.z * f) * 0.57 +
   noise(p.x * f * 2.3, p.y * f * 2.3 + seed, p.z * f * 2.3) * 0.29 +
   noise(p.x * f * 5.1, p.y * f * 5.1, p.z * f * 5.1 + seed) * 0.14) * 2 - 1;
const smooth = (a, b, x) => fade(Math.min(1, Math.max(0, (x - a) / (b - a))));
const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const BLUE = rgb(0x576771), BLUE_PALE = rgb(0x69767c);
const RED = rgb(0x743d36), RED_PALE = rgb(0x7e4c45);
const TIN = rgb(0x807f77), TIN_DARK = rgb(0x605f59);
const RUST = rgb(0x6d4a35), RUST_DARK = rgb(0x523729), RUST_PALE = rgb(0x80614a);
const DIRT = rgb(0x514940), DUST = rgb(0xa6a59e), DIM = rgb(0x35322e);
const WORN = rgb(0x77766e);
const CREAM = rgb(0xb3ac97), INK = rgb(0x3a3833);

// printed panel, drawn once, laid on the chest at its true proportions
const PANEL = { w: 0.060, h: 0.058, y: 0.108 };
function drawPanel() {
  const k = 8000; // px per metre
  const cv = document.createElement("canvas");
  cv.width = Math.round(PANEL.w * k); cv.height = Math.round(PANEL.h * k);
  const g = cv.getContext("2d");
  const W = cv.width, H = cv.height, mm = k / 1000;
  const css = (c) => `rgb(${c.map(Math.round).join(",")})`;
  const box = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  box(0, 0, W, H, 5 * mm); g.fillStyle = css(RED); g.fill();
  // pressed rim: lit above, shaded below
  const rim = (inset, colour, dy) => {
    g.save(); box(0, 0, W, H, 5 * mm); g.clip();
    g.strokeStyle = colour; g.lineWidth = 1.1 * mm;
    box(inset, inset + dy, W - inset * 2, H - inset * 2, 4.4 * mm); g.stroke(); g.restore();
  };
  rim(0.7 * mm, "rgba(40,26,22,0.55)", 0.5 * mm);
  rim(0.7 * mm, "rgba(214,180,165,0.30)", -0.35 * mm);
  g.strokeStyle = css(CREAM); g.lineWidth = 0.6 * mm;
  box(2.8 * mm, 2.8 * mm, W - 5.6 * mm, H - 5.6 * mm, 3 * mm); g.stroke();
  // big gauge
  const cx = W / 2, cy = 27 * mm, R = 20 * mm;
  g.beginPath(); g.arc(cx, cy, R, Math.PI, 0); g.lineTo(cx + R, cy + 3 * mm); g.lineTo(cx - R, cy + 3 * mm); g.closePath();
  g.fillStyle = css(CREAM); g.fill();
  g.strokeStyle = css(INK); g.lineWidth = 1.1 * mm; g.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (Math.PI * (i + 0.5)) / 11, r0 = i % 5 === 0 ? 13 * mm : 15.2 * mm;
    g.lineWidth = (i % 5 === 0 ? 1.1 : 0.7) * mm;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * 17.8 * mm, cy + Math.sin(a) * 17.8 * mm); g.stroke();
  }
  g.strokeStyle = "rgb(122,62,50)"; g.lineWidth = 1.2 * mm; g.lineCap = "round";
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - 9.5 * mm, cy - 11 * mm); g.stroke();
  g.fillStyle = css(INK); g.beginPath(); g.arc(cx, cy, 2.4 * mm, 0, 7); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `bold ${5 * mm}px Arial, sans-serif`;
  g.fillStyle = css(CREAM); g.fillText("POWER", cx, 35 * mm);
  // two small dials
  for (const [x, a, word] of [[14 * mm, -2.3, "WALK"], [W - 14 * mm, -0.5, "STOP"]]) {
    const y = 43.5 * mm;
    g.beginPath(); g.arc(x, y, 5.6 * mm, 0, 7); g.fillStyle = css(CREAM); g.fill();
    g.strokeStyle = css(INK); g.lineWidth = 1 * mm; g.stroke();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 4 * mm, y + Math.sin(a) * 4 * mm); g.stroke();
    g.fillStyle = css(CREAM); g.font = `bold ${3.4 * mm}px Arial, sans-serif`;
    g.fillText(word, x, 52.5 * mm);
  }
  // little vent bars between them
  g.fillStyle = css(INK);
  for (let i = 0; i < 3; i++) { box(cx - 5 * mm, (40.5 + i * 3) * mm, 10 * mm, 1.3 * mm, 0.6 * mm); g.fill(); }
  return { W, H, data: g.getImageData(0, 0, W, H).data };
}

function paintTexture(tris, size) {
  const panel = drawPanel();
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d");
  const img = g.createImageData(size, size);
  const best = new Float32Array(size * size).fill(1e9);

  const corners = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    corners.push(V(x * (HEAD.hx - 0.002), y * (HEAD.hy - 0.002), z * (HEAD.hz - 0.002)).add(HEAD.c));
  }

  function shade(tag, p, n, px, py) {
    const mottle = fbm(p, 55, 3);
    const grain = noise(px / 1.8, py / 1.8, 7) - 0.5;
    const ragged = fbm(p, 190, 11), fine = fbm(p, 650, 23);
    let c, painted = true;

    if (tag === "foot") c = RED;
    else if (["bezel", "claw", "wrist", "pin", "stem", "key", "socket"].includes(tag)) { c = TIN; painted = false; }
    else if (tag === "neck" || tag === "leg") c = mix(TIN_DARK, TIN, 0.25);
    else c = BLUE;

    // sun fade: palest on top and on the front-right
    const sun = smooth(0.1, 0.95, n.y) * 0.75 + smooth(0.3, 1, n.x * 0.6 + n.z * 0.6) * 0.2 + Math.max(0, mottle) * 0.18;
    if (c === BLUE) c = mix(BLUE, BLUE_PALE, Math.min(1, sun));
    if (c === RED) c = mix(RED, RED_PALE, Math.min(1, sun));
    let grime = 0;

    // ---- chest print
    if (tag === "body" && n.z > 0.7) {
      const u = (p.x + PANEL.w / 2) / PANEL.w, v = (PANEL.y + PANEL.h / 2 - p.y) / PANEL.h;
      if (u > -0.05 && u < 1.05 && v > -0.05 && v < 1.05) {
        if (u >= 0 && u < 1 && v >= 0 && v < 1) {
          const i = (Math.floor(v * panel.H) * panel.W + Math.floor(u * panel.W)) * 4;
          const a = panel.data[i + 3] / 255;
          let q = [panel.data[i], panel.data[i + 1], panel.data[i + 2]];
          q = mix(q, RED_PALE, 0.10 + Math.max(0, mottle) * 0.22); // faded ink
          c = mix(c, q, a);
        }
        const dx = Math.max(Math.abs(p.x) - PANEL.w / 2, 0), dy = Math.max(Math.abs(p.y - PANEL.y) - PANEL.h / 2, 0);
        const out = Math.hypot(dx, dy);
        if (out > 0) grime = Math.max(grime, (1 - smooth(0, 0.0022, out)) * 0.45);
      }
    }

    // ---- mouth slot
    if (tag === "head" && n.z > 0.7) {
      const mx = Math.max(Math.abs(p.x) - 0.0145, 0), my = p.y - 0.1795;
      const d = Math.hypot(mx, my) - 0.0042;
      if (d < 0.0019) {
        const lip = my > 0 ? mix(TIN_DARK, DIM, 0.3) : mix(TIN, BLUE_PALE, 0.2);
        c = mix(c, lip, 1 - smooth(0.0007, 0.0019, d));
        const bar = Math.abs(((p.x + 0.0145) % 0.00725) - 0.003625) > 0.0029;
        const inner = mix(mix(DIM, TIN_DARK, smooth(0.003, -0.004, my)), TIN_DARK, bar ? 0.75 : 0);
        c = mix(c, inner, 1 - smooth(-0.0005, 0.0003, d));
      }
    }

    // ---- tin seams and tabs
    const seam = (dist, k = 1) => {
      if (Math.abs(dist) < 0.0016) {
        const dark = (1 - smooth(0.0003, 0.0009, Math.abs(dist - 0.0004))) * 0.55 * k;
        const lit = (1 - smooth(0.0002, 0.0008, Math.abs(dist + 0.0006))) * 0.30 * k;
        c = mix(c, DIM, dark);
        c = mix(c, [200, 203, 200], lit);
      }
    };
    if (tag === "body") {
      seam(p.y - 0.0665);
      if (Math.abs(n.x) > 0.7) seam(p.z, 0.8);
      if (n.z < -0.7) {
        // back plate, held by bent tabs
        const bx = Math.abs(p.x) - 0.027, by = Math.abs(p.y - 0.110) - 0.028;
        if (bx < 0.002 && by < 0.002) seam(Math.max(bx, by), 0.8);
        for (const [tx, ty] of [[0, 0.1385], [-0.016, 0.0815], [0.016, 0.0815]]) {
          const ex = Math.abs(p.x - tx) / 0.0045, ey = Math.abs(p.y - ty) / 0.0018;
          if (ex < 1 && ey < 1) c = mix(c, p.y > ty ? TIN : TIN_DARK, 0.8 * (1 - smooth(0.7, 1, Math.max(ex, ey))));
        }
      }
    }
    if (tag === "head" && Math.abs(n.x) > 0.7) {
      seam(p.z, 0.8);
      // screw boss printed where an ear would sit
      const d = Math.hypot(p.z, p.y - 0.196);
      if (d < 0.0095) {
        c = mix(c, p.y > 0.196 ? mix(TIN, BLUE_PALE, 0.4) : TIN_DARK, 1 - smooth(0.0082, 0.0095, d));
        c = mix(c, TIN, 1 - smooth(0.0056, 0.0068, d));
        if (Math.abs(p.y - 0.196 - p.z * 0.6) < 0.0008 && d < 0.0048) c = mix(c, DIM, 0.6);
      }
    }
    if (tag === "foot") {
      seam(p.y - 0.0135, 0.6);
    }
    if (tag === "arm") {
      // pressed ridges round the tube
      const t = (p.x > 0 ? p.y : p.y - p.z) / 0.0075;
      const f = t - Math.floor(t);
      c = mix(c, DIM, (1 - smooth(0.05, 0.2, Math.abs(f - 0.5))) * 0.32);
      c = mix(c, [190, 195, 195], (1 - smooth(0.05, 0.18, Math.abs(f - 0.72))) * 0.14);
    }
    if (tag === "shoulder" || tag === "socket") {
      const d = Math.hypot(p.y - 0.132, p.z);
      if (Math.abs(n.x) > 0.7) {
        c = mix(c, DIM, (1 - smooth(0.0004, 0.0011, Math.abs(d - 0.0075))) * 0.45);
        if (tag === "socket") c = mix(c, DIM, 1 - smooth(0.0046, 0.0060, d));
        else c = mix(c, TIN_DARK, 1 - smooth(0.0024, 0.0034, d));
      }
    }

    // ---- glass eye and empty socket
    if (tag === "lens") {
      const dx = p.x - EYE_X, dy = p.y - EYE_Y, d = Math.hypot(dx, dy);
      c = mix(rgb(0xb3a070), rgb(0x877857), smooth(0.003, 0.0092, d));
      c = mix(c, rgb(0x514a38), 1 - smooth(0.0028, 0.0042, d));
      c = mix(c, rgb(0xd2cbb4), (1 - smooth(0.0008, 0.0030, Math.hypot(dx + 0.0028, dy - 0.0034))) * 0.85);
      painted = false;
    }
    if (tag === "recess" || tag === "hole") {
      const dy = p.y - EYE_Y;
      c = mix(DIM, TIN_DARK, smooth(0.004, -0.008, dy) * 0.8);
      if (tag === "hole") {
        // the bulb holder left behind
        const d = Math.hypot(p.x + EYE_X, dy);
        c = mix(c, mix(DIM, DUST, 0.28), (1 - smooth(0.0006, 0.0014, Math.abs(d - 0.0030))));
      }
      c = mix(c, DUST, smooth(0.001, -0.009, dy) * 0.18);
      painted = false;
    }
    if (tag === "armtop") c = mix(DIM, TIN_DARK, 0.35);

    // ---- paint rubbed to tin at the head's corners
    if (tag === "head" || tag === "bezel") {
      let d = 1e9;
      for (const q of corners) d = Math.min(d, p.distanceTo(q));
      d += ragged * 0.0058 + fine * 0.0022 + fbm(p, 110, 9) * 0.0024;
      if (tag === "head") {
        const halo = 1 - smooth(0.0115, 0.0150, d);
        c = mix(c, mix(BLUE_PALE, WORN, 0.4), halo * 0.55);
        const bare = 1 - smooth(0.0088, 0.0118, d);
        c = mix(c, mix(WORN, TIN_DARK, smooth(-0.2, 0.8, fbm(p, 300, 5)) * 0.55), bare);
      }
    }

    // ---- rust: one ragged band at the lower body seam, one round the feet
    let rust = 0, stain = 0, depth = 0;
    const around = fbm(V(p.x, 0, p.z), 120, 31);
    if (tag === "body" || tag === "leg") {
      const top = 0.0665 + 0.0035 + around * 0.0055 + ragged * 0.0045 + fine * 0.0018;
      // short runs down from the seam
      const run = Math.max(0, noise(p.x * 260 + 5, 3, p.z * 260) - 0.55) * 2.2;
      const low = 0.0612 - run * 0.009 + ragged * 0.004 + fine * 0.002;
      const solid = 1 - smooth(top - 0.0022, top + 0.0012, p.y);
      const below = smooth(low - 0.004, low + 0.003, p.y);
      // thinner under the runs, gathered again at the bottom edge
      const foot = 1 - smooth(0.0535, 0.058, p.y + ragged * 0.004 + around * 0.002);
      rust = solid * Math.max(below, foot, 0.38 + fine * 0.3);
      stain = 1 - smooth(top, top + 0.0075, p.y);
      depth = 1 - smooth(0.056, 0.066, p.y);
      if (tag === "leg") { rust *= 0.55; stain *= 0.5; }
    }
    if (tag === "foot") {
      const top = 0.0092 + around * 0.0048 + ragged * 0.0042 + fine * 0.0018;
      rust = 1 - smooth(top - 0.0022, top + 0.0012, p.y);
      stain = 1 - smooth(top, top + 0.007, p.y);
      depth = 1 - smooth(0.001, 0.008, p.y);
    }
    if (stain > 0) c = mix(c, mix(RUST_PALE, DIRT, 0.35), stain * (0.34 + fine * 0.14));
    if (rust > 0) {
      let r = mix(RUST, RUST_PALE, smooth(0.0, 0.7, fbm(p, 240, 41)));
      r = mix(r, RUST_DARK, Math.max(smooth(0.05, 0.6, fbm(p, 330, 43)) * 0.75, depth * 0.45));
      if (fine > 0.28) r = mix(r, RUST_DARK, 0.5);
      r = r.map((v) => v * (1 + (noise(px / 1.4, py / 1.4, 19) - 0.5) * 0.14));
      c = mix(c, r, Math.min(1, rust) * 0.96);
    }

    // ---- dirt where parts meet
    if (tag === "body") grime = Math.max(grime, smooth(0.143, 0.150, p.y) * 0.25);
    if (tag === "neck" || tag === "leg") grime = Math.max(grime, 0.3);
    if (tag === "head" && n.y < -0.5) grime = Math.max(grime, 0.3);
    if (tag === "head" && n.z > 0.7) {
      const d = Math.hypot(Math.abs(p.x) - EYE_X, p.y - EYE_Y);
      grime = Math.max(grime, (1 - smooth(0.0118, 0.0155, d)) * 0.42);
    }
    if (tag === "foot" && n.y > 0.7) {
      const d = Math.hypot(Math.max(Math.abs(Math.abs(p.x) - 0.022) - 0.009, 0), Math.max(Math.abs(p.z + 0.002) - 0.009, 0));
      grime = Math.max(grime, (1 - smooth(0, 0.007, d)) * 0.6);
    }
    if (tag === "body" && Math.abs(n.x) > 0.7) {
      const d = Math.hypot(p.y - 0.132, p.z);
      grime = Math.max(grime, (1 - smooth(0.012, 0.018, d)) * 0.4);
      if (p.x > 0) grime = Math.max(grime, (1 - smooth(0.003, 0.009, Math.hypot(p.y - 0.072, p.z + 0.017))) * 0.6);
    }
    if (!painted) {
      grime = Math.max(grime, smooth(0.0, 0.7, fbm(p, 130, 61)) * 0.35);
      if (tag === "claw" || tag === "key" || tag === "stem") c = mix(c, DIRT, 0.12 - n.y * 0.08);
    }
    if (grime > 0) c = mix(c, DIRT, grime * (0.85 + ragged * 0.3));

    // ---- thin even dust, a little more at the back
    let dust = smooth(0.35, 1, n.y) * 0.16 + smooth(0.2, 1, -n.z) * 0.07;
    if (rust > 0) dust *= 1 - rust * 0.6;
    if (tag === "foot") dust *= 0.55;
    c = mix(c, DUST, dust);

    const k = 1 + mottle * 0.055 + fbm(p, 120, 71) * 0.025 + grain * 0.075;
    return [c[0] * k, c[1] * k, c[2] * k];
  }

  const P = V(0, 0, 0), N = V(0, 0, 0);
  const pad = 3;
  for (const t of tris) {
    const [a, b, c] = t.px;
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-6) continue;
    // height of each corner above its opposite side, to turn weights into pixels
    const hA = Math.abs(den) / Math.hypot(b[0] - c[0], b[1] - c[1]);
    const hB = Math.abs(den) / Math.hypot(c[0] - a[0], c[1] - a[1]);
    const hC = Math.abs(den) / Math.hypot(a[0] - b[0], a[1] - b[1]);
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - pad));
    const x1 = Math.min(size - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + pad));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - pad));
    const y1 = Math.min(size - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + pad));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const qx = x + 0.5, qy = y + 0.5;
      let wa = ((b[1] - c[1]) * (qx - c[0]) + (c[0] - b[0]) * (qy - c[1])) / den;
      let wb = ((c[1] - a[1]) * (qx - c[0]) + (a[0] - c[0]) * (qy - c[1])) / den;
      let wc = 1 - wa - wb;
      const out = Math.max(0, -wa * hA, -wb * hB, -wc * hC);
      const i = y * size + x;
      if (out > pad || out >= best[i]) continue;
      best[i] = out;
      if (out > 0) {
        wa = Math.max(0, wa); wb = Math.max(0, wb); wc = Math.max(0, wc);
        const s = wa + wb + wc; wa /= s; wb /= s; wc /= s;
      }
      P.set(0, 0, 0).addScaledVector(t.p[0], wa).addScaledVector(t.p[1], wb).addScaledVector(t.p[2], wc);
      N.set(0, 0, 0).addScaledVector(t.n[0], wa).addScaledVector(t.n[1], wb).addScaledVector(t.n[2], wc).normalize();
      const col = shade(t.tag, P, N, x, y);
      img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255;
    }
  }
  for (let i = 0; i < size * size; i++) if (!img.data[i * 4 + 3]) {
    img.data.set([...BLUE, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const size = 1024;
  const B = build();
  pack(B.tris, size, 3);
  const map = paintTexture(B.tris, size);
  // double sided for the stamped-tin key handle
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "toy robot";
  for (const name of ["body", "head", "arm_left", "arm_right", "key"]) {
    const list = B.tris.filter((t) => t.mesh === name);
    const pos = [], nor = [], uv = [];
    for (const t of list) for (let i = 0; i < 3; i++) {
      pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
      nor.push(t.n[i].x, t.n[i].y, t.n[i].z);
      uv.push(t.px[i][0] / size, 1 - t.px[i][1] / size);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
