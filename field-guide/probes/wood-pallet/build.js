// Probe: wood pallet, first round and quick checks on drafts 0.3 and 0.4. Builds both variants, the picks and three damages from
// spec.json, and measures them back. Built only from the spec, the shared lists, the builder notes, the map and the boards recipe
// page. Each "guess N" is explained in the report. The whole boards recipe is (proposed): this is the first object built on it.
import { THREE, mm, resolve, optionsOf, box, points, canvasTexture, upright, nameParts, detailAt, marker } from "../tools/probe.js";

export const damages = ["snapped", "cracked", "burned"];
export const showcase = ["gma 48 by 40", "eur 1200 by 800"];
// Boards recipe step 7: the spot for broken edges is a tall strip at the right of the bottom half (was guess 14).
export const brokenSpot = [0.905, 0.005, 0.995, 0.495];

// Triangle steps. The boards recipe's own (step 9): going down, the bottom deck's undersides drop first, "before the builder
// notes' step 1"; going up, the top deck's top edges take a bevel (as step 5), then splinter teeth (as step 1). Its Defaults give
// the bevel (3 mm) and the teeth (four at each end, the gaps 6 to 14 mm deep). Draft 0.3 rounds the notches' top corners, so the
// builder notes' rule 5 joins: rounded edges lose pieces a step at a time, four, three, two, one flat bevel, hard. The notch
// itself stays at every step (builder notes, "Never goes": a cut that shapes the outline stays modeled).
// As built a notch corner is three pieces (draft 0.4's phrase and rule 5; was guess 17). Going up it takes four, rule 5's top.
export const ladder = {
  down: [
    { rule: "boards 9", what: "the bottom deck's undersides drop: faces nobody sees", set: { dropUnder: true } },
    { rule: 5, what: "the notches' rounded corners: two pieces", set: { notchPieces: 2 } },
    { rule: 5, what: "the notches' rounded corners: one flat bevel", set: { notchPieces: 1 } },
    { rule: 5, what: "the notches' corners: hard, the round only in the normal map", set: { notchPieces: 0 } },
  ],
  up: [
    { rule: 5, what: "the notches' rounded corners: four pieces", set: { notchPieces: 4 } },
    { rule: "boards 9", what: "the top deck's top edges take one flat bevel, 3 mm", set: { bevel: 3 } },
    { rule: "boards 9", what: "splinters at the top deck's board ends: each end cut into four teeth", set: { splinters: true } },
  ],
};

// ---------- Numbers ----------
// From the boards recipe's Defaults: not guesses. Draft 0.3's recipe page took most of the first round's guesses into Defaults.
const R = {
  nail: 8, twoNailsUpTo: 133, shadeMin: 0.03, shadeMax: 0.1,
  seed: 7,            // "Shading seed" (was guess 10)
  inner: 0.6,         // "Inside faces, for dark gaps: about 0.6 of the tint's brightness" (was guess 11, 0.62)
  bevel: 3,           // "Bevel, going up" (was a step guess)
  teeth: [6, 14],     // "Splinters, going up": the gaps between the four teeth (was a step guess)
  jag: [12, 38],      // "Snapped": how far the teeth reach past the break (was guess 12)
  burnReach: 0.75,    // "Burned": the fire's reach in metres from the top deck's front right corner (was guess 13)
};
// From the shared lists: a part thinner than about 6 mm at 2 m is drawn in the texture, not the mesh. Used to flag gaps.
const THIN = 6;
// Draft 0.4 settles the first quick check's guesses 17 to 19: the notch phrase gives the radius's default (0.75 times the depth,
// was guess 18) and "three straight pieces as built" (was guess 17), as does the builder notes' rule 5 ("a small rounded corner
// is built at three"); rule 5 also puts a hollow corner's fewer pieces just outside the round, touching it (was guess 19).
const G = {
  notchPieces: 3,     // used only if the phrase names no count: rule 5's three
  tangentBelow: true, // rule 5: on a hollow corner, the fewer pieces sit just outside the round, touching it
};
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const countIn = (text) => WORDS[String(text).trim().split(/\s+/)[0]] ?? null;

// ---------- Small helpers ----------
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const inRect = ([u0, v0, u1, v1], a, b) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalOf = (t) => cross(sub(t[1], t[0]), sub(t[2], t[0]));
function tri(out, a, b, c, want) {
  const t = [a, b, c], n = normalOf(t);
  if (Math.hypot(...n) < 1e-12) return;
  out.push(want && dot(n, want) < 0 ? [a, c, b] : t);
}
const quad = (out, a, b, c, d, want) => { tri(out, a, b, c, want); tri(out, a, c, d, want); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const area2 = (poly) => poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const ccw = (poly) => (area2(poly) > 0 ? poly : [...poly].reverse());
// A polygon moved in by d on every side (counterclockwise in, counterclockwise out): for the bevel step.
function inset(poly, d) {
  const n = poly.length;
  return poly.map((p, i) => {
    const a = poly[(i - 1 + n) % n], b = poly[(i + 1) % n];
    const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const n1 = [-e1[1] / l1, e1[0] / l1], n2 = [-e2[1] / l2, e2[0] / l2], k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    return [p[0] + (d * (n1[0] + n2[0])) / k, p[1] + (d * (n1[1] + n2[1])) / k];
  });
}

// ---------- Board outlines ----------
// A board in its own terms: `along` its length from l0 to l1, `across` its width from w0 to w1. Gives [along, across] points.
// Each end may have teeth (gaps cut in between four tips that stay at the end) or a jag (tips sticking out past the end, for a
// snapped board); each corner may be chamfered; each long side may be ragged, as [[along, inset], ...] from l0 to l1.
function outline({ l: [l0, l1], w: [w0, w1] }, { teeth = {}, jag = {}, chamfer = {}, ragged = {} } = {}) {
  const pts = [];
  const side0 = ragged.w0, side1 = ragged.w1;
  const c = (k) => chamfer[k] || 0;
  const endPoints = (at, from, to, sign, gaps, tips) => {   // between the corners, across from `from` to `to`
    const out = [];
    if (gaps) for (let j = 1; j <= 5; j++) out.push([at - (j % 2 ? sign * gaps[(j - 1) / 2] : 0), from + ((to - from) * j) / 6]);
    if (tips) for (let j = 1; j <= 5; j++) out.push([at + (j % 2 ? 0 : sign * tips[j / 2]), from + ((to - from) * j) / 6]);
    return out;
  };
  // side w0, from l0 to l1
  if (side0) side0.forEach(([a, d]) => pts.push([a, w0 + d]));
  else { pts.push([l0 + c("l0w0"), w0]); pts.push([l1 - c("l1w0"), w0]); }
  // end l1, from w0 to w1
  const e1a = side0 ? side0.at(-1)[1] + w0 : w0 + c("l1w0"), e1b = side1 ? w1 - side1.at(-1)[1] : w1 - c("l1w1");
  if (!side0 && c("l1w0")) pts.push([l1, w0 + c("l1w0")]);
  if (jag.l1) { pts.push([l1 + jag.l1[0], e1a]); pts.push(...endPoints(l1, e1a, e1b, 1, null, jag.l1)); pts.push([l1 + jag.l1[3], e1b]); }
  else pts.push(...endPoints(l1, e1a, e1b, 1, teeth.l1, null));
  if (!side1 && c("l1w1")) pts.push([l1, w1 - c("l1w1")]);
  // side w1, from l1 to l0
  if (side1) [...side1].reverse().forEach(([a, d]) => pts.push([a, w1 - d]));
  else { pts.push([l1 - c("l1w1"), w1]); pts.push([l0 + c("l0w1"), w1]); }
  // end l0, from w1 to w0
  const e0a = side1 ? w1 - side1[0][1] : w1 - c("l0w1"), e0b = side0 ? w0 + side0[0][1] : w0 + c("l0w0");
  if (!side1 && c("l0w1")) pts.push([l0, w1 - c("l0w1")]);
  pts.push(...endPoints(l0, e0a, e0b, -1, teeth.l0, null));
  if (!side0 && c("l0w0")) pts.push([l0, w0 + c("l0w0")]);
  return pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-7);
}

