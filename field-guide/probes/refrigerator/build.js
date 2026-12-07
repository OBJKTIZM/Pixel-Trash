// Probe: refrigerator. Builds every variant and state, plus two damages, from spec.json, and measures them back.
// Built only from the spec, the shared lists, the map's rules and the panel box recipe page. Each "guess N" is explained in report.md.
import { THREE, resolve, finish, points, box, canvasTexture, upright, nameParts, point, detailAt, marker } from "../tools/probe.js";

export const damages = ["snapped", "crushed from the side"];   // snapped is the fridge's own; crushed bends every face
export const showcase = ["side by side", "french door", "early single door"];   // which variants get their own shots

// Triangle steps, in the shared lists' order. The fridge has no round parts, so rules 3 and 6 have nothing to take or give.
// Rule 2 has nothing apart from rule 5's rounds. Rule 4 has nothing: the inside is one band deep already, its fewest; its corners
// follow the rounds of rule 5. Rule 5 goes a stage at a time: four pieces, two, one flat bevel, hard (shared lists, agreed
// 2026-12-06), and back up the same way, so a round built at 4 can't go up.
// step guess: the cabinet's edges never go hard: the edge round is a size the mesh carries. The early fridge's soft top is a
// must-have, so it keeps two pieces.
export const ladder = {
  down: [
    { rule: 1, what: "the hinge covers move into the texture, printed on the cabinet's front", set: { coversPrinted: true } },
    { rule: 5, what: "every round and the doors' front edges drop to 2 pieces", set: { roundMax: 2 } },
    { rule: 5, what: "every round and the doors' front edges become one flat bevel (the early fridge's soft top keeps 2)", set: { roundMax: 1 } },
    { rule: 5, what: "the doors' front edges become hard edges, the round left to the normal map", set: { doorEdge: 0 } },
  ],
  up: [
    { rule: 5, what: "every round and the doors' front edges in at least 2 pieces", set: { roundMin: 2 } },
    { rule: 5, what: "every round and the doors' front edges in 4 pieces", set: { roundMin: 4 } },
  ],
};

// From the panel box recipe's Measurements and the shared details, in mm: not guesses.
const R = { gap: 4, handleOut: 50, bar: 25, chamfer: 10, shelfEvery: 300, handleMid: 1050 };
// From the spec (draft 0.6), in mm or shares: not guesses.
const S = {
  seam: 10,           // a shut door sits 10 mm off the cabinet's front, the gasket closing the gap
  cap: 15,            // hinge covers are 15 mm tall, inside the height: the top door stops this far below the top for them
  coverW: 60,         // hinge covers are about 60 mm wide
  gasket: 25,         // the door gasket, about 25 mm wide
  coilGap: 15,        // the coil stands about 15 mm off the back, inside the depth, from 0.18 of the height up
  coilFrom: 0.18,
  bin: 80,            // door bins about 80 mm deep
  crisper: 190,       // crisper drawers about 190 mm tall
  freezerBox: 2 / 3,  // the early's freezer box, two thirds of the inside's depth
  dispenser: 0.66,    // the ice dispenser's middle, 0.66 of the height up, centered across its door
};
// Guessed measures, in mm. Each is a gap in the spec.
const G = {
  barDeep: 20,        // guess 9: a bar handle's depth front to back
  edgeIn: 45,         // guess 9: a handle's middle, in from the door's opening edge
  smallRound: 15,     // guess 5: the round on door corners that don't follow the cabinet's top
};

// The texture layout (recipe step 7; the spots are guess 18): [u0, v0, u1, v1]. The front's panels in the top half; the sides,
// back and top in the next quarter; door backs, inside, bottom and small parts in the last.
const T = {
  front: [0.005, 0.5, 0.6, 0.995],      // door fronts, laid out as seen from the front
  frame: [0.61, 0.5, 0.995, 0.995],     // the cabinet's front face, behind the doors
  sides: [0.005, 0.255, 0.75, 0.495],   // round the cabinet: sides, back and the top's rounds
  top: [0.76, 0.255, 0.995, 0.495],
  backs: [0.005, 0.13, 0.2, 0.245], liner: [0.21, 0.13, 0.4, 0.245], under: [0.41, 0.13, 0.5, 0.245],
  edge: [0.51, 0.21, 0.995, 0.245], gasket: [0.51, 0.17, 0.6, 0.2], handle: [0.61, 0.17, 0.7, 0.2], trim: [0.71, 0.17, 0.8, 0.2],
  grille: [0.81, 0.13, 0.995, 0.2], coil: [0.005, 0.005, 0.2, 0.12], shelf: [0.21, 0.005, 0.4, 0.12], bins: [0.41, 0.005, 0.6, 0.12],
  glass: [0.61, 0.005, 0.7, 0.12],
};

// ---------- The layout line ----------

// guess 1: the layout is a sentence, so the build reads it as English: "over" splits rows (top first), "beside" or "two ... side by side"
// splits a row, and the words in brackets are the kind of panel.
function rowsOf(text) {
  return text.replace(", both over ", " over ").split(" over ").map((row) => row.split(" beside ").flatMap((cell) => {
    const m = cell.match(/^(two )?(.*?) \((.*?)\)/);
    if (!m) throw new Error(`can't read the layout cell "${cell}"`);
    const one = { name: m[1] ? m[2].replace(/s$/, "") : m[2], kind: m[3].replace(/s$/, "") };
    return m[1] ? [one, { ...one }] : [one];
  }));
}

function layoutOf(facts, variant) { return facts.variants?.[variant]?.layout?.front ?? facts.shape.layout.front; }

// Every door and drawer as a rectangle in mm, from the sizes.
function doorsOf(s, defs, text, hingeSide) {
  const rows = rowsOf(text).filter((r) => r[0].kind !== "fixed panel");
  const W = s.width, top = s.height - S.cap, bottom = s["toe grille height"] + R.gap;
  const byHeight = defs["freezer door"]?.of !== "width";
  const room = top - bottom - R.gap * (rows.length - 1);
  const doors = [];
  let y1 = top;
  rows.forEach((row, i) => {
    const hasFreezer = row.some((c) => c.name === "freezer door");
    // guess 4: "freezer door" of height is the freezer door's own height ("door edge to door edge"); the other row takes what is left
    const h = rows.length === 1 ? room : hasFreezer && byHeight ? s["freezer door"] : room - s["freezer door"];
    let x0 = -W / 2;
    row.forEach((c, j) => {
      const w = row.length === 1 ? W : c.name === "freezer door" && !byHeight ? s["freezer door"]
        : row.some((d) => d.name === "freezer door") && !byHeight ? W - R.gap - s["freezer door"] : (W - R.gap) / 2;
      const two = row.length === 2;
      const hinge = c.kind === "drawer" ? 0 : two ? (j === 0 ? -1 : 1) : hingeSide;   // the recipe: two doors meeting in the middle hinge on the outside
      const name = row.filter((d) => d.name === c.name).length === 2 ? `${c.name} ${j === 0 ? "left" : "right"}` : c.name;
      const part = row.filter((d) => d.name === c.name).length === 2 ? `${c.name} ${j + 1}` : c.name;   // its name once nameParts numbers it
      doors.push({ name, part, role: c.name, kind: c.kind, x0, x1: x0 + w, y0: y1 - h, y1, hinge, row: i, rows: rows.length, atTop: i === 0 });
      x0 += w + R.gap;
    });
    y1 -= h + R.gap;
  });
  return doors;
}

