// Probe: hand truck, third round and its quick check on draft 0.5. Builds every variant, state and two damages from spec.json (format 7), and measures
// them back. Built only from the spec, the shared lists, the map (parts 3 and 6), the template and the tube frame recipe page.
// Each "guess N" is explained in report.md; step guesses are marked "step guess:".
import { THREE, mm, resolve, rangeOf, spin, finish, points, canvasTexture, nameParts, pathPoints, detailAt, marker } from "../tools/probe.js";

export const damages = ["bent", "deflated"];   // the frame's damage, and the tire's
export const showcase = ["standard 50 in", "tall 54 in", "convertible 52 in", "appliance 60 in"];   // all four, so each gets its own shots

// Picks and switches when the browser sends none. The template: a pick's default is its first option, and a switch starts off.
export const options = { handle: "dual handles", tire: "pneumatic tire", frame: "painted steel tube", "cross straps": "three", "wheel guards": false };

// Triangle steps, in the shared lists' order. Tubes, grips and the axle are already on 6 sides (rule 3 has nothing to take), and they
// stay at 6 going up: a tube frame gains bend pieces, not sides (shared lists, agreed 2026-12-06).
// Nothing is seen through an opening (rule 4). The wheels and casters are main round parts (rule 6, agreed: a must-have wheel, like a
// caster, counts as one) and are built on the class's lowest count, so rule 6 only goes up. The nose plate's one bevel is a layout
// line's ("its front edge beveled"), so it stays.
export const ladder = {
  down: [
    { rule: 1, what: "the appliance strap's ratchet moves into the texture, printed over the strap (the tire valves are printed already, as the recipe says)", set: { smallParts: false } },
    { rule: 2, what: "the cross straps' bow and the wheel guards' arc drop the rings between their ends and middle, and each bend of the rails and handle goes to one piece", set: { bowRings: 3, bends: "one" } },
    { rule: 5, what: "the tires' shoulders lose a step: a pneumatic tire's two pieces become one bevel, a solid tire's bevel a hard edge", set: { shoulder: -1 } },
    { rule: 5, what: "the tires' shoulders become hard edges, the round left to the normal map", set: { shoulder: -2 } },
  ],
  up: [
    { rule: 6, what: "the wheels and casters get the class's top count of sides", set: { wheelSides: "top" } },
    { rule: 5, what: "the pneumatic tires' shoulders get three pieces", set: { shoulder: 1 } },
    { rule: 5, what: "the pneumatic tires' shoulders get four pieces", set: { shoulder: 2 } },
    { rule: 2, what: "each bend of the rails and handle, and each cross strap's bow, gets a ring each side of its middle", set: { bends: "more", bowRings: 7 } },
  ],
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0);
const HEX = Math.cos(Math.PI / 6);

// The texture layout, in UV, with gaps between parts.
const T = {
  railL: [0, 0.88, 1, 0.99], railR: [0, 0.76, 1, 0.87], strap: [0, 0.64, 0.49, 0.74], strapTop: [0.51, 0.64, 1, 0.74],
  noseTop: [0, 0.4, 0.38, 0.62], noseRest: [0.4, 0.4, 0.6, 0.62], spare: [0.62, 0.4, 0.99, 0.62],
  tire: [0, 0.22, 1, 0.38], hub: [0.09, 0.11, 0.085],
  grip: [0.2, 0.12, 0.4, 0.2], guard: [0.2, 0.02, 0.4, 0.1], axle: [0.42, 0.12, 0.6, 0.2], belt: [0.42, 0.02, 0.6, 0.1],
  ratchet: [0.62, 0.12, 0.76, 0.2], bar: [0.62, 0.02, 0.76, 0.1], casterTire: [0.78, 0.12, 0.99, 0.2], casterMetal: [0.78, 0.02, 0.99, 0.1],
};
export const brokenSpot = T.spare;   // bare metal, kept for broken edges

// ---------- Helpers ----------

function raw(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...Array.from(g.index.array, (i) => i + base));
  }
  const m = raw(pos, uv, idx);
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return m;
}

// Cross-sections, counterclockwise, as [along the side vector, along the normal].
const hex = (r) => Array.from({ length: 6 }, (_, k) => [r * Math.cos((k * Math.PI) / 3), r * Math.sin((k * Math.PI) / 3)]);   // corners on ±side
const bar = (w, t) => [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]];
const channel = (h, wall) => [[-h, -h], [h, -h], [h, h], [h - wall, h], [h - wall, -h + wall], [-h + wall, -h + wall], [-h + wall, h], [-h, h]];

// Sweeps a cross-section along a path, with mitred joints and flat end caps. `side` is the section's first axis at the start.
function sweep(path, profile, side, rect, { round = false } = {}) {
  const [u0, v0, u1, v1] = rect;
  const dirs = path.slice(1).map((p, i) => p.clone().sub(path[i]).normalize());
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const frames = [];   // one [side, normal] per segment, carried round each bend
  let a = side.clone();
  dirs.forEach((d, i) => {
    if (i) a.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirs[i - 1], d));
    a = a.clone().sub(d.clone().multiplyScalar(a.dot(d))).normalize();
    frames.push([a.clone(), d.clone().cross(a)]);
  });
  const ring = (i) => {
    const s = Math.max(0, i - 1), d = dirs[s], [p, q] = frames[s];
    const n = i === 0 || i === path.length - 1 ? d : d.clone().add(dirs[i]).normalize();
    return profile.map(([x, y]) => {
      const o = p.clone().multiplyScalar(x).add(q.clone().multiplyScalar(y));
      return path[i].clone().add(o).sub(d.clone().multiplyScalar(o.dot(n) / d.dot(n)));
    });
  };
  const rings = path.map((_, i) => ring(i)), n = profile.length;
  const pos = [], uv = [], idx = [];
  const u = (i) => u0 + (u1 - u0) * (len[i] / len.at(-1));
  if (round) {
    rings.forEach((r, i) => { for (let k = 0; k <= n; k++) { const p = r[k % n]; pos.push(p.x, p.y, p.z); uv.push(u(i), v0 + (v1 - v0) * (k / n)); } });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
      const A = i * (n + 1) + k, B = A + 1, D = A + n + 1, C = D + 1;
      idx.push(A, B, C, A, C, D);
    }
  } else {
    for (let k = 0; k < n; k++) {
      const base = pos.length / 3;
      rings.forEach((r, i) => { for (const j of [0, 1]) { const p = r[(k + j) % n]; pos.push(p.x, p.y, p.z); uv.push(u(i), v0 + (v1 - v0) * ((k + j) / n)); } });
      for (let i = 0; i < rings.length - 1; i++) { const A = base + 2 * i; idx.push(A, A + 1, A + 3, A, A + 3, A + 2); }
    }
  }
  const sideGeo = raw(pos, uv, idx);
  if (round) finish([sideGeo]); else sideGeo.computeVertexNormals();
  const caps = [];
  const faces = THREE.ShapeUtils.triangulateShape(profile.map(([x, y]) => new THREE.Vector2(x, y)), []);
  for (const end of [0, rings.length - 1]) {
    const p = [], t = [], i = [];
    rings[end].forEach((q, k) => { p.push(q.x, q.y, q.z); t.push(u0 + 0.004 + (k % 2) * 0.006, v0 + 0.004 + (k > n / 2 ? 0.006 : 0)); });
    for (const [A, B, C] of faces) end === 0 ? i.push(A, C, B) : i.push(A, B, C);
    caps.push(raw(p, t, i));
  }
  return merge([sideGeo, ...caps]);
}

