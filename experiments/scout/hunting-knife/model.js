// The hunting knife, built low from the start by hand in the tiers experiment's knives pass (experiments/tiers/hunting-knife/, 2026-12-25).
// Copied here unchanged below this note, so the library browser shows it: make() gives its lowest step.
import * as THREE from "three";

// A hunting knife with a brass guard, a clipped point and a leather-ring handle. Millimetres in, metres out.
// The guard is at 0: handle toward -X, blade toward +X, edge toward +Z. It rests on its butt and its tip.

export const steps = ["lowest", "one up"];
const W = 512, H = 256;

// ---------- small maths ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (c, d, k) => [lerp(c[0], d[0], k), lerp(c[1], d[1], k), lerp(c[2], d[2], k)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function hash(x, y, z = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), f = (q) => q * q * (3 - 2 * q), a = f(x - xi), b = f(y - yi);
  return lerp(lerp(hash(xi, yi, z), hash(xi + 1, yi, z), a), lerp(hash(xi, yi + 1, z), hash(xi + 1, yi + 1, z), a), b);
}
const fbm = (x, y, z = 0) => (noise(x, y, z) * 4 + noise(x * 2.3, y * 2.3, z + 31) * 2 + noise(x * 5.1, y * 5.1, z + 67)) / 7;
// Distance from a point to a line of corners.
function lineDist(line, u, v) {
  let d = 1e9;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], ex = line[i][0] - ax, ey = line[i][1] - ay, k = clamp(((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey));
    d = Math.min(d, Math.hypot(u - ax - ex * k, v - ay - ey * k));
  }
  return d;
}

