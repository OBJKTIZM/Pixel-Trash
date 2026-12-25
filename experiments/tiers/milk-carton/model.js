import * as THREE from "three";
import { material as sheetMaterial, uvOf } from "/experiments/tiers/damage/sheet.js";

// A half gallon milk carton with a gable top, sealed, at four tier steps and with four kinds of damage (see card.md).
// The sizes are the library's milk carton spec. New here against the 20 triangle probe: the gable ends are tucked in under
// the roof, as folded board makes them; the roof and the fin are drawn from both faces; and opposite walls share one picture
// (you never see both at once), so the print is about half as sharp again on the same 512 px.
// Sizes in mm, built in metres. Y up, front faces +Z, standing at y = 0.

const MM = 0.001;
const W = 95, H = 241, ROOF = 47.5, FIN = 12.5, h = W / 2, EAVE = H - ROOF - FIN;
const TUCK = 24;     // how far in from the wall each gable end's tip sits, up under the ridge
const THICK = 2.5;   // the fin: up to four layers of board, pressed
const SLOPE = Math.hypot(h, ROOF), LEAN = Math.hypot(TUCK, ROOF);   // up a roof panel, and up a gable end

// What each step builds.
const STEPS = {
  "far": { noFin: true },
  "lowest": { finBox: false },
  "one up": { finBox: true },
  "two up": { finBox: true },   // the same shape: nothing left on the card shows as shape at 0.6 m (see notes.md)
};

// ---- Texture layout (512 x 512, canvas pixels) ----
// Each chart is a flat piece of board: [left, top, pixels per mm, mm wide, mm tall], drawn as seen from outside, upright.
const T = 512, S = 1.95;
const CHART = {
  front: [4, 4, S, W, EAVE],          // the front wall, and the back
  side:  [198, 4, S, W, EAVE],        // the right wall, and the left
  roof:  [4, 366, S, W, SLOPE],       // both roof panels, ridge at the top
  gable: [198, 366, S, W, LEAN],      // both gable ends
  bottom: [392, 366, 1.22, W, W],
  fin:   [392, 4, S, FIN, W],         // the fin's face, turned on its side: its top edge is at the left
  edge:  [428, 4, S, 5, W],           // the fin's top edge and ends: cut board
  inside: [396, 196, 1.2, W, 135],    // bare board, for damage that shows the inside: lit at the top, dark at the bottom
};
const uv = (name, x, y) => { const [l, t, s, , tall] = CHART[name]; return [(l + x * s) / T, 1 - (t + (tall - y) * s) / T]; };

// ---- Damage: one thing that happened, on the lowest step only ----
// Tears are drawn once, here, in mm on the face they cross (x from its left, y from its bottom), so the shape and the paint agree.
const TEAR = {
  cut: {   // the front right corner of the top, torn off
    front: [[W, EAVE - 52], [78, EAVE - 14], [62, EAVE]],
    side: [[48, EAVE], [26, EAVE - 38], [0, EAVE - 52]],
    roof: [[62, 0], [46, SLOPE * 0.55], [56, SLOPE]],
    fin: [[56, 0], [63, 5], [49, FIN]],
  },
  open: {  // the right wall, split down its front corner and peeled back
    side: [[0, 148], [50, 138], [56, 52], [0, 34]],
    front: [[W, 148], [W, 34]],
  },
};
// The same tears for the shared version: straight, because the sheet's torn card brings its own ragged edge.
const STRAIGHT = {
  cut: { front: [[W, EAVE - 52], [62, EAVE]], side: [[48, EAVE], [0, EAVE - 52]], roof: [[62, 0], [54, SLOPE]], fin: TEAR.cut.fin },
  open: { side: TEAR.open.side },
};
// Bent: the top shoved back and to the left, the front right shoulder stove in, the ridge sagging after it. It moves corners only.
function crush([x, y, z]) {
  if (y < EAVE) return [x, y, z];
  const right = (x + h) / W, up = (y - EAVE) / ROOF;
  if (y > EAVE + 1) return [x - 18 - 8 * right, y - 8 - 38 * right, z - 10 - 8 * Math.max(0, up - 1) * 4];
  return x > 0 && z > 0 ? [x - 42, y - 50, z - 42] : [x - 12, y - (x > 0 ? 10 : 2), z - 8];
}

