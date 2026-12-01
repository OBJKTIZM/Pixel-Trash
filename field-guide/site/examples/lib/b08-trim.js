/* The trim sheet for trim-sheets-and-atlases, and five items whose UVs sit on its strips.
   The sheet is 1024 x 512 pixels. Across it is 2 m, so 512 pixels per metre. Strips repeat left to right. */
import * as THREE from "three";
import { rng, smooth } from "./pilotb-booth.js";
import { Bake, Mesher, TAU, canvas, clamp, counts, imageCanvas, mix, shade, texture, textureBytes, tiled, tiledFbm } from "./b08-kit.js";

export const W = 1024, H = 512, PXM = 512;
export const STRIPS = [
  { id: "plankA", name: "Weathered plank", y: 0, h: 68, color: "#c98f4e" },
  { id: "plankB", name: "Grayer plank", y: 68, h: 68, color: "#8d8577" },
  { id: "edge", name: "Board edge", y: 136, h: 24, color: "#e5c07b" },
  { id: "end", name: "End grain", y: 160, h: 48, color: "#7a4a2b" },
  { id: "paint", name: "Painted steel", y: 208, h: 80, color: "#2f8f5b" },
  { id: "galv", name: "Galvanized steel", y: 288, h: 56, color: "#8fb4cf" },
  { id: "band", name: "Red and white board", y: 344, h: 72, color: "#d8452b" },
  { id: "rubber", name: "Rubber", y: 416, h: 32, color: "#5a4b86" },
  { id: "parts", name: "Small parts", y: 448, h: 64, color: "#f0d12c" },
];
const S = Object.fromEntries(STRIPS.map((s) => [s.id, s]));
// Pieces in the last strip, which doesn't repeat: [x, y, w, h].
export const PART = { wheel: [0, 448, 64, 64], bolt: [66, 450, 28, 28], nail: [66, 482, 20, 20], plate: [98, 450, 124, 60], cap: [226, 450, 60, 60] };