// Picks nobody fixes take their first option: the template says picks list the default first.
function picksFor(facts, words = {}) {
  const first = (k) => String(facts.picks[k]).split(/,\s*(?:or\s+)?|\s+or\s+/)[0].trim();
  const p = { handle: first("handle"), hinge: 1, shelves: first("shelves"), finish: first("finish"), coil: first("coil") };
  if (words.handle) p.handle = words.handle;
  if (words["hinge side"]) p.hinge = words["hinge side"] === "left" ? -1 : 1;
  for (const k of ["shelves", "finish", "coil"]) if (words[k]) p[k] = words[k];
  return p;
}

// ---------- Building blocks ----------

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function geo(pos, uv, idx, smooth) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (smooth) g.userData.smooth = smooth;
  return g;
}

// Four corners, counterclockwise seen from outside, from the rect's bottom left.
function quad(a, b, c, d, [u0, v0, u1, v1]) {
  return geo([a, b, c, d].flatMap((p) => [p.x, p.y, p.z]), [u0, v0, u1, v0, u1, v1, u0, v1], [0, 1, 2, 0, 2, 3]);
}

function cuboid([x0, x1], [y0, y1], [z0, z1], rect, skip = "") {
  const f = {
    front: () => quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), rect),
    back: () => quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), rect),
    right: () => quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), rect),
    left: () => quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), rect),
    top: () => quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), rect),
    bottom: () => quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), rect),
  };
  return Object.entries(f).filter(([k]) => !skip.includes(k)).map(([, make]) => make());
}

// A rounded rectangle's outline, counterclockwise seen from +Z. radii: bottom left, bottom right, top right, top left.
// With uvK, a finer or coarser round (a triangle step) gives each point a third and fourth number: where it falls on the round
// of uvK segments, so the texture covers just what it covered before.
function roundRect(x0, x1, y0, y1, radii, k, inset = 0, uvK = 0) {
  const out = [], a0 = x0 + inset, a1 = x1 - inset, b0 = y0 + inset, b1 = y1 - inset;
  const corners = [[a0, b0, 1, 1, 180], [a1, b0, -1, 1, 270], [a1, b1, -1, -1, 0], [a0, b1, 1, -1, 90]];
  const coarse = uvK && k !== uvK;
  corners.forEach(([x, y, sx, sy, from], i) => {
    const r = Math.max(radii[i] - inset, 0.5), cx = x + sx * r, cy = y + sy * r;
    for (let j = 0; j <= k; j++) {
      const a = THREE.MathUtils.degToRad(from + (90 * j) / k), p = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      if (coarse) {   // onto the chord of the coarser round that this point falls on
        const seg = Math.min(Math.floor((j * uvK) / k), uvK - 1), mid = THREE.MathUtils.degToRad(from + (90 * (seg + 0.5)) / uvK);
        const pr = (r * Math.cos(Math.PI / 4 / uvK)) / Math.cos(a - mid);
        p.push(cx + pr * Math.cos(a), cy + pr * Math.sin(a));
      }
      out.push(p);
    }
  });
  return out;
}

const ring = (pts, z) => pts.map(([x, y, ux, uy]) => { const v = V(x, y, z); if (ux !== undefined) Object.assign(v, { ux, uy }); return v; });
const planar = (rect, x0, x1, y0, y1, flip = false) => (p) => {
  const a = ((p.ux ?? p.x) - x0) / (x1 - x0), b = ((p.uy ?? p.y) - y0) / (y1 - y0);
  return [rect[0] + (rect[2] - rect[0]) * (flip ? 1 - a : a), rect[1] + (rect[3] - rect[1]) * b];
};

// A wall between two rings, facing out when ring A is behind ring B and the outline runs counterclockwise.
function loft(A, B, uvA, uvB, smooth, { closed = true, inward = false } = {}) {
  const n = A.length, last = closed ? n : n - 1, pos = [], uv = [], idx = [];
  for (let i = 0; i <= last; i++) {
    const k = i % n;
    pos.push(A[k].x, A[k].y, A[k].z, B[k].x, B[k].y, B[k].z);
    uv.push(...uvA(A[k], i / last), ...uvB(B[k], i / last));
  }
  for (let i = 0; i < last; i++) {
    const a = 2 * i, b = a + 1, c = a + 2, d = a + 3;
    inward ? idx.push(a, d, c, a, b, d) : idx.push(a, c, d, a, d, b);
  }
  return geo(pos, uv, idx, smooth);
}

// A flat face inside an outline, with optional holes. Faces +Z, or -Z with back.
function cap(pts, z, uvOf, { holes = [], back = false, smooth } = {}) {
  const contour = pts.map(([x, y]) => new THREE.Vector2(x, y)), hs = holes.map((h) => h.map(([x, y]) => new THREE.Vector2(x, y)).reverse());
  const faces = THREE.ShapeUtils.triangulateShape(contour, hs), all = [...contour, ...hs.flat()];
  const src = ring([...pts, ...holes.flatMap((h) => [...h].reverse())], z);   // the same points, with any texture place they carry
  const pos = [], uv = [], idx = [];
  all.forEach((p, i) => { pos.push(p.x, p.y, z); uv.push(...uvOf(src[i])); });
  for (const [a, b, c] of faces) {
    const ccw = (all[b].x - all[a].x) * (all[c].y - all[a].y) - (all[b].y - all[a].y) * (all[c].x - all[a].x) > 0;
    ccw !== back ? idx.push(a, b, c) : idx.push(a, c, b);
  }
  return geo(pos, uv, idx, smooth);
}

