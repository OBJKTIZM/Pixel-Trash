// Probe: lawn chair, second round, with the quick check on draft 0.4. Builds every variant, open and folded flat, and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists, the map's rules and the tube frame recipe page. Each "guess N" is explained in report.md.
import { THREE, resolve, finish, points, canvasTexture, nameParts, point, detailAt, marker, optionsOf } from "../tools/probe.js";

export const damages = ["torn"];   // the one damage this probe builds
export const showcase = ["classic", "wide", "low beach"];

// Triangle steps, in the shared lists' order. Step 0 follows the recipe: every right-angle bend in three pieces, tubes on 6 sides.
// Going down: rule 1 has nothing (the pivots are already printed), rule 2 takes the bends to one piece (the recipe's fewest),
// rule 3 has nothing (tubes are already on 6), rule 4 nothing shows inside, rule 5 the spec names no rounded edges, rule 6 no main
// round part. Going up runs backwards: thin tubes stay at 6 sides (shared lists, agreed 2026-12-06), so a tube frame gains bend
// pieces: a ring each side of each bend's middle.
export const ladder = {
  down: [
    { rule: 2, what: "the base braces' bends to one piece", set: { braceBends: 1 } },   // step guess: the braces, low and seen least, go first
    { rule: 2, what: "the seat and back frames' bends to one piece", set: { frameBends: 1 } },
  ],
  up: [
    { rule: 2, what: "every bend gets a ring each side of its middle: five pieces", set: { frameBends: 5, braceBends: 5 } },
  ],
};

const SIDES = 6;                   // shared lists: thin tubes take 6
const BEND = 3;                    // recipe: a right angle in three straight pieces
const RISER = 80;                  // guess 10: each base brace runs 80 mm up its leg from the corner
const rad = THREE.MathUtils.degToRad, deg = THREE.MathUtils.radToDeg;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0);

// Side-view points are [z, y]: z forward, y up.
const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]], mul2 = (a, k) => [a[0] * k, a[1] * k];
const len2 = (a) => Math.hypot(a[0], a[1]), norm2 = (a) => mul2(a, 1 / len2(a)), dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
const turnUp = (d) => [-d[1], d[0]];     // a quarter turn: forward becomes up
const turnDown = (d) => [d[1], -d[0]];   // a quarter turn the other way: forward becomes down
const at3 = (p, x) => V(x, p[1], p[0]), dir3 = (d) => V(0, d[1], d[0]);

// The sheet, in UV terms. The recipe: see-through webbing on the top half, tubes as strips side by side below.
const UV = {
  "front legs": [0.01, 0.015, 0.99, 0.055], "back legs": [0.01, 0.067, 0.99, 0.107],
  "seat frame": [0.01, 0.119, 0.99, 0.159], "back frame": [0.01, 0.171, 0.99, 0.211],
  "front brace": [0.01, 0.223, 0.99, 0.263], "back brace": [0.01, 0.275, 0.99, 0.315],
  "seat back tube": [0.01, 0.327, 0.49, 0.367], "back foot tube": [0.51, 0.327, 0.99, 0.367],
  armTop: [0.01, 0.379, 0.6, 0.419], armSide: [0.01, 0.431, 0.6, 0.451],
  capTop: [0.62, 0.379, 0.88, 0.419], capSide: [0.62, 0.431, 0.88, 0.451],
  broken: [0.9, 0.379, 0.98, 0.47],   // map part 3: a spot for broken edges. Open tube ends use it too.
  seat: [0.01, 0.515, 0.49, 0.985], back: [0.51, 0.515, 0.99, 0.985],
};

// How far a tube of radius r, with a corner at angle 0, reaches toward a direction `a` radians away from that corner.
const reach = (r, a, sides = SIDES) => r * Math.max(...Array.from({ length: sides }, (_, k) => Math.cos(a - (k * 2 * Math.PI) / sides)));

