// Stovetop whistling kettle in four steps, from one description: "far", "lowest", "one up", "two up".
// Five kinds of damage on the lowest step: make("lowest", { damage: "bent" }), and again with no texture of their own: { damage: "bent", shared: true }.
// Metres, Y up, front +Z, spout to +X.
import * as THREE from "three";
import { material, uvOf } from "/experiments/tiers/damage/sheet.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.min(1, Math.max(0, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ================= the description: the fullest version of every part ================= */

// body and lid outline [radius, height], foot to summit; the lid starts at LID_R
const PROFILE = [[0.097, 0], [0.1040, 0.010], [0.1055, 0.026], [0.1045, 0.048], [0.0965, 0.076],
  [0.0840, 0.096], [0.0690, 0.1095], [0.0540, 0.1180], [0.0520, 0.1230], [0.0300, 0.1312], [0, 0.1350]];
const LID_R = 0.054, TOP_R = 0.092;
const ARC = [0];
for (let i = 1; i < PROFILE.length; i++) ARC.push(ARC[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]));
const WALL = ARC[7]; // the wall picture runs from the foot to the lid
const heightAt = (r) => { // over the top, by radius
  for (let i = 3; i < PROFILE.length - 1; i++) if (r >= PROFILE[i + 1][0]) return lerp(PROFILE[i][1], PROFILE[i + 1][1], clamp((PROFILE[i][0] - r) / (PROFILE[i][0] - PROFILE[i + 1][0])));
  return 0.135;
};
const arcAt = (y) => { for (let i = 0; i < 7; i++) if (y <= PROFILE[i + 1][1]) return lerp(ARC[i], ARC[i + 1], (y - PROFILE[i][1]) / (PROFILE[i + 1][1] - PROFILE[i][1])); return WALL; };
const radiusAt = (y) => { for (let i = 0; i < 7; i++) if (y <= PROFILE[i + 1][1]) return lerp(PROFILE[i][0], PROFILE[i + 1][0], (y - PROFILE[i][1]) / (PROFILE[i + 1][1] - PROFILE[i][1])); return LID_R; };

// spout: a cone along SDIR; the mouth is cut nearer to level than square, so its lower edge is a lip
const TIP = V(0.157, 0.126, 0), SDIR = V(0.74, 0.67, 0).normalize(), S_LEN = 0.095, R_ROOT = 0.0305, R_TIP = 0.0150;
const MOUTH_N = V(Math.cos(1.05), Math.sin(1.05), 0), MOUTH_UP = V(-MOUTH_N.y, MOUTH_N.x, 0);

// handle: half an ellipse on two straight legs. A place on it is an angle; "foot" is the sunk end of a leg
const ARCH = { x: 0.094, y: 0.150, h: 0.0715 }, FOOT = V(0.069, 0.088, 0);
const DEG = Math.PI / 180, GRIP = 27; // the grip runs from 27 to 153 degrees
// (or a point of its own: [x, y, place in the picture])
const archPoint = (d) => (Array.isArray(d) ? V(d[0], d[1], 0) : d === "right" ? FOOT.clone() : d === "left" ? V(-FOOT.x, FOOT.y, 0) : V(ARCH.x * Math.cos(d * DEG), ARCH.y + ARCH.h * Math.sin(d * DEG), 0).multiplyScalar(d === 61 || d === 119 ? 1.03 : 1)); // the long pieces stand out a little, to keep the height
const archU = (d) => (Array.isArray(d) ? d[2] : d === "right" ? 0 : d === "left" ? 1 : lerp(0.18, 0.82, d / 180)); // place in the picture
const STRAP = [0.0085, 0.0034], HOLD = [0.0142, 0.0098]; // half width, half thickness

// what each step builds. Far: an open five-sided shell drawn from both faces, a spike for a spout, a handle of two faces a piece
const STEPS = {
  "far": { sides: 5, rings: [[0.1045, 0], [0.0830, 0.0920]], peak: 0.1370, sheet: true, spout: 3, spike: true, section: 3, vee: true,
    arch: [[0.080, 0.080, 0.05], [0.058, 0.2145, 0.36], [-0.058, 0.2145, 0.64], [-0.080, 0.080, 0.95]] },
  "lowest": { sides: 10, rings: [[0.1010, 0], [0.1045, 0.048], [0.0860, 0.0950]], crown: [0.0260, 0.1325], spout: 5, arch: ["right", 12, 61, 119, 168, "left"], section: 3 },
  "one up": { sides: 10, rings: [[0.1010, 0], [0.1045, 0.048], [0.0860, 0.0950], [0.0520, 0.1190]], spout: 5, section: 3,
    strap: ["right", 9, 31], grip: [GRIP, 61, 119, 180 - GRIP], lid: 10, knob: 6, cap: 6 },
  "two up": { sides: 14, rings: [[0.0970, 0], [0.1055, 0.020], [0.0980, 0.0720], [0.0800, 0.1005], [0.0520, 0.1190]], spout: 8, hole: true, section: 4,
    strap: ["right", 6, 31], grip: [GRIP, 52, 78, 102, 128, 180 - GRIP], lid: 12, knob: 7, cap: 8, full: true },
};

/* ================= texture places, in canvas pixels ================= */
const RG = {
  wall: [0, 0, 1024, 304], top: [0, 304, 320, 320], base: [320, 304, 192, 192], spout: [512, 304, 512, 192],
  mouth: [320, 496, 128, 128], cap: [448, 496, 128, 128], knob: [576, 496, 256, 96], lip: [0, 752, 512, 32],
  inside: [512, 752, 512, 128], torn: [0, 800, 128, 96], snapped: [144, 800, 64, 64], // these three only show on damaged kettles
  handle: [0, 624, 1024, 112],
};
const uv = (name, u, v) => { const [x, y, w, h] = RG[name]; return [(x + 1.5 + u * (w - 3)) / 1024, 1 - (y + 1.5 + (1 - v) * (h - 3)) / 1024]; };
const disc = (name, x, z, r) => uv(name, 0.5 + x / (2 * r), 0.5 - z / (2 * r));

