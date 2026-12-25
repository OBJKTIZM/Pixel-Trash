import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// A petrol push mower left in an overgrown yard. Front faces +Z, chute on -X,
// the front -X wheel is gone, and the upper handle is bent at its lower joint.
// Everything is built in "mower space" (wheel bottoms at y = 0), painted from
// those positions into one atlas, then tipped onto its bad corner and turned.

const SIZE = 1024;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- noise
function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(p, f) {
  const x = p.x * f + 31.7, y = p.y * f + 11.3, z = p.z * f + 57.1;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
  const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
  const w = (z - zi) ** 2 * (3 - 2 * (z - zi));
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
    w);
}
const fbm = (p, f) => noise(p, f) * 0.55 + noise(p, f * 2.1) * 0.3 + noise(p, f * 4.4) * 0.15;

// ---------------------------------------------------------------- paint
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const RED = hex(0x60342f), STEEL = hex(0x6b6964), CAST = hex(0x3e3d39), COVER = hex(0x353532),
  RUBBER = hex(0x2b2a28), HUB = hex(0x484743), DIM = hex(0x1d1b18), RUST = hex(0x564231), RUST2 = hex(0x604835),
  SOIL = hex(0x564c41), STRAW = hex(0x776c5a);

// fine grain plus slow unevenness, for every plain surface
function aged(base, p, amp = 1) {
  const k = 1 + amp * ((noise(p, 380) - 0.5) * 0.1 + (fbm(p, 11) - 0.5) * 0.17);
  return [base[0] * k, base[1] * k, base[2] * k];
}
function rustOver(c, p, cover) { // one dull brown film, only faintly uneven
  if (cover <= 0) return c;
  let r = mix(RUST, RUST2, smooth(0.35, 0.7, fbm(p, 30)));
  const k = 1 + (noise(p, 300) - 0.5) * 0.09;
  r = [r[0] * k, r[1] * k, r[2] * k];
  return mix(c, r, clamp(cover));
}
function crustOver(c, p, cover) { // soft grey-brown dry grass, fine crumb
  if (cover <= 0) return c;
  let g = mix(SOIL, STRAW, smooth(0.3, 0.72, fbm(p, 32)));
  const k = 1 + (noise(p, 260) - 0.5) * 0.16 + (noise(p, 520) - 0.5) * 0.08;
  g = [g[0] * k, g[1] * k, g[2] * k];
  return mix(c, g, clamp(cover));
}

// ---------------------------------------------------------------- atlas
const chart = (x, y, w, h) => (s, t) => [(x + clamp(s) * w) / SIZE, 1 - (y + clamp(t) * h) / SIZE];
const C = {
  skirt: chart(4, 4, 1016, 172), top: chart(4, 190, 420, 420), under: chart(440, 190, 196, 196),
  wheel: chart(652, 190, 200, 200), domeTop: chart(866, 190, 150, 150), dim: chart(870, 350, 60, 40),
  domeSide: chart(440, 404, 576, 108), starter: chart(440, 524, 104, 104), starterSide: chart(556, 524, 300, 40),
  crank: chart(556, 574, 440, 40), tread: chart(4, 626, 760, 52), cap: chart(866, 524, 90, 40),
  fins: chart(4, 692, 200, 150), tank: chart(216, 692, 240, 150), muffler: chart(468, 692, 120, 70),
  black: chart(600, 692, 100, 70), chute: chart(712, 692, 304, 150), bracket: chart(468, 776, 100, 60),
  axle: chart(600, 776, 90, 40),
  upper: chart(4, 858, 1016, 34), lower: chart(4, 904, 500, 34), brace: chart(520, 904, 220, 30),
  knob: chart(760, 904, 80, 40), bail: chart(4, 950, 600, 24), cable: chart(4, 986, 600, 20),
  chuteIn: chart(630, 950, 200, 64),
};

