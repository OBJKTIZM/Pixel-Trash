// Probe: milk carton, first round, then a quick check on draft 0.3. Builds every variant, both states, both spout picks and three damages from spec.json, and
// measures them back. Built only from the spec, the shared lists, the builder notes, the map (parts 3, 5 and 6), the template and
// the folded sheet recipe page (gable top style).
// Each "guess N" is explained in the report.
//
// How it works: the carton is one thin sheet (recipe: under 1 mm, two faces back to back, no edge faces). Every visible piece is a
// flat polygon on the flat sheet (recipe step 2): four wall panels in a row, back, left, front, right (a thin sheet leaves the glued strip off);
// the bottom under them, one square for its two flaps; the roof row above (the front and back roof panels, and each side panel holding its gable end and
// the folded-in part above it); the fin strip on top. The texture is that flat sheet (recipe step 6). Each piece is placed in 3D by
// an origin and two directions, so a point's place on the sheet and on the model come from the same numbers, and nothing stretches.
// Sealed is 20 triangles, the fewest the shape allows: a closed surface has twice its corners less four, and the carton has 12
// (4 at the base, 4 at the eaves, 2 at the ridge, 2 at the fin's top).
import { THREE, mm, resolve, optionsFor, points, upright, nameParts, marker, detailAt } from "../tools/probe.js";

export const damages = ["crushed from the side", "flattened", "torn"];   // all three the spec gives
export const showcase = ["half gallon", "quart", "1 litre", "half pint"];   // only four: each gets its own hero and top shots

// Triangle steps (builder notes). The carton is flat panels with sharp folds: no rings, rounds or main round parts. Only the screw
// cap's spout ring is a small round part (12 sides, the small class's count). step guess 1: the ring is printed (rule 1) only when
// no cap sits on it, since the cap needs it to sit on; step guess 2: the cap follows the ring's sides (a closure follows its
// object's side count). Going up, small round parts go back to 12, which they already are: nothing goes up.
export const ladder = {
  down: [
    { rule: 1, what: "the spout ring printed on the front roof panel, where no cap sits on it (opened)", set: { ringPrinted: true } },
    { rule: 3, what: "the spout ring, and the screw cap on it, to 6 sides", set: { ringSides: 6 } },
  ],
  up: [],
};

// The texture, in UV terms (recipe step 6): the flat sheet's outside faces on the top half, the inside faces in the same order
// under them (builder notes: the layout keeps the inside's spot even where only a damage shows it). A thin sheet leaves off the
// glued strip, the cut-edge strip and the fold strip (recipe, board thickness; this settles old guesses 5 and 13). The plastic
// spout ring and screw cap get their own spots in the bottom band (guess 12).
const OUT = [0.004, 0.53, 0.996, 0.996], IN = [0.004, 0.06, 0.996, 0.526];
const RING_SIDE = [0.004, 0.006, 0.3, 0.026], CAP_SIDE = [0.004, 0.032, 0.3, 0.052];
const RING_TOP = [0.34, 0.029, 0.022], CAP_TOP = [0.40, 0.029, 0.022];   // polar spots: [u, v, radius]
const RING_PROUD = 3;     // recipe Defaults: the spout ring stands 3 mm proud of its roof panel
const SIDES = 12;         // shared lists: the small class is built at 12; small round parts take 12 (builder notes)
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Colors. guess 11: what the spec's color words look like, and the inside's shade.
const COLOR = { white: "#efede6", brown: "#a8794a", red: "#c0302a", blue: "#2f5fa8", green: "#3a7a44" };
const DARK = "#1c1814";   // the printed dark of an opened mouth
// Each zone's color: the `tints` option first, then a pick sent by zone name (unless a pick has that name), then the variant's
// own tints, then the spec's. Each list's first word is its default.
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(words).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");

// Every length the build needs, in metres, from the sizes alone.
function dims(s) {
  const W = mm(s.width), H = mm(s.height), R = mm(s["roof height"]), F = mm(s["fin height"]), D = mm(s["cap diameter"]);
  const Hw = H - R - F;                  // recipe, gable top: the walls stand the height less the roof and the fin
  const sl = Math.hypot(W / 2, R);       // a front or back roof panel, eave to ridge, on the flat sheet
  const b = W / 2;                       // the spec and recipe Defaults: the bottom flaps are half the width deep
  const sheetW = 4 * W, sheetH = b + Hw + sl + F;   // a thin sheet leaves off the glued strip (recipe, board thickness)
  return { W, H, R, F, D, Hw, sl, b, sheetW, sheetH };
}

function layoutOf(d) {
  const sc = Math.min((OUT[2] - OUT[0]) / d.sheetW, (OUT[3] - OUT[1]) / d.sheetH);   // UV per metre
  return { sc, out: (U, V) => [OUT[0] + U * sc, OUT[1] + V * sc], in: (U, V) => [IN[0] + U * sc, IN[1] + V * sc] };
}