/* ================= geometry ================= */
class Part { // corners are [position, normal, uv]; a triangle turns itself to face the way its normals point
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; this.seen = new Map(); }
  corner([p, n, t]) {
    const k = [p.x, p.y, p.z, n.x, n.y, n.z, ...t].map((x) => Math.round(x * 1e5)).join();
    if (!this.seen.has(k)) { this.seen.set(k, this.p.length / 3); this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(...t); }
    return this.seen.get(k);
  }
  tri(a, b, c) { // a corner marked as moved (a fourth value) shades hard, like a crease
    const f = b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0]));
    if (f.dot(a[1].clone().add(b[1]).add(c[1])) < 0) [b, c] = [c, b];
    if (a[3] || b[3] || c[3]) {
      const u = f.normalize(); if (u.dot(a[1].clone().add(b[1]).add(c[1])) < 0) u.negate();
      [a, b, c] = [a, b, c].map(([p, n, t]) => [p, n.clone().lerp(u, 0.45).normalize(), t]);
    }
    this.i.push(this.corner(a), this.corner(b), this.corner(c));
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  flat(ring) { for (let i = 1; i < ring.length - 1; i++) this.tri(ring[0], ring[i], ring[i + 1]); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    return g;
  }
}
const even = (n) => 2 / (1 + Math.cos(Math.PI / n)); // corners a little outside, so the average width stays true
const spin = (r, y, a) => V(r * Math.cos(a), y, r * Math.sin(a));

// "bent": the left shoulder caved in under the handle's foot. [ring, column] -> [in, down]; "c" is the small top ring
const DENT = { "2,5": [0.034, 0.030], "2,4": [0.040, 0.027], "2,3": [0.016, 0.011], "2,6": [0.012, 0.010], "1,4": [0.005, 0], "c,2": [0.008, 0.014], "c,3": [0.002, 0.006] };
// "open": burst by ice, a split down the middle of one front column. Its four corners: [across, height]
const SPLIT = { col: 1, top: [0.66, 0.0885], left: [0.26, 0.048], right: [0.68, 0.048], foot: [0.36, 0.0100] };

function body(st, damage, shared) { // shared: the faces that need the damage sheet are left to sharedDamage()
  const s = new Part(), n = st.sides, k = even(n), R = st.rings, down = V(0, -1, 0);
  // the light follows the round body: how far each ring's normal leans up
  const LEAN = [[0, -0.12], [0.020, 0], [0.048, 0.18], [0.072, 0.48], [0.095, 0.80], [0.119, 1.15], [0.140, 1.45]];
  const lean = (y) => { let i = 0; while (y > LEAN[i + 1][0]) i++; return lerp(LEAN[i][1], LEAN[i + 1][1], (y - LEAN[i][0]) / (LEAN[i + 1][0] - LEAN[i][0])); };
  const at = (i, j) => { const [r, y] = R[j], a = i / n * TAU, e = lean(y); return [spin(r * k, y, a), spin(Math.cos(e), Math.sin(e), a)]; };
  const push = ([p, m, t], key) => { const d = damage === "bent" && DENT[key]; return d ? [p.clone().multiplyScalar(1 - d[0] / Math.hypot(p.x, p.z)).setY(p.y - d[1]), m, t, true] : [p, m, t]; };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < R.length - 1; j++) {
      if (damage === "open" && i === SPLIT.col && j < 2) continue;
      const c = (ii, jj) => { const [p, m] = at(ii, jj); return push([p, m, uv("wall", ii / n, Math.min(1, arcAt(R[jj][1]) / WALL))], `${jj},${ii % n}`); };
      s.quad(c(i, j), c(i, j + 1), c(i + 1, j + 1), c(i + 1, j));
    }
  }
  if (st.crown) { // half as many corners round a small flat top; the lid is painted across it
    const [r, y] = st.crown, h = n / 2, e = lean(y), flat = (p, m) => [p, m, disc("top", p.x, p.z, TOP_R)];
    const o = (i) => push(flat(...at(i % n, R.length - 1)), `2,${i % n}`), c = (i) => { const a = (i % h) / h * TAU; return push(flat(spin(r * even(h), y, a), spin(Math.cos(e), Math.sin(e), a)), `c,${i % h}`); };
    for (let i = 0; i < h; i++) { s.tri(o(2 * i), o(2 * i + 1), c(i)); s.tri(c(i), o(2 * i + 1), c(i + 1)); s.tri(o(2 * i + 1), o(2 * i + 2), c(i + 1)); }
    s.flat([...Array(h)].map((_, i) => c(i)));
  }
  if (st.peak) for (let i = 0; i < n; i++) { // the top as a plain cone
    const o = (ii) => { const [p, m] = at(ii, R.length - 1); return [p, m, disc("top", p.x, p.z, TOP_R)]; };
    s.tri(o(i), o(i + 1), [V(0, st.peak, 0), V(0, 1, 0), disc("top", 0, 0, TOP_R)]);
  }
  if (st.hollow) for (let i = 0; i < n; i++) { // no lid: a cone going down inside
    const place = (u, v) => (shared ? uv("wall", u, 0.04 + 0.70 * v) : uv("inside", u, v)); // shared: the kettle's own wall again, blue at the rim and scorched at the bottom
    const o = (ii) => { const [p] = at(ii, R.length - 1), a = ii / n * TAU; return [p, spin(-0.9, 0.45, a), place(ii / n, 1)]; };
    s.tri(o(i), o(i + 1), [V(0, 0.012, 0), V(0, 1, 0), place((i + 0.5) / n, 0)]);
  }
  if (damage === "open") {
    const i = SPLIT.col, w = (ii, j) => { const [p, m] = at(ii, j); return [p, m, uv("wall", ii / n, arcAt(R[j][1]) / WALL)]; };
    const out = spin(1, 0, (i + 0.5) / n * TAU), on = ([t, y], lift) => { // a point on the flat column
      const j = y < R[1][1] ? 0 : 1, q = (y - R[j][1]) / (R[j + 1][1] - R[j][1]), [a, b, c, d] = [w(i, j), w(i + 1, j), w(i, j + 1), w(i + 1, j + 1)];
      const mixv = (m) => a[m].clone().lerp(b[m], t).lerp(c[m].clone().lerp(d[m], t), q);
      return [mixv(0).addScaledVector(out, lift), mixv(1).normalize(), uv("wall", (i + t) / n, arcAt(y) / WALL)];
    };
    const [a0, b0, a1, b1, a2, b2] = [w(i, 0), w(i + 1, 0), w(i, 1), w(i + 1, 1), w(i, 2), w(i + 1, 2)];
    const T = on(SPLIT.top, 0), L = on(SPLIT.left, 0.007), P = on(SPLIT.right, 0.007), B = on(SPLIT.foot, 0);
    for (const t of [[a0, b0, B], [a0, B, L], [a0, L, a1], [b0, b1, P], [b0, P, B], [a2, T, b2], [a2, L, T], [a2, a1, L], [b2, T, P], [b2, P, b1]]) s.tri(...t);
    const deep = on([0.5, 0.050], -0.055)[0], dark = (c, u, v) => [c[0], out, uv("inside", u, v)];
    if (!shared) for (const [c, d] of [[T, L], [L, B], [B, P], [P, T]]) s.tri(dark(c, 0.2, 0.42), dark(d, 0.4, 0.42), [deep, out, uv("inside", 0.3, 0.02)]);
  }
  if (!st.sheet) s.flat([...Array(n)].map((_, i) => { const [p] = at(i, 0); return [p, down, disc("base", p.x, p.z, 0.110)]; }));
  return s.geo();
}