// The cabinet: a box whose top edges and upright corners round by r (the spec), in k segments, its bottom edges sharp (recipe
// step 3). Its ring runs round the sides, back and front; the flat of the front is left for the caller, who cuts the inside into it.
// Each ring point's texture place goes by where it sits on the sharp box's outline, not by how many segments the round has, so a
// step never reaches texels the model as built doesn't use.
function cabinet(W, H, zBack, zFront, r, k) {
  const Dd = zFront - zBack, Ps = 2 * W + 2 * Dd;
  // corners from the front left, counterclockwise seen from above: [corner x, corner z, start angle]; each spans 2r of the sharp outline
  const corners = [[-W / 2 + r, zFront - r, 180], [W / 2 - r, zFront - r, 90], [W / 2 - r, zBack + r, 0], [-W / 2 + r, zBack + r, -90]];
  const starts = [0, W, W + Dd, 2 * W + Dd];   // where each corner begins on the sharp outline, from the left side's front end
  const ringAt = (inset, y) => corners.flatMap(([cx, cz, from], c) => Array.from({ length: k + 1 }, (_, j) => {
    const rr = Math.max(r - inset, 0), a = THREE.MathUtils.degToRad(from - (90 * j) / k);
    return { p: V(cx + rr * Math.cos(a), y, cz + rr * Math.sin(a)), u: (starts[c] + 2 * r * (j / k)) / Ps };
  }));
  const rings = [ringAt(0, 0), ringAt(0, H - r)];
  for (let j = 1; j <= k; j++) { const a = (j / k) * Math.PI / 2; rings.push(ringAt(r * (1 - Math.cos(a)), H - r + r * Math.sin(a))); }
  const geos = [], n = rings[0].length, frontSeg = k;   // the segment from the front-left corner's end to the front-right's start
  const S = T.sides, uvOf = (q) => [S[0] + (S[2] - S[0]) * q.u, S[1] + (S[3] - S[1]) * (q.p.y / H)];
  for (let j = 0; j < rings.length - 1; j++) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) {
      if (j === 0 && i === frontSeg) continue;
      const a = rings[j][i], b = rings[j][(i + 1) % n], c = rings[j + 1][(i + 1) % n], d = rings[j + 1][i];
      const ub = i === n - 1 ? { ...b, u: 1 } : b, uc = i === n - 1 ? { ...c, u: 1 } : c;   // the seam closes at u = 1
      const base = pos.length / 3;
      for (const q of [a, ub, uc, d]) { pos.push(q.p.x, q.p.y, q.p.z); uv.push(...uvOf(q)); }
      const same = (m, n) => m.p.distanceTo(n.p) < 1e-6;   // a corner that has shrunk to a point leaves an empty triangle, dropped
      if (!same(a, b)) idx.push(base, base + 1, base + 2);
      if (!same(c, d)) idx.push(base, base + 2, base + 3);
    }
    geos.push(geo(pos, uv, idx, "wall"));
  }
  const top = rings.at(-1).map((q) => [q.p.x, q.p.z]).filter((p, i, l) => i === 0 || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 1e-6);
  const topCap = (() => {   // the top, lying flat at H, facing up
    const contour = top.map(([x, z]) => new THREE.Vector2(x, -z)), faces = THREE.ShapeUtils.triangulateShape(contour, []);
    const pos = [], uv = [], idx = [];
    top.forEach(([x, z]) => { pos.push(x, H, z); uv.push(T.top[0] + (T.top[2] - T.top[0]) * (x + W / 2) / W, T.top[1] + (T.top[3] - T.top[1]) * (zFront - z) / Dd); });
    for (const [a, b, c] of faces) {
      const ccw = (contour[b].x - contour[a].x) * (contour[c].y - contour[a].y) - (contour[b].y - contour[a].y) * (contour[c].x - contour[a].x) > 0;
      ccw ? idx.push(a, b, c) : idx.push(a, c, b);
    }
    return geo(pos, uv, idx);
  })();
  geos.push(topCap);
  return { geos, flat: [-W / 2 + r, W / 2 - r, H - r], bottomRing: rings[0] };
}

const metres = (g) => { g.scale(0.001, 0.001, 0.001); return g; };

// ---------- The fridge ----------