// ---------- Where everything sits, in mm, open. The back pivot is at z = 0. ----------
// The spec's order: the seat side from its front edge, at the seat height and slope; the back leg through the back pivot, as long below
// it as the folded height less the back length; the back leg's top and the front pivot each as far from the back pivot as the other;
// then the arm rest's front end, level with the back leg's top and as far from it as from the front pivot: a kite.
function solve(s, sides = SIDES) {
  const t = s.tube, r = t / 2, SD = s["seat depth"], problems = [];
  const slope = rad(s["seat slope"]), lean = rad(s["back lean"]);
  const seatDir = [Math.cos(slope), Math.sin(slope)], backDir = [-Math.sin(lean), Math.cos(lean)];
  // Seat height is the top of the seat's front tube; seat depth runs from the front of that tube back along the seat to the back pivot.
  const S1y = s["seat height"] - reach(r, Math.PI / 2 - slope, sides);
  const Py = S1y - (SD - r) * Math.sin(slope);
  const P = [0, Py], S1 = add2(P, mul2(seatDir, SD - r));
  if (Py <= r) problems.push("the back pivot is at or under the ground");
  // guess 24: the back leg's length below the pivot runs down its line to the bottom of the back brace's bar, as it stands folded,
  // so folded upright the chair is exactly the folded height tall. Open, the bar rests on the ground and the leg leans to fit.
  const Lb = s["folded height"] - s["back length"];
  if (Py >= Lb) { problems.push(`the back leg below the pivot (${Math.round(Lb)} mm) can't reach the ground from ${Math.round(Py)} mm up`); return { problems }; }
  let phi = Math.acos(Math.min(1, (Py - r) / (Lb - r)));
  for (let i = 0; i < 6; i++) phi = Math.acos(Math.min(1, (Py - reach(r, phi, sides)) / (Lb - r)));
  const legDir = [Math.sin(phi), Math.cos(phi)];   // the back leg, up and forward from its foot
  const a = SD - s["front pivot"];                                             // back pivot to front pivot, and to the back leg's top
  const D = add2(P, mul2(legDir, a)), F = add2(P, mul2(seatDir, a));
  const dz = D[0] - F[0], dy = D[1] - F[1];
  if (dz >= 0) { problems.push("the back leg's top isn't behind the front pivot, so the kite can't be laid out"); return { problems }; }
  const b = -(dz * dz + dy * dy) / (2 * dz);                                   // arm rest between its pivots = front leg above the seat
  const B = [D[0] + b, D[1]];
  const fDown = norm2(sub2(F, B));
  if (fDown[1] >= -1e-6) { problems.push("the front leg can't run down to the ground"); return { problems }; }
  const psi = Math.acos(-fDown[1]);
  const gA = reach(r, psi, sides), gC = reach(r, phi, sides);                  // a brace's bar rests on the ground
  const KA = add2(B, mul2(fDown, (B[1] - gA) / -fDown[1]));                    // the front brace's corner, under the front leg
  const KC = sub2(P, mul2(legDir, (Py - gC) / legDir[1]));                     // the back brace's corner, under the back leg
  // The arm rest: a flat bar (recipe: a fifth of the tube thick) lying on the legs' tops. The layout: from flush with the front leg's
  // front face back to just behind the back frame, its end turned down into a tab behind the back frame's side, the stop.
  const armT = t / 5, under = D[1] + r;
  const crossAt = (under - Py) / backDir[1];
  const Ez = P[0] + backDir[0] * crossAt - r / Math.cos(lean);                  // the back frame's back face, at the arm rest's underside
  if (Ez >= D[0]) problems.push("the back frame meets the arm rest ahead of the back leg's top");
  const eBack = D[0] - Ez + armT, front = b + r / Math.cos(psi);                // the arm rest behind and ahead of the back leg's top
  // guess 31: the tab hangs one tube below the arm rest, as thick as it, from the arm rest's outer edge in to the back frame's inner face
  const tab = t;
  // The back leg must stay clear of the tab: below its top it runs back, so its back face is furthest back at the tab's foot.
  const legFace = D[0] - (D[1] - (under - tab)) * Math.tan(phi) - r / Math.cos(phi);
  if (legFace < Ez) problems.push(`the back leg reaches back to the stop's tab (${(Ez - legFace).toFixed(1)} mm)`);
  const T = add2(P, mul2(backDir, s["back length"] - r));
  const dOff = s["folded thickness"] / 2 - r;   // the folding line: the seat's back tube and the back's foot tube stand out by as much
  const cap = s["arm cap thickness"];
  if (r + armT + cap > s["folded thickness"] / 2 + 0.5) problems.push("the arm rest and its cap stand out of the folded thickness");
  return { problems, t, r, sides, SD, slope, lean, phi, psi, seatDir, backDir, legDir, frontDown: fDown, armDir: [1, 0], P, S1, F, D, B, KA, KC, T,
    E: [Ez, D[1]], a, b, Lb, armT, eBack, front, dOff, tab, legFace, lenA: len2(sub2(B, KA)), lenC: len2(sub2(D, KC)), s1: SD - r, tl: s["back length"] - r };
}

// Folded flat, by the layout's folding line: the kite closes until the front pivot meets the back leg's top. guess 12: the back leg
// then stands upright on the back brace, so every piece points straight up, and the folded height is the back leg below the pivot
// plus the back length, as the spec's Shape says.
function fold(o) {
  const up = [0, 1], P = [0, o.Lb], D = [0, o.Lb + o.a], B = [0, D[1] + o.b];
  return { ...o, folded: true, seatDir: up, backDir: up, legDir: up, frontDown: [0, -1], armDir: up,
    P, D, F: D, B, S1: [0, o.Lb + o.s1], T: [0, o.Lb + o.tl], KA: [0, B[1] - o.lenA], KC: [0, D[1] - o.lenC], E: [0, D[1] - o.eBack] };
}

// A path with a round bend at each inner corner (recipe: curved round twice the tube's thickness, to its middle), in `pieces` straight
// pieces. `us` place each point on the texture by the true curve's length, so prints stay put at every step. `mids` are the bends'
// middles on the true curve.
function bendPath(pts, R, pieces) {
  const out = [pts[0]], lens = [0], mids = [];
  let acc = 0, prev = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const K = pts[i], d1 = K.clone().sub(pts[i - 1]).normalize(), d2 = pts[i + 1].clone().sub(K).normalize();
    const th = Math.acos(Math.min(1, Math.max(-1, d1.dot(d2)))), sb = R * Math.tan(th / 2);
    const s0 = K.clone().addScaledVector(d1, -sb), s1 = K.clone().addScaledVector(d2, sb);
    const n = d2.clone().sub(d1.clone().multiplyScalar(d1.dot(d2))).normalize(), C = s0.clone().addScaledVector(n, R);
    const on = (f) => C.clone().addScaledVector(n, -R * Math.cos(f)).addScaledVector(d1, R * Math.sin(f));
    acc += s0.distanceTo(prev);
    for (let k = 0; k <= pieces; k++) { out.push(on((th * k) / pieces)); lens.push(acc + (R * th * k) / pieces); }
    mids.push(on(th / 2));
    acc += R * th; prev = s1;
  }
  acc += pts.at(-1).distanceTo(prev); out.push(pts.at(-1)); lens.push(acc);
  return { path: out, us: lens.map((l) => l / acc), total: acc, mids };
}