// A piece is an outline in the plane of two axes (A, B: 0 x, 1 y, 2 z) pushed out along the third (C) from c0 to c1 (recipe step 3:
// "draw the side as a flat outline and push it out"). `len` is the axis its grain runs along (recipe step 6).
function plainBoard(name, role, [x0, x1], [y0, y1], [z0, z1], lengthAxis, extra = {}) {
  const alongX = lengthAxis === 0;
  const b = { l: alongX ? [x0, x1] : [z0, z1], w: alongX ? [z0, z1] : [x0, x1] };
  return { name, role, A: 0, B: 2, C: 1, len: lengthAxis, c: [y0, y1], board: b, alongX, ...extra };
}
// The board's outline in the piece's (A, B) = (x, z) terms.
const toAB = (pc, pts) => pts.map(([a, w]) => (pc.alongX ? [a, w] : [w, a]));
const boxOf = (poly) => [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[1]))];
const at = (pc, a, b, c) => { const p = [0, 0, 0]; p[pc.A] = a; p[pc.B] = b; p[pc.C] = c; return p; };

// The faces of a piece, each with the axes its texture spot runs along. caps face along C; a0/a1 and b0/b1 are the sides at the
// as-built outline's ends on A and B.
function facesOf(pc) {
  const [a0, a1, b0, b1] = pc.box0, [c0, c1] = pc.c;
  const all = {
    capLo: { first: pc.A, second: pc.B, fr: [a0, a1], sr: [b0, b1], fixed: [pc.C, c0], sign: -1 },
    capHi: { first: pc.A, second: pc.B, fr: [a0, a1], sr: [b0, b1], fixed: [pc.C, c1], sign: 1 },
    a0: { first: pc.B, second: pc.C, fr: [b0, b1], sr: [c0, c1], fixed: [pc.A, a0], sign: -1 },
    a1: { first: pc.B, second: pc.C, fr: [b0, b1], sr: [c0, c1], fixed: [pc.A, a1], sign: 1 },
    b0: { first: pc.A, second: pc.C, fr: [a0, a1], sr: [c0, c1], fixed: [pc.B, b0], sign: -1 },
    b1: { first: pc.A, second: pc.C, fr: [a0, a1], sr: [c0, c1], fixed: [pc.B, b1], sign: 1 },
  };
  const out = {};
  for (const [key, f] of Object.entries(all)) {
    if (pc.hidden?.has(key)) continue;
    out[key] = { ...f, key, piece: pc, grain: f.first === pc.len ? "first" : f.second === pc.len ? "second" : "end" };
  }
  return out;
}
const rectMap = (rc, f, s) => { f = clamp01(f); s = clamp01(s); return rc.rot ? [rc.u0 + (rc.u1 - rc.u0) * s, rc.v0 + (rc.v1 - rc.v0) * f] : [rc.u0 + (rc.u1 - rc.u0) * f, rc.v0 + (rc.v1 - rc.v0) * s]; };
const uvOn = (face, p) => rectMap(face.rect, (p[face.first] - face.fr[0]) / (face.fr[1] - face.fr[0]), (p[face.second] - face.sr[0]) / (face.sr[1] - face.sr[0]));

// Recipe step 7 (was guess 9): every face has its own spot, so each board can take its own shade. The top deck's top faces take
// the top half, each board a strip across its whole width. Everything else is packed in rows into the bottom half at one scale,
// the largest that fits, with gaps of 2 texels (builder notes, "Gaps": a small gap).
function layoutOf(pieces, n) {
  const faces = pieces.flatMap((pc) => Object.values(pc.faces));
  const tops = faces.filter((f) => f.piece.role === "top" && f.key === "capHi").sort((a, b) => a.piece.order - b.piece.order);
  const across = (f) => (f.grain === "first" ? f.sr[1] - f.sr[0] : f.fr[1] - f.fr[0]);
  const gap = 2 / n, total = tops.reduce((s, f) => s + across(f), 0), room = 0.5 - 0.006 - gap * tops.length;
  let v = 0.5 + 0.004;
  for (const f of tops) { const h = (across(f) / total) * room; f.rect = { u0: 0.004, u1: 0.996, v0: v, v1: v + h, rot: f.grain !== "first" }; v += h + gap; }
  const rest = faces.filter((f) => !tops.includes(f)).map((f) => {
    const w = (f.fr[1] - f.fr[0]) * 1000, h = (f.sr[1] - f.sr[0]) * 1000;
    return w >= h ? { f, W: w, H: h, rot: false } : { f, W: h, H: w, rot: true };
  }).sort((a, b) => b.H - a.H || b.W - a.W);
  const region = [0.004, 0.004, brokenSpot[0] - 0.006, 0.496], RW = (region[2] - region[0]) * n, RH = (region[3] - region[1]) * n, g = 2;
  const tryAt = (s) => {
    let x = 0, y = 0, rowH = 0;
    const out = [];
    for (const it of rest) {
      const w = Math.max(1, it.W * s), h = Math.max(1, it.H * s);
      if (w > RW) return null;
      if (x + w > RW) { y += rowH + g; x = 0; rowH = 0; }
      if (y + h > RH) return null;
      out.push([it, x, y, w, h]);
      x += w + g; rowH = Math.max(rowH, h);
    }
    return out;
  };
  let lo = 0.01, hi = 4;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (tryAt(mid)) lo = mid; else hi = mid; }
  for (const [it, x, y, w, h] of tryAt(lo)) it.f.rect = { u0: region[0] + x / n, v0: region[1] + y / n, u1: region[0] + (x + w) / n, v1: region[1] + (y + h) / n, rot: it.rot };
  return { faces, texelsPerMm: lo };
}

// Makes a piece's faces as triangles: [x, y, z, u, v] corners. `poly` is its outline now (a step or damage may change it);
// a wall on the as-built outline's side takes that side's spot; any other wall takes the side it faces most (going up), or the
// spot kept for broken edges (damage). `skip` leaves faces out; `bevel` cuts the top cap's edges.
// Recipe step 5 (was guess 1): a face pressed flat all over is left out (the block pallet's block tops and bottoms); a face
// pressed only in part, like a deck board's underside over the stringers, is kept whole, not cut round the joint.
function emit(out, pc, poly, { skip = new Set(), bevel = 0, odd = "project" } = {}) {
  poly = ccw(poly);
  const faces = pc.faces, [a0, a1, b0, b1] = pc.box0, [c0, c1] = pc.c, cTop = c1 - bevel, eps = 1e-7;
  const V = (p, uv) => [...p, ...uv];
  const cap = (pts, c, key, sign) => {
    const face = faces[key];
    if (!face || skip.has(key)) return;
    for (const ids of THREE.ShapeUtils.triangulateShape(pts.map(([a, b]) => new THREE.Vector2(a, b)), [])) {
      const P = ids.map((i) => at(pc, pts[i][0], pts[i][1], c));
      tri(out, ...P.map((p) => V(p, uvOn(face, p))), at(pc, 0, 0, sign));
    }
  };
  const top = bevel ? inset(poly, bevel) : poly;
  cap(poly, c0, "capLo", -1);
  cap(top, c1, "capHi", 1);
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], e = [q[0] - p[0], q[1] - p[1]], len = Math.hypot(...e);
    if (len < 1e-9) continue;
    const n2 = [e[1] / len, -e[0] / len];
    const on = (k, v) => Math.abs(p[k] - v) < eps && Math.abs(q[k] - v) < eps;
    let key = on(0, a0) ? "a0" : on(0, a1) ? "a1" : on(1, b0) ? "b0" : on(1, b1) ? "b1" : null, broken = false;
    // A notch's rounded corner, any piece of it facing down at all, takes the stringer's bottom spot like the notch's flat top, so
    // the corner's texels stay the same from four pieces down to a hard corner (builder notes: the texture layout never goes).
    if (!key && pc.role === "stringer" && n2[1] < -1e-9) key = "b0";
    if (!key) { if (odd === "broken") broken = true; else key = Math.abs(n2[0]) >= Math.abs(n2[1]) ? (n2[0] < 0 ? "a0" : "a1") : (n2[1] < 0 ? "b0" : "b1"); }
    if (!broken && (skip.has(key) || !faces[key])) continue;
    const P = [at(pc, p[0], p[1], c0), at(pc, q[0], q[1], c0), at(pc, q[0], q[1], cTop), at(pc, p[0], p[1], cTop)];
    const h = (cTop - c0) / (c1 - c0);
    const uv = broken ? [[0, 0], [1, 0], [1, h], [0, h]].map(([f, s]) => inRect(brokenSpot, f, s)) : P.map((pt) => uvOn(faces[key], pt));
    quad(out, ...P.map((pt, k) => V(pt, uv[k])), at(pc, n2[0], n2[1], 0));
    if (bevel && faces.capHi && !skip.has("capHi")) {   // the bevel's slope above this wall, printed from the top's own spot
      const pi = top[i], qi = top[(i + 1) % top.length];
      const B = [at(pc, p[0], p[1], cTop), at(pc, q[0], q[1], cTop), at(pc, qi[0], qi[1], c1), at(pc, pi[0], pi[1], c1)];
      quad(out, ...B.map((pt) => V(pt, uvOn(faces.capHi, pt))), at(pc, n2[0], n2[1], 1));
    }
  }
}