/* ---------- The sheet ---------- */
const wood = (seed, base, dark, gray, knots) => (u, v, o) => {
  let warp = (tiled(u, v, 7, 1.3, seed) - 0.5) * 2.6, knot = 0;
  for (const [ku, kv, r] of knots) {
    let du = Math.abs(u - ku); du = Math.min(du, 1 - du) * 15;
    const d = Math.hypot(du * 0.55, v - kv) / r;
    warp += 1.5 * Math.exp(-d * d * 0.6) * Math.sign(v - kv || 1) * -1;
    knot = Math.max(knot, 1 - smooth(0.35, 0.6, d));
  }
  const g = v * 5.5 + warp, ring = 0.5 + 0.5 * Math.sin(g * TAU), fine = tiled(u, v, 60, 46, seed + 2), fiber = tiled(u, v, 22, 90, seed + 3);
  const blotch = tiledFbm(u, v, 5, 2, seed + 4, 3), split = smooth(0.76, 0.84, tiled(u, v + warp * 0.12, 9, 26, seed + 5)), rim = Math.min(v, 1 - v);
  let c = mix(base, dark, 0.14 + 0.4 * ring * ring * (0.6 + 0.5 * fiber) + 0.16 * fine);
  c = mix(c, gray, clamp(blotch * 1.5 - 0.35) * 0.75);
  c = mix(c, shade(dark, 0.45), knot * 0.8);
  c = mix(c, shade(dark, 0.22), split * 0.75);
  const worn = 1 - smooth(0.02, 0.1, rim + (fine - 0.5) * 0.06);
  c = mix(c, shade(gray, 1.25), worn * 0.6);
  c = shade(c, 0.45 + 0.55 * smooth(0, 0.035, rim));
  o.c = c; o.rough = 0.88 - 0.1 * ring + 0.08 * split;
  o.h = 0.0007 * ring + 0.0006 * fiber - 0.0028 * split + 0.003 * smooth(0, 0.07, rim) - 0.0006 * knot;
};
const PAINT = {
  plankA: wood(3, [0.66, 0.46, 0.28], [0.36, 0.22, 0.12], [0.53, 0.47, 0.4], [[0.13, 0.4, 0.16], [0.58, 0.66, 0.2], [0.83, 0.3, 0.12]]),
  plankB: wood(17, [0.55, 0.45, 0.34], [0.3, 0.24, 0.18], [0.56, 0.54, 0.5], [[0.34, 0.6, 0.18], [0.72, 0.28, 0.13]]),
  edge(u, v, o) { wood(29, [0.6, 0.43, 0.27], [0.33, 0.21, 0.13], [0.5, 0.45, 0.39], [])(u, 0.15 + v * 0.7, o); const rim = Math.min(v, 1 - v); o.c = shade(o.c, 0.6 + 0.4 * smooth(0, 0.16, rim)); },
  end(u, v, o) {
    // Rings of one log every 0.25 m
    const k = u * 8, f = k - Math.floor(k), dx = (f - 0.5) * 2.7, dy = v + 0.35 + 0.25 * Math.sin(Math.floor(k) * 2.1);
    const d = Math.hypot(dx, dy) * 11 + (tiled(u, v, 60, 6, 4) - 0.5) * 1.2, ring = 0.5 + 0.5 * Math.sin(d * TAU), fine = tiled(u, v, 260, 18, 8);
    const crack = smooth(0.8, 0.86, tiled(u, v, 70, 2.4, 6));
    o.c = mix(mix([0.6, 0.45, 0.3], [0.34, 0.22, 0.13], ring * 0.65 + fine * 0.2), [0.14, 0.1, 0.07], crack * 0.8);
    o.c = mix(o.c, [0.42, 0.39, 0.35], tiledFbm(u, v, 14, 2, 3, 3) * 0.55);
    const rim = Math.min(v, 1 - v); o.c = shade(o.c, 0.55 + 0.45 * smooth(0, 0.08, rim));
    o.rough = 0.92; o.h = 0.0008 * ring - 0.002 * crack;
  },
  paint(u, v, o) {
    const n = tiledFbm(u, v, 26, 5, 6, 5), low = tiledFbm(u, v, 5, 1.6, 9, 2), rim = Math.min(v, 1 - v), k = n + (low - 0.5) * 0.3 + 0.17 * Math.exp(-((rim / 0.05) ** 2));
    const chip = smooth(0.64, 0.648, k), core = smooth(0.69, 0.71, k), stain = smooth(0.58, 0.65, k), g = tiled(u, v, 220, 40, 2);
    const paint = mix(shade([0.1, 0.33, 0.24], 0.88 + 0.25 * low), [0.17, 0.23, 0.17], stain * 0.6), rust = mix([0.22, 0.11, 0.06], [0.5, 0.25, 0.1], g);
    o.c = mix(paint, mix(rust, [0.5, 0.48, 0.46], core * 0.6), chip); o.metal = chip * core * 0.8;
    o.rough = chip ? 0.8 : 0.36 + 0.16 * low + 0.2 * stain; o.h = -0.0007 * chip + 0.0003 * chip * g + 0.0012 * smooth(0, 0.06, rim);
  },
  galv(u, v, o) {
    // Zinc spangle: flat cells that each reflect a little differently
    let best = 9, second = 9, tone = 0; const x = u * 110, y = v * 6;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = Math.floor(x) + i, cy = Math.floor(y) + j, wx = ((cx % 110) + 110) % 110, h = (k) => { const s = Math.sin(wx * 127.1 + cy * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
      const d = Math.hypot(cx + h(1) - x, cy + h(2) - y);
      if (d < best) { second = best; best = d; tone = h(3); } else if (d < second) second = d;
    }
    const white = smooth(0.56, 0.72, tiledFbm(u, v, 16, 3, 5, 4)), rust = smooth(0.68, 0.74, tiledFbm(u, v, 11, 2.5, 12, 4)), rim = Math.min(v, 1 - v);
    o.c = mix(mix(shade([0.66, 0.68, 0.69], 0.84 + 0.2 * tone), [0.75, 0.75, 0.73], white * 0.5), [0.4, 0.22, 0.11], rust * 0.85);
    o.metal = 0.9 * (1 - rust) * (1 - white * 0.5); o.rough = 0.34 + 0.16 * tone + 0.25 * white + 0.35 * rust; o.h = 0.0003 * tone + 0.001 * smooth(0, 0.08, rim);
  },
  band(u, v, o) {
    const k = u * 10 + v * 0.32, red = (k - Math.floor(k)) < 0.5, n = tiledFbm(u, v, 22, 4, 13, 4), dirt = tiledFbm(u, v, 6, 2, 15, 3), rim = Math.min(v, 1 - v);
    const chip = smooth(0.655, 0.67, n + 0.1 * Math.exp(-((rim / 0.05) ** 2))), hex = 0.5 + 0.5 * Math.sin(u * 1024 * 1.1) * Math.sin(v * 72 * 1.1);
    o.c = mix(red ? [0.66, 0.07, 0.05] : [0.83, 0.82, 0.78], [0.36, 0.31, 0.24], clamp(dirt * 1.6 - 0.6) * 0.6);
    o.c = mix(shade(o.c, 0.94 + 0.08 * hex), [0.55, 0.5, 0.42], chip); o.rough = 0.36 + 0.3 * chip + 0.2 * dirt; o.h = 0.0012 * smooth(0, 0.06, rim) - 0.0006 * chip;
  },
  rubber(u, v, o) {
    const t = u * 64, f = Math.abs(t - Math.floor(t) - 0.5), groove = smooth(0.34, 0.42, f), rib = smooth(0.06, 0.11, Math.abs(v - 0.5)), dust = tiledFbm(u, v, 14, 3, 21, 3);
    const up = (1 - groove) * rib;
    o.c = mix(shade([0.1, 0.098, 0.095], 0.55 + 0.55 * up), [0.33, 0.3, 0.26], clamp(dust * 1.5 - 0.5) * 0.55); o.rough = 0.85; o.h = 0.003 * up;
  },
};
function paintParts(c, o, h) {
  // Drawn on three canvases at once: color, surface and height.
  const all = (path, color, rough, metal, high) => [[c, color], [o, `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`], [h, `rgb(${high},${high},${high})`]].forEach(([x, f]) => { x.fillStyle = f; x.beginPath(); path(x); x.fill(); });
  all((x) => x.rect(0, 448, W, 64), "#3b3d3e", 0.6, 0.4, 100);
  const [wx, wy] = PART.wheel, mx = wx + 32, my = wy + 32;
  const ring = (r, ...a) => all((x) => x.arc(mx, my, r, 0, 7), ...a);
  ring(32, "#1f1e1d", 0.88, 0, 110); ring(30, "#2a2928", 0.85, 0, 150); ring(21, "#141313", 0.8, 0, 60); ring(20, "#c9c3b2", 0.45, 0, 130); ring(17, "#a79f8c", 0.5, 0, 90); ring(8, "#c9c3b2", 0.45, 0, 160); ring(4, "#70757a", 0.35, 1, 200);
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; all((x) => { x.ellipse(mx + Math.cos(a) * 12.5, my + Math.sin(a) * 12.5, 3.4, 2.6, a, 0, 7); }, "#3a362f", 0.8, 0, 30); }
  const bolt = ([x, y, w], color, rough, metal, hex) => {
    const bx = x + w / 2, by = y + w / 2;
    all((k) => k.rect(x, y, w, w), "#4f5254", 0.5, 0.8, 90);
    all((k) => k.arc(bx, by, w * 0.46, 0, 7), color, rough, metal, 140);
    if (hex) all((k) => { for (let i = 0; i < 6; i++) k.lineTo(bx + Math.cos(i * TAU / 6) * w * 0.3, by + Math.sin(i * TAU / 6) * w * 0.3); }, "#a9aeb2", 0.35, 1, 220);
    else all((k) => k.arc(bx, by, w * 0.3, 0, 7), "#70685f", 0.6, 0.9, 170);
  };
  bolt(PART.bolt, "#83888b", 0.42, 1, true);
  bolt(PART.nail, "#5c5148", 0.6, 0.8, false);
  const [px, py, pw, ph] = PART.plate;
  all((x) => x.rect(px, py, pw, ph), "#d9a21b", 0.5, 0, 120);
  all((x) => x.rect(px + 4, py + 4, pw - 8, ph - 8), "#1c1b19", 0.5, 0, 120);
  all((x) => x.rect(px + 6, py + 6, pw - 12, ph - 12), "#d9a21b", 0.5, 0, 125);
  c.fillStyle = "#1c1b19"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 23px Arial"; c.fillText("LOAD 150 KG", px + pw / 2, py + 23, pw - 22); c.font = "700 10px Arial"; c.fillText("KEEP FINGERS CLEAR OF WHEELS", px + pw / 2, py + 44, pw - 22);
  const [x, y, w, t] = PART.cap;
  all((p) => p.rect(x, y, w, t), "#161515", 0.8, 0, 120); all((p) => p.arc(x + w / 2, y + t / 2, w * 0.36, 0, 7), "#2c2b2a", 0.8, 0, 150);
}
let made = null;
export function trimSheet() {
  if (made) return made;
  const B = new Bake(W, H);
  for (const s of STRIPS) if (PAINT[s.id]) B.fill([0, s.y, W, s.h], (x, y, o) => PAINT[s.id]((x + 0.5) / W, (y - s.y + 0.5) / s.h, o));
  const color = imageCanvas(B.color), orm = imageCanvas(B.orm), lift = canvas(W, H);
  paintParts(color.getContext("2d"), orm.getContext("2d"), lift.getContext("2d"));
  const data = lift.getContext("2d").getImageData(0, 448, W, 64).data;
  for (let i = 0; i < W * 64; i++) B.height[448 * W + i] = data[i * 4] * 0.00003;
  const normal = imageCanvas(B.normals(STRIPS.map((s) => [0, s.y, W, s.h]), PXM));
  const flat = canvas(W, H), x = flat.getContext("2d");
  for (const s of STRIPS) { x.fillStyle = s.color; x.fillRect(0, s.y, W, s.h); }
  return (made = { color, orm, normal, flat });
}