// guess 17: how many straps. As many as fit side by side across the panel, the leftover shared out as equal gaps.
function straps(span, width) { const n = Math.max(1, Math.floor(span / width)); return { n, gap: (span - n * width) / n, pitch: span / n, width, span }; }

// guess 23: what each tint word looks like
const COLOR = { green: "#2f6e52", blue: "#2f5f9a", brown: "#6b4a2e", white: "#ece8dc", orange: "#d9792b", yellow: "#d8b13c", red: "#b8322c", cream: "#e8dcb5" };
// Each zone's color word: a color the browser sends in the picks by zone name, else the variant's own tints (template, agreed
// 2026-12-06), else the object's; each list's first word is its default.
function tintsOf(facts, variant, picks) {
  const own = facts.variants?.[variant]?.tints || {}, out = {};
  for (const zone of new Set([...Object.keys(facts.tints || {}), ...Object.keys(own)])) {
    const word = picks[zone] ?? String(own[zone] ?? facts.tints[zone]).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? "#888888";
  }
  return out;
}

function buildModel(spec, { variant, state = "open", damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, step = 0, skip = [] }) {
  const detail = damage ? {} : detailAt(ladder, step, skip);   // a damaged build keeps the model as built
  const facts = spec.facts;
  const { sizes: s, material, picks: words, loose } = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  const named = [];
  const cls = spec.classes[variant]?.class ?? "medium";
  const sides = detail.sides ?? SIDES, frameBends = detail.frameBends ?? BEND, braceBends = detail.braceBends ?? BEND;
  const design = words.arms ?? optionsOf(facts, "arms")[0];   // template: a pick's default is its first option
  const capped = loose.includes("arm cap") && !/bare/.test(design);   // the prose: the bare strip is the arm rest with no cap
  const open = solve(s, sides);
  if (!open.P) throw new Error(open.problems.join("; "));
  const isFolded = state === "folded flat";
  const o = isFolded ? fold(open) : open;
  const { t, r, armT, dOff } = o;
  const W = s["seat width"], R = 2 * t;   // recipe: a bend curves round twice the tube's thickness
  // The layout's "across", from outside in on each side: front leg, seat frame, back leg, back frame. Seat width is the seat frame's outside.
  const Xs = W / 2 - r, Xf = Xs + t, Xb = Xs - t, Xk = Xs - 2 * t;
  const seatDown = turnDown(o.seatDir), backBack = turnUp(o.backDir), armUp = turnUp(o.armDir);

  const parts = {}, marks = [], pts = [];
  const add = (name, ...geos) => (parts[name] ||= []).push(...geos);

  // Legs and base braces. A brace is a U across its legs' feet, its bar on the ground, bending up into each leg.
  const braceMids = {};
  for (const [legName, braceName, K, top, x, up] of [["front legs", "front brace", o.KA, o.B, Xf, mul2(o.frontDown, -1)], ["back legs", "back brace", o.KC, o.D, Xb, o.legDir]]) {
    const J = add2(K, mul2(up, RISER));
    const brace = bendPath([at3(J, -x), at3(K, -x), at3(K, x), at3(J, x)], R, braceBends);
    braceMids[braceName] = brace.mids;
    add(braceName, ...sweep(brace.path, { plane: X.clone().cross(dir3(up)).normalize() }, r, UV[braceName], [], brace.us, sides));
    for (const side of [-1, 1]) add(legName, ...sweep([at3(J, side * x), at3(top, side * x)], { fixed: X }, r, UV[legName], ["end"], null, sides));
  }
  // The seat frame: a U from the back pivots round the front tube, and its back tube hung under the sides just ahead of the pivots.
  const seatU = bendPath([at3(o.P, -Xs), at3(o.S1, -Xs), at3(o.S1, Xs), at3(o.P, Xs)], R, frameBends);
  add("seat frame", ...sweep(seatU.path, { plane: X.clone().cross(dir3(o.seatDir)).normalize() }, r, UV["seat frame"], ["start", "end"], seatU.us, sides));
  const Sb = add2(add2(o.P, mul2(o.seatDir, t)), mul2(seatDown, dOff));   // guess 25: one tube along; so far under that folded the bundle is the folded thickness deep (the folding line)
  add("seat frame", ...sweep([at3(Sb, -Xs), at3(Sb, Xs)], { fixed: dir3(seatDown) }, r, UV["seat back tube"], ["start", "end"], null, sides));
  // The back frame: an upside-down U on the back pivots, and a tube across its foot on its back face.
  const backU = bendPath([at3(o.P, -Xk), at3(o.T, -Xk), at3(o.T, Xk), at3(o.P, Xk)], R, frameBends);
  add("back frame", ...sweep(backU.path, { plane: X.clone().cross(dir3(o.backDir)).normalize() }, r, UV["back frame"], ["start", "end"], backU.us, sides));
  const Fb = add2(add2(o.P, mul2(o.backDir, t)), mul2(backBack, dOff));   // guess 25
  add("back frame", ...sweep([at3(Fb, -Xk), at3(Fb, Xk)], { fixed: dir3(backBack) }, r, UV["back foot tube"], ["start", "end"], null, sides));

  // Arm rests: a flat strip as wide as the arm rest width, centered over the front and back legs, lying on their tops. Arm caps on top.
  const armMid = (Xf + Xb) / 2, AW = s["arm rest width"], CT = s["arm cap thickness"];
  for (const side of [-1, 1]) {
    const x0 = side * armMid - AW / 2, x1 = side * armMid + AW / 2;
    add("arm rests", obox(x0, x1, o.D, o.armDir, armUp, -o.eBack, o.front, r, r + armT, UV.armTop, UV.armSide));
    // The stop: the arm rest's end turned down behind the back frame's side (guess 31). Its own mesh, so measuring keeps the strip.
    const [s0, s1] = side < 0 ? [x0, -(Xk - r)] : [Xk - r, x1];
    add("arm stops", obox(s0, s1, o.D, o.armDir, armUp, -o.eBack, -o.eBack + armT, r - o.tab, r, UV.armSide, UV.armSide));
    // The loose part: a cap as long and wide as its arm rest
    if (capped) add(side < 0 ? "arm cap left" : "arm cap right", obox(x0, x1, o.D, o.armDir, armUp, -o.eBack, o.front, r + armT, r + armT + CT, UV.capTop, UV.capSide));
  }

  // Webbing: a see-through panel in each frame. The layout: the seat's lies along the underside of its front and back tubes, the
  // back's along the back of its top and foot tubes, so folded they lie apart.
  const ww = s["webbing width"];
  const panel = (root, tip, half, rect) => {
    const d = norm2(sub2(tip, root)), len = len2(sub2(tip, root));
    const P = (u, v) => at3(add2(root, mul2(d, v * len)), (u - 0.5) * 2 * half);
    const UVat = (u, v) => [rect[0] + (rect[2] - rect[0]) * u, rect[1] + (rect[3] - rect[1]) * v];
    return { d, len, half, P, UVat, root, tip, patch: (u0, u1, v0, v1) => quad([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], [UVat(u0, v0), UVat(u1, v0), UVat(u1, v1), UVat(u0, v1)]) };
  };
  const seat = panel(add2(Sb, mul2(seatDown, r)), add2(o.S1, mul2(seatDown, r)), Xs - r, UV.seat);
  const back = panel(add2(Fb, mul2(backBack, r)), add2(o.T, mul2(backBack, r)), Xk - r, UV.back);
  const seatDown_ = straps(2 * seat.half, ww), backDown_ = straps(2 * back.half, ww);
  const seatAcross = straps(seat.len, ww), backAcross = straps(back.len, ww);
  if (damage === "torn") {
    // The spec: three down straps gone from the seat, two of them hanging by one end, and two cross straps gone from the back.
    // guess 21: which ones: three from the middle of the seat, the outer two hanging from the front tube; two from the upper back.
    const first = Math.floor(seatDown_.n / 2) - 1, cu = (i) => (i * seatDown_.pitch) / seatDown_.span;
    add("seat webbing", seat.patch(0, cu(first), 0, 1), seat.patch(cu(first + 3), 1, 0, 1));
    for (const i of [first, first + 2]) {
      const hang = Math.min(0.45 * seat.len, seat.tip[1] - 20), v0 = 1 - hang / seat.len;
      const u0 = cu(i) + seatDown_.gap / 2 / seatDown_.span, u1 = cu(i + 1) - seatDown_.gap / 2 / seatDown_.span, x = (u) => (u - 0.5) * seatDown_.span;
      const [z, y] = seat.tip, lean = i === first ? 30 : 5;
      add("seat webbing", quad([V(x(u0), y - hang, z - lean), V(x(u1), y - hang, z - lean), V(x(u1), y, z), V(x(u0), y, z)],
        [seat.UVat(u0, v0), seat.UVat(u1, v0), seat.UVat(u1, 1), seat.UVat(u0, 1)]));
    }
    const row = Math.max(0, backAcross.n - 4), cv = (j) => (j * backAcross.pitch) / back.len;
    add("back webbing", back.patch(0, 1, 0, cv(row)), back.patch(0, 1, cv(row + 2), 1));
  } else {
    add("seat webbing", seat.patch(0, 1, 0, 1));
    add("back webbing", back.patch(0, 1, 0, 1));
  }

  // The pivots are printed (recipe: the rivet head in the normal map; guess 19: this probe draws a dot). Map part 3: a joint's marker
  // names the first of its parts in the layout (seat frame, front legs, back legs, arm rests, back frame), and sits on that part.
  for (const side of [-1, 1]) {
    marks.push(["pivots", at3(o.F, side * (Xs + r)), "seat frame"], ["pivots", at3(o.P, side * (Xs + r)), "seat frame"]);
    marks.push(["pivots", at3(o.B, side * (Xf + r)), "front legs"], ["pivots", at3(o.D, side * (Xb + r)), "back legs"]);
  }

  // The pivot: the middle of the ground between the two base braces (the spec's Shape and map part 3).
  const zMid = (o.KA[0] + o.KC[0]) / 2;
  let ground = Infinity;
  for (const geos of Object.values(parts)) for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) ground = Math.min(ground, p.getY(i)); }

  const texSize = spec.shared.classTable[cls].texture;
  const zones = tintsOf(facts, variant, words);
  const tint = { frame: "#c3c7ca", down: zones["down straps"], across: zones["cross straps"], stripe: zones.stripes, cap: /wood/.test(design) ? "#8c6b46" : zones["arm caps"] };
  const prints = layoutPrints(o, { Xs, Xk, R, Sb, Fb, seat, back, seatDown_, backDown_, seatAcross, backAcross, seatU, backU });
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { tint, design, prints, seatDown_, backDown_, seatAcross, backAcross, seat, back }));
  const { texture: rm } = canvasTexture(texSize, (ctx, n) => paintRM(ctx, n, design));
  rm.colorSpace = THREE.NoColorSpace;
  // The shared lists: see-through webbing takes its own material. Map part 6: one texture set, with one sheet for shine and metal.
  const solid = new THREE.MeshStandardMaterial({ map: texture, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, name: "opaque" });
  const web = new THREE.MeshStandardMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, name: "webbing" });

  const group = new THREE.Group();
  group.name = "lawn chair";
  const toM = (v) => [v.x / 1000, (v.y - ground) / 1000, (v.z - zMid) / 1000];
  // Outline points (map part 6): the tube frame's bends and ends the layout names, each on both sides. A bend's point is its curve's middle.
  if (!damage) group.userData.points = [0, 1].flatMap((k) => {
    const side = k ? "right" : "left", sx = k ? 1 : -1;
    return [
      point(`front brace bend ${side}`, "front brace", "bend", toM(braceMids["front brace"][k])), point(`back brace bend ${side}`, "back brace", "bend", toM(braceMids["back brace"][k])),
      point(`front leg end ${side}`, "front legs", "end", toM(at3(o.B, sx * Xf))), point(`back leg end ${side}`, "back legs", "end", toM(at3(o.D, sx * Xb))),
      point(`seat frame end ${side}`, "seat frame", "end", toM(at3(o.P, sx * Xs))), point(`seat frame bend ${side}`, "seat frame", "bend", toM(seatU.mids[k])),
      point(`back frame end ${side}`, "back frame", "end", toM(at3(o.P, sx * Xk))), point(`back frame bend ${side}`, "back frame", "bend", toM(backU.mids[k])),
    ];
  });
  for (const [name, geos] of Object.entries(parts)) {
    const g = merge(geos);
    g.translate(0, -ground, -zMid); g.scale(0.001, 0.001, 0.001);
    group.add(Object.assign(new THREE.Mesh(g, name.endsWith("webbing") ? web : solid), { name }));
  }
  for (const [name, p, on] of marks) group.add(marker(name, toM(p), on));

  // What measuring needs: the paths' own pivots and directions, in the model's mm.
  const lift = (p) => [p[0] - zMid, p[1] - ground];
  const lines = { P: lift(o.P), F: lift(o.F), seatDir: o.seatDir, backDir: o.backDir, armUp };
  return {
    group, canvas, texSize, named, material, sizes: s, state, design, capped, lines,
    strapMM: ww, counts: { seat: `${seatDown_.n} down, ${seatAcross.n} across`, back: `${backDown_.n} down, ${backAcross.n} across` },
    open: { lean: deg(open.phi), frontLeg: deg(open.psi), armTop: open.D[1] + r + armT + (capped ? CT : 0) - ground, height: open.T[1] + r - ground },
    frontUV: [(UV.seat[0] + UV.seat[2]) / 2, UV.seat[1] + 0.97 * (UV.seat[3] - UV.seat[1])], frontMesh: "seat webbing",
  };
}