// The pieces' frames. A point (a, b) of a piece is O + a ea + b eb in 3D, and (U0 + k a, V0 + k b) on the flat sheet, where k is
// the piece's scale there: 1, but for the bottom. ea runs left to
// right as seen from outside, eb up the sheet, so ea × eb points out. The panels lie on the sheet as back, left, front, right, so
// the right panel's end joins the back right corner (recipe step 5; a thin sheet leaves the glued strip off). Each wall's frame
// also holds its gable.
function framesOf(d) {
  const { W, R, Hw, sl, b } = d, h = W / 2;
  return {
    back: { O: V3(h, 0, -h), ea: V3(-1, 0, 0), eb: V3(0, 1, 0), U0: 0, V0: b },
    left: { O: V3(-h, 0, -h), ea: V3(0, 0, 1), eb: V3(0, 1, 0), U0: W, V0: b },
    front: { O: V3(-h, 0, h), ea: V3(1, 0, 0), eb: V3(0, 1, 0), U0: 2 * W, V0: b },
    right: { O: V3(h, 0, h), ea: V3(0, 0, -1), eb: V3(0, 1, 0), U0: 3 * W, V0: b },
    // The roof panels lean in from the eaves to meet at the ridge, which runs side to side (recipe, gable top: roof)
    frontRoof: { O: V3(-h, Hw, h), ea: V3(1, 0, 0), eb: V3(0, R, -h).divideScalar(sl), U0: 2 * W, V0: b + Hw },
    backRoof: { O: V3(h, Hw, -h), ea: V3(-1, 0, 0), eb: V3(0, R, h).divideScalar(sl), U0: 0, V0: b + Hw },
    // The fin: the four layers pressed together, standing up from the ridge. Its front face is the front panel's fin strip, its
    // back face the back panel's (recipe: the fin strip above them all).
    finFront: { O: V3(-h, Hw + R, 0), ea: V3(1, 0, 0), eb: V3(0, 1, 0), U0: 2 * W, V0: b + Hw + sl },
    finBack: { O: V3(h, Hw + R, 0), ea: V3(-1, 0, 0), eb: V3(0, 1, 0), U0: 0, V0: b + Hw + sl },
    // The bottom, folded flat (the spec): the front and back flaps lie in one plane, so they are one square, and the line where
    // they meet is drawn (the owner's ask, 2026-12-23: the fewest triangles the shape allows). guess 19: the square takes the
    // middle of the front flap's place on the sheet, which is half as deep, at half the scale both ways, so it doesn't stretch.
    bottom: { O: V3(-h, 0, h), ea: V3(1, 0, 0), eb: V3(0, 0, 1), U0: 2.25 * W, V0: b, k: 0.5 },
  };
}

// ---------- Faces ----------

// Gathers triangles per mesh name. `warp` moves every point for a damage (builder notes: damage moves the finished model's points).
class Faces {
  constructor(warp) { this.meshes = new Map(); this.warp = warp; }
  tri(name, P, T) {
    if (!this.meshes.has(name)) this.meshes.set(name, { pos: [], uv: [], idx: [] });
    const m = this.meshes.get(name), base = m.pos.length / 3;
    for (let k = 0; k < 3; k++) { const p = this.warp ? this.warp(P[k].clone()) : P[k]; m.pos.push(p.x, p.y, p.z); m.uv.push(T[k][0], T[k][1]); }
    m.idx.push(base, base + 1, base + 2);
  }
}
const at = (f, a, b) => f.O.clone().addScaledVector(f.ea, a).addScaledVector(f.eb, b);
const area2 = (p) => p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0);
// A flat polygon of a piece, [a, b] points counterclockwise, on its outside face, its inside face, or both.
function poly(F, name, f, pts, lay, { out = true, inside = false } = {}) {
  const contour = pts.map(([a, b]) => new THREE.Vector2(a, b));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []), { k: scale = 1 } = f;
  for (let [i, j, k] of tris) {
    if (area2([pts[i], pts[j], pts[k]]) < 0) [j, k] = [k, j];   // counterclockwise in (a, b): faces out
    const P = [i, j, k].map((n) => at(f, ...pts[n]));
    if (out) F.tri(name, P, [i, j, k].map((n) => lay.out(f.U0 + scale * pts[n][0], f.V0 + scale * pts[n][1])));
    if (inside) F.tri(`${name} inside`, [P[0], P[2], P[1]], [i, k, j].map((n) => lay.in(f.U0 + scale * pts[n][0], f.V0 + scale * pts[n][1])));
  }
}
// A rectangle of a piece, split nu by nv so a damage can bend it along its crease lines.
function rect(F, name, f, a0, a1, b0, b1, lay, { nu = 1, nv = 1, out = true, inside = false } = {}) {
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const A0 = a0 + ((a1 - a0) * i) / nu, A1 = a0 + ((a1 - a0) * (i + 1)) / nu, B0 = b0 + ((b1 - b0) * j) / nv, B1 = b0 + ((b1 - b0) * (j + 1)) / nv;
    poly(F, name, f, [[A0, B0], [A1, B0], [A1, B1], [A0, B1]], lay, { out, inside });
  }
}

// ---------- Damage ----------