function petals(st, s = new Part(), shared) { // "open": the torn sides of the split, curled outward; one sheet each, drawn from both faces
  const n = st.sides, k = even(n), i = SPLIT.col, mid = (i + 0.5) / n * TAU, out = spin(1, 0, mid), side = V(-Math.sin(mid), 0, Math.cos(mid));
  const wide = 2 * k * Math.sin(Math.PI / n), flat = k * Math.cos(Math.PI / n), R = st.rings;
  const on = ([t, y], lift) => { const j = y < R[1][1] ? 0 : 1, r = lerp(R[j][0], R[j + 1][0], (y - R[j][1]) / (R[j + 1][1] - R[j][1])); return out.clone().multiplyScalar(r * flat + lift).addScaledVector(side, (t - 0.5) * r * wide).setY(y); };
  const T = on(SPLIT.top, 0), B = on(SPLIT.foot, 0);
  for (const [root, t, y, lift] of [[on(SPLIT.left, 0.007), -0.12, 0.082, 0.030], [on(SPLIT.right, 0.007), 0.98, 0.020, 0.021]]) {
    const tip = on([t, y], lift), m = out.clone().addScaledVector(side, t < 0.5 ? 0.6 : -0.6).normalize();
    if (shared) { // the sheet's torn metal, its teeth at the tip, and the dark behind
      const c = (p, u, v) => [p, m, at("torn metal", u, v)];
      s.tri(c(T, 0, 0.55), c(root, 0.5, 0.05), c(tip, 0.5, 1)); s.tri(c(root, 0.5, 0.05), c(B, 1, 0.55), c(tip, 0.5, 1));
      const d = (p, u, v) => [p, out, at("hollow", u, v * 0.45)], deep = on([0.5, 0.050], -0.055);
      s.tri(d(T, 0, 1), d(root, 0.5, 1), d(deep, 0.5, 0)); s.tri(d(root, 0.5, 1), d(B, 1, 1), d(deep, 0.5, 0));
      continue;
    }
    const c = (p, u, v) => [p, m, uv("torn", u, v)];
    s.tri(c(T, 0.5, 1), c(root, 0.05, 0.5), c(tip, 0.95, 0.5)); s.tri(c(root, 0.05, 0.5), c(B, 0.5, 0), c(tip, 0.95, 0.5));
  }
  return s.geo();
}

/* ---------- damage from the shared sheet ---------- */
function at(name, u, v) { const q = uvOf(name); return [lerp(q.u0, q.u1, clamp(u)), lerp(q.v0, q.v1, clamp(v))]; }

// a patch in two triangles, for a mark no bigger than the flat face it lies on
function stick(s, name, { mid, out, w, h, lift = 0.001 }) {
  const x = V(0, 1, 0).cross(out).normalize(), y = out.clone().cross(x).normalize();
  const c = (u, v) => { const p = mid.clone().addScaledVector(x, (u - 0.5) * w).addScaledVector(y, (v - 0.5) * h).addScaledVector(out, lift); return [p, out.clone().multiplyScalar(0.06).add(V(p.x, 0, p.z).sub(V(mid.x, 0, mid.z))).normalize(), at(name, u, v)]; };
  s.quad(c(0, 0), c(1, 0), c(1, 1), c(0, 1));
}
// a patch laid over several faces: every face it touches is copied, trimmed to the patch and lifted off
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
function lay(s, name, geo, { mid, out, w, h, shape = SQUARE, lift = 0.001 }) {
  const x = V(0, 1, 0).cross(out).normalize(), y = out.clone().cross(x).normalize(), P = geo.attributes.position, N = geo.attributes.normal, I = geo.index;
  const get = (k) => { const p = new THREE.Vector3().fromBufferAttribute(P, k), d = p.clone().sub(mid); return { p, n: new THREE.Vector3().fromBufferAttribute(N, k), q: [0.5 + d.dot(x) / w, 0.5 + d.dot(y) / h] }; };
  for (let k = 0; k < I.count; k += 3) {
    let poly = [get(I.getX(k)), get(I.getX(k + 1)), get(I.getX(k + 2))];
    const f = poly[1].p.clone().sub(poly[0].p).cross(poly[2].p.clone().sub(poly[0].p)).normalize();
    if (f.dot(out) < 0.2 || poly.every((c) => Math.abs(c.p.clone().sub(mid).dot(out)) > 0.05)) continue;
    for (let e = 0; e < shape.length && poly.length; e++) { // trim by each edge of the shape
      const [a, b] = [shape[e], shape[(e + 1) % shape.length]], side = (c) => (b[0] - a[0]) * (c.q[1] - a[1]) - (b[1] - a[1]) * (c.q[0] - a[0]), next = [];
      poly.forEach((c, i) => {
        const d = poly[(i + 1) % poly.length], sc = side(c), sd = side(d);
        if (sc >= 0) next.push(c);
        if (sc * sd < 0) { const t = sc / (sc - sd); next.push({ p: c.p.clone().lerp(d.p, t), n: c.n.clone().lerp(d.n, t).normalize(), q: [lerp(c.q[0], d.q[0], t), lerp(c.q[1], d.q[1], t)] }); }
      });
      poly = next;
    }
    if (poly.length > 2) s.flat(poly.map((c) => [c.p.clone().addScaledVector(c.n, lift), c.n, at(name, ...c.q)]));
  }
}