// ---------- texture: patches of one canvas, each painted by a function of millimetres ----------
// A patch: x, y, w, h in pixels, s pixels to a mm (t the other way, when squashed), u and v the mm at its corner, max the last mm it may use.
const at = (R, u, v) => [(R.x + (Math.min(u, R.max ?? 1e9) - R.u) * R.s) / W, 1 - (R.y + (v - R.v) * (R.t ?? R.s)) / H];
function paint(patches) {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), img = g.createImageData(W, H);
  for (const [R, colour] of patches) for (let y = R.y; y < R.y + R.h; y++) for (let x = R.x; x < R.x + R.w; x++) {
    const c = colour(R.u + (x + 0.5 - R.x) / R.s, R.v + (y + 0.5 - R.y) / (R.t ?? R.s)), k = 1 + (hash(x, y, 5) - 0.5) * 0.05, i = (y * W + x) * 4;
    img.data[i] = c[0] * k; img.data[i + 1] = c[1] * k; img.data[i + 2] = c[2] * k; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---------- shape ----------
// Points are [x, y, z] in mm, normals point outward, and tri() turns each triangle to face its normals.
function builder() {
  const pos = [], nor = [], uv = [];
  const put = ([p, n, t]) => { const l = Math.hypot(...n); pos.push(p[0] / 1000, p[1] / 1000, p[2] / 1000); nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(t[0], t[1]); };
  const tri = (a, b, c) => {
    const e = b[0].map((q, i) => q - a[0][i]), f = c[0].map((q, i) => q - a[0][i]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], s = [0, 1, 2].reduce((t, i) => t + g[i] * (a[1][i] + b[1][i] + c[1][i]), 0);
    put(a); if (s < 0) { put(c); put(b); } else { put(b); put(c); }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const mesh = (name, material) => {
    const geo = new THREE.BufferGeometry();
    for (const [k, v, n] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
    const m = new THREE.Mesh(geo, material); m.name = name; return m;
  };
  return { tri, quad, mesh };
}
const faces = (poly) => THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), []);

// A profile [x, z] given thickness: a flat top and underside, pulled in by `inset`, and sides that lean out to a widest line halfway up.
// F is where each widest corner lies once the side is folded flat: the texture is painted on that flat shape.
// An open side is a side left out because another part covers it: the profile isn't pulled in there.
function ring(prof, inset, high, open = []) {
  const n = prof.length, area = prof.reduce((s, p, i) => { const q = prof[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), w = Math.sign(area);
  const E = prof.map((p, i) => { const q = prof[(i + 1) % n], a = q[0] - p[0], b = q[1] - p[1], l = Math.hypot(a, b); return [(w * b) / l, (-w * a) / l]; });
  const T = prof.map((p, i) => { const h = (i + n - 1) % n, a = E[open.includes(h) ? i : h], b = E[open.includes(i) ? h : i], k = inset / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k]; });
  const F = prof.map((p, i) => { const a = p[0] - T[i][0], b = p[1] - T[i][1], l = Math.hypot(a, b), k = Math.hypot(l, high / 2) / l; return [T[i][0] + a * k, T[i][1] + b * k]; });
  return { E, T, F };
}
function slab(b, R, prof, { y0, y1, inset, back = R, open = [], split = [], gap = 0, deep = 0 }) {
  const n = prof.length, { E, T, F } = ring(prof, inset, y1 - y0, open), mid = (y0 + y1) / 2;
  const out = (i, e) => { const a = E[(i + n - 1) % n], c = E[i]; return a[0] * c[0] + a[1] * c[1] > 0.6 ? [a[0] + c[0], a[1] + c[1]] : E[e]; };   // smooth round a soft corner, sharp at a hard one
  for (const s of [1, -1]) {
    if (s < 0) R = back;
    const y = s > 0 ? y1 : y0, top = (i) => { const o = out(i, i), l = Math.hypot(...o); return [[T[i][0], y, T[i][1]], [(o[0] / l) * 0.18, s, (o[1] / l) * 0.18], at(R, ...T[i])]; };
    for (const f of faces(T)) b.tri(...f.map(top));
    for (let i = 0; i < n; i++) {
      if (open.includes(i)) continue;
      const j = (i + 1) % n, d = split.includes(i) ? gap * s : 0;
      const up = (k) => { const o = out(k, i), l = Math.hypot(...o); return [[T[k][0], y, T[k][1]], [o[0] / l, s * 0.9, o[1] / l], at(R, ...T[k])]; };
      const wide = (k) => { const o = out(k, i); return [[prof[k][0], mid + d, prof[k][1]], [o[0], s * 0.12, o[1]], at(R, ...F[k])]; };
      b.quad(up(i), up(j), wide(j), wide(i));
      if (!d) continue;
      // A slot: the side opens along its widest line and folds in to a dark line `deep` inside.
      const lip = (k) => [[prof[k][0], mid + d, prof[k][1]], [E[i][0] * 0.3, -s, E[i][1] * 0.3], at(R, ...F[k])], in_ = (k) => { const a = split.includes((i + n - 1) % n) && k === i ? E[(i + n - 1) % n] : split.includes(j) && k === j ? E[j] : E[i]; return [(a[0] + E[i][0]) * deep / 2, (a[1] + E[i][1]) * deep / 2]; }, floor = (k) => [[prof[k][0] - in_(k)[0], mid, prof[k][1] - in_(k)[1]], [E[i][0] * 0.3, -s, E[i][1] * 0.3], at(R, ...F[k])];
      b.quad(lip(i), lip(j), floor(j), floor(i));
      for (const [k, other] of [[i, (i + n - 1) % n], [j, j]]) if (!split.includes(other)) {
        const m = [[prof[k][0], mid, prof[k][1]], [E[other][0], 0.1 * s, E[other][1]], at(R, ...F[k])];
        b.tri(up(k), wide(k), m);
        b.tri([lip(k)[0], [E[i][1] * (k === i ? 1 : -1), 0, -E[i][0] * (k === i ? 1 : -1)], at(R, ...F[k])], [floor(k)[0], [E[i][1] * (k === i ? 1 : -1), 0, -E[i][0] * (k === i ? 1 : -1)], at(R, ...F[k])], [m[0], [E[i][1] * (k === i ? 1 : -1), 0, -E[i][0] * (k === i ? 1 : -1)], at(R, ...F[k])]);
      }
    }
  }
}
// A wedge: the spine from heel to tip as [x, z, thickness], then the edge from tip to heel as [x, z], with no thickness.
function wedge(b, R, spine, edge, y, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), move = (x, z) => [x * c - z * s, x * s + z * c], all = [...spine, ...edge.map((p) => [p[0], p[1], 0])];
  const pt = (p, side, n, slip = 0) => { const [x, z] = move(p[0], p[1]), [nx, nz] = move(n[0], n[2]); return [[x, y + (side * p[2]) / 2, z], [nx, n[1], nz], at(R, p[0], p[1] + slip)]; };
  for (const side of [1, -1]) for (const f of faces(all)) b.tri(...f.map((i) => pt(all[i], side, [0, side, i < spine.length ? 0 : 0.22])));
  for (let i = 1; i < spine.length; i++) {
    const p = spine[i - 1], q = spine[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l];
    if (q[2]) b.quad(pt(p, 1, n), pt(q, 1, n), pt(q, -1, n, q[2]), pt(p, -1, n, p[2])); else b.tri(pt(p, 1, n), pt(q, 1, n), pt(p, -1, n, p[2]));
  }
  const last = spine[spine.length - 1];
  if (last[2]) { const e = [...edge[0], 0], l = Math.hypot(e[0] - last[0], e[1] - last[1]), n = [(e[1] - last[1]) / l, 0, -(e[0] - last[0]) / l]; b.tri(pt(last, 1, n), pt(e, 1, n), pt(last, -1, n)); }
}
function settle(inner) {   // rest it on the ground and centre it
  const g = new THREE.Group().add(inner); g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g, true), c = box.getCenter(new THREE.Vector3());
  inner.position.add(new THREE.Vector3(-c.x, -box.min.y, -c.z)); return g;
}
// Rust: patchy, darker inside than at its rim. k is how much of it there is, 0 to 1.
const rusty = (c, u, v, k, size = 1) => { const n = fbm(u / (2.2 * size), v / (2.2 * size), 52); return mix(c, mix([132, 68, 32], [70, 38, 26], smooth(0.35, 0.7, n)), clamp(k)); };

