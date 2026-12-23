// Office chair, the task chair lowered: the baseline. make() is the fewest triangles that still look as detailed at 2 m;
// make("under") goes one step too far. Sizes are the detailed model's, written in as numbers. +Z is where you sit down, +Y up.
// All numbers are mm until a mesh is made.
import * as THREE from "three";

const PLASTIC = "#1f2023", CLOTH = "#3d3f44", STEEL = "#4b4d52", TEX = 1024;
const SHIFT_Z = 44.49;                 // the detailed model's origin: the middle of what its wheels touch

// ---------- The texture sheet, in UV terms: [u0, v0, u1, v1] ----------
const T = {
  seatTop: [0.01, 0.51, 0.49, 0.99], backTop: [0.51, 0.51, 0.99, 0.99],
  seatSide: [0.01, 0.4, 0.49, 0.48], backSide: [0.51, 0.4, 0.99, 0.48],
  plastic: [0.01, 0.27, 0.24, 0.37], steel: [0.27, 0.27, 0.49, 0.37], armPad: [0.52, 0.27, 0.74, 0.37], tread: [0.77, 0.27, 0.98, 0.37],
  caster: [0.02, 0.02, 0.22, 0.22],
};
const inRect = ([u0, v0, u1, v1], a, b) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b];
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");

// ---------- Faces with their own normals ----------
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const mix = (a, b, k) => unit(a.map((v, i) => v * (1 - k) + b[i] * k));

function part(name, material, build) {
  const pos = [], nor = [], uv = [], idx = [], seen = new Map();
  const corner = (p, n, t) => {
    const k = [...p, ...n, ...t].map((v) => v.toFixed(4)).join();
    if (!seen.has(k)) { seen.set(k, pos.length / 3); pos.push(p[0] / 1000, p[1] / 1000, (p[2] + SHIFT_Z) / 1000); nor.push(...n); uv.push(...t); }
    return seen.get(k);
  };
  // A face: `pts` fanned from the first, `out` the way it faces. `ns` gives each corner its normal; left out, it is flat.
  // `uvs` is a list, or a rect that the face fills by its own two widest directions.
  const face = (pts, out, uvs, ns) => {
    let n = [0, 0, 0];
    for (let i = 1; i < pts.length - 1; i++) n = n.map((v, k) => v + cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0]))[k]);
    n = unit(n);
    const flip = dot(n, out) < 0; if (flip) n = n.map((v) => -v);
    if (typeof uvs[0] === "number") {
      const drop = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), ax = [0, 1, 2].filter((k) => k !== drop), rect = uvs;
      const lo = ax.map((k) => Math.min(...pts.map((p) => p[k]))), hi = ax.map((k) => Math.max(...pts.map((p) => p[k])));
      uvs = pts.map((p) => inRect(rect, ...ax.map((k, i) => (p[k] - lo[i]) / (hi[i] - lo[i] || 1))));
    }
    const at = pts.map((p, i) => corner(p, ns ? ns[i] : n, uvs[i]));
    for (let i = 1; i < pts.length - 1; i++) idx.push(at[0], at[flip ? i + 1 : i], at[flip ? i : i + 1]);
  };
  build(face);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return Object.assign(new THREE.Mesh(g, material), { name });
}