function sharedDamage(kind, st, geo) { // -> [what lies over (blend), what is solid (cut)]
  const over = new Part(), solid = new Part(), R = st.rings, n = st.sides, k = even(n);
  if (kind === "paint") { // one flat face of the front takes the whole knock
    const flat = k * Math.cos(Math.PI / n), [[r0, y0], [r1, y1]] = [R[1], R[2]], out = spin(y1 - y0, (r0 - r1) * flat, 54 * DEG).normalize(), mid = spin((r0 + r1) / 2 * flat, (y0 + y1) / 2, 54 * DEG);
    stick(over, "dent", { mid, out, w: 0.066, h: 0.054 });
    stick(over, "cracks", { mid, out, w: 0.072, h: 0.060, lift: 0.0014 });
    lay(solid, "bare metal", geo, { mid, out, w: 0.022, h: 0.017, shape: [[0.02, 0.45], [0.30, 0.04], [0.80, 0.12], [0.98, 0.60], [0.45, 0.97]], lift: 0.0018 }); // the flake off its middle
  }
  if (kind === "bent") { // bare metal along the fold, torn-edged both ways: up into the hollow and down the wall
    const c = (i, j) => { const [r, y] = R[j], p = spin(r * k, y, i / n * TAU), d = DENT[`${j},${i}`]; return d ? p.multiplyScalar(1 - d[0] / (r * k)).setY(y - d[1]) : p; };
    [3, 4].forEach((i) => { for (const [j, far, away] of [[2, 0.50, V(0, 1, 0)], [0, 0.48, null]]) {
      const m = away || spin(1, 0, (i + 0.5) / n * TAU), up = spin(0.6, 0.8, (i + 0.5) / n * TAU).multiplyScalar(0.0016);
      const q = (ii, t) => [c(ii, 1).lerp(c(ii, j), t * far).add(up), m, at("torn metal", ii === 4 ? 0.99 : 0.01, 0.30 + 0.70 * t)];
      solid.quad(q(i, 0), q(i, 1), q(i + 1, 1), q(i + 1, 0));
    } });
  }
  if (kind === "open") petals(st, solid, true);
  return [over, solid];
}

function lid(st) {
  const s = new Part(), n = st.lid, k = even(n), up = V(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const at = (ii, r, y, e, t) => { const a = ii / n * TAU; return [spin(r * k, y, a), spin(Math.cos(e), Math.sin(e), a), t < 2 ? uv("lip", ii / n, t) : disc("top", 0.0475 * Math.cos(a), 0.0475 * Math.sin(a), TOP_R)]; };
    s.quad(at(i, 0.0555, 0.1135, 0.2, 0), at(i, 0.0520, 0.1232, 0.2, 1), at(i + 1, 0.0520, 0.1232, 0.2, 1), at(i + 1, 0.0555, 0.1135, 0.2, 0));
    s.tri(at(i, 0.0520, 0.1232, 1.25, 2), at(i + 1, 0.0520, 0.1232, 1.25, 2), [V(0, 0.1355, 0), up, disc("top", 0, 0, TOP_R)]);
  }
  return s.geo();
}

function knob(st) {
  const s = new Part(), n = st.knob, k = even(n);
  const rings = st.full ? [[0.0090, 0.1330, -0.5, 0], [0.0175, 0.1500, 0.1, 0.55], [0.0125, 0.1610, 0.9, 0.9]] : [[0.0095, 0.1330, -0.5, 0], [0.0170, 0.1540, 0.35, 0.65]];
  const at = (i, j) => { const [r, y, e, v] = rings[j], a = i / n * TAU; return [spin(r * k, y, a), spin(Math.cos(e), Math.sin(e), a), uv("knob", i / n, v)]; };
  const last = rings.length - 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < last; j++) s.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
    if (!st.full) s.tri(at(i, last), at(i + 1, last), [V(0, 0.1615, 0), V(0, 1, 0), uv("knob", (i + 0.5) / n, 1)]);
  }
  if (st.full) s.flat([...Array(n)].map((_, i) => at(i, last)));
  return s.geo();
}

function spout(st, bodyMesh) {
  const s = new Part(), n = st.spout, k = even(n), Z = V(0, 0, 1), W = V(-SDIR.y, SDIR.x, 0), ray = new THREE.Raycaster();
  const root = TIP.clone().addScaledVector(SDIR, -S_LEN), out = [], tip = [], foot = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU - Math.PI / 2; // one corner along the underside
    const o = Z.clone().multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a));
    const far = root.clone().addScaledVector(o, R_ROOT * k), line = TIP.clone().addScaledVector(o, R_TIP * k).sub(far).normalize();
    tip.push(far.clone().addScaledVector(line, TIP.clone().sub(far).dot(MOUTH_N) / line.dot(MOUTH_N)));
    ray.set(tip[i], line.clone().negate());
    const hit = ray.intersectObject(bodyMesh)[0];
    foot.push(hit ? hit.point.addScaledVector(line, -0.003) : far);
    out.push(o.clone().addScaledVector(SDIR, 0.16).normalize());
  }
  const along = (p) => clamp(p.clone().sub(root).dot(SDIR) / (S_LEN + 0.012));
  const face = (i) => { const p = tip[i].clone().sub(TIP); return uv("mouth", 0.5 + p.z / (2 * R_TIP * k * 1.12), 0.5 + p.dot(MOUTH_UP) / (2 * R_TIP * k * 1.12)); };
  if (st.spike) { // three faces running to a point just past the mouth
    const end = TIP.clone().addScaledVector(SDIR, 0.010);
    for (let i = 0; i < n; i++) { const q = (i + 1) % n; s.tri([foot[i], out[i], uv("spout", i / n, along(foot[i]))], [foot[q], out[q], uv("spout", (i + 1) / n, along(foot[q]))], [end, SDIR, uv("spout", (i + 0.5) / n, 1)]); }
    return s.geo();
  }
  for (let i = 0; i < n; i++) {
    const c = (ii, ring) => [ring[ii % n], out[ii % n], uv("spout", ii / n, along(ring[ii % n]))];
    s.quad(c(i, foot), c(i, tip), c(i + 1, tip), c(i + 1, foot));
    if (st.hole) { // a cone going down inside
      const q = (i + 1) % n, inward = (j) => out[j].clone().negate().addScaledVector(SDIR, 0.5).normalize();
      s.tri([tip[i], inward(i), face(i)], [tip[q], inward(q), face(q)], [TIP.clone().addScaledVector(SDIR, -0.034), SDIR, uv("mouth", 0.5, 0.5)]);
    }
  }
  if (!st.hole) s.flat(tip.map((p, i) => [p, MOUTH_N, face(i)]));
  return s.geo();
}

function cap(st) { // hinged on the back of the mouth and flipped up; hollow, drawn from both faces
  const s = new Part(), n = st.cap, open = 108 * DEG, R = 0.0185, k = even(n);
  const d = MOUTH_UP.clone().multiplyScalar(-Math.cos(open)).addScaledVector(MOUTH_N, Math.sin(open));
  const N = MOUTH_N.clone().multiplyScalar(Math.cos(open)).addScaledVector(MOUTH_UP, Math.sin(open)), Z = V(0, 0, 1);
  const mid = TIP.clone().addScaledVector(MOUTH_UP, R_TIP - 0.001).addScaledVector(d, R - 0.003);
  const at = (i, r, h, e) => {
    const a = i / n * TAU + Math.PI / n - Math.PI / 2, o = Z.clone().multiplyScalar(Math.cos(a)).addScaledVector(d, Math.sin(a));
    return [mid.clone().addScaledVector(o, r * k).addScaledVector(N, h), o.clone().multiplyScalar(Math.cos(e)).addScaledVector(N, Math.sin(e)), uv("cap", 0.5 + Math.cos(a) * r / (2.4 * R), 0.5 + Math.sin(a) * r / (2.4 * R))];
  };
  for (let i = 0; i < n; i++) {
    if (st.full) s.quad(at(i, R, 0, 0.5), at(i, 0.0145, 0.0075, 0.8), at(i + 1, 0.0145, 0.0075, 0.8), at(i + 1, R, 0, 0.5));
    else s.tri(at(i, R, 0, 0.7), at(i + 1, R, 0, 0.7), [mid.clone().addScaledVector(N, 0.009), N, uv("cap", 0.5, 0.5)]);
  }
  if (st.full) s.flat([...Array(n)].map((_, i) => at(i, 0.0145, 0.0075, 1.4)));
  return s.geo();
}