function buildModel(spec, { variant, state = "closed", damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, tints: tinted = {}, step = 0, skip = [] }) {
  const facts = spec.facts;
  const detail = detailAt(ladder, step, skip);
  const Rs = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  const s = { ...Rs.sizes }, named = [];
  for (const w of facts.variants?.[variant]?.without || []) delete s[w];   // the template: `without` drops a size too; resolve() keeps it
  const cls = spec.classes[variant]?.class ?? "large";
  const sides = spec.shared.classTable[cls].sides;
  const P = picksFor(facts, Rs.picks);
  const W = s.width, H = s.height, D = s.depth, t = s["door thickness"], toe = s["toe grille height"], r = s["edge round"];
  // the spec: depth is overall, from the back of the coil to the front of the handles
  const zBack = -D / 2 + S.coilGap, zFront = D / 2 - R.handleOut - t - S.seam;   // the cabinet
  const zDoor = zFront + S.seam, zFace = zDoor + t;                                 // a door's back and front
  // Recipe step 3: a round under 10 mm is one bevel, otherwise a quarter of the class's side count. Rule 5's stages step it: down
  // to 2 pieces, then one bevel; up to at least 2, then 4.
  const quarter = (rad) => (rad < R.chamfer ? 1 : sides[0] / 4);
  const staged = (kk) => Math.min(Math.max(kk, detail.roundMin ?? 0), detail.roundMax ?? Infinity);
  const kBase = quarter(r);
  let k = staged(kBase);
  if (r >= 50 && kBase >= 2) k = Math.max(k, 2);   // step guess: the early's soft top is a must-have; 2 pieces still read as round from 3 m
  const bev = Math.min(r, t / 2);                                                   // the spec: a door's front edge rounds by at most half its thickness
  const kEdge = detail.doorEdge ?? staged(quarter(bev));                            // rings round a door's front edge
  // step guess: the inside's opening keeps its corners going down; fewer would uncover texels of the cabinet's front
  const kHole = Math.max(k, kBase);
  const outline = (x0, x1, y0, y1, radii, kk, inset = 0) => roundRect(x0, x1, y0, y1, radii, kk, inset, kk !== kBase ? kBase : 0);
  const doors = doorsOf(s, Rs.defs, layoutOf(facts, variant), P.hinge);

  const open = /open/.test(state), snapped = damage === "snapped";
  const angle = THREE.MathUtils.degToRad(s["door angle"] ?? 90);
  const mains = doors.filter((d) => d.role === "main door");
  // "main door(s) open": every main door opens (equal doors open together, recipe step 5). Snapped breaks the main door; of two,
  // the left one, which carries the dispenser, hanging from its outer top hinge (the spec).
  const opened = open ? (/doors open/.test(state) ? mains : [mains.at(-1)]) : snapped ? [mains[0]] : [];
  const seeIn = opened.length > 0;

  const parts = [];   // { name, geos, see, glass }
  const add = (name, geos, { see = false, glass = false, matrix } = {}) => { if (matrix) geos.forEach((g) => g.applyMatrix4(matrix)); parts.push({ name, geos, see, glass }); };

  // ----- cabinet -----
  const cab = cabinet(W, H, zBack, zFront, r, k);
  const shell = [...cab.geos];
  shell.push(cap(cab.bottomRing.map((q) => [q.p.x, -q.p.z]).filter((p, i, l) => i === 0 || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 1e-6), 0, () => [T.under[0], T.under[1]], { back: true }));
  // the bottom ring above is laid in x and -z; turned back into place below
  const bottom = shell.at(-1), bp = bottom.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i); bp.setXYZ(i, x, 0, -y); }
  let hole = null, inside = null;
  const [fx0, fx1, fy1] = cab.flat;
  if (seeIn) {   // the recipe: the inside is a box one door thickness in from the outside, built only when a door shows it
    // guess 15: only behind the main doors; kept inside the flat of the front, so a round bigger than the door is thick pushes it in
    const wall = Math.max(t, r + 5);
    const x0 = Math.max(Math.min(...mains.map((d) => d.x0)) + t, fx0 + 5), x1 = Math.min(Math.max(...mains.map((d) => d.x1)) - t, fx1 - 5);
    const y0 = Math.min(...mains.map((d) => d.y0)) + t, y1 = Math.min(Math.max(...mains.map((d) => d.y1)) - t, fy1 - 5);
    inside = { x0, x1, y0, y1, z0: zBack + t, z1: zFront, wall };
    hole = outline(x0, x1, y0, y1, [20, 20, 20, 20], kHole);
    const lin = (v) => (p, f) => [T.liner[0] + (T.liner[2] - T.liner[0]) * f, v];
    shell.push(loft(ring(hole, inside.z0), ring(hole, zFront), lin(T.liner[1]), lin(T.liner[1] + 0.05), "liner", { inward: true }));
    shell.push(cap(hole, inside.z0, planar([T.liner[0], T.liner[1] + 0.055, T.liner[2], T.liner[3]], x0, x1, y0, y1)));
  }
  shell.push(cap([[fx0, 0], [fx1, 0], [fx1, fy1], [fx0, fy1]], zFront, planar(T.frame, -W / 2, W / 2, 0, H), { holes: hole ? [hole] : [] }));
  add("cabinet", shell);

  // ----- toe grille ----- guess 10: a see-through panel (map: grilles are cutout), set back level with the doors' backs
  add("toe grille", [quad(V(-W / 2 + 10, 0, zDoor), V(W / 2 - 10, 0, zDoor), V(W / 2 - 10, toe, zDoor), V(-W / 2 + 10, toe, zDoor), T.grille)], { see: true });

  // ----- doors, with their gaskets, handles and bins -----
  const markers = [];
  const handleOf = {};
  for (const d of doors) {
    const small = Math.min(r, G.smallRound), outerR = Math.max(r - S.cap, small);
    const radii = [small, small, d.atTop && d.x1 > W / 2 - 1 ? outerR : small, d.atTop && d.x0 < -W / 2 + 1 ? outerR : small];
    d.radii = radii;   // for the paint: the dark band round the door's front
    const b = kEdge ? bev : 0;
    const rings = [ring(outline(d.x0, d.x1, d.y0, d.y1, radii, k), zDoor)], front = planar(T.front, -W / 2, W / 2, 0, H);
    for (let i = 0; i <= kEdge; i++) { const a = kEdge ? (i / kEdge) * (Math.PI / 2) : Math.PI / 2; rings.push(ring(outline(d.x0, d.x1, d.y0, d.y1, radii, k, b * (1 - Math.cos(a))), zFace - b + b * Math.sin(a))); }
    const edgeUV = (v) => (p, f) => [T.edge[0] + (T.edge[2] - T.edge[0]) * f, v];
    const slab = [loft(rings[0], rings[1], edgeUV(T.edge[1]), edgeUV(T.edge[3]), "door")];
    // The door's flat sides take the edge's dark strip (recipe step 4: each door's own edges darkened). Its front round takes the
    // door's front, laid flat by where each point sits, so the paint can darken it only as far as the gap is wide (the spec and
    // recipe: the dark print belongs to the gap; the rest of the round keeps the door's color). A step that changes the round's
    // pieces stays on the same texels.
    for (let i = 1; i < rings.length - 1; i++) slab.push(loft(rings[i], rings[i + 1], front, front, "door"));
    const last = outline(d.x0, d.x1, d.y0, d.y1, radii, k, b).map((p, i) => { const q = outline(d.x0, d.x1, d.y0, d.y1, radii, k, bev)[i]; return [p[0], p[1], q[2] ?? q[0], q[3] ?? q[1]]; });
    slab.push(cap(last, zFace, front, { smooth: "door" }));
    slab.push(cap(outline(d.x0, d.x1, d.y0, d.y1, radii, k), zDoor, planar(T.backs, -W / 2, W / 2, 0, H, true), { back: true }));

    // gasket: the spec: a strip about 25 mm wide round the inside edge, closing the 10 mm gap. guess 11: flush with the door's edge
    const gOut = outline(d.x0, d.x1, d.y0, d.y1, radii, k, 0.5), gIn = outline(d.x0, d.x1, d.y0, d.y1, radii, k, S.gasket);
    const flatUV = (v) => (p, f) => [T.gasket[0] + (T.gasket[2] - T.gasket[0]) * f, v];
    const gasket = [loft(ring(gOut, zFront + 0.5), ring(gOut, zDoor), flatUV(T.gasket[1]), flatUV(T.gasket[3]), "strip")];
    gasket.push(loft(ring(gIn, zFront + 0.5), ring(gOut, zFront + 0.5), flatUV(T.gasket[1]), flatUV(T.gasket[3]), "face"));

    // handle: the shared details' 25 mm bar standing 50 mm off (guess 9: its shape and how far in from the edge). The recipe:
    // upright on a side door's opening edge, its middle at 1,050 mm when the door reaches it, else at the door's middle; across the
    // top of a drawer.
    const handle = [];
    const out = zFace + R.handleOut, h = d.y1 - d.y0;
    let len = Math.min(s["handle length"], (d.kind === "drawer" ? d.x1 - d.x0 : h) - 20);
    if (P.handle === "full-length pull") len = d.kind === "drawer" ? d.x1 - d.x0 - 20 : h;   // the spec: it takes its door's whole length
    if (d.kind === "drawer") {
      const cx = (d.x0 + d.x1) / 2, y = d.y1 - G.edgeIn - R.bar / 2;
      if (P.handle !== "recessed grip") {
        handle.push(...cuboid([cx - len / 2, cx + len / 2], [y, y + R.bar], [out - G.barDeep, out], T.handle));
        for (const x of [cx - len / 2 + 5, cx + len / 2 - 35]) handle.push(...cuboid([x, x + 30], [y + 3, y + R.bar - 3], [zFace, out - G.barDeep], T.handle, "front back"));
      }
      handleOf[d.name] = { x: cx - len / 2, y, w: len, h: R.bar };
    } else {
      const openX = d.hinge > 0 ? d.x0 : d.x1, x = openX + d.hinge * G.edgeIn;
      const mid = d.y0 <= R.handleMid && d.y1 >= R.handleMid ? R.handleMid : (d.y0 + d.y1) / 2;
      const Y0 = Math.max(d.y0, Math.min(mid - len / 2, d.y1 - len));
      const wide = P.handle === "latch handle" ? 35 : R.bar;
      if (P.handle !== "recessed grip") {
        handle.push(...cuboid([x - wide / 2, x + wide / 2], [Y0, Y0 + len], [out - G.barDeep, out], T.handle));
        if (P.handle === "latch handle") {   // guess 9: a lever on one big block at its top
          handle.push(...cuboid([x - 35, x + 35], [Y0 + len - 90, Y0 + len - 5], [zFace, out - G.barDeep], T.handle, "back"));
        } else {
          for (const y of [Y0 + 5, Y0 + len - 35]) handle.push(...cuboid([x - 9, x + 9], [y, y + 30], [zFace, out - G.barDeep], T.handle, "front back"));
        }
      }
      handleOf[d.name] = { x: x - R.bar / 2, y: Y0, w: R.bar, h: len };
    }

    // bins: the spec: three on the back of each side door, about 80 mm deep. guess 15: built only on a door that shows them, 90 tall
    const bins = [];
    if (opened.includes(d) && d.kind !== "drawer") {
      const x0 = d.x0 + t + 15, x1 = d.x1 - t - 15;
      for (const f of [0.18, 0.45, 0.72]) { const y = d.y0 + h * f; bins.push(cuboid([x0, x1], [y, y + 90], [zDoor - S.bin, zDoor - 0.5], T.bins, "front top")); }
    }

    // how this door is moved
    let matrix = null;
    const hx = d.hinge > 0 ? d.x1 : d.x0;
    const about = (p, ...turns) => turns.reduce((m, n) => m.multiply(n), new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
    if (opened.includes(d) && open) matrix = about(V(hx, 0, zFace), new THREE.Matrix4().makeRotationY(d.hinge * angle));
    if (opened.includes(d) && snapped) {
      // the spec: the bottom hinge breaks and the door hangs from the top one, swung a little open, its free bottom corner dropped.
      // guess 16: "a little" is 25 degrees, and the corner drops
      // until it nearly touches the floor
      const pivot = V(hx, d.y1, zFace), swing = new THREE.Matrix4().makeRotationY(d.hinge * THREE.MathUtils.degToRad(25));
      const corners = [d.x0, d.x1].flatMap((x) => [V(x, d.y0, zFace), V(x, d.y0, zDoor - (bins.length ? S.bin : 0))]);
      for (let deg = 0; deg <= 30; deg += 0.25) {
        const m = about(pivot, swing, new THREE.Matrix4().makeRotationZ(d.hinge * THREE.MathUtils.degToRad(deg)));
        if (Math.min(...corners.map((c) => c.clone().applyMatrix4(m).y)) < 5) break;
        matrix = m;
      }
    }
    d.matrix = matrix;
    add(d.name, slab, { matrix });
    add(`${d.name} gasket`, gasket, { matrix });
    if (handle.length) add(`${d.name} handle`, handle, { matrix });
    else {   // guess 9: a recessed grip is printed on the door; it leaves a marker so a click still finds the handle
      const hd = handleOf[d.name], at = V((hd.x + hd.w / 2), hd.y + hd.h / 2, zFace);
      if (matrix) at.applyMatrix4(matrix);
      markers.push(["handle", [at.x / 1000, at.y / 1000, at.z / 1000], d.part, d.name]);
    }
    bins.forEach((bn, i) => add(`${d.name} bin ${i + 1}`, bn, { matrix }));
  }
  if (P.handle === "full-length pull") delete s["handle length"];   // its door's length, not the size
  // The spec: the depth is for the default picks; a recessed grip builds shallower by the handle it takes away
  if (P.handle === "recessed grip") s.depth -= R.handleOut;

  // ----- the ice dispenser: a switch, so off unless turned on (template). The spec: a dark recess in its door, its middle 0.66 of
  // the height up, centered across the door. guess 23: printed dark on the door, not cut; kept 20 mm inside its door
  const ice = Rs.switches.includes("ice dispenser") && flipped["ice dispenser"] === true && s["ice dispenser width"] != null;
  let iceAt = null;
  if (ice) {
    const phrase = [...(facts.switches || []), ...(facts.variants?.[variant]?.switches || [])].find((x) => x.startsWith("ice dispenser")) || "";
    const host = /left main door/.test(phrase) ? doors.find((d) => d.role === "main door" && d.x0 < 0) : doors.find((d) => d.role === "freezer door");
    if (host) {
      const iw = s["ice dispenser width"], ih = s["ice dispenser height"], cx = (host.x0 + host.x1) / 2;
      const cy = Math.min(Math.max(S.dispenser * H, host.y0 + ih / 2 + 20), host.y1 - ih / 2 - 20);
      iceAt = { x: cx - iw / 2, y: cy - ih / 2, w: iw, h: ih, host };
      const at = V(cx, cy, zFace);
      if (host.matrix) at.applyMatrix4(host.matrix);
      markers.push(["ice dispenser", [at.x / 1000, at.y / 1000, at.z / 1000], host.part]);
    }
  }

  // ----- hinge covers ----- the spec: at the top and bottom corners on the hinge side, about 60 mm wide and 15 tall, inside the
  // height. guess 6: the top one sits in the 15 mm the top door leaves; the bottom one under the lowest door, in from the corner
  const covers = [], coverSpots = [];
  for (const side of [...new Set(doors.filter((d) => d.hinge).map((d) => d.hinge))]) {
    const list = doors.filter((d) => d.hinge === side);
    const hi = list.reduce((a, b) => (b.y1 > a.y1 ? b : a)), lo = list.reduce((a, b) => (b.y0 < a.y0 ? b : a));
    for (const [y0, y1, inset] of [[hi.y1, H, Math.max(r, 5)], [lo.y0 - S.cap, lo.y0, 10]]) {
      const c = S.coverW / 2, x = side * (W / 2 - inset - c);
      covers.push(...cuboid([x - c, x + c], [y0, y1], [zFront, zDoor + t * 0.6], T.trim, "back"));
      coverSpots.push([x - c, y0, S.coverW, y1 - y0]);
    }
  }
  if (!detail.coversPrinted) add("hinge covers", covers);

  // ----- the inside's shelves, drawers and freezer box -----
  if (seeIn) {
    const { x0, x1, y0, y1, z0 } = inside, zs = zFront - S.bin - 15;
    const glass = /glass/.test(P.shelves);
    if (Rs.loose.includes("crisper drawers")) {   // the spec: two side by side at the bottom of the inside
      const mid = (x0 + x1) / 2;
      [[x0 + 5, mid - 5], [mid + 5, x1 - 5]].forEach((x, i) => add(`crisper drawer ${i + 1}`, cuboid(x, [y0 + 5, y0 + S.crisper], [z0 + 5, zs], T.bins, "back bottom")));
    }
    let roof = y1;
    if (Rs.fixed.includes("freezer box")) {   // the spec: across the top of the inside, about half its width and a sixth of its height
      const w = (x1 - x0) * 0.5, bh = (y1 - y0) / 6, c = (x0 + x1) / 2, d = (zFront - z0) * S.freezerBox;   // the spec: two thirds of its depth. Its door shut
      roof = y1 - bh;
      add("freezer box", [...cuboid([c - w / 2, c + w / 2], [roof, y1 - 1], [z0 + 1, z0 + d], T.bins, "back top"), ...cuboid([c - w / 2 + 12, c + w / 2 - 12], [roof + 12, y1 - 14], [z0 + d, z0 + d + 12], T.trim, "back")]);
    }
    // the recipe: about one shelf every 300 mm of inside height, spaced evenly up it, above the crisper drawers. A wire shelf is a
    // see-through panel with no thickness; a glass one is glass.
    const count = Math.max(1, Math.round((y1 - y0) / R.shelfEvery)), base = y0 + S.crisper + 10;
    for (let i = 0; i < count; i++) {
      const y = base + ((roof - base) * i) / count;
      add(`shelf ${i + 1}`, [quad(V(x0 + 2, y, zs), V(x1 - 2, y, zs), V(x1 - 2, y, z0 + 2), V(x0 + 2, y, z0 + 2), glass ? T.glass : T.shelf)], { see: !glass, glass });
    }
  }

  // ----- condenser coil ----- the spec: a see-through grid where the coil pick puts it, coil width and height, inside the depth.
  // The spec: on the back, about 15 mm off it, centered across, from about 0.18 of the height up. Under the body it is hidden
  // behind the toe grille and its sizes go unused (the spec): not built.
  if (/back/.test(P.coil)) {
    const w = s["coil width"] / 2, a = H * S.coilFrom, b = a + s["coil height"], z = -D / 2;
    add("condenser coil", [quad(V(w, a, z), V(-w, a, z), V(-w, b, z), V(w, b, z), T.coil)], { see: true });
  } else { delete s["coil width"]; delete s["coil height"]; s.depth -= S.coilGap; }   // the spec: a coil under the body builds shallower

  // ----- damage that bends -----
  if (damage === "crushed from the side") {
    // guess 22: the right side is pushed in a fifth of the width, deepest just above the middle; the far side doesn't move
    for (const p of parts) p.geos = p.geos.map((g) => subdivide(g, 260, W / 2));   // only where it bends: the left side hardly moves
    for (const p of parts) for (const g of p.geos) {
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
        const up = Math.max(0, 1 - ((y - H * 0.55) / (H * 0.42)) ** 2);
        const across = THREE.MathUtils.clamp((x + W / 2) / W, 0, 1) ** 3;
        const deep = 1 - 0.4 * (z / (D / 2)) ** 2;
        a.setX(i, x - 0.2 * W * up * across * Math.max(0, deep));
      }
    }
  }

  // ----- texture and materials -----
  const texSize = spec.shared.classTable[cls].texture;
  const printed = detail.coversPrinted ? coverSpots : [];
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { s, doors, mains, P, printed, iceAt, handleOf, zones: tintsOf(facts, variant, chosen, tinted) }));
  // guess 19: one material for steel, plastic and rubber; see-through panels share the texture in a second, glass shelves a third
  const solid = new THREE.MeshStandardMaterial({ name: "painted steel, plastic and rubber", map: texture, roughness: 0.45, metalness: 0.1 });
  const mesh = new THREE.MeshStandardMaterial({ name: "see-through panels", map: texture, roughness: 0.6, metalness: 0.2, alphaTest: 0.35, side: THREE.DoubleSide });
  const glassMat = new THREE.MeshStandardMaterial({ name: "glass", map: texture, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.45, depthWrite: false });
  const group = new THREE.Group();
  group.name = "refrigerator";
  // The front's row lines, for outline editing (map part 6): each row's top and bottom edge at its middle, on the doors' face,
  // and the toe grille's top on the cabinet's.
  if (!damage) {
    const rowsAt = [...new Set(doors.map((d) => d.row))].map((i) => doors.filter((d) => d.row === i));
    group.userData.points = [
      ...rowsAt.flatMap((row) => {
        const d = row[0], x = (row[0].x0 + row.at(-1).x1) / 2, span = [row[0].x0 / 1000, row.at(-1).x1 / 1000];
        return [point(`${d.role} top`, "cabinet", "row", [x / 1000, d.y1 / 1000, zFace / 1000], { span }), point(`${d.role} bottom`, "cabinet", "row", [x / 1000, d.y0 / 1000, zFace / 1000], { span })];
      }),
      point("toe grille top", "cabinet", "row", [0, s["toe grille height"] / 1000, zFront / 1000], { span: [-W / 2000, W / 2000] }),
      // guess 24: where a size splits a row into columns (the side by side's freezer door, a share of the width), the line between
      // them is a point too, at its middle on the doors' face. Map part 6 names only row lines.
      ...rowsAt.filter((row) => row.length === 2 && row.some((d) => d.role === "freezer door")).map((row) => {
        const fz = row.find((d) => d.role === "freezer door"), x = fz.x0 < 0 ? fz.x1 + R.gap / 2 : fz.x0 - R.gap / 2;
        return point("freezer door side", "cabinet", "column", [x / 1000, (fz.y0 + fz.y1) / 2000, zFace / 1000], { span: [fz.y0 / 1000, fz.y1 / 1000] });
      }),
    ];
  }
  for (const p of parts) {
    if (!p.geos.length) continue;
    p.geos.forEach(metres);
    finish(p.geos);
    const m = new THREE.Mesh(mergeAll(p.geos), p.glass ? glassMat : p.see ? mesh : solid);
    m.name = p.name;
    group.add(m);
  }
  // A piece moved into the texture keeps its name where it was, so a click still finds it, and names the part it is printed over:
  // the hinge covers sit on the cabinet's front, the part named body (answer 4, agreed 2026-12-06).
  if (detail.coversPrinted && coverSpots.length) { const [x, y, w, h] = coverSpots[0]; group.add(marker("hinge covers", [(x + w / 2) / 1000, (y + h / 2) / 1000, zFront / 1000], "body")); }
  for (const [name, at, on, door] of markers) group.add(Object.assign(marker(name, at, on), door ? { name: `${door} handle` } : {}));

  const g = T.grille;
  return {
    group, canvas, texSize, named, material: Rs.material, sizes: s, state,
    frontUV: [(g[0] + g[2]) / 2, (g[1] + g[3]) / 2], frontMesh: "toe grille",
    freezerOf: Rs.defs["freezer door"]?.of, mainName: mains.at(-1).name, moved: opened[0] ? { name: opened[0].name, hinge: opened[0].hinge } : null,
    freezerName: doors.find((d) => d.role === "freezer door")?.name ?? null, handle: P.handle, ice: !!iceAt,
  };
}