// ---------- one description ----------
const Y0 = 0, Y1 = 20, INSET = 5, MID = 10;
// Corners marked true come in at one up.
const HANDLE = [[0, -10.5], [-22, -13, true], [-46, -13.6], [-70, -12, true], [-86, -10.6], [-88, -13.2, true], [-102, -14], [-108, -9, true], [-108, 8, true], [-103, 14.4], [-88, 14, true], [-86, 11.2], [-66, 12.6, true], [-46, 14.6], [-20, 12.4, true], [0, 10.5]];
const HANDLE_LOW = [[0, -10.5], [-46, -13.6], [-86, -10.6], [-106, -12], [-106, 12], [-86, 11.2], [-46, 14.6], [0, 10.5]];
const SPINE = [[4, -12, 4], [70, -12.6, 4], [84, -9.6, 3.4, true], [98, -5.6, 2.6], [129, -2.2, 0]];
const EDGE = [[122, 4.4, true], [112, 9.6], [100, 13, true], [86, 14.4], [14, 13.6], [11, 10.5, true], [4, 10.5, true]];
const EDGE_LOW = [[112, 9.8], [86, 14.4], [4, 13.4]];
// The guard seen from the blade's end: across (z), high (y), and how far its arms sweep toward the blade (x).
const GUARD = { lowest: [[-22, 10, 3], [-11.5, 20.6, 0], [12.5, 20.6, 0], [27, 10, 7], [12.5, -0.6, 0], [-11.5, -0.6, 0]],
  "one up": [[-21.5, 13, 3], [-11.5, 20.6, 0], [12.5, 20.6, 0], [26, 13.5, 7], [26, 6.5, 7], [12.5, -0.6, 0], [-11.5, -0.6, 0], [-21.5, 7, 3]] };