// Crushed from the side (the spec: the front wall caves in toward the back, creased down its middle and across at half height,
// leaving about half the depth there, and the side walls bulge out; the base, roof and fin stay put; shared lists: bulging 15 to
// 20% the other way; recipe: the walls beside it bulging out). guess 14, now only the bulge: the side walls bulge to 117% of the
// width at half the wall height, fading to nothing at the base and the eaves. The front corners stay put.
function crushWarp(d) {
  const { W, Hw } = d, h = W / 2;
  return (p) => {
    const f = Math.max(0, 1 - Math.abs(p.y - Hw / 2) / (Hw / 2));
    if (f <= 0) return p;
    const g = Math.max(0, 1 - Math.abs(p.x) / h), onFront = p.z > h - 1e-6;
    const push = onFront ? f * 0.5 * W * g : 0;   // the spec: about half the depth left at the crease's middle
    return V3(p.x * (1 + 0.17 * f), p.y, p.z - push);
  };
}
// Flattened (the spec and recipe: it lies on its back, front up, pressed to about a fifth of its depth, the roof sheared over to
// the right and the fin folded down onto it; shared lists: about 1.3 times as wide; recipe: creases at random). guess 15, now
// only the pose and the amounts: its long side to the front, the base to the left (map part 3, as a lying bag does); the roof
// sheared 0.7 of its height sideways; the fin folded down onto the roof's front panel first. The random creases: the front wall's
// two inner rows of points moved up or down by up to 0.8% of the width.
function flattenWarp(d) {
  const { W, H, Hw, R } = d;
  const jitter = (x, y) => { const s = Math.sin(x * 12.9898e3 + y * 78.233e3) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  return (p) => {
    let { x, y, z } = p;
    const crease = z > 0 && y > 1e-6 && y < Hw - 1e-6 ? 0.04 * W * jitter(+x.toFixed(4), +y.toFixed(4)) : 0;   // creases at random
    x *= 1.3; z = z * 0.2 + 0.2 * Math.abs(crease);
    if (y > Hw + R + 1e-7) { const dy = y - Hw - R; y = Hw + R - dy; z = 0.1 * W * (dy / R) + mm(0.5); }   // the fin folded down
    if (y > Hw + 1e-7) x += 0.7 * (y - Hw);   // the roof pressed over to one side
    return V3(y - H / 2, z + 0.1 * W, x);     // lying on its back: the base toward -X, the front up, the right side toward +Z
  };
}

// Torn (the spec: a ragged hole from just under the fin down through the right gable and the right end of the front roof panel,
// crossing the eaves from 0.2 to 0.8 of the width and reaching into the side wall's top by up to 0.25 of the height, with two
// tabs hanging, so the inside shows; shared lists: a side face's damage reaches round onto the front or top). guess 16: the
// hole's ragged outline, in the right panel's (a, b): it leaves the gable's back sloped edge at 0.8 of the roof height and its
// front sloped edge at half the roof height, and its ragged bottom runs 0.11 to 0.25 of the height below the eaves. guess 18:
// where it reaches onto the front roof panel: the panel's right end is torn away from half way up its slope to the ridge, the
// ragged edge reaching 0.12 to 0.22 of the width in from the right. Above the hole on the gable nothing is left: the fin stays.
function tornHole(d) {
  const { W, H, R, Hw, sl } = d;
  const g = (t) => Hw + R * t;
  return {
    pl: [(W / 2) * 0.5, g(0.5)], pr: [0.6 * W, g(0.8)],   // on the front and back sloped edges
    backAbove: [[0.7 * W, g(0.45)]], eaveBack: [0.8 * W, Hw],
    below: [[0.84 * W, Hw - 0.08 * H], [0.72 * W, Hw - 0.17 * H], [0.58 * W, Hw - 0.25 * H], [0.47 * W, Hw - 0.2 * H], [0.33 * W, Hw - 0.24 * H], [0.2 * W, Hw - 0.11 * H]],
    eaveFront: [0.2 * W, Hw], frontAbove: [[0.235 * W, g(0.3)]],
    // The front roof panel, in its own (a, b): its outline with the right end's upper half torn away (guess 18)
    roof: [[0, 0], [W, 0], [W, 0.5 * sl], [0.88 * W, 0.6 * sl], [0.84 * W, 0.74 * sl], [0.9 * W, 0.83 * sl], [0.78 * W, sl], [0, sl]],
    // [hinge start, hinge end, free corner, turn in degrees]: a tab hanging by one end, turned out about its hinge
    tabs: [[[0.58 * W, Hw - 0.25 * H], [0.47 * W, Hw - 0.2 * H], [0.53 * W, Hw - 0.1 * H], 125], [[0.84 * W, Hw - 0.08 * H], [0.8 * W, Hw], [0.72 * W, Hw - 0.03 * H], 70]],
  };
}

// ---------- The model ----------

function buildModel(spec, { variant, state, damage = null, sizes: given = {}, picks = {}, switches = {}, tints = {}, step = 0, skip = [] }) {
  const facts = spec.facts;
  const r = resolve(facts, variant, given, { picks, switches }), s = r.sizes;
  state ??= r.states[0];
  const open = /\bopen/.test(state);
  const cls = spec.classes[variant]?.class ?? "small";
  // The spout pick, default first (template). The spout ring and cap come only with a screw cap (the spec's phrases); a variant
  // that drops the screw cap doesn't offer it.
  const spout = r.picks.spout ?? optionsFor(facts, variant, "spout")[0];
  const screw = spout === "screw cap" && r.loose.includes("screw cap");
  const detail = damage ? {} : detailAt(ladder, step, skip);
  const ringSides = detail.ringSides ?? SIDES;
  const capOn = screw && !open;   // the spec: the cap is gone when opened
  const ringModeled = screw && !(detail.ringPrinted && !capOn);
  const spoutOut = open && !screw && !damage;   // recipe: opened, the pull-out spout comes out at the right gable; a screw cap carton opens at its cap

  const d = dims(s), lay = layoutOf(d), fr = framesOf(d);
  const { W, R, F, Hw, sl, b } = d;
  const warp = damage === "crushed from the side" ? crushWarp(d) : damage === "flattened" ? flattenWarp(d) : null;
  const torn = damage === "torn";
  const inside = torn;   // builder notes: insides aren't modeled unless seen; only the torn hole shows the inside
  const Fc = new Faces(warp);
  // Damage splits only the faces it bends (builder notes: add cuts along crease lines): crushed creases the walls at half height,
  // and the front wall down its middle; flattened creases the walls at a third and two thirds.
  const nv = damage === "crushed from the side" ? 2 : damage === "flattened" ? 3 : 1;
  const nuFront = damage === "crushed from the side" ? 2 : 1;

  // The four walls
  rect(Fc, "front wall", fr.front, 0, W, 0, Hw, lay, { nu: nuFront, nv, inside });
  rect(Fc, "back wall", fr.back, 0, W, 0, Hw, lay, { nv, inside });
  rect(Fc, "left wall", fr.left, 0, W, 0, Hw, lay, { nv, inside });
  const hole = torn ? tornHole(d) : null;
  if (!torn) rect(Fc, "right wall", fr.right, 0, W, 0, Hw, lay, { nv });
  else poly(Fc, "right wall", fr.right, [[0, 0], [W, 0], [W, Hw], hole.eaveBack, ...hole.below, hole.eaveFront, [0, Hw]], lay, { inside });
  // The bottom, folded flat
  rect(Fc, "bottom", fr.bottom, 0, W, -W, 0, lay, { inside });
  // The roof: the front and back panels, and a gable end on top of each side wall (must-have 2). The gable runs from its eave corners
  // to the ridge's end (the spec); the recipe's 45 degree scores meet there, since the roof height is fixed at half the width.
  if (torn) poly(Fc, "front roof", fr.frontRoof, hole.roof, lay, { inside });
  else rect(Fc, "front roof", fr.frontRoof, 0, W, 0, sl, lay, { inside });
  rect(Fc, "back roof", fr.backRoof, 0, W, 0, sl, lay, { inside });
  poly(Fc, "left gable", fr.left, [[0, Hw], [W, Hw], [W / 2, Hw + R]], lay, { inside });
  if (torn) {
    poly(Fc, "right gable", fr.right, [[0, Hw], hole.eaveFront, ...hole.frontAbove, hole.pl], lay, { inside });
    poly(Fc, "right gable", fr.right, [hole.eaveBack, [W, Hw], hole.pr, ...hole.backAbove], lay, { inside });
    // The torn tabs: each a triangle of the right wall, turned out about its hinge, both faces showing
    for (const [p, q, c, deg] of hole.tabs) {
      const P = at(fr.right, ...p), Q = at(fr.right, ...q), C = at(fr.right, ...c);
      const axis = Q.clone().sub(P).normalize(), turn = (v) => v.clone().sub(P).applyAxisAngle(axis, THREE.MathUtils.degToRad(deg)).add(P);
      const pts = [p, q, c], Pt = [P, Q, turn(C)];
      const order = area2(pts) > 0 ? [0, 1, 2] : [0, 2, 1];
      Fc.tri("torn tab", order.map((k) => Pt[k]), order.map((k) => lay.out(fr.right.U0 + pts[k][0], fr.right.V0 + pts[k][1])));
      Fc.tri("torn tab", [order[0], order[2], order[1]].map((k) => Pt[k]), [order[0], order[2], order[1]].map((k) => lay.in(fr.right.U0 + pts[k][0], fr.right.V0 + pts[k][1])));
    }
  } else if (spoutOut) {
    // Opened (the spec and recipe, gable top): the right gable's top folds out to the tip; its two lower faces run from halfway up
    // the gable's sloped edges to the tip, its mouth from the ridge's end to the tip, printed dark; the roof panels and the fin stay
    // put. The tip: the spec's `spout reach` out from the right wall and `spout tip` above the eaves. guess 3, now only this: the
    // two lower faces meet along a crease from the gable's middle, a quarter of the roof height up, to the tip. Met on the line
    // between the halfway points, they would lie in one plane: one flat face, not two.
    const Kf = [W / 4, Hw + R / 2], Kb = [(3 * W) / 4, Hw + R / 2], B = [W / 2, Hw + R / 4];
    poly(Fc, "right gable", fr.right, [[0, Hw], [W, Hw], Kb, B, Kf], lay);
    const S = V3(W / 2 + mm(s["spout reach"]), Hw + mm(s["spout tip"]), 0), K1 = at(fr.right, ...Kf), K2 = at(fr.right, ...Kb), B3 = at(fr.right, ...B), Rr = V3(W / 2, Hw + R, 0);
    // On the sheet, the spout's faces are the folded-in part above the scores: its corners at the panel's top, the apex, and the
    // top of the middle score (guess 3).
    const U0 = fr.right.U0, V0 = fr.right.V0;
    const C1 = [U0, V0 + Hw + sl], C2 = [U0 + W, V0 + Hw + sl], M = [U0 + W / 2, V0 + Hw + R], T = [U0 + W / 2, V0 + Hw + sl];
    Fc.tri("spout", [K1, B3, S], [lay.out(...C1), lay.out(...M), lay.out(...T)]);
    Fc.tri("spout", [B3, K2, S], [lay.out(...M), lay.out(...C2), lay.out(...T)]);
    Fc.tri("spout mouth", [K1, S, Rr], [lay.in(...C1), lay.in(...T), lay.in(...M)]);
    Fc.tri("spout mouth", [Rr, S, K2], [lay.in(...M), lay.in(...T), lay.in(...C2)]);
  } else poly(Fc, "right gable", fr.right, [[0, Hw], [W, Hw], [W / 2, Hw + R]], lay, { inside });
  // The fin: a sheet, two faces back to back (recipe: a fin that is part of the outline stays modeled as a sheet)
  rect(Fc, "fin", fr.finFront, 0, W, 0, F, lay);
  rect(Fc, "fin", fr.finBack, 0, W, 0, F, lay);

  // The spout ring and screw cap (the spec's phrases): a plastic neck square to the middle of the front roof panel, the cap
  // diameter wide, in the cap's color, 3 mm proud (recipe Defaults); the cap on it, as wide as the ring and half as tall.
  const n = fr.frontRoof.ea.clone().cross(fr.frontRoof.eb).normalize(), c0 = at(fr.frontRoof, W / 2, sl / 2), e1 = fr.frontRoof.ea.clone(), e2 = fr.frontRoof.eb.clone();
  const ringAt = (rad, h, k, sides) => { const a = (k / sides) * Math.PI * 2; return c0.clone().addScaledVector(e1, rad * Math.cos(a)).addScaledVector(e2, rad * Math.sin(a)).addScaledVector(n, h); };
  const band = (name, r0, h0, h1, sides, rc) => {
    for (let k = 0; k < sides; k++) {
      const u0 = rc[0] + ((rc[2] - rc[0]) * k) / sides, u1 = rc[0] + ((rc[2] - rc[0]) * (k + 1)) / sides;
      const p00 = ringAt(r0, h0, k, sides), p10 = ringAt(r0, h0, k + 1, sides), p01 = ringAt(r0, h1, k, sides), p11 = ringAt(r0, h1, k + 1, sides);
      Fc.tri(name, [p00, p10, p11], [[u0, rc[1]], [u1, rc[1]], [u1, rc[3]]]);
      Fc.tri(name, [p00, p11, p01], [[u0, rc[1]], [u1, rc[3]], [u0, rc[3]]]);
    }
  };
  const disk = (name, r0, h, sides, [cu, cv, cr]) => {   // a flat 12-gon facing out along n, as a fan: sides - 2 triangles
    const p = (k) => ringAt(r0, h, k, sides), t = (k) => { const a = (k / sides) * Math.PI * 2; return [cu + cr * Math.cos(a), cv + cr * Math.sin(a)]; };
    for (let k = 1; k < sides - 1; k++) Fc.tri(name, [p(0), p(k), p(k + 1)], [t(0), t(k), t(k + 1)]);
  };
  const Dr = d.D / 2, proud = mm(RING_PROUD);
  if (ringModeled) {
    band("spout ring", Dr, 0, proud, ringSides, RING_SIDE);
    if (!capOn) disk("spout ring", Dr, proud, ringSides, RING_TOP);   // opened: the ring's mouth printed dark (the spec); under a cap it is hidden
  }
  if (capOn) {
    const cb = ringModeled ? proud : 0;   // a closure follows its object's side count
    band("screw cap", Dr, cb, cb + d.D / 2, ringSides, CAP_SIDE);
    disk("screw cap", Dr, cb + d.D / 2, ringSides, CAP_TOP);
  }

  // The texture and the one material
  const texSize = spec.shared.classTable[cls].texture;
  const tint = tintsOf(facts, variant, picks, tints);
  const canvas = sheetCanvas(texSize, (ctx) => paint(ctx, texSize, d, lay, { tint, screw }));
  const normals = sheetCanvas(texSize, (ctx) => paintFolds(ctx, texSize, d, lay));
  const map = new THREE.CanvasTexture(canvas), normalMap = new THREE.CanvasTexture(normals);
  map.colorSpace = THREE.SRGBColorSpace; normalMap.colorSpace = THREE.NoColorSpace; map.anisotropy = normalMap.anisotropy = 4;
  const material = [].concat(r.material).join(" and ");
  // guess 10: coated board's plastic coat has a soft sheen
  const mat = new THREE.MeshStandardMaterial({ name: material, map, normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.55, metalness: 0 });

  const group = new THREE.Group();
  group.name = "milk carton";
  for (const [name, m] of Fc.meshes) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(m.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(m.uv, 2));
    g.setIndex(m.idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = name;
    if (name === "screw cap") mesh.userData.closure = true;   // shared lists: a cap counts apart
    group.add(mesh);
  }
  // guess 17: the pivot is the middle of what touches the ground, the base; an opened spout overhangs it (map part 3, "At rest")
  group.userData.pivot = "ground";
  // Markers: the front label is printed (builder notes: a printed fixed detail gets a marker); a printed spout ring keeps one too
  const mk = (p) => (warp ? warp(p.clone()) : p).toArray();
  group.add(marker("front label", mk(at(fr.front, W / 2, 0.525 * Hw)), "body"));
  if (screw && !ringModeled) group.add(marker("spout ring", mk(c0), "body"));

  // The sizes this model should have
  const sizes = { width: s.width, depth: s.width, height: s.height, "roof height": s["roof height"], "fin height": s["fin height"], "wall height": s.height - s["roof height"] - s["fin height"] };
  // The front label: from 0.1 to 0.9 across and from 0.15 to 0.9 of the wall's height (the spec), read back from the texture
  Object.assign(sizes, { "front label across": 0.8 * s.width, "front label from left": 0.1 * s.width, "front label tall": 0.75 * sizes["wall height"], "front label from base": 0.15 * sizes["wall height"] });
  if (ringModeled) Object.assign(sizes, { "cap diameter": s["cap diameter"], "spout ring proud": RING_PROUD });
  if (capOn) Object.assign(sizes, { "screw cap diameter": s["cap diameter"], "screw cap height": s["cap diameter"] / 2 });
  if (spoutOut) Object.assign(sizes, { "spout reach": s["spout reach"], "spout tip": s["spout tip"] });

  const frontUV = lay.out(fr.front.U0 + W / 2, fr.front.V0 + 0.3 * Hw);
  return { group, canvas, texSize, named: [], material, sizes, state, tint, d, lay, frontUV, frontMesh: "front wall" };
}

// ---------- The texture ----------

function sheetCanvas(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.translate(0, size); ctx.scale(1, -1);   // draw in UV terms: y = v * size
  draw(ctx);
  return c;
}

function paint(ctx, n, d, lay, { tint, screw }) {
  const { W, R, Hw, sl, b, F, sheetW, sheetH } = d;
  const inside = shade(tint.board, 0.6);   // guess 11: the inside is the board's color, darker (no shadows are drawn)
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, n, n);
  // A rectangle on the sheet, [U0, V0, U1, V1] in metres, on the outside or inside half
  const box = (side, U0, V0, U1, V1, color) => { const [a, c] = side(U0, V0), [e, g] = side(U1, V1); ctx.fillStyle = color; ctx.fillRect(a * n, c * n, (e - a) * n, (g - c) * n); };
  box(lay.out, 0, 0, sheetW, sheetH, tint.board);
  box(lay.in, 0, 0, sheetW, sheetH, inside);
  // The front label (the spec: one ink, the print tint; plain block print in its place for now): a frame from 0.1 to 0.9 across
  // and 0.15 to 0.9 of the front wall's height. guess 6: a 2.5 mm frame, a made-up dairy's name and "WHOLE MILK".
  const fx = 2 * W, L0 = [fx + 0.1 * W, b + 0.15 * Hw], L1 = [fx + 0.9 * W, b + 0.9 * Hw];
  const [ua, va] = lay.out(...L0), [ub, vb] = lay.out(...L1), line = mm(2.5) * lay.sc * n;
  ctx.strokeStyle = tint.print; ctx.lineWidth = line;
  ctx.strokeRect(ua * n + line / 2, va * n + line / 2, (ub - ua) * n - line, (vb - va) * n - line);
  ctx.fillStyle = tint.print;
  const words = [["MEADOW", 0.78, 0.17], ["DAIRY", 0.6, 0.17], ["WHOLE", 0.36, 0.12], ["MILK", 0.2, 0.12]];
  for (const [text, y, hgt] of words) {
    let px = (vb - va) * n * hgt;
    ctx.font = `800 ${px}px sans-serif`;
    const wide = ctx.measureText(text).width, room = (ub - ua) * n * 0.8;
    if (wide > room) { px *= room / wide; ctx.font = `800 ${px}px sans-serif`; }
    upright(ctx, text, ((ua + ub) / 2) * n, (va + (vb - va) * y) * n);
  }
  // guess 7: the plain bands of the same ink: across each other wall from 0.75 to 0.88 of its height, and across the middle third
  // of the front and back roof panels
  for (const U of [0, W, 3 * W]) box(lay.out, U, b + 0.75 * Hw, U + W, b + 0.88 * Hw, tint.print);
  for (const U of [0, 2 * W]) box(lay.out, U, b + Hw + sl / 3, U + W, b + Hw + (2 * sl) / 3, tint.print);
  // The line where the bottom's front and back flaps meet, across the middle of the bottom's square (guess 19: about 1.5 mm wide,
  // the board's color a little darker)
  const seam = mm(1.5) * 0.5;
  box(lay.out, 2.25 * W, b / 2 - seam / 2, 2.75 * W, b / 2 + seam / 2, shade(tint.board, 0.6));
  // The opened spout's diamond mouth, printed dark (recipe): on the inside of the right panel's folded-in part, above the scores
  const U0 = 3 * W, V0 = b + Hw, inPt = (a, y) => lay.in(U0 + a, V0 + y).map((v) => v * n);
  ctx.fillStyle = DARK; ctx.beginPath();
  [[0, 0], [W / 2, R], [W, 0], [W, sl], [0, sl]].forEach(([a, y], i) => { const [x, z] = inPt(a, y); i ? ctx.lineTo(x, z) : ctx.moveTo(x, z); });
  ctx.closePath(); ctx.fill();
  // The plastic parts take the screw cap's color (the spec: the ring too); the ring's top is the opened mouth, printed dark
  const plastic = tint["screw cap"];
  for (const rc of [RING_SIDE, CAP_SIDE]) { ctx.fillStyle = plastic; ctx.fillRect(rc[0] * n, rc[1] * n, (rc[2] - rc[0]) * n, (rc[3] - rc[1]) * n); }
  const disc = ([cu, cv, cr], color, k = 1) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cu * n, cv * n, cr * k * n, 0, Math.PI * 2); ctx.fill(); };
  disc(CAP_TOP, plastic, 1.05); disc(RING_TOP, plastic, 1.05); disc(RING_TOP, DARK, 0.7);   // the spec: the mouth is 0.7 of the ring
  // The spout ring printed on the front roof panel, for the step down where it moves into the texture (under the modeled ring it
  // never shows)
  if (screw) {
    const [cu, cv] = lay.out(2 * W + W / 2, b + Hw + sl / 2), rr = (d.D / 2) * lay.sc;
    disc([cu, cv, rr], plastic); disc([cu, cv, rr], DARK, 0.7);
  }
}