// a bar along the arch. Three sides: flat face outward, one edge inward. Four: a flat bar
// "vee" leaves out the outward face; "snap" breaks an end off slantwise
function bar(s, places, sides, size, ends, { vee, snap, first, broken } = {}) {
  const P = places.map(archPoint), Z = V(0, 0, 1);
  const form = sides === 3 ? [[1, 0.75], [-1, 0.75], [0, -1.25]] : [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const rings = P.map((p, j) => {
    const t = V(0, 0, 0);
    if (j) t.add(p.clone().sub(P[j - 1]).normalize());
    if (j < P.length - 1) t.add(P[j + 1].clone().sub(p).normalize());
    t.normalize();
    const o = V(t.y, -t.x, 0), [w, h] = size(places[j]), miter = j && j < P.length - 1 ? 1 / Math.max(0.8, t.dot(P[j + 1].clone().sub(p).normalize())) : 1;
    return form.map(([z, y]) => ({ p: p.clone().addScaledVector(Z, z * w).addScaledVector(o, y * h * miter), n: Z.clone().multiplyScalar(z * h).addScaledVector(o, y * w).normalize(), t, z, y, o }));
  });
  if (snap) {
    const end = rings[first ? 0 : rings.length - 1], w = first ? -1 : 1;
    end.forEach((c, i) => c.p.addScaledVector(c.t, snap[i] * w));
    const [into, name] = broken || [s], place = (u, v) => (broken ? at(name, u, v) : uv("snapped", u, v));
    into.flat(end.map((c, i) => [c.p, c.t.clone().multiplyScalar(w), place([0.1, 0.9, 0.5][i], [0.9, 0.9, 0.1][i])]));
  }
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = vee ? 1 : 0; i < sides; i++) {
      const q = (i + 1) % sides, A = rings[j], B = rings[j + 1];
      let f = B[i].p.clone().sub(A[i].p).cross(A[q].p.clone().sub(A[i].p)).normalize();
      if (f.dot(A[i].n.clone().add(A[q].n)) < 0) f = f.negate();
      const c = (ring, jj, ii, v) => [ring[ii].p, ring[ii].n.clone().lerp(f, sides === 3 ? 0.75 : 0.55).normalize(), uv("handle", archU(places[jj]), v / sides)];
      s.quad(c(A, j, i, i), c(B, j + 1, i, i), c(B, j + 1, q, i + 1), c(A, j, q, i + 1));
    }
  if (ends) for (const [j, w] of [[0, -1], [rings.length - 1, 1]])
    s.flat(rings[j].map((c) => [c.p, c.t.clone().multiplyScalar(w), uv("handle", archU(places[j]) - w * 0.012, 0.5 + c.z * 0.1)]));
}
const mirrored = (places) => places.map((d) => (d === "right" ? "left" : 180 - d));

/* ================= paint ================= */
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (a, b, d) => hash(xi + a, yi + b, zi + d);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, f, o = 4) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(p.x * f + i * 17.3, p.y * f + i * 5.1, p.z * f - i * 9.7); n += a; a *= 0.55; f *= 2.1; } return s / n; };
// a colour is [r, g, b, roughness]
const mix = (c, d, t) => { for (let i = 0; i < d.length; i++) c[i] += (d[i] - c[i]) * t; return c; };
const shade = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; return c; };
const line = (d, w) => 1 - sm(w * 0.4, w, Math.abs(d));

const BLUE = [13, 34, 86, 0.27], BLACK = [22, 22, 24, 0.6], STRAP_C = [66, 69, 75, 0.45], STEEL = [168, 172, 176, 0.35], HOLE = [6, 6, 8, 0.9];
const RUST = [120, 62, 32, 0.92], RUST_D = [66, 37, 24, 0.92], SOOT = [20, 15, 13, 0.95], SCORCH = [84, 50, 28, 0.85], LIME = [206, 199, 178, 0.95];

// ---- first pass: as it left the shop. Every place gives a point in space and what lies there
const CLEAN = {
  enamel(p, r) { // body and lid
    const c = BLUE.slice();
    // spout collar, painted where the spout meets the wall
    const rel = p.clone().sub(TIP), along = rel.dot(SDIR), off = rel.addScaledVector(SDIR, -along).length(), here = lerp(R_TIP, R_ROOT, -along / S_LEN);
    if (p.x > 0.03 && p.y < 0.115) { mix(c, [6, 14, 40], line(off - here - 0.0015, 0.0055) * 0.75); mix(c, [58, 88, 156], line(off - here - 0.0060, 0.0035) * 0.45); }
    if (r < 0.080 && p.y > 0.1) { // the lid: a dark gap, a lit lip, a dark foot for the knob
      mix(c, [5, 10, 30], line(r - 0.0570, 0.0048) * 0.9);
      mix(c, [70, 104, 176], line(r - 0.0515, 0.0034) * 0.6);
      mix(c, [6, 15, 42], line(r - 0.0445, 0.0060) * 0.35);
      mix(c, [8, 16, 44], (1 - sm(0.012, 0.021, r)) * 0.6);
      mix(c, BLACK, 1 - sm(0.0118, 0.0130, r));
    }
    // rivet plates under the handle's feet
    const ax = Math.abs(p.x) - 0.0755, plate = Math.max(Math.abs(ax) / 0.0125, Math.abs(p.z) / 0.0165);
    if (p.y > 0.08 && plate < 1.3) {
      mix(c, [6, 14, 40], (1 - sm(1.0, 1.28, plate)) * 0.7);
      mix(c, STRAP_C, 1 - sm(0.94, 1.02, plate));
      const d = Math.hypot(ax - 0.004, Math.abs(p.z) - 0.0115);
      mix(c, [28, 29, 32], (1 - sm(0.0030, 0.0042, d)) * 0.7); mix(c, STEEL, 1 - sm(0.0022, 0.0029, d));
    }
    return c;
  },
  base: () => [120, 122, 124, 0.5],
  spout(t) { const c = BLUE.slice(); return mix(c, [66, 98, 168], line(t - 0.955, 0.03) * 0.4); },
  mouth: (d) => { const c = mix(BLUE.slice(), [56, 86, 152], line(d - 0.86, 0.10) * 0.5); return mix(c, HOLE, 1 - sm(0.70, 0.76, d)); },
  cap(d, x, y) { const c = STEEL.slice(); shade(c, 1 - 0.35 * line(d - 0.72, 0.08)); for (let i = 0; i < 6; i++) mix(c, HOLE, 1 - sm(0.09, 0.13, Math.hypot(x - 0.42 * Math.cos(i * TAU / 6), y - 0.42 * Math.sin(i * TAU / 6)))); return mix(c, HOLE, 1 - sm(0.13, 0.17, d)); },
  knob: (v) => mix(BLACK.slice(), [58, 58, 62, 0.45], line(v - 0.62, 0.12) * 0.5),
  handle(u) {
    const e = Math.min(u, 1 - u), start = archU(GRIP), c = e < start ? STRAP_C.slice() : BLACK.slice();
    mix(c, STEEL, 1 - sm(0.0065, 0.0085, Math.abs(e - start - 0.008)));
    return mix(c, [4, 4, 5], line(e - start - 0.0185, 0.004) * 0.8);
  },
};

