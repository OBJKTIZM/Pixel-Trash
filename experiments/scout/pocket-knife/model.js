// The pocket knife, built low from the start by hand in the tiers experiment's knives pass (experiments/tiers/pocket-knife/, 2026-12-25).
// Copied here unchanged below this note, so the library browser shows it: make() gives its lowest step.
import * as THREE from "three";

// A folding pocket knife, rusted half open. Millimetres in, metres out.
// The knife is described open: handle toward -X, pivot at 0, edge toward +Z. The blade is then folded round the pivot, and the whole knife
// turned, so the angle between the two faces the viewer. Its texture is one strip: the handle, then the blade.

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
const Y0 = 0, Y1 = 11, INSET = 2.6, FOLD = THREE.MathUtils.degToRad(68), TURN = THREE.MathUtils.degToRad(62);
// The handle's profile, from the front round the back to the butt, then along the slot. `true` corners come in at one up.
const HANDLE = [[8.5, 2], [7, -5, true], [4, -7.8], [-14, -9.2, true], [-40, -10.4], [-66, -8.7, true], [-80, -6.5], [-85, 1], [-80, 8], [-40, 6.6], [2, 8.2]];
const SPINE = [[1, -6.4, 2.4], [40, -6.6, 2.2], [57, -4.6, 1.6, true], [70, 1.6, 0]];
const EDGE = [[62, 4.4, true], [52, 5], [28, 4.5], [10, 6.3]];   // hollow in the middle: years of sharpening
const pick = (list, step) => list.filter((p) => step === "one up" || p[p.length - 1] !== true);
const R_HANDLE = { x: 0, y: 0, w: 304, h: 96, s: 2.96, u: -90, v: -16 }, R_BLADE = { x: 306, y: 0, w: 206, h: 60, s: 2.85, u: 0, v: -9 };

// ---------- clean colours ----------
const RED = [190, 26, 24], NICKEL = [172, 169, 160], BRASS = [196, 150, 62], STEEL = [160, 166, 172], DARK = [26, 22, 20];
const flat = ring(HANDLE.map((p) => [p[0], p[1]]), INSET, Y1 - Y0).F, SLOT = flat.slice(8), BACK = flat.slice(1, 8), BACK_LOW = [flat[2], flat[4], flat[6]], CROWN = ring(HANDLE.map((p) => [p[0], p[1]]), INSET, Y1 - Y0).T.slice(1, 8);
const CAP_A = -15, CAP_B = -69;
function handleClean(u, v) {
  const cap = u > CAP_A || u < CAP_B;
  let c = cap ? mul(NICKEL, 1 + (noise(u / 9, v * 1.4, 3) - 0.5) * 0.08) : RED;
  if (!cap) {   // jigged bone: short scoops, each dark on one side and lit on the other
    const i = Math.floor(u / 4.6), j = Math.floor((v + (i & 1) * 1.7) / 3.4), a = u - (i + 0.5) * 4.6 + (hash(i, j, 8) - 0.5) * 1.6, d = v + (i & 1) * 1.7 - (j + 0.5) * 3.4 + (hash(i, j, 9) - 0.5);
    const r = Math.hypot(a / 1.75, (d + a * 0.25) / 0.75);
    if (r < 1) c = mul(c, d > 0 ? 1.18 : 0.6);
    const e = Math.min(CAP_A - u, u - CAP_B); if (e < 0.6) c = mul(c, 0.4);
    if (Math.hypot((u + 42) / 6.2, v / 3) < 1) c = Math.hypot((u + 42) / 5.6, v / 2.4) < 1 ? NICKEL : mul(NICKEL, 0.5);   // the shield
    for (const p of [-24, -60]) if (Math.hypot(u - p, v) < 1.4) c = BRASS;
  } else for (const e of [CAP_A + 2.2, CAP_B - 2.2]) { if (Math.abs(u - e) < 0.35) c = mul(c, 0.6); else if (Math.abs(u - e - 0.7) < 0.35) c = mul(c, 1.15); }
  const r = Math.hypot(u, v); if (r < 2.9) c = r < 2.3 ? mul(STEEL, 0.94) : mul(NICKEL, 0.45);
  // the edges of the knife: the slot on one side, the spring on the other, brass liners beside both
  const s = lineDist(SLOT, u, v), b = Math.min(lineDist(BACK, u, v), lineDist(BACK_LOW, u, v));
  if (s < 2.1) c = s < 1.35 ? DARK : BRASS; else if (b < 2) c = b < 1.2 ? mul(STEEL, 0.8) : BRASS;
  return c;
}
function bladeClean(u, v) {
  let c = mul(STEEL, 1 + (noise(u * 0.5, v * 3, 4) - 0.5) * 0.07);
  const e = lineDist(EDGE, u, v) + (noise(u / 5, 1, 7) - 0.5) * 0.5;
  if (e < 1.7) c = mul(c, 1.3); else if (e < 2.2) c = mul(c, 0.72);
  const n = Math.hypot((u - 27) / 6.5, (v + 3.8) / 1.1);   // the nail nick
  if (n < 1) c = v < -3.7 ? [70, 68, 66] : mul(c, 1.12);
  if (v < -6) c = mul(c, 0.82);
  return c;
}
// ---------- wear ----------
function handleWear(c, u, v) {
  // rubbed pale along the back by the pocket
  if (u < CAP_A - 0.6 && u > CAP_B + 0.6) {
    const k = (1 - smooth(1.2, 3.6, lineDist(CROWN, u, v) + (fbm(u / 4, v / 3, 11) - 0.5) * 4)) * smooth(-66, -56, u) * (1 - smooth(-26, -18, u));
    c = mix(c, [214, 138, 118], k * 0.9);
    // a corner of the scale broken off at the butt cap: brass liner, with a dark step round it
    const b = Math.hypot((u + 67) / 9, (v - 7) / 7) + (fbm(u / 3, v / 3, 12) - 0.5) * 0.5;
    if (b < 1.08 && v < 9.4) c = b < 0.94 ? mix(BRASS, [120, 88, 44], smooth(0.55, 0.75, fbm(u / 3, v / 3, 13))) : [58, 14, 12];
    c = mix(c, [40, 16, 14], 0.6 * (1 - smooth(0, 7, CAP_A - u + (fbm(u / 3, v / 3, 14) - 0.5) * 6)));   // dirt packed against the front cap
  }
  // rust out of the seized pivot
  const n = (fbm(u / 4, v / 4, 15) - 0.5) * 12, r = Math.hypot(u, v);
  c = rusty(c, u, v, (1 - smooth(4, 9.5, r + n)) * 0.95);
  if (r < 2.3) c = rusty(c, u, v, 0.55);
  c = rusty(c, u, v, 0.8 * (1 - smooth(0, 3.4, lineDist(SLOT, u, v) + n * 0.25)) * smooth(-34, -4, u));
  return c;
}
function bladeWear(c, u, v) {
  const n = (fbm(u / 5, v / 4, 16) - 0.5) * 22;
  c = mix(c, [120, 124, 134], 0.4 * smooth(0.45, 0.62, fbm(u / 11, v / 6, 18)) * (1 - smooth(48, 60, u)));   // grey patina from cutting fruit
  c = rusty(c, u, v, 1 - smooth(13, 25, u + n + (v + 6) * 0.3));
  const pit = fbm(u / 2.3, v / 2.3, 17); if (u < 48 && pit > 0.67) c = rusty(c, u, v, 0.85);
  return c;
}