// The normal map: flat, with a shallow groove along every fold line of the sheet (recipe step 5): the wall corners, the eaves,
// the bottom's fold, the ridge (the roof row's top) and the gable ends' scores.
function paintFolds(ctx, n, d, lay) {
  const { W, R, Hw, sl, b, F, sheetW } = d;
  ctx.fillStyle = "rgb(128,128,255)"; ctx.fillRect(0, 0, n, n);
  const g = Math.max(1, (2 * n) / 1024), tilt = 0.5, zz = Math.sqrt(1 - tilt * tilt);
  const color = (x, y) => `rgb(${Math.round((x + 1) * 127.5)},${Math.round((y + 1) * 127.5)},${Math.round((zz + 1) * 127.5)})`;
  for (const side of [lay.out, lay.in]) {
    for (const U of [W, 2 * W, 3 * W, 4 * W]) {   // vertical folds
      const [u, v0] = side(U, 0), [, v1] = side(U, b + Hw + sl + F);
      ctx.fillStyle = color(tilt, 0); ctx.fillRect(u * n - g, v0 * n, g, (v1 - v0) * n);
      ctx.fillStyle = color(-tilt, 0); ctx.fillRect(u * n, v0 * n, g, (v1 - v0) * n);
    }
    for (const V of [b, b + Hw, b + Hw + sl]) {   // across
      const [u0, v] = side(0, V), [u1] = side(sheetW, V);
      ctx.fillStyle = color(0, tilt); ctx.fillRect(u0 * n, v * n - g, (u1 - u0) * n, g);
      ctx.fillStyle = color(0, -tilt); ctx.fillRect(u0 * n, v * n, (u1 - u0) * n, g);
    }
    if (side === lay.out) {   // where the bottom's flaps meet, on the bottom's square
      const [u0, v] = side(2.25 * W, b / 2), [u1] = side(2.75 * W, b / 2);
      ctx.fillStyle = color(0, tilt); ctx.fillRect(u0 * n, v * n - g, (u1 - u0) * n, g);
      ctx.fillStyle = color(0, -tilt); ctx.fillRect(u0 * n, v * n, (u1 - u0) * n, g);
    }
    ctx.strokeStyle = color(-tilt * 0.7, tilt * 0.7); ctx.lineWidth = g;   // the side panels' scores
    for (const U of [W, 3 * W]) {
      ctx.beginPath();
      const p = [[U, b + Hw], [U + W / 2, b + Hw + R], [U + W, b + Hw]].map(([x, y]) => side(x, y).map((v) => v * n));
      ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.lineTo(...p[2]);
      const top = side(U + W / 2, b + Hw + sl).map((v) => v * n);
      ctx.moveTo(...p[1]); ctx.lineTo(...top);
      ctx.stroke();
    }
  }
}

