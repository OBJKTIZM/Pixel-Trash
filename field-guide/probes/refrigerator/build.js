// Probe: refrigerator. Builds every variant and state, plus two damages, from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, finish, points, box, canvasTexture, upright, nameParts, point, detailAt, marker } from "../tools/probe.js";

export const damages = ["snapped", "crushed from the side"];   // snapped is the fridge's own; crushed bends every face
export const showcase = ["side by side", "french door", "early single door"];   // which variants get their own shots

// Triangle steps, in the shared lists' order. The fridge has no round parts, so rules 3 and 6 have nothing to take or give.
// Rule 4 has nothing: the inside is one band deep already, its fewest; its corners follow the rounds of rule 5.
// The cabinet's top edge never goes hard: the edge round is a size the mesh carries. The early fridge's soft top is a must-have,
// so it keeps two segments.
export const ladder = {
  down: [
    { rule: 1, what: "the hinge covers move into the texture, printed on the cabinet's front", set: { coversPrinted: true } },
    { rule: 2, what: "a big top round (50 mm or more) drops from 4 segments to 2", set: { bigRound: 2 } },
    { rule: 5, what: "the doors' front edges and every round under 50 mm become one flat bevel", set: { smallRound: 1, doorEdge: 1 } },
    { rule: 5, what: "the doors' front edges become hard edges, the round left to the normal map", set: { doorEdge: 0 } },
  ],
  up: [
    { rule: 5, what: "the doors' front edges get a quarter of the class's top side count in rings: 6 on a large fridge, 4 on a medium one", set: { edgeUp: true } },
    { rule: 5, what: "the cabinet's top round and the doors' corners get the same count of segments", set: { roundUp: true } },
  ],
};

// Guessed measures, in mm. Each is a gap in the spec.
const G = {
  seam: 10,           // guess 3: the gap between doors, and between a door and the body, where the gasket sits
  cap: 15,            // guess 6: the top door stops this far below the top; the top hinge cover fills it
  handleOut: 45,      // guess 2: how far a handle stands out from its door (counted in the depth)
  bar: 25, barDeep: 20,   // guess 9: a bar handle's width and thickness
  edgeIn: 45,         // guess 9: a handle's middle, in from the door's opening edge
  coilGap: 15,        // guess 12: the coil stands this far behind the back, and counts in the depth
  wall: 45, back: 60, // guess 15: the cabinet's side walls and back wall, seen with a door open
  bin: 80,            // guess 15: how far a door bin sticks in from its door
  smallRound: 15,     // guess 5: the round on door corners that don't follow the cabinet's top
};

// The texture layout: [u0, v0, u1, v1]. guess 18: gaps between parts.
const T = {
  front: [0.005, 0.30, 0.36, 0.995],    // door fronts, laid out as seen from the front
  backs: [0.37, 0.30, 0.55, 0.65],      // door insides, laid out the same way
  liner: [0.37, 0.66, 0.55, 0.995],
  rear: [0.56, 0.30, 0.82, 0.80],       // the cabinet's back
  frame: [0.56, 0.81, 0.82, 0.995],     // the cabinet's front face, behind the doors
  sides: [0.83, 0.30, 0.995, 0.995],    // sides and top
  edge: [0.005, 0.255, 0.49, 0.29], gasket: [0.505, 0.255, 0.60, 0.29], handle: [0.61, 0.255, 0.75, 0.29],
  trim: [0.76, 0.255, 0.85, 0.29], under: [0.86, 0.255, 0.995, 0.29],
  grille: [0.005, 0.185, 0.49, 0.245], coil: [0.005, 0.005, 0.20, 0.175], shelf: [0.21, 0.005, 0.41, 0.175], bins: [0.42, 0.005, 0.60, 0.175],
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
  const W = s.width, top = s.height - G.cap, bottom = s["toe grille height"] + G.seam;
  const byHeight = defs["freezer door"].of === "height";
  const room = top - bottom - G.seam * (rows.length - 1);
  const doors = [];
  let y1 = top;
  rows.forEach((row, i) => {
    const hasFreezer = row.some((c) => c.name === "freezer door");
    // guess 4: "freezer door" of height is the freezer door's own height; the other row takes what is left
    const h = rows.length === 1 ? room : hasFreezer && byHeight ? s["freezer door"] : room - s["freezer door"];
    let x0 = -W / 2;
    row.forEach((c, j) => {
      const w = row.length === 1 ? W : c.name === "freezer door" && !byHeight ? s["freezer door"]
        : row.some((d) => d.name === "freezer door") && !byHeight ? W - G.seam - s["freezer door"] : (W - G.seam) / 2;
      const two = row.length === 2;
      const hinge = c.kind === "drawer" ? 0 : two ? (j === 0 ? -1 : 1) : hingeSide;   // guess 7: with two doors in a row, each hinges on the outside
      const name = row.filter((d) => d.name === c.name).length === 2 ? `${c.name} ${j === 0 ? "left" : "right"}` : c.name;
      doors.push({ name, role: c.name, kind: c.kind, x0, x1: x0 + w, y0: y1 - h, y1, hinge, row: i, rows: rows.length, atTop: i === 0 });
      x0 += w + G.seam;
    });
    y1 -= h + G.seam;
  });
  return doors;
}