// A box between two corners; `skip` leaves out faces that lie against another part.
function box(face, [x0, y0, z0], [x1, y1, z1], rect, skip = "") {
  const f = (k, pts, n) => { if (!skip.includes(k)) face(pts, n, rect); };
  f("F", [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
  f("B", [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]);
  f("T", [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
  f("D", [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
  f("R", [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]);
  f("L", [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0]);
}

// An upright round part. `r` is the true radius: the corners stand outside it so the average width is the same.
// An odd number of sides keeps the width nearly the same from every side: 7 varies 2.5%, 8 varies 8%.
function drum(face, r, sides, y0, y1, z, rect, { turn = 0, top = false, bottom = false } = {}) {
  const R = (r * Math.PI) / (sides * Math.sin(Math.PI / sides));
  const dir = Array.from({ length: sides }, (_, i) => { const a = turn + (i / sides) * Math.PI * 2; return [Math.sin(a), 0, Math.cos(a)]; });
  const P = (i, y) => [dir[i % sides][0] * R, y, z + dir[i % sides][2] * R];
  for (let i = 0; i < sides; i++) {
    const a = dir[i], b = dir[(i + 1) % sides];
    face([P(i, y0), P(i + 1, y0), P(i + 1, y1), P(i, y1)], a.map((v, k) => v + b[k]), [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]].map(([u, v]) => inRect(rect, u / sides, v)), [a, b, b, a]);
  }
  if (top) face(dir.map((_, i) => P(i, y1)), [0, 1, 0], rect);
  if (bottom) face(dir.map((_, i) => P(i, y0)), [0, -1, 0], rect);
}

// A cushion and its shell in one shape. Local: x across, y up from the shell's underside, z from 0 to L. The rounds are cut by flat
// faces whose normals run all the way from the wall to the top, so they shade as rounds. A cut leaves the straight 0.7 of the round
// from the corner: that keeps it within 2 mm of the true round, inside and out. The upright corners take two flat faces.
function cushion(face, W, L, H, r, rects, place, turnN) {
  const k = 0.7 * r, y1 = H - k, q = Math.SQRT1_2, ring = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], c) => {
    const X = (sx * W) / 2, Z = sz > 0 ? L : 0;
    // The turn is shared 30, 30, 30 degrees, the corners just outside the round
    const s = r - r * Math.tan(Math.PI / 12), d = r - (r * q) / Math.cos(Math.PI / 12);
    const list = [{ p: [X, Z - sz * s], n: [sx, 0, 0] }, { p: [X - sx * d, Z - sz * d], n: [sx * q, 0, sz * q] }, { p: [X - sx * s, Z], n: [0, 0, sz] }];
    if (sx * sz < 0) list.reverse();
    ring.push(...list.map((v) => ({ ...v, c, sq: [X, Z] })));
  });
  const n = ring.length, per = [0];
  for (let i = 1; i <= n; i++) per.push(per[i - 1] + Math.hypot(ring[i % n].p[0] - ring[i - 1].p[0], ring[i % n].p[1] - ring[i - 1].p[1]));
  const at = (p, y) => place([p[0], y, p[1]]), N = (v) => turnN(v), up = N([0, 1, 0]);
  const top = ([x, z]) => inRect(rects.top, x / W + 0.5, z / L);
  const inner = (c) => [[1, 1], [-1, 1], [-1, -1], [1, -1]][c].map((s, i) => (i ? (s > 0 ? L - k : k) : s * (W / 2 - k)));
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], out = N(unit(a.n.map((v, j) => v + b.n[j])));
    const side = (j, y) => inRect(rects.side, per[j] / per[n], y / H);
    face([at(a.p, 0), at(b.p, 0), at(b.p, y1), at(a.p, y1)], out, [side(i, 0), side(i + 1, 0), side(i + 1, y1), side(i, y1)], [a.n, b.n, b.n, a.n].map(N));
    // The round: a corner takes its square corner's place in the print, so the welt runs straight on round it
    const ia = inner(a.c), ib = inner(b.c), lift = mix(out, up, 0.5);
    if (a.c === b.c) face([at(a.p, y1), at(b.p, y1), at(ia, H)], lift, [top(a.sq), top(b.sq), top(ia)], [N(a.n), N(b.n), up]);
    else face([at(a.p, y1), at(b.p, y1), at(ib, H), at(ia, H)], lift, [top(a.sq), top(b.sq), top(ib), top(ia)], [N(a.n), N(b.n), up, up]);
  }
  face([0, 1, 2, 3].map((c) => at(inner(c), H)), up, [0, 1, 2, 3].map((c) => top(inner(c))));
  face(ring.map((v) => at(v.p, 0)), up.map((v) => -v), T.plastic);
}