export default function make(step = "lowest", opts = {}) {
  const wear = !opts.clean, map = paint([[R_HANDLE, (u, v) => (wear ? handleWear(handleClean(u, v), u, v) : handleClean(u, v))], [R_BLADE, (u, v) => (wear ? bladeWear(bladeClean(u, v), u, v) : bladeClean(u, v))]]);
  const scales = new THREE.MeshStandardMaterial({ map, roughness: 0.48 }), steel = new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.35 });
  const up = step === "one up", knife = new THREE.Group(), prof = pick(HANDLE, step), n = prof.length;
  let b = builder();
  slab(b, R_HANDLE, prof, { y0: Y0, y1: Y1, inset: INSET, ...(up && { split: [n - 3, n - 2], gap: 1.5, deep: 5 }) });
  knife.add(b.mesh("Handle", scales));
  b = builder(); wedge(b, R_BLADE, pick(SPINE, step), pick(EDGE, step), (Y0 + Y1) / 2, FOLD);
  knife.add(b.mesh("Blade", steel));
  if (up) {   // the lanyard loop: one bent wire, three sides, flopped to one side
    b = builder();
    const path = [[-80, 9.4, 2], [-95, 9.8, 5.5], [-95, 1.2, 5.5], [-80, 1.6, 2]], across = [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], away = [[0, 1, 0], [-0.75, 0.75, 0], [-0.75, -0.75, 0], [0, -1, 0]], t = at(R_HANDLE, -78, 0);
    const side = (i, k) => { const a = Math.PI / 2 + (k * Math.PI * 2) / 3, n = [0, 1, 2].map((q) => away[i][q] * Math.sin(a) + across[i][q] * Math.cos(a)); return [path[i].map((q, m) => q + n[m] * 1.5), n, t]; };
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) b.quad(side(i, k), side(i, k + 1), side(i + 1, k + 1), side(i + 1, k));
    knife.add(b.mesh("Lanyard loop", steel));
  }
  knife.rotation.y = TURN;
  return settle(knife);
}