// A convex outline in [z, y], pushed from x0 to x1. Faces looking up get `top` (x across, z up the texture), the rest `rest`.
function prism(outline, x0, x1, rest, top = rest) {
  const zs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
  const [za, zb, ya, yb] = [Math.min(...zs), Math.max(...zs), Math.min(...ys), Math.max(...ys)];
  const cz = zs.reduce((s, v) => s + v, 0) / zs.length, cy = ys.reduce((s, v) => s + v, 0) / ys.length, centre = V((x0 + x1) / 2, cy, cz);
  const geos = [];
  const face = (pts) => {
    const n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]));
    const mid = pts.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(pts.length);
    if (n.dot(mid.sub(centre)) < 0) { pts.reverse(); n.negate(); }
    n.normalize();
    const up = n.y > 0.5, r = up ? top : rest, pos = [], uv = [], idx = [];
    for (const p of pts) {
      pos.push(p.x, p.y, p.z);
      const a = Math.abs(n.x) > 0.5 ? (p.z - za) / (zb - za || 1) : (p.x - x0) / (x1 - x0 || 1);
      const b = up ? (p.z - za) / (zb - za || 1) : Math.abs(n.y) > 0.5 ? (p.z - za) / (zb - za || 1) : (p.y - ya) / (yb - ya || 1);
      uv.push(r[0] + (r[2] - r[0]) * a, r[1] + (r[3] - r[1]) * b);
    }
    for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
    geos.push(raw(pos, uv, idx));
  };
  outline.forEach(([z, y], i) => { const [z2, y2] = outline[(i + 1) % outline.length]; face([V(x0, y, z), V(x1, y, z), V(x1, y2, z2), V(x0, y2, z2)]); });
  for (const x of [x0, x1]) face(outline.map(([z, y]) => V(x, y, z)));
  return merge(geos);
}

function slab(w, h, d, at, rect) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, rect[0] + (rect[2] - rect[0]) * uv.getX(i), rect[1] + (rect[3] - rect[1]) * uv.getY(i));
  g.translate(at.x, at.y, at.z);
  return g;
}

// A spun profile laid on its side, so it turns about x.
function spunX(profile, sides, uv, at) {
  const g = spin(profile, sides, uv);
  finish([g]);
  g.rotateZ(-Math.PI / 2);
  g.translate(at.x, at.y, at.z);
  return g;
}

// How many pieces a bend of `turn` radians takes. The recipe: a right angle in three, a shallower bend in fewer, never less than one.
// step guess: a piece turns 30 degrees at most. Going down a bend is one piece (the recipe's floor); going up it gets one more ring
// each side of its middle, so two more pieces.
const piecesFor = (turn, bends) => (bends === "one" ? 1 : Math.max(1, Math.ceil(turn / (Math.PI / 6) - 1e-9)) + (bends === "more" ? 2 : 0));

// A path with each corner curved round `R` (recipe: bends, twice the tube's thickness, to the tube's middle).
// A corner of under a degree stays as it is; a curve too big for its two straight runs is shrunk to fit half of each.
function rounded(path, R, bends) {
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i - 1], b = path[i], c = path[i + 1];
    const u = b.clone().sub(a), v = c.clone().sub(b), la = u.length(), lc = v.length();
    u.normalize(); v.normalize();
    const turn = Math.acos(THREE.MathUtils.clamp(u.dot(v), -1, 1));
    if (turn < Math.PI / 180) { out.push(b); continue; }
    const pieces = piecesFor(turn, bends);
    const d = Math.min(R * Math.tan(turn / 2), la / 2, lc / 2);
    const p0 = b.clone().addScaledVector(u, -d), p1 = b.clone().addScaledVector(v, d);
    const centre = b.clone().add(v.clone().sub(u).normalize().multiplyScalar(d / Math.tan(turn / 2) / Math.cos(turn / 2)));
    const e0 = p0.clone().sub(centre), e1 = p1.clone().sub(centre);
    for (let k = 0; k <= pieces; k++) {
      const t = k / pieces;
      out.push(centre.clone().add(e0.clone().multiplyScalar(Math.sin((1 - t) * turn) / Math.sin(turn))).add(e1.clone().multiplyScalar(Math.sin(t * turn) / Math.sin(turn))));
    }
  }
  out.push(path.at(-1));
  return out;
}

// ---------- The layout ----------

const GAP = 5;           // the recipe (agreed): "just" in a tube frame is about 5 mm, edge to edge
const GRIP = 120;        // the recipe: a grip sleeve is 120 mm long, from the tube's end
const CASTER = 127;      // the shared caster's default (shared lists)