// ---------- The chair ----------
export default function make(step) {
  const straight = step === "under";   // the under version: the legs' undersides run straight from hub to tip
  const mat = new THREE.MeshStandardMaterial({ map: sheet(), metalness: 0.05, roughness: 0.75, name: "chair" });
  const group = new THREE.Group(); group.name = "office chair";
  const add = (name, build) => group.add(part(name, mat, build));

  // --- The base: five legs, 72 degrees apart, one straight back, each a square bar that slopes down, then runs level over its caster ---
  const rk = 296.8, tip = 355, turn = Math.atan2(55, rk - 30);
  for (let k = 0; k < 5; k++) {
    const th = Math.PI + (k * 2 * Math.PI) / 5, d = [Math.sin(th), Math.cos(th)], s = [d[1], -d[0]];
    // [out from the middle, top, bottom, half width]
    const r0 = 48, w0 = 25 * (1 - 0.2 * ((r0 - 30) / (rk - 30))), y0 = 129.22 - (r0 - 30) * Math.tan(turn), t0 = w0 / Math.cos(turn), lean = 20 * Math.tan(turn / 2);
    const st = [[r0, r0, y0 + t0, y0 - t0, w0], [rk + lean, rk - lean, 94.22, 54.22, 20], [tip, tip, 94.22, 54.22, 20]];
    const P = (i, side, low) => { const [ra, rb, a, b, w] = st[i], r = low ? rb : ra; return [d[0] * r + s[0] * w * side, low ? b : a, d[1] * r + s[1] * w * side]; };
    add(`leg ${k + 1}`, (face) => {
      const slope = [d[0] * Math.sin(turn), Math.cos(turn), d[1] * Math.sin(turn)], mid = mix(slope, [0, 1, 0], 0.5), neg = (v) => v.map((x) => -x);
      const side = [s[0], 0, s[1]];
      for (let i = 0; i < 2; i++) {
        const na = i ? mid : slope, nb = i ? [0, 1, 0] : mid;
        face([P(i, -1, 0), P(i, 1, 0), P(i + 1, 1, 0), P(i + 1, -1, 0)], [0, 1, 0], T.plastic, [na, na, nb, nb]);
        if (!straight) face([P(i, -1, 1), P(i, 1, 1), P(i + 1, 1, 1), P(i + 1, -1, 1)], [0, -1, 0], T.plastic, [na, na, nb, nb].map(neg));
        if (!straight) for (const e of [-1, 1]) face([P(i, e, 0), P(i, e, 1), P(i + 1, e, 1), P(i + 1, e, 0)], side.map((v) => v * e), T.plastic);
      }
      if (straight) { face([P(0, -1, 1), P(0, 1, 1), P(2, 1, 1), P(2, -1, 1)], [0, -1, 0], T.plastic);
        for (const e of [-1, 1]) face([P(1, e, 0), P(0, e, 0), P(0, e, 1), P(2, e, 1), P(2, e, 0)], side.map((v) => v * e), T.plastic); }
      face([P(2, -1, 0), P(2, 1, 0), P(2, 1, 1), P(2, -1, 1)], [d[0], 0, d[1]], T.plastic);
    });

    // --- Its caster: the hood and both wheels in one block, flat on the leg's underside, trailing toward the back ---
    const cx = d[0] * 335, cz = d[1] * 335 - 12.5, h = 13.5, top = straight ? 58 : 54.22, m = 7;
    // From the side, [forward, up]: a flat top under the leg, the hood's lip at the widest, and three corners round the wheel
    const prof = [[31, 26], [15.5, top], [-15.5, top], [-31, 26], [-18.5, 7], [0, 0], [18.5, 7]];
    add(`caster ${k + 1}`, (face) => {
      const at = (x, [z, y]) => [cx + x, y, cz + z], round = ([z, y]) => unit([0, y - top / 2, z]);
      prof.forEach((a, i) => {
        const b = prof[(i + 1) % m], flat = unit([0, (a[1] + b[1]) / 2 - top / 2, (a[0] + b[0]) / 2]), low = (y) => y / 54;
        const v = Math.min(a[1], b[1]) < 20 ? [low(a[1]), low(b[1])] : [0.8, 0.9];   // the wheels' tread below, the hood above
        const na = mix(flat, round(a), 0.5), nb = mix(flat, round(b), 0.5);
        face([at(-h, a), at(h, a), at(h, b), at(-h, b)], flat, [[0, v[0]], [1, v[0]], [1, v[1]], [0, v[1]]].map(([p, q]) => inRect(T.tread, p, q)), [na, na, nb, nb]);
      });
      for (const e of [-1, 1]) face(prof.map((p) => at(e * h, p)), [e, 0, 0], prof.map(([z, y]) => inRect(T.caster, z / 70 + 0.5, (y - top / 2) / 70 + 0.5)));
    });
  }
  add("hub", (face) => drum(face, 60, 9, 54.22, 154.22, 0, T.plastic, { turn: Math.PI / 9, top: true, bottom: true }));
  add("column cover", (face) => drum(face, 35, 7, 154.22, 284, 0, T.plastic, { turn: Math.PI / 7 }));

  // --- Under the seat ---
  add("mechanism", (face) => box(face, [-111.4, 284, -114.25], [111.4, 344, 114.25], T.steel, "T"));
  add("tilt knob", (face) => drum(face, 32.5, 6, 251.5, 284, 81.75, T.plastic, { turn: Math.PI / 6, bottom: true }));
  // The lever, a flat paddle: flat on top, its underside rising from the front edge to the back one
  add("lift lever", (face) => {
    const zf = 57.1 + 17.5, zb = 57.1 - 17.5, a = -252.5, b = -111.4, lo = 310, hi = 318;
    face([[a, hi, zb], [b, hi, zb], [b, hi, zf], [a, hi, zf]], [0, 1, 0], T.plastic);
    face([[a, lo, zf], [b, lo, zf], [b, hi, zf], [a, hi, zf]], [0, 0, 1], T.plastic);
    face([[a, lo, zf], [b, lo, zf], [b, hi, zb], [a, hi, zb]], [0, -1, 0], T.plastic);
    face([[a, lo, zf], [a, hi, zf], [a, hi, zb]], [-1, 0, 0], T.plastic);
  });

  // --- The seat, and the back leaning 12 degrees on its spine ---
  add("seat cushion", (face) => cushion(face, 495, 457, 75, 37.5, { top: T.seatTop, side: T.seatSide }, ([x, y, z]) => [x, 344 + y, z - 228.5], (n) => n));
  const cL = Math.cos(Math.PI / 15), sL = Math.sin(Math.PI / 15), U = [0, cL, -sL], N = [0, sL, cL], foot = [0, 549, -277.8];
  const lean = ([x, y, z]) => [-x, y * N[1] + z * U[1], y * N[2] + z * U[2]];
  add("back cushion", (face) => cushion(face, 445.5, 444.7, 67.5, 33.75, { top: T.backTop, side: T.backSide }, (p) => lean(p).map((v, i) => v + foot[i]), lean));

  // The spine: a flat bar from the mechanism, under the seat, up the back's middle. The run under the
  // seat thins to nothing at the mechanism, and its top lies against the shell, so it has none.
  add("spine", (face) => {
    const C = [0, 340, -237.5], on = (n, u) => C.map((v, i) => v + n * N[i] + u * U[i]), S = [0, 344, -114.25], K = on(4, 3.24), cut = 12;
    const outer = [S, [0, 336, -240.74 + cut], on(-4, cut - 3.24), on(-4, 435.1)], Ei = on(4, 435.1), X = (p, x) => [x, p[1], p[2]], back = N.map((v) => -v);
    const low = [0, -1, 0], half = mix(low, back, 0.5), ns = [[low, low], [low, back], [back, back]];
    for (let i = 0; i < 3; i++) face([X(outer[i], -35), X(outer[i], 35), X(outer[i + 1], 35), X(outer[i + 1], -35)], [low, half, back][i], T.steel, [ns[i][0], ns[i][0], ns[i][1], ns[i][1]]);
    face([X(K, -35), X(K, 35), X(Ei, 35), X(Ei, -35)], N, T.steel);
    face([X(outer[3], -35), X(outer[3], 35), X(Ei, 35), X(Ei, -35)], U, T.steel);
    for (const e of [-1, 1]) face([K, ...outer, Ei].map((p) => X(p, 35 * e)), [e, 0, 0], T.steel);
  });

  // --- The arms: a flat bar bolted under the seat, out and up to its pad. The foot thins to nothing under the shell, and its top is
  // kept: it shows through the 5 mm between seat and post, and when the arm comes off ---
  for (const [hand, sx] of [["left", -1], ["right", 1]]) add(`arm ${hand}`, (face) => {
    const S = [187.5, 344], low = [260.5, 336], o1 = [260.5, 600], i1 = [252.5, 600], K = [252.5, 344], P = ([x, y], z) => [sx * x, y, z];
    const strip = (a, b, out) => face([P(a, -17.5), P(a, 17.5), P(b, 17.5), P(b, -17.5)], out, T.plastic);
    strip(S, low, [0, -1, 0]); strip(low, o1, [sx, 0, 0]); strip(K, i1, [-sx, 0, 0]); strip(S, K, [0, 1, 0]);
    for (const e of [-1, 1]) face([K, S, low, o1, i1].map((p) => P(p, 17.5 * e)), [0, 0, e], T.plastic);
    box(face, [sx * 256.5 - 37.5, 597, -125], [sx * 256.5 + 37.5, 622, 125], T.armPad);
  });
  return group;
}