class Part {
  constructor(move) { this.move = move; this.pos = []; this.nor = []; this.uv = []; this.idx = []; }
  // A face from its corners, counterclockwise from outside: a fan, or the triangles given. Each corner: [x, y, z], [u, v].
  // If moved corners have folded it, each triangle gets its own flat shading.
  face(corners, tris) {
    if (this.move) corners = corners.map(([p, t]) => [this.move(p), t]);
    tris ??= corners.slice(2).map((_, k) => [0, k + 1, k + 2]);
    const V = corners.map(([p]) => new THREE.Vector3(...p));
    const flat = tris.map(([a, b, c]) => V[b].clone().sub(V[a]).cross(V[c].clone().sub(V[a])).normalize());
    const put = (list, n) => { const first = this.pos.length / 3; for (const [p, t] of list) { this.pos.push(...p.map((v) => v * MM)); this.uv.push(...t); this.nor.push(...n.toArray()); } return first; };
    if (flat.every((n) => n.dot(flat[0]) > 0.9999)) { const first = put(corners, flat[0]); for (const t of tris) this.idx.push(...t.map((i) => first + i)); }
    else tris.forEach((t, k) => { const first = put(t.map((i) => corners[i]), flat[k]); this.idx.push(first, first + 1, first + 2); });
  }
  // A flat outline of any shape, [x, y] in mm on its picture, counterclockwise.
  outline(points, corner) {
    this.face(points.map(([x, y]) => corner(x, y)), THREE.ShapeUtils.triangulateShape(points.map(([x, y]) => new THREE.Vector2(x, y)), []));
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

// The open flap: the piece out of the right wall, swung out on its uncut edge, more at the foot than at the top.
function flap() {
  const [c, b, a, d] = TEAR.open.side;
  const swing = ([x, y], [hx], turn, sag) => { const r = hx - x, s = (turn * Math.PI) / 180; return [h + r * Math.sin(s), y - sag, h - hx + r * Math.cos(s)]; };
  return { a, b, c, d, A: [h, a[1], h - a[0]], B: [h, b[1], h - b[0]], C1: swing(c, b, 70, 16), D1: swing(d, a, 112, 4) };
}

const I = (p, x, y) => [p, uv("inside", x, y)];   // a corner on the bare board picture
// What shows through the torn top. off: mm in from the outer faces, for when those are drawn from both sides.
function inside(part, off) {
  const e = EAVE, top = EAVE + ROOF, tip = [TUCK - h + off, top, 0];
  part("inside").face([I([h, e - off, -h + off], 0, 95), I([-h, e - off, -h + off], W, 95), I([-h, top - off, -0.2], W, 135), I([h, top - off, -0.2], 0, 135)].reverse());
  part("inside").face([I([-h + off, e, h], 0, 95), I(tip, h, 135), I([-h + off, e, -h], W, 95)].reverse());
  part("inside").face([I([h - off, e - 95, h - off], W, 0), I([h - off, e, -h], W, 62), I([-h, e, -h], 0, 62), I([-h, e, h - off], 0, 40)]);
}

// ---- The shared version's added faces, from the shared damage sheet or the carton's own texture. ----
function fromSheet(kind, part) {
  const on = (name) => { const p = uvOf(name); return (at, x, y) => [at, [p.u0 + (p.u1 - p.u0) * x, p.v0 + (p.v1 - p.v0) * y]]; };   // x, y: 0 to 1 across the patch
  const dark = on("hollow"), torn = on("torn card");
  const front = (x, y, off = 0) => [x - h, y, h + off], side = (x, y, off = 0) => [h + off, y, h - x];
  const roof = (x, s, off = 0) => [x - h, EAVE + (s / SLOPE) * ROOF + off * 0.707, h - (s / SLOPE) * h + off * 0.707];
  // A ragged edge along a tear, half a millimetre off the face: 2 mm onto the print, 4 mm of teeth past it. The tear runs with what is left on its left.
  const edge = (put, [px, py], [qx, qy], from = 0) => {
    const l = Math.hypot(qx - px, qy - py), nx = (qy - py) / l, ny = (px - qx) / l, P = (x, y, k, u, v) => torn(put(x + nx * k, y + ny * k, 0.5), u, v), to = from + l / 80;
    part("damage").face([P(px, py, -2, from, 0.6), P(px, py, 4, from, 0.84), P(qx, qy, 4, to, 0.84), P(qx, qy, -2, to, 0.6)]);
  };
  if (kind === "paint") {
    // Two scorches folded round the corner, one low and wide, one above it and narrow, so together they climb like a flame.
    // s: mm round the corner, minus on the front. 1 mm off both walls.
    const scorch = on("scorch");
    for (const [L, R, mid, tall] of [[-84, 94, 36, 260], [-46, 60, 98, 200]]) {
      const lo = Math.max(0.5, mid - tall / 2), hi = Math.min(EAVE - 1, mid + tall / 2), P = (s, y) => scorch(s < 0 ? [h + 1 + s, y, h + 1] : [h + 1, y, h + 1 - s], (s - L) / (R - L), 0.5 + (y - mid) / tall);
      part("damage, over").face([P(L, lo), P(0, lo), P(0, hi), P(L, hi)]);
      part("damage, over").face([P(0, lo), P(R, lo), P(R, hi), P(0, hi)]);
    }
  }
  if (kind === "bent") {
    // The two long folds, broken white: a flat strip of torn card along each, 2.4 mm wide with one ragged side, half a millimetre off.
    // A viewer missed the crush both without them and with them. (The sheet's scratch has dark sides, and looked like steel wire on card.)
    const V = (p) => new THREE.Vector3(...crush(p));
    for (const [from, to, one, other] of [[[-h, 0, h], [h, EAVE, h], [h, 0, h], [-h, EAVE, h]], [[h, 0, h], [h, EAVE, -h], [h, 0, -h], [h, EAVE, h]]]) {
      const a = V(from), b = V(to), d = b.clone().sub(a), n1 = V(one).sub(a).cross(d).normalize(), n2 = d.clone().cross(V(other).sub(a)).normalize();
      const n = n1.add(n2).normalize(), w = n.clone().cross(d).normalize().multiplyScalar(1.2), P = (p, k, u, v) => torn(p.clone().addScaledVector(w, k).addScaledVector(n, 0.5).toArray(), u, v);
      part("damage").face([P(a, -1, 0, 0.63), P(b, -1, 1, 0.63), P(b, 1, 1, 0.74), P(a, 1, 0, 0.74)]);
    }
  }
  if (kind === "cut") {
    // The inside comes from the bare board patch in the carton's own texture, half a millimetre in from the two-sided roof. (The sheet's
    // hollow is near black: in a pale box it looked like a lid of tar.) The sheet gives the three ragged edges.
    inside((name) => part("gable ends"), 0.5);
    const { front: f, side: s, roof: r } = STRAIGHT.cut;
    edge(front, f[0], f[1]); edge(side, s[0], s[1], 0.1); edge(roof, r[0], r[1], 0.2);
  }
  if (kind === "open") {
    // The flap: the carton's own print outside, torn card inside with its teeth past the free edge. One dark sheet across the inside; two ragged edges.
    const { a, b, c, d, A, B, C1, D1 } = flap(), S1 = (p) => uv("side", ...p), past = (P, Q) => P.map((v, k) => v + (v - Q[k]) * 0.09);
    part("walls").face([[D1, S1(d)], [A, S1(a)], [B, S1(b)], [C1, S1(c)]]);
    part("damage").face([torn(past(C1, B), 0, 0.77), torn(B, 0, 0), torn(A, 0.5, 0), torn(past(D1, A), 0.5, 0.77)]);
    part("damage").face([dark([1 - h, 0, h - 1], 0, 0.3), dark([h - 1, 0, 1 - h], 1, 0.3), dark([h - 1, EAVE, 1 - h], 1, 1), dark([1 - h, EAVE, h - 1], 0, 1)]);
    edge(side, c, b); edge(side, a, d, 0.2);
  }
}

export const steps = ["far", "lowest", "one up", "two up"];
export const shared = ["paint", "bent", "cut", "open"];     // the same damage with no texture of its own: { damage, shared: true }
export const damages = ["paint", "bent", "cut", "open"];   // no "missing": it is one folded sheet, so no part can come off

export default function make(step = "lowest", opts = {}) {
  const K = STEPS[step], D = opts.damage, SHARED = !!(D && opts.shared), CUTS = SHARED ? STRAIGHT[D] : TEAR[D];
  if (!K) throw new Error(`no step "${step}"`);
  if (D && !(damages.includes(D) && step === "lowest")) throw new Error(`no "${D}" damage on "${step}"`);
  const parts = new Map();
  // Opposite faces share one picture. A damaged carton's untouched faces keep the undamaged picture, as parts of their own.
  const part = (name, hurt = true) => { const key = D && !SHARED && !hurt ? `${name}, untouched` : name; return parts.get(key) ?? parts.set(key, new Part(D === "bent" && !name.startsWith("damage") && crush)).get(key); };
  const t = K.finBox ? THICK / 2 : 0, ridge = EAVE + ROOF * (1 - t / h);   // the roof panels stop at the fin's faces
  const peak = K.noFin ? H : EAVE + ROOF;   // far: no fin, so the roof itself rises to the full height

  // Turned half way round, a piece makes its opposite.
  for (const near of [true, false]) {
    const at = near ? (p) => p : ([x, y, z]) => [-x, y, -z];
    // Two walls
    const wall = (name, put) => {
      const c = (x, y) => [at(put(x, y)), uv(name, x, y)], tear = near && CUTS?.[name];
      if (!tear) part("walls", near).face([c(0, 0), c(W, 0), c(W, EAVE), c(0, EAVE)]);
      else if (D === "cut") part("walls").outline(name === "front" ? [[0, 0], [W, 0], ...tear, [0, EAVE]] : [[0, 0], [W, 0], [W, EAVE], ...tear], c);
      else part("walls").outline(name === "front" ? [[0, 0], [W, 0], [W, EAVE], [0, EAVE]] : [[0, 0], [W, 0], [W, EAVE], [0, EAVE], ...tear], c);
    };
    wall("front", (x, y) => [x - h, y, h]);
    wall("side", (x, y) => [h, y, h - x]);
    // A roof panel, drawn from both faces: its underside shows past the tucked gable end.
    const top = K.noFin ? peak : ridge, up = (y) => K.noFin ? SLOPE : ((y - EAVE) / ROOF) * SLOPE, R = (x, s) => [at([x - h, EAVE + (s / up(top)) * (top - EAVE), h + (s / up(top)) * (t - h)]), uv("roof", x, s)];
    if (near && D === "cut") part("roof").outline([[0, 0], ...CUTS.roof, [0, SLOPE]], R);
    else part(D === "cut" && !SHARED ? "back roof" : "roof", near).face([R(0, 0), R(W, 0), R(W, up(top)), R(0, up(top))]);
    // A gable end, leaning in from the eave. Its tip lies on the line where the two roof panels meet, inside the fin.
    const G = (x, z, y, u, v) => [at([x, y, z]), uv("gable", u, v)], torn = near && D === "cut";
    part("gable ends", near).face([torn ? G(h, h - 48, EAVE, 48, 0) : G(h, h, EAVE, 0, 0), G(h, -h, EAVE, W, 0), G(h - TUCK, 0, peak, h, LEAN)]);
    if (K.finBox) {
      const F = (x, y) => uv("fin", y - (H - FIN) < 0 ? FIN : H - y, x); // the fin's picture lies on its side
      part("fin").face([[at([-h, ridge, t]), F(0, ridge)], [at([h, ridge, t]), F(W, ridge)], [at([h, H, t]), F(W, H)], [at([-h, H, t]), F(0, H)]]);
      const E = (a, b) => uv("edge", a, b);
      part("fin").face([[at([h, ridge, t]), E(0, 0)], [at([h, ridge, -t]), E(THICK, 0)], [at([h, H, -t]), E(THICK, FIN)], [at([h, H, t]), E(0, FIN)]]);
    }
  }
  const F = (x, y) => uv("fin", H - y, x);
  if (K.finBox) part("fin").face([[[-h, H, t], uv("edge", 0, 0)], [[h, H, t], uv("edge", 0, W)], [[h, H, -t], uv("edge", THICK, W)], [[-h, H, -t], uv("edge", THICK, 0)]]);
  else if (!K.noFin) part("fin").outline([[0, 0], ...(D === "cut" ? CUTS.fin : [[W, 0], [W, FIN]]), [0, FIN]], (x, y) => [[x - h, ridge + y, 0], F(x, ridge + y)]);
  part("bottom").face([[[-h, 0, -h], uv("bottom", 0, 0)], [[h, 0, -h], uv("bottom", W, 0)], [[h, 0, h], uv("bottom", W, W)], [[-h, 0, h], uv("bottom", 0, W)]]);

  if (SHARED) fromSheet(D, part);
  else if (D === "cut") {
    // The far roof panel's and gable's undersides, bare; then one sheet standing in for all that is below: level at the eaves, falling to the torn corner.
    inside(part, 0);
  }
  else if (D === "open") {
    // The flap, swung out on its uncut edge, more at the foot than at the top; and one sheet across the inside, corner to corner.
    const S1 = (p) => uv("side", ...p), { a, b, c, d, A, B, C1, D1 } = flap();
    part("flap").face([[D1, S1(d)], [A, S1(a)], [B, S1(b)], [C1, S1(c)]]);
    part("flap").face([I(C1, 8, 132), I(B, 58, 126), I(A, 62, 72), I(D1, 8, 66)]);
    part("inside").face([I([-h, 0, h], 0, 0), I([h, 0, -h], W, 0), I([h, EAVE, -h], W, 80), I([-h, EAVE, h], 0, 80)]);
  }

  const tornOpen = D === "cut" || D === "open";   // then the bottom shows from inside too
  const group = new THREE.Group(), whole = materials(!!opts.clean), hurt = D && !SHARED ? materials(!!opts.clean, D) : whole;
  group.name = `milk carton, ${step}${D ? `, ${D}` : ""}`;
  for (const [name, b] of parts) {
    if (name.startsWith("damage")) { const m = new THREE.Mesh(b.geometry(), sheetMaterial(name === "damage, over" ? "blend" : "cut")); m.name = name; group.add(m); continue; }
    const mats = name.endsWith("untouched") ? whole : hurt, sheet = /^(roof|fin)/.test(name) || (tornOpen && name === "bottom");
    const m = new THREE.Mesh(b.geometry(), sheet ? mats.both : mats.one); m.name = name; group.add(m);
  }
  return group;
}

// ---- The texture set, drawn once and shared by every step ----

const sets = {};
function materials(clean, damage = "") {
  const key = `${clean} ${damage}`;
  if (sets[key]) return sets[key];
  const { color, normal, rough } = paint(clean, damage);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; };
  const one = new THREE.MeshStandardMaterial({ name: "coated board", map: tex(color, true), normalMap: tex(normal, false), roughnessMap: tex(rough, false), roughness: 1, metalness: 0 });
  const two = one.clone(); two.name = "coated board, both faces"; two.side = THREE.DoubleSide;
  return (sets[key] = { one, both: two });
}
function canvas() { const c = document.createElement("canvas"); c.width = c.height = T; return c; }

const hash = (x, y, s = 0) => { let v = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), f = (t) => t * t * (3 - 2 * t), fx = f(x - xi), fy = f(y - yi), l = (a, b, t) => a + (b - a) * t;
  return l(l(hash(xi, yi, s), hash(xi + 1, yi, s), fx), l(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), fx), fy);
}
const cloud = (x, y, s) => 0.55 * noise(x, y, s) + 0.3 * noise(x * 2, y * 2, s + 1) + 0.15 * noise(x * 4, y * 4, s + 2);