// Where everything sits, in mm, from the sizes alone. Used by the build and by the range test.
function plan(s, { aluminum = false } = {}) {
  const H = s.height, W = s.width, R = s["wheel diameter"] / 2, tw = s["tire width"], t = s.tube, npw = s["nose plate width"], npd = s["nose plate depth"];
  const hz = aluminum ? t / 2 : (t / 2) * HEX;   // half the rail, front to back (a channel is square; a 6-sided tube has its corners at the sides)
  const plateT = t / 5;                            // the recipe: a solid panel is a fifth of the tube
  const barT = t / 5;                              // the recipe: a flat bar is as wide as the tube, a fifth as thick
  const depth = npd + 2 * hz + GAP + 2 * R;        // the spec: depth is the nose plate depth, a rail and a wheel
  const front = depth / 2, railFront = front - npd, zr = railFront - hz, railBack = zr - hz;
  const axle = railBack - GAP - R, wheelBack = axle - R;   // the layout: the wheels' fronts just behind the rails' back
  const railOuter = Math.min(npw / 2, W / 2 - tw - GAP);   // the layout: at the plate's edges, or just inside the wheels
  const rx = railOuter - t / 2, wx = W / 2 - tw / 2;
  const gripR = 1.2 * (t / 2);                     // the recipe: a grip is a fifth thicker than its tube
  const yb = s["bend height"], bow = s["strap bow"];
  const handleBack = wheelBack + t;                // the layout: every handle ends a tube short of the wheels' backs. guess 5: to its outside
  // The caster bar (the convertible). The layout: its cross tube against the back of the rails just below the bend, its arms outside
  // the rails, the casters' plates just clear of them. "Just below the bend": the cross tube's top edge 5 mm under the bend height.
  const pivotY = yb - GAP - t / 2, pivotZ = railBack - (t / 2) * HEX;   // the 6-sided cross tube has its flats front and back, so it touches there
  // The spec: each caster's top plate is no wider than its fork (two flat bars either side of a wheel a quarter of its diameter wide).
  const plateHalf = CASTER / 8 + 1 + barT;         // guess 17a: the plate exactly as wide as the fork, the fork's bars 1 mm off the wheel
  const armX = railOuter + GAP + plateHalf;        // the plates just clear of the rails: 5 mm from the rail's outer side to the plate's edge
  const casterTall = 1.3 * CASTER;                 // the shared lists and recipe: ground to the caster's top plate
  // The spec: lying back, the arms are as long as it takes the casters to meet the ground where the main wheels do: the wheel diameter
  // and the gap, less half a tube (to the cross tube's middle) and the caster's height. The top plate sits on the arm's end.
  const arm = pivotZ - wheelBack - casterTall;
  return { H, W, R, tw, t, npw, npd, hz, plateT, barT, depth, front, railFront, zr, railBack, axle, wheelBack, railOuter, rx, wx, gripR, yb, bow, handleBack, pivotY, pivotZ, armX, casterTall, arm, plateHalf };
}

// ---------- Build ----------