// ---------- The sheet ----------
function sheet() {
  const c = document.createElement("canvas"), n = TEX; c.width = c.height = n;
  const ctx = c.getContext("2d"); ctx.translate(0, n); ctx.scale(1, -1);   // drawn in UV terms, v = 0 at the bottom
  const R = ([u0, v0, u1, v1], color, pad = 0.004) => { ctx.fillStyle = color; ctx.fillRect((u0 - pad) * n, (v0 - pad) * n, (u1 - u0 + 2 * pad) * n, (v1 - v0 + 2 * pad) * n); };
  for (const r of [T.seatTop, T.backTop]) {   // the upholstery: a welt round the edge and a weave
    R(r, CLOTH);
    ctx.strokeStyle = shade(CLOTH, 0.6); ctx.lineWidth = 3; ctx.strokeRect(r[0] * n + 6, r[1] * n + 6, (r[2] - r[0]) * n - 12, (r[3] - r[1]) * n - 12);
    ctx.fillStyle = shade(CLOTH, 1.12);
    for (let y = r[1] * n; y < r[3] * n; y += 4) for (let x = r[0] * n + ((y / 4) % 2) * 2; x < r[2] * n; x += 4) ctx.fillRect(x, y, 1, 1);
  }
  // The cushions' sides: the shell's 12 mm rim, then the cloth's darker side up to where the round began, then the top's cloth
  for (const [r, H, round] of [[T.seatSide, 75, 37.5], [T.backSide, 67.5, 33.75]]) {
    const v = (y) => r[1] + ((r[3] - r[1]) * y) / H;
    const band = (y0, y1, color) => R([r[0] - 0.004, y0, r[2] + 0.004, y1], color, 0);
    R(r, CLOTH); band(r[1], v(H - round), shade(CLOTH, 0.85)); band(r[1] - 0.004, v(12), PLASTIC);
  }
  R(T.plastic, PLASTIC); R(T.steel, STEEL); R(T.armPad, shade(PLASTIC, 0.8));
  // The casters' round: two wheels with a dark line between them below, the hood above
  R(T.tread, PLASTIC); R([T.tread[0], T.tread[1], T.tread[2], T.tread[1] + 0.05], shade(PLASTIC, 0.9), 0.002);
  R([(T.tread[0] + T.tread[2]) / 2 - 0.006, T.tread[1], (T.tread[0] + T.tread[2]) / 2 + 0.006, T.tread[1] + 0.046], "#08080a", 0);
  // Their sides: the hood's half round over the wheel, and the wheel's hub cap
  const [u0, v0, u1] = T.caster, mm = ((u1 - u0) * n) / 70, cu = ((u0 + u1) / 2) * n, cv = v0 * n + (35 - 2.1) * mm;
  R(T.caster, shade(PLASTIC, 0.9));
  ctx.fillStyle = "#8a8d92"; ctx.beginPath(); ctx.arc(cu, cv, 5 * mm, 0, 7); ctx.fill();
  ctx.fillStyle = PLASTIC; ctx.fillRect(u0 * n - 4, cv, 70 * mm + 8, 40 * mm);
  ctx.fillStyle = "#0b0b0d"; ctx.fillRect(u0 * n - 4, cv - 2 * mm, 70 * mm + 8, 2 * mm);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