const THICK = 6;
const pick = (list, step) => list.filter((p) => step === "one up" || p[p.length - 1] !== true);
const R_BLADE = { x: 0, y: 0, w: 512, h: 116, s: 3.85, u: 0, v: -14 }, R_HANDLE = { x: 0, y: 118, w: 392, h: 138, s: 3.35, u: -113, v: -20.5 }, R_GUARD = { x: 396, y: 120, w: 116, h: 70, s: 2.2, u: -24, v: -2 };

// ---------- clean colours ----------
const LEATHER = [146, 74, 36], BRASS = [198, 148, 52], ALU = [172, 175, 176], STEEL = [160, 166, 172], RED = [186, 30, 26], WHITE = [226, 220, 204], BLACK = [30, 27, 25];
const RINGS = 17, RA = -8, RB = -80;
const CLIP = SPINE.slice(1).map((p) => [p[0], p[1]]), CUT = [[129, -2.2], ...EDGE.slice(0, 5).map((p) => [p[0], p[1]])];
function handleClean(u, v) {
  if (u < -86.5) { const d = Math.abs(Math.hypot(u + 97, v) - 3); let c = mul(ALU, 1 + (noise(u * 2, v / 6, 3) - 0.5) * 0.06); if (d < 0.35) c = mul(c, 0.55); if (u > -87.4) c = mul(c, 0.5); return c; }
  for (const [a, b, c] of [[-1.6, 9, BLACK], [-3.4, -1.6, RED], [-4.6, -3.4, WHITE], [-6.4, -4.6, RED], [-8, -6.4, BLACK], [-81.4, -80, BLACK], [-83, -81.4, RED], [-84.2, -83, WHITE], [-86.5, -84.2, BLACK]]) if (u >= a && u < b) return c;
  const w = (RA - RB) / RINGS, x = (u - RB) / w + (noise(v / 7, 2, 4) - 0.5) * 0.12, i = Math.floor(x), f = x - i;
  let c = mix(LEATHER, i % 3 === 0 ? [122, 58, 28] : [170, 94, 48], hash(i, 3, 5) * 0.75);
  c = mul(c, 1 + (fbm(u / 1.5, v / 5, 6) - 0.5) * 0.16);
  if (f < 0.14) c = mul(c, 0.42); else if (f < 0.3) c = mul(c, 1.14);
  return c;
}
function bladeClean(u, v) {
  let c = mul(STEEL, 1 + (noise(u * 0.4, v * 2.6, 7) - 0.5) * 0.06);
  const grind = v - lerp(-3.5, -3, clamp(u / 100)), e = lineDist(CUT, u, v), k = lineDist(CLIP, u, v);
  if (u > 14) { if (Math.abs(grind) < 0.35) c = mul(c, 0.7); else if (grind > 0) c = mul(c, 0.9 + 0.012 * grind); }
  if (u > 14 && e < 1.5) c = mul(STEEL, 1.18); else if (u > 14 && e < 2) c = mul(c, 0.72);
  if (u > 68 && k < 3.4) c = k < 2.9 ? mul(STEEL, 1.12) : mul(c, 0.68);   // false edge along the clip
  if (u < 14 && u > 13.3) c = mul(c, 0.75);
  return c;
}
const guardClean = (z, y) => { let c = mul(BRASS, 1 + (noise(z / 3, y / 3, 8) - 0.5) * 0.08); return c; };
// ---------- wear ----------
function handleWear(c, u, v) {
  const leather = u < RA && u > RB, n = fbm(u / 5, v / 4, 20) - 0.5;
  if (leather) {
    c = mix(c, [44, 28, 20], 0.72 * (1 - smooth(0.55, 1.15, Math.hypot((u + 30) / 20, (v - 8) / 9) + n * 0.9)));   // black sweat where the fingers closed
    const e = Math.hypot((u + 66) / 11, (v - 13) / 9) + (fbm(u / 2.6, v / 2.6, 21) - 0.5) * 0.8;   // gnawed by mice: pale raw leather with tooth marks
    if (e < 1) { const t = Math.abs((((u * 0.8 + v * 0.7) / 1.5) % 1 + 1) % 1 - 0.5); c = mul([214, 168, 116], t < 0.14 ? 0.62 : 0.9 + fbm(u, v, 22) * 0.2); } else if (e < 1.12) c = mul(c, 0.45);
  }
  if (u < -86.5) {
    for (const [a, b, q] of [[-93, -8, 1.3], [-101, 5, 1.6], [-104, -3, 1], [-90, 13, 1.2]]) { const d = Math.hypot(u - a, v - b); if (d < q) c = mul(c, 0.5); else if (d < q + 0.7 && v > b) c = mul(c, 1.2); }   // knocks from hammering with it
    c = mix(c, [92, 84, 72], 0.6 * (1 - smooth(0, 3.4, -86.5 - u + n * 5))); }
  if (u > RA) c = mix(c, [92, 140, 112], 0.6 * smooth(0.5, 0.62, fbm(u / 2.4, v / 2.4, 24)) * smooth(-7, -1, u));
  return c;
}
function bladeWear(c, u, v) {
  const n = fbm(u / 7, v / 5, 25) - 0.5, e = lineDist(CUT, u, v), keep = u > 12 ? smooth(1.4, 2.6, e) : 1;
  for (const [a, b, ru, rv, k] of [[30, -7, 24, 10, 1], [80, -5, 20, 9, 1], [58, 6, 9, 5, 0.85]]) c = rusty(c, u, v, k * keep * (1 - smooth(0.6, 1.02, Math.hypot((u - a) / ru, (v - b) / rv) + n * 1.5)));
  if (fbm(u / 1.7, v / 1.7, 26) > 0.71) c = rusty(c, u, v, 0.8 * keep);
  return c;
}
const guardWear = (c, z, y) => mix(c, mix([112, 158, 128], [74, 112, 88], fbm(z, y, 28)), 0.75 * smooth(0.5, 0.8, fbm(z / 5, y / 4, 27) + 0.22 * (1 - smooth(8, 15, Math.abs(z)))));