// ---------- Measuring ----------

const extent = (group, test) => {
  const P = points(group, (o) => test(o.name));
  const lo = (k) => Math.min(...P.map((q) => q[k])), hi = (k) => Math.max(...P.map((q) => q[k]));
  return { min: { x: lo("x"), y: lo("y"), z: lo("z") }, max: { x: hi("x"), y: hi("y"), z: hi("z") }, span: (k) => (hi(k) - lo(k)) * 1000, P };
};
const WALLS = /^(front|back|left|right) wall$/;

// The front label's band, read back from the texture along the front wall's UVs: where the print ink starts and ends across its
// middle row and down its middle column. A pixel covers [i, i + 1]; antialiased edges give part of a pixel.
function frontLabel(model) {
  const mesh = model.group.getObjectByName("front wall");
  const pos = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv, n = model.texSize;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    x0 = Math.min(x0, pos.getX(i)); x1 = Math.max(x1, pos.getX(i)); y0 = Math.min(y0, pos.getY(i)); y1 = Math.max(y1, pos.getY(i));
    u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i)); v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i));
  }
  const data = model.canvas.getContext("2d").getImageData(0, 0, n, n).data;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const ink = hex(model.tint.print), bg = hex(model.tint.board), full = Math.hypot(...ink.map((c, i) => c - bg[i]));
  const cov = (col, row) => { const k = (row * n + col) * 4; return Math.max(0, Math.min(1, 1 - Math.hypot(data[k] - ink[0], data[k + 1] - ink[1], data[k + 2] - ink[2]) / full)); };
  const edges = (get, a, b) => { let lead = null, trail = null; for (let i = a; i <= b; i++) { const c = get(i); if (c > 0.05) { if (lead == null) lead = i + 1 - c; trail = i + c; } } return [lead, trail]; };
  // canvas rows run top down: row = (1 - v) n. Across: the row a little above the label's middle, between the words.
  const rowAt = (v) => Math.floor((1 - v) * n), mmPerU = ((x1 - x0) * 1000) / ((u1 - u0) * n), mmPerV = ((y1 - y0) * 1000) / ((v1 - v0) * n);
  const vMid = v0 + (v1 - v0) * (0.15 + 0.75 * 0.48);
  const [c0, c1] = edges((c) => cov(c, rowAt(vMid)), Math.floor(u0 * n), Math.ceil(u1 * n) - 1);
  // Down: the column at 0.15 of the way across the wall, inside the frame but clear of the words
  const col = Math.floor((u0 + (u1 - u0) * 0.15) * n);
  const [r0, r1] = edges((row) => cov(col, row), rowAt(v1), rowAt(v0));
  if (c0 == null || r0 == null) return null;
  return { across: (c1 - c0) * mmPerU, fromLeft: (c0 - u0 * n) * mmPerU, tall: (r1 - r0) * mmPerV, fromBase: ((1 - v0) * n - r1) * mmPerV };
}