// Splits every edge longer than `max` (mm), so a face can bend. Shared edges split the same way, so no cracks open.
function subdivide(g, max, W2 = Infinity) {
  let pos = [...g.attributes.position.array], uv = [...g.attributes.uv.array], idx = [...g.index.array];
  for (let pass = 0; pass < 5; pass++) {
    const mids = new Map(), next = [];
    const long = (a, b) => Math.max(pos[3 * a], pos[3 * b]) > -W2 / 2 && Math.hypot(pos[3 * a] - pos[3 * b], pos[3 * a + 1] - pos[3 * b + 1], pos[3 * a + 2] - pos[3 * b + 2]) > max;
    const mid = (a, b) => {
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      if (!mids.has(key)) {
        mids.set(key, pos.length / 3);
        for (let c = 0; c < 3; c++) pos.push((pos[3 * a + c] + pos[3 * b + c]) / 2);
        for (let c = 0; c < 2; c++) uv.push((uv[2 * a + c] + uv[2 * b + c]) / 2);
      }
      return mids.get(key);
    };
    let split = false;
    for (let t = 0; t < idx.length; t += 3) {
      const v = [idx[t], idx[t + 1], idx[t + 2]];
      const cut = [0, 1, 2].map((i) => long(v[i], v[(i + 1) % 3]));
      const n = cut.filter(Boolean).length;
      if (!n) { next.push(...v); continue; }
      split = true;
      if (n === 3) {
        const [a, b, c] = v, ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
        next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
        continue;
      }
      // turn the triangle so the first edge is cut and, with two cuts, the second too
      let s = n === 1 ? cut.indexOf(true) : (cut.indexOf(false) + 1) % 3;
      const [a, b, c] = [v[s], v[(s + 1) % 3], v[(s + 2) % 3]];
      const ab = mid(a, b);
      if (n === 1) next.push(a, ab, c, ab, b, c);
      else { const bc = mid(b, c); next.push(a, ab, c, ab, bc, c, ab, b, bc); }
    }
    idx = next;
    if (!split) break;
  }
  return geo(pos, uv, idx, g.userData.smooth);
}