const BOARD = "#e4dfd3", RED = "#b3161c", EDGE = "#c9bfa9", MILK = "#f4f1e8", LINE = "#a9a294";

// The clean pass: board and print only, each at its own strength.
function print(g) {
  g.fillStyle = BOARD; g.fillRect(0, 0, T, T);
  const on = (name, draw) => { const [l, t, s, w, tall] = CHART[name]; g.save(); g.beginPath(); g.rect(l - 3, t - 3, w * s + 6, tall * s + 6); g.clip(); g.translate(l, t); g.scale(s, s); draw(w, tall); g.restore(); };   // mm, y down from the top
  const text = (words, x, y, px, wide, fill, font = "800", face = "Helvetica, Arial, sans-serif") => { g.font = `${font} ${px}px ${face}`; g.fillStyle = fill; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(words, x, y, wide); };
  // The red top runs down over the eaves and ends in a wave, like poured milk. Both ends meet at the corners.
  const top = (w) => { g.fillStyle = RED; g.beginPath(); g.moveTo(-3, -3); g.lineTo(w + 3, -3); g.lineTo(w + 3, 24); g.lineTo(w, 24); g.bezierCurveTo(w * 0.72, 40, w * 0.62, 12, w * 0.42, 20); g.bezierCurveTo(w * 0.25, 27, w * 0.15, 14, 0, 24); g.lineTo(-3, 24); g.fill(); };
  on("front", (w) => {
    top(w);
    text("MEADOW", h, 57, 21, 82, RED, "900"); text("DAIRY", h, 73, 15, 60, RED, "700");
    // A glass of milk
    g.fillStyle = RED; g.beginPath(); g.moveTo(29, 84); g.lineTo(66, 84); g.lineTo(61, 134); g.lineTo(34, 134); g.fill();
    g.fillStyle = MILK; g.beginPath(); g.moveTo(32.2, 94); g.bezierCurveTo(42, 89, 52, 99, 62.8, 93); g.lineTo(58.8, 131.5); g.lineTo(36.2, 131.5); g.fill();
    text("WHOLE MILK", h, 153, 13.5, 82, RED, "900"); text("HALF GALLON  1.89 L", h, 166, 6.6, 70, RED, "700");
  });
  on("side", (w) => {
    top(w);
    text("KEEP COLD", h, 50, 11, 70, RED, "900");
    g.strokeStyle = g.fillStyle = "#2a2522"; g.lineWidth = 0.8; g.strokeRect(18, 62, 59, 66);
    text("Nutrition Facts", h, 70, 7, 54, "#2a2522", "900"); g.fillRect(20, 73, 55, 1.6);
    for (let i = 0; i < 9; i++) { const y = 78.5 + i * 5.2, long = 16 + 18 * hash(i, 1, 5); g.fillRect(21, y, long, 1.5); g.fillRect(66, y, 7, 1.5); g.globalAlpha = 0.45; g.fillRect(20, y + 3, 55, 0.35); g.globalAlpha = 1; }
    let x = 30; for (let i = 0; i < 24; i++) { const a = 0.5 + 1.1 * hash(i, 2, 6); g.fillRect(x, 140, a, 17); x += a + 0.4 + 0.7 * hash(i, 3, 7); }
  });
  on("roof", (w, tall) => { g.fillStyle = RED; g.fillRect(-3, -3, w + 6, tall + 6); text("MILK", h, 49, 22, 46, MILK, "900"); });
  on("gable", (w, tall) => { g.fillStyle = RED; g.fillRect(-3, -3, w + 6, tall + 6); });
  on("fin", (w, tall) => { g.fillStyle = "rgba(120,110,92,0.55)"; for (let y = 1.5; y < tall; y += 3) g.fillRect(2.2, y, 7.6, 0.9); });
  on("edge", (w, tall) => { g.fillStyle = EDGE; g.fillRect(-3, -3, w + 6, tall + 6); g.fillStyle = "#94866c"; for (const x of [0.65, 1.3, 1.95]) g.fillRect(x - 0.12, 0, 0.24, tall); });
  on("inside", (w, tall) => { const f = g.createLinearGradient(0, 0, 0, tall); f.addColorStop(0, "#d8d0bd"); f.addColorStop(0.42, "#b3a78f"); f.addColorStop(0.7, "#5f5444"); f.addColorStop(1, "#1f1a15"); g.fillStyle = f; g.fillRect(-3, -3, w + 6, tall + 6); });
  on("bottom", (w) => { g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h); g.lineTo(w, h); g.moveTo(0, 0); g.lineTo(18, h); g.lineTo(0, w); g.moveTo(w, 0); g.lineTo(w - 18, h); g.lineTo(w, w); g.stroke(); });
}