// A round part measured at its corners (builder notes): its distance from the axis through the roof panel's middle, along the
// panel's own normal (read from the panel mesh), and its height along that normal.
function roundPart(group, name) {
  let mesh = null;
  group.traverse((o) => { if (o.isMesh && o.name === name) mesh = o; });   // a printed ring leaves only a marker of that name
  if (!mesh) return null;
  const roof = group.getObjectByName("front roof").geometry.attributes.position, q = [0, 1, 2].map((i) => V3(roof.getX(i), roof.getY(i), roof.getZ(i)));
  const nrm = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
  const seen = new Set(), P = points(group, (o) => o.name === name).map((p) => V3(p.x, p.y, p.z)).filter((p) => { const k = p.toArray().map((v) => v.toFixed(7)).join(); return !seen.has(k) && seen.add(k); });
  const c = P.reduce((a, p) => a.add(p), V3(0, 0, 0)).divideScalar(P.length);
  const hs = P.map((p) => p.clone().sub(c).dot(nrm)), rad = P.map((p, i) => p.clone().sub(c).addScaledVector(nrm, -hs[i]).length());
  const sides = P.length / 2;   // two rings of points
  const corners = 2 * Math.max(...rad) * 1000;
  // the panel's plane: how far the part's lowest ring sits from it
  const plane = (p) => p.clone().sub(q[0]).dot(nrm);
  return { corners, flats: corners * Math.cos(Math.PI / Math.max(3, sides)), height: (Math.max(...hs) - Math.min(...hs)) * 1000, low: Math.min(...P.map(plane)) * 1000, high: Math.max(...P.map(plane)) * 1000 };
}