// Soup to a mesh. Normals are smoothed between faces that meet at under 62 degrees (as the panel box probes do).
function meshOf(name, tris, material) {
  const key = (p) => `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)},${Math.round(p[2] * 1e5)}`;
  const faces = tris.map((t) => { const n = normalOf(t), l = Math.hypot(...n) || 1; return { n, u: n.map((v) => v / l) }; });
  const byKey = new Map();
  tris.forEach((t, i) => t.forEach((p) => { const k = key(p); byKey.set(k, [...(byKey.get(k) || []), i]); }));
  const pos = [], nor = [], uv = [];
  tris.forEach((t, i) => t.forEach((p) => {
    const sum = [0, 0, 0];
    for (const j of byKey.get(key(p))) if (dot(faces[i].u, faces[j].u) > 0.47) faces[j].n.forEach((v, k) => (sum[k] += v));
    const l = Math.hypot(...sum) || 1;
    pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]); nor.push(...sum.map((v) => v / l));
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([...Array(pos.length / 3).keys()]);
  return Object.assign(new THREE.Mesh(g, material), { name });
}

// ---------- Reading the block ----------

const numberIn = (text, re) => { const m = re.exec(String(text)); return m ? +m[1] : null; };
const phrase = (list, name) => (list || []).find((p) => String(p).split(",")[0].trim() === name);
// "from 0.15 to 0.85 of the face's width and 0.25 to 0.75 of its height"
function bandOf(text) {
  const m = /from ([\d.]+) to ([\d.]+) of the face's width and ([\d.]+) to ([\d.]+) of its height/.exec(String(text));
  return m ? { w: [+m[1], +m[2]], h: [+m[3], +m[4]] } : null;
}
// Boards across a span: `widths` in order, the first and last flush with the span's ends, the rest spread evenly (recipe:
// "the end boards sit flush with the ends and the rest share what is left equally"). Gives [[from, to], ...] and the gap.
function spread([s0, s1], widths) {
  const free = s1 - s0 - widths.reduce((a, b) => a + b, 0), gap = free / Math.max(1, widths.length - 1);
  let x = s0;
  return { at: widths.map((w) => { const r = [x, x + w]; x += w + gap; return r; }), gap };
}

// ---------- The two ways of holding the decks apart ----------

// nailed to stringers: three stringers on edge along the length (x), the deck boards across them (along z).
function stringerPallet(facts, s, r, layout, nTop, detail = {}) {
  const L = mm(s.length), W = mm(s.width), t = mm(s["board thickness"]), bw = mm(s["board width"]), lw = mm(s["lead board width"]);
  const st = mm(s["stringer thickness"]), sh = mm(s["stringer height"]), bm = mm(s["bottom middle"]), nd = mm(s["notch depth"]);
  const H = 2 * t + sh, yS = [t, t + sh], notes = [];
  if (countIn(layout.stringers) !== 3) notes.push(`the stringers line asks for ${layout.stringers.split(" ")[0]}: built three`);
  if (countIn(layout["bottom deck"]) !== 5) notes.push(`the bottom deck asks for ${layout["bottom deck"].split(" ")[0]} boards: built five`);
  const pieces = [];
  // Notches: "centered over the opening between a bottom lead board and the middle bottom boards, 12 mm shorter than that opening
  // along the bottom edge; its top flat, its two top corners rounded to a radius of 0.5 to 1 times the notch depth" (draft 0.3;
  // settles guess 3, a plain rectangle). Recipe step 3: drawn in the stringer's side outline and pushed out.
  const notchText = phrase(facts.shape["fixed details"], "notches");
  const shortfall = mm(numberIn(notchText, /([\d.]+) mm shorter/) ?? 0);
  const open = [-L / 2 + lw, -bm / 2], nl = open[1] - open[0] - shortfall, xc = (open[0] + open[1]) / 2;
  const notches = r.fixed.includes("notches") && nl > 0 && nd > 0 ? [[xc - nl / 2, xc + nl / 2], [-xc - nl / 2, -xc + nl / 2]] : [];
  // Draft 0.4: "a radius of 0.5 to 0.75 times the notch depth, 0.75 by default" (settles guess 18, which built 0.75 from the
  // middle of draft 0.3's 0.5 to 1). The cap keeps the top flat at every range corner (see fits). The min() only guards a
  // build outside the ranges.
  const rr = /radius of ([\d.]+) to ([\d.]+) times the notch depth(?:, ([\d.]+) by default)?/.exec(String(notchText));
  if (rr && !rr[3]) notes.push("the notch radius has no default: built at the middle of its range");
  const share = rr ? (rr[3] != null ? +rr[3] : (+rr[1] + +rr[2]) / 2) : 0;
  const rad = Math.min(share * nd, nd, nl / 2 - mm(1));
  // "each corner three straight pieces as built" (settles guess 17).
  const built = WORDS[/each corner (\w+) straight pieces? as built/.exec(String(notchText))?.[1]] ?? G.notchPieces;
  if (built !== 3) notes.push(`the notch's corners are built at ${built} pieces, but the ladder steps from three`);
  const k = detail.notchPieces ?? built;   // rule 5: 4, 3, 2 pieces, 1 a flat bevel, 0 a hard corner
  // A corner's points, from the notch's side wall to its top flat: `cx` is the round's middle along the length, `dir` -1 for the
  // left corner (the round runs from 180 to 90 degrees) and +1 for the right (90 to 0). As built and going up, the points sit on
  // the round. Going down, the pieces sit just outside the round, each touching it at its middle (draft 0.4's rule 5, "so the
  // corner doesn't fill in"; settles guess 19, built the same way). Pieces on the round would fill the hollow corner in a little
  // more at each step down, onto texels of the stringer's side the model as built leaves empty.
  const corner = (cx, dir) => {
    const cy = yS[0] + nd - rad, a0 = dir < 0 ? Math.PI : Math.PI / 2, a1 = dir < 0 ? Math.PI / 2 : 0;   // in the walk's order
    if (!k || rad <= 0) return [[cx + dir * rad, yS[0] + nd]];
    const on = (a, d = rad) => [cx + d * Math.cos(a), cy + d * Math.sin(a)];
    if (k >= built || !G.tangentBelow) return Array.from({ length: k + 1 }, (_, j) => on(a0 + ((a1 - a0) * j) / k));
    // Lines touching the round where it starts (a0), at each piece's middle, and where it ends (a1); the points are where they meet.
    const touch = [a0, ...Array.from({ length: k }, (_, j) => a0 + ((a1 - a0) * (j + 0.5)) / k), a1];
    return touch.slice(1).map((b, j) => { const a = touch[j]; return on((a + b) / 2, rad / Math.cos((b - a) / 2)); });
  };
  const zs = [W / 2 - st / 2, 0, -(W / 2 - st / 2)];
  zs.forEach((z, i) => {
    const poly = [[-L / 2, yS[0]]];
    for (const [n0, n1] of notches) poly.push([n0, yS[0]], ...corner(n0 + rad, -1), ...corner(n1 - rad, 1), [n1, yS[0]]);
    poly.push([L / 2, yS[0]], [L / 2, yS[1]], [-L / 2, yS[1]]);
    pieces.push({ name: `stringer ${i}`, role: "stringer", A: 0, B: 1, C: 2, len: 0, c: [z - st / 2, z + st / 2], poly0: poly, notches, z, order: i });
  });
  // Top deck: as many as the top boards pick; a lead board at each end, flush with the stringers' ends; the rest spread evenly.
  const topW = [lw, ...Array(Math.max(0, nTop - 2)).fill(bw), lw], top = spread([-L / 2, L / 2], topW);
  top.at.forEach(([x0, x1], i) => pieces.push(plainBoard(`top ${i}`, "top", [x0, x1], [H - t, H], [-W / 2, W / 2], 2, { lead: i === 0 || i === topW.length - 1, order: i })));
  // Bottom deck: a lead board at each end, and three board-width boards spread evenly over the bottom middle, "the outer two's
  // outer edges at its ends" (draft 0.3; settles guess 2, which read it the same way).
  const mid = spread([-bm / 2, bm / 2], [bw, bw, bw]);
  const bottoms = [[-L / 2, -L / 2 + lw, true], ...mid.at.map(([a, b]) => [a, b, false]), [L / 2 - lw, L / 2, true]];
  bottoms.forEach(([x0, x1, lead], i) => pieces.push(plainBoard(`bottom ${i}`, "bottom", [x0, x1], [0, t], [-W / 2, W / 2], 2, { lead, middle: !lead, under: "capLo", order: i })));
  const supports = pieces.filter((p) => p.role === "stringer");
  return {
    pieces, H, L, W, t, notes, gaps: { top: top.gap, bottom: mid.gap, notch: nl, notchRadius: rad, notchFlat: nl - 2 * rad },
    nailedOn: (pc) => supports,                 // every deck board is nailed to the three stringers
    front: { piece: "stringer 0", key: "capHi", at: [0, (yS[0] + yS[1]) / 2, W / 2] },
  };
}

// nailed to blocks: nine blocks under three flat stringer boards across the width, the deck boards along the length (x).
function blockPallet(facts, s, r, layout, nTop, own) {
  const L = mm(s.length), W = mm(s.width), t = mm(s["board thickness"]), bw = mm(s["board width"]), lw = mm(s["lead board width"]);
  const bh = mm(s["block height"]);
  // The stringer boards: "as thick as the deck boards" (draft 0.3; settles guess 6, which read it the same way).
  if (!/as thick as the deck boards/.test(layout.stringers)) notes.push("the stringers line gives the stringer boards no thickness: built as thick as the deck boards");
  const sbT = t;
  const yB = [t, t + bh], ySB = [t + bh, t + bh + sbT], H = 2 * t + bh + sbT, notes = [];
  if (countIn(layout.blocks) !== 9) notes.push(`the blocks line asks for ${layout.blocks.split(",")[0]}: built nine`);
  const pieces = [];
  // Blocks: rows under each long edge and down the middle, flush with the outside; a lead board width along the length; the
  // edge rows a board width across, the middle row a lead board width.
  const rows = [[W / 2 - bw, W / 2], [-lw / 2, lw / 2], [-W / 2, -W / 2 + bw]];
  const cols = [[-L / 2, -L / 2 + lw], [-lw / 2, lw / 2], [L / 2 - lw, L / 2]];
  let k = 0;
  // Recipe step 6 (was guess 8): a block's grain runs along its longest side. Its top and bottom are pressed flat under a
  // stringer board and on a bottom board, so they are left out (recipe step 5).
  rows.forEach((z, ri) => cols.forEach((x, ci) => {
    const longest = x[1] - x[0] >= z[1] - z[0] ? 0 : 2;
    pieces.push({ ...plainBoard(`block ${k++}`, "block", x, yB, z, longest), hidden: new Set(["capLo", "capHi"]), row: ri, col: ci, order: k });
  }));
  // Stringer boards: across the width, lead board wide, laid flat, one on each line of three blocks across, flush with the outside.
  cols.forEach((x, i) => pieces.push(plainBoard(`stringer board ${i}`, "stringer board", x, ySB, [-W / 2, W / 2], 2, { order: i })));
  // Top deck: along the length on the stringer boards, flush with the ends; lead boards at both long edges and down the middle,
  // board-width boards between, spread evenly. A count the pick sets is split between the two spaces.
  const extra = Math.max(0, nTop - 3), front = Math.ceil(extra / 2), back = extra - front;
  const sFront = spread([lw / 2, W / 2 - lw], [0, ...Array(front).fill(bw), 0]), sBack = spread([-W / 2 + lw, -lw / 2], [0, ...Array(back).fill(bw), 0]);
  const topZ = [[W / 2 - lw, W / 2, true], ...sFront.at.slice(1, -1).reverse().map(([a, b]) => [a, b, false]), [-lw / 2, lw / 2, true], ...sBack.at.slice(1, -1).reverse().map(([a, b]) => [a, b, false]), [-W / 2, -W / 2 + lw, true]];
  // Corner chamfers: "each corner of the top deck cut off at 45 degrees, 17 mm along each side".
  const ch = r.fixed.includes("corner chamfers") ? mm(numberIn(phrase(own["fixed details"], "corner chamfers"), /([\d.]+) mm along each side/) ?? 0) : 0;
  topZ.forEach(([z0, z1], i) => {
    const chamfer = {};
    if (ch && Math.abs(z1 - W / 2) < 1e-9) Object.assign(chamfer, { l0w1: ch, l1w1: ch });
    if (ch && Math.abs(z0 + W / 2) < 1e-9) Object.assign(chamfer, { l0w0: ch, l1w0: ch });
    pieces.push(plainBoard(`top ${i}`, "top", [-L / 2, L / 2], [H - t, H], [z0, z1], 0, { lead: topZ[i][2], chamfer, order: i }));
  });
  // Bottom deck: three boards along the length under the block rows, each as wide as its row's blocks. Draft 0.4 makes their
  // chamfers a fixed detail: "bottom chamfers, both top edges of each bottom board cut off along its length at 45 degrees, 7 mm
  // along each side" (draft 0.3 had it in the layout line, read the same way). Seen end on, its outline is pushed out along x.
  const c = r.fixed.includes("bottom chamfers") ? mm(numberIn(phrase(own["fixed details"], "bottom chamfers"), /([\d.]+) mm along each side/) ?? 0) : 0;
  if (r.fixed.includes("bottom chamfers") && !c) notes.push("the bottom chamfers' phrase gives no size: built square");
  rows.forEach(([z0, z1], i) => {
    const poly = [[z0, 0], [z1, 0], [z1, t - c], [z1 - c, t], [z0 + c, t], [z0, t - c]];
    pieces.push({ name: `bottom ${i}`, role: "bottom", A: 2, B: 1, C: 0, len: 0, c: [-L / 2, L / 2], poly0: poly, board: { l: [-L / 2, L / 2], w: [z0, z1] }, alongX: true, lead: i === 1, middle: i === 1, under: "b0", order: i });
  });
  const blocks = pieces.filter((p) => p.role === "block"), boards = pieces.filter((p) => p.role === "stringer board");
  return {
    pieces, H, L, W, t, notes, gaps: { top: Math.min(sFront.gap, sBack.gap) }, bottomChamfer: c,
    // The top deck is nailed through the stringer boards; the bottom boards to the blocks above them.
    nailedOn: (pc) => (pc.role === "top" ? boards : blocks),
    front: { piece: "block 1", key: "b1", at: [0, (yB[0] + yB[1]) / 2, W / 2] },
    corner: ch,
  };
}

// ---------- The model ----------

function buildModel(spec, { variant, state = "whole", damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, tints: tinted = {}, step = 0, skip = [], seed = R.seed, only = null }) {
  const facts = spec.facts, own = facts.variants?.[variant] || {};
  const detail = damage ? {} : detailAt(ladder, step, skip);
  const r = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  const s = { ...r.sizes };
  for (const w of own.without || []) delete s[w];   // the template: `without` also drops a size the variant doesn't have
  const nailedTo = own.recipe?.["nailed to"] ?? facts.shape.recipe["nailed to"];
  const layout = { ...facts.shape.layout, ...(own.layout || {}) };
  const topPick = r.picks["top boards"] ?? optionsOf(facts, "top boards")[0];   // a pick's first option is its default
  const nTop = WORDS[topPick] ?? 7;
  const finish = r.picks.finish ?? optionsOf(facts, "finish")[0];
  const plan = nailedTo === "blocks" ? blockPallet(facts, s, r, layout, nTop, own) : stringerPallet(facts, s, r, layout, nTop, detail);
  const { pieces, H, L, W } = plan;
  const cls = spec.classes[variant]?.class ?? "medium";
  const texSize = spec.shared.classTable[cls].texture;

  // The outlines as built, their faces and the texture layout: the same for every step and damage.
  for (const pc of pieces) {
    pc.poly0 ??= toAB(pc, outline(pc.board, { chamfer: pc.chamfer }));
    pc.box0 = boxOf(pc.poly0);
    pc.faces = facesOf(pc);
  }
  const lay = layoutOf(pieces, texSize);
  const random = rng(seed);
  // Recipe step 6 (was guess 10): neighbors in a row alternate a little lighter and darker, by amounts from the seed (Defaults: 7).
  const byRole = {};
  for (const pc of pieces) (byRole[pc.role] ||= []).push(pc);
  for (const list of Object.values(byRole)) list.sort((a, b) => a.order - b.order).forEach((pc, i) => (pc.shade = 1 + (i % 2 ? 1 : -1) * (R.shadeMin + random() * (R.shadeMax - R.shadeMin))));
  const bounds = [[-L / 2, L / 2], [0, H], [-W / 2, W / 2]];
  for (const f of lay.faces) f.outer = bounds[f.fixed[0]].some((v) => Math.abs(v - f.fixed[1]) < 1e-6);

  // ---------- Steps and damage change outlines ----------
  const tops = pieces.filter((p) => p.role === "top");
  const shapes = new Map(pieces.map((pc) => [pc.name, { poly: pc.poly0, odd: "project" }]));
  const gone = new Set(), paintNotes = { stripes: [], cracks: [], heat: null, charCracks: [] };
  if (detail.splinters) for (const pc of tops) {
    const rand = rng(seed * 31 + pc.order), gaps = () => [0, 1, 2].map(() => mm(R.teeth[0] + rand() * (R.teeth[1] - R.teeth[0])));
    shapes.get(pc.name).poly = toAB(pc, outline(pc.board, { chamfer: pc.chamfer, teeth: { l0: gaps(), l1: gaps() } }));
  }
  const supportsOf = (pc) => plan.nailedOn(pc).map((sp) => {   // where a board crosses what it is nailed to, along its length
    const a = pc.alongX ? 0 : 2, bb = box3(sp);
    return { sp, from: Math.max(bb[a][0], pc.board.l[0]), to: Math.min(bb[a][1], pc.board.l[1]) };
  }).filter((x) => x.to > x.from).sort((a, b) => a.from - b.from);
  let broken = null;
  if (damage === "snapped") {
    // Recipe Defaults, "Snapped": the top row's end board on the hero side (+X on a stringer pallet, the front on a block
    // pallet), a lead board, breaks at its middle support, the part toward the hero gone; its teeth reach 12 to 38 mm past the
    // break. Draft 0.4's recipe moved the Default from the second board to the lead board, as the spec's prose has it.
    const across = (pc) => (pc.board.w[0] + pc.board.w[1]) / 2;
    const pc = [...tops].sort((a, b) => across(b) - across(a))[0];
    if (!pc.lead) plan.notes.push("snapped: the hero side's end top board isn't a lead board");
    const sup = supportsOf(pc), mid = sup[Math.floor(sup.length / 2)], rand = rng(seed * 17);
    const lb = mid.to, jag = [0, 1, 2, 3].map(() => mm(R.jag[0] + rand() * (R.jag[1] - R.jag[0])));
    shapes.set(pc.name, { poly: toAB(pc, outline({ l: [pc.board.l[0], lb], w: pc.board.w }, { chamfer: { l0w0: pc.chamfer?.l0w0, l0w1: pc.chamfer?.l0w1 }, jag: { l1: jag } })), odd: "broken" });
    broken = { pc, at: lb };
    // Recipe step 8: a board that is gone leaves its nail heads and a cleaner stripe printed on what it lay on.
    for (const x of sup.filter((x) => x.from >= lb - 1e-9)) paintNotes.stripes.push({ board: pc, support: x });
  }
  if (damage === "cracked") {
    // Shared lists: one to three cracks in the texture, from an edge. Recipe step 8: along the grain from a board's end, through
    // the nails. Recipe Defaults, "Cracked" (was guess 12): three cracks, on the first, middle and last top boards, 0.4 of the
    // length, through the first row of nails, from the end at +Z or +X.
    const list = [...tops].sort((a, b) => a.order - b.order);
    for (const pc of [list[0], list[Math.floor(list.length / 2)], list.at(-1)]) paintNotes.cracks.push(pc);
  }
  if (damage === "burned") {
    // Shared lists: thin parts burn through in places and some are gone, edges eaten in by up to a third of their width; thick
    // parts keep their outline. Recipe step 8: thin boards go first, stringers and blocks last. Recipe Defaults, "Burned" (was
    // guess 13): the fire starts at the top deck's front right corner and reaches about 0.75 m; the nearest top board is gone,
    // the other deck boards eaten in by a third of their width times the heat, the bottom deck 0.6 as far; stringers and blocks
    // only char.
    const heat = (x, z, k = 1) => k * clamp01(1 - Math.hypot(x - L / 2, z - W / 2) / R.burnReach);
    paintNotes.heat = heat;
    const deck = pieces.filter((p) => p.role === "top" || p.role === "bottom");
    const nearest = (pc) => { const b = box3(pc); return Math.hypot(Math.max(0, L / 2 - b[0][1]), Math.max(0, W / 2 - b[2][1])); };
    const first = tops.reduce((a, b) => (nearest(b) < nearest(a) ? b : a));
    gone.add(first.name);
    for (const pc of deck) {
      if (gone.has(pc.name) || pc.C !== 1) continue;   // guess 13, what's left of it: a board drawn end on (the block pallet's bottom boards) only chars
      const k = pc.role === "top" ? 1 : 0.6, rand = rng(seed * 13 + pc.order * 7 + (pc.role === "top" ? 0 : 100));
      const [l0, l1] = pc.board.l, [w0, w1] = pc.board.w, third = (w1 - w0) / 3, n = Math.max(2, Math.round((l1 - l0) / 0.05));
      const side = (w) => Array.from({ length: n + 1 }, (_, j) => { const a = l0 + ((l1 - l0) * j) / n; const [x, z] = pc.alongX ? [a, w] : [w, a]; return [a, third * heat(x, z, k) * (0.55 + 0.45 * rand())]; });
      const s0 = side(w0), s1 = side(w1), ch = pc.chamfer || {};
      // a chamfered corner stays cut at least as far as its chamfer, so the burned outline never reaches past the one as built
      s0[0][1] = Math.max(s0[0][1], ch.l0w0 || 0); s0.at(-1)[1] = Math.max(s0.at(-1)[1], ch.l1w0 || 0);
      s1[0][1] = Math.max(s1[0][1], ch.l0w1 || 0); s1.at(-1)[1] = Math.max(s1.at(-1)[1], ch.l1w1 || 0);
      if (Math.max(...s0.map((p) => p[1]), ...s1.map((p) => p[1])) < mm(1)) continue;
      const trim = (list) => list.filter((p, j) => j === 0 || j === list.length - 1 || p[1] > 1e-6 || list[j - 1][1] > 1e-6 || list[j + 1][1] > 1e-6);
      shapes.set(pc.name, { poly: toAB(pc, outline(pc.board, { chamfer: pc.chamfer, ragged: { w0: trim(s0), w1: trim(s1) } })), odd: "broken" });
    }
  }
  if (damage === "burned") {
    // Draft 0.4's prose: "Burned boards crack as well as char ... a few cracks along the grain in the charred part"; recipe step
    // 8: "Charred wood cracks along its grain". guess 20: "a few" is three, on the three top boards still there with the longest
    // charred run (heat over 0.35 at the board's middle line), each crack 0.8 of that run long from its hottest end, printed only.
    const runs = [];
    for (const pc of tops) {
      if (gone.has(pc.name)) continue;
      const [l0, l1] = pc.board.l, w = (pc.board.w[0] + pc.board.w[1]) / 2, n = 40, hot = [];
      for (let j = 0; j <= n; j++) { const a = l0 + ((l1 - l0) * j) / n, [x, z] = pc.alongX ? [a, w] : [w, a]; if (paintNotes.heat(x, z, 1.25) > 0.35) hot.push(a); }
      if (hot.length >= 2) runs.push({ pc, from: hot[0], to: hot.at(-1), hotEnd: Math.abs(hot.at(-1) - l1) < Math.abs(hot[0] - l0) ? 1 : 0 });
    }
    runs.sort((a, b) => (b.to - b.from) - (a.to - a.from)).slice(0, 3).forEach((x) => paintNotes.charCracks.push(x));
  }

  // ---------- Texture and material ----------
  const tint = tintsOf(facts, variant, chosen, tinted, finish);
  // A switch starts off (template): the stamp is printed only when it is turned on. resolve() lists every switch as on.
  // Draft 0.3: the block pallet drops the stamp with `without`, so it can't be turned on there. resolve() still lets a switch
  // turned on past a variant's `without`, so the build checks it itself.
  const dropped = (own.without || []).includes("heat-treatment stamp");
  const stamp = flipped["heat-treatment stamp"] === true && !dropped ? bandOf(phrase(facts.switches, "heat-treatment stamp")) : null;
  const brand = r.fixed.includes("brand marks") ? bandOf(phrase(own["fixed details"], "brand marks")) : null;
  const nails = [];
  for (const pc of pieces.filter((p) => p.role === "top" || p.role === "bottom")) for (const x of supportsOf(pc)) nails.push({ pc, ...x });
  const info = { pieces, lay, tint, finish, nails, stamp, brand, plan, damage, paintNotes, broken, gone, seed };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, info));
  const material = new THREE.MeshStandardMaterial({ map: texture, metalness: 0, roughness: 0.88, name: "wood" });

  // ---------- Meshes ----------
  const group = new THREE.Group();
  group.name = "wood pallet";
  for (const pc of pieces) {
    if (gone.has(pc.name) || (only && !only.includes(pc.name))) continue;   // `only`: some pieces alone, for a close-up shot
    const soup = [], sh = shapes.get(pc.name);
    const skipFaces = new Set(detail.dropUnder && pc.under ? [pc.under] : []);
    emit(soup, pc, sh.poly, { skip: skipFaces, bevel: pc.role === "top" && detail.bevel ? mm(detail.bevel) : 0, odd: sh.odd });
    group.add(meshOf(pc.name, soup, material));
  }
  nameParts(group, PART_OF);
  // Markers (builder notes): printed fixed details, and cuts too (settles guess 15): the notches, the corner chamfers and the
  // bottom chamfers. Draft 0.4's builder notes name a cut "in the singular and numbered (`notch 1`)"; the first quick check had
  // the phrase's words (`notches 1`). A printed detail keeps its phrase's words (`brand marks 1`). Each names the part it is on.
  const partOfPiece = (name) => group.getObjectByName(name)?.userData.part;
  const marks = [];
  for (const pc of pieces.filter((p) => p.role === "stringer")) for (const [n0, n1] of pc.notches) marks.push(["notch", [(n0 + n1) / 2, mm(s["board thickness"]) + mm(s["notch depth"]) / 2, pc.z], pc.name]);
  if (plan.corner) for (const pc of tops.filter((p) => p.chamfer && Object.keys(p.chamfer).length)) for (const k of Object.keys(pc.chamfer)) {
    const x = k.startsWith("l0") ? -L / 2 : L / 2, z = k.endsWith("w0") ? -W / 2 : W / 2;
    if (broken?.pc === pc && k.startsWith("l1")) continue;   // snapped: that corner went with the board's far part
    if (!gone.has(pc.name)) marks.push(["corner chamfer", [x - Math.sign(x) * plan.corner / 2, H, z - Math.sign(z) * plan.corner / 2], pc.name]);
  }
  if (plan.bottomChamfer) for (const pc of pieces.filter((p) => p.role === "bottom")) for (const z of [pc.board.w[0] + plan.bottomChamfer / 2, pc.board.w[1] - plan.bottomChamfer / 2])
    marks.push(["bottom chamfer", [0, mm(s["board thickness"]) - plan.bottomChamfer / 2, z], pc.name]);
  if (brand) for (const pc of pieces.filter((p) => p.role === "block" && p.row !== 1)) marks.push(["brand marks", [(pc.box0[0] + pc.box0[1]) / 2, (pc.c[0] + pc.c[1]) / 2, pc.row === 0 ? W / 2 : -W / 2], pc.name]);
  if (stamp) for (const f of stampFaces(pieces, plan)) marks.push(["heat-treatment stamp", f.center, f.face.piece.name]);
  marks.forEach(([name, pos, host], i) => { if (group.getObjectByName(host)) group.add(marker(`${name} ${i}`, pos, partOfPiece(host))); });
  nameParts(group, PART_OF);

  // The front point: the middle of the front stringer's outer face, or of the front middle block's.
  const fp = pieces.find((p) => p.name === plan.front.piece), frontUV = uvOn(fp.faces[plan.front.key], plan.front.at);
  const named = [];   // the code reads the recipe's `nailed to`, never a variant's name
  return {
    group, canvas, texSize, material: [].concat(r.material)[0], sizes: s, named, problems: plan.notes, frontUV, frontMesh: plan.front.piece,
    choices: { nailedTo, topBoards: nTop, finish, gaps: Object.fromEntries(Object.entries(plan.gaps).map(([k, v]) => [k, +(v * 1000).toFixed(1)])), texelsPerMm: +lay.texelsPerMm.toFixed(3) },
  };
}