// ---- second pass: the years. Heavy in a few places, nothing anywhere else
const onBody = (deg, y) => spin(radiusAt(y), y, deg * DEG);
const CHIPS = [[onBody(108, 0.086), 0.0170, 0.036], [onBody(124, 0.074), 0.0065, 0.014], [onBody(278, 0.080), 0.0135, 0.034], [onBody(292, 0.088), 0.0050, 0], [spin(0.0535, 0.119, 62 * DEG), 0.0075, 0.016]];
const rust = (p) => shade(mix(RUST_D.slice(), RUST, sm(0.38, 0.62, fbm(p, 120))), 0.88 + 0.24 * noise(p.x * 600, p.y * 600, p.z * 600));
const lime = (p) => shade(mix(LIME.slice(), [158, 134, 98], sm(0.45, 0.75, fbm(p, 200))), 0.9 + 0.16 * noise(p.x * 500, p.y * 500, p.z * 500));
const WEAR = {
  enamel(c, p) {
    for (const [m, size, run] of CHIPS) {
      const d0 = p.distanceTo(m), dy = m.y - p.y;
      if (d0 > size * 2 + run) continue;
      if (run && dy > 0) { // a brown run straight down the wall
        let turn = Math.atan2(p.z, p.x) - Math.atan2(m.z, m.x); turn = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * Math.hypot(p.x, p.z);
        const w = size * 0.6 * (1 - 0.6 * dy / run) * (0.5 + noise(p.x * 150, 3, p.z * 150));
        mix(c, SCORCH, (1 - sm(w * 0.3, w, turn)) * (1 - sm(run * 0.4, run, dy)) * 0.75);
      }
      const d = d0 + (fbm(p, 120) - 0.5) * size * 1.6;
      mix(c, [128, 138, 158, 0.6], (1 - sm(size + 0.0004, size + 0.0020, d)) * 0.4); // the broken edge of the enamel
      mix(c, rust(p), 1 - sm(size - 0.0006, size + 0.0008, d));
    }
    // scorch climbing from the flame, higher on one side
    const a = Math.atan2(p.z, p.x), high = 0.018 + 0.030 * Math.pow(fbm(V(p.x, 0, p.z), 26, 3), 1.6) + 0.010 * Math.max(0, Math.cos(a - 1.2)), h = p.y + (fbm(p, 75) - 0.5) * 0.024;
    if (p.y < 0.075) {
      mix(c, SCORCH, (1 - sm(high - 0.004, high + 0.011, h)) * 0.8);
      mix(c, SOOT, (1 - sm(high - 0.014, high + 0.001, h)) * 0.96);
      mix(c, rust(p), (1 - sm(0.002, 0.008, p.y + (fbm(p, 120) - 0.5) * 0.014)) * 0.75);
    }
    // what ran down below the spout
    const w = Math.abs(p.z + (noise(p.y * 90, 2, 5) - 0.5) * 0.006);
    if (p.x > 0.09 && p.y < 0.056) mix(c, lime(p), (1 - sm(0.003, 0.007, w)) * sm(0.020, 0.030, p.y) * 0.75);
  },
  base(c, p) { mix(c, SOOT, sm(0.25, 0.5, fbm(p, 30)) * 0.9); mix(c, rust(p), sm(0.5, 0.62, fbm(p, 45)) * 0.8); },
  spout(c, t, p, under) {
    const edge = t + (fbm(p, 95) - 0.5) * 0.22;
    mix(c, lime(p), sm(0.80, 0.87, edge));
    mix(c, lime(p), (1 - sm(0.03, 0.08, under + (noise(t * 14, 1, 1) - 0.5) * 0.05)) * sm(0.15, 0.6, t) * 0.8); // the drip along the underside
  },
  mouth(c, d, p) { mix(c, lime(p), sm(0.62, 0.74, d + (fbm(p, 90) - 0.5) * 0.14)); },
  cap(c, d, p) { mix(c, rust(p), sm(0.52, 0.66, fbm(p, 70) + 0.14 * sm(0.6, 1, d) - 0.05)); },
  knob() {},
  handle(c, u, p) {
    const e = Math.min(u, 1 - u);
    mix(c, rust(p), (1 - sm(0.085, 0.125, e + (fbm(p, 60) - 0.5) * 0.09)) * 0.9); // the straps' feet
    mix(c, rust(p), (1 - sm(0.010, 0.020, Math.abs(e - archU(GRIP) + 0.006) + (fbm(p, 90) - 0.5) * 0.03)) * 0.8); // where the grip holds water
  },
};