export function measure(model) {
  const { group } = model, out = {};
  const walls = extent(group, (nm) => WALLS.test(nm)), fin = extent(group, (nm) => nm === "fin"), roof = extent(group, (nm) => /roof$/.test(nm));
  out.width = { value: walls.span("x"), part: "the walls, side to side" };
  out.depth = { value: walls.span("z"), part: "the walls, front to back (the body is square)" };
  out.height = { value: fin.max.y * 1000, part: "the base to the fin's top" };
  out["wall height"] = { value: walls.span("y"), part: "the base to the eaves" };
  out["roof height"] = { value: (roof.max.y - walls.max.y) * 1000, part: "the eaves to the ridge" };
  out["fin height"] = { value: fin.span("y"), part: "the fin" };
  const lb = frontLabel(model);
  if (lb) {
    out["front label across"] = { value: lb.across, part: "from the texture, across the front wall" };
    out["front label from left"] = { value: lb.fromLeft, part: "from the texture, the wall's left edge to the label" };
    out["front label tall"] = { value: lb.tall, part: "from the texture, up the front wall" };
    out["front label from base"] = { value: lb.fromBase, part: "from the texture, the base to the label" };
  }
  const ring = roundPart(group, "spout ring");
  if (ring) {
    out["cap diameter"] = { corners: ring.corners, flats: ring.flats, part: "the spout ring, at its corners" };
    out["spout ring proud"] = { value: ring.high, part: "the ring's top above the front roof panel" };
  }
  const cap = roundPart(group, "screw cap");
  if (cap) {
    out["screw cap diameter"] = { corners: cap.corners, flats: cap.flats, part: "the cap, at its corners" };
    out["screw cap height"] = { value: cap.height, part: "the cap, along the panel's normal" };
  }
  if (group.getObjectByName("spout")) {
    const sp = extent(group, (nm) => nm === "spout"), tip = sp.P.reduce((a, p) => (p.x > a.x ? p : a));
    out["spout reach"] = { value: (tip.x - walls.max.x) * 1000, part: "the spout's tip, out from the right wall" };
    out["spout tip"] = { value: (tip.y - walls.max.y) * 1000, part: "the spout's tip, above the eaves" };
  }
  return out;
}