// guess 8: picks the spec leaves open take the first choice, except the handle: a latch for a variant whose era ends by the 1950s.
// guess 23: the ice dispenser switch stays off: the spec gives it no size, place or shape.
function picksFor(facts, variant, words = {}) {
  const { era } = resolve(facts, variant);
  const old = /to (early |mid |late )?19[345]0s$/.test(era);
  const p = { handle: old ? "latch handle" : "bar handle", hinge: 1, shelves: "wire", finish: "painted", coil: "on the back" };
  // Picks given, in the spec's words, win over these guesses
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
// With uvK, a finer round (triangle steps, going up) gives each point a third and fourth number: where it falls on the round
// of uvK segments, so the texture covers just what it covered before.
function roundRect(x0, x1, y0, y1, radii, k, inset = 0, uvK = 0) {
  const out = [], a0 = x0 + inset, a1 = x1 - inset, b0 = y0 + inset, b1 = y1 - inset;
  const corners = [[a0, b0, 1, 1, 180], [a1, b0, -1, 1, 270], [a1, b1, -1, -1, 0], [a0, b1, 1, -1, 90]];
  const coarse = uvK && k > uvK && k % uvK === 0;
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

const metres = (g) => { g.scale(0.001, 0.001, 0.001); return g; };

// ---------- The fridge ----------

function buildModel(spec, { variant, state = "closed", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, step = 0 }) {
  const facts = spec.facts;
  const detail = detailAt(ladder, step);
  const R = resolve(facts, variant, picks, { picks: chosen, switches: flipped });
  const s = R.sizes, named = [];
  const cls = spec.classes[variant]?.class ?? "large";
  const P = picksFor(facts, variant, R.picks);
  const W = s.width, H = s.height, D = s.depth, t = s["door thickness"], toe = s["toe grille height"], r = s["edge round"];
  // guess 2: depth is overall, from the coil at the back to the front of the handles
  const zBack = -D / 2 + G.coilGap, zFront = D / 2 - G.handleOut - t - G.seam;   // the cabinet
  const zDoor = zFront + G.seam, zFace = zDoor + t;                                 // a door's back and front
  const kBase = r >= 50 ? 4 : 2;                                                    // guess 5: segments per quarter round
  const kUp = Math.max(kBase, spec.shared.classTable[cls].sides.at(-1) / 4);   // going up: a quarter of the class's top count, as the recipe's rounds
  let k = detail.roundUp ? kUp : kBase;
  if (r >= 50 && detail.bigRound) k = detail.bigRound;   // step guess: the big round's 2 segments still read as round from 3 m
  if (r < 50 && detail.smallRound) k = detail.smallRound;
  const kEdge = detail.edgeUp ? kUp : detail.doorEdge ?? kBase;                     // rings round a door's front edge
  // step guess: the inside's opening keeps its corners going down; fewer would uncover texels of the cabinet's front
  const kHole = detail.roundUp ? k : kBase;
  const outline = (x0, x1, y0, y1, radii, kk, inset = 0) => roundRect(x0, x1, y0, y1, radii, kk, inset, kk > kBase ? kBase : 0);
  const doors = doorsOf(s, R.defs, layoutOf(facts, variant), P.hinge);

  const open = state === "door open", snapped = damage === "snapped";
  const mains = doors.filter((d) => d.role === "main door");
  const moved = mains.at(-1);                       // guess 13: "door open" and "snapped" move the main door; of two, the right one
  const seeIn = open || snapped;

  const parts = [];   // { name, geos, see }
  const add = (name, geos, { see = false, matrix } = {}) => { if (matrix) geos.forEach((g) => g.applyMatrix4(matrix)); parts.push({ name, geos, see }); };

  // ----- cabinet -----
  const top = outline(-W / 2, W / 2, 0, H, [0.5, 0.5, r, r], k);
  // the walls from the bottom right, over the rounded top, to the bottom left: the bottom corners stay square
  const path = [[W / 2, 0], ...top.slice(2 * (k + 1)), [-W / 2, 0]];
  const sideUV = (z) => (p, f) => [T.sides[0] + (T.sides[2] - T.sides[0]) * ((z - zBack) / (zFront - zBack)), T.sides[1] + (T.sides[3] - T.sides[1]) * f];
  const shell = [loft(ring(path, zBack), ring(path, zFront), sideUV(zBack), sideUV(zFront), "wall", { closed: false })];
  shell.push(quad(V(-W / 2, 0, zBack), V(W / 2, 0, zBack), V(W / 2, 0, zFront), V(-W / 2, 0, zFront), T.under));
  shell.push(cap(path, zBack, planar(T.rear, -W / 2, W / 2, 0, H, true), { back: true }));
  let hole = null, inside = null;
  if (seeIn) {   // guess 15: the inside is modeled only when a door shows it, and only the main part
    const x0 = Math.min(...mains.map((d) => d.x0)) + G.wall, x1 = Math.max(...mains.map((d) => d.x1)) - G.wall;
    const y0 = Math.min(...mains.map((d) => d.y0)) + G.wall, y1 = Math.max(...mains.map((d) => d.y1)) - G.wall;
    const hr = Math.max(r - G.wall, 20);
    const touches = mains.some((d) => d.atTop);
    inside = { x0, x1, y0, y1, z0: zBack + G.back, z1: zFront };
    hole = outline(x0, x1, y0, y1, [20, 20, touches ? hr : 20, touches ? hr : 20], kHole);
    const lin = (v) => (p, f) => [T.liner[0] + (T.liner[2] - T.liner[0]) * f, v];
    shell.push(loft(ring(hole, inside.z0), ring(hole, zFront), lin(T.liner[1]), lin(T.liner[1] + 0.12), "liner", { inward: true }));
    shell.push(cap(hole, inside.z0, planar([T.liner[0], T.liner[1] + 0.13, T.liner[2], T.liner[3]], x0, x1, y0, y1)));
  }
  shell.push(cap(path, zFront, planar(T.frame, -W / 2, W / 2, 0, H), { holes: hole ? [hole] : [] }));
  add("cabinet", shell);

  // ----- toe grille ----- guess 10: a see-through panel (map: grilles are cutout), set back level with the doors' backs
  add("toe grille", [quad(V(-W / 2 + 10, 0, zDoor), V(W / 2 - 10, 0, zDoor), V(W / 2 - 10, toe, zDoor), V(-W / 2 + 10, toe, zDoor), T.grille)], { see: true });

  // ----- doors, with their gaskets, handles and bins -----
  for (const d of doors) {
    const small = Math.min(r, G.smallRound), outerR = Math.max(r - G.cap, small);
    const radii = [small, small, d.atTop && d.x1 > W / 2 - 1 ? outerR : small, d.atTop && d.x0 < -W / 2 + 1 ? outerR : small];
    const bev = kEdge ? Math.min(r, t * 0.8) : 0;                                 // guess 5: the front edge rounds as far as the door's thickness lets it
    const rings = [ring(outline(d.x0, d.x1, d.y0, d.y1, radii, k), zDoor)], front = planar(T.front, -W / 2, W / 2, 0, H);
    for (let i = 0; i <= kEdge; i++) { const a = kEdge ? (i / kEdge) * (Math.PI / 2) : Math.PI / 2; rings.push(ring(outline(d.x0, d.x1, d.y0, d.y1, radii, k, bev * (1 - Math.cos(a))), zFace - bev + bev * Math.sin(a))); }
    const edgeUV = (v) => (p, f) => [T.edge[0] + (T.edge[2] - T.edge[0]) * f, v];
    const slab = [loft(rings[0], rings[1], edgeUV(T.edge[1]), edgeUV(T.edge[3]), "door")];
    for (let i = 1; i < rings.length - 1; i++) slab.push(loft(rings[i], rings[i + 1], front, front, "door"));
    const last = outline(d.x0, d.x1, d.y0, d.y1, radii, k, bev);
    slab.push(cap(last, zFace, front, { smooth: "door" }));
    slab.push(cap(outline(d.x0, d.x1, d.y0, d.y1, radii, k), zDoor, planar(T.backs, -W / 2, W / 2, 0, H, true), { back: true }));

    // gasket: guess 11: a strip 25 mm wide, flush with the door's edge, filling the seam between door and body
    const gOut = outline(d.x0, d.x1, d.y0, d.y1, radii, k, 0.5), gIn = outline(d.x0, d.x1, d.y0, d.y1, radii, k, 25);
    const flatUV = (v) => (p, f) => [T.gasket[0] + (T.gasket[2] - T.gasket[0]) * f, v];
    const gasket = [loft(ring(gOut, zFront + 0.5), ring(gOut, zDoor), flatUV(T.gasket[1]), flatUV(T.gasket[3]), "strip")];
    gasket.push(loft(ring(gIn, zFront + 0.5), ring(gOut, zFront + 0.5), flatUV(T.gasket[1]), flatUV(T.gasket[3]), "face"));

    // handle: guess 9
    const handle = [];
    const out = zFace + G.handleOut;
    if (d.kind === "drawer") {
      const len = Math.min(s["handle length"], d.x1 - d.x0 - 80), cx = (d.x0 + d.x1) / 2, y = d.y1 - G.edgeIn - G.bar / 2;
      handle.push(...cuboid([cx - len / 2, cx + len / 2], [y, y + G.bar], [out - G.barDeep, out], T.handle));
      for (const x of [cx - len / 2 + 5, cx + len / 2 - 35]) handle.push(...cuboid([x, x + 30], [y + 3, y + G.bar - 3], [zFace, out - G.barDeep], T.handle, "front back"));
    } else {
      const len = Math.min(s["handle length"], d.y1 - d.y0 - 80);
      const openX = d.hinge > 0 ? d.x0 : d.x1, x = openX + d.hinge * G.edgeIn;
      // near the seam with the other row; on a full-height door, 55% up
      const y0 = d.rows === 1 ? d.y0 + (d.y1 - d.y0) * 0.55 - len / 2 : d.atTop ? d.y0 + 40 : d.y1 - 40 - len;
      const Y0 = Math.max(d.y0 + 40, Math.min(y0, d.y1 - 40 - len));
      const wide = P.handle === "latch handle" ? 35 : G.bar;
      handle.push(...cuboid([x - wide / 2, x + wide / 2], [Y0, Y0 + len], [out - G.barDeep, out], T.handle));
      if (P.handle === "latch handle") {   // a lever on one big block at its top, reaching to the door's edge
        const bx = [x - 35, x + 35];
        handle.push(...cuboid(bx, [Y0 + len - 90, Y0 + len - 5], [zFace, out - G.barDeep], T.handle, "back"));
      } else {
        for (const y of [Y0 + 5, Y0 + len - 35]) handle.push(...cuboid([x - 9, x + 9], [y, y + 30], [zFace, out - G.barDeep], T.handle, "front back"));
      }
    }

    // bins: guess 15: three on the moved door's inside, only when seen
    const bins = [];
    if (seeIn && d === moved) {
      const x0 = d.x0 + G.wall + 15, x1 = d.x1 - G.wall - 15, h = d.y1 - d.y0;
      for (const f of [0.18, 0.45, 0.72]) { const y = d.y0 + h * f; bins.push(cuboid([x0, x1], [y, y + 90], [zDoor - G.bin, zDoor - 0.5], T.bins, "front top")); }
    }

    // how this door is moved
    let matrix = null;
    const hx = d.hinge > 0 ? d.x1 : d.x0;
    const about = (p, ...turns) => turns.reduce((m, n) => m.multiply(n), new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
    if (d === moved && open) matrix = about(V(hx, 0, zFace), new THREE.Matrix4().makeRotationY(d.hinge * Math.PI / 2));   // guess 14: open 90 degrees
    if (d === moved && snapped) {
      // guess 16: the bottom hinge breaks; the door hangs from the top one, swung 25 degrees, its free edge dropped until it nearly touches the floor
      const pivot = V(hx, d.y1, zFace), swing = new THREE.Matrix4().makeRotationY(d.hinge * THREE.MathUtils.degToRad(25));
      const corners = [d.x0, d.x1].flatMap((x) => [V(x, d.y0, zFace), V(x, d.y0, zDoor - (bins.length ? G.bin : 0))]);
      for (let deg = 0; deg <= 30; deg += 0.25) {
        const m = about(pivot, swing, new THREE.Matrix4().makeRotationZ(d.hinge * THREE.MathUtils.degToRad(deg)));
        if (Math.min(...corners.map((c) => c.clone().applyMatrix4(m).y)) < 5) break;
        matrix = m;
      }
    }
    add(d.name, slab, { matrix });
    add(`${d.name} gasket`, gasket, { matrix });
    add(`${d.name} handle`, handle, { matrix });
    bins.forEach((b, i) => add(`${d.name} bin ${i + 1}`, b, { matrix }));
  }

  // ----- hinge covers ----- guess 6: at the fridge's top and bottom corners on each hinged side, 60 mm wide, 15 tall
  const covers = [], coverSpots = [];
  for (const side of [...new Set(doors.filter((d) => d.hinge).map((d) => d.hinge))]) {
    const list = doors.filter((d) => d.hinge === side);
    const hi = list.reduce((a, b) => (b.y1 > a.y1 ? b : a)), lo = list.reduce((a, b) => (b.y0 < a.y0 ? b : a));
    for (const [y0, y1, inset] of [[hi.y1, H, Math.max(r, 5)], [lo.y0 - G.cap, lo.y0, 10]]) {
      const x = side * (W / 2 - inset - 30);
      covers.push(...cuboid([x - 30, x + 30], [y0, y1], [zFront, zDoor + t * 0.6], T.trim, "back"));
      coverSpots.push([x - 30, y0, 60, y1 - y0]);
    }
  }
  if (!detail.coversPrinted) add("hinge covers", covers);

  // ----- the inside's shelves, drawers and freezer box -----
  if (seeIn) {
    const { x0, x1, y0, y1, z0 } = inside, zs = zFront - G.bin - 15;
    const crisper = 190;
    if (R.loose.includes("crisper drawers")) {
      const mid = (x0 + x1) / 2;
      [[x0 + 5, mid - 5], [mid + 5, x1 - 5]].forEach((x, i) => add(`crisper drawer ${i + 1}`, cuboid(x, [y0 + 5, y0 + crisper], [z0 + 5, zs], T.bins, "back bottom")));
    }
    let roof = y1;
    if (R.fixed.includes("freezer box")) {   // guess 17: 60% of the inside's width, 230 tall, 65% of its depth, hung at the top, its door shut
      const w = (x1 - x0) * 0.6, d = (zFront - z0) * 0.65, bh = 230, c = (x0 + x1) / 2;
      roof = y1 - bh;
      add("freezer box", [...cuboid([c - w / 2, c + w / 2], [roof, y1 - 1], [z0 + 1, z0 + d], T.bins, "back top"), ...cuboid([c - w / 2 + 12, c + w / 2 - 12], [roof + 12, y1 - 14], [z0 + d, z0 + d + 12], T.trim, "back")]);
    }
    for (let i = 0; i < 3; i++) {   // three shelves, evenly spaced above the drawers. A wire shelf is a see-through panel with no thickness
      const y = y0 + crisper + 10 + ((roof - y0 - crisper - 10) * i) / 3;
      add(`shelf ${i + 1}`, [quad(V(x0 + 2, y, zs), V(x1 - 2, y, zs), V(x1 - 2, y, z0 + 2), V(x0 + 2, y, z0 + 2), T.shelf)], { see: true });
    }
  }

  // ----- coil ----- guess 12: a see-through panel behind the back, 70% of the width and 60% of the height
  if (P.coil === "on the back") {
    const w = W * 0.35, a = H * 0.18, b = H * 0.78, z = -D / 2;
    add("coil", [quad(V(w, a, z), V(-w, a, z), V(-w, b, z), V(w, b, z), T.coil)], { see: true });
  }

  // ----- damage that bends -----
  if (damage === "crushed from the side") {
    // guess 22: the right side is pushed in a fifth of the width, deepest just above the middle; the far side doesn't move
    for (const p of parts) p.geos = p.geos.map((g) => subdivide(g, 260));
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
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { s, doors, mains, P, printed }));
  // guess 19: one material for steel, plastic and rubber; the see-through panels share the texture in a second material, as the shared lists allow
  const solid = new THREE.MeshStandardMaterial({ name: "painted steel, plastic and rubber", map: texture, roughness: 0.45, metalness: 0.1 });
  const mesh = new THREE.MeshStandardMaterial({ name: "see-through panels", map: texture, roughness: 0.6, metalness: 0.2, alphaTest: 0.35, side: THREE.DoubleSide });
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
    ];
  }
  for (const p of parts) {
    if (!p.geos.length) continue;
    p.geos.forEach(metres);
    finish(p.geos);
    const m = new THREE.Mesh(mergeAll(p.geos), p.see ? mesh : solid);
    m.name = p.name;
    group.add(m);
  }
  // a piece moved into the texture keeps its name where it was, so a click still finds it
  if (detail.coversPrinted && coverSpots.length) { const [x, y, w, h] = coverSpots[0]; group.add(marker("hinge covers", [(x + w / 2) / 1000, (y + h / 2) / 1000, zFront / 1000])); }

  const g = T.grille;
  return {
    group, canvas, texSize, named, material: R.material, sizes: s, state,
    frontUV: [(g[0] + g[2]) / 2, (g[1] + g[3]) / 2], frontMesh: "toe grille",
    freezerOf: R.defs["freezer door"].of, mainName: moved.name, freezerName: doors.find((d) => d.role === "freezer door")?.name ?? null, handle: P.handle,
  };
}