/* ---------- Items ---------- */
/* Every face is a patch: a rectangle w metres long on one strip. Its texture runs along the strip from u0,
   and the strip's full height is fitted across it. The same patches can be packed into a texture of their own,
   where each one gets its true size, "tall" metres high. */
export class Item {
  constructor(seed) { this.m = new Mesher(); this.patches = []; this.rnd = rng(seed); this.local = []; }
  // grid(s, t) gives a point in metres. s runs along the strip, t across it from bottom to top.
  patch(strip, w, grid, { ns = 1, nt = 1, smoothKey = null, wrapT = false, u0 = this.rnd() * 2, part = null } = {}) {
    const id = this.patches.length, key = smoothKey ?? `p${id}`, base = this.m.keys.length;
    const a = grid(0, 0), b = grid(0, 1);
    this.patches.push({ strip: part ? S.parts : S[strip], part, w, u0, tall: Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) });
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { this.m.v(grid(i / ns, j / nt), [id, 0], `${key}:${i}:${wrapT ? j % nt : j}`); this.local.push([id, i / ns, j / nt]); }
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = base + j * (ns + 1) + i, b = a + 1, c = b + ns, d = c + 1; this.m.tri(a, b, d); this.m.tri(a, d, c); }
  }
  // A flat polygon on one of the small parts. points: 3D, st: 0 to 1 inside the part.
  piece(part, points, st) {
    const id = this.patches.length, base = this.m.keys.length;
    this.patches.push({ strip: S.parts, part, w: PART[part][2] / PXM, u0: 0 });
    points.forEach((p, i) => { this.m.v(p, [id, 0], `p${id}`); this.local.push([id, ...st[i]]); });
    for (let i = 2; i < points.length; i++) this.m.tri(base, base + i - 1, base + i);
  }
  /* A board: l along its length, h thick, w wide, turned by `turn` (a Matrix4) and then moved to `at` (its center). */
  board(l, h, w, at, { turn = null, face = "plankA", edge = "edge", end = "end", ends = true, under = true } = {}) {
    const mat = (turn ? turn.clone() : new THREE.Matrix4()).setPosition(...at), v = new THREE.Vector3();
    const P = (x, y, z) => v.set(x * l / 2, y * h / 2, z * w / 2).applyMatrix4(mat).toArray();
    const f = typeof face === "string" ? [face, face] : face;
    this.patch(f[0], l, (s, t) => P(s * 2 - 1, 1, 1 - t * 2));
    if (under) this.patch(f[1], l, (s, t) => P(1 - s * 2, -1, 1 - t * 2));
    this.patch(edge, l, (s, t) => P(s * 2 - 1, t * 2 - 1, 1));
    this.patch(edge, l, (s, t) => P(1 - s * 2, t * 2 - 1, -1));
    if (ends) {
      this.patch(end, w, (s, t) => P(1, t * 2 - 1, 1 - s * 2));
      this.patch(end, w, (s, t) => P(-1, t * 2 - 1, s * 2 - 1));
    }
  }
  // A small flat square facing `n`, just off the surface: a bolt or a nail.
  stud(part, at, n, r = 0.011) {
    const N = new THREE.Vector3(...n).normalize(), a = new THREE.Vector3(Math.abs(N.y) > 0.9 ? 1 : 0, Math.abs(N.y) > 0.9 ? 0 : 1, 0), T = a.clone().cross(N).normalize(), B = N.clone().cross(T), o = new THREE.Vector3(...at).addScaledVector(N, 0.0012);
    const pts = [], st = [];
    for (let i = 0; i < 6; i++) { const k = i * TAU / 6, c = Math.cos(k), s = Math.sin(k); pts.push(o.clone().addScaledVector(T, c * r).addScaledVector(B, s * r).toArray()); st.push([0.5 + c * 0.45, 0.5 + s * 0.45]); }
    this.piece(part, pts, st);
  }
  // A pipe along points. The strip's height goes once around it.
  pipe(strip, points, r, { sides = 8, u0 } = {}) {
    const P = points.map((p) => new THREE.Vector3(...p)), n = P.length, len = [0];
    for (let i = 1; i < n; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
    const dir = P.map((_, i) => (i === 0 ? P[1].clone().sub(P[0]) : i === n - 1 ? P[i].clone().sub(P[i - 1]) : P[i + 1].clone().sub(P[i]).normalize().add(P[i].clone().sub(P[i - 1]).normalize())).normalize());
    let up = Math.abs(dir[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const rings = P.map((p, i) => {
      up = up.clone().addScaledVector(dir[i], -up.dot(dir[i])).normalize();
      const side = dir[i].clone().cross(up);
      let k = 1;
      if (i > 0 && i < n - 1) k = 1 / Math.max(0.5, dir[i].dot(P[i].clone().sub(P[i - 1]).normalize()));
      return Array.from({ length: sides + 1 }, (_, j) => { const a = (j % sides) / sides * TAU; return p.clone().addScaledVector(up, Math.cos(a) * r * k).addScaledVector(side, Math.sin(a) * r * k).toArray(); });
    });
    const total = len.at(-1), id = this.patches.length, base = this.m.keys.length;
    this.patches.push({ strip: S[strip], w: total, u0: u0 ?? this.rnd() * 2, tall: TAU * r });
    rings.forEach((ring, i) => ring.forEach((p, j) => { this.m.v(p, [id, 0], `pipe${id}:${i}:${j % sides}`); this.local.push([id, len[i] / total, j / sides]); }));
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = base + i * (sides + 1) + j, b = a + 1, c = a + sides + 1, d = c + 1; this.m.tri(a, d, c); this.m.tri(a, b, d); }
    // Flat ends
    for (const [i, flip] of [[0, true], [n - 1, false]]) {
      const ring = rings[i].slice(0, sides), st = ring.map((_, j) => { const a = j / sides * TAU; return [0.5 + Math.cos(a) * 0.4, 0.5 + Math.sin(a) * 0.4]; });
      this.piece("cap", flip ? [...ring].reverse() : ring, flip ? st.reverse() : st);
    }
  }
  wheel(x, y, z, r, w, sides = 18) {
    const at = (a, zz) => [x + zz, y + Math.sin(a) * r, z + Math.cos(a) * r];
    this.patch("rubber", TAU * r, (s, t) => at(-s * TAU, (t - 0.5) * w), { ns: sides, smoothKey: `wheel${this.patches.length}`, u0: 0 });
    for (const side of [1, -1]) {
      const pts = [], st = [];
      for (let i = 0; i < sides; i++) { const a = -side * i / sides * TAU; pts.push(at(a, side * w / 2)); st.push([0.5 + Math.cos(a) * 0.49, 0.5 + Math.sin(a) * 0.49]); }
      this.piece("wheel", pts, st);
    }
  }
  finish() {
    const INSET = 1.2;                         // pixels kept clear of the neighboring strip
    const trim = [], g = (() => {
      this.local.forEach(([id, s, t], i) => {
        const p = this.patches[id];
        let u, v;
        if (p.part) { const [x, y, w, h] = PART[p.part]; u = (x + s * w) / W; v = 1 - (y + (1 - t) * h) / H; }
        else { u = (p.u0 + s * p.w) / 2; v = 1 - (p.strip.y + INSET + (1 - t) * (p.strip.h - 2 * INSET)) / H; }
        trim.push([u, v]);
      });
      this.m.uv = trim.flat();
      return this.m.build();
    })();
    const { from } = g.userData, own = this.pack();
    const ownUv = new Float32Array(from.length * 2);
    from.forEach((i, k) => { const [id, s, t] = this.local[i], [x, y, w, h] = own.rects[id], p = this.patches[id], pad = p.part ? 0 : Math.min(INSET, h * 0.1); ownUv[k * 2] = (x + s * w) / own.w; ownUv[k * 2 + 1] = 1 - (y + pad + (1 - t) * (h - 2 * pad)) / own.h; });
    g.userData = { trimUv: g.attributes.uv, ownUv: new THREE.BufferAttribute(ownUv, 2) };
    return { geometry: g, patches: this.patches, own, strips: new Set(this.patches.map((p) => p.strip.id)), ...counts(g) };
  }
  // Packs every patch into the smallest texture (sides are powers of two) at 512 pixels per metre. Identical small parts share a spot.
  pack() {
    const seen = new Map(), boxes = [];
    this.patches.forEach((p, i) => {
      if (p.part && seen.has(p.part)) { boxes.push({ i, same: seen.get(p.part) }); return; }
      const b = { i, w: p.part ? PART[p.part][2] : Math.max(2, Math.round(p.w * PXM)), h: p.part ? PART[p.part][3] : Math.max(2, Math.round(p.tall * PXM)) };
      if (p.part) seen.set(p.part, i);
      boxes.push(b);
    });
    const list = boxes.filter((b) => b.same === undefined).sort((a, b) => b.h - a.h || b.w - a.w), GAP = 2;
    const sizes = [];
    for (let a = 7; a <= 11; a++) sizes.push([2 ** a, 2 ** (a - 1)], [2 ** a, 2 ** a]);
    for (const [w, h] of sizes) {
      const shelves = [], rects = {};
      let y = 0;
      const ok = list.every((b) => {
        if (b.w > w) return false;
        let s = shelves.find((q) => q.h >= b.h && q.x + b.w <= w);
        if (!s) { s = { y, h: b.h, x: 0 }; y += b.h + GAP; if (y - GAP > h) return false; shelves.push(s); }
        rects[b.i] = [s.x, s.y, b.w, b.h];
        s.x += b.w + GAP;
        return true;
      });
      if (!ok) continue;
      for (const b of boxes) if (b.same !== undefined) rects[b.i] = rects[b.same];
      return { w, h, rects, used: list.reduce((n, b) => n + b.w * b.h, 0) / (w * h) };
    }
  }
}
// Draws an item's own textures by copying its patches out of the sheet.
export function ownTextures(item, sheet) {
  const out = {};
  for (const k of ["color", "orm", "normal", "flat"]) {
    const c = canvas(item.own.w, item.own.h), x = c.getContext("2d");
    item.patches.forEach((p, i) => {
      const [dx, dy, w, h] = item.own.rects[i];
      if (p.part) { const [px, py, pw, ph] = PART[p.part]; x.drawImage(sheet[k], px, py, pw, ph, dx, dy, w, h); return; }
      for (let at = 0, sx = Math.round((p.u0 / 2) * W) % W; at < w;) { const n = Math.min(W - sx, w - at); x.drawImage(sheet[k], sx, p.strip.y, n, p.strip.h, dx + at, dy, n, h); at += n; sx = 0; }
    });
    out[k] = c;
  }
  return out;
}
export const memory = (w, h, maps = 3) => textureBytes(w, h) * maps;

const turnY = (a) => new THREE.Matrix4().makeRotationY(a), turnX = (a) => new THREE.Matrix4().makeRotationX(a), turnZ = (a) => new THREE.Matrix4().makeRotationZ(a);
const Q = Math.PI / 2;
function pallet() {
  const I = new Item(11), top = 0.144;
  [-0.3275, -0.165, 0, 0.165, 0.3275].forEach((z, i) => {
    const w = i % 2 ? 0.1 : 0.145;
    I.board(1.2, 0.022, w, [0, top - 0.011, z], { face: i === 1 || i === 4 ? "plankB" : "plankA" });
    for (const x of [-0.54, 0, 0.54]) for (const d of i % 2 ? [0] : [-0.035, 0.035]) I.stud("nail", [x + d * 0.5, top, z + d], [0, 1, 0], 0.009);
  });
  for (const x of [-0.5275, 0, 0.5275]) {
    I.board(0.8, 0.022, 0.145, [x, 0.111, 0], { turn: turnY(Q), face: "plankB" });
    for (const z of [-0.35, 0, 0.35]) I.board(0.145, 0.078, 0.1, [x, 0.061, z], { face: "plankB", edge: "plankB", end: "end", under: false });
  }
  for (const z of [-0.35, 0, 0.35]) I.board(1.2, 0.022, 0.1, [0, 0.011, z], { face: "plankA" });
  return I.finish();
}
function crate() {
  const I = new Item(23), L = 0.5, D = 0.36, HT = 0.3, post = 0.036;
  for (const x of [-1, 1]) for (const z of [-1, 1]) I.board(HT + 0.02, post, post, [x * (L / 2 - post / 2 - 0.012), HT / 2 + 0.012, z * (D / 2 - post / 2 - 0.012)], { turn: turnZ(Q), face: "edge", edge: "edge" });
  for (let k = 0; k < 3; k++) {
    const y = 0.05 + k * 0.1;
    for (const s of [1, -1]) {
      I.board(L, 0.012, 0.086, [0, y, s * (D / 2 - 0.006)], { turn: turnX(Q * s), face: k === 1 ? "plankB" : "plankA" });
      I.board(D - 0.024, 0.012, 0.086, [s * (L / 2 - 0.006), y, 0], { turn: turnY(Q * s).multiply(turnX(Q)), face: k === 2 ? "plankB" : "plankA" });
      for (const x of [-1, 1]) { I.stud("nail", [x * (L / 2 - 0.03), y + 0.018, s * D / 2], [0, 0, s], 0.0065); I.stud("nail", [x * (L / 2 - 0.03), y - 0.018, s * D / 2], [0, 0, s], 0.0065); }
    }
  }
  for (let k = 0; k < 4; k++) I.board(L - 0.026, 0.01, 0.076, [0, 0.016, -0.125 + k * 0.0835], { face: "plankB", ends: false });
  // Steel bands folded around the long sides
  for (const x of [-0.13, 0.13]) for (const s of [1, -1]) {
    I.board(HT - 0.01, 0.002, 0.026, [x, HT / 2 + 0.002, s * (D / 2 + 0.001)], { turn: turnX(Q * s).multiply(turnY(Q)), face: "galv", edge: "galv", ends: false, under: false });
    for (const y of [0.05, 0.15, 0.25]) I.stud("bolt", [x, y, s * (D / 2 + 0.002)], [0, 0, s], 0.008);
  }
  return I.finish();
}
function bench() {
  const I = new Item(37), L = 1.5;
  for (let k = 0; k < 4; k++) I.board(L, 0.034, 0.098, [0, 0.435, 0.17 - k * 0.112], { face: k === 2 ? "plankB" : "plankA" });
  const lean = 0.22;
  for (let k = 0; k < 3; k++) I.board(L, 0.03, 0.098, [0, 0.55 + k * 0.118, -0.262 - k * 0.026], { turn: turnX(Q - lean), face: k === 1 ? "plankB" : "plankA" });
  for (const x of [-0.58, 0.58]) {
    I.pipe("paint", [[x, 0, 0.23], [x, 0.36, 0.2], [x, 0.4, 0.17], [x, 0.4, -0.17], [x, 0.43, -0.225], [x, 0.84, -0.335]], 0.02);
    I.pipe("paint", [[x, 0, -0.32], [x, 0.39, -0.16]], 0.02);
    I.pipe("paint", [[x, 0.16, 0.2], [x, 0.16, -0.25]], 0.014, { sides: 6 });
    I.pipe("paint", [[x, 0.4, 0.2], [x, 0.6, 0.215], [x, 0.63, 0.19], [x, 0.63, -0.25]], 0.017);
    for (let k = 0; k < 4; k++) I.stud("bolt", [x, 0.452, 0.17 - k * 0.112], [0, 1, 0], 0.013);
    for (let k = 0; k < 3; k++) I.stud("bolt", [x, 0.55 + k * 0.118 + 0.0035, -0.262 - k * 0.026 + 0.0146], [0, 0.22, 1], 0.013);
  }
  I.board(0.14, 0.003, 0.05, [0, 0.668, -0.272], { turn: turnX(Q - lean), face: "galv", edge: "galv", under: false, ends: false });
  return I.finish();
}
function barrier() {
  const I = new Item(41), L = 1.3;
  for (const [y, h] of [[0.89, 0.16], [0.58, 0.16]]) I.board(L, 0.024, h, [0, y, 0], { turn: turnX(Q), face: "band", edge: "edge" });
  for (const x of [-0.47, 0.47]) {
    for (const s of [1, -1]) {
      I.pipe("galv", [[x, 0.03, s * 0.28], [x, 1.0, s * 0.032]], 0.02, { sides: 4 });
      I.board(0.085, 0.045, 0.085, [x, 0.0225, s * 0.283], { face: "rubber", edge: "rubber", end: "rubber", under: false });
    }
    I.pipe("galv", [[x, 0.3, 0.2], [x, 0.3, -0.2]], 0.013, { sides: 6 });
    for (const y of [0.89, 0.58]) for (const d of [-0.04, 0.04]) for (const s of [1, -1]) I.stud("bolt", [x + 0.06, y + d, s * 0.012], [0, 0, s], 0.015);
  }
  return I.finish();
}
function truck() {
  const I = new Item(53), bend = (x) => [[x, 0.05, 0.02], [x, 0.98, -0.06], [x, 1.08, -0.1], [x, 1.14, -0.19], [x, 1.14, -0.24]];
  for (const x of [-0.17, 0.17]) {
    I.pipe("paint", bend(x), 0.017);
    I.pipe("rubber", [[x, 1.14, -0.2], [x, 1.14, -0.33]], 0.022, { sides: 8 });
    I.pipe("paint", [[x, 0.62, -0.03], [x, 0.2, -0.17], [x, 0.135, -0.16]], 0.013, { sides: 6 });
    I.wheel(x * 1.62, 0.13, -0.14, 0.13, 0.065);
  }
  for (const [y, z] of [[0.3, -0.002], [0.55, -0.023], [0.8, -0.045], [0.98, -0.06]]) I.pipe("paint", [[-0.17, y, z], [0.17, y, z]], 0.013, { sides: 6 });
  I.pipe("galv", [[-0.33, 0.13, -0.14], [0.33, 0.13, -0.14]], 0.011, { sides: 6 });
  I.board(0.42, 0.006, 0.24, [0, 0.02, 0.135], { face: "galv", edge: "galv", end: "galv" });
  I.board(0.42, 0.006, 0.12, [0, 0.077, 0.018], { turn: turnX(Q), face: "paint", edge: "paint", end: "paint" });
  for (const x of [-0.17, 0.17]) I.stud("bolt", [x, 0.08, 0.021], [0, 0, 1], 0.015);
  // Load plate across two rungs
  I.board(0.26, 0.003, 0.13, [0, 0.675, -0.016], { turn: turnX(Q - 0.085), face: "galv", edge: "galv", ends: false });
  const n = new THREE.Vector3(0, 0.085, 1).normalize(), c = [0, 0.675, -0.016], q = (x, y) => [c[0] + x, c[1] + y * n.z + n.y * 0.004, c[2] - y * n.y + 0.0035];
  I.piece("plate", [q(-0.1, -0.048), q(0.1, -0.048), q(0.1, 0.048), q(-0.1, 0.048)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  return I.finish();
}
export const ITEMS = [["pallet", "Pallet", pallet], ["crate", "Fruit crate", crate], ["bench", "Park bench", bench], ["barrier", "Road barrier", barrier], ["truck", "Sack truck", truck]];