// ---- third pass: one thing that happened. Only the kinds that mark the enamel
const FRESH = [134, 137, 140, 0.45];
const HIT = onBody(66, 0.068), CREASE = [[onBody(122, 0.064), 0.0085], [onBody(141, 0.072), 0.0120], [onBody(170, 0.088), 0.0130], [onBody(105, 0.098), 0.0060]];
const bare = (c, p, d, size) => { // enamel knocked off to clean steel
  mix(c, [6, 10, 24, 0.7], (1 - sm(size + 0.0008, size + 0.0034, d)) * 0.8);
  mix(c, shade(FRESH.slice(), 0.75 + 0.4 * fbm(p, 160)), 1 - sm(size - 0.0005, size + 0.0007, d));
};
const DAMAGE = {
  paint(c, p) { // a hard knock: a shallow dent drawn as light and dark, its enamel starred
    const d0 = p.distanceTo(HIT); if (d0 > 0.05) return;
    const a = Math.atan2(p.z, p.x) - 66 * DEG, x = a * 0.1, y = p.y - HIT.y, R = 0.032, ang = Math.atan2(y, x);
    const rim = Math.exp(-Math.pow((d0 - R) / 0.0050, 2)), bowl = 1 - sm(R * 0.55, R, d0);
    mix(c, [3, 9, 28, 0.6], bowl * clamp(0.30 + 0.8 * y / R) * 0.85); mix(c, [70, 98, 168, 0.6], bowl * clamp(-0.15 - 1.1 * y / R) * 0.7); // light from above: dark under the upper edge, lit at the lower
    mix(c, [64, 92, 160, 0.4], rim * clamp(0.9 * y / R - 0.1) * 0.5); mix(c, [4, 10, 30, 0.6], rim * clamp(-0.9 * y / R - 0.1) * 0.5);
    for (let i = 0; i < 7; i++) { // cracks running out from the knock
      const w = i * TAU / 7 + 0.7 * hash(i, 3, 1) + 0.3 * Math.sin(d0 * 200 + i * 2), far = 0.020 + 0.020 * hash(i, 5, 2), off = Math.abs(Math.atan2(Math.sin(ang - w), Math.cos(ang - w))) * d0;
      mix(c, [8, 9, 14, 0.8], (1 - sm(0.0004, 0.0013, off)) * (1 - sm(far * 0.7, far, d0)) * 0.9);
    }
    bare(c, p, Math.hypot(x + 0.006, (y + 0.004) * 1.3) + (fbm(p, 130) - 0.5) * 0.020, 0.0068); // one flake off
  },
  bent(c, p) { // the hollow in shade, a lit fold along its lower edge, enamel sprung off along it
    const az = Math.atan2(p.z, p.x) / DEG, deg = az < 0 ? az + 360 : az, over = sm(98, 122, deg) * (1 - sm(196, 220, deg)), fold = p.y - 0.056 - 0.010 * (1 - over) + (fbm(p, 60, 3) - 0.5) * 0.010;
    mix(c, [2, 6, 22, 0.7], over * sm(0, 0.004, fold) * (1 - sm(0.030, 0.056, fold)) * 0.72);
    mix(c, [110, 138, 206, 0.35], over * line(fold + 0.003, 0.0040) * 0.7);
    mix(c, [6, 7, 10, 0.9], over * line(fold - 0.0008 - (noise(deg * 0.35, 2, 7) - 0.5) * 0.006, 0.0018) * 0.9);
    for (const [m, size] of CREASE) { const d = p.distanceTo(m); if (d < size * 3) bare(c, p, d + (fbm(p, 110) - 0.5) * size * 1.6, size); } },
  open(c, p) { // enamel gone along both sides of the split
    const a = (Math.atan2(p.z, p.x) - 54 * DEG) * 0.1, y = p.y; if (Math.abs(a) > 0.05 || p.y > 0.114) return;
    const q = clamp(1 - Math.abs(y - 0.049) / 0.040), d = Math.abs(a - (y - 0.049) * 0.2) - 0.015 * q + 0.03 * sm(0.032, 0.040, Math.abs(y - 0.049)) + (fbm(p, 110) - 0.5) * 0.013;
    bare(c, p, d, 0.0065);
    const wig = (noise(y * 130, 4, 9) - 0.5) * 0.012, up = sm(0.082, 0.088, y) * (1 - sm(0.104, 0.112, y)); // the crack runs on above the split
    mix(c, [6, 7, 10, 0.9], (1 - sm(0.0010, 0.0024, Math.abs(a - 0.0100 - wig))) * up);
  },
};

const cache = {};
function maps(clean, damage) {
  const hurt = DAMAGE[damage], name = `${clean} ${hurt ? damage : ""}`;
  if (cache[name]) return cache[name];
  const make = () => { const cv = document.createElement("canvas"); cv.width = cv.height = 1024; const g = cv.getContext("2d"); return { cv, g, img: g.createImageData(1024, 1024) }; };
  const col = make(), rgh = make();
  for (let i = 0; i < 1024 * 1024; i++) { col.img.data.set([13, 34, 86, 255], i * 4); rgh.img.data.set([255, 90, 0, 255], i * 4); }
  const region = (name, fn) => {
    const [x0, y0, w, h] = RG[name];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = fn(clamp((x - 1) / (w - 3)), clamp(1 - (y - 1) / (h - 3))), o = ((y0 + y) * 1024 + x0 + x) * 4;
      shade(c, 0.97 + 0.06 * hash(x0 + x >> 1, y0 + y >> 1, 7));
      col.img.data.set([c[0], c[1], c[2], 255], o); rgh.img.data.set([255, c[3] * 255, 0, 255], o);
    }
  };
  const wear = (part, c, ...rest) => { if (!clean) WEAR[part](c, ...rest); if (hurt && part === "enamel") hurt(c, rest[0]); return c; };
  region("wall", (u, v) => {
    const s = v * WALL; let j = 0; while (j < 6 && s > ARC[j + 1]) j++;
    const t = (s - ARC[j]) / (ARC[j + 1] - ARC[j]), r = lerp(PROFILE[j][0], PROFILE[j + 1][0], t), p = spin(r, lerp(PROFILE[j][1], PROFILE[j + 1][1], t), u * TAU);
    return wear("enamel", CLEAN.enamel(p, r), p);
  });
  region("top", (u, v) => { const x = (u - 0.5) * 2 * TOP_R, z = (0.5 - v) * 2 * TOP_R, r = Math.hypot(x, z), p = V(x, heightAt(r), z); return wear("enamel", CLEAN.enamel(p, r), p); });
  region("lip", (u, v) => { const p = spin(0.0535, lerp(0.1165, 0.1232, v), u * TAU), c = mix(BLUE.slice(), [70, 104, 176], sm(0.6, 0.95, v) * 0.6); return wear("enamel", mix(c, [5, 10, 26], (1 - sm(0.2, 0.55, v)) * 0.8), p); });
  region("base", (u, v) => wear("base", CLEAN.base(), V((u - 0.5) * 0.22, 0, (0.5 - v) * 0.22)));
  region("spout", (u, v) => { const a = u * TAU, p = V(Math.cos(a) * 0.02, v * 0.107, Math.sin(a) * 0.02); return wear("spout", CLEAN.spout(v), v, p, Math.min(u, 1 - u)); });
  region("mouth", (u, v) => { const x = (u - 0.5) * 2.24, y = (v - 0.5) * 2.24, d = Math.hypot(x, y); return wear("mouth", CLEAN.mouth(d), d, V(x * 0.016, y * 0.016, 0.3)); });
  region("cap", (u, v) => { const x = (u - 0.5) * 2.4, y = (v - 0.5) * 2.4, d = Math.hypot(x, y); return wear("cap", CLEAN.cap(d, x, y), d, V(x * 0.0185, y * 0.0185, 0.7)); });
  region("knob", (u, v) => CLEAN.knob(v));
  region("handle", (u, v) => { const a = v * TAU; return wear("handle", CLEAN.handle(u), u, V(u * 0.36, Math.cos(a) * 0.01, Math.sin(a) * 0.01)); });
  region("inside", (u, v) => { // dark blue enamel, a lit rim, a chalky tide line, black at the bottom
    const p = spin(0.05, v * 0.11, u * TAU), c = mix([8, 11, 20, 0.7], [22, 36, 72, 0.5], sm(0.5, 1, v));
    if (!clean) mix(c, lime(p), (1 - sm(0.05, 0.12, Math.abs(v - 0.60 + (fbm(p, 40) - 0.5) * 0.12))) * 0.45);
    mix(c, [96, 128, 200], sm(0.955, 0.985, v) * 0.8);
    return mix(c, HOLE, 1 - sm(0.20, 0.62, v));
  });
  region("torn", (u, v) => { const p = V(u * 0.03, v * 0.07, 0.4), c = shade(FRESH.slice(), 0.55 + 0.5 * fbm(p, 120)); if (!clean) mix(c, rust(p), sm(0.42, 0.6, fbm(p, 70)) * 0.8); return mix(c, [196, 198, 200], sm(0.80, 0.93, u) * 0.6) && shade(c, 0.35 + 0.65 * sm(0.05, 0.45, u)); });
  region("snapped", (u, v) => shade([78, 78, 82, 0.9], 0.8 + 0.5 * hash(u * 9 | 0, v * 9 | 0, 4)));
  const texture = (m) => { m.g.putImageData(m.img, 0, 0); const t = new THREE.CanvasTexture(m.cv); t.anisotropy = 8; return t; };
  const map = texture(col), roughnessMap = texture(rgh);
  map.colorSpace = THREE.SRGBColorSpace;
  return (cache[name] = { map, roughnessMap });
}