// A piece's box as [[x0, x1], [y0, y1], [z0, z1]].
function box3(pc) {
  const out = [[0, 0], [0, 0], [0, 0]];
  out[pc.A] = [pc.box0[0], pc.box0[1]]; out[pc.B] = [pc.box0[2], pc.box0[3]]; out[pc.C] = [...pc.c];
  return out;
}

// The switch: "printed on the outer face of each outer stringer, from 0.02 to 0.1 of the face's width and 0.5 to 0.9 of its height".
// guess 5: the width is counted from the left as you face that face. On a block pallet the outer stringers are the stringer
// boards at the ends, whose outer face is their 22 mm edge.
function stampFaces(pieces, plan) {
  const out = [];
  for (const pc of pieces) {
    let key = null;
    if (pc.role === "stringer" && Math.abs(Math.abs(pc.z) - (plan.W / 2 - (pc.c[1] - pc.c[0]) / 2)) < 1e-9) key = pc.z > 0 ? "capHi" : "capLo";
    if (pc.role === "stringer board" && Math.abs(Math.abs((pc.box0[0] + pc.box0[1]) / 2) - (plan.L / 2 - (pc.box0[1] - pc.box0[0]) / 2)) < 1e-9) key = (pc.box0[0] + pc.box0[1]) / 2 > 0 ? "a1" : "a0";
    if (!key || !pc.faces[key]) continue;
    const f = pc.faces[key], c = [0, 0, 0];
    c[f.first] = (f.fr[0] + f.fr[1]) / 2; c[f.second] = (f.sr[0] + f.sr[1]) / 2; c[f.fixed[0]] = f.fixed[1];
    out.push({ face: f, center: c });
  }
  return out;
}