function mergeAll(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...[...g.index.array].map((i) => i + base));
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
}

// Tints, written like picks (format 7): each zone's first color is the default. A variant's own tints replace the object's in those
// zones; a color chosen comes in `tints` (the browser's Texture panel), or among the picks by its zone's name, unless a pick has
// that name. guess 20: what each color word looks like; black gasket; dark door edges (recipe).
const COLOR = { white: "#e6e3da", pastel: "#a8d3cb", coppertone: "#8d5b3a", "harvest gold": "#c99a2e", avocado: "#6f7d3a", almond: "#e2d8c3", black: "#1f1e1d", chrome: "#c9ccd0" };
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(words).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");

function paint(ctx, n, { s, doors, mains, P, printed = [], iceAt, handleOf, zones }) {
  const tint = { body: zones.body, handles: zones.handles, trim: shade(zones.trim, 0.9), liner: shade(zones.liner, 1.03), gasket: "#222326", edge: "#2c2d30" };
  const fill = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  for (const r of [T.front, T.sides, T.top, T.frame]) fill(r, tint.body);
  fill(T.edge, tint.edge);
  fill(T.backs, tint.liner); fill(T.liner, tint.liner); fill(T.bins, "#d5dde0"); fill(T.gasket, tint.gasket); fill(T.handle, tint.handles); fill(T.trim, tint.trim); fill(T.under, "#3c3d40");
  fill(T.glass, "#9fb3b8");

  const W = s.width, H = s.height;
  // elevation spots, in mm on the front, into a rect of the layout
  const at = (r, x, y, w, h, color) => fill([r[0] + (r[2] - r[0]) * (x + W / 2) / W, r[1] + (r[3] - r[1]) * y / H, r[0] + (r[2] - r[0]) * (x + w + W / 2) / W, r[1] + (r[3] - r[1]) * (y + h) / H], color);
  // the cabinet's front, dark where it shows in the seams and behind the grille (recipe step 4)
  at(T.frame, -W / 2, 0, W, s["toe grille height"] + R.gap, "#161719");
  for (const d of doors) {
    if (d.y0 > s["toe grille height"] + R.gap + 1) at(T.frame, d.x0, d.y0 - R.gap - 8, d.x1 - d.x0, R.gap + 16, "#2c2d30");
    if (d.x1 < W / 2 - 1) at(T.frame, d.x1 - 8, d.y0, R.gap + 16, d.y1 - d.y0, "#2c2d30");
  }
  // Each door's front: dark only as far as the gap is wide, 4 mm in from its outline (the spec, must-have 2, and recipe step 4)
  const path = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const u = (T.front[0] + (T.front[2] - T.front[0]) * (x + W / 2) / W) * n, v = (T.front[1] + (T.front[3] - T.front[1]) * y / H) * n; i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }); ctx.closePath(); };
  for (const d of doors) {
    ctx.fillStyle = tint.edge; path(roundRect(d.x0, d.x1, d.y0, d.y1, d.radii, 8)); ctx.fill();
    ctx.fillStyle = tint.body; path(roundRect(d.x0, d.x1, d.y0, d.y1, d.radii, 8, R.gap)); ctx.fill();
  }
  for (const [x, y, w, h] of printed) at(T.frame, x, y, w, h, tint.trim);   // hinge covers moved into the texture (triangle steps, rule 1)
  if (iceAt) { at(T.front, iceAt.x, iceAt.y, iceAt.w, iceAt.h, "#3a3c40"); at(T.front, iceAt.x + 20, iceAt.y + 20, iceAt.w - 40, iceAt.h - 40, "#121315"); }
  if (P.handle === "recessed grip") for (const hd of Object.values(handleOf)) at(T.front, hd.x, hd.y, hd.w, hd.h, "#1c1d1f");

  // the maker's badge: "on the main door near the top, the left one of two". guess 21: 25 mm letters, 120 mm down, centered
  const m = mains[0], cx = (m.x0 + m.x1) / 2, cy = m.y1 - 120;
  const pxX = (T.front[2] - T.front[0]) * n / W, pxY = (T.front[3] - T.front[1]) * n / H;
  ctx.fillStyle = "#43464b";
  ctx.font = `700 ${Math.round(25 * pxY * 1.35)}px sans-serif`;
  ctx.save(); ctx.translate((T.front[0] * n) + (cx + W / 2) * pxX, T.front[1] * n + cy * pxY); ctx.scale(pxX / pxY, 1); upright(ctx, "PROBE", 0, 0); ctx.restore();

  // see-through panels: only the bars are painted, the rest stays clear
  const clear = ([u0, v0, u1, v1]) => ctx.clearRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n);
  const bars = (r, color, across, up, wa, wu) => {
    clear(r);
    const [u0, v0, u1, v1] = r, w = (u1 - u0) * n, h = (v1 - v0) * n;
    ctx.fillStyle = color;
    for (let i = 0; i <= across; i++) ctx.fillRect(u0 * n + (w - wa * w) * (i / across), v0 * n, wa * w, h);
    for (let i = 0; i <= up; i++) ctx.fillRect(u0 * n, v0 * n + (h - wu * h) * (i / up), w, wu * h);
  };
  bars(T.grille, tint.trim, 24, 1, 0.018, 0.22);   // toe grille: a strip with a row of upright slots
  bars(T.coil, "#1d1e20", 7, 14, 0.025, 0.028);    // coil: guess 12: its grid, tubes across and thinner wires up
  bars(T.shelf, "#a9b0b5", 12, 5, 0.025, 0.04);
}