// Where the prints sit on the tube strips: each strap's wrap round the tube it ends on or crosses, and each pivot's rivet.
function layoutPrints(o, g) {
  const wraps = [], dots = [];
  const sideOf = (U, R) => (U.total - 2 * R * (Math.PI / 2) - 2 * (U.across - R)) / 2;   // the straight run of one side
  for (const [frame, U, half, X, root, pd, panel, down, across, dir, tube] of [
    ["seat frame", g.seatU, g.seat.half, g.Xs, g.seat.root, g.seat.d, g.seat, g.seatDown_, g.seatAcross, o.seatDir, "seat back tube"],
    ["back frame", g.backU, g.back.half, g.Xk, g.back.root, g.back.d, g.back, g.backDown_, g.backAcross, o.backDir, "back foot tube"]]) {
    U.across = X;
    const side = sideOf(U, g.R), arc = g.R * (Math.PI / 2), total = U.total;
    // cross straps wrap round the frame's sides, both sides sharing the strip
    for (let j = 0; j < across.n; j++) {
      const s0 = j * across.pitch + across.gap / 2, s1 = s0 + across.width;
      const d0 = dot2(sub2(add2(root, mul2(pd, s0)), o.P), dir), d1 = dot2(sub2(add2(root, mul2(pd, s1)), o.P), dir);
      if (d0 >= side) continue;
      wraps.push([frame, d0 / total, Math.min(d1, side) / total, "across"], [frame, 1 - Math.min(d1, side) / total, 1 - d0 / total, "across"]);
    }
    // down straps wrap round the front or top tube, and round the back or foot tube
    for (let i = 0; i < down.n; i++) {
      const x0 = -half + i * down.pitch + down.gap / 2, x1 = x0 + down.width, lim = X - g.R;
      const a = Math.max(-lim, x0), b = Math.min(lim, x1);
      if (b > a) wraps.push([frame, (side + arc + lim + a) / total, (side + arc + lim + b) / total, "down"]);
      wraps.push([tube, (x0 + X) / (2 * X), (x1 + X) / (2 * X), "down"]);
    }
    dots.push([frame, 0.006], [frame, 0.994]);
  }
  // rivets at the pivots, on each leg's and frame's own strip
  const legU = (K, top, p, up) => { const J = add2(K, mul2(up, RISER)), L = len2(sub2(top, J)); return len2(sub2(p, J)) / L; };
  const fUp = mul2(o.frontDown, -1);
  dots.push(["front legs", legU(o.KA, o.B, o.F, fUp)], ["front legs", 0.985], ["back legs", legU(o.KC, o.D, o.P, o.legDir)], ["back legs", 0.985]);
  dots.push(["seat frame", o.a / g.seatU.total], ["seat frame", 1 - o.a / g.seatU.total]);
  const armLen = o.eBack + o.front;
  dots.push(["armTop", o.eBack / armLen], ["armTop", (o.eBack + o.b) / armLen]);
  return { wraps, dots };
}