// Splits every edge longer than `max` (mm), so a face can bend. Shared edges split the same way, so no cracks open.
function subdivide(g, max) {
  let pos = [...g.attributes.position.array], uv = [...g.attributes.uv.array], idx = [...g.index.array];
  for (let pass = 0; pass < 5; pass++) {
    const mids = new Map(), next = [];
    const long = (a, b) => Math.hypot(pos[3 * a] - pos[3 * b], pos[3 * a + 1] - pos[3 * b + 1], pos[3 * a + 2] - pos[3 * b + 2]) > max;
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

// guess 20: tints and art are placeholders: white body, bright metal handles, gray trim, white liner, black gasket.
function paint(ctx, n, { s, doors, mains, P, printed = [] }) {
  const tint = { body: "#e6e3da", handles: "#8e959b", trim: "#6b6f74", liner: "#eef1f0", gasket: "#222326" };
  const fill = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  for (const r of [T.front, T.sides, T.rear, T.edge, T.frame]) fill(r, tint.body);
  fill([T.backs[0], T.backs[1], T.backs[2], T.backs[3]], tint.liner);
  fill(T.liner, tint.liner); fill(T.bins, "#d5dde0"); fill(T.gasket, tint.gasket); fill(T.handle, tint.handles); fill(T.trim, tint.trim); fill(T.under, "#3c3d40");

  const W = s.width, H = s.height;
  // elevation spots, in mm on the front, into a rect of the layout
  const at = (r, x, y, w, h, color) => fill([r[0] + (r[2] - r[0]) * (x + W / 2) / W, r[1] + (r[3] - r[1]) * y / H, r[0] + (r[2] - r[0]) * (x + w + W / 2) / W, r[1] + (r[3] - r[1]) * (y + h) / H], color);
  // the cabinet's front, dark where it shows in the seams and behind the grille
  at(T.frame, -W / 2, 0, W, s["toe grille height"] + G.seam, "#161719");
  for (const d of doors) {
    if (d.y0 > s["toe grille height"] + G.seam + 1) at(T.frame, d.x0, d.y0 - G.seam - 8, d.x1 - d.x0, G.seam + 16, "#2c2d30");
    if (d.x1 < W / 2 - 1) at(T.frame, d.x1 - 8, d.y0, G.seam + 16, d.y1 - d.y0, "#2c2d30");
  }
  for (const [x, y, w, h] of printed) at(T.frame, x, y, w, h, tint.trim);   // hinge covers moved into the texture (triangle steps, rule 1)

  // the maker's badge: "on the main door near the top". guess 21: 25 mm letters, 120 mm down, centered; of two main doors, the left one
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
  // toe grille: a strip with a row of upright slots
  bars(T.grille, tint.trim, 24, 1, 0.018, 0.22);
  // coil: guess 12: a grid of tubes across and thinner wires up
  bars(T.coil, "#1d1e20", 7, 14, 0.025, 0.028);
  bars(T.shelf, "#a9b0b5", 12, 5, 0.025, 0.04);
}

// Measures the sizes the spec names, from the mesh alone.
export function measure(model) {
  const { group, state, freezerName, mainName, freezerOf } = model, out = {};
  const part = (name) => { const m = group.getObjectByName(name); return m ? box(m) : null; };
  const cab = part("cabinet"), all = box(group);
  out.width = { value: (cab.max.x - cab.min.x) * 1000, part: "cabinet" };
  out.height = { value: (cab.max.y - cab.min.y) * 1000, part: "cabinet" };
  const P = points(group, (o) => o.name === "cabinet");
  const edge = Math.max(...P.filter((p) => Math.abs(Math.abs(p.x) - cab.max.x) < 1e-6).map((p) => p.y));
  out["edge round"] = { value: (cab.max.y - edge) * 1000, part: "cabinet's top corners, seen from the front" };
  out["toe grille height"] = { value: (part("toe grille").max.y - part("toe grille").min.y) * 1000 };
  if (state === "closed") {
    out.depth = { value: (all.max.z - all.min.z) * 1000, part: "coil to handle" };
    const d = part(mainName);
    out["door thickness"] = { value: (d.max.z - d.min.z) * 1000, part: mainName };
    if (freezerName) {
      const f = part(freezerName);
      out["freezer door"] = { value: (freezerOf === "width" ? f.max.x - f.min.x : f.max.y - f.min.y) * 1000, part: `${freezerName}, its ${freezerOf === "width" ? "width" : "height"}` };
    }
    const h = part(`${mainName} handle`);
    out["handle length"] = { value: (h.max.y - h.min.y) * 1000, part: `${mainName} handle` };
  }
  return out;
}

// Sizes that can't fit together. Used by the range test, on the object's own layout.
export function fits(spec, picks) {
  const { sizes: s, defs } = resolve(spec.facts, null, picks);
  const problems = [];
  const doors = doorsOf(s, defs, spec.facts.shape.layout.front, 1);
  for (const d of doors) {
    const h = d.y1 - d.y0;
    if (s["handle length"] > h - 80) problems.push(`handle (${s["handle length"]} mm) is longer than the ${d.name} takes (${(h - 80).toFixed(0)} mm of ${h.toFixed(0)})`);
  }
  if (s["edge round"] > s["door thickness"]) problems.push(`edge round (${s["edge round"]} mm) is more than the door is thick (${s["door thickness"]} mm)`);
  const body = s.depth - s["door thickness"] - G.seam - G.handleOut - G.coilGap;
  if (body < 2 * s["edge round"]) problems.push(`the body is only ${body} mm deep`);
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