// Height in mm over the board, for the normal map: folded edges rounded off, crimps on the fin, the bottom's folds.
function relief(name, x, y, w, tall) {
  if (name === "inside") return 0;
  let e = Math.min(x, w - x, y, tall - y), k = 0;
  if (name === "gable") e = Math.min(tall - y, (x - (y / tall) * 0) - h * (1 - y / tall), w - x - h * (1 - y / tall)) * 0.9;
  if (name === "fin") k = x > 2 && x < 10 ? 0.25 * Math.sin((y / 3) * 2 * Math.PI) : 0;
  else if (name === "bottom") k = -0.4 * smooth(1.2, 0, Math.abs(y - h));
  else k = -0.9 * smooth(1.8, 0, e) ** 2;
  return k + 0.05 * noise(x * 0.35, y * 0.05, 3);
}

function paint(clean, damage) {
  const color = canvas(), normal = canvas(), rough = canvas(), g = color.getContext("2d", { willReadFrequently: true });
  print(g);
  const image = g.getImageData(0, 0, T, T), C = image.data, R = new Uint8ClampedArray(T * T * 4), N = new Uint8ClampedArray(T * T * 4);
  for (let i = 0; i < R.length; i += 4) { R[i] = R[i + 1] = R[i + 2] = 135; R[i + 3] = 255; N[i] = N[i + 1] = 128; N[i + 2] = N[i + 3] = 255; }
  for (const [name, [l, t, s, w, tall]] of Object.entries(CHART)) for (let py = t - 3; py < t + tall * s + 3; py++) for (let px = l - 3; px < l + w * s + 3; px++) {
    const x = clamp((px + 0.5 - l) / s, 0, w), y = clamp((py + 0.5 - t) / s, 0, tall), i = (py * T + px) * 4, d = 0.5 / s;
    const at = (a, b) => relief(name, clamp(a, 0, w), clamp(b, 0, tall), w, tall);
    const sx = (at(x + d, y) - at(x - d, y)) / (2 * d), sy = (at(x, y + d) - at(x, y - d)) / (2 * d), L = Math.hypot(sx, sy, 1);
    N[i] = 127.5 * (1 - sx / L) + 0.5; N[i + 1] = 127.5 * (1 + sy / L) + 0.5; N[i + 2] = 127.5 * (1 + 1 / L);
    if (!clean) wear(name, x, y, w, tall, C, R, i);
    if (damage) harm(damage, name, x, y, w, tall, C, R, i);
  }
  g.putImageData(image, 0, 0);
  normal.getContext("2d").putImageData(new ImageData(N, T, T), 0, 0);
  rough.getContext("2d").putImageData(new ImageData(R, T, T), 0, 0);
  return { color, normal, rough };
}

