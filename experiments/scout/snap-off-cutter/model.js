// The snap-off cutter, built low from the start by hand in the tiers experiment's knives pass (experiments/tiers/snap-off-cutter/, 2026-12-25).
// Copied here unchanged below this note, so the library browser shows it: make() gives its lowest step.
import * as THREE from "three";

// A snap-off cutter with an 18 mm blade, three pieces showing. Millimetres in, metres out.
// The butt is at 0 and the blade points toward +X, edge toward +Z. It lies on its back with the slider up.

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
const Y0 = 0, Y1 = 13, INSET = 2.6, MID = 6.2;
const BODY = { lowest: [[0, -6], [6, -10.8], [136, -12], [150, -10.4], [150, 10.4], [136, 12], [6, 10.8], [0, 6]],
  "one up": [[0, -5], [2.6, -9], [9, -10.8], [112, -12], [124, -10.4], [138, -12], [138, 12], [124, 10.4], [112, 12], [9, 10.8], [2.6, 9], [0, 5]] };
const NOSE = [[133, -10.2], [150, -9.9], [150, 9.9], [133, 10.2]], NOSE_Y = [2, 10.6];
const TIP = 188, SLANT = 10.4, PIECE = 12.5;   // the edge reaches TIP, the spine ends SLANT short of it
const SPINE = [[146, -9, 0.7], [TIP - SLANT, -9, 0.7]], EDGE = [[TIP, 9], [146, 9]];
// The slider seen from the side: along (x) and high (y).
const SLIDER = { lowest: [[92, 12.6], [96, 17.4], [113, 17.4], [116, 12.6]], "one up": [[92, 12.6], [94.5, 16], [101, 15.2], [109, 16.2], [113.5, 18.6], [116, 12.6]] }, HALF = 5.2;
// The back has no slot and no slider, so it gets its own patch, squashed to half height.
const R_BACK = { x: 0, y: 85, w: 406, h: 43, s: 2.6, t: 1.3, u: -3.5, v: -16 };
const R_BODY = { x: 0, y: 0, w: 406, h: 84, s: 2.6, u: -3.5, v: -16 }, R_BLADE = { x: 408, y: 0, w: 104, h: 50, s: 2.35, u: 145, v: -10.5 }, R_SLIDER = { x: 408, y: 54, w: 76, h: 56, s: 2.6, u: 90, v: -10.7 };