export default function make() {
  const parts = new Map();
  const part = (name, crease = 40) => {
    if (!parts.has(name)) parts.set(name, { name, crease, tris: [] });
    return parts.get(name);
  };
  // v: {p, uv, n?, q?}  (q = paint position, when the mesh is a copy of another)
  const tri = (pt, shade, a, b, c) => pt.tris.push({ v: [a, b, c], shade });
  const quad = (pt, shade, a, b, c, d) => { tri(pt, shade, a, b, c); tri(pt, shade, a, c, d); };
  const vert = (p, uv) => ({ p, uv });

  // flat quad with its own planar mapping into a chart
  function face(pt, shade, ch, pts, range = [0, 1, 0, 1]) {
    const st = [[0, 1], [1, 1], [1, 0], [0, 0]];
    const v = pts.map((p, i) => vert(p, ch(
      range[0] + st[i][0] * (range[1] - range[0]), range[2] + st[i][1] * (range[3] - range[2]))));
    if (v.length === 4) quad(pt, shade, ...v); else tri(pt, shade, ...v);
  }
  // box from 8 corners; skip names faces left out
  function box(pt, shade, ch, x0, x1, y0, y1, z0, z1, skip = "") {
    const P = (i, j, k) => V(i ? x1 : x0, j ? y1 : y0, k ? z1 : z0);
    const F = {
      f: [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], b: [P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0)],
      r: [P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1)], l: [P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0)],
      t: [P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0)], u: [P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)],
    };
    for (const k in F) if (!skip.includes(k)) face(pt, shade, ch, F[k]);
  }
  // ring in plan, counter-clockwise seen from above
  const ring = (n, cx, cz, y, rx, rz = rx, a0 = 0) => Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * Math.PI * 2;
    return V(cx + Math.cos(a) * rx, y, cz - Math.sin(a) * rz);
  });
  function band(pt, shade, ch, lo, hi, t0, t1) {
    const n = lo.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, s0 = i / n, s1 = (i + 1) / n;
      quad(pt, shade, vert(lo[i], ch(s0, t0)), vert(lo[j], ch(s1, t0)), vert(hi[j], ch(s1, t1)), vert(hi[i], ch(s0, t1)));
    }
  }
  function cap(pt, shade, ch, pts, span, up = true) {
    const c = pts.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(pts.length);
    const uv = (p) => ch(0.5 + (p.x - c.x) / span, 0.5 + (p.z - c.z) / span);
    const idx = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p.x, -p.z)), []);
    for (const [a, b, d] of idx) {
      let v = [pts[a], pts[b], pts[d]];
      const ny = new THREE.Triangle(...v).getNormal(V(0, 0, 0)).y;
      if ((ny > 0) !== up) v = [v[0], v[2], v[1]];
      tri(pt, shade, ...v.map((p) => vert(p, uv(p))));
    }
  }

  // tube along a path, smooth round normals. radii may step at a repeated point.
  function tube(pt, shade, ch, path, radii, sides, { start = false, end = false } = {}) {
    const n = path.length;
    const dirs = [];
    for (let i = 0; i < n - 1; i++) {
      const d = path[i + 1].clone().sub(path[i]);
      dirs.push(d.lengthSq() > 1e-10 ? d.normalize() : null);
    }
    const prev = (i) => { for (let k = i - 1; k >= 0; k--) if (dirs[k]) return dirs[k]; return null; };
    const next = (i) => { for (let k = i; k < n - 1; k++) if (dirs[k]) return dirs[k]; return null; };
    let nrm = null;
    const len = [0];
    for (let i = 1; i < n; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]) + (dirs[i - 1] ? 0 : 0.008));
    const rings = path.map((p, i) => {
      const a = prev(i), b = next(i);
      const t = (a && b ? a.clone().add(b) : (a || b).clone()).normalize();
      if (!nrm) nrm = Math.abs(t.x) < 0.9 ? V(1, 0, 0) : V(0, 1, 0);
      nrm = nrm.clone().sub(t.clone().multiplyScalar(nrm.dot(t))).normalize();
      const bin = t.clone().cross(nrm);
      const r = Array.isArray(radii) ? radii[i] : radii;
      return Array.from({ length: sides + 1 }, (_, k) => {
        const an = (k / sides) * Math.PI * 2 + Math.PI / sides;
        const nv = nrm.clone().multiplyScalar(Math.cos(an)).addScaledVector(bin, Math.sin(an));
        return { p: p.clone().addScaledVector(nv, r), n: nv, uv: ch(len[i] / len[n - 1], k / sides), t };
      });
    });
    for (let i = 0; i < n - 1; i++) {
      for (let k = 0; k < sides; k++) {
        let q = [rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]];
        if (!dirs[i]) { // shoulder where the radius steps
          const r0 = radii[i], r1 = radii[i + 1];
          const d = prev(i).clone().multiplyScalar(r1 > r0 ? -1 : 1);
          q = q.map((v) => ({ p: v.p, n: d, uv: v.uv }));
        }
        quad(pt, shade, ...q);
      }
    }
    const lid = (rg, dir) => {
      for (let k = 1; k < sides - 1; k++) {
        const v = [rg[0], rg[k], rg[k + 1]].map((x) => ({ p: x.p, n: dir, uv: x.uv }));
        if (dir.dot(rg[0].t) < 0) v.reverse();
        tri(pt, shade, ...v);
      }
    };
    if (start) lid(rings[0], rings[0][0].t.clone().negate());
    if (end) lid(rings[n - 1], rings[n - 1][0].t.clone());
  }

  // ------------------------------------------------------------ deck
  const half = [[0.085, 0.327], [0.165, 0.298], [0.197, 0.215], [0.232, 0.095],
    [0.232, -0.075], [0.204, -0.175], [0.19, -0.278], [0.122, -0.318]];
  const outline = [...half.slice().reverse().map(([x, z]) => [-x, z]), ...half];
  const N = outline.length;
  const centre = [0, 0];
  const insetRing = (d, y) => outline.map(([x, z]) => {
    const dx = x - centre[0], dz = z - centre[1], l = Math.hypot(dx, dz);
    return V(x - (dx / l) * d, y, z - (dz / l) * d);
  });
  const Y0 = 0.052, Y1 = 0.128, Y2 = 0.156, Y3 = 0.168;
  const rings = [insetRing(0, Y0), insetRing(0, Y1), insetRing(0.013, Y2), insetRing(0.038, Y3)];
  const prof = [0, Y1 - Y0, Y1 - Y0 + 0.031, Y1 - Y0 + 0.031 + 0.028];
  const H = prof[3];
  const EDGE = (prof[1] + prof[2]) / 2; // the fold that rusts
  const arc = [0];
  for (let i = 0; i < N; i++) {
    const a = outline[i], b = outline[(i + 1) % N];
    arc.push(arc[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const L = arc[N];

  // how thick the dry grass sits at a point of the rim (more round the chute)
  const chuteNear = (p) => Math.exp(-(((p.x + 0.25) / 0.09) ** 2) - (((p.z + 0.01) / 0.15) ** 2));
  function deckShade(p, extra) {
    const h = extra.h, e = Math.abs(h - EDGE);
    let c = aged(RED, p);
    const below = h < EDGE;
    const w = 0.014 + 0.02 * smooth(0.28, 0.75, fbm(p, 12));
    const jag = (noise(p, 60) - 0.5) * 0.011 + (noise(p, 170) - 0.5) * 0.005;
    c = rustOver(c, p, smooth(w + 0.009, w - 0.009, e + jag) * (0.82 + 0.18 * fbm(p, 24)));
    if (below) {
      const cw = 0.022 + 0.032 * smooth(0.25, 0.75, fbm(p, 14)) + 0.045 * chuteNear(p);
      const up = h + (noise(p, 70) - 0.5) * 0.016 + (noise(p, 190) - 0.5) * 0.008;
      c = crustOver(c, p, smooth(cw + 0.012, cw * 0.2, up) * 0.95);
    }
    return c;
  }
  const skirtShade = (p, s, t) => deckShade(p, { h: (1 - t) * H });
  const distOutline = (x, z, pts) => {
    let d = 9;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ex = b.x - a.x, ez = b.z - a.z;
      const k = clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez));
      d = Math.min(d, Math.hypot(x - a.x - ex * k, z - a.z - ez * k));
    }
    return d;
  };
  const topShade = (p) => {
    const d = distOutline(p.x, p.z, rings[3]);
    let c = deckShade(p, { h: prof[3] + d * 1.0 - 0.004 });
    // pressed step round the engine seat, painted
    const r = Math.hypot(p.x / 0.15, (p.z - 0.0) / 0.19);
    const k = smooth(0.06, 0.0, Math.abs(r - 0.98));
    if (k > 0) { const lit = r > 0.98 ? 0.82 : 1.14; c = c.map((v) => v * (1 + (lit - 1) * k)); }
    c = c.map((v) => v * (1 - 0.22 * smooth(1.0, 0.7, r))); // oily shade under the engine
    return c;
  };

  const deck = part("deck", 50);
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const s0 = arc[i] / L, s1 = arc[i + 1] / L, t0 = 1 - prof[r] / H, t1 = 1 - prof[r + 1] / H;
      quad(deck, skirtShade,
        vert(rings[r][i], C.skirt(s0, t0)), vert(rings[r][j], C.skirt(s1, t0)),
        vert(rings[r + 1][j], C.skirt(s1, t1)), vert(rings[r + 1][i], C.skirt(s0, t1)));
    }
  }
  cap(deck, topShade, C.top, rings[3], 0.68, true);
  // underside, caked round the rim, with the blade showing as a dark bar
  cap(deck, (p) => {
    let c = aged(DIM, p, 1.5);
    const d = distOutline(p.x, p.z, rings[0]);
    c = crustOver(c, p, smooth(0.09, 0.02, d + (noise(p, 60) - 0.5) * 0.05) * 0.85);
    const ax = p.x * 0.9 + p.z * 0.44, az = -p.x * 0.44 + p.z * 0.9;
    if (Math.abs(ax) < 0.19 && Math.abs(az) < 0.026) c = aged(hex(0x55524c), p);
    if (Math.hypot(p.x, p.z) < 0.03) c = aged(hex(0x625f58), p);
    return c;
  }, C.under, rings[0], 0.68, false);

  // ------------------------------------------------------------ side chute
  const chuteSec = (x, z0, z1, y0, y1, inset) => [
    V(x, y0, z1 - inset), V(x, y1 - inset, z1 - inset - 0.012 * (inset ? 0.6 : 1)),
    V(x, y1 - inset, z0 + inset + 0.012 * (inset ? 0.6 : 1)), V(x, y0, z0 + inset)];
  {
    const a = chuteSec(-0.224, -0.098, 0.084, 0.056, 0.146, 0);
    const b = chuteSec(-0.305, -0.114, 0.098, 0.05, 0.116, 0);
    const ai = chuteSec(-0.233, -0.098, 0.084, 0.056, 0.146, 0.01);
    const bi = chuteSec(-0.305, -0.114, 0.098, 0.05, 0.116, 0.01);
    const shade = (p) => {
      let c = aged(RED, p);
      const out = clamp((-p.x - 0.228) / 0.077);
      const jag = (fbm(p, 40) - 0.5) * 0.6 + (noise(p, 170) - 0.5) * 0.12;
      const low = smooth(0.1, 0.055, p.y);
      c = crustOver(c, p, smooth(0.3, 1.0, out * 0.66 + low * 0.6 + jag * 0.6) * 0.96);
      return c;
    };
    const s = [0, 0.3, 0.7, 1];
    const from = deck.tris.length;
    for (let i = 0; i < 3; i++) {
      quad(deck, shade, vert(a[i], C.chute(s[i], 0)), vert(b[i], C.chute(s[i], 1)),
        vert(b[i + 1], C.chute(s[i + 1], 1)), vert(a[i + 1], C.chute(s[i + 1], 0)));
      face(deck, (p) => crustOver(aged(DIM, p), p, smooth(-0.28, -0.305, p.x) * 0.8), C.chuteIn,
        [ai[i], ai[i + 1], bi[i + 1], bi[i]], [s[i], s[i + 1], 0, 1]);
      face(deck, shade, C.chute, [b[i], bi[i], bi[i + 1], b[i + 1]], [s[i], s[i + 1], 0.93, 1]);
    }
    face(deck, shade, C.chute, [a[0], ai[0], bi[0], b[0]], [0, 0.04, 0, 1]);
    face(deck, shade, C.chute, [b[3], bi[3], ai[3], a[3]], [0.96, 1, 0, 1]);
    // the dark mouth in the deck wall
    face(deck, () => DIM, C.dim, [ai[0], ai[3], ai[2], ai[1]].map((p) => p.clone().setX(-0.2335)));
    for (const t of deck.tris.slice(from)) t.v.reverse(); // drawn mirrored above: turn outward
  }

  // ------------------------------------------------------------ engine
  const engine = part("engine", 42);
  const castShade = (p) => aged(CAST, p, 1.3);
  const EZ = 0.012;
  // crankcase
  band(engine, (p) => {
    let c = aged(CAST, p, 1.3);
    const k = smooth(0.005, 0.0, Math.abs(p.y - 0.19));
    const k2 = smooth(0.004, 0.0, Math.abs(p.y - 0.197));
    return c.map((v) => v * (1 + 0.5 * k - 0.4 * k2));
  }, C.crank, ring(8, 0, EZ, Y3, 0.11, 0.115, Math.PI / 8), ring(8, 0, EZ, 0.258, 0.102, 0.108, Math.PI / 8), 1, 0);
  // finned cylinder pointing forward
  box(engine, castShade, C.fins, -0.048, 0.048, 0.182, 0.242, 0.11, 0.214, "bu");
  const finShade = (p) => {
    const c = aged(hex(0x4a4944), p, 1.2);
    const k = smooth(0.245, 0.254, p.y) * 0.22 + smooth(0.058, 0.074, Math.abs(p.x)) * 0.12;
    return c.map((v) => v * (1 + k));
  };
  for (const z of [0.142, 0.17, 0.198]) box(engine, finShade, C.fins, -0.076, 0.076, 0.174, 0.256, z, z + 0.012, "u");
  // round-topped blower housing
  const D = [
    ring(14, 0, EZ, 0.254, 0.128, 0.134), ring(14, 0, EZ, 0.305, 0.132, 0.138),
    ring(14, 0, EZ, 0.352, 0.098, 0.104),
  ];
  const coverShade = (p) => {
    let c = aged(COVER, p, 1.2);
    // pressed seam with a lit lip
    c = c.map((v) => v * (1 + 0.55 * smooth(0.004, 0, Math.abs(p.y - 0.268)) - 0.4 * smooth(0.0035, 0, Math.abs(p.y - 0.261))));
    // paint rubbed thin over the shoulder
    c = mix(c, STEEL, 0.22 * smooth(0.012, 0, Math.abs(p.y - 0.308)) * smooth(0.45, 0.75, fbm(p, 28)));
    // cooling slots on the back and far side
    const a = Math.atan2(-(p.z - EZ), p.x);
    if (p.y > 0.276 && p.y < 0.298 && a > 0.2 && a < 1.45) {
      const f = (a * 0.13) / 0.022 % 1;
      if (f < 0.42) c = DIM.slice(); else if (f < 0.56) c = c.map((v) => v * 1.35);
    }
    return c;
  };
  band(engine, coverShade, C.domeSide, D[0], D[1], 1, 0.45);
  band(engine, coverShade, C.domeSide, D[1], D[2], 0.45, 0);
  cap(engine, coverShade, C.domeTop, D[2], 0.23, true);
  cap(engine, () => DIM, C.dim, D[0], 0.3, false);
  // recoil starter cover
  const S0 = ring(12, 0, EZ + 0.008, 0.352, 0.072), S1 = ring(12, 0, EZ + 0.008, 0.386, 0.06);
  const starterShade = (p) => {
    let c = aged(hex(0x52514b), p, 1.1);
    const dx = p.x, dz = p.z - EZ - 0.008, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
    if (p.y > 0.384) {
      const f = ((a / (Math.PI * 2)) * 9 + 9) % 1;
      if (r > 0.023 && r < 0.047) { if (f < 0.4) c = DIM.slice(); else if (f < 0.55) c = c.map((v) => v * 1.3); }
      if (r < 0.015) c = aged(STEEL, p);
      c = c.map((v) => v * (1 + 0.25 * smooth(0.004, 0, Math.abs(r - 0.055)) - 0.3 * smooth(0.003, 0, Math.abs(r - 0.017))));
    }
    return c;
  };
  band(engine, starterShade, C.starterSide, S0, S1, 1, 0);
  cap(engine, starterShade, C.starter, S1, 0.125, true);
  // pull grip resting on the shoulder of the cover
  {
    const pull = part("pull grip");
    tube(pull, (p) => aged(hex(0x232321), p), C.black,
      [V(-0.108, 0.349, 0.062), V(-0.064, 0.362, 0.106)], 0.0125, 5, { start: true, end: true });
  }
  // fuel tank behind, with its cap
  const tankShade = (p) => {
    let c = aged(COVER, p, 1.3);
    return c.map((v) => v * (1 + 0.45 * smooth(0.004, 0, Math.abs(p.y - 0.262)) - 0.35 * smooth(0.0035, 0, Math.abs(p.y - 0.255))));
  };
  const T0 = ring(8, 0.012, -0.152, Y3 - 0.002, 0.096, 0.06, Math.PI / 8);
  const T1 = ring(8, 0.012, -0.152, 0.282, 0.104, 0.066, Math.PI / 8);
  const T2 = ring(8, 0.012, -0.154, 0.306, 0.08, 0.048, Math.PI / 8);
  band(engine, tankShade, C.tank, T0, T1, 1, 0.22);
  band(engine, tankShade, C.tank, T1, T2, 0.22, 0);
  cap(engine, tankShade, C.tank, T2, 0.2, true);
  {
    const fc = part("fuel cap");
    const capShade = (p) => {
      let c = aged(hex(0x77746c), p);
      const a = Math.atan2(p.z + 0.156, p.x + 0.03);
      if (p.y < 0.326) c = c.map((v) => v * (((a * 20 / (Math.PI * 2)) % 1 + 1) % 1 < 0.45 ? 0.72 : 1.05));
      else c = c.map((v) => v * (1 - 0.3 * smooth(0.004, 0, Math.abs(Math.hypot(p.x + 0.03, p.z + 0.156) - 0.017))));
      return c;
    };
    const a = ring(10, -0.03, -0.156, 0.304, 0.029), b = ring(10, -0.03, -0.156, 0.328, 0.027);
    band(fc, capShade, C.cap, a, b, 1, 0);
    cap(fc, capShade, C.cap, b, 0.062, true);
  }
  // muffler on the far side
  box(engine, (p) => {
    let c = aged(hex(0x4c4a45), p, 1.3);
    if (p.x > 0.158) {
      const f = ((p.z + 1) / 0.022) % 1;
      if (p.y > 0.2 && p.y < 0.235 && Math.abs(p.z - 0.02) < 0.044 && f < 0.4) c = DIM.slice();
    }
    return c;
  }, C.muffler, 0.095, 0.16, 0.184, 0.252, -0.038, 0.078, "lu");

  // ------------------------------------------------------------ wheels
  const R = 0.1, SIDES = 14, HW = 0.025;
  const rubberShade = (p) => aged(RUBBER, p, 1.3);
  const wheelShade = (p) => { // painted in wheel space
    const r = Math.hypot(p.y, p.z), a = Math.atan2(p.y, p.z);
    let c = aged(RUBBER, p, 1.2);
    const lip = (r0, k) => smooth(0.0032, 0, Math.abs(r - r0)) * k;
    if (r < 0.058) c = aged(HUB, p, 1.1);
    // five kidney openings in the hub
    const f = ((a / (Math.PI * 2)) * 5 + 5.25) % 1;
    const hole = smooth(0.0, 0.012, 0.3 - Math.abs(f - 0.5)) * smooth(0, 0.003, 0.013 - Math.abs(r - 0.038));
    c = mix(c, DIM, hole);
    if (r < 0.019) c = aged(STEEL, p);
    if (r < 0.007) c = aged(hex(0x44423d), p);
    const k = 1 + lip(0.06, -0.45) + lip(0.055, 0.45) + lip(0.022, -0.4) + lip(0.017, 0.3) + lip(0.076, 0.28) + lip(0.071, -0.25);
    return c.map((v) => v * k);
  };
  const treadShade = (p, s) => {
    const c = aged(RUBBER, p, 1.3);
    const off = Math.abs(p.x) * 1.4;
    const f = (((s * 22 + off * 30) % 1) + 1) % 1;
    const k = f < 0.3 ? 0.55 : f < 0.45 ? 1.32 : 1.06;
    return c.map((v) => v * (Math.abs(p.x) < 0.02 ? k : 1.05));
  };
  function wheel(name, cx, cz) {
    const pt = part(name, 38);
    const side = Math.sign(cx);
    const mk = (x, r) => Array.from({ length: SIDES }, (_, i) => {
      const a = (i / SIDES) * Math.PI * 2 - Math.PI / 2;
      const q = V(x * side, Math.sin(a) * r, Math.cos(a) * r);
      return { q, p: q.clone().add(V(cx, R, cz)) };
    });
    const planar = (v) => ({ p: v.p, q: v.q, uv: C.wheel(0.5 - side * v.q.z / 0.204, 0.5 - v.q.y / 0.204) });
    const out = mk(HW, 0.078), sh = mk(HW - 0.013, R), inn = mk(-HW, R);
    const fix = (a, b, c, shade, map) => {
      // wind each face away from the wheel's middle
      const t = new THREE.Triangle(a.q, b.q, c.q), n = t.getNormal(V(0, 0, 0)), m = t.getMidpoint(V(0, 0, 0));
      if (n.dot(m) < 0) [b, c] = [c, b];
      tri(pt, shade, ...[a, b, c].map(map));
    };
    for (let i = 1; i < SIDES - 1; i++) {
      fix(out[0], out[i], out[i + 1], wheelShade, planar);
      fix(inn[0], inn[i], inn[i + 1], wheelShade, planar);
    }
    for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES;
      fix(out[i], out[j], sh[j], wheelShade, planar);
      fix(out[i], sh[j], sh[i], wheelShade, planar);
      const tm = (s, t) => (v) => ({ p: v.p, q: v.q, uv: C.tread(s, t), s });
      const s0 = i / SIDES, s1 = (i + 1) / SIDES;
      const a = tm(s0, 0)(sh[i]), b = tm(s1, 0)(sh[j]), c = tm(s1, 1)(inn[j]), d = tm(s0, 1)(inn[i]);
      fix(a, b, c, treadShade, (v) => v);
      fix(a, c, d, treadShade, (v) => v);
    }
  }
  const WX = 0.237, FZ = 0.218, RZ = -0.232;
  wheel("wheel front right", WX, FZ);
  wheel("wheel rear left", -WX, RZ);
  wheel("wheel rear right", WX, RZ);

  // axles: short stubs, and a bare one with its nut where the wheel is lost
  const axleShade = (p) => aged(hex(0x5c5a55), p, 1.3);
  function axle(name, x0, x1, z) {
    const pt = part(name);
    tube(pt, axleShade, C.axle, [V(x0, R, z), V(x1, R, z)], 0.012, 3);
  }
  axle("axle front right", 0.18, WX - HW + 0.003, FZ);
  axle("axle rear left", -0.175, -(WX - HW + 0.003), RZ);
  axle("axle rear right", 0.175, WX - HW + 0.003, RZ);
  {
    const lost = part("lost wheel axle");
    tube(lost, axleShade, C.axle, [V(-0.175, R, FZ), V(-0.222, R, FZ)], 0.019, 6, { end: true });
    tube(lost, (p) => aged(STEEL, p, 1.4), C.axle, [V(-0.222, R, FZ), V(-0.246, R, FZ)], 0.009, 5, { end: true });
  }

  // ------------------------------------------------------------ handle
  const P0 = V(0.186, 0.15, -0.262), J = V(0.222, 0.53, -0.548);
  const mirror = (p, s) => V(p.x * s, p.y, p.z);
  // brackets on the deck
  for (const s of [-1, 1]) {
    box(part("handle brackets"), (p) => aged(RED, p), C.bracket,
      Math.min(s * 0.154, s * 0.182), Math.max(s * 0.154, s * 0.182), 0.135, 0.196, -0.29, -0.228, "u");
  }
  const steelShade = (p) => aged(STEEL, p, 1.1);
  const lower = part("handle lower");
  for (const s of [-1, 1]) {
    const a = mirror(P0, s), b = mirror(J, s).add(V(s * 0.012, 0, 0));
    const d = b.clone().sub(a).normalize();
    tube(lower, steelShade, C.lower, [a, b.clone().addScaledVector(d, 0.022)], 0.0125, 4, { end: true });
  }
  {
    const a = P0.clone().lerp(J, 0.6);
    tube(lower, steelShade, C.brace, [V(-a.x - 0.006, a.y, a.z), V(a.x + 0.006, a.y, a.z)], 0.01, 3);
  }
  // the upper half: bent back flat and twisted to one side at the joint
  const top = V(0.238, 0.882, -0.99);
  const bendQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.065, -0.125));
  const bend = (p) => p.clone().sub(V(0, J.y, J.z)).applyQuaternion(bendQ).add(V(0, J.y, J.z));
  const dir = top.clone().sub(J).normalize();
  const along = (s, back, lift = 0) => mirror(top, s).addScaledVector(V(dir.x * s, dir.y, dir.z), -back)
    .add(V(0, lift * 0.77, lift * 0.64));
  {
    const hd = part("handle");
    const pts = [], rad = [];
    const add = (p, r = 0.0125) => { pts.push(bend(p)); rad.push(r); };
    const jl = mirror(J, -1), jr = mirror(J, 1);
    add(jl.clone().addScaledVector(V(-dir.x, dir.y, dir.z), -0.01));
    add(along(-1, 0.012).add(V(0.014, 0, 0)));
    add(V(-top.x + 0.056, top.y, top.z - 0.004));
    add(V(-0.135, top.y, top.z - 0.004));
    add(V(-0.135, top.y, top.z - 0.004), 0.019);
    add(V(0.135, top.y, top.z - 0.004), 0.019);
    add(V(0.135, top.y, top.z - 0.004));
    add(V(top.x - 0.056, top.y, top.z - 0.004));
    add(along(1, 0.012).add(V(-0.014, 0, 0)));
    add(jr.clone().addScaledVector(dir, -0.01));
    const bar = steelShade;
    const gripShade = (p) => {
      if (Math.abs(p.x - bend(top).x + top.x) < 0.137 && p.z < -0.9) {
        const f = (((p.x / 0.014) % 1) + 1) % 1;
        return aged(hex(0x262624), p, 1.4).map((v) => v * (f < 0.3 ? 0.75 : 1.1));
      }
      return bar(p);
    };
    tube(hd, gripShade, C.upper, pts, rad, 4, { start: true, end: true });

    // control bar, sprung up off the grip
    const lv = part("control lever");
    const piv = (s) => bend(along(s, 0.012).add(V(-s * 0.014, 0, 0))
      .lerp(mirror(J, s), 0.27).add(V(s * 0.008, 0, 0)));
    const end = (s) => bend(along(s, -0.004, 0.062).add(V(-s * 0.012, 0, 0)));
    const near = (s) => end(s).lerp(piv(s), 0.055 / end(s).distanceTo(piv(s))).add(V(s * 0.004, 0, 0));
    const turnIn = (s) => end(s).add(V(-s * 0.044, 0, 0));
    tube(lv, (p) => aged(hex(0x55534e), p), C.bail,
      [piv(-1), near(-1), turnIn(-1), turnIn(1), near(1), piv(1)], 0.0075, 3, { start: true, end: true });

    // cable from the lever down to the engine
    const off = (p, x, y, z) => p.clone().add(V(x, y, z));
    tube(part("cable"), (p) => aged(hex(0x262623), p), C.cable, [
      piv(-1),
      off(bend(along(-1, 0.012).add(V(0.014, 0, 0)).lerp(mirror(J, -1), 0.62)), -0.008, -0.014, -0.008),
      off(mirror(J, -1), -0.012, -0.012, -0.024),
      V(-0.14, 0.232, -0.245),
      V(-0.078, 0.228, -0.15),
    ], 0.0052, 3);
  }
  // clamp knobs at the lower joint
  for (const s of [-1, 1]) {
    const k = part("handle knobs");
    tube(k, (p) => aged(hex(0x2a2a27), p, 1.4), C.knob,
      [V(s * 0.232, J.y, J.z), V(s * 0.264, J.y, J.z)], 0.028, 6, { end: true, start: true });
  }

  // ------------------------------------------------------------ paint the atlas
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const img = g.createImageData(SIZE, SIZE);
  const done = new Uint8Array(SIZE * SIZE);
  const P = V(0, 0, 0);
  for (const pass of [0, 1]) { // 0: exact cover, 1: bleed past the edges
    for (const pt of parts.values()) for (const t of pt.tris) {
      const [a, b, c] = t.v;
      const X = t.v.map((v) => v.uv[0] * SIZE), Y = t.v.map((v) => (1 - v.uv[1]) * SIZE);
      const den = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]);
      if (Math.abs(den) < 1e-6) continue;
      const pad = pass ? 4 : 0;
      const tol = [1, 2, 0].map((i, k) => {
        const j = (i + 1) % 3;
        return pad * Math.hypot(X[i] - X[j], Y[i] - Y[j]) / Math.abs(den);
      });
      const q = [a.q || a.p, b.q || b.p, c.q || c.p];
      for (let y = Math.max(0, Math.floor(Math.min(...Y) - pad)); y < Math.min(SIZE, Math.ceil(Math.max(...Y) + pad)); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(...X) - pad)); x < Math.min(SIZE, Math.ceil(Math.max(...X) + pad)); x++) {
          const i = y * SIZE + x;
          if (done[i]) continue;
          const px = x + 0.5, py = y + 0.5;
          const l0 = ((Y[1] - Y[2]) * (px - X[2]) + (X[2] - X[1]) * (py - Y[2])) / den;
          const l1 = ((Y[2] - Y[0]) * (px - X[2]) + (X[0] - X[2]) * (py - Y[2])) / den;
          const l2 = 1 - l0 - l1;
          if (l0 < -tol[0] - 1e-6 || l1 < -tol[1] - 1e-6 || l2 < -tol[2] - 1e-6) continue;
          P.set(q[0].x * l0 + q[1].x * l1 + q[2].x * l2, q[0].y * l0 + q[1].y * l1 + q[2].y * l2, q[0].z * l0 + q[1].z * l1 + q[2].z * l2);
          // chart-space s,t for patterns that need them
          let s = 0, tt = 0;
          if (t.shade === skirtShade) { tt = (py - 4) / 172; s = (px - 4) / 1016; }
          if (t.shade === treadShade) s = (px - 4) / 760;
          const col = t.shade(P, s, tt);
          img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255;
          done[i] = 1;
        }
      }
    }
  }
  for (let i = 0; i < SIZE * SIZE; i++) if (!done[i]) img.data.set([50, 46, 42, 255], i * 4);
  g.putImageData(img, 0, 0);

  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // dry grass stalks lying in the crust along the rim
  g.save();
  g.beginPath(); g.rect(4, 4, 1016, 172); g.clip();
  g.lineCap = "round";
  const pxm = 1016 / L, pym = 172 / H;
  for (let k = 0; k < 420; k++) {
    const u = rnd(), i = arc.findIndex((v) => v > u * L) - 1;
    const a = outline[Math.max(0, i)], b = outline[(Math.max(0, i) + 1) % N];
    const f = (u * L - arc[Math.max(0, i)]) / (arc[Math.max(0, i) + 1] - arc[Math.max(0, i)]);
    const p = V(a[0] + (b[0] - a[0]) * f, 0.07, a[1] + (b[1] - a[1]) * f);
    const thick = smooth(0.25, 0.75, fbm(p, 17)) + chuteNear(p);
    if (rnd() > 0.3 + thick * 0.7) continue;
    const h = rnd() ** 2 * (0.008 + 0.03 * thick);
    const ang = (rnd() - 0.5) * 1.5, len = 0.008 + rnd() * 0.022;
    const x = 4 + u * 1016, y = 176 - h * pym;
    g.strokeStyle = rnd() < 0.6 ? "rgba(128,117,96,0.55)" : rnd() < 0.5 ? "rgba(108,98,82,0.6)" : "rgba(72,63,52,0.5)";
    g.lineWidth = 1.3 + rnd() * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(ang) * len * 0.5 * pxm, y - Math.sin(ang) * len * 0.3 * pym,
      x + Math.cos(ang) * len * pxm, y - Math.sin(ang) * len * pym * 0.6);
    g.stroke();
  }
  g.restore();
  // a faded rating label on the cover, front and chute side
  {
    const cx = 440 + 576 * (296 / 360), cy = 404 + 108 * 0.66;
    g.save();
    g.translate(cx, cy);
    g.fillStyle = "#918a73";
    g.beginPath(); g.roundRect(-55, -21, 110, 42, 7); g.fill();
    g.fillStyle = "#35332c";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 23px Arial, sans-serif";
    g.fillText("140 cc", 0, -6);
    g.font = "bold 10px Arial, sans-serif";
    g.fillText("PETROL ONLY", 0, 12);
    for (let k = 0; k < 700; k++) { // wear and grime over the print
      const x = (rnd() - 0.5) * 108, y = (rnd() - 0.5) * 40;
      g.fillStyle = rnd() < 0.5 ? "rgba(52,50,45,0.22)" : "rgba(130,122,100,0.22)";
      g.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    g.restore();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0.15 });

  // ------------------------------------------------------------ geometry, pose
  const meshes = [];
  for (const pt of parts.values()) {
    const pos = [], uv = [], nor = [];
    const hasN = !!pt.tris[0].v[0].n;
    for (const t of pt.tris) for (const v of t.v) {
      pos.push(v.p.x, v.p.y, v.p.z);
      uv.push(v.uv[0], v.uv[1]);
      if (hasN) nor.push(v.n.x, v.n.y, v.n.z);
    }
    let geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    if (hasN) geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    else geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(pt.crease));
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = pt.name;
    mesh.castShadow = mesh.receiveShadow = true;
    meshes.push(mesh);
  }

  // it sags onto the corner that lost its wheel
  const plane = { a: -0.11, b: 0.056 }; // ground, as a slope in mower space
  const tilt = new THREE.Quaternion().setFromUnitVectors(V(-plane.a, 1, -plane.b).normalize(), V(0, 1, 0));
  const yaw = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), THREE.MathUtils.degToRad(15));
  const turn = new THREE.Matrix4().makeRotationFromQuaternion(yaw.multiply(tilt));
  for (const m of meshes) { m.geometry.applyMatrix4(turn); m.geometry.computeBoundingBox(); }
  const by = (n) => meshes.find((m) => m.name === n);
  const ground = by("deck").geometry.boundingBox.min.y; // the bad corner
  for (const m of meshes) m.geometry.translate(0, -ground, 0);
  // each wheel sits on its own height notch so that all three still touch
  for (const n of ["front right", "rear left", "rear right"]) {
    const w = by("wheel " + n).geometry;
    w.computeBoundingBox();
    const dy = -w.boundingBox.min.y;
    w.translate(0, dy, 0);
    const a = by("axle " + n).geometry, ap = a.attributes.position;
    a.computeBoundingBox();
    const mid = a.boundingBox.getCenter(V(0, 0, 0));
    w.computeBoundingBox();
    const out = Math.sign(w.boundingBox.getCenter(V(0, 0, 0)).x - mid.x);
    for (let i = 0; i < ap.count; i++) if ((ap.getX(i) - mid.x) * out > 0) ap.setY(i, ap.getY(i) + dy);
  }
  const all = new THREE.Box3();
  for (const m of meshes) { m.geometry.computeBoundingBox(); all.union(m.geometry.boundingBox); }
  const c = all.getCenter(V(0, 0, 0));
  const group = new THREE.Group();
  group.name = "push mower";
  for (const m of meshes) {
    m.geometry.translate(-c.x, 0, -c.z);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
    group.add(m);
  }
  return group;
}