function buildModel(spec, { variant, state, damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, step = 0, skip = [] }) {
  const detail = damage ? {} : detailAt(ladder, step, skip);   // a damaged build keeps the model as built
  const facts = spec.facts;
  const r = resolve(facts, variant, given, { picks: chosen, switches: flipped }), s = r.sizes, material = r.material;
  state ??= r.states[0];
  const named = [];
  const cls = spec.classes[variant]?.class ?? "medium";
  const o = { ...options, ...r.picks };   // picks the variant sets or the browser sends; the rest default to the first option
  const handle = o.handle, aluminum = /aluminum/.test(o.frame), pneumatic = /pneumatic/.test(o.tire);
  const guards = r.switches.includes("wheel guards") && (flipped["wheel guards"] ?? options["wheel guards"]) === true;   // a switch starts off
  const strapCount = { three: 3, four: 4 }[o["cross straps"]] ?? 3;
  const classSides = spec.shared.classTable[cls].sides;
  const builtSides = classSides[0];   // guess 11: the class's lowest count (12, the recipe's too; 16 on the large appliance truck)
  const sides = detail.wheelSides === "top" ? classSides.at(-1) : builtSides;
  const q = plan(s, { aluminum });
  const { H, R, tw, t, npw, hz, plateT, barT, front, zr, railBack, axle, wheelBack, rx, wx, gripR, yb, bow, handleBack } = q;
  const at = (x, y, z) => V(mm(x), mm(y), mm(z));
  const tubeShape = (scale = 1) => hex(mm((t / 2) * scale));
  const paths = [];   // the frame's tube paths, for outline editing (map part 6): [id, mesh, path]
  const framed = (name, path) => { paths.push([name, name, path]); return path; };
  const bendR = mm(2 * t);
  const bends = (path) => rounded(path, bendR, detail.bends);
  const railTube = (path, rect) => sweep(bends(path), aluminum ? channel(mm(t / 2), mm(5)) : tubeShape(), X, rect, { round: !aluminum });   // guess 8
  const tube = (path, rect, side = X, r0 = t / 2) => sweep(path, hex(mm(r0)), side, rect, { round: true });
  const parts = [];   // [name, geometry]
  const add = (name, g) => parts.push([name, g]);
  const markers = [];   // [name, where, on]: pieces moved into the texture, and printed fixed details
  const bent = damage === "bent";
  const yk = H / 3;     // the spec: bent kinks the rail on the hero side about a third of the way up

  // The nose plate. guess 3: the last 25 mm of its top slope down to a 1 mm front edge (the layout's one bevel).
  add("nose plate", prism([[railBack, 0], [front, 0], [front, 1], [front - 25, plateT], [railBack, plateT]].map(([z, y]) => [mm(z), mm(y)]), mm(-npw / 2), mm(npw / 2), T.noseRest, T.noseTop));

  // The rails and the handle. The layout: straight up to the bend height, then bending back to the handle, which ends a tube short of
  // the wheels' backs. guess 5: one bend, then a straight run to the handle's end; the height is to the top of the handle or its grips.
  const lower = (x) => [at(x, plateT, zr), ...(bent && x > 0 ? [at(x, yk, zr)] : [])];   // bent: a ring where the kink goes
  const cornerY = (yE, zE) => { let yC = yb; for (let i = 0; i < 6; i++) yC = yb + 2 * t * Math.tan(Math.atan2(zr - zE, yE - yC) / 2); return yC; };
  const handleParts = (yE, zE) => {
    const yC = cornerY(yE, zE), list = [], gripsAt = [];
    const C = (x) => at(x, yC, zr), E = (x) => at(x, yE, zE);
    const slopeDir = E(0).clone().sub(C(0)).normalize();
    if (handle === "continuous loop") {   // guess 16: one tube up each side and across at the handle's end
      list.push(["rail", [...lower(-rx), C(-rx), E(-rx), E(rx), C(rx), ...lower(rx).reverse()], "rail", T.railL]);
      for (const x of [-rx, rx]) gripsAt.push([E(x).clone().addScaledVector(slopeDir, -mm(2 * t + GRIP)), E(x).clone().addScaledVector(slopeDir, -mm(2 * t)), X]);   // over each side, below the top bend
    } else if (handle === "p-handle") {   // guess 15: the rails end halfway up their slope, in a bar across; the loop goes on up the slope to the top
      const mid = (x) => C(x).clone().lerp(E(x), 0.5), lx = rx / 2;
      for (const [name, x, rect] of [["rail left", -rx, T.railL], ["rail right", rx, T.railR]]) list.push([name, [...lower(x), C(x), mid(x)], "rail", rect]);
      list.push(["handle bar", [mid(-rx - t / 2), mid(rx + t / 2)], "tube", T.railR, Y]);
      list.push(["handle loop", [mid(-lx), E(-lx), E(lx), mid(lx)], "rail", T.railR]);
      gripsAt.push([E(-lx).clone().addScaledVector(X, mm(2 * t)), E(lx).clone().addScaledVector(X, -mm(2 * t)), Y]);   // over the loop's top
    } else {   // dual handles: each rail ends in its own grip
      for (const [name, x, rect] of [["rail left", -rx, T.railL], ["rail right", rx, T.railR]]) {
        list.push([name, [...lower(x), C(x), E(x)], "rail", rect]);
        gripsAt.push([E(x).clone().addScaledVector(slopeDir, -mm(GRIP)), E(x), X]);
      }
    }
    const geos = list.map(([name, path, kind, rect, side]) => [name, kind === "rail" ? railTube(path, rect) : tube(path, rect, side), path]);
    if (r.loose.includes("handle grip")) gripsAt.forEach(([a, b, side], i) => geos.push([`grip ${i ? "right" : "left"}`, sweep([a, b], hex(mm(gripR)), side, T.grip, { round: true }), null]));
    return { geos, yC };
  };
  // guess 6: the handle's end is moved until its top is at the height and its back a tube short of the wheels' backs
  let yE = H - gripR, zE = handleBack + gripR, built;
  for (let i = 0; i < 8; i++) {
    built = handleParts(yE, zE);
    let top = -Infinity, back = Infinity;
    for (const [, g] of built.geos) { const p = g.attributes.position; for (let k = 0; k < p.count; k++) { top = Math.max(top, p.getY(k) * 1000); back = Math.min(back, p.getZ(k) * 1000); } }
    yE += H - top; zE += handleBack - back;
  }
  built = handleParts(yE, zE);
  for (const [name, g, path] of built.geos) { add(name, g); if (path) framed(name, path.filter((_, i) => !(bent && path[i].y === mm(yk)))); }

  // Cross straps, by the pick. The layout: spread evenly from just above the nose plate to just below the bend, each bowing back at
  // its middle by the strap bow. "Just" (the recipe): 5 mm edge to edge, from the plate's top to the bottom strap's bottom edge, and
  // from the top strap's top edge to the bend height. The convertible's own layout line stops them "a tube's thickness below the caster
  // bar's cross tube, edge to edge": a tube's gap from the cross tube's underside to the top strap's top edge.
  const bowAt = (k) => bow * (1 - k * k);
  const across = { 3: [-1, 0, 1], 5: [-1, -0.5, 0, 0.5, 1], 7: [-1, -0.5, -0.25, 0, 0.25, 0.5, 1] };
  const strapTop = r.fixed.includes("caster bar") ? q.pivotY - t / 2 - t - t / 2 : yb - GAP - t / 2, strapLow = plateT + GAP + t / 2;
  const strapY = Array.from({ length: strapCount }, (_, i) => strapLow + ((strapTop - strapLow) * i) / (strapCount - 1));
  const zs = railBack - barT / 2;
  if (r.fixed.includes("cross straps")) strapY.forEach((y, i) => {
    const line = (ks) => ks.map((k) => at(k * rx, y, zs - bowAt(k)));
    framed(`cross strap ${i + 1}`, line(across[5]));   // the outline points keep the quarter and middle points
    add(`cross strap ${i + 1}`, sweep(line(across[detail.bowRings ?? 5]), bar(mm(t), mm(barT)), Y, i === strapCount - 1 ? T.strapTop : T.strap));
  });
  // The maker's label, a decal on the front of the top cross strap: printed, so it leaves a marker
  if (r.fixed.includes("maker's label") && r.fixed.includes("cross straps")) markers.push(["maker's label", at(0, strapY.at(-1), zs - bow + barT / 2), `cross strap ${strapCount}`]);

  // Axle and brackets. guess 10: a 16 mm rod; each bracket a flat bar plate from the rail's foot back round the axle.
  const flatDrop = damage === "deflated" ? 20 : 0;   // the shared lists: a deflated tire's rim drops about 20 mm
  const axlePath = [at(-wx, R, axle), at(-rx, R, axle), at(rx, R, axle), at(wx, R - flatDrop, axle)];
  framed("axle", [axlePath[0], axlePath[3]]);
  add("axle", tube(axlePath, T.axle, Y, 8));
  for (const [name, x] of [["bracket left", -rx], ["bracket right", rx]]) {
    const outline = [[zr, plateT], [zr, R + 40], [axle - 15, R + 15], [axle - 15, R - 15]].map(([z, y]) => [mm(z), mm(y)]);
    add(name, prism(outline, mm(x - barT / 2), mm(x + barT / 2), T.axle));
  }

  // The wheels: the shared wheel, its hub 0.4 of its diameter (shared lists, recipe). The recipe's tire section: a pneumatic tire rounds
  // each shoulder over 0.35 of its width, leaving a flat tread band 0.3 wide between; a solid tire takes one bevel of a tenth of its
  // width. guess 12: the side walls; a pneumatic one narrows to 0.64 of its width at the hub, a solid one's are straight. Rule 5 steps
  // the shoulders.
  const hr = 0.4 * R;
  const level = THREE.MathUtils.clamp((pneumatic ? 2 : 1) + (detail.shoulder ?? 0), 0, pneumatic ? 4 : 1);   // rule 5's stages: 0 hard, 1 bevel, 2, 3, 4 pieces
  const pieces = level;
  const rs = pneumatic ? 0.35 * tw : 0.1 * tw, h = tw / 2, inner = pneumatic ? 0.32 * tw : h;
  const shoulder = (sx) => {   // from the side wall to the tread, on the −x side (sx = -1) or +x side (sx = 1)
    if (!pieces) return [[R, sx * h]];
    return Array.from({ length: pieces + 1 }, (_, i) => { const a = (Math.PI / 2) * (i / pieces); return [R - rs + rs * Math.sin(a), sx * (h - rs + rs * Math.cos(a))]; });
  };
  const tireProfile = [[hr, -inner], ...shoulder(-1), ...shoulder(1).reverse(), [hr, inner]];
  // step guess: with more sides, the hub's print shrinks to fit inside the one as built, so the wheel uses no new texels
  const hubUV = { polar: [T.hub[0], T.hub[1], T.hub[2] * (sides > builtSides ? Math.cos(Math.PI / builtSides) : 1)] };
  const face = inner / tw;   // where the hub's face starts
  const m2 = (p) => p.map(([a, b]) => [mm(a), mm(b)]);
  for (const [name, sx] of [["left", -1], ["right", 1]]) {
    const c = at(sx * wx, R, axle);
    const tire = spunX(m2(tireProfile), sides, { rect: T.tire }, c);
    const hub = merge([
      spunX(m2([[0, -(face + 0.1) * tw], [0.35 * hr, -(face + 0.1) * tw], [hr, -face * tw]]), sides, hubUV, c),
      spunX(m2([[hr, face * tw], [0.35 * hr, (face + 0.1) * tw], [0, (face + 0.1) * tw]]), sides, hubUV, c),
    ]);
    if (!pneumatic) { hub.translate(-c.x, 0, 0); hub.scale(0.82, 1, 1); hub.translate(c.x, 0, 0); }   // a solid tire's hub stays inside its width
    const valveAt = at(sx * (wx + 0.36 * tw), R + 1.3 * hr, axle);
    const valve = null;   // the recipe: a pneumatic tire has a printed valve, so it is never a piece, at any step
    if (pneumatic) markers.push([`valve ${name}`, valveAt, `tire ${name}`]);   // printed over its wheel
    if (damage === "deflated" && sx === 1 && pneumatic) {   // the shared lists: the rim drops, the bottom goes flat and about 60% wider; it stays upright. The spec: the tire on the hero side (+X)
      hub.translate(0, mm(-flatDrop), 0); valve?.translate(0, mm(-flatDrop), 0);
      const p = tire.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) * 1000, low = THREE.MathUtils.clamp((R - y) / R, 0, 1);
        let ny = y - flatDrop;
        if (ny < 0.2 * R && y < R) ny = Math.max(0, ny * 0.25);
        p.setY(i, mm(ny)); p.setX(i, c.x + (p.getX(i) - c.x) * (1 + 0.6 * low * low));
      }
      tire.computeVertexNormals();
    }
    add(`tire ${name}`, tire); add(`hub ${name}`, hub);
    if (valve) add(`valve ${name}`, valve);
  }

  // Wheel guards (a switch, off unless switched). The switch's phrase: a curved strip over each wheel from the rail, from 10 degrees
  // ahead of the wheel's top round to 45 degrees behind it. guess 13: a flat bar strip from the rail to the wheel's outer face, 13 mm
  // clear of the tire, on a short stay.
  if (guards) for (const [name, sx] of [["left", -1], ["right", 1]]) {
    const inner = rx, outer = q.W / 2, w = outer - inner, cx = (sx * (outer + inner)) / 2, rr = R + 13;
    const arc = (detail.bowRings === 3 ? [-10, 17.5, 45] : [-10, 3.75, 17.5, 31.25, 45]).map((d) => { const a = THREE.MathUtils.degToRad(d); return at(cx, R + rr * Math.cos(a), axle - rr * Math.sin(a)); });
    const stay = [at(sx * rx, R + rr, zr), arc[0].clone().setX(mm(sx * (rx + 10)))];
    add(`guard ${name}`, merge([sweep(arc, bar(mm(w), mm(barT)), X, T.guard), sweep(stay, bar(mm(t), mm(barT)), X, T.guard)]));
  }

  // The caster bar and casters (the convertible). The parts: a cross tube with an arm fixed to each end, turning in lugs on the back of
  // the rails; a swiveling shared caster on the end of each arm, in line with it. The layout: the cross tube against the back of the
  // rails just below the bend, its arms outside the rails, the casters' plates just clear of them; upright, the arms hang down beside
  // the rails; lying back, swung out by the caster bar swing so the arms stand straight off the rails, long enough that the casters
  // hold the rails level. The plan places the cross tube and the arms by the recipe's "just" (5 mm).
  const lying = /lying/.test(state);
  const swing = lying ? s["caster bar swing"] ?? 90 : 0;   // degrees: 0 hanging down beside the rails, 90 straight off their back
  const casterInfo = {};
  if (r.fixed.includes("caster bar")) {
    const a = THREE.MathUtils.degToRad(swing), dir = [-Math.cos(a), -Math.sin(a)];   // [y, z] along the arm, from the cross tube's middle
    const { pivotY, pivotZ, arm, armX } = q, end = [pivotY + dir[0] * arm, pivotZ + dir[1] * arm];
    Object.assign(casterInfo, { arm, swing, pivot: [pivotY, pivotZ] });
    // The lugs: a flat bar on the back of each rail, round the cross tube (the recipe: a bracket is a small flat bar). guess 18a: as
    // wide as two tubes, from the rail's back to 3 mm past the cross tube's.
    const lugBack = pivotZ - t / 2 - 3;
    const barParts = [-rx, rx].map((x) => slab(mm(barT), mm(2 * t), mm(railBack + 2 - lugBack), at(x, pivotY, (railBack + 2 + lugBack) / 2), T.bar));
    const cross = [at(-armX, pivotY, pivotZ), at(armX, pivotY, pivotZ)];
    framed("caster bar cross tube", cross);
    barParts.push(tube(cross, T.bar, Y));
    add("caster bar", merge(barParts));
    for (const [name, x] of [["left", -armX], ["right", armX]]) {   // each arm stops at the cross tube's middle (the recipe's join)
      const path = [at(x, pivotY, pivotZ), at(x, end[0], end[1])];
      framed(`caster bar arm ${name}`, path);
      add(`caster bar arm ${name}`, tube(path, T.bar, X));
    }
    if (r.loose.includes("caster")) for (const [name, x] of [["left", -armX], ["right", armX]]) {
      // Built pointing down from its top plate, then turned with the arm: the recipe's caster, a quarter of its diameter wide,
      // 1.3 diameters from the ground to the top plate, a swiveling wheel trailing a quarter of its diameter behind its stem. The spec:
      // the plate no wider than its fork; the stem on the arm's line ("in line with it"); on a still model it faces as if last pushed nose
      // plate first, its wheel trailing toward the handle, and keeps that turn when folded (on its arm, its wheel behind the stem).
      // guess 17a: plate and fork 5 mm, a 4 mm bevel on the wheel; the plate as wide as the fork, running from the stem over the fork's bars.
      const wr = CASTER / 2, half = CASTER / 8, tall = q.casterTall, b = level === 0 ? 0 : 4, trail = CASTER / 4;
      const prof = b ? [[0, -half], [wr - b, -half], [wr, -half + b], [wr, half - b], [wr - b, half], [0, half]] : [[0, -half], [wr, -half], [wr, half], [0, half]];
      // the faces print the hub's disc (polar, shrunk with more sides like the main wheels'), the tread the tire strip, so a step up
      // uses no new texels
      const c0 = at(0, -tall + wr, -trail), n = prof.length;
      const wheel = merge([spunX(m2(prof.slice(0, 2)), sides, hubUV, c0), spunX(m2(prof.slice(1, n - 1)), sides, { rect: T.casterTire }, c0), spunX(m2(prof.slice(n - 2)), sides, hubUV, c0)]);
      const forkH = tall - wr + 15 - 5;
      const fork = merge([
        slab(mm(2 * q.plateHalf), mm(5), mm(trail + t), at(0, -2.5, (t / 2 - trail - t / 2) / 2), T.casterMetal),
        ...[-1, 1].map((k) => slab(mm(barT), mm(forkH), mm(t), at(k * (half + 1 + barT / 2), -5 - forkH / 2, -trail), T.casterMetal)),
      ]);
      const place = (g) => { g.rotateX(a); g.translate(mm(x), mm(end[0]), mm(end[1])); return g; };
      add(`caster ${name}`, place(wheel)); add(`caster fork ${name}`, place(fork));
    }
  }

  // The appliance strap. The spec: a belt 50 mm wide and 3 thick straight across the front of the rails at half the height, its
  // ratchet a box on the belt's front, 90 mm along the belt, 60 across it and 30 out from it, just right of the middle as seen from the
  // front (+X: the front is +Z). "Just" (the recipe): its left edge 5 mm right of the middle.
  if (r.fixed.includes("strap")) {
    const y = 0.5 * H, z = zr + hz + 1.5, w = rx + t / 2, ratchetAt = at(GAP + 45, y, z + 1.5 + 15);
    add("strap", sweep([at(-w, y, z), at(w, y, z)], bar(mm(50), mm(3)), Y, T.belt));
    // step guess: the ratchet, a 90 mm box on a 1.5 m truck, counts as a small part for rule 1
    if (detail.smallParts === false) markers.push(["ratchet", ratchetAt, "strap"]);
    else add("ratchet", slab(mm(90), mm(60), mm(30), ratchetAt, T.ratchet));
  }
  // Stair glides. The spec: a belt 40 mm wide and 3 thick down the back of each rail from a quarter to two thirds of the height, held
  // 20 mm off the rail on a 40 mm block at each end. guess 21: each block 40 mm along the rail and as wide as the belt, 20 deep, and
  // the belt's ends at the blocks' middles.
  if (r.fixed.includes("stair glides")) for (const [name, x] of [["left", -rx], ["right", rx]]) {
    const z = railBack - 20 - 1.5, y0 = 0.25 * H, y1 = (2 / 3) * H;
    add(`stair glide ${name}`, merge([sweep([at(x, y0, z), at(x, y1, z)], bar(mm(40), mm(3)), X, T.belt), ...[y0, y1].map((y) => slab(mm(40), mm(40), mm(20), at(x, y, railBack - 10), T.belt))]));
  }

  // Bent (the spec): one sharp kink in the rail on the hero side (+X) about a third of the way up; the shared lists: about 30°, where it
  // shows from the hero angle. guess 23: it kinks outward, seen face-on from the front; what is welded to that rail follows it,
  // fading to nothing at the middle.
  if (bent) for (const [name, g] of parts) {
    if (/tire|hub|valve|axle|bracket|nose/.test(name)) continue;
    const p = g.attributes.position, py = mm(yk), px = mm(rx), turn = -THREE.MathUtils.degToRad(30);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), w = THREE.MathUtils.clamp(x / px, 0, 1) ** 2;
      if (y <= py || w === 0) continue;
      const ang = turn * w, dx = x - px, dy = y - py;
      p.setX(i, px + dx * Math.cos(ang) - dy * Math.sin(ang)); p.setY(i, py + dx * Math.sin(ang) + dy * Math.cos(ang));
    }
    g.computeVertexNormals();
  }

  // Lying back: the truck turns back a quarter turn about x, so the rails lie level on the wheels and casters, the nose plate standing
  // at the front (+Z). Then centred again.
  const pose = new THREE.Matrix4();
  if (lying) {
    pose.makeRotationX(-Math.PI / 2);
    for (const [, g] of parts) g.applyMatrix4(pose);
    const all = new THREE.Box3();
    for (const [, g] of parts) { g.computeBoundingBox(); all.union(g.boundingBox); }
    const c = all.getCenter(new THREE.Vector3()), shift = new THREE.Matrix4().makeTranslation(-c.x, -all.min.y, -c.z);
    for (const [, g] of parts) g.applyMatrix4(shift);
    pose.premultiply(shift);
  } else {   // upright: centre front to back (the pivot rule: the middle of the base)
    const all = new THREE.Box3();
    for (const [, g] of parts) { g.computeBoundingBox(); all.union(g.boundingBox); }
    const c = all.getCenter(new THREE.Vector3()), shift = new THREE.Matrix4().makeTranslation(-c.x, 0, -c.z);
    for (const [, g] of parts) g.applyMatrix4(shift);
    pose.premultiply(shift);
  }

  const texSize = spec.shared.classTable[cls].texture;
  const tint = tintsOf(facts, variant, r.picks);
  const { texture, canvas } = canvasTexture(texSize, (ctx, size) => paint(ctx, size, { aluminum, frame: tint.frame, hubs: tint["wheel hubs"], grips: tint["handle grips"] }));
  const mat = new THREE.MeshStandardMaterial({ name: [].concat(material).join(", "), map: texture, roughness: 0.55, metalness: 0.2 });   // guess 25
  const group = new THREE.Group();
  group.name = "hand truck";
  // The frame's bends and ends, posed like the parts (lying back turns them too).
  if (!damage) group.userData.points = paths.flatMap(([id, mesh, path]) => pathPoints(id, mesh, path.map((v) => v.clone().applyMatrix4(pose))));
  for (const [name, g] of parts) { g.computeBoundingBox(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = name; group.add(m); }
  for (const [name, where, on] of markers) group.add(marker(name, where.clone().applyMatrix4(pose).toArray(), on));   // `on` is a mesh name until nameParts
  const mid = (T.noseTop[0] + T.noseTop[2]) / 2;
  return { group, canvas, texSize, named, material, sizes: s, state, sides, frontUV: [mid, (T.noseTop[1] + T.noseTop[3]) / 2], frontMesh: "nose plate", unpose: pose.clone().invert(), plan: q, casterInfo, handle };
}