// ---------- Geometry (all in mm) ----------

// A tube run along a path, `sides` sides. Corners are mitred. `plane` is the normal of a flat path (a corner of the polygon lies in
// that plane, so widths measure at the corners); `fixed` pins a corner to that axis. `us` place the points along the strip.
function sweep(path, mode, r, rect, caps, us = null, sides = SIDES) {
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const total = len.at(-1);
  const rings = path.map((p, i) => {
    const tin = i > 0 ? p.clone().sub(path[i - 1]).normalize() : null, tout = i < path.length - 1 ? path[i + 1].clone().sub(p).normalize() : null;
    const t = (tin && tout ? tin.clone().add(tout) : (tin || tout).clone()).normalize();
    const e1 = mode.fixed ? mode.fixed.clone() : mode.plane.clone().cross(t).normalize();
    const e2 = t.clone().cross(e1).normalize();
    const turn = tin && tout ? 1 / Math.max(0.3, t.dot(tin)) - 1 : 0;
    const bendAxis = turn ? (mode.fixed ? null : mode.plane.clone().cross(t).normalize()) : null;
    const ring = [];
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const off = e1.clone().multiplyScalar(r * Math.cos(a)).add(e2.clone().multiplyScalar(r * Math.sin(a)));
      if (bendAxis) off.add(bendAxis.clone().multiplyScalar(off.dot(bendAxis) * turn));
      ring.push(p.clone().add(off));
    }
    return { p, t, ring };
  });
  const pos = [], uv = [], idx = [];
  rings.forEach((g, i) => g.ring.forEach((v, j) => { pos.push(v.x, v.y, v.z); uv.push(rect[0] + (rect[2] - rect[0]) * (us ? us[i] : len[i] / total), rect[1] + (rect[3] - rect[1]) * (j / sides)); }));
  const k = (i, j) => i * (sides + 1) + j;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) idx.push(k(i, j), k(i, j + 1), k(i + 1, j), k(i, j + 1), k(i + 1, j + 1), k(i + 1, j));
  const out = [geometry(pos, uv, idx)];
  finish(out);
  for (const end of caps) {   // an open tube end: a flat face, dark, on the broken-edge spot
    const g = end === "start" ? rings[0] : rings.at(-1);
    const [bu, bv] = [(UV.broken[0] + UV.broken[2]) / 2, (UV.broken[1] + UV.broken[3]) / 2];
    const k = sides === SIDES ? 1 : Math.cos(Math.PI / SIDES);   // more sides stay inside the 6-sided spot, so the layout doesn't change
    const p = [], u = [], ix = [];
    g.ring.slice(0, sides).forEach((v, j) => { p.push(v.x, v.y, v.z); const a = (j / sides) * Math.PI * 2; u.push(bu + k * 0.03 * Math.cos(a), bv + k * 0.04 * Math.sin(a)); });
    for (let j = 1; j < sides - 1; j++) end === "start" ? ix.push(0, j + 1, j) : ix.push(0, j, j + 1);
    const cap = geometry(p, u, ix); cap.computeVertexNormals(); out.push(cap);
  }
  return out;
}

