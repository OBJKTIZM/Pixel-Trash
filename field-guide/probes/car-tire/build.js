// Probe: car tire, first round and the quick checks on drafts 0.3 and 0.4. Builds every variant, both damages and every pick from spec.json, and measures them back.
// Built only from the spec, the shared lists, the builder notes, the map (parts 5 and 6), the spun profile recipe page and the
// template. Each "guess N" is explained in the report. A variant's differences are read from resolve(): its sizes, picks and
// `without`. Never from its name.
import { THREE, mm, resolve, spin, finish, points, canvasTexture, nameParts, point, curveAt, curveMiddle, detailAt, smoother, marker } from "../tools/probe.js";

export const damages = ["torn", "burned"];
export const showcase = ["passenger", "suv and pickup", "light truck", "space saver", "bias ply"];

// The spec's exception: 24 sides. The medium class gives 12 to 16 (shared lists).
export const AS_BUILT_SIDES = 24;

// Triangle steps, in the builder notes' order. All 12 outside rings are named in the spec's Shape prose, so rule 2 drops none
// and rule 5 has no rounded edge to take apart (the shoulders are named rings). Rule 1: nothing small is modeled (tread and
// lettering are in the normal map already). Rule 4: the inner liner, seen through the hole, drops to its fewest rings.
// Rule 6: the sides go down to the medium class's lowest count, 12.
// Going up: the sides are already over the class's top (16), so only smoother curves are left.
export const ladder = {
  down: [
    { rule: 4, what: "the inner liner drops its bulge and shoulder rings: from each toe straight to the tread's inside", set: { innerFew: true } },
    // step guess: 4 sides a step, so the slider has a stop at each count the question asks about
    { rule: 6, what: "24 sides to 20", set: { sides: 20 } },
    { rule: 6, what: "20 sides to 16, the medium class's top", set: { sides: 16 } },
    { rule: 6, what: "16 sides to 12, the medium class's lowest", set: { sides: 12 } },
  ],
  up: [
    { rule: 2, what: "each shoulder gets a ring each side of its middle", set: { smoothShoulders: true } },
    { rule: 2, what: "each sidewall's curve gets a ring each side of its middle", set: { smoothSidewalls: true } },
  ],
};

// Texture layout, in UV. The recipe's step 6: the tread carries the main pattern, so it takes the top half; the rest shares the
// bottom half. The spec: the lower sidewall shares the upper sidewall's spot. guess 12: the spots' sizes, gaps of 20 px or more
// at 1024, and the spot for broken edges.
const UV = {
  tread: [0, 0.52, 1, 0.98],
  sidewall: [0, 0.25, 1, 0.48],   // heel to tread edge, v by the radial share: 0 at the tread edge, 1 at the hole (guess 13)
  beads: [0, 0.16, 1, 0.21],
  inner: [0, 0.04, 0.68, 0.12],
  broken: [0.74, 0.02, 0.92, 0.12],
};
export const brokenSpot = UV.broken;

const BEAD_FACE = 20, WALL_SIDE = 10, WALL_TREAD = 20;   // the spec's fixed details: bead faces 20 mm; the liner 10 mm in at the sidewalls, 20 under the tread

// ---------- Sizes and rings (mm) ----------

function plan(spec, { variant, sizes = {}, given = {}, sides = AS_BUILT_SIDES }) {
  const r = resolve(spec.facts, variant, sizes, given), s = r.sizes;
  const OD = s["outer diameter"], SW = s["section width"], HD = s["hole diameter"], TW = s["tread width"], BW = s["bead width"], TD = s["tread depth"];
  // The spec and the builder notes: the hole is measured at its flats, so a rim of its size fits. Its corners sit out further,
  // by 1 / cos(180 degrees / sides). The outer diameter stays at its corners.
  const R = OD / 2, rh = HD / 2 / Math.cos(Math.PI / sides), mid = SW / 2;
  const rb = (rh + R) / 2;   // the recipe's tire section: the sidewalls bulge out halfway from the hole to the tread
  // The spec's Shape prose: the bulges sit the section width apart (lying flat, the lower one on the ground), the tread's edges the
  // tread width apart at the outer diameter, the heels the bead width apart at the hole, each toe a bead face inside its heel.
  const ring = {
    toeL: [rh, mid - BW / 2 + BEAD_FACE], heelL: [rh, mid - BW / 2], bulgeL: [rb, 0], teL: [R, mid - TW / 2],
    teU: [R, mid + TW / 2], bulgeU: [rb, SW], heelU: [rh, mid + BW / 2], toeU: [rh, mid + BW / 2 - BEAD_FACE],
  };
  // The tread pick: the variant's own, or the first option (the template: picks list their default first).
  const tread = r.picks.tread ?? String(spec.facts.picks.tread).split(/\s+or\s+/)[0].trim();
  // The template: a switch starts off. resolve() lists the object's switches unless a variant's `without` drops them, so the
  // whitewall is on only when it is asked for and the variant has it.
  const whitewall = r.switches.includes("whitewall") && given.switches?.whitewall === true;
  return { r, s, OD, SW, HD, TW, BW, TD, R, rh, rb, mid, ring, tread, whitewall };
}