// Each tint zone's color word: a color the browser sends in the picks by the zone's name, else the variant's own tints, else the
// object's first (the template: tints are written like picks, default first, and a variant may set its own).
const firstWord = (v) => String(v ?? "").split(/,\s*(?:or\s+)?|\s+or\s+/)[0].trim();
function tintsOf(facts, variant, picks = {}) {
  const own = (variant && facts.variants?.[variant]?.tints) || {}, out = {};
  for (const zone of new Set([...Object.keys(facts.tints || {}), ...Object.keys(own)])) out[zone] = picks[zone] || firstWord(own[zone]) || firstWord(facts.tints?.[zone]);
  return out;
}

// guess 24: the color words in placeholder shades (an unknown word is a mid gray); the label is a light patch with "PROBE" on the top
// strap's front.
const SHADE = { green: "#3e7a3c", gray: "#8b8f93", grey: "#8b8f93", black: "#1c1c1f", red: "#a8322a", blue: "#2f5d9a", yellow: "#d6b032", orange: "#d2702a", silver: "#b4b8bb", white: "#e4e4e0" };
function paint(ctx, n, { aluminum, frame, hubs, grips }) {
  const shade = SHADE;
  const frameColor = aluminum ? "#b4b8bb" : shade[frame] ?? "#888888";   // the spec: the frame tint is for painted steel only
  const R = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  R([0, 0, 1, 1], "#777");
  for (const r of [T.railL, T.railR, T.strap, T.strapTop, T.noseTop, T.noseRest, T.guard, T.bar]) R(r, frameColor);
  R(T.spare, "#c4c6c8");                                   // bare metal, kept for broken edges
  R(T.tire, "#232326");
  R([T.tire[0], 0.296, T.tire[2], 0.304], "#101012");       // a groove round the tread
  const [cu, cv, cr] = T.hub;
  R([cu - cr - 0.004, cv - cr - 0.004, cu + cr + 0.004, cv + cr + 0.004], shade[hubs] ?? "#888888");
  ctx.fillStyle = "#55585c"; ctx.beginPath(); ctx.arc(cu * n, cv * n, cr * 0.3 * n, 0, 7); ctx.fill();
  R(T.grip, shade[grips] ?? "#888888"); R(T.axle, "#6f7377"); R(T.belt, "#4c4a3c"); R(T.ratchet, "#b9bdc0"); R(T.casterTire, "#26262a"); R(T.casterMetal, "#9a9ea2");
  // The maker's label on the top strap's front face (the third quarter round the flat bar), in the middle of its length
  const [u0, v0, u1, v1] = T.strapTop, fv0 = v0 + (v1 - v0) * 0.5, fv1 = v0 + (v1 - v0) * 0.75;
  R([u0 + (u1 - u0) * 0.38, fv0, u0 + (u1 - u0) * 0.62, fv1], "#e8e3d3");
  ctx.fillStyle = "#1c1c1f"; ctx.font = `700 ${Math.round((fv1 - fv0) * n * 0.8)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("PROBE", ((u0 + u1) / 2) * n, ((fv0 + fv1) / 2) * n);   // this face's v runs down the strap, so the text isn't flipped back
  R([T.noseTop[0], T.noseTop[3] - 0.012, T.noseTop[2], T.noseTop[3]], "#9a9ea2");   // a scuffed bare edge along the nose plate's front
}

// ---------- Measuring ----------

// Measures the sizes the spec names, from the mesh. A truck lying back is turned upright first.
export function measure(model) {
  const { group, sides, unpose, plan: q } = model;
  const P = points(group).map((p) => { const v = new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(unpose); return { x: v.x * 1000, y: v.y * 1000, z: v.z * 1000, part: p.part }; });
  const of = (re) => P.filter((p) => re.test(p.part));
  const span = (list, k) => Math.max(...list.map((p) => p[k])) - Math.min(...list.map((p) => p[k]));
  const max = (list, k) => Math.max(...list.map((p) => p[k])), min = (list, k) => Math.min(...list.map((p) => p[k]));
  const out = {};
  out.height = { value: max(P, "y"), part: "ground to the top of the handle" };
  out.width = { value: span(P, "x"), part: "across the wheels" };
  const tires = of(/^tire/), rails = of(/^rail/).filter((p) => p.y < 30);
  out["depth, worked out"] = { value: 0, part: `${span(P, "z").toFixed(1)} mm, the nose plate's front to the wheels' backs` };
  const plate = of(/^nose plate$/);
  out["nose plate width"] = { value: span(plate, "x") };
  const railFront = max(rails, "z");
  out["nose plate depth"] = { value: max(plate, "z") - railFront, part: "the plate's front edge to the rails' front" };
  const tire = of(/^tire left$/);
  const cy = (max(tire, "y") + min(tire, "y")) / 2, cz = (max(tire, "z") + min(tire, "z")) / 2;
  const rmax = Math.max(...tire.map((p) => Math.hypot(p.y - cy, p.z - cz)));
  out["wheel diameter"] = { corners: 2 * rmax, flats: 2 * rmax * Math.cos(Math.PI / sides) };
  out["tire width"] = { value: span(tire, "x") };
  const foot = rails.filter((p) => p.x < 0);
  out.tube = { value: span(foot, "x"), part: "left rail's foot, side to side" };
  // Where the left rail starts to bend: its front face's last ring and its back face's are mitred either side of the curve's start
  const left = of(/^rail/).filter((p) => p.x < 0 && p.y > 30), fz = max(foot, "z"), bz = min(foot, "z");
  const frontTop = max(left.filter((p) => p.z > fz - 0.05), "y"), backTop = max(left.filter((p) => Math.abs(p.z - bz) < 0.05 && p.y <= frontTop), "y");   // below the front's: further round the curve the front face passes that line
  out["bend height"] = { value: (frontTop + backTop) / 2, part: "where the left rail starts to bend back" };
  const strap = of(/^cross strap 1$/);
  if (strap.length) out["strap bow"] = { value: span(strap, "z") - q.barT, part: "the bottom cross strap's bow, its middle line" };
  out["rails, outside to outside"] = { value: 0, part: `${span(rails, "x").toFixed(1)} mm; the plate ${span(plate, "x").toFixed(1)}` };
  out["wheels behind the rails"] = { value: 0, part: `the wheels' fronts ${(min(rails, "z") - max(tires, "z")).toFixed(1)} mm behind the rails' back` };
  const handleBits = of(/^(rail|grip|handle)/).filter((p) => p.y > q.yb);
  out["handle short of the wheels' backs"] = { value: 0, part: `${(min(handleBits, "z") - min(tires, "z")).toFixed(1)} mm` };
  if (model.casterInfo.arm != null) {
    const armPts = of(/^caster bar arm left$/), [py, pz] = model.casterInfo.pivot;
    const wy = armPts.reduce((a, p) => a + p.y, 0) / armPts.length, wz = armPts.reduce((a, p) => a + p.z, 0) / armPts.length;   // the arm's middle
    const angle = THREE.MathUtils.radToDeg(Math.atan2(-(wz - pz), -(wy - py)));
    if (/lying/.test(model.state)) out["caster bar swing"] = { value: angle, part: "degrees, from hanging down beside the rails" };
    else out["caster bar, folded"] = { value: 0, part: `${angle.toFixed(1)} degrees` };
    out["caster bar arm"] = { value: 0, part: `${model.casterInfo.arm.toFixed(1)} mm from the cross tube's middle to the caster's top plate` };
    // Folded: the gap from each caster's plate and fork to its rail's outer side (negative: into it), where the two overlap up and down
    // and front to back (the rail is straight below the bend, so its foot gives its sides); and how far the caster stands past the
    // wheels' outer face (negative: inside it)
    if (!/lying/.test(model.state)) {
      const clear = [];
      for (const [side, sx] of [["left", -1], ["right", 1]]) {
        const fork = of(new RegExp(`^caster fork ${side}$`)), rail = of(/^rail/).filter((p) => sx * p.x > 0 && p.y < 30);
        const meet = max(fork, "y") < q.yb && max(fork, "z") > min(rail, "z") && min(fork, "z") < max(rail, "z");
        clear.push(meet ? (sx < 0 ? min(rail, "x") - max(fork, "x") : min(fork, "x") - max(rail, "x")) : Infinity);
      }
      out["caster plate to the rail, folded"] = { value: 0, part: `${Math.min(...clear).toFixed(1)} mm` };
      const casters = of(/^caster (fork )?(left|right)$/);
      out["caster past the wheels, folded"] = { value: 0, part: `${Math.max(max(casters, "x") - max(tires, "x"), min(tires, "x") - min(casters, "x")).toFixed(1)} mm` };
    }
  }
  const ratchet = of(/^ratchet$/);
  if (ratchet.length) out["ratchet, worked out"] = { value: 0, part: `${span(ratchet, "x").toFixed(1)} × ${span(ratchet, "y").toFixed(1)} × ${span(ratchet, "z").toFixed(1)} mm (long × wide × deep)` };
  const glide = of(/^stair glide left$/);
  if (glide.length) out["stair glide off the rail"] = { value: 0, part: `${(min(rails, "z") - min(glide, "z") - 3).toFixed(1)} mm, the belt's inner face to the rail's back` };
  if (/lying/.test(model.state)) {   // the recipe: a state that lays the object on another face checks nothing reaches past what it rests on
    const world = points(group).filter((p) => !/^(tire|hub|valve|caster)/.test(p.part)).map((p) => p.y * 1000);
    out["lying back, lowest part off the wheels"] = { value: 0, part: `${Math.min(...world).toFixed(1)} mm above the ground` };
  }
  const box = new THREE.Box3().setFromObject(group), size = box.getSize(new THREE.Vector3()).multiplyScalar(1000);
  out["outline as posed"] = { value: 0, part: `${size.x.toFixed(0)} × ${size.z.toFixed(0)} × ${size.y.toFixed(0)} mm (across × along × tall)` };
  return out;
}

// Sizes that can't fit together. Used by the range test and the range ends. A truck with a caster bar (the convertible) is checked
// too, with the same sizes on its own block.
export function fits(spec, given) {
  const problems = [];
  const check = (variant) => {
    // A size given outside a variant's own range is held at that range's end: the convertible's wheels start at 250 mm, so the
    // object's 150 mm end gives it 250.
    const first = resolve(spec.facts, variant, given), held = { ...given };
    for (const k of Object.keys(given)) {
      const own = spec.facts.variants?.[variant]?.[k];
      if (own && typeof own === "object" && own.range) { const [lo, hi] = rangeOf(spec.facts, k, first.sizes, first.defs[k]); held[k] = Math.min(Math.max(given[k], lo), hi); }
    }
    const { sizes: s, fixed, loose } = resolve(spec.facts, variant, held);
    const q = plan(s);
    if (q.rx < q.t) problems.push("the rails would touch each other");
    const rise = q.H - q.gripR - q.yb, reach = q.zr - (q.handleBack + q.gripR);
    if (Math.hypot(rise, reach) - 2 * q.t < GRIP) problems.push("no room for a grip on the handle's run after the bend");
    if (fixed.includes("caster bar") && q.arm < 0) problems.push(`lying back, the shared casters stand ${(-q.arm).toFixed(0)} mm too tall for the rails to lie level: the wheels are too small`);
    if (fixed.includes("caster bar") && loose.includes("caster") && q.armX - q.plateHalf < q.railOuter) problems.push("folded, each caster's top plate reaches into its rail: the plate is wider than the room beside the rail");
    // The spec's Open line: with the narrowest tires a folded caster may stand a few mm past the wheels' outer face. Measured, not failed.
  };
  check(null);
  for (const [v, block] of Object.entries(spec.facts.variants || {})) if ((block["fixed details"] || []).some((p) => p.startsWith("caster bar"))) check(v);
  return [...new Set(problems)];
}

// Named parts, by the layout's lines and the part phrases; repeats numbered from the front left.
const PART_OF = (n) => {
  let m;
  if ((m = /^rail (left|right)$/.exec(n))) return ["rail", m[1]];
  if (n === "rail") return "rails";   // the continuous loop: one tube for both rails and the handle
  if ((m = /^grip (left|right)$/.exec(n))) return ["handle grip", m[1]];
  if ((m = /^cross strap (\d+)$/.exec(n))) return ["cross strap", m[1]];
  if (/^bracket /.test(n)) return "axle";   // the axle's phrase: "through a bracket behind the foot of each rail"
  if ((m = /^(?:tire|hub|valve) (left|right)$/.exec(n))) return ["wheel", m[1]];
  if ((m = /^guard (left|right)$/.exec(n))) return ["wheel guard", m[1]];   // the switch's words
  if ((m = /^caster(?: fork)? (left|right)$/.exec(n))) return ["caster", m[1]];
  if (/^caster bar arm /.test(n)) return "caster bar";   // the caster bar's phrase: a cross tube with an arm fixed to each end
  if (n === "handle bar" || n === "handle loop") return "handle";   // the p-handle: one layout line, "handle"
  if (n === "ratchet") return "strap";
  if ((m = /^stair glide (left|right)$/.exec(n))) return ["stair glide", m[1]];
  return n;
};

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  // A marker prints over a part: it was given the mesh's name, and takes that mesh's spec name now (like "wheel 2")
  model.group.traverse((o) => { if (o.userData.marker) o.userData.on = model.group.getObjectByName(o.userData.on)?.userData.part ?? o.userData.on; });
  return model;
}