// ---- The wear pass: over the finished clean colours, heavy in a few places. x and y in mm from a piece's top left. ----
const MUD = [92, 74, 53], BARE = [203, 190, 164], MOULD = [74, 82, 58];
function wear(name, x, y, w, tall, C, R, i) {
  if (name === "inside") return;
  let col = [C[i], C[i + 1], C[i + 2]], rough = 0.53;
  const lay = (paint, t, r = 0.95) => { t = clamp(t); col = mix(col, paint, t); rough += (r - rough) * t; };
  const stain = (paint, t) => { t = clamp(t); col = col.map((v, j) => v * (1 + (paint[j] / 255 - 1) * t)); };
  const seed = { front: 11, side: 41, roof: 71, gable: 101, bottom: 131, fin: 161, edge: 191 }[name];
  const c = cloud(x / 16, y / 16, seed), grit = cloud(x / 3.5, y / 3.5, seed + 7);
  if (name === "front" || name === "side") {
    // Mud: the two walls meet at the front right corner, where it climbs highest; low again at the far corners.
    const near = name === "front" ? x : w - x, up = tall - y;
    const line = 12 + 34 * (near / w) ** 2.2 + 12 * (c - 0.5) * smooth(0, 12, Math.min(x, w - x)), dy = up - line;
    stain([205, 182, 148], 0.85 * smooth(1, -2, dy)); stain([196, 162, 116], 0.75 * smooth(1.4, 0, Math.abs(dy)));
    lay(MUD, 0.95 * smooth(0.15, 0.6, 0.95 * (1 - up / (line * 0.85)) + 0.55 * (grit - 0.35)));
  }
  if (name === "front") {
    // One crease low across the left, where the board was squeezed: a broken white line with one bend.
    const d = Math.abs(y - (x < 21 ? 112 + 0.75 * x : 127.75 + 0.2 * (x - 21))), along = smooth(50, 38, x);
    stain([170, 162, 148], 0.6 * along * smooth(3.4, 0, d)); lay([238, 233, 222], along * smooth(0.9, 0.3, d) * smooth(0.3, 0.45, grit));
  }
  if (name === "side") {
    // Old milk, dried yellow in two runs from the eave, with mould where it gathered.
    const run = (at, wide, long) => { const d = Math.abs(x - at - 1.2 * Math.sin(y * 0.09)) - wide - 5 * smooth(long - 26, long - 8, y) * smooth(long, long - 6, y); return smooth(0.8, -0.8, d + 2 * (c - 0.5)) * smooth(long, long - 3, y); };
    const m = Math.max(run(8, 2.4, 92), run(14, 1.1, 56));
    lay([196, 164, 84], 0.8 * m, 0.7); lay(MOULD, 0.9 * m * smooth(0.42, 0.62, 0.6 * grit + 0.5 * smooth(48, 90, y)));
  }
  // Red rubbed off to bare board along the eaves, the upright corners up there, and the roof's ends.
  if (name === "front" || name === "side" || name === "roof" || name === "gable") {
    const eave = name === "front" || name === "side" ? y : tall - y, reach = 0.5 + 7.5 * smooth(0.55, 0.75, c);
    let e = eave < 30 ? Math.min(eave, name === "gable" ? 99 : Math.min(x, w - x)) : 99;
    if (name === "roof") e = Math.min(eave, x, w - x, y + 1);
    lay(BARE, 0.95 * smooth(reach, reach * 0.35, e + 3 * (grit - 0.45)));
  }
  if (name === "fin") stain([190, 168, 128], 0.7 * smooth(0.5, 0.7, c));
  if (name === "bottom") { stain([205, 182, 148], 0.9); lay(MUD, smooth(0.35, 0.65, c * 0.6 + grit * 0.4)); }
  C[i] = col[0]; C[i + 1] = col[1]; C[i + 2] = col[2]; R[i] = R[i + 1] = R[i + 2] = Math.round(rough * 255);
}