// ---------- clean colours ----------
const YELLOW = [228, 172, 20], BLACK = [34, 34, 36], STEEL = [164, 169, 174], CAP = 17;
function bodyClean(u, v, front = true) {
  if (u > 137.6) return u < 138.6 ? [70, 68, 64] : mul(STEEL, 0.94 + (noise(u / 5, v * 2, 3) - 0.5) * 0.06);
  if (u < CAP) { let c = BLACK; if (u > CAP - 0.9) c = [16, 16, 17]; else if (u > CAP - 1.8) c = [74, 74, 78]; return c; }
  let c = YELLOW;
  const w = Math.max(Math.abs(v) - 3.7, 24 - u, u - 126);   // the slot, with the steel channel lying in it
  if (!front) c = YELLOW; else if (w < 0) c = v < -2.3 ? [42, 38, 30] : v < -1.3 ? mul(STEEL, 0.55) : mul(STEEL, 0.82); else if (w < 0.9) c = mul(YELLOW, v < 0 ? 0.62 : 1.06);
  if (u > 110 && u < 134 && Math.abs(v) > 6) { const f = (u - 110) % 4; if (f < 1) c = mul(YELLOW, 0.62); else if (f < 1.9) c = mix(YELLOW, [255, 236, 150], 0.5); }
  return c;
}
const score = (u, v) => { const x = (TIP - SLANT + ((v + 9) / 18) * SLANT - u) / PIECE; return [x, Math.abs(x - Math.round(x)) * PIECE]; };   // pieces back from the tip, mm to the nearest line
function bladeClean(u, v) {
  let c = mul(STEEL, 1 + (noise(u * 0.5, v * 3, 4) - 0.5) * 0.05);
  if (v > 6.6) c = mul(STEEL, 1.25); else if (v > 6.1) c = mul(c, 0.72);
  const [x, d] = score(u, v); if (x > 0.3) { if (d < 0.65) c = mul(c, 0.36); else if (d < 1.1) c = mul(c, 1.14); }
  return c;
}
function sliderClean(u, v) {
  let c = [44, 44, 47]; const f = (u - 95) / 2.6;
  if (u > 95 && u < 113.4 && Math.abs(v) < 5.4) { const k = f - Math.floor(f); c = k < 0.4 ? [18, 18, 19] : k < 0.65 ? [98, 98, 104] : c; }
  return c;
}
// ---------- wear ----------
const backWear = (c, u, v) => (u > CAP && u < 137 ? mix(c, [120, 92, 34], 0.6 * smooth(0.62, 0.85, fbm(u / 9, v / 4, 19) + 0.12 * (1 - smooth(4, 12, Math.abs(v))) + 0.1 * smooth(90, 120, u))) : c);   // scuffed where it lay
function bodyWear(c, u, v) {
  const n = fbm(u / 6, v / 5, 10) - 0.5, slot = Math.max(Math.abs(v) - 4, 24 - u, u - 126);
  if (u > CAP && u < 137) {
    c = mix(c, [52, 42, 26], 0.8 * (1 - smooth(0.5, 1.1, Math.hypot((u - 100) / 30, v / 10.5) + n * 1.1)));   // hand dirt round the slider
    if (slot > 0 && slot < 1.3) c = mix(c, [60, 48, 28], 0.6);
  }
  if (u < CAP) { const k = Math.abs(v + 3 - (u - 4) * 0.55 - Math.sin(u) * 0.8); if (k < 0.55) c = [8, 8, 8]; else if (k < 1.5) c = [150, 150, 152]; }   // the cap cracked, pale along the break
  // white wall paint: a long drip across the body, a thumb smear and spots
  const drip = Math.abs(u - 52 - v * 0.35 - (noise(v / 4, 3, 11) - 0.5) * 5) - (5.4 - Math.abs(v + 6) * 0.17), smear = Math.max(Math.abs(v + 7.4 + (noise(u / 6, 1, 12) - 0.5) * 3) - 3.4, 56 - u, u - 86 + fbm(1, v * 1.6, 13) * 26);
  let p = Math.min(drip, smear);
  for (const [a, b, r] of [[36, 7, 2.2], [32, -8, 1.4], [70, 8.6, 1.8], [77, 6.6, 1], [128, -7.5, 1.5]]) p = Math.min(p, Math.hypot(u - a, v - b) - r);
  if (p < 0 && u > CAP) c = mul([238, 236, 226], p > -0.6 ? 0.86 : 1 - fbm(u / 3, v / 3, 14) * 0.08);
  return c;
}
function bladeWear(c, u, v) {
  const [x, d] = score(u, v), n = fbm(u / 3, v / 3, 15) - 0.5;
  if (x > 0.3 && v < 6.6) c = rusty(c, u, v, 0.9 * (1 - smooth(0.8, 2.4, d + n * 5 + (x < 1.5 ? 0.6 : 0))) * (d < 0.65 ? 0.4 : 1));
  c = rusty(c, u, v, 0.9 * (1 - smooth(151, 157, u + n * 12)));
  if (x < 0.95 && x > 0) c = mix(c, [134, 100, 56], 0.8 * (1 - smooth(0.75, 0.95, Math.hypot((u - 179.5) / 6, (v - 1) / 7.5) + (fbm(u / 3, v / 3, 16) - 0.5) * 0.7)));   // brown tape gum
  return c;
}
const sliderWear = (c, u, v) => mix(c, [150, 146, 134], 0.5 * (1 - smooth(0.4, 1.1, Math.hypot((u - 110) / 6, v / 5) + (fbm(u, v, 17) - 0.5))));   // worn by the thumb

export default function make(step = "lowest", opts = {}) {
  const with_ = (clean, worn) => (u, v) => (opts.clean ? clean(u, v) : worn(clean(u, v), u, v));
  const map = paint([[R_BODY, with_(bodyClean, bodyWear)], [R_BACK, with_((u, v) => bodyClean(u, v, false), backWear)], [R_BLADE, with_(bladeClean, bladeWear)], [R_SLIDER, with_(sliderClean, sliderWear)]]);
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.5 }), steel = new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.35 });
  const up = step === "one up", knife = new THREE.Group();
  let b = builder(); slab(b, up ? { ...R_BODY, max: 137 } : R_BODY, BODY[step], { y0: Y0, y1: Y1, inset: INSET, back: up ? { ...R_BACK, max: 137 } : R_BACK });
  knife.add(b.mesh("Body", plastic));
  if (up) { b = builder(); slab(b, R_BODY, NOSE, { y0: NOSE_Y[0], y1: NOSE_Y[1], inset: 1.6, open: [3] }); knife.add(b.mesh("Steel nose", steel)); }
  b = builder(); wedge(b, R_BLADE, SPINE, EDGE, MID); knife.add(b.mesh("Blade", steel));
  b = builder();
  const p = SLIDER[step], s = (i, side, n) => [[p[i][0], p[i][1], side * HALF], n, at(R_SLIDER, p[i][0], side * HALF)];
  for (let i = 1; i < p.length; i++) { const n = [-(p[i][1] - p[i - 1][1]), p[i][0] - p[i - 1][0], 0]; b.quad(s(i - 1, -1, n), s(i, -1, n), s(i, 1, n), s(i - 1, 1, n)); }
  for (const side of [1, -1]) for (const f of faces(p)) b.tri(...f.map((i) => [[p[i][0], p[i][1], side * HALF], [0, 0, side], at(R_SLIDER, p[i][0], side * (HALF + 5.4 - (p[i][1] - 12.6)))]));
  knife.add(b.mesh("Slider", plastic));
  return settle(knife);
}