// Measures the sizes the spec names, from the mesh alone. The door angle is in degrees, read from the open door's own lie: the long
// axis of its points seen from above, turned toward its hinge side, so checked within 1 degree.
export function measure(model) {
  const { group, state, freezerName, mainName, freezerOf, moved, handle } = model, out = {};
  const part = (name) => { const m = group.getObjectByName(name); return m ? box(m) : null; };
  const cab = part("cabinet"), all = box(group);
  out.width = { value: (cab.max.x - cab.min.x) * 1000, part: "cabinet" };
  out.height = { value: (cab.max.y - cab.min.y) * 1000, part: "cabinet" };
  const P = points(group, (o) => o.name === "cabinet");
  const edge = Math.max(...P.filter((p) => Math.abs(Math.abs(p.x) - cab.max.x) < 1e-6).map((p) => p.y));
  out["edge round"] = { value: (cab.max.y - edge) * 1000, part: "cabinet's top edges, seen from the front" };
  out["toe grille height"] = { value: (part("toe grille").max.y - part("toe grille").min.y) * 1000 };
  const coil = part("condenser coil");
  if (coil) { out["coil width"] = { value: (coil.max.x - coil.min.x) * 1000, part: "condenser coil" }; out["coil height"] = { value: (coil.max.y - coil.min.y) * 1000, part: "condenser coil" }; }
  if (state === "closed") {
    out.depth = { value: (all.max.z - all.min.z) * 1000, part: "coil to handle" };
    const d = part(mainName);
    out["door thickness"] = { value: (d.max.z - d.min.z) * 1000, part: mainName };
    if (freezerName) {
      const f = part(freezerName);
      out["freezer door"] = { value: (freezerOf === "width" ? f.max.x - f.min.x : f.max.y - f.min.y) * 1000, part: `${freezerName}, its ${freezerOf === "width" ? "width" : "height"}` };
    }
    const h = part(`${mainName} handle`);
    if (h && handle !== "full-length pull" && group.getObjectByName(`${mainName} handle`).isMesh) out["handle length"] = { value: (h.max.y - h.min.y) * 1000, part: `${mainName} handle` };
  } else if (moved && /open/.test(state)) {
    const pts = points(group, (o) => o.name === moved.name), mx = pts.reduce((a, p) => a + p.x, 0) / pts.length, mz = pts.reduce((a, p) => a + p.z, 0) / pts.length;
    let xx = 0, zz = 0, xz = 0;
    for (const p of pts) { xx += (p.x - mx) ** 2; zz += (p.z - mz) ** 2; xz += (p.x - mx) * (p.z - mz); }
    let a = THREE.MathUtils.radToDeg(0.5 * Math.atan2(2 * xz, xx - zz));   // the long axis, -90 to 90 degrees from x
    a = ((a % 180) + 180) % 180;
    out["door angle"] = { value: moved.hinge > 0 ? 180 - a : a, part: `${moved.name}, in degrees` };
  }
  return out;
}