export default function make(step = "lowest", opts = {}) {
  const with_ = (clean, worn) => (u, v) => (opts.clean ? clean(u, v) : worn(clean(u, v), u, v));
  const map = paint([[R_BLADE, with_(bladeClean, bladeWear)], [R_HANDLE, with_(handleClean, handleWear)], [R_GUARD, with_(guardClean, guardWear)]]);
  const grip = new THREE.MeshStandardMaterial({ map, roughness: 0.62 }), steel = new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.35 });
  const up = step === "one up", knife = new THREE.Group(), prof = up ? pick(HANDLE, step) : HANDLE_LOW;
  let b = builder(); slab(b, R_HANDLE, prof, { y0: Y0, y1: Y1, inset: INSET, open: [prof.length - 1] });
  knife.add(b.mesh("Handle", grip));
  b = builder(); wedge(b, R_BLADE, pick(SPINE, step), up ? EDGE : EDGE_LOW, MID);
  knife.add(b.mesh("Blade", steel));
  b = builder();
  const g = GUARD[step], m = g.length, face = (i, s) => [[g[i][2] + (s * THICK) / 2 + 2, g[i][1], g[i][0]], [s, 0, 0], at(R_GUARD, g[i][0], g[i][1])];
  for (const s of [1, -1]) for (const f of faces(g)) b.tri(...f.map((i) => face(i, s)));
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m, a = g[i], c = g[j], n = [0, c[0] - a[0], -(c[1] - a[1])], w = Math.sign(n[1] * ((a[1] + c[1]) / 2 - 10) + n[2] * ((a[0] + c[0]) / 2 - 2)) || 1, o = [0, n[1] * w, n[2] * w];
    const rim = (q, s) => [face(q, s)[0], o, at(R_GUARD, g[q][0], s > 0 ? 28 : 22)];
    b.quad(rim(i, 1), rim(j, 1), rim(j, -1), rim(i, -1));
  }
  knife.add(b.mesh("Guard", steel));
  knife.rotation.z = -Math.atan(MID / 232);
  return settle(knife);
}
