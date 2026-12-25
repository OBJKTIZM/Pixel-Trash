import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bike helmet, worked in millimetres: local +Z is the brow, -Z the tail.
// Every pixel of the texture is painted from its real 3D place, so nothing stretches.

const TAU = Math.PI * 2, SIZE = 512, SS = 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (dy, dz) => lerp(hash(X, Y + dy, Z + dz), hash(X + 1, Y + dy, Z + dz), u);
  return lerp(lerp(l(0, 0), l(1, 0), v), lerp(l(0, 1), l(1, 1), v), w);
}
const fbm = (p, s) => noise(p[0] / s, p[1] / s, p[2] / s) * 0.55 + noise(p[0] / s * 2.1 + 7, p[1] / s * 2.1, p[2] / s * 2.1) * 0.28
  + noise(p[0] / s * 4.3, p[1] / s * 4.3 + 3, p[2] / s * 4.3) * 0.17;

// ---------- outline ----------
// A ring: F brow length, B tail length, W half width, heights at brow, side, tail.
function ring(n, F, B, W, yf, ys, yb, z0 = 0) {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t);
    const pinch = c < 0 ? 1 - 0.27 * c * c : 1 + 0.04 * c * c;
    return { p: i / n, t, pos: [W * s * pinch, lerp(ys, c > 0 ? yf : yb, c * c), z0 + c * (c > 0 ? F : B)] };
  });
}
const at = (r, p) => {                     // point on a ring's straight sides
  const f = p * r.length, i = Math.floor(f), a = r[i % r.length], b = r[(i + 1) % r.length], k = f - i;
  return { p, t: p * TAU, pos: mix3(a.pos, b.pos, k), ch: a.ch && [lerp(a.ch[0], b.ch[0], k), lerp(a.ch[1], b.ch[1], k)], r: a.r === undefined ? 0 : lerp(a.r, b.r, k) };
};
const between = (a, b, k) => ({ p: a.p, t: a.t, pos: mix3(a.pos, b.pos, k), ch: [lerp(a.ch[0], b.ch[0], k), lerp(a.ch[1], b.ch[1], k)] });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const setChart = (r, prev, add) => r.forEach((v) => {
  const q = prev.length === 1 ? prev[0] : at(prev, v.p);
  v.r = (q.r || 0) + (add ?? dist(v.pos, q.pos));
  v.ch = [Math.cos(v.t) * v.r, -Math.sin(v.t) * v.r];
});

// ---------- slots: six teardrops, wide at the brow, thin at the tail ----------
const SLOTS = [[0.25, 98, -92, 11.5], [0.72, 92, -108, 12], [1.2, 74, -100, 9.5]];
function slot(x, y, z) {
  const dy = y - 45, R = Math.hypot(x, dy), a = Math.abs(Math.atan2(x, dy));
  let best = [99, 0, 1];
  for (const [c, z0, z1, w] of SLOTS) {
    const zc = clamp(z, z1, z0), t = (z0 - zc) / (z0 - z1);
    const r = t < 0.22 ? lerp(w * 0.62, w, Math.sin((t / 0.22) * Math.PI / 2)) : lerp(w, 2.4, ((t - 0.22) / 0.78) ** 1.25);
    const lat = (a - c) * R, d = Math.hypot(lat, z - zc) - r;
    if (d < best[0]) best = [d, lat, r];      // lat > 0 is the lower side of the slot
  }
  return best;
}
// The crack: rim to the lowest slot, near side, in straight little runs.
const CRACK = [[44, -5], [53, -10], [59, -12], [67, -20], [73, -22], [82, -31], [92, -37]];
function crack(x, y, z) {
  if (x > 0 || Math.atan2(-x, y - 45) < 1.2) return 99;
  let d = 99;
  for (let i = 0; i < CRACK.length - 1; i++) {
    const [ay, az] = CRACK[i], [by, bz] = CRACK[i + 1];
    const k = clamp(((y - ay) * (by - ay) + (z - az) * (bz - az)) / ((by - ay) ** 2 + (bz - az) ** 2));
    d = Math.min(d, Math.hypot(y - lerp(ay, by, k), z - lerp(az, bz, k)) - lerp(0.75, 0.05, (i + k) / 6));
  }
  return d;
}