function geometry(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function quad(corners, uvs) {
  const g = geometry(corners.flatMap((v) => [v.x, v.y, v.z]), uvs.flat(), [0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

// A box in the side plane: across x from x0 to x1, along `dir` from s0 to s1 and along `up` from h0 to h1, both from `origin` ([z, y]).
// Its two broad faces (±up) use the `top` spot, the rest the `side` spot. Each face is turned to face out.
function obox(x0, x1, origin, dir, up, s0, s1, h0, h1, top, side) {
  const P = (x, s, h) => at3(add2(origin, add2(mul2(dir, s), mul2(up, h))), x);
  const c = P((x0 + x1) / 2, (s0 + s1) / 2, (h0 + h1) / 2);
  const map = (rect, a, b) => [rect[0] + (rect[2] - rect[0]) * a, rect[1] + (rect[3] - rect[1]) * b];
  const faces = [];
  const face = (corners, rect, ab) => {
    const n = corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0]));
    const mid = corners.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(0.25);
    let cs = corners, uvs = ab.map(([a, b]) => map(rect, a, b));
    if (n.dot(mid.sub(c)) < 0) { cs = [...cs].reverse(); uvs = [...uvs].reverse(); }
    faces.push(quad(cs, uvs));
  };
  const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const h of [h0, h1]) face([P(x0, s0, h), P(x0, s1, h), P(x1, s1, h), P(x1, s0, h)], top, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (const x of [x0, x1]) face([P(x, s0, h0), P(x, s1, h0), P(x, s1, h1), P(x, s0, h1)], side, sq);
  for (const s of [s0, s1]) face([P(x0, s, h0), P(x1, s, h0), P(x1, s, h1), P(x0, s, h1)], side, sq.map(([a, b]) => [a * 0.1, b]));
  return merge(faces);
}

function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...Array.from(g.index.array, (i) => i + base));
  }
  const m = geometry(pos, uv, idx);
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return m;
}