// ---------- Tints and texture ----------

// Tints, written like picks: the `tints` option first, then a pick by the zone's name (unless a pick has that name), then the
// variant's own tints, then the spec's, first word first. The spec's prose: "Painted ... takes the blue tint; bare takes the
// others", so a painted pallet with no color chosen is blue. guess 16: what the color words look like.
const COLOR = { "pale yellow": "#d8c293", tan: "#b08a5e", blue: "#2e5f9f" };
function tintsOf(facts, variant, picks = {}, tints = {}, finish = "bare") {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const list = String(words).split(/\s+or\s+|,\s*/).map((w) => w.trim());
    const set = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined);
    const word = set ?? (finish === "painted" ? list.find((w) => w === "blue") ?? list[0] : list.find((w) => w !== "blue") ?? list[0]);
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#999999");
  }
  return out;
}
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const scale = (hex, f) => hexOf(rgbOf(hex).map((v) => v * f));
const mix = (a, b, t) => hexOf(rgbOf(a).map((v, i) => v + (rgbOf(b)[i] - v) * t));

function paint(ctx, n, { pieces, lay, tint, finish, nails, stamp, brand, plan, damage, paintNotes, broken, seed }) {
  const wood = tint.boards, painted = finish === "painted";
  const R2 = (rc, color) => { ctx.fillStyle = color; ctx.fillRect(rc.u0 * n, rc.v0 * n, (rc.u1 - rc.u0) * n, (rc.v1 - rc.v0) * n); };
  ctx.fillStyle = "#2a241d"; ctx.fillRect(0, 0, n, n);
  const char = "#16120e";
  // A face's spot as a grid of cells in its own terms, so heat (burned) can vary across it.
  const world = (f, a, b) => { const p = [0, 0, 0]; p[f.first] = a; p[f.second] = b; p[f.fixed[0]] = f.fixed[1]; return p; };
  const cellRect = (f, a0, a1, b0, b1) => { const p = uvOn(f, world(f, a0, b0)), q = uvOn(f, world(f, a1, b1)); return { u0: Math.min(p[0], q[0]), v0: Math.min(p[1], q[1]), u1: Math.max(p[0], q[0]), v1: Math.max(p[1], q[1]) }; };
  for (const f of lay.faces) {
    const rand = rng(seed * 101 + f.piece.order * 13 + f.key.length * 7 + f.piece.role.length);
    let base = scale(wood, f.piece.shade * (f.outer ? 1 : R.inner));
    if (damage === "burned") base = scale(base, 0.78);   // smoke over everything
    R2(f.rect, base);
    // Grain along the board's length (recipe step 6); end grain as rings.
    const rc = f.rect, wpx = (rc.u1 - rc.u0) * n, hpx = (rc.v1 - rc.v0) * n;
    const alongU = (f.grain === "first") !== !!rc.rot;
    ctx.globalAlpha = painted ? 0.18 : 0.5;
    if (f.grain === "end") {
      ctx.save(); ctx.beginPath(); ctx.rect(rc.u0 * n, rc.v0 * n, wpx, hpx); ctx.clip();   // the rings stay inside their own spot
      ctx.strokeStyle = scale(base, 0.72); ctx.lineWidth = 1;
      const cx = rc.u0 * n + wpx * (0.3 + rand() * 0.4), cy = rc.v0 * n - hpx * (0.5 + rand());
      for (let k = 1; k < 8; k++) { ctx.beginPath(); ctx.ellipse(cx, cy, k * Math.max(wpx, hpx) * 0.22, k * Math.max(wpx, hpx) * 0.22, 0, 0, 7); ctx.stroke(); }
      ctx.restore();
    } else {
      const lines = Math.max(2, Math.round((alongU ? hpx : wpx) / 3));
      for (let k = 0; k < lines; k++) {
        ctx.fillStyle = scale(base, 0.8 + rand() * 0.12);
        const o = rand();
        if (alongU) ctx.fillRect(rc.u0 * n, rc.v0 * n + o * hpx, wpx, Math.max(0.6, hpx * 0.015));
        else ctx.fillRect(rc.u0 * n + o * wpx, rc.v0 * n, Math.max(0.6, wpx * 0.015), hpx);
      }
    }
    ctx.globalAlpha = 1;
    if (paintNotes.heat) {   // burned: char by the heat at each cell
      const N = 10;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const a0 = f.fr[0] + ((f.fr[1] - f.fr[0]) * i) / N, a1 = f.fr[0] + ((f.fr[1] - f.fr[0]) * (i + 1)) / N;
        const b0 = f.sr[0] + ((f.sr[1] - f.sr[0]) * j) / N, b1 = f.sr[0] + ((f.sr[1] - f.sr[0]) * (j + 1)) / N;
        const p = world(f, (a0 + a1) / 2, (b0 + b1) / 2), h = paintNotes.heat(p[0], p[2], f.piece.role === "top" || f.piece.role === "bottom" ? 1.25 : 0.9);
        if (h > 0.01) R2(cellRect(f, a0, a1, b0, b1), mix(base, char, Math.min(1, h * 1.6)));
      }
    }
  }
  // The edges of the sheet's unused corners stay dark. The spot kept for broken edges: fresh pale wood, or char when burned.
  const spot = { u0: brokenSpot[0], v0: brokenSpot[1], u1: brokenSpot[2], v1: brokenSpot[3] };
  R2(spot, damage === "burned" ? char : scale(mix(wood, "#f1e4c4", 0.5), 1.05));
  if (damage !== "burned") { ctx.globalAlpha = 0.5; for (let k = 0; k < 40; k++) R2({ ...spot, u0: spot.u0 + ((spot.u1 - spot.u0) * k) / 40, u1: spot.u0 + ((spot.u1 - spot.u0) * (k + 0.3)) / 40 }, scale(wood, 0.8)); ctx.globalAlpha = 1; }

  // Nails (recipe step 4): a dark dot about 8 mm across, two on a board up to 133 mm wide and three on a wider one, spread across
  // the board where it crosses what it is nailed to. guess 4: spread at (i + 0.5) / count of the width, on the crossing's middle;
  // on the top deck's top faces and the bottom deck's undersides.
  const dotAt = (f, p, color = "#26211c", d = R.nail) => {
    const [u, v] = uvOn(f, p);
    const pxPerU = ((f.rect.u1 - f.rect.u0) * n) / ((f.rect.rot ? f.sr[1] - f.sr[0] : f.fr[1] - f.fr[0]) * 1000);
    const pxPerV = ((f.rect.v1 - f.rect.v0) * n) / ((f.rect.rot ? f.fr[1] - f.fr[0] : f.sr[1] - f.sr[0]) * 1000);
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(u * n, v * n, Math.max(0.8, (d / 2) * pxPerU), Math.max(0.8, (d / 2) * pxPerV), 0, 0, 7); ctx.fill();
  };
  const nailsOn = (pc, from, to) => {
    const [w0, w1] = pc.board ? pc.board.w : [pc.box0[0], pc.box0[1]], k = (w1 - w0) * 1000 <= R.twoNailsUpTo ? 2 : 3, a = (from + to) / 2;
    return Array.from({ length: k }, (_, i) => { const w = w0 + ((w1 - w0) * (i + 0.5)) / k; return pc.alongX || pc.C === 0 ? [a, w] : [w, a]; });   // [x, z]
  };
  for (const x of nails) {
    const pc = x.pc, face = pc.role === "top" ? pc.faces.capHi : pc.faces[pc.under];
    if (!face) continue;
    const y = face.fixed[0] === 1 ? face.fixed[1] : 0;
    for (const [px, pz] of nailsOn(pc, x.from, x.to)) dotAt(face, [px, y, pz]);
  }
  // Snapped: the gone part's nail heads and a cleaner stripe on what it lay on (recipe step 8).
  for (const { board, support } of paintNotes.stripes) {
    const sp = support.sp, f = sp.faces.capHi ?? sp.faces.b1, b = box3(sp), y = b[1][1];
    const [w0, w1] = board.board.w;
    const corners = board.alongX ? [[support.from, w0], [support.to, w1]] : [[w0, support.from], [w1, support.to]];
    const p = uvOn(f, [corners[0][0], y, corners[0][1]]), q = uvOn(f, [corners[1][0], y, corners[1][1]]);
    R2({ u0: Math.min(p[0], q[0]), v0: Math.min(p[1], q[1]), u1: Math.max(p[0], q[0]), v1: Math.max(p[1], q[1]) }, scale(mix(wood, "#efe2c2", 0.35), board.shade));
    for (const [px, pz] of nailsOn(board, support.from, support.to)) dotAt(f, [px, y, pz]);
  }
  // Cracked: a dark jagged line from the board's far end along the grain, through the first row of nails, 40% of its length.
  for (const pc of paintNotes.cracks) {
    const f = pc.faces.capHi, [l0, l1] = pc.board.l, [w0, w1] = pc.board.w, k = (w1 - w0) * 1000 <= R.twoNailsUpTo ? 2 : 3, w = w0 + (w1 - w0) * (0.5 / k), rand = rng(seed + pc.order * 5);
    ctx.strokeStyle = "#1b1611"; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let j = 0; j <= 16; j++) {
      const a = l1 - (l1 - l0) * 0.4 * (j / 16), ww = w + (rand() - 0.5) * mm(4);
      const [u, v] = uvOn(f, pc.alongX ? [a, f.fixed[1], ww] : [ww, f.fixed[1], a]);
      j ? ctx.lineTo(u * n, v * n) : ctx.moveTo(u * n, v * n);
    }
    ctx.stroke();
  }
  // Burned: a few cracks along the grain in the charred part (guess 20): an ash-gray edge round a black split, so it shows on char.
  for (const { pc, from, to, hotEnd } of paintNotes.charCracks) {
    const f = pc.faces.capHi, [w0, w1] = pc.board.w, rand = rng(seed * 3 + pc.order * 11), w = w0 + (w1 - w0) * (0.3 + rand() * 0.4);
    const len = (to - from) * 0.8, start = hotEnd ? to : from, dir = hotEnd ? -1 : 1;
    const path = Array.from({ length: 17 }, (_, j) => { const a = start + dir * len * (j / 16), ww = w + (rand() - 0.5) * mm(5); return uvOn(f, pc.alongX ? [a, f.fixed[1], ww] : [ww, f.fixed[1], a]); });
    for (const [color, lw] of [["#6d665e", 3.2], ["#050403", 1.4]]) {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
      path.forEach(([u, v], j) => (j ? ctx.lineTo(u * n, v * n) : ctx.moveTo(u * n, v * n)));
      ctx.stroke();
    }
  }
  // Labels: placeholder art (the spec: an oval round a short made-up word on the corner blocks, a few lines of code on the
  // middle one and in the stamp), reading upright from outside the face.
  const label = (f, [fa, fb], [sa, sb], kind) => {
    const p = uvOn(f, world(f, fa, sa)), q = uvOn(f, world(f, fb, sb));
    const x0 = Math.min(p[0], q[0]) * n, x1 = Math.max(p[0], q[0]) * n, y0 = Math.min(p[1], q[1]) * n, y1 = Math.max(p[1], q[1]) * n;
    const viewRight = cross(f.fixed[0] === 0 ? [-f.sign, 0, 0] : f.fixed[0] === 2 ? [0, 0, -f.sign] : [0, -f.sign, 0], [0, 1, 0]);
    const firstDir = [0, 0, 0]; firstDir[f.first] = 1;
    const mirror = dot(viewRight, firstDir) < 0;
    ctx.save(); ctx.translate((x0 + x1) / 2, (y0 + y1) / 2);
    if (f.rect.rot) ctx.rotate(Math.PI / 2);
    if (mirror) ctx.scale(-1, 1);
    const w = f.rect.rot ? y1 - y0 : x1 - x0, h = f.rect.rot ? x1 - x0 : y1 - y0, ink = "#2b1d12";
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = Math.max(0.6, h * 0.06);
    if (kind === "oval") {
      ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); ctx.stroke();
      ctx.font = `700 ${Math.max(3, h * 0.42).toFixed(1)}px sans-serif`; upright(ctx, "PROBE", 0, 0);
    } else {
      if (kind === "stamp") ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.font = `700 ${Math.max(3, h * 0.26).toFixed(1)}px monospace`;
      ["XX 000", "HT  DB", "0000"].forEach((t, i) => upright(ctx, t, 0, (1 - i) * h * 0.3));
    }
    ctx.restore();
  };
  if (brand) for (const pc of pieces.filter((p) => p.role === "block" && p.row !== 1)) {
    const f = pc.faces[pc.row === 0 ? "b1" : "b0"], wv = f.fr[1] - f.fr[0], hv = f.sr[1] - f.sr[0];
    label(f, [f.fr[0] + wv * brand.w[0], f.fr[0] + wv * brand.w[1]], [f.sr[0] + hv * brand.h[0], f.sr[0] + hv * brand.h[1]], pc.col === 1 ? "code" : "oval");
  }
  if (stamp) for (const { face: f } of stampFaces(pieces, plan)) {
    const wv = f.fr[1] - f.fr[0], hv = f.sr[1] - f.sr[0];
    const viewRight = cross(f.fixed[0] === 0 ? [-f.sign, 0, 0] : [0, 0, -f.sign], [0, 1, 0]), firstDir = [0, 0, 0]; firstDir[f.first] = 1;
    const fromLeft = dot(viewRight, firstDir) > 0;
    const span = fromLeft ? [f.fr[0] + wv * stamp.w[0], f.fr[0] + wv * stamp.w[1]] : [f.fr[1] - wv * stamp.w[1], f.fr[1] - wv * stamp.w[0]];
    label(f, span, [f.sr[0] + hv * stamp.h[0], f.sr[0] + hv * stamp.h[1]], "stamp");
  }
}