// ---------- paint: returns [r, g, b, height] ----------
const OCHRE = hex(0x716144), BLEACH = hex(0x968c74), SOIL = hex(0x463c30), FOAM = hex(0x8b867a), DARK = hex(0x1f1c19), BLACK = hex(0x252423);
const paint = {
  shell(p, h) {
    const [x, y, z] = p, n = fbm(p, 46), f = fbm(p, 11), [d, lat, r] = slot(x, y, z);
    let c = mix3(OCHRE, BLEACH, smooth(88, 155, y + (n - 0.5) * 60) * 0.95), H = 0;
    c = c.map((v) => v * (0.93 + n * 0.14));
    // soil gathers along the rim and thins upward, raggedly
    const film = smooth(40, 3, h + (n - 0.5) * 44 + (f - 0.5) * 20);
    c = mix3(c, SOIL, film * 0.8);
    // edge tape round the shell's foot
    if (h < 6) { c = mix3(c, [58, 50, 38], 0.5 * smooth(6, 5, h)); H -= 0.3 * smooth(6, 5, h); }
    c = mix3(c, [150, 138, 108], 0.25 * smooth(1.4, 0.3, Math.abs(h - 7)));
    // soil round the slots, then the slot itself
    const near = smooth(9, 0, d + (f - 0.5) * 11);
    c = mix3(c, SOIL, near * 0.5);
    if (d < 1) {
      const q = clamp((1 - d) / 4), lower = smooth(-0.1, 0.5, lat / r), depth = -d;
      // the lower wall catches light, the upper one is in shade, and foam bridges cross deep down
      const wall = smooth(0.0, 0.45, lat / r) * smooth(r * 0.95, r * 0.35, depth);
      const end = smooth(10, 1, depth) * smooth(-10, -30, z) * 0.35;
      const bridge = Math.max(...[38, -34].map((b) => smooth(7.5, 5, Math.abs(z - b - lat * 0.35)))) * smooth(1.5, 4, depth);
      let s = mix3(DARK, mix3(FOAM, SOIL, 0.62), bridge * smooth(-0.9, 0.7, lat / r) * 0.8);
      s = mix3(s, mix3(FOAM, SOIL, 0.12 + f * 0.5), Math.max(wall * 0.95, end));
      c = mix3(c, s, smooth(1, -0.6, d)); H -= 1.6 * q;
    } else if (lat > 0) c = mix3(c, [150, 139, 112], 0.2 * smooth(6, 1, d));  // light catches the lower lip
    const k = crack(x, y, z);
    if (d > 0) { c = mix3(c, SOIL, 0.4 * smooth(6, 0, k + (f - 0.5) * 4)); c = mix3(c, DARK, smooth(0.6, -0.3, k)); H -= smooth(0.8, -0.4, k); }
    return [...c, H];
  },
  foam(p, h) {
    const n = fbm(p, 38), f = fbm(p, 9), b = noise(p[0] / 2.6, p[1] / 2.6, p[2] / 2.6);
    let c = FOAM.map((v) => v * (0.9 + n * 0.16 + (b - 0.5) * 0.07));
    c = mix3(c, SOIL, 0.85 * smooth(24, -1, Math.min(p[1], 33 - h) + (n - 0.5) * 34 + (f - 0.5) * 18));
    c = mix3(c, DARK, 0.7 * smooth(5.5, 0, h));                                   // shade under the shell
    return [...c, b * 0.35];
  },
  bite(p) {
    const b = noise(p[0] / 3.4, p[1] / 3.4, p[2] / 3.4), n = fbm(p, 14);
    let c = mix3(FOAM.map((v) => v * (0.86 + b * 0.26)), SOIL, 0.15 + 0.35 * n);
    return [...c, b * 1.3];
  },
  inner(p) {
    const [x, y, z] = p, n = fbm(p, 40), f = fbm(p, 13), [d] = slot(x * 1.28, 45 + (y - 45) * 1.28, z * 1.36);
    let c = FOAM.map((v) => v * (0.98 + n * 0.14) * lerp(1, 0.62, smooth(20, 134, y)));   // softly darker toward the top
    c = mix3(c, SOIL, 0.12 + 0.4 * smooth(42, 0, y + (n - 0.5) * 30));
    // two thin worn pads between the slots, only a little darker than the foam
    const px = Math.abs(x) - 21, pz = Math.max(0, Math.abs(z + 4) - 30), pad = Math.hypot(px, pz) - 4.5 + (f - 0.5) * 2;
    c = mix3(c, [70, 67, 62], 0.45 * smooth(2.5, -1.5, pad) * smooth(100, 115, y));
    c = mix3(c, DARK, 0.72 * smooth(4, -5, d));                                            // the slots, from inside
    return [...c, 0];
  },
  strap(p, h, uv) {                                                              // uv: mm along, mm across
    const [u, v] = uv, rib = Math.sin(v * 2.1), n = fbm(p, 24);
    const weave = 0.5 + 0.5 * Math.sin(u * 1.7 + (rib > 0 ? Math.PI : 0));
    let c = BLACK.map((q) => q * (0.86 + weave * 0.24 + n * 0.12));
    c = mix3(c, SOIL, 0.1 + 0.3 * smooth(0.45, 0.75, n));
    if (Math.abs(v) > 7) c = c.map((q) => q * 1.13);
    return [...c, weave * 0.4];
  },
  buckle(p, h, uv) {
    const n = fbm(p, 12); let c = mix3(BLACK.map((v) => v * 1.2), SOIL, 0.1 + n * 0.25);
    const [l, w] = uv, slit = Math.max(Math.abs(l - 2) - 1.4, Math.abs(w) - 7.5);                 // where the strap threads through
    c = mix3(c, [20, 19, 18], smooth(0.6, -0.4, slit));
    return [...mix3(c, [84, 81, 76], 0.5 * smooth(1, 0.2, Math.abs(l - 9)) * smooth(9.5, 7.5, Math.abs(w))), 0];
  },
};