// Sizes that can't fit together, for the range test. guess 9: the clashes this layout could have.
export function fits(spec, sizes) {
  const { sizes: s } = resolve(spec.facts, null, sizes);
  const W = s.width, R = s["roof height"], F = s["fin height"], D = s["cap diameter"], Hw = s.height - R - F, sl = Math.hypot(W / 2, R);
  const problems = [];
  if (Hw <= 0) problems.push("the roof and fin are taller than the carton: no walls");
  if (D > sl - 2) problems.push("the spout ring is wider than the front roof panel");
  // The cap's top outer corner against the fin's top: the cap stands 3 mm proud plus half its diameter, along the panel's normal
  const ny = (W / 2) / sl, nz = R / sl, ey = R / sl, ez = -(W / 2) / sl;   // normal and up-slope directions, as (y, z)
  const cy = Hw + R / 2 + (RING_PROUD + D / 2) * ny + (D / 2) * ey, cz = W / 4 + (RING_PROUD + D / 2) * nz + (D / 2) * ez;
  if (cz < 0) problems.push("the screw cap reaches past the ridge into the fin");
  if (cy > s.height) problems.push("the screw cap stands taller than the fin");
  return problems;
}

// Named parts (builder notes): the walls, roof panels and bottom are the body; the fin and gable ends are fixed details (numbered
// left to right); the spout ring and screw cap are the spec's phrases; the opened spout is the pick's option, "pull-out spout".
const PART_OF = (name, o) => {
  if (o.userData.marker) return name;
  if (name === "fin") return "fin";
  if (/gable/.test(name)) return ["gable end", name.split(" ")[0]];
  if (/^spout( mouth)?$/.test(name)) return "pull-out spout";
  if (name === "spout ring" || name === "screw cap") return name;
  return "body";
};

export function build(spec, options = {}) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