/* ================= one step ================= */
export const steps = ["far", "lowest", "one up", "two up"];
export const shared = ["paint", "bent", "missing", "cut", "open"]; // the same with no new texture: only the shared sheet and the kettle's own
export const damages = ["paint", "bent", "missing", "cut", "open"]; // all but "paint" work on the lowest step only

export default function make(step = "lowest", opts = {}) {
  const damage = opts.damage, way = opts.shared && damage;
  const group = new THREE.Group(), set = { ...maps(!!opts.clean, way ? null : damage), roughness: 1, metalness: 0 };
  let st = STEPS[step];
  if (!st) throw new Error(`no step called ${step}`);
  if (damage && damage !== "paint" && step !== "lowest") throw new Error(`"${damage}" damage is only built on the lowest step`);
  if (damage === "missing") st = { ...st, crown: null, hollow: true, rings: [...st.rings, STEPS["one up"].rings[3]] }; // the lid is gone
  group.name = "stovetop kettle";
  const solid = new THREE.MeshStandardMaterial(set), sheet = new THREE.MeshStandardMaterial({ ...set, side: THREE.DoubleSide });
  const add = (name, geo, mat = solid) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const dome = add("dome body", body(st, damage, !!way), st.sheet ? sheet : solid);
  const [over, cut] = way ? sharedDamage(way, st, dome.geometry) : [];
  if (way === "bent" || way === "missing") { // shade, multiplied into the kettle's own texture at chosen corners: down in the dent, or inside
    const p = dome.geometry.attributes.position, m = dome.geometry.attributes.normal, shade = [];
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), inside = p.getX(i) * m.getX(i) + p.getZ(i) * m.getZ(i) < -0.001 || (y < 0.02 && m.getY(i) > 0.9);
      const c = way === "missing" ? (inside ? (y > 0.1 ? 0.55 : 0.03) : 1) : y > 0.060 && y < 0.075 ? 0.16 : y > 0.075 && y < 0.090 ? 0.35 : y > 0.110 && y < 0.122 ? 0.5 : 1;
      shade.push(c, c, c);
    }
    dome.geometry.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3));
    dome.material = solid.clone(); dome.material.vertexColors = true;
  }
  if (damage === "open" && !way) add("dome body, torn edges", petals(st), sheet);
  dome.updateMatrixWorld();
  add("spout", spout(st, dome), st.sheet ? sheet : solid);
  const arch = new Part();
  const thick = (d) => (Array.isArray(d) ? [0.0135, 0.0100] : typeof d === "string" || d < GRIP || d > 180 - GRIP ? STRAP : HOLD);
  if (damage === "cut") { // the grip snapped through; its strap sprung outward
    bar(arch, ["right", [0.107, 0.160, 0.235]], st.section, () => STRAP, false, { snap: [0.004, -0.003, 0.002], broken: way && [cut, "bare metal"] });
    bar(arch, [43, 61, 119, 168, "left"], st.section, thick, false, { snap: [0.011, -0.004, 0.003], first: true, broken: way && [cut, "bare plastic"] });
  } else if (st.arch) bar(arch, st.arch, st.section, thick, false, { vee: st.vee });
  else for (const places of [st.strap, mirrored(st.strap).reverse()]) bar(arch, places, st.section, () => STRAP, false);
  const handle = arch.geo();
  if (damage === "bent") handle.translate(-FOOT.x, -FOOT.y, 0).rotateZ(13 * DEG).rotateX(-9 * DEG).translate(FOOT.x, FOOT.y, 0); // it follows its foot down
  add("handle arch", handle, st.sheet ? sheet : solid);
  if (st.grip) { const g = new Part(); bar(g, st.grip, st.section, () => HOLD, true); add("handle grip", g.geo()); }
  if (st.lid) add("lid", lid(st));
  if (st.knob) add("lid knob", knob(st));
  if (st.cap) add("whistle cap", cap(st), sheet);
  if (way && over.i.length) { // see-through marks throw no shadow, even where the stage turns shadows on for every mesh: without this the whole square darkens the wall under it
    const m = add("damage, over", over.geo(), material("blend"));
    m.castShadow = false; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthWrite: false, colorWrite: false });
  }
  if (way && cut.i.length) add("damage, solid", cut.geo(), material("cut"));
  return group;
}