export default function make() {
  // ---------- rings, crown to rim ----------
  const apex = { p: 0, t: 0, pos: [0, 165, -4], ch: [0, 0], r: 0 };
  const crown = ring(8, 42, 42, 32, 161, 160.5, 159.5, -4);
  const top = ring(16, 91, 90, 68, 143, 144.5, 137);
  const upper = ring(16, 128, 127, 95.5, 108, 116, 104);
  const wide = ring(16, 142, 148, 107.5, 61, 74, 66);
  const edge = ring(16, 139, 138, 104.5, 33, 50, 39);
  const footY = (t) => Math.max(0, 24 * Math.abs(Math.sin(t)) ** 3 - 1.4);
  const foot = ring(16, 126, 112, 92, 0, 0, 0), lip = ring(16, 105, 92, 74, 0, 0, 0);
  foot.forEach((v) => (v.pos[1] = footY(v.t)));
  lip.forEach((v) => (v.pos[1] = footY(v.t) + 1.5));
  const in1 = ring(8, 90, 82, 65, 92, 95, 90), in2 = ring(8, 46, 46, 34, 134, 134, 134);

  setChart(crown, [apex]); setChart(top, crown); setChart(upper, top); setChart(wide, upper); setChart(edge, wide); setChart(foot, edge);
  const lipOut = lip.map((v) => ({ ...v })); setChart(lipOut, foot, 13);
  setChart(in2, [{ pos: [0, 134, 0], r: 0 }]); setChart(in1, in2); setChart(lip, in1);

  // ---------- the bite: seven points take the place of one rim corner ----------
  const BITE = [[-0.62, 0], [-0.54, 13], [-0.3, 22.5], [0.02, 25.5], [0.32, 21], [0.5, 12], [0.58, 0]], K = 14;
  const biteOut = BITE.map(([o, up]) => { const p = (K + o) / 16, a = at(foot, p), b = at(edge, p); return between(a, b, up / (b.pos[1] - a.pos[1])); });
  const biteIn = BITE.map(([o, up]) => { const p = (K + o * 0.86) / 16, a = at(lip, p), b = at(in1, p); return between(a, b, up * 0.86 / (b.pos[1] - a.pos[1])); });
  const biteInOut = biteIn.map((v, i) => ({ ...v, ch: [biteOut[i].ch[0] + Math.cos(v.t) * 13, biteOut[i].ch[1] - Math.sin(v.t) * 13] }));
  const splice = (r, b) => [...r.slice(0, K), ...b, ...r.slice(K + 1)];

  // ---------- parts ----------
  const parts = [];
  function part(kind, verts, tris, ref) {
    // turn every triangle the right way round
    const V = (i) => new THREE.Vector3(...verts[i].pos), idx = [];
    for (const [a, b, c] of tris) {
      const A = V(a), n = V(b).sub(A).cross(V(c).sub(A)), m = V(a).add(V(b)).add(V(c)).divideScalar(3);
      idx.push(...(!ref || n.dot(ref(m)) >= 0 ? [a, b, c] : [a, c, b]));
    }
    parts.push({ kind, verts, idx });
  }
  function zip(A, B, open) {                 // joins two rings, whatever their counts
    const nA = A.length, nB = B.length, eA = open ? nA - 1 : nA, eB = open ? nB - 1 : nB, out = [];
    const pa = (i) => (i >= nA ? 1 : A[i].p), pb = (j) => (j >= nB ? 1 : B[j].p);
    let i = 0, j = 0;
    while (i < eA || j < eB) {
      const goA = j >= eB || (i < eA && pa(i + 1) <= pb(j + 1) + 1e-6);
      if (goA) { out.push([i % nA, nA + (j % nB), (i + 1) % nA]); i++; }
      else { out.push([i % nA, nA + (j % nB), nA + ((j + 1) % nB)]); j++; }
    }
    return out;
  }
  const away = (y) => (m) => new THREE.Vector3(m.x, m.y - y, m.z), toward = (y) => (m) => new THREE.Vector3(-m.x, y - m.y, -m.z);
  const off = (tris, a, b, nA) => tris.map((t) => t.map((i) => (i < nA ? a + i : b + i - nA)));

  // shell
  edge.forEach((v) => (v.h = 0));
  [top, crown, [apex]].forEach((r) => r.forEach((v) => (v.h = 90)));
  wide.forEach((v, i) => (v.h = edge[i].r - v.r)); upper.forEach((v, i) => (v.h = edge[i].r - v.r));
  part("shell", [apex, ...crown, ...top, ...upper, ...wide, ...edge], [
    ...crown.map((_, i) => [0, 1 + i, 1 + ((i + 1) % 8)]),
    ...off(zip(crown, top), 1, 9, 8), ...off(zip(top, upper), 9, 25, 16), ...off(zip(upper, wide), 25, 41, 16), ...off(zip(wide, edge), 41, 57, 16)], away(50));

  // foam band, resting face, bite, hollow
  const footB = splice(foot, biteOut), lipB = splice(lip, biteIn);
  part("foam", [...edge.map((v) => ({ ...v, h: 0 })), ...footB.map((v) => ({ ...v, h: at(edge, v.p).pos[1] - v.pos[1] }))], zip(edge, footB), away(60));
  const turn = (r) => [...r.slice(K + 1), ...r.slice(0, K).map((v) => ({ ...v, p: v.p + 1 }))];
  const rimA = [biteOut[6], ...turn(foot), { ...biteOut[0], p: biteOut[0].p + 1 }], rimB = [biteInOut[6], ...turn(lipOut), { ...biteInOut[0], p: biteInOut[0].p + 1 }];
  const strip = (n) => Array.from({ length: n - 1 }, (_, i) => [[i, i + 1, n + i], [i + 1, n + i + 1, n + i]]).flat();
  part("foam", [...rimA, ...rimB].map((v) => ({ ...v, h: 30 })), strip(rimA.length), () => new THREE.Vector3(0, -1, 0));
  const mid = new THREE.Vector3(...at(foot, K / 16).pos).setY(-2);
  part("bite", [...biteOut, ...biteInOut], strip(7), (m) => mid.clone().sub(m));
  part("inner", [...lipB, ...in1, ...in2], [
    ...zip(lipB, in1), ...off(zip(in1, in2), 22, 30, 8),
    ...[1, 2, 3, 4, 5, 6].map((i) => [30, 30 + i, 31 + i])], toward(50));

  // ---------- straps: flat webbing, 18 mm, one surface seen from both sides ----------
  function strap(path, row) {
    const verts = [], tris = []; let u = 0;
    path.forEach(([x, y, z, tilt = 0], i) => {
      const a = path[i < 2 ? 1 : i - 1], b = path[i < 2 ? 3 : Math.min(i + 1, path.length - 1)];
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L;
      if (i) u += dist([x, y, z], path[i - 1]);
      const up = Math.sin(tilt) * 9, w = Math.cos(tilt) * 9, yy = Math.max(y, 1 + Math.abs(up));
      for (const s of [-1, 1]) verts.push({ pos: [x + dz * w * s, yy + up * s, z - dx * w * s], uv: [u, 9 * s], px: [150 + u * 1.02, row + 11 + s * 10] });
      if (i) { const k = i * 2; tris.push([k - 2, k - 1, k], [k - 1, k + 1, k]); }
    });
    part("strap", verts, tris, (m) => (m.y > 12 ? new THREE.Vector3(-m.x, 0, 0) : new THREE.Vector3(0, 1, 0)));
  }
  strap([[-70.5, 52, 4], [-70, 22, 4], [-79, 4, 5], [-98, 1.2, 6], [-119, 1.2, 10], [-138, 3, 20, 0.08], [-151, 6, 36, 0.16], [-157, 4, 55, 0.24], [-159, 1.2, 76, 0.24], [-157, 1.2, 97, 0.1], [-152, 1.2, 118], [-144, 3, 139]], 410);
  strap([[70.5, 52, -2], [70, 22, -2], [79, 4, -3], [98, 1.2, -6], [115, 1.2, -16], [126, 4, -33, -0.08], [130, 6, -54, -0.16], [128, 3, -77, -0.24], [121, 1.2, -100, -0.24], [109, 1.2, -122, -0.1], [92, 1.2, -141], [71, 5, -156], [47, 5, -166], [20, 1.2, -172], [-8, 1.2, -178]], 438);

  // ---------- male half of a side-release buckle: flat body, two bowed arms, thin tongue ----------
  {
    const dir = new THREE.Vector3(9, 0, 21).normalize(), side = new THREE.Vector3(dir.z, 0, -dir.x), o = new THREE.Vector3(-144, 0, 139);
    const place = ([l, w, y]) => ({ pos: o.clone().addScaledVector(dir, l).addScaledVector(side, w).setY(y).toArray(), uv: [l, w], px: [160 + (l + y) * 0.8, 487 + w * 0.8 + y * 0.6] });
    const face = (pts, tris, cen) => part("buckle", pts.map(place), tris, (m) => m.clone().sub(new THREE.Vector3(...place(cen).pos)));
    const quad = [[0, 1, 2], [0, 2, 3]], run = [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4]];
    const B = [[-3, -10, 0.2], [-3, 10, 0.2], [-3, 10, 5], [-3, -10, 5], [14, -10.5, 0.2], [14, 10.5, 0.2], [14, 10.5, 5], [14, -10.5, 5]];
    for (const q of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) face(q.map((i) => B[i]), quad, [5, 0, 2.6]);
    for (const e of [-1, 1]) {                // an arm: flat on top, its two sides meeting in a keel below
      const out = [[14, 10.5 * e, 4.8], [28, 13.6 * e, 4.8], [42, 10.8 * e, 4.4]], inn = [[14, 4.8 * e, 4.8], [28, 7.6 * e, 4.8], [42, 6.6 * e, 4.4]];
      const keel = [[14, 8.5 * e, 0.4], [28, 10.8 * e, 0.4], [42, 8.7 * e, 0.8]], cen = [28, 10.6 * e, 3];
      for (const [P, Q] of [[out, inn], [out, keel], [inn, keel]]) face([P[0], Q[0], P[1], Q[1], P[2], Q[2]], run, cen);
      face([out[2], inn[2], keel[2]], [[0, 1, 2]], cen);
    }
    face([[14, -2.4, 3], [14, 2.4, 3], [34, 1.4, 3], [34, -1.4, 3]], quad, [20, 0, 0]);
  }

  // ---------- lay the charts out on the picture ----------
  const fit = (kinds, x, y, w, h) => {
    const vs = parts.filter((q) => kinds.includes(q.kind)).flatMap((q) => q.verts), lo = [1e9, 1e9], hi = [-1e9, -1e9];
    vs.forEach((v) => [0, 1].forEach((k) => { lo[k] = Math.min(lo[k], v.ch[k]); hi[k] = Math.max(hi[k], v.ch[k]); }));
    const s = Math.min(w / (hi[0] - lo[0]), h / (hi[1] - lo[1]));
    vs.forEach((v) => (v.px = [x + (v.ch[0] - lo[0]) * s, y + (v.ch[1] - lo[1]) * s]));
  };
  // the hollow uses its own copies of the shared ring points
  parts.forEach((q) => (q.verts = q.verts.map((v) => ({ ...v }))));
  fit(["shell", "foam", "bite"], 4, 4, 504, 398);
  fit(["inner"], 4, 409, 130, 99);

  // ---------- bake ----------
  const N = SIZE * SS, acc = new Float32Array(SIZE * SIZE * 5);
  for (const q of parts) for (let t = 0; t < q.idx.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => q.verts[q.idx[t + k]]);
    const [ax, ay, bx, by, cx, cy] = [...a.px, ...b.px, ...c.px].map((v) => v * SS);
    const D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-6) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(N - 1, Math.max(ay, by, cy)); y++)
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(N - 1, Math.max(ax, bx, cx)); x++) {
        const X = x + 0.5, Y = y + 0.5;
        const v = ((X - ax) * (cy - ay) - (cx - ax) * (Y - ay)) / D, w = ((bx - ax) * (Y - ay) - (X - ax) * (by - ay)) / D, u = 1 - v - w;
        if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
        const g = (k) => a.pos[k] * u + b.pos[k] * v + c.pos[k] * w, h = (a.h || 0) * u + (b.h || 0) * v + (c.h || 0) * w;
        const uv = a.uv && [0, 1].map((k) => a.uv[k] * u + b.uv[k] * v + c.uv[k] * w);
        const col = paint[q.kind]([g(0), g(1), g(2)], h, uv), o = ((y >> 1) * SIZE + (x >> 1)) * 5;
        for (let k = 0; k < 4; k++) acc[o + k] += col[k];
        acc[o + 4]++;
      }
  }
  for (let i = 0; i < acc.length; i += 5) if (acc[i + 4]) { for (let k = 0; k < 4; k++) acc[i + k] /= acc[i + 4]; acc[i + 4] = 1; }
  for (let pass = 0; pass < 4; pass++) {      // carry the paint a little past each chart's edge
    const src = acc.slice();
    for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) {
      const o = (y * SIZE + x) * 5; if (src[o + 4]) continue;
      let n = 0; const s = [0, 0, 0, 0];
      for (const d of [-5, 5, -SIZE * 5, SIZE * 5]) if (src[o + d + 4]) { n++; for (let k = 0; k < 4; k++) s[k] += src[o + d + k]; }
      if (n) { for (let k = 0; k < 4; k++) acc[o + k] = s[k] / n; acc[o + 4] = 1; }
    }
  }
  const canvases = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = c.height = SIZE; return c; });
  const [cg, ng] = canvases.map((c) => c.getContext("2d")), ci = cg.createImageData(SIZE, SIZE), ni = ng.createImageData(SIZE, SIZE);
  const H = (x, y, d) => { const o = (clamp(y, 0, SIZE - 1) * SIZE + clamp(x, 0, SIZE - 1)) * 5; return acc[o + 4] ? acc[o + 3] : d; };
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const o = (y * SIZE + x) * 5, i = (y * SIZE + x) * 4, on = acc[o + 4];
    const g = 1 + (hash(x, y, 5) - 0.5) * 0.06 + (hash(x >> 1, y >> 1, 9) - 0.5) * 0.05;
    for (let k = 0; k < 3; k++) ci.data[i + k] = on ? acc[o + k] * g : 70;
    const h = acc[o + 3], nx = on ? (H(x - 1, y, h) - H(x + 1, y, h)) * 0.5 : 0, ny = on ? (H(x, y + 1, h) - H(x, y - 1, h)) * 0.5 : 0, l = Math.hypot(nx, ny, 1);
    ni.data[i] = 127.5 + (nx / l) * 127.5; ni.data[i + 1] = 127.5 + (ny / l) * 127.5; ni.data[i + 2] = 127.5 + 127.5 / l;
    ci.data[i + 3] = ni.data[i + 3] = 255;
  }
  cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0);
  const map = new THREE.CanvasTexture(canvases[0]), normalMap = new THREE.CanvasTexture(canvases[1]);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = 8;

  // ---------- meshes ----------
  const geo = (kinds) => mergeGeometries(parts.filter((q) => kinds.includes(q.kind)).map((q) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(q.verts.flatMap((v) => v.pos.map((c) => c / 1000)), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(q.verts.flatMap((v) => [v.px[0] / SIZE, 1 - v.px[1] / SIZE]), 2));
    g.setIndex(q.idx); g.computeVertexNormals();
    return g;
  }));
  const mat = (name, side) => new THREE.MeshStandardMaterial({ name, map, normalMap, roughness: 0.86, metalness: 0, side });
  const helmet = new THREE.Mesh(geo(["shell", "foam", "bite", "inner"]), mat("helmet", THREE.FrontSide)); helmet.name = "helmet";
  const straps = new THREE.Mesh(geo(["strap", "buckle"]), mat("straps", THREE.DoubleSide)); straps.name = "straps";
  const group = new THREE.Group(); group.name = "bike-helmet";
  const turned = new THREE.Group(); turned.rotation.y = THREE.MathUtils.degToRad(108); turned.add(helmet, straps); group.add(turned);
  for (const m of [helmet, straps]) m.castShadow = m.receiveShadow = true;
  group.userData.counts = Object.fromEntries(["shell", "foam", "bite", "inner", "strap", "buckle"].map((k) => [k, parts.filter((q) => q.kind === k).reduce((s, q) => s + q.idx.length / 3, 0)]));
  return group;
}