// ---------- Texture ----------

function paint(ctx, n, { tint, design, prints, seatDown_, backDown_, seatAcross, backAcross, seat, back }) {
  const px = (rect) => [rect[0] * n, rect[1] * n, (rect[2] - rect[0]) * n, (rect[3] - rect[1]) * n];
  const fill = (color, rect, grow = 3) => { const [x, y, w, h] = px(rect); ctx.fillStyle = color; ctx.fillRect(x - grow, y - grow, w + 2 * grow, h + 2 * grow); };
  for (const k of ["front legs", "back legs", "seat frame", "back frame", "front brace", "back brace", "seat back tube", "back foot tube", "armTop", "armSide"]) fill(tint.frame, UV[k]);
  fill(tint.cap, UV.capTop); fill(tint.cap, UV.capSide);
  if (/wood/.test(design)) { ctx.strokeStyle = "#6a4d30"; ctx.lineWidth = 1.5; for (const rect of [UV.capTop, UV.capSide]) { const [x, y, w, h] = px(rect); for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y + (h * i) / 6); ctx.bezierCurveTo(x + w * 0.3, y + (h * i) / 6 + 4, x + w * 0.7, y + (h * i) / 6 - 4, x + w, y + (h * i) / 6); ctx.stroke(); } } }
  fill("#33363a", UV.broken);

  // Strap wraps, "wrapped round their tubes": each strap's color printed round the tube, with its stripe
  for (const [part, u0, u1, kind] of prints.wraps) {
    const [x, y, w, h] = px(UV[part]), a = Math.max(0, u0), b = Math.min(1, u1);
    if (b <= a) continue;
    ctx.fillStyle = kind === "down" ? tint.down : tint.across; ctx.fillRect(x + w * a, y, w * (b - a), h);
    ctx.fillStyle = tint.stripe; ctx.fillRect(x + w * (a + (b - a) * 0.4), y, w * (b - a) * 0.2, h);
  }
  for (const [part, u] of prints.dots) { const [x, y, w, h] = px(UV[part]); ctx.fillStyle = "#64686c"; for (const v of [0, 0.5, 1]) { ctx.beginPath(); ctx.arc(x + w * u, y + h * v, 4, 0, 7); ctx.fill(); } }

  // The woven panels: transparent where no strap lies, checked where they cross. guess 23: each strap's stripe is a fifth of its width, down its middle.
  for (const [rect, P, down, across] of [[UV.seat, seat, seatDown_, seatAcross], [UV.back, back, backDown_, backAcross]]) {
    const [x, y, w, h] = px(rect), sx = w / down.span, sy = h / P.len;
    ctx.clearRect(x - 3, y - 3, w + 6, h + 6);
    const box = (color, mx, my, mw, mh) => { ctx.fillStyle = color; ctx.fillRect(x + mx * sx, y + my * sy, mw * sx, mh * sy); };
    const acrossStrap = (j, mx, mw) => { const my = j * across.pitch + across.gap / 2; box(tint.across, mx, my, mw, across.width); box(tint.stripe, mx, my + across.width * 0.4, mw, across.width * 0.2); };
    const downStrap = (i, my, mh) => { const mx = i * down.pitch + down.gap / 2; box(tint.down, mx, my, down.width, mh); box(tint.stripe, mx + down.width * 0.4, my, down.width * 0.2, mh); };
    for (let j = 0; j < across.n; j++) acrossStrap(j, 0, down.span);
    for (let i = 0; i < down.n; i++) downStrap(i, 0, P.len);
    for (let i = 0; i < down.n; i++) for (let j = 0; j < across.n; j++) {
      const mx = i * down.pitch + down.gap / 2, my = j * across.pitch + across.gap / 2;
      if ((i + j) % 2) { acrossStrap(j, mx - down.gap / 2, down.pitch); box("rgba(0,0,0,0.28)", mx - down.gap / 2, my, down.pitch, 3); box("rgba(0,0,0,0.28)", mx - down.gap / 2, my + across.width - 3, down.pitch, 3); }
      else { box("rgba(0,0,0,0.28)", mx, my, 3, across.width); box("rgba(0,0,0,0.28)", mx + down.width - 3, my, 3, across.width); }
    }
    for (let i = 0; i <= down.n; i++) for (let j = 0; j <= across.n; j++) ctx.clearRect(x + (i * down.pitch - down.gap / 2) * sx, y + (j * across.pitch - across.gap / 2) * sy, down.gap * sx, across.gap * sy);
  }
}