// ---------- Measuring, from the mesh alone ----------

export function measure(model) {
  const { group } = model, out = {};
  const set = (name, value, part) => (out[name] = { value: value * 1000, part });
  const all = box(group);
  set("length", all.max.x - all.min.x, "whole pallet, along the stringers");
  set("width", all.max.z - all.min.z, "whole pallet, along the deck boards");
  const of = (name) => { const m = group.getObjectByName(name); return m ? box(m) : null; };
  const meshes = group.children.filter((c) => c.isMesh);
  const tops = meshes.filter((m) => /^top \d+$/.test(m.name)).map((m) => ({ m, b: box(m) }));
  const across = (b) => Math.min(b.max.x - b.min.x, b.max.z - b.min.z);
  if (tops.length) {
    const lead = tops[0];
    set("board thickness", lead.b.max.y - lead.b.min.y, lead.m.name);
    set("lead board width", across(lead.b), lead.m.name);
    const plain = tops.find((t) => Math.abs(across(t.b) - across(lead.b)) > 1e-4) ?? tops[1];
    if (plain) set("board width", across(plain.b), plain.m.name);
  }
  const st = of("stringer 1");
  if (st) {
    set("stringer thickness", st.max.z - st.min.z, "the middle stringer");
    set("stringer height", st.max.y - st.min.y, "the middle stringer");
    const pts = points(group, (o) => o.name === "stringer 1"), r6 = (v) => Math.round(v * 1e6);
    const ys = [...new Set(pts.map((p) => r6(p.y)))].sort((a, b) => a - b);
    if (ys.length >= 3) {   // the notch's flat top is the highest line under the stringer's top
      set("notch depth", (ys.at(-2) - ys[0]) / 1e6, "the middle stringer, from its bottom to a notch's flat top");
      const xsAt = (y) => [...new Set(pts.filter((p) => r6(p.y) === y).map((p) => r6(p.x)))].sort((a, b) => a - b);
      const bottom = xsAt(ys[0]), flat = xsAt(ys.at(-2));
      if (bottom.length >= 4 && flat.length >= 2) {
        const len = (bottom[2] - bottom[1]) / 1e3, rad = (flat[0] - bottom[1]) / 1e3, open = (bottom[1] - bottom[0]) / 1e3;
        // Not sizes the spec names, so listed for the report: the length along the bottom edge, the corners' round.
        out["notch length"] = { value: len, part: `the first notch, along the bottom edge: ${len.toFixed(2)} mm, starting ${open.toFixed(2)} mm in from the stringer's end` };
        out["notch radius"] = { value: rad, part: `the first notch's corners: ${rad.toFixed(2)} mm, ${(rad / ((ys.at(-2) - ys[0]) / 1e3)).toFixed(2)} of its depth; flat top ${(len - 2 * rad).toFixed(2)} mm` };
      }
    }
    const mids = meshes.filter((m) => /^bottom \d+$/.test(m.name)).map((m) => box(m)).filter((b) => b.min.x > all.min.x + 1e-6 && b.max.x < all.max.x - 1e-6);
    if (mids.length) set("bottom middle", Math.max(...mids.map((b) => b.max.x)) - Math.min(...mids.map((b) => b.min.x)), "the middle bottom boards' span");
  }
  const block = of("block 0");
  if (block) set("block height", block.max.y - block.min.y, "block 0");
  return out;
}