// ---- The damage pass: over the wear, one event. x and y in mm from a piece's top left. ----
const FIBRE = [236, 230, 216], CHAR = [22, 18, 16], SINGE = [92, 54, 27], TAN = [186, 146, 88];
function toLine(x, y, line) {   // mm to a broken line
  let best = 1e9;
  for (let k = 1; k < line.length; k++) {
    const [ax, ay] = line[k - 1], dx = line[k][0] - ax, dy = line[k][1] - ay, s = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    best = Math.min(best, Math.hypot(x - ax - s * dx, y - ay - s * dy));
  }
  return best;
}
function harm(kind, name, x, y, w, tall, C, R, i) {
  let col = [C[i], C[i + 1], C[i + 2]], rough = R[i] / 255;
  const lay = (paint, t, r = 0.95) => { t = clamp(t); col = mix(col, paint, t); rough += (r - rough) * t; };
  const up = tall - y, wall = name === "front" || name === "side";
  if (kind === "paint" && wall) {
    // Scorched: fire at the foot of the front right corner, licking up it. One shape across both walls, s mm round the corner.
    const s = name === "front" ? x - w : x, n = cloud(s / 11 + 40, up / 20, 301), fine = cloud(s / 3 + 40, up / 4, 311);
    const lean = 14 + 9 * Math.sin(up * 0.035), half = 46 * Math.max(0, 1 - up / 172) ** 0.75;
    const d = half - Math.abs(s - lean) + 26 * (n - 0.5) + 5 * (fine - 0.5) - 26 * smooth(140, 175, up);
    lay(TAN, 0.8 * smooth(-9, -1, d)); lay(SINGE, 0.95 * smooth(-1.5, 3, d)); lay(CHAR, 0.97 * smooth(3, 9, d), 1);
    lay([120, 114, 106], 0.6 * smooth(12, 16, d) * smooth(0.6, 0.72, fine), 1);
  }
  if (kind === "bent" && wall) {
    // The folds the crush made, broken white where the print cracked.
    const line = [[0, 0], [w, tall]], d = toLine(x, up, line), grit = cloud(x / 3, y / 3, 321);
    const far = name === "front" ? x / w : 1 - 0.7 * (x / w);
    lay([112, 101, 86], 0.75 * far * smooth(11, 0, d) * (up < line[1][1] * (x / w) ? 1 : 0.35)); lay(FIBRE, smooth(1.5, 0.6, d + 1.2 * (grit - 0.5)) * smooth(0.25, 0.5, far * 0.6 + grit * 0.5));
  }
  // Torn board: the print layer comes away and leaves a ragged white edge.
  const at = name === "fin" ? [y, FIN - x] : [x, up], line = TEAR[kind]?.[name];
  if (line) { const g = cloud(at[0] / 5, at[1] / 5, 331); lay(FIBRE, smooth(0.6, -0.4, toLine(...at, line) - 1.2 - 5.5 * Math.max(0, g - 0.3))); }
  C[i] = col[0]; C[i + 1] = col[1]; C[i + 2] = col[2]; R[i] = R[i + 1] = R[i + 2] = Math.round(rough * 255);
}
