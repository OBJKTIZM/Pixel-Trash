// The machete, built low from the start by hand in the tiers experiment's knives pass (experiments/tiers/machete/, 2026-12-25).
// Copied here unchanged below this note, so the library browser shows it: make() gives its lowest step.
import * as THREE from "three";

// A machete: a long thin blade that deepens toward a blunt nose. Millimetres in, metres out.
// The heel is at 0: handle toward -X, nose toward +X, edge toward +Z. It rests on its butt and its nose.

export const steps = ["lowest", "one up"];
const W = 512, H = 128;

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
const Y0 = 0, Y1 = 22, INSET = 5.5, MID = 11;
// Corners marked true come in at one up; the nicks are wear, so they are left out of the clean one.
const HANDLE = [[8, -17], [-34, -15.6, true], [-66, -16.6], [-112, -16.4, true], [-128, -14], [-135, -4, true], [-137, 18], [-128, 27], [-116, 24, true], [-103, 14.4], [-62, 18, true], [-24, 15.4, true], [8, 20]];
const SPINE = [[0, -20, 2.6], [396, -27, 2.4], [424, -21, 2.4, true], [442, -9, 2.4]];
const EDGE = [[454, 8, true], [455, 20], [448, 34, true], [432, 44], [408, 48, true], [370, 47.5], [200, 33], [0, 24]];
const NICKS = [[338, 44.8], [331, 37.5], [326, 43.8], [286, 40.4], [281, 34.2], [274, 39.4]];
const pick = (list, step) => list.filter((p) => step === "one up" || p[p.length - 1] !== true);
const R_BLADE = { x: 0, y: 0, w: 512, h: 74, s: 0.95, u: -4, v: -28 }, R_HANDLE = { x: 0, y: 75, w: 180, h: 53, s: 1.02, u: -142, v: -21.5 };

// ---------- clean colours ----------
const WOOD = [144, 84, 43], ALU = [184, 186, 186], STEEL = [160, 166, 171];
const RIVETS = [[-14, 1], [-58, 1], [-102, -1]], HOLE = [-125, 12], CUT = EDGE.map((p) => [p[0], p[1]]);
const FLAT = ring(HANDLE.map((p) => [p[0], p[1]]), INSET, Y1 - Y0), RIM = FLAT.F;
function handleClean(u, v) {
  let c = mul(WOOD, 1 + (fbm(u / 26, v / 2.6 + Math.sin(u / 30) * 0.8, 3) - 0.5) * 0.6);
  for (const [a, b] of RIVETS) { const r = Math.hypot(u - a, v - b); if (r < 6.2) c = r < 4.8 ? ALU : mul(WOOD, 0.42); }
  const h = Math.hypot(u - HOLE[0], v - HOLE[1]); if (h < 4.4) c = [30, 22, 18];
  if (lineDist(RIM, u, v) < 1.5) c = mul(STEEL, 0.78);   // the steel between the two sides
  return c;
}
function bladeClean(u, v) {
  let c = mul(STEEL, 1 + (noise(u / 14, v * 0.8, 4) - 0.5) * 0.06);
  const e = lineDist(CUT, u, v);
  if (u > 30 && e < 4.4) c = mul(STEEL, 1.25); else if (u > 30 && e < 5.8) c = mul(c, 0.74);
  return c;
}
// ---------- wear ----------
function handleWear(c, u, v) {
  const n = fbm(u / 9, v / 7, 10) - 0.5;
  c = mix(c, [70, 38, 22], 0.62 * (1 - smooth(0.6, 1.15, Math.hypot((u + 40) / 30, (v - 8) / 13) + n)));   // darkened by hands
  const [a, b] = RIVETS[2], r = Math.hypot(u - a, v - b);   // a rivet gone, and the split that ran from its hole
  if (r < 6.2) c = r < 4.6 ? [30, 20, 15] : [116, 62, 32];
  const crack = Math.abs(v - b - (u - a) * 0.06 - Math.sin(u / 7) * 1.2), w = 1.5 * (1 - smooth(20, 44, u - a)) * (u > a - 36 ? 1 : 0);
  if (crack < w) c = [34, 20, 14]; else if (crack < w + 1.2 && w > 0.3) c = mix(c, [206, 156, 104], 0.7);
  return c;
}
function bladeWear(c, u, v) {
  const n = fbm(u / 22, v / 14, 11) - 0.5, e = lineDist(CUT, u, v);
  // sap and grass dried on where it cut
  c = mix(c, mix([74, 88, 42], [40, 44, 28], fbm(u / 8, v / 8, 12)), 0.86 * (1 - smooth(9, 24, e + n * 34)) * smooth(3, 6, e + n * 6) * smooth(140, 220, u) * (1 - smooth(330, 360, u)));
  // the nose stood in wet ground: rust up to a tide line
  const line = 362 + (v - 10) * 0.28 + (fbm(v / 9, 1, 13) - 0.5) * 34, over = u - line;
  c = rusty(c, u, v, smooth(-5, 5, over) * (0.82 + 0.3 * n), 5);
  if (Math.abs(over) < 3.4) c = mix(c, [58, 34, 24], 0.85);
  c = rusty(c, u, v, 0.8 * smooth(0.52, 0.68, fbm(u / 9, v / 9, 14)) * smooth(-120, -8, over) * (over < 0 ? 1 : 0), 4);
  c = rusty(c, u, v, 0.9 * (1 - smooth(4, 22, u + n * 40)), 4);   // and a little where the wood holds the damp
  return c;
}

export default function make(step = "lowest", opts = {}) {
  const with_ = (clean, worn) => (u, v) => (opts.clean ? clean(u, v) : worn(clean(u, v), u, v));
  const map = paint([[R_BLADE, with_(bladeClean, bladeWear)], [R_HANDLE, with_(handleClean, handleWear)]]);
  const grip = new THREE.MeshStandardMaterial({ map, roughness: 0.55 }), steel = new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.35 });
  const knife = new THREE.Group(), prof = pick(HANDLE, step), edge = pick(EDGE, step);
  if (step === "one up" && !opts.clean) edge.splice(edge.length - 2, 0, ...NICKS);
  let b = builder(); slab(b, R_HANDLE, prof, { y0: Y0, y1: Y1, inset: INSET, open: [] });
  knife.add(b.mesh("Handle", grip));
  b = builder(); wedge(b, R_BLADE, pick(SPINE, step), edge, MID);
  knife.add(b.mesh("Blade", steel));
  knife.rotation.z = -Math.atan((MID - 1) / 575);
  return settle(knife);
}