// ---------- The ranges ----------

// Given sizes at one corner of the ranges, on the object's own layout (a stringer pallet): the gaps between boards, the
// notch's room, at both top board counts. A gap under 6 mm would be printed, not modeled (shared lists, thin parts at 2 m).
export function fits(spec, given) {
  const { sizes: s } = resolve(spec.facts, null, given);
  const out = [];
  const L = s.length, lw = s["lead board width"], bw = s["board width"], bm = s["bottom middle"];
  for (const [word, n] of [["seven", 7], ["five", 5]]) {
    const gap = (L - 2 * lw - (n - 2) * bw) / (n - 1);
    if (gap <= 0) out.push(`${word} top boards overlap by ${(-gap).toFixed(1)} mm`);
    else if (gap < THIN) out.push(`${word} top boards leave gaps of ${gap.toFixed(1)} mm, under the ${THIN} mm a mesh shows at 2 m`);
  }
  const gapB = (bm - 3 * bw) / 2;
  if (gapB <= 0) out.push(`the three middle bottom boards overlap by ${(-gapB).toFixed(1)} mm in the bottom middle`);
  else if (gapB < THIN) out.push(`the middle bottom boards leave gaps of ${gapB.toFixed(1)} mm`);
  const notch = (L - bm) / 2 - lw - 12;
  if (notch <= 0) out.push(`no room for a notch: the opening is ${(notch + 12).toFixed(1)} mm`);
  // The notch's top stays flat between its two rounded corners, at the largest radius the phrase allows (draft 0.4: 0.75 times
  // the depth; draft 0.3's top end was 1). Under 6 mm of flat top would no longer show at 2 m.
  const nd = s["notch depth"], cap = +(/radius of [\d.]+ to ([\d.]+) times/.exec(String(phrase(spec.facts.shape["fixed details"], "notches")))?.[1] ?? 1);
  const flat = notch - 2 * cap * (nd ?? 0);
  if (notch > 0 && nd != null && flat < THIN) out.push(`the notch's flat top is ${flat.toFixed(1)} mm at a radius of ${cap} times its depth: ${notch.toFixed(1)} mm long, ${nd.toFixed(1)} mm deep`);
  if (s.width > s.length + 1e-9) out.push("the width is more than the length");
  return out;
}

// ---------- Names ----------

// Pieces take their layout line's name and a number (recipe: `top deck 1`), the row's name made singular (builder notes, draft
// 0.3: `stringer 1` from `stringers`; the first round had `stringers 1`). The cut and printed details take their phrase's words.
const PART_OF = (n) => {
  let m;
  if ((m = /^stringer (?:board )?(\d+)$/.exec(n))) return ["stringer", m[1]];
  if ((m = /^top (\d+)$/.exec(n))) return ["top deck", m[1]];
  if ((m = /^bottom (\d+)$/.exec(n))) return ["bottom deck", m[1]];
  if ((m = /^block (\d+)$/.exec(n))) return ["block", m[1]];
  if ((m = /^(notch|corner chamfer|bottom chamfer|brand marks|heat-treatment stamp) (\d+)$/.exec(n))) return [m[1], m[2]];
  return n;
};

export function build(spec, options) {
  return buildModel(spec, options);
}