// A curve ring the spec doesn't place (the recipe's Defaults): halfway along and three quarters out. On a sidewall, which runs
// across the axis, "along" is out from the hole and "out" bows away from the inside, toward the ground or the top (the Defaults).
// guess 2: the shoulders run along the axis, like a can's shoulder: halfway up from the bulge to the tread's edge, and out
// toward the outer diameter. `curveAt` lets a drag move them, stopping at about 0.8 out.
const OWN = { out: 0.75, up: 0.5 };
function sidewallCurve(lo, hi, given, sign) {   // sign -1 bows down (lower sidewall), +1 up (upper)
  const A = ([r, y]) => [sign * y, r], back = ([a, b]) => [b, sign * a];
  const c = curveAt(A(lo), A(hi), given, curveMiddle(A(lo), A(hi), OWN));
  return { at: back(c.at), curve: c.curve };
}
const shoulderCurve = (lo, hi, given) => curveAt(lo, hi, given, curveMiddle(lo, hi, OWN));

// ---------- Geometry ----------

// A spun profile over some of the sides only: `cols` lists [j0, j1] ranges of side columns (0 to sides), the same angles and
// winding as probe.js's spin, so pieces meet it exactly. `uOf(j)` maps a column to u (default j / sides).
function spinCols(profile, sides, rect, fractions, cols, uOf = (j) => j / sides) {
  const pos = [], uvs = [], idx = [];
  const [u0, v0, u1, v1] = rect;
  for (const [j0, j1] of cols) {
    const base = pos.length / 3, w = j1 - j0 + 1;
    for (let i = 0; i < profile.length; i++) for (let j = j0; j <= j1; j++) {
      const [r, y] = profile[i], a = (j / sides - 0.5) * Math.PI * 2;
      pos.push(r * Math.sin(a), y, r * Math.cos(a));
      uvs.push(u0 + (u1 - u0) * uOf(j), v0 + (v1 - v0) * fractions[i]);
    }
    for (let i = 0; i < profile.length - 1; i++) for (let k = 0; k < w - 1; k++) {
      const a = base + i * w + k, b = a + 1, c = a + w, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

// Loose quads: each [[x, y, z] x 4] with [[u, v] x 4], for the faces damage opens.
function quads(list) {
  const pos = [], uvs = [], idx = [];
  for (const [p, t] of list) {
    const b = pos.length / 3;
    p.forEach((q) => pos.push(...q)); t.forEach((q) => uvs.push(...q));
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}
const inRect = ([u0, v0, u1, v1], a, b) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b];
const at3 = ([r, y], j, sides) => { const a = (j / sides - 0.5) * Math.PI * 2; return [r * Math.sin(a), y, r * Math.cos(a)]; };   // in mm, like every piece until the build scales to metres

const lengths = (prof) => { const l = [0]; for (let i = 1; i < prof.length; i++) l.push(l[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])); return l.map((x) => x / (l.at(-1) || 1)); };

function buildModel(spec, { variant, damage = null, sizes = {}, picks = {}, switches = {}, curves = {}, step = 0, skip = [], tints = {}, sides: forceSides = null }) {
  const detail = damage ? {} : detailAt(ladder, step, skip);   // damaged models stay as built
  const cls = spec.classes[variant]?.class ?? "medium";
  const loSides = spec.shared.classTable[cls].sides[0];
  // forceSides: the probe's own comparison of 12, 16, 20 and 24 sides (the owner's question); not a spec setting
  const sides = forceSides ?? Math.max(detail.sides ?? spec.facts.exceptions?.sides ?? AS_BUILT_SIDES, loSides);
  const p = plan(spec, { variant, sizes, given: { picks, switches }, sides });
  const { r, R, rh, rb, SW, ring } = p;

  // The four curve rings: each sidewall's curve, from the heel to the bulge, and each shoulder, from the bulge to the tread's edge.
  const cL = sidewallCurve(ring.heelL, ring.bulgeL, curves["lower sidewall curve"], -1);
  const cU = sidewallCurve(ring.heelU, ring.bulgeU, curves["upper sidewall curve"], 1);
  const sL = shoulderCurve(ring.bulgeL, ring.teL, curves["lower shoulder"]);
  const sU = shoulderCurve(ring.teU, ring.bulgeU, curves["upper shoulder"]);
  // Going up, a smoother curve gets a ring each side of its middle. step guess: the added rings are kept inside the tire's
  // outline (no lower than the ground, no wider than the outer diameter), since the curve through three rings overshoots them.
  const keep = ([rr, y]) => [Math.min(Math.max(rr, rh), R), Math.min(Math.max(y, 0), SW)];
  const curve3 = (lo, c, hi, smooth) => (smooth ? smoother(lo, c.at, hi).map(keep) : [lo, c.at, hi]);
  const lowerSide = curve3(ring.heelL, cL, ring.bulgeL, detail.smoothSidewalls);
  const lowerShoulder = curve3(ring.bulgeL, sL, ring.teL, detail.smoothShoulders);
  const upperShoulder = curve3(ring.teU, sU, ring.bulgeU, detail.smoothShoulders);
  const upperSide = curve3(ring.heelU, cU, ring.bulgeU, detail.smoothSidewalls).reverse();   // walked from the bulge to the heel

  // The outside, walked so its face is on the left (the recipe's spin): down the bottom bead's face, out across the bottom, up
  // the tread, in across the top, down the top bead's face. Then the inside, one wall in, back to the start (the recipe's
  // "closes on itself into a ring", step 1). The recipe's Defaults (draft 0.3, was guess 1): the inside joins the outside at the
  // two toes, so the tire is open between them, and the inner liner shows through that opening.
  const lowerBody = [...lowerSide, ...lowerShoulder.slice(1)];         // heel to tread's lower edge
  const upperBody = [...upperShoulder, ...upperSide.slice(1)];         // tread's upper edge to heel
  const radial = (prof) => prof.map(([rr]) => 1 - (rr - rh) / (R - rh));   // guess 13: v by how far out, 0 at the tread's edge
  // The inner liner: only the rings where the outline turns (the recipe's step 2), the bulges and shoulders, offset by the
  // spec's wall: 10 mm at the sidewalls, 20 under the tread. The recipe's Defaults (was guess 3): the liner keeps the bulges
  // and shoulders, each inner shoulder where the outer one is; here at the same share of its own curve, one wall in.
  const bL = [rb, WALL_SIDE], bU = [rb, SW - WALL_SIDE], tL = [R - WALL_TREAD, ring.teL[1]], tU = [R - WALL_TREAD, ring.teU[1]];
  const isL = curveMiddle(bL, tL, sL.curve), isU = curveMiddle(tU, bU, sU.curve);
  const burned = damage === "burned";
  const inner = detail.innerFew ? [ring.toeU, tU, tL, ring.toeL] : [ring.toeU, bU, isU, tU, tL, isL, bL, ring.toeL];
  const innerFr = lengths(inner);

  const geos = [];
  const add = (name, g, smooth) => { g.userData.mesh = name; g.userData.smooth = smooth; geos.push(g); };
  const all = [[0, sides]];
  const torn = damage === "torn";
  if (!burned) {
    add("beads", spinCols([ring.toeL, ring.heelL], sides, UV.beads, [0, 1], all), "bead bottom");
    add("beads", spinCols([ring.heelU, ring.toeU], sides, UV.beads, [1, 0], all), "bead top");
    // The spec: the lower sidewall shares the upper's spot, its strip running round the other way, so its letters read the right
    // way round from below.
    add("body", spinCols(lowerBody, sides, UV.sidewall, radial(lowerBody), all, (j) => 1 - j / sides), "outside");
    add("body", spinCols(upperBody, sides, UV.sidewall, radial(upperBody), all), "outside");

    // ---- The tread band, and torn (the spec's Goes together): a strip about a quarter of the way round, starting at the front
    // and running toward +X, peeled off the casing, with the casing's cords printed where it was. The spec: the strip is about
    // one and a half tread depths thick. The spec (draft 0.4, was guess 7): it stays on at its front end, peeled from its +X end.
    const t = 1.5 * p.TD, j0 = sides / 2, j1 = sides / 2 + Math.round(sides / 4);
    const treadProf = [ring.teL, ring.teU];
    add("tread", spinCols(treadProf, sides, UV.tread, [0, 1], torn ? [[0, j0], [j1, sides]] : all), "outside");
    if (torn) {
      const under = [[R - t, ring.teL[1]], [R - t, ring.teU[1]]];
      const uQ = (j) => (j - j0) / (j1 - j0);
      add("casing", spinCols(under, sides, UV.broken, [0.2, 0.8], [[j0, j1]], uQ), "casing");
      add("casing", spinCols([ring.teL, under[0]], sides, UV.broken, [0.2, 0.05], [[j0, j1]], uQ), "ledge");
      add("casing", spinCols([under[1], ring.teU], sides, UV.broken, [0.95, 0.8], [[j0, j1]], uQ), "ledge");
      const wall = (j) => [[at3(ring.teL, j, sides), at3(under[0], j, sides), at3(under[1], j, sides), at3(ring.teU, j, sides)], [inRect(UV.broken, 0, 0), inRect(UV.broken, 0.1, 0), inRect(UV.broken, 0.1, 1), inRect(UV.broken, 0, 1)]];
      add("casing", quads([wall(j1)]), "torn end");
      add("strip", strip(p, sides, j0, j1, t), "strip");
    }

    // ---- The inner liner (the recipe's Defaults: one wall in, joining the outside at the two toes, keeping the bulges and
    // shoulders)
    add("inner liner", spinCols(inner, sides, UV.inner, innerFr, all), "inside");
  } else burnedPieces(p, sides, add);

  // Metres, then normals: smooth inside each group, hard between them (the heel, the toe)
  for (const g of geos) g.scale(0.001, 0.001, 0.001);
  finish(geos);

  // ---- Texture: color and a normal map from one height map (the recipe's step 4: tread finer than the side count goes in the
  // normal map, its grooves darkened in the color; the shared lists: molded lettering is relief in the normal map).
  const texSize = spec.shared.classTable[cls].texture;
  const tint = tintsOf(spec.facts, variant, r.picks, tints);
  const look = { p, tint, damage, texSize };
  const { color, normal } = textures(look);
  // guess 11: one rubber material for the whole tire (the steel is inside: the beads' wire and the belt are never seen whole).
  // The spec (draft 0.4): burned's remains, the bead wires and the lumps on them, take the steel's material, blackened in the
  // texture, and the belt its own see-through one.
  const mainMaterial = burned ? "steel" : "rubber";
  const mat = new THREE.MeshStandardMaterial({ map: color.texture, normalMap: normal, roughness: burned ? 0.8 : 0.88, metalness: burned ? 0.3 : 0, side: THREE.DoubleSide, name: mainMaterial });
  // Burned: the belt is wire mesh, a see-through panel, so it takes its own material on the same texture (the shared lists: glass
  // and see-through panels take their own material). One flat face, seen from both sides (the tube frame's panels).
  const meshMat = burned ? new THREE.MeshStandardMaterial({ map: color.texture, roughness: 0.75, metalness: 0.3, alphaTest: 0.5, side: THREE.DoubleSide, name: "steel mesh" }) : null;

  const group = new THREE.Group();
  group.name = "car tire";
  for (const name of [...new Set(geos.map((g) => g.userData.mesh))]) group.add(Object.assign(new THREE.Mesh(mergeAll(geos.filter((g) => g.userData.mesh === name)), name === "belt" ? meshMat : mat), { name }));

  // Outline points (map part 6): the spec's twelve rings, each at its front point (+Z).
  if (!damage) {
    const pt = (id, mesh, [rr, y], more) => point(id, mesh, "ring", [0, mm(y), mm(rr)], more);
    group.userData.points = [
      pt("bottom bead toe", "beads", ring.toeL), pt("bottom bead heel", "beads", ring.heelL),
      pt("lower sidewall curve", "body", cL.at, { curve: cL.curve }), pt("lower bulge", "body", ring.bulgeL),
      pt("lower shoulder", "body", sL.at, { curve: sL.curve }), pt("tread lower edge", "tread", ring.teL),
      pt("tread upper edge", "tread", ring.teU), pt("upper shoulder", "body", sU.at, { curve: sU.curve }),
      pt("upper bulge", "body", ring.bulgeU), pt("upper sidewall curve", "body", cU.at, { curve: cU.curve }),
      pt("top bead heel", "beads", ring.heelU), pt("top bead toe", "beads", ring.toeU),
    ];
  }
  // Printed fixed details leave markers (builder notes): the lettering on the upper sidewall at the back, where the brand is;
  // the whitewall, when its switch is on. Both print over the body, which burned takes away.
  const midOut = (f) => rh + (R - rh) * f;
  const yOnUpper = (rr) => { const prof = upperBody; for (let i = 0; i < prof.length - 1; i++) { const [a, b] = [prof[i], prof[i + 1]]; if ((rr - a[0]) * (rr - b[0]) <= 0 && a[0] !== b[0]) return a[1] + ((b[1] - a[1]) * (rr - a[0])) / (b[0] - a[0]); } return SW; };
  if (!burned) group.add(marker("sidewall lettering", [0, mm(yOnUpper(midOut(0.4))), -mm(midOut(0.4))], "body"));
  if (p.whitewall && !burned) group.add(marker("whitewall", [0, mm(yOnUpper(midOut(0.75))), mm(midOut(0.75))], "body"));

  return { group, canvas: color.canvas, texSize, named: [], sides, material: mainMaterial, sizes: { ...p.s }, frontUV: [0.5, (UV.tread[1] + UV.tread[3]) / 2], frontMesh: "tread", plan: p, tint, treadDepth: p.TD };
}

// The torn strip: a quarter of the tread band, one and a half tread depths thick, on at the front and peeled off toward +X. The
// spec (draft 0.4, was guess 7): its free end leaves along the tread's direction, curls a little outward and lies twisted on the
// ground. Its outer face keeps its own place on the tread's spot; its torn faces and free end take the spot for broken edges
// (builder notes: a torn tab's end included).
function strip(p, sides, j0, j1, t) {
  const { R, TW, ring } = p, L = (R * Math.PI * 2 * (j1 - j0)) / sides, k = 0.3 / L, n = 8, lowEdge = ring.teL[1];
  const rows = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n, s = L * f, th = THREE.MathUtils.degToRad(80) * f ** 1.5;
    const T = new THREE.Vector3(1, 0, 2 * k * s).normalize(), N = new THREE.Vector3(-T.z, 0, T.x);
    const Y = new THREE.Vector3(0, 1, 0), W = Y.clone().multiplyScalar(Math.cos(th)).addScaledVector(N, Math.sin(th)), Nt = N.clone().multiplyScalar(Math.cos(th)).addScaledVector(Y, -Math.sin(th));
    const c = new THREE.Vector3(s, (TW / 2) * Math.cos(th) + (t / 2) * Math.sin(th) + lowEdge * (1 - f), R - t / 2 + k * s * s);
    const corner = (w, nn) => c.clone().addScaledVector(W, (w * TW) / 2).addScaledVector(Nt, (nn * t) / 2).toArray();
    rows.push({ f, ol: corner(-1, 1), ou: corner(1, 1), il: corner(-1, -1), iu: corner(1, -1) });
  }
  const list = [], uT = (f) => (j0 + (j1 - j0) * f) / sides;
  for (let i = 0; i < n; i++) {
    const a = rows[i], b = rows[i + 1];
    list.push([[a.ol, b.ol, b.ou, a.ou], [inRect(UV.tread, uT(a.f), 0), inRect(UV.tread, uT(b.f), 0), inRect(UV.tread, uT(b.f), 1), inRect(UV.tread, uT(a.f), 1)]]);   // the tread face
    list.push([[a.iu, b.iu, b.il, a.il], [inRect(UV.broken, a.f, 0.8), inRect(UV.broken, b.f, 0.8), inRect(UV.broken, b.f, 0.2), inRect(UV.broken, a.f, 0.2)]]);   // its torn underside
    list.push([[a.il, b.il, b.ol, a.ol], [inRect(UV.broken, a.f, 0.1), inRect(UV.broken, b.f, 0.1), inRect(UV.broken, b.f, 0.15), inRect(UV.broken, a.f, 0.15)]]);
    list.push([[a.ou, b.ou, b.iu, a.iu], [inRect(UV.broken, a.f, 0.85), inRect(UV.broken, b.f, 0.85), inRect(UV.broken, b.f, 0.9), inRect(UV.broken, a.f, 0.9)]]);
  }
  const e = rows[n];
  list.push([[e.ol, e.il, e.iu, e.ou], [inRect(UV.broken, 0.95, 0.2), inRect(UV.broken, 1, 0.2), inRect(UV.broken, 1, 0.8), inRect(UV.broken, 0.95, 0.8)]]);
  return quads(list);   // in mm: the caller scales every piece to metres
}

// ---- Burned (the spec's Goes together, draft 0.3; the shared lists' Burned row): all the rubber burns away and only the steel is
// left, blackened. The two bead wires stay as rings at the hole diameter, each a bundle about 8 mm thick swept like a thin wire
// (the tube frame's wire: six sides), lying on the ground one over the other. The steel belt stays as a band of see-through wire
// mesh at the outer diameter, about 0.9 of the tread width high, standing on its edge round the beads, a little out of round and
// torn through in a few places. A few charred lumps of rubber cling to the bead wires.
// The bead wires print on the beads' spot, the belt on the tread's (the tread is gone), the lumps on the spot for broken edges.
const WIRE = 8;   // the spec: each bead wire a bundle about 8 mm thick
// A grid of points, rows[i][j] = [[x, y, z], [u, v]], as quads
function grid(rows) {
  const pos = [], uvs = [], idx = [], w = rows[0].length;
  for (const row of rows) for (const [q, t] of row) { pos.push(...q); uvs.push(...t); }
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < w - 1; k++) {
    const a = i * w + k, b = a + 1, c = a + w, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}
const ang = (u) => (u - 0.5) * Math.PI * 2;   // u round the tire to the angle spin() uses: u 0.5 at the front (+Z), 0.75 at +X
const onRing = (r, a, y) => [r * Math.sin(a), y, r * Math.cos(a)];

function burnedPieces(p, sides, add) {
  const { R, HD, TW } = p;
  // guess 16: each wire's inner face at the hole diameter (its middle 4 mm further out), the two stacked straight, on the same
  // sides as the tire.
  const rw = HD / 2 + WIRE / 2;
  for (const [n, y] of [[0, WIRE / 2], [1, WIRE * 1.5]]) {
    const rows = [];
    for (let k = 0; k <= 6; k++) {
      const b = (k / 6) * Math.PI * 2, row = [];
      for (let j = 0; j <= sides; j++) row.push([onRing(rw + (WIRE / 2) * Math.cos(b), ang(j / sides), y + (WIRE / 2) * Math.sin(b)), inRect(UV.beads, j / sides, k / 6)]);
      rows.push(row);
    }
    add("beads", grid(rows), `wire ${n}`);
  }
  // guess 17: "a little out of round" is up to about 3% off the outer radius, in two slow waves; "a few places" is three tears,
  // each a gap about 25 mm across, at 40, 160 and 255 degrees round from the front toward +X. The band stands from the ground.
  const H = 0.9 * TW, rOf = (a) => R * (1 + 0.022 * Math.cos(2 * a + 0.6) + 0.01 * Math.cos(3 * a + 1.9)) - 0.032 * R;
  const tears = [40, 160, 255].map((d) => 0.5 + d / 360), gap = 25 / (Math.PI * 2 * R) / 2;
  const band = (u0, u1) => {   // one stretch of band, u0 < u1 inside one turn
    const cols = Math.max(1, Math.ceil((u1 - u0) * sides - 0.01)), rows = [], f = Math.floor(u0);
    for (const [y, v] of [[0, 0.04], [H, 0.96]]) {
      const row = [];
      for (let k = 0; k <= cols; k++) { const u = u0 + ((u1 - u0) * k) / cols, a = ang(u); row.push([onRing(rOf(a), a, y), inRect(UV.tread, u - f, v)]); }
      rows.push(row);
    }
    add("belt", grid(rows), "belt");
  };
  for (let s = 0; s < tears.length; s++) {
    const u0 = tears[s] + gap, u1 = tears[(s + 1) % tears.length] + (s + 1 === tears.length ? 1 : 0) - gap;
    const turn = Math.floor(u0) + 1;   // where u passes the texture's seam the stretch is split, so each piece keeps its u in the spot
    if (u1 > turn) { band(u0, turn); band(turn, u1); } else band(u0, u1);
  }
  // guess 18: five lumps, each a squashed six-sided double cone 24 to 40 mm across and 14 mm high, sitting on the upper wire
  const lumps = [[0.08, 34], [0.27, 24], [0.46, 40], [0.63, 28], [0.86, 32]];
  for (const [u, d] of lumps) {
    const a = ang(u), c = onRing(rw, a, WIRE * 1.5), list = [];
    const rim = Array.from({ length: 6 }, (_, k) => { const b = (k / 6) * Math.PI * 2; return [c[0] + (d / 2) * Math.cos(b), c[1] + (k % 2 ? 2 : -1), c[2] + (d / 2) * 0.7 * Math.sin(b)]; });
    const top = [c[0], c[1] + 9, c[2]], bot = [c[0], c[1] - 5, c[2]];
    const B = UV.broken, uvAt = (k) => inRect(B, 0.2 + 0.1 * k, 0.5);
    for (let k = 0; k < 6; k++) {
      const q = rim[k], r2 = rim[(k + 1) % 6];
      list.push([[top, r2, q], [inRect(B, 0.5, 0.95), uvAt(k + 1), uvAt(k)]]);
      list.push([[bot, q, r2], [inRect(B, 0.5, 0.05), uvAt(k), uvAt(k + 1)]]);
    }
    add("lumps", tris(list), `lump ${u}`);
  }
}
function tris(list) {
  const pos = [], uvs = [], idx = [];
  for (const [q, t] of list) { const b = pos.length / 3; q.forEach((x) => pos.push(...x)); t.forEach((x) => uvs.push(...x)); idx.push(b, b + 1, b + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

function mergeAll(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...g.index.array.map((i) => i + base));
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
}

// ---------- Texture ----------

// Tints, as the range's build reads them: the `tints` option first, then picks by zone name (unless a pick has that name), then
// the variant's own tints, then the spec's first color. guess 10: what each color word looks like.
const COLOR = { black: "#232325", white: "#e7e5dd" };
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(words).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");

// The size code molded on the sidewall, from the model's own sizes (the spec's "Reading a tire's code"). guess 14: rounded to the
// code's steps, 5 mm and 5 percent.
const sizeCode = (p) => `${Math.round(p.SW / 5) * 5}/${Math.round(((p.OD - p.HD) / 2 / p.SW) * 20) * 5}R${Math.round(p.HD / 25.4)}`;

const LETTERS = [0.25, 0.55];   // the spec (draft 0.4): the lettering's band, as a share of the way out from the hole to the tread
const HMAX = 16;   // mm of height across the height map's 0 to 255
const cache = new Map();
function textures(look) {
  const { p, tint, damage, texSize: n } = look;
  const key = JSON.stringify([n, p.tread, p.whitewall, damage, tint, p.TD, p.OD, p.TW, p.HD, p.SW, sizeCode(p)]);
  if (!cache.has(key)) {
    if (cache.size > 24) cache.delete(cache.keys().next().value);
    const height = document.createElement("canvas");
    height.width = height.height = n;
    const hctx = height.getContext("2d");
    hctx.translate(0, n); hctx.scale(1, -1);
    paint(hctx, n, p, tint, damage, true);
    const color = canvasTexture(n, (ctx) => paint(ctx, n, p, tint, damage, false));
    cache.set(key, { color, normal: normalMap(height, n, p) });
  }
  return cache.get(key);
}

// Paints either the color (`h` false) or the height map (`h` true) on the same layout, so the two always line up.
function paint(ctx, n, p, tint, damage, h) {
  const rubber = tint.tire, groove = shade(tint.tire, 0.4), letters = tint.lettering;
  const gray = (mmUp) => { const v = Math.round((mmUp / HMAX) * 255); return `rgb(${v},${v},${v})`; };
  const fill = (rect, color, bleed = 0.008) => { ctx.fillStyle = color; ctx.fillRect(rect[0] * n, (rect[1] - bleed) * n, (rect[2] - rect[0]) * n, (rect[3] - rect[1] + 2 * bleed) * n); };
  // The spec: each tread pick has its own pitch. All season about 30 mm; highway ribs' zigzag about 30 mm (draft 0.4, was guess
  // 15); all terrain 45 to 60 mm, built at the middle, 52.5. Rounded to a whole count round.
  const PITCH = { "all season": 30, "highway ribs": 30, "all terrain": 52.5 };
  const C = Math.PI * p.OD, count = Math.max(1, Math.round(C / (PITCH[p.tread] ?? 30))), pitch = C / count;
  ctx.fillStyle = h ? gray(8) : rubber; ctx.fillRect(0, 0, n, n);

  // The tread, in mm: x round from u = 0, y across from the lower edge
  const top = h ? gray(p.TD) : rubber, low = h ? gray(0) : groove;
  fill(UV.tread, top);
  const T = UV.tread, X = (x) => (T[0] + ((T[2] - T[0]) * x) / C) * n, Yt = (y) => (T[1] + ((T[3] - T[1]) * y) / p.TW) * n;
  const box = (x0, y0, x1, y1) => { ctx.fillStyle = low; ctx.fillRect(X(x0), Yt(y0), X(x1) - X(x0), Yt(y1) - Yt(y0)); };
  const poly = (pts) => { ctx.fillStyle = low; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Yt(y)) : ctx.moveTo(X(x), Yt(y)))); ctx.closePath(); ctx.fill(); };
  const W = p.TW;
  if (p.tread === "all season") {
    // guess 4: four grooves round (the spec: three or four), 10 mm wide, at fifths; blocks cut across by 5 mm grooves, rows
    // staggered by half a pitch
    for (let k = 1; k <= 4; k++) box(0, (W * k) / 5 - 5, C, (W * k) / 5 + 5);
    for (let row = 0; row < 5; row++) for (let i = 0; i <= count; i++) { const x = i * pitch + (row % 2 ? pitch / 2 : 0); box(x - 2.5, (W * row) / 5, x + 2.5, (W * (row + 1)) / 5); }
  } else if (p.tread === "highway ribs") {
    // guess 4: five ribs (the spec: four or five), four zigzag grooves 7 mm wide, 3 mm each way, one zig a pitch
    for (let k = 1; k <= 4; k++) {
      const yc = (W * k) / 5, upper = [], lower = [];
      for (let i = 0; i <= count * 2; i++) { const x = (i * pitch) / 2, z = i % 2 ? 3 : -3; upper.push([x, yc + z + 3.5]); lower.push([x, yc + z - 3.5]); }
      poly([...lower, ...upper.reverse()]);
    }
  } else {
    // all terrain (the spec): big blocks between three wide grooves about 14 mm across, at quarters. guess 4: the gaps across are
    // 12 mm, rows staggered by half a pitch
    for (let k = 1; k <= 3; k++) box(0, (W * k) / 4 - 7, C, (W * k) / 4 + 7);
    for (let row = 0; row < 4; row++) for (let i = 0; i <= count; i++) { const x = i * pitch + (row % 2 ? pitch / 2 : 0); box(x - 6, (W * row) / 4, x + 6, (W * (row + 1)) / 4); }
  }

  // The sidewall, both sides on one spot: v by the radial share, 0 at the tread's edge and 1 at the hole (guess 13)
  const S = UV.sidewall, Vs = (out) => (S[1] + (S[3] - S[1]) * (1 - out)) * n, Us = (u) => (S[0] + (S[2] - S[0]) * u) * n;
  const band = (o0, o1, color) => { ctx.fillStyle = color; ctx.fillRect(Us(0), Vs(o1), Us(1) - Us(0), Vs(o0) - Vs(o1)); };
  if (p.tread === "all terrain") {   // the spec: the shoulder blocks run onto the outer eighth of the sidewall
    for (let i = 0; i <= count; i++) { const u = (i * pitch) / C; ctx.fillStyle = low; ctx.fillRect(Us(u - 6 / C), Vs(1), Us(u + 6 / C) - Us(u - 6 / C), Vs(0.875) - Vs(1)); }
    if (h) band(0.875, 1, gray(8 - p.TD / 2));
  }
  if (p.whitewall && !h) band(0.6, 0.9, COLOR.white);   // the spec's switch (draft 0.4): a white band from 0.6 to 0.9 of the way out
  // The lettering (the spec, draft 0.4): molded 1 mm proud from 0.25 to 0.55 of the way out, inside the bulge and clear of the
  // whitewall, the letters' tops toward the tread;
  // the brand 70 degrees round centered on the back (u 0), the size code 40 degrees round a quarter turn from it toward +X
  // (u 0.75). guess 5, what is left of it: the brand reads "PROBE TIRE".
  const word = (text, uMid, degrees) => {
    const hPx = Vs(LETTERS[0]) - Vs(LETTERS[1]), wPx = (degrees / 360) * (Us(1) - Us(0));
    for (const shift of [0, -1, 1]) {
      ctx.save(); ctx.translate(Us(uMid + shift), (Vs(LETTERS[0]) + Vs(LETTERS[1])) / 2); ctx.rotate(Math.PI);
      ctx.font = `700 ${hPx * 1.3}px sans-serif`;
      const w = ctx.measureText(text).width;
      ctx.scale(wPx / w, -1); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = h ? gray(9) : letters; ctx.fillText(text, 0, 0);
      ctx.restore();
    }
  };
  word("PROBE TIRE", 0, 70);
  word(sizeCode(p), 0.75, 40);

  fill(UV.beads, h ? gray(8) : shade(rubber, 0.85));
  fill(UV.inner, h ? gray(8) : shade(rubber, 1.15));
  // The spot for broken edges: the casing's cords, printed (the spec: where the torn strip was), on torn rubber
  fill(UV.broken, h ? gray(8) : "#3a3632", 0);
  const B = UV.broken;
  for (let i = 0; i < 14; i++) { const v = B[1] + ((B[3] - B[1]) * (i + 0.5)) / 14; ctx.fillStyle = h ? gray(9) : "#6f685e"; ctx.fillRect(B[0] * n, v * n - 1, (B[2] - B[0]) * n, 2); }

  if (damage === "burned" && !h) {
    // Burned (shared lists): charred black in the texture. guess 8: a dark wash, then gray ash in blotches, the same every time
    ctx.fillStyle = "rgba(12,10,9,0.55)"; ctx.fillRect(0, 0, n, n);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) { const g = 70 + rnd() * 50; ctx.fillStyle = `rgba(${g + 6},${g + 3},${g},${0.15 + rnd() * 0.3})`; ctx.beginPath(); ctx.ellipse(rnd() * n, rnd() * n, 2 + rnd() * 9, 1 + rnd() * 4, rnd() * 3, 0, 7); ctx.fill(); }
    fill(UV.broken, "#24211f", 0);   // the lumps: charred rubber, with a few gray flecks
    for (let i = 0; i < 40; i++) { ctx.fillStyle = "rgba(120,115,108,0.6)"; ctx.fillRect((B[0] + (B[2] - B[0]) * rnd()) * n, (B[1] + (B[3] - B[1]) * rnd()) * n, 3, 2); }
    // The bead wires: blackened steel, rusty in streaks (the shared lists: what can't burn stays, blackened). guess 19: the colors.
    fill(UV.beads, "#2b2622", 0);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(${84 + rnd() * 24},${52 + rnd() * 14},${34},0.35)`; ctx.fillRect(UV.beads[0] * n + rnd() * n, UV.beads[1] * n, 4 + rnd() * 14, (UV.beads[3] - UV.beads[1]) * n); }
    // The belt: see-through wire mesh on the tread's spot (clear where there is no wire). guess 17: two layers of wires crossing
    // at about 25 degrees to the band, 2 px wide (the tube frame: a wire thinner than 2 px of the sheet repeats instead), every
    // 7 px, blackened and rusty, frayed along both edges.
    const T0 = UV.tread;
    ctx.clearRect(T0[0] * n, T0[1] * n, (T0[2] - T0[0]) * n, (T0[3] - T0[1]) * n);
    ctx.save();
    ctx.beginPath(); ctx.rect(T0[0] * n, T0[1] * n, (T0[2] - T0[0]) * n, (T0[3] - T0[1]) * n); ctx.clip();
    const hgt = (T0[3] - T0[1]) * n, ratio = (hgt / p.TW) / ((T0[2] - T0[0]) * n / (Math.PI * p.OD));   // px per mm across over round
    const slope = 1 / (Math.tan((25 * Math.PI) / 180) * ratio);   // px round per px across, for a wire 25 degrees off the band
    ctx.lineWidth = 2;
    for (const dir of [1, -1]) for (let x = -hgt * slope; x < n + hgt * slope; x += 7) {
      ctx.strokeStyle = rnd() < 0.6 ? "#26211d" : "#43312a";
      ctx.beginPath(); ctx.moveTo(x, T0[1] * n); ctx.lineTo(x + dir * hgt * slope, T0[3] * n); ctx.stroke();
    }
    // frayed edges: bites out of the top and bottom rows of the mesh
    for (let i = 0; i < 140; i++) { const x = rnd() * n, w = 6 + rnd() * 30, d = 3 + rnd() * hgt * 0.12, low = rnd() < 0.5; ctx.clearRect(x, low ? T0[1] * n : T0[3] * n - d, w, d); }
    ctx.restore();
  }
  if (damage === "burned" && h) { fill(UV.tread, gray(8), 0); fill(UV.beads, gray(8), 0); }   // the steel takes no rubber relief
}

// A normal map from the height map, each spot with its own mm per pixel so a groove's walls lean as steeply as they should.
function normalMap(height, n, p) {
  const data = height.getContext("2d").getImageData(0, 0, n, n).data, H = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) H[i] = (data[i * 4] / 255) * HMAX;
  const scaleOf = (v) => {
    const inside = (rc) => v >= rc[1] && v <= rc[3];
    if (inside(UV.tread)) return [(Math.PI * p.OD) / (n * (UV.tread[2] - UV.tread[0])), p.TW / (n * (UV.tread[3] - UV.tread[1]))];
    if (inside(UV.sidewall)) return [(Math.PI * (p.OD + p.HD)) / 2 / n, (p.R - p.rh) / (n * (UV.sidewall[3] - UV.sidewall[1]))];
    return [1, 1];
  };
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d"), out = ctx.createImageData(n, n);
  for (let row = 0; row < n; row++) {
    const v = 1 - (row + 0.5) / n, [su, sv] = scaleOf(v), up = Math.max(row - 1, 0), dn = Math.min(row + 1, n - 1);
    for (let x = 0; x < n; x++) {
      const l = row * n + ((x - 1 + n) % n), r = row * n + ((x + 1) % n);
      const dU = (H[r] - H[l]) / (2 * su), dV = (H[up * n + x] - H[dn * n + x]) / (2 * sv);
      const k = 1 / Math.hypot(dU, dV, 1), o = (row * n + x) * 4;
      out.data[o] = (-dU * k * 0.5 + 0.5) * 255; out.data[o + 1] = (-dV * k * 0.5 + 0.5) * 255; out.data[o + 2] = (k * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);   // flipY on, like the color texture, so row 0 is v = 1
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

// ---------- Measuring ----------

// The spec's sizes, from the mesh alone. Diameters at the corners and across the flats (builder notes: a round part is measured
// at its corners, a hole at its flats). The tread depth isn't in the mesh: it is the normal map's groove depth.
export function measure(model) {
  const { group, sides } = model;
  const of = (name) => points(group, (o) => o.name === name);
  const all = points(group), beads = of("beads"), tread = of("tread");
  const span = (P, k) => Math.max(...P.map((q) => q[k])) - Math.min(...P.map((q) => q[k]));
  const flat = (d) => d * Math.cos(Math.PI / sides);
  const out = {};
  const outer = Math.max(...all.map((q) => q.r)) * 2000, hole = Math.min(...beads.map((q) => q.r)) * 2000;
  out["outer diameter"] = { corners: outer, flats: flat(outer) };
  out["hole diameter"] = { corners: hole, flats: flat(hole), at: "flats" };   // builder notes: a hole is measured at its flats
  out["section width"] = { value: span(all, "y") * 1000, part: "bulge to bulge" };
  out["tread width"] = { value: span(tread, "y") * 1000, part: "tread" };
  out["bead width"] = { value: span(beads, "y") * 1000, part: "heel to heel" };
  out["tread depth"] = { value: model.treadDepth, part: "the normal map's grooves, not the mesh" };
  return out;
}

// ---------- Range test ----------

// One corner of the ranges: which parts can't fit together. The spec's rings must stay in order, and the liner must fit inside.
export function fits(spec, sizes) {
  const p = plan(spec, { variant: null, sizes });
  const { ring, R, rh, rb, SW, TW, BW } = p, problems = [];
  if (BW >= SW) problems.push("the beads stand as wide as the bulges, so the sidewalls don't bulge past them");
  if (TW >= SW) problems.push("the tread is as wide as the bulges, so the sidewalls don't bulge past it");
  if (BW - 2 * BEAD_FACE <= 0) problems.push("the bead faces meet: no opening into the inside");
  if (R - WALL_TREAD <= rb) problems.push("the inner liner under the tread reaches the bulges: the sidewall is too short for its wall");
  if (ring.toeL[1] <= WALL_SIDE || ring.toeU[1] >= SW - WALL_SIDE) problems.push("the toes sit past the inner liner");
  if (R <= rh) problems.push("the hole is as wide as the tire");
  return problems;
}

// Named parts (builder notes): the spun rubber is the body; the tread band, the beads and the inner liner are the spec's fixed
// details. The torn strip and the casing under it are the tread's. Burned: the belt is what is left of the tread, the bead wires
// of the beads, and the charred lumps of the body.
const PART_OF = (n) => ({ tread: "tread", strip: "tread", casing: "tread", belt: "tread", lumps: "body", beads: "beads", "inner liner": "inner liner", "sidewall lettering": "sidewall lettering", whitewall: "whitewall" })[n] ?? "body";

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