// Roughness in green, metalness in blue, on the same layout
function paintRM(ctx, n, design) {
  const set = (rect, rough, metal) => { ctx.fillStyle = `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`; ctx.fillRect(rect[0] * n - 3, rect[1] * n - 3, (rect[2] - rect[0]) * n + 6, (rect[3] - rect[1]) * n + 6); };
  set([0, 0, 1, 0.5], 0.42, 0.8);
  const cap = /wood/.test(design) ? [0.8, 0] : [0.55, 0];
  set(UV.capTop, ...cap); set(UV.capSide, ...cap); set(UV.broken, 0.9, 0.2);
}

// ---------- Measuring ----------

// Measures the sizes the spec names, from the mesh. Strap width is printed, so it comes from the print. The two angles and the front
// pivot's place are read from the build's own paths (a pivot is a point inside two tubes, not a face).
export function measure(model) {
  const { group, state, lines: L } = model;
  const mm = (test) => {
    const seen = new Map();
    for (const p of points(group, test)) seen.set(`${p.x.toFixed(6)},${p.y.toFixed(6)},${p.z.toFixed(6)}`, V(p.x * 1000, p.y * 1000, p.z * 1000));
    return [...seen.values()];
  };
  const named = (name) => mm((m) => m.name === name);
  const span = (P, k) => Math.max(...P.map((p) => p[k])) - Math.min(...P.map((p) => p[k]));
  const along = (P, d) => Math.max(...P.map((p) => p.z * d[0] + p.y * d[1]));
  const all = mm(null), seat = named("seat frame"), back = named("back frame");
  const out = {};
  out["seat width"] = { value: span(seat, "x"), part: "seat frame" };
  out.tube = { value: span(named("front legs").filter((p) => p.x > 0), "x"), part: "front legs" };
  out["webbing width"] = { value: model.strapMM, part: "printed" };
  out["arm rest width"] = { value: span(named("arm rests").filter((p) => p.x > 0), "x"), part: "arm rests" };
  if (model.capped) { const c = named("arm cap right"); out["arm cap thickness"] = { value: Math.max(...c.map((p) => p.z * L.armUp[0] + p.y * L.armUp[1])) - Math.min(...c.map((p) => p.z * L.armUp[0] + p.y * L.armUp[1])), part: "arm cap" }; }
  const pAlong = (d) => L.P[0] * d[0] + L.P[1] * d[1];
  out["seat depth"] = { value: along(seat, L.seatDir) - pAlong(L.seatDir), part: "seat frame, front to the back pivot" };
  out["back length"] = { value: along(back, L.backDir) - pAlong(L.backDir), part: "back frame, back pivot to top" };
  out["front pivot"] = { value: along(seat, L.seatDir) - (L.F[0] * L.seatDir[0] + L.F[1] * L.seatDir[1]), part: "seat frame's front, to the path's front pivot" };
  if (state === "folded flat") {
    out["folded height"] = { value: Math.max(...all.map((p) => p.y)), part: "whole" };
    out["folded thickness"] = { value: span(all, "z"), part: "whole" };
  } else {
    out["seat height"] = { value: Math.max(...seat.map((p) => p.y)), part: "seat frame" };
    out["seat slope"] = { value: deg(Math.atan2(L.seatDir[1], L.seatDir[0])), part: "path" };
    out["back lean"] = { value: deg(Math.asin(-L.backDir[0])), part: "path" };
    out["open height, follows"] = { value: +Math.max(...all.map((p) => p.y)).toFixed(1) };
    out["open depth, follows"] = { value: +span(all, "z").toFixed(1) };
    out["base braces front to back"] = { value: +span([...named("front brace"), ...named("back brace")], "z").toFixed(1) };
    out["back leg from upright, degrees"] = { value: +model.open.lean.toFixed(1) };
    out["front leg from upright, degrees"] = { value: +model.open.frontLeg.toFixed(1) };
    out["arm top"] = { value: +model.open.armTop.toFixed(1) };
  }
  out["outside width"] = { value: +span(all, "x").toFixed(1) };
  out.arms = { value: model.design };
  out.straps = { value: `seat ${model.counts.seat}; back ${model.counts.back}` };
  return out;
}

// Checks one corner of the ranges for parts that can't fit together. Used by the range test.
export function fits(spec, sizes) {
  const { sizes: s } = resolve(spec.facts, null, sizes);
  const o = solve(s);
  if (!o.P) return o.problems;
  const problems = [...o.problems];
  const f = fold(o), top = s["folded height"];
  if (f.S1[1] + o.r >= top) problems.push("folded, the seat's front stands as high as the back frame's top");
  if (f.D[1] + o.front >= top) problems.push(`folded, the arm rest's front end stands ${Math.round(f.D[1] + o.front - top)} mm above the back frame's top`);
  if (f.KA[1] - o.r < 0) problems.push("folded, the front brace reaches below the ground");
  if (o.F[0] + o.r > o.S1[0]) problems.push("the front pivot is past the seat's front tube");
  return problems;
}

// Named parts, by the layout's lines and the part phrases. Both braces are the base braces; both panels are the webbing.
const PART_OF = (n) => {
  if (n === "front brace" || n === "back brace") return ["base braces", n];
  if (n === "arm stops") return "arm rests";   // the stop is the arm rest's turned-down end
  if (n.startsWith("arm cap")) return ["arm cap", n];   // map part 3: a pick choosing the cap's design leaves it its own name, numbered
  if (/webbing$/.test(n)) return "webbing";
  return n;
};

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