// Sizes that can't fit together. Used by the range test, on the object's own layout.
export function fits(spec, given) {
  const { sizes: s, defs } = resolve(spec.facts, null, given);
  const problems = [];
  const doors = doorsOf(s, defs, spec.facts.shape.layout.front, 1);
  for (const d of doors) {
    const h = d.y1 - d.y0;
    if (s["handle length"] > h) problems.push(`handle (${s["handle length"].toFixed(0)} mm) is longer than the ${d.name} (${h.toFixed(0)} mm)`);
  }
  // the recipe puts the inside one door thickness in from the outside; a round bigger than that cuts into the opening
  if (s["edge round"] > s["door thickness"]) problems.push(`the edge round (${s["edge round"]} mm) is more than a door thickness (${s["door thickness"]} mm): the inside's opening, a door thickness in, cuts into the round corners`);
  const body = s.depth - s["door thickness"] - S.seam - R.handleOut - S.coilGap;
  if (body < 2 * s["edge round"]) problems.push(`the body is only ${body} mm deep`);
  if (s["coil height"] + S.coilFrom * s.height > s.height - s["edge round"]) problems.push("the coil reaches the top's round");
  return problems;
}

// Named parts, by the layout's front line and the part phrases; repeats numbered from the front left. Each door's gasket is a door
// gasket and its handle a handle; the cabinet is the body.
const PART_OF = (n) => {
  let m;
  if (n === "cabinet") return "body";
  if ((m = /^main door (left|right)$/.exec(n))) return ["main door", m[1]];
  if ((m = /^(.*door(?: left| right)?) gasket$/.exec(n))) return ["door gasket", m[1]];
  if ((m = /^(.*door(?: left| right)?) handle$/.exec(n))) return ["handle", m[1]];
  if (/ bin \d+$/.test(n)) return ["door bin", n];
  if ((m = /^(crisper drawer|shelf) (\d+)$/.exec(n))) return [m[1], m[2]];
  return n;
};

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
