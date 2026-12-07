// Probe: kitchen range. Builds every variant, state and two damages from spec.json, and measures them back.
// Built only from the spec, the shared lists, the map's rules and the panel box recipe page. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, points, box, canvasTexture, upright, nameParts, point, detailAt, marker } from "../tools/probe.js";

export const damages = ["crushed from the side", "shattered"];
export const showcase = ["wide 40 inch", "early on legs", "european 60 cm"];   // two ovens, two boxes on legs, no backguard

// Triangle steps, in the shared lists' order. Rule 1 has nothing to take: the knobs, handle, burners and legs are must-haves or
// named parts the spec models, and the vent and clock are printed already. Rule 2 has no curve. Rule 4 has nothing: the oven inside
// is five flat faces. Rule 6 can't go down: the burners are at the class's lowest count, 12.
// Rule 5 goes a stage at a time: four pieces, two, one flat bevel, hard (shared lists, agreed 2026-12-06), and back up the same way.
// As built, the 6 mm round is one bevel (recipe), so down it can only go hard and up it goes to two pieces, then four.
// step guess: the body's and backguard's bevel never go hard: a hard edge would lose the spec's edge round, a size the mesh carries.
// The doors' own front edges aren't a size, so they may go hard.
export const ladder = {
  down: [
    { rule: 3, what: "the knobs drop from 8 sides to 6", set: { knobSides: 6 } },
    { rule: 5, what: "the doors' and drawers' front edges become hard edges, their round left to the normal map", set: { doorSteps: 0 } },
  ],
  up: [
    { rule: 6, what: "the burners go from 12 sides to the class's top count, 16", set: { burnerSides: 16 } },
    { rule: 5, what: "every rounded edge in at least 2 pieces", set: { roundMin: 2 } },
    { rule: 5, what: "every rounded edge in 4 pieces", set: { roundMin: 4 } },
    { rule: 3, what: "the knobs and the handle bar go back to 12 sides", set: { knobSides: 12, barSides: 12 } },
  ],
};

// ---------- Numbers, in mm ----------
// From the panel box recipe's Measurements (a source since 2026-12-04) and the shared details: not guesses.
const R = {
  gap: 4,              // gap round a door or drawer
  door: 40,            // door thickness
  drawer: 20,          // drawer front thickness
  handleOff: 50,       // a handle stands 50 mm off its door (recipe and shared details)
  bar: 25,             // handle thickness (shared details)
  toe: 80,             // a fixed panel with no size, like a toe kick
  toeStepMax: 50,      // a recessed panel steps back half its height, at most 50
  slab: 0.1,           // a raised slab is 0.1 of the depth
  leg: 40,             // legs, square
  knob: 40,            // knob default, about half as deep as wide (shared details)
  chamfer: 10,         // a round under this is one bevel
  rackEvery: 300,      // about one shelf or rack every 300 mm of inside height
  // The spec (draft 0.6), not guesses:
  barShare: 0.8,       // the handle: a bar across the top of each oven door, about 0.8 of that door's width, centered
  ring: 18, grate: 30, pan: 8, coil: 12,   // heights on the cooktop: gas ring 18 under a 30 mm grate; coil 12 up over an 8 mm drip pan
  ventTall: 16,        // the vent slot, about 16 mm tall
};
// Guessed numbers, in mm. None of these is in the spec, the recipe or the shared lists.
const G = {
  post: 20,            // guess 5: handle post
  barDown: 45,         // guess 5: bar's middle below the door's top ("across the top")
  knobSides: 8,        // guess 9: a 40 mm knob is between a thin rod (6) and a main round part (12)
  burnerMax: 230, burnerFill: 0.85, burnerSides: 12,   // guess 16
  ventBand: 60,        // guess 20: clear strip at the back of a top with no backguard
  clockClear: 10,      // guess 30: the knobs beside the clock keep this far off its face
  crushMax: 0.3,       // guess 25: longest edge on the side that crushes, in metres
};

// ---------- Texture layout (recipe step 7; the spots are guess 23): [u0, v0, u1, v1] ----------
// The front's panels in the top half; sides, back and top in the next quarter; door backs, inside, glass and small parts last.
const T = {
  door: [0.0, 0.5, 0.495, 1.0], front: [0.5, 0.5, 0.745, 1.0], backguard: [0.75, 0.5, 1.0, 0.74],
  shell: [0.0, 0.26, 0.6, 0.49], top: [0.62, 0.26, 0.99, 0.49],
  inner: [0.0, 0.13, 0.24, 0.24], cavity: [0.25, 0.13, 0.49, 0.24], window: [0.5, 0.13, 0.62, 0.24], glassTop: [0.75, 0.13, 0.99, 0.24],
  knob: [0.0, 0.0, 0.1, 0.11], chrome: [0.11, 0.0, 0.21, 0.11], iron: [0.22, 0.0, 0.32, 0.11], coil: [0.33, 0.0, 0.43, 0.11],
  pan: [0.44, 0.0, 0.54, 0.11], leg: [0.55, 0.0, 0.65, 0.11], edge: [0.66, 0.0, 0.74, 0.11],
  grate: [0.76, 0.0, 0.87, 0.11], rack: [0.88, 0.0, 0.99, 0.11],
};
const inRect = ([u0, v0, u1, v1], a, b) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b];

// ---------- Reading the block ----------

// resolve() gives sizes, parts and picks, but not the layout or the recipe line, so a variant's changes to those are merged here.
function shapeOf(facts, variant) {
  const own = facts.variants?.[variant] || {};
  return {
    layout: { ...facts.shape.layout, ...(own.layout || {}) },
    joins: [].concat(own.recipe?.joins ?? facts.shape.recipe.joins),
    without: (own.without || []).map((w) => String(w)),
  };
}

// "two oven doors (drop-down doors) side by side over drawer (drawer) over toe kick (fixed panel, recessed)"
function rowsOf(line) {
  return line.split(" over ").map((text) => {
    const m = text.trim().match(/^(two )?(.+?) \((.+?)\)( side by side)?$/);
    if (!m) throw new Error(`can't read the layout row "${text}"`);
    return { name: m[1] ? m[2].replace(/s$/, "") : m[2], count: m[1] ? 2 : 1, kind: m[3] };
  });
}

// Picks in the spec's words, as resolve() gives them (the variant's own, then any given), in this probe's short words.
// A pick nobody fixes takes its first option: the template says picks list the default first.
function picksOf(r, slab, flipped) {
  const w = (k) => r.picks[k] ?? "";
  const p = {
    cooktop: /coil/.test(w("cooktop")) ? "coil" : /glass/.test(w("cooktop")) ? "glass" : "gas",
    burners: /six/.test(w("burner count")) ? 6 : 4,
    knobs: /front/.test(w("knobs")) ? "front" : "backguard",
    finish: w("finish") || "enameled",
  };
  const notes = [];
  if (p.knobs === "backguard" && !slab) { p.knobs = "front"; notes.push("knobs on the backguard picked, but this variant has no backguard: put along the front"); }
  // A switch starts off (template, format 6): the clock is built only when it is turned on. It needs a backguard (Goes together).
  const clock = flipped?.clock === true && slab;
  const window = r.fixed.includes("door window");
  return { ...p, clock, window, notes };
}

// ---------- Triangle soup: every face is a list of [x, y, z, u, v] corners ----------

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalOf = (t) => cross(sub(t[1], t[0]), sub(t[2], t[0]));

function tri(out, a, b, c, want) {
  const t = [a, b, c], n = normalOf(t);
  if (Math.hypot(...n) < 1e-10) return;                      // empty triangles are dropped
  out.push(want && dot(n, want) < 0 ? [a, c, b] : t);
}
function quad(out, a, b, c, d, want) { tri(out, a, b, c, want); tri(out, a, c, d, want); }   // a b c d round the face

// A flat face, with holes. `ring` and `holes` are lists of [p, q]; `place(p, q)` makes a corner with its UV.
function face(out, ring, holes, place, want) {
  const v = (list) => list.map(([p, q]) => new THREE.Vector2(p, q));
  const all = [...ring, ...holes.flat()];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(ring), holes.map(v))) tri(out, place(...all[a]), place(...all[b]), place(...all[c]), want);
}

// A rectangle facing along an axis. place(p, q) gets the two coordinates in the plane.
const rect = (out, [p0, p1], [q0, q1], place, want) => face(out, [[p0, q0], [p1, q0], [p1, q1], [p0, q1]], [], place, want);

// A block with sharp edges. uvOf(side, x, y, z) gives each corner's UV. `skip` leaves sides out.
function block(out, [x0, x1], [y0, y1], [z0, z1], uvOf, skip = []) {
  const P = (side) => (x, y, z) => [x, y, z, ...uvOf(side, x, y, z)];
  const sides = {
    front: () => rect(out, [x0, x1], [y0, y1], (x, y) => P("front")(x, y, z1), [0, 0, 1]),
    back: () => rect(out, [x0, x1], [y0, y1], (x, y) => P("back")(x, y, z0), [0, 0, -1]),
    top: () => rect(out, [x0, x1], [z0, z1], (x, z) => P("top")(x, y1, z), [0, 1, 0]),
    bottom: () => rect(out, [x0, x1], [z0, z1], (x, z) => P("bottom")(x, y0, z), [0, -1, 0]),
    right: () => rect(out, [z0, z1], [y0, y1], (z, y) => P("right")(x1, y, z), [1, 0, 0]),
    left: () => rect(out, [z0, z1], [y0, y1], (z, y) => P("left")(x0, y, z), [-1, 0, 0]),
  };
  for (const [k, f] of Object.entries(sides)) if (!skip.includes(k)) f();
}

// A door or drawer slab whose front edges round by `b` in `steps` (0 is a hard edge). The front's UV is placed as if it were inset
// by `b0`, the round as built, so a step that changes the round never reaches texels the model as built doesn't use.
function slab(out, [x0, x1], [y0, y1], [z0, z1], b, steps, b0, frontUV, backUV, edgeUV) {
  rect(out, [x0, x1], [y0, y1], (x, y) => [x, y, z0, ...backUV(x, y)], [0, 0, -1]);
  const zs = steps ? z1 - b : z1, E = [...edgeUV];
  const ringAt = (inset, z) => [[x0 + inset, y0 + inset, z], [x1 - inset, y0 + inset, z], [x1 - inset, y1 - inset, z], [x0 + inset, y1 - inset, z]];
  const rings = [ringAt(0, z0), ringAt(0, zs)];
  for (let i = 1; i <= steps; i++) { const a = (i / steps) * Math.PI / 2; rings.push(ringAt(b * (1 - Math.cos(a)), z1 - b + b * Math.sin(a))); }
  const wants = [[0, -1, 1], [1, 0, 1], [0, 1, 1], [-1, 0, 1]];   // bottom, right, top, left sides: out and forward
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < 4; k++) {
    const A = rings[j], B = rings[j + 1], n = (k + 1) % 4, want = j === 0 ? [wants[k][0], wants[k][1], 0] : wants[k];
    quad(out, [...A[k], ...E], [...A[n], ...E], [...B[n], ...E], [...B[k], ...E], want);
  }
  const f = rings.at(-1), cx = (x) => Math.min(Math.max(x, x0 + b0), x1 - b0), cy = (y) => Math.min(Math.max(y, y0 + b0), y1 - b0);
  quad(out, ...f.map(([x, y, z]) => [x, y, z, ...frontUV(cx(x), cy(y))]), [0, 0, 1]);
}

// Many-sided tube along an axis ("y" or "z" or "x"), from a0 to a1, centered on (c0, c1). Corner 0 points to the second cross axis.
function ringPoints(axis, at, c0, c1, r, sides) {
  return Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2, p = c0 + r * Math.sin(a), q = c1 + r * Math.cos(a);
    return axis === "y" ? [p, at, q] : axis === "z" ? [p, q, at] : [at, p, q];
  });
}
function tube(out, axis, [a0, a1], c0, c1, r, sides, uv, { caps = [true, true], inward = false } = {}) {
  const lo = ringPoints(axis, a0, c0, c1, r, sides), hi = ringPoints(axis, a1, c0, c1, r, sides);
  const mid = axis === "y" ? [c0, 0, c1] : axis === "z" ? [c0, c1, 0] : [0, c0, c1];
  const along = axis === "x" ? [1, 0, 0] : axis === "y" ? [0, 1, 0] : [0, 0, 1];
  for (let i = 0; i < sides; i++) {
    const k = (i + 1) % sides;
    const away = [(lo[i][0] + lo[k][0]) / 2 - mid[0], (lo[i][1] + lo[k][1]) / 2 - mid[1], (lo[i][2] + lo[k][2]) / 2 - mid[2]];
    away[along.indexOf(1)] = 0;
    const want = inward ? away.map((v) => -v) : away;
    quad(out, [...lo[i], ...inRect(uv, i / sides, 0)], [...lo[k], ...inRect(uv, (i + 1) / sides, 0)], [...hi[k], ...inRect(uv, (i + 1) / sides, 1)], [...hi[i], ...inRect(uv, i / sides, 1)], want);
  }
  [[lo, caps[0], -1], [hi, caps[1], 1]].forEach(([ring, on, sign]) => {
    if (!on) return;
    const capUV = (i) => inRect(uv, 0.5 + 0.5 * Math.sin((i / sides) * Math.PI * 2), 0.5 + 0.5 * Math.cos((i / sides) * Math.PI * 2));
    for (let i = 1; i < sides - 1; i++) tri(out, [...ring[0], ...capUV(0)], [...ring[i], ...capUV(i)], [...ring[i + 1], ...capUV(i + 1)], along.map((v) => v * sign));
  });
}

// A flat ring lying level, facing up. Its UV runs round the spot (u) and out from the inner edge (v), so it covers the whole
// spot at any side count: a step that adds sides uses no new texels.
function annulus(out, y, cx, cz, ro, ri, sides, uv) {
  const o = ringPoints("y", y, cx, cz, ro, sides), n = ringPoints("y", y, cx, cz, ri, sides);
  for (let i = 0; i < sides; i++) {
    const k = (i + 1) % sides;
    quad(out, [...o[i], ...inRect(uv, i / sides, 1)], [...o[k], ...inRect(uv, (i + 1) / sides, 1)], [...n[k], ...inRect(uv, (i + 1) / sides, 0)], [...n[i], ...inRect(uv, i / sides, 0)], [0, 1, 0]);
  }
}

// A box with rounded upright and top edges (recipe step 3: the bottom edges stay sharp; a round under 10 mm is one bevel, else a
// quarter of the class's side count). `soft` says which sides are rounded. A box that stands against another keeps that side sharp.
// `toe` recesses the front below a height. Returns the shell, and the top cap's outline for the caller to fill.
function roundedBox({ x: [x0, x1], y: [y0, y1], z: [zb, zf], r, soft, toe, H, steps }) {
  const STEPS = steps;
  const ring = (inset, y, front) => {
    const bx0 = x0 + (soft.left ? inset : 0), bx1 = x1 - (soft.right ? inset : 0);
    const bz0 = zb + (soft.back ? inset : 0), bz1 = front - (soft.front ? inset : 0);
    const corner = (px, pz, sx, sz, from, rounded) => {
      const rc = rounded ? Math.max(0, r - inset) : 0;
      return Array.from({ length: STEPS + 1 }, (_, i) => { const a = from + ((i / STEPS) * Math.PI) / 2; return [px - sx * rc + rc * Math.sin(a), y, pz - sz * rc + rc * Math.cos(a)]; });
    };
    return [
      ...corner(bx0, bz1, -1, 1, -Math.PI / 2, soft.left && soft.front),
      ...corner(bx1, bz1, 1, 1, 0, soft.right && soft.front),
      ...corner(bx1, bz0, 1, -1, Math.PI / 2, soft.right && soft.back),
      ...corner(bx0, bz0, -1, -1, Math.PI, soft.left && soft.back),
    ];
  };
  const rings = [];
  if (toe) rings.push(ring(0, y0, zf - toe.back), ring(0, y0 + toe.h, zf - toe.back));
  const bodyStart = rings.length;
  rings.push(ring(0, toe ? y0 + toe.h : y0, zf), ring(0, y1 - r, zf));
  for (let k = 1; k <= STEPS; k++) { const a = ((k / STEPS) * Math.PI) / 2; rings.push(ring(r * (1 - Math.cos(a)), y1 - r + r * Math.sin(a), zf)); }
  const n = rings[0].length, out = [];
  const FRONT = STEPS;   // the edge from the front-left corner to the front-right one
  const per = [0];
  const base = rings[bodyStart];
  for (let i = 1; i <= n; i++) per.push(per[i - 1] + Math.hypot(base[i % n][0] - base[i - 1][0], base[i % n][2] - base[i - 1][2]));
  const at = (j, i) => [...rings[j][i % n], ...inRect(T.shell, per[i] / per[n], rings[j][i % n][1] / H)];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    if (i === FRONT && (j === bodyStart || (toe && j === 0))) continue;   // the flat fronts are built by the caller, on the front's own spot
    // faces point away from the box's middle line
    const a = rings[j][i % n], b = rings[j][(i + 1) % n], c = rings[j + 1][i % n];
    const tx = b[0] - a[0], tz = b[2] - a[2];
    const want = toe && j === 1 ? [0, -1, 0] : [-tz, Math.max(0, c[1] - a[1]) > 0 && j > bodyStart ? 1e-6 : 0, tx];
    quad(out, at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i), Math.hypot(...want) > 1e-9 ? want : [0, 1, 0]);
  }
  face(out, rings[0].filter((p, i, l) => i === 0 || Math.hypot(p[0] - l[i - 1][0], p[2] - l[i - 1][2]) > 1e-9).map((p) => [p[0], p[2]]), [], (x, z) => [x, y0, z, ...inRect(T.shell, 0.5, 0.02)], [0, -1, 0]);
  const flatX = [x0 + (soft.left && soft.front ? r : 0), x1 - (soft.right && soft.front ? r : 0)];
  const capRing = rings.at(-1).map((p) => [p[0], p[2]]).filter((p, i, l) => Math.hypot(p[0] - l.at(i - 1)[0], p[1] - l.at(i - 1)[1]) > 1e-9);
  return { shell: out, flatX, capRing };
}

// Cuts long edges on the side that will be bent (x > 0). The rule goes by an edge's own two ends, so neighbours stay joined.
function subdivide(tris, limit) {
  const long = (a, b) => Math.max(a[0], b[0]) > 0 && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > limit;
  const half = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const out = [], todo = [...tris];
  while (todo.length) {
    const t = todo.pop();
    const marks = [0, 1, 2].map((i) => long(t[i], t[(i + 1) % 3]));
    const count = marks.filter(Boolean).length;
    if (!count) { out.push(t); continue; }
    if (count === 3) { const [a, b, c] = t, ab = half(a, b), bc = half(b, c), ca = half(c, a); todo.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); continue; }
    let i = count === 1 ? marks.indexOf(true) : (marks.indexOf(false) + 1) % 3;   // rotate so edge a-b is marked (and b-c when two are)
    const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], ab = half(a, b);
    if (count === 1) todo.push([a, ab, c], [ab, b, c]);
    else { const bc = half(b, c); todo.push([ab, b, bc], [a, ab, bc], [a, bc, c]); }
  }
  return out;
}

// Soup to a mesh. Normals are smoothed between faces that meet at under 62 degrees.
function meshOf(name, tris, material) {
  const key = (p) => `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)},${Math.round(p[2] * 1e5)}`;
  const faces = tris.map((t) => { const n = normalOf(t), l = Math.hypot(...n) || 1; return { n, u: n.map((v) => v / l) }; });
  const at = new Map();
  tris.forEach((t, i) => t.forEach((p) => { const k = key(p); at.set(k, [...(at.get(k) || []), i]); }));
  const pos = [], nor = [], uv = [];
  tris.forEach((t, i) => t.forEach((p) => {
    const sum = [0, 0, 0];
    for (const j of at.get(key(p))) if (dot(faces[i].u, faces[j].u) > 0.47) faces[j].n.forEach((v, k) => (sum[k] += v));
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

// ---------- The model ----------

function buildModel(spec, { variant, state = "closed", damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, tints: tinted = {}, step = 0, skip = [] }) {
  const facts = spec.facts;
  const detail = detailAt(ladder, step, skip);
  // step guess: the burners are the range's main round parts (rule 6); the knobs and handle bar its small ones (rule 3)
  const burnerSides = detail.burnerSides ?? G.burnerSides, knobSides = detail.knobSides ?? G.knobSides, barSides = detail.barSides ?? 6;
  const r = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  const s = { ...r.sizes };
  const { layout, joins, without } = shapeOf(facts, variant);
  for (const w of without) delete s[w];   // the template: `without` also drops a size the variant doesn't have. resolve() keeps it.
  const slabOn = joins.includes("raised slab") && r.fixed.includes("backguard");
  const P = picksOf(r, slabOn, flipped);
  const named = [], problems = [...P.notes];
  const cls = spec.classes[variant]?.class ?? "medium";
  const sides0 = spec.shared.classTable[cls].sides[0];
  // "oven door open at door angle": the state names the oven door, so every oven door opens, and nothing else (recipe step 5)
  const open = /^oven doors? open/.test(state);
  const angle = THREE.MathUtils.degToRad(s["door angle"] ?? 90);

  const W = mm(s.width), H = mm(s.height), D = mm(s.depth), ct = mm(s["cooktop height"]);
  const g = mm(R.gap), dt = mm(R.door), handleReach = mm(R.handleOff);
  const zb = -D / 2, zf = D / 2 - dt - handleReach;   // the spec: depth takes in the handle
  const onLegs = joins.includes("on legs"), legH = onLegs ? mm(s["leg height"]) : 0;
  const sideBySide = joins.includes("side by side");
  const bgT = mm(R.slab * s.depth);
  const round = (w, d, h) => Math.min(mm(s["edge round"]), w / 2 - mm(1), d / 2 - mm(1), h / 2 - mm(1));
  // Recipe step 3: a round under the chamfer size is one bevel, else a quarter of the class's side count. Going up, rule 5's
  // stages: at least 2 pieces, then 4 (shared lists).
  const stepsFor = (rad) => Math.max(rad < mm(R.chamfer) ? 1 : Math.round(sides0 / 4), detail.roundMin ?? 0);

  // The boxes, from the layout's own lines.
  let boxes;
  if (sideBySide) {   // the recipe: equal halves unless the spec gives a share; guess 11: left and right as seen from the front
    boxes = layout.boxes.split(";").map((part) => {
      const m = part.trim().match(/^(\w+) box on the (left|right)/);
      const left = m[2] === "left", taller = part.includes("the taller");
      return { id: m[1], x: left ? [-W / 2, 0] : [0, W / 2], y: [legH, taller ? H : ct], soft: { left, right: !left, front: true, back: true }, cooks: !taller };
    });
  } else boxes = [{ id: "body", x: [-W / 2, W / 2], y: [legH, ct], soft: { left: true, right: true, front: true, back: true }, cooks: true }];

  // The front, cut as the layout's front line says (recipe step 4).
  const frontText = layout.front;
  const frontOf = (b) => {
    if (!sideBySide) return rowsOf(frontText);
    const part = frontText.split(";").map((t) => t.trim()).find((t) => t.startsWith(`on the ${b.id} box, `));
    return rowsOf(part.slice(`on the ${b.id} box, `.length));
  };
  const panels = [];   // doors and drawers: {name, kind, x, y}
  const rowLines = [];   // the front's row lines, for outline editing (map part 6): [id, y, box]
  const lineAt = (id, y, b) => rowLines.push([rowLines.some(([d]) => d === id) ? `${id} ${rowLines.filter(([d]) => d.startsWith(id)).length + 1}` : id, y, b]);
  for (const b of boxes) {
    const rows = frontOf(b), [by0, by1] = b.y, re1 = round(b.x[1] - b.x[0], zf - zb, by1 - by0);
    const toeRow = rows.find((w) => w.kind.startsWith("fixed panel"));
    const panelRows = rows.filter((w) => w !== toeRow);
    const free = panelRows.filter((w) => s[w.name] == null);
    if (toeRow) {   // a fixed panel with no size takes 80 mm; recessed, it steps back half its height, at most 50 (recipe)
      const h = mm(R.toe);
      b.toe = { h, back: toeRow.kind.includes("recessed") ? Math.min(h / 2, mm(R.toeStepMax)) : 0 };
      lineAt(`${toeRow.name} top`, by0 + h, b);
    }
    const floor = by0 + (b.toe ? b.toe.h : 0) + g;
    if (!free.length) {   // every panel has a size: they stack up from the bottom, and what is left is a plain strip at the top
      let y = floor;
      for (const w of [...panelRows].reverse()) {
        const h = mm(s[w.name]);
        w.y = [y, y + h]; y += h + g;
      }
      b.panelTop = y - g;
    } else {   // doors and drawers with no size share what is left equally; guess 13: the top keeps only the edge round's margin
      const top = by1 - Math.max(re1, g);
      const used = panelRows.filter((w) => !free.includes(w)).reduce((a, w) => a + mm(s[w.name]), 0);
      const each = (top - floor - used - g * (panelRows.length - 1)) / free.length;
      let y = top;
      for (const w of panelRows) { const h = w.name in s ? mm(s[w.name]) : each; w.y = [y - h, y]; y -= h + g; }
      b.panelTop = top;
    }
    for (const w of panelRows) {
      lineAt(`${w.name} top`, w.y[1], b); lineAt(`${w.name} bottom`, w.y[0], b);
      const left = b.x[0] + (b.soft.left ? Math.max(re1, g) : g), right = b.x[1] - (b.soft.right ? Math.max(re1, g) : g);
      const wEach = (right - left - g * (w.count - 1)) / w.count;
      for (let i = 0; i < w.count; i++) {
        const x0 = left + i * (wEach + g);
        panels.push({ name: w.name, kind: w.kind, x: [x0, x0 + wEach], y: [...w.y], box: b });
      }
    }
  }
  const ovenDoors = panels.filter((p) => p.name === "oven door");
  if (P.window && s["window width"] != null) for (const p of ovenDoors) {
    const room = p.x[1] - p.x[0], winW = mm(s["window width"]);
    p.window = { w: winW, h: (p.y[1] - p.y[0]) / 2, x: (p.x[0] + p.x[1]) / 2, y: (p.y[0] + p.y[1]) / 2 };   // the recipe: half the door's height
    if (winW > room) problems.push(`window ${s["window width"].toFixed(0)} mm wide on a door ${(room * 1000).toFixed(0)} mm wide`);
  } else delete s["window width"];

  // Burners (recipe step 6: equal cells, four in a square or six in two rows of three; guess 16: their size), on the box that cooks.
  const cook = boxes.find((b) => b.cooks);
  const backBand = slabOn ? bgT : sideBySide ? mm(10) : mm(G.ventBand);
  const reC = round(cook.x[1] - cook.x[0], zf - zb, cook.y[1] - cook.y[0]);
  const area = { x: [cook.x[0] + (cook.soft.left ? reC : 0), cook.x[1] - (cook.soft.right ? reC : 0)], z: [zb + backBand, zf - reC - mm(5)] };
  const cols = P.burners / 2, cw = (area.x[1] - area.x[0]) / cols, cd = (area.z[1] - area.z[0]) / 2;
  const bs = Math.min(mm(G.burnerMax), Math.floor(Math.min(cw, cd) * G.burnerFill * 1000) / 1000);
  const burners = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < cols; i++) burners.push({ x: area.x[0] + cw * (i + 0.5), z: area.z[0] + cd * (j + 0.5) });
  if (bs < mm(120)) problems.push(`burners come out ${(bs * 1000).toFixed(0)} mm, under the shared 120 mm`);

  // ---------- Faces ----------
  const frontUV = (x, y) => inRect(T.front, (x + W / 2) / W, y / H);
  const doorUV = (x, y) => inRect(T.door, (x + W / 2) / W, y / H);
  const innerUV = (x, y) => inRect(T.inner, (x + W / 2) / W, y / H);
  const topUV = (x, z) => inRect(T.top, (x + W / 2) / W, (D / 2 - z) / D);

  const body = [], cooktop = [], cavity = [];
  const meshes = [];   // [name, soup, material key, hinge]
  for (const b of boxes) {
    const reB = round(b.x[1] - b.x[0], zf - zb, b.y[1] - b.y[0]);
    const rb = roundedBox({ x: b.x, y: b.y, z: [zb, zf], r: reB, soft: b.soft, toe: b.toe, H, steps: stepsFor(reB) });
    body.push(...rb.shell);
    const holes = [];
    if (open) for (const p of ovenDoors.filter((p) => p.box === b)) {
      // the recipe: the inside is a box one door thickness in from the outside. guess 21: its opening one door thickness in from the door's edges
      const t = dt, h = { x: [p.x[0] + t, p.x[1] - t], y: [p.y[0] + t, p.y[1] - t], z: [zb + t, zf] };
      holes.push([[h.x[0], h.y[0]], [h.x[1], h.y[0]], [h.x[1], h.y[1]], [h.x[0], h.y[1]]]);
      const uv = (a, c) => inRect(T.cavity, a, c);
      const nx = (x) => (x - h.x[0]) / (h.x[1] - h.x[0]), ny = (y) => (y - h.y[0]) / (h.y[1] - h.y[0]), nz = (z) => (z - h.z[0]) / (h.z[1] - h.z[0]);
      rect(cavity, h.x, h.y, (x, y) => [x, y, h.z[0], ...uv(nx(x), ny(y))], [0, 0, 1]);
      rect(cavity, h.x, h.z, (x, z) => [x, h.y[0], z, ...uv(nx(x), nz(z))], [0, 1, 0]);
      rect(cavity, h.x, h.z, (x, z) => [x, h.y[1], z, ...uv(nx(x), nz(z))], [0, -1, 0]);
      rect(cavity, h.z, h.y, (z, y) => [h.x[0], y, z, ...uv(nz(z), ny(y))], [1, 0, 0]);
      rect(cavity, h.z, h.y, (z, y) => [h.x[1], y, z, ...uv(nz(z), ny(y))], [-1, 0, 0]);
      const racks = Math.max(1, Math.round((h.y[1] - h.y[0]) / mm(R.rackEvery)));   // the recipe: about one every 300 mm
      for (let k = 1; k <= racks; k++) {
        const y = h.y[0] + ((h.y[1] - h.y[0]) * k) / (racks + 1), rack = [];
        rect(rack, [h.x[0], h.x[1]], [h.z[0], h.z[1] - mm(10)], (x, z) => [x, y, z, ...inRect(T.rack, nx(x), nz(z))], [0, 1, 0]);
        meshes.push([`rack ${meshes.filter((m) => m[0].startsWith("rack")).length + 1}`, rack, "mesh"]);
      }
    }
    const yFrom = b.toe ? b.y[0] + b.toe.h : b.y[0];
    face(body, [[rb.flatX[0], yFrom], [rb.flatX[1], yFrom], [rb.flatX[1], b.y[1] - reB], [rb.flatX[0], b.y[1] - reB]], holes, (x, y) => [x, y, zf, ...frontUV(x, y)], [0, 0, 1]);
    if (b.toe) rect(body, rb.flatX, [b.y[0], b.y[0] + b.toe.h], (x, y) => [x, y, zf - b.toe.back, ...frontUV(x, y)], [0, 0, 1]);
    // The top: flat. Burners, grates and drip pans stand on it (the spec).
    face(b.cooks ? cooktop : body, rb.capRing, [], (x, z) => [x, b.y[1], z, ...topUV(x, z)], [0, 1, 0]);
  }
  meshes.push(["body", body, "steel"], ["cooktop", cooktop, "steel"]);
  if (cavity.length) meshes.push(["cavity", cavity, "steel"]);

  // The backguard: a raised slab, 0.1 of the depth (recipe). Its height is what the outside height leaves above the cooktop.
  const bgH = H - ct;
  if (slabOn) {
    if (bgH <= mm(1)) problems.push(`no height left for a backguard (height ${s.height}, cooktop ${s["cooktop height"]})`);
    else {
      const rg = Math.min(round(W, bgT, bgH), bgT / 2);   // the spec: the backguard rounds by at most half its own thickness
      const rb = roundedBox({ x: [-W / 2, W / 2], y: [ct, H], z: [zb, zb + bgT], r: rg, soft: { left: true, right: true, front: true, back: true }, H, steps: stepsFor(rg) });
      const uv = (x, y) => inRect(T.backguard, (x + W / 2) / W, (y - ct) / bgH);
      const soup = [...rb.shell];
      rect(soup, rb.flatX, [ct, H - rg], (x, y) => [x, y, zb + bgT, ...uv(x, y)], [0, 0, 1]);
      face(soup, rb.capRing, [], (x, z) => [x, H, z, ...inRect(T.shell, (x + W / 2) / W, 0.97)], [0, 1, 0]);   // not the top's spot: a glass top paints that black
      meshes.push(["backguard", soup, "steel"]);
    }
  }

  if (onLegs) {   // the recipe: four straight square legs, 40 mm, at the corners of the footprint, flush with its outside edges
    const w = mm(R.leg);
    let k = 0;
    for (const sx of [-1, 1]) for (const [z0, z1] of [[zb, zb + w], [zf - w, zf]]) {
      const soup = [], x = sx < 0 ? [-W / 2, -W / 2 + w] : [W / 2 - w, W / 2];
      block(soup, x, [0, legH], [z0, z1], (side, px, py) => inRect(T.leg, 0.5, py / legH), ["top"]);
      meshes.push([`leg ${++k}`, soup, "steel"]);
    }
  }

  // Doors, drawers, handles and windows. An open oven door drops about its bottom edge by the door angle.
  const counts = {};
  for (const p of panels) {
    const id = `${p.name} ${(counts[p.name] = (counts[p.name] || 0) + 1)}`;
    const hinge = open && p.name === "oven door" ? { y: p.y[0], z: zf, name: `${id} hinge` } : null;
    const thick = p.kind.startsWith("drawer") ? mm(R.drawer) : dt;
    // The spec: doors round their own front edges by at most half their thickness. As built, at that round's own steps.
    const b0 = Math.min(mm(s["edge round"]), thick / 2), steps = detail.doorSteps ?? stepsFor(b0);
    const soup = [];
    slab(soup, p.x, p.y, [zf, zf + thick], b0, steps, b0, doorUV, innerUV, inRect(T.edge, 0.5, 0.5));
    meshes.push([id, soup, "steel", hinge]);
    if (p.name !== "oven door") continue;   // the spec: a bar across the top of each oven door, 0.8 of its width, centered
    const k = counts[p.name], hy = p.y[1] - mm(G.barDown), mid = (p.x[0] + p.x[1]) / 2, len = (p.x[1] - p.x[0]) * R.barShare;
    // guess 5: "stands 50 mm off" is to the bar's front, so 25 mm of air behind a 25 mm bar
    const handle = [], zc = zf + dt + mm(R.handleOff - R.bar / 2);
    tube(handle, "x", [mid - len / 2, mid + len / 2], hy, zc, mm(R.bar / 2), barSides, T.chrome);
    for (const side of [-1, 1]) {
      const x = mid + side * (len / 2 - mm(25));
      block(handle, [x - mm(G.post / 2), x + mm(G.post / 2)], [hy - mm(G.post / 2), hy + mm(G.post / 2)], [zf + dt, zc], () => inRect(T.chrome, 0.5, 0.5), ["front", "back"]);
    }
    meshes.push([`handle ${k}`, handle, "steel", hinge]);
    if (p.window) {
      const win = p.window, glass = [], z = zf + dt + mm(1);
      const uv = (x, y) => inRect(T.window, (x - win.x) / win.w + 0.5, (y - win.y) / win.h + 0.5);
      if (damage === "shattered") {   // guess 26: the pane is gone but for eight shards round its edge; the printed inside shows
        const x0 = win.x - win.w / 2, x1 = win.x + win.w / 2, y0 = win.y - win.h / 2, y1 = win.y + win.h / 2;
        const X = (a) => x0 + (x1 - x0) * a, Y = (b) => y0 + (y1 - y0) * b;
        for (const sh of [
          [[0, 0], [0.45, 0], [0.18, 0.3]], [[0.45, 0], [1, 0], [0.8, 0.16]], [[1, 0], [1, 0.6], [0.72, 0.32]], [[1, 0.6], [1, 1], [0.86, 0.7]],
          [[1, 1], [0.5, 1], [0.66, 0.78]], [[0.5, 1], [0, 1], [0.12, 0.62]], [[0, 1], [0, 0.45], [0.22, 0.6]], [[0, 0.45], [0, 0], [0.1, 0.22]],
        ]) tri(glass, ...sh.map(([a, b]) => [X(a), Y(b), z, ...uv(X(a), Y(b))]), [0, 0, 1]);
      } else rect(glass, [win.x - win.w / 2, win.x + win.w / 2], [win.y - win.h / 2, win.y + win.h / 2], (x, y) => [x, y, z, ...uv(x, y)], [0, 0, 1]);
      meshes.push([`door window ${k}`, glass, "glass", hinge]);
    }
  }

  // Burners stand on the cooktop (the spec): a gas ring 18 mm tall under a 30 mm grate, or a coil 12 mm up over an 8 mm drip pan.
  const crushed = damage === "crushed from the side";
  burners.forEach((q, i) => {
    const n = i + 1;
    if (P.cooktop === "gas") {
      const ring = [], ro = bs * 0.25;
      tube(ring, "y", [ct, ct + mm(R.ring)], q.x, q.z, ro, burnerSides, T.iron, { caps: [false, false] });
      annulus(ring, ct + mm(R.ring), q.x, q.z, ro, ro * 0.5, burnerSides, T.pan);
      meshes.push([`burner ${n}`, ring, "steel"]);
      if (!crushed) {   // guess 25: the spec's "missing grates go with any damage"
        // the spec: an open cast iron square with a cross, on four feet, about 30 mm tall, drawn see-through. The top is the square
        // and cross; each side is a see-through panel showing only the bars at its two ends, so the corners read as four feet. Their
        // band of the grate's spot (0.40 to 0.43 down it) holds the frame's two side bars and nothing of the cross.
        const foot = (a, b) => gu(a, 0.4 + 0.03 * b);
        const grate = [], h = bs / 2, y1 = ct + mm(R.grate);
        const gu = (a, b) => inRect(T.grate, a, b);
        rect(grate, [q.x - h, q.x + h], [q.z - h, q.z + h], (x, z) => [x, y1, z, ...gu((x - q.x) / bs + 0.5, (q.z - z) / bs + 0.5)], [0, 1, 0]);
        for (const [x0, z0, x1, z1] of [[q.x - h, q.z + h, q.x + h, q.z + h], [q.x + h, q.z + h, q.x + h, q.z - h], [q.x + h, q.z - h, q.x - h, q.z - h], [q.x - h, q.z - h, q.x - h, q.z + h]])
          quad(grate, [x0, ct, z0, ...foot(0, 0)], [x1, ct, z1, ...foot(1, 0)], [x1, y1, z1, ...foot(1, 1)], [x0, y1, z0, ...foot(0, 1)], [(x0 + x1) / 2 - q.x, 0, (z0 + z1) / 2 - q.z]);
        meshes.push([`grate ${n}`, grate, "mesh"]);
      }
    } else if (P.cooktop === "coil") {   // the spec: a coil over a drip pan. guess 18: the pan flat on top, the coil a flat ring
      const pan = [], ro = bs / 2 - mm(1);
      tube(pan, "y", [ct, ct + mm(R.pan)], q.x, q.z, ro, burnerSides, T.pan, { caps: [false, false] });
      annulus(pan, ct + mm(R.pan), q.x, q.z, ro, mm(8), burnerSides, T.pan);
      meshes.push([`drip pan ${n}`, pan, "steel"]);
      const coil = [];
      annulus(coil, ct + mm(R.coil), q.x, q.z, bs * 0.42, bs * 0.1, burnerSides, T.coil);
      meshes.push([`burner ${n}`, coil, "steel"]);
    }
  });
  if (P.cooktop === "glass") {   // the rings are printed on the glass, a pane lying on the top
    const soup = [], ax = rangeOfPoints(cooktop, 0), az = [zb + backBand, rangeOfPoints(cooktop, 2)[1]];
    rect(soup, ax, az, (x, z) => [x, ct + mm(0.8), z, ...inRect(T.glassTop, (x - ax[0]) / (ax[1] - ax[0]), (az[1] - z) / (az[1] - az[0]))], [0, 1, 0]);
    meshes.push(["glass top", soup, "glass"]);
    P.glassArea = { x: ax, z: az };
  }

  // Knobs: one for each burner and one for each oven (the spec), in one row of equal cells (recipe). With the clock on, half each
  // side of it, the odd one on the right (the spec); guess 30: each side's knobs in equal cells from the backguard's end to 10 mm
  // off the clock's face.
  const knobs = [];
  const nk = burners.length + ovenDoors.length;
  if (P.knobs === "backguard" && slabOn) {
    const y = ct + bgH * 0.5;
    const row = (x0, x1, count) => { for (let i = 0; i < count; i++) knobs.push({ x: x0 + ((x1 - x0) * (i + 0.5)) / count, y, z: zb + bgT }); };
    if (P.clock) {
      const off = bgH / 4 + mm(G.clockClear), left = Math.floor(nk / 2);
      row(-W / 2, -off, left); row(off, W / 2, nk - left);
      const cell = Math.min((W / 2 - off) / Math.max(left, 1), (W / 2 - off) / (nk - left));
      if (cell < mm(R.knob)) problems.push(`beside the clock each knob has ${(cell * 1000).toFixed(0)} mm, under a ${R.knob} mm knob`);
    } else row(-W / 2, W / 2, nk);
    if (bgH < mm(R.knob)) problems.push(`the knobs (${R.knob} mm) don't fit a ${(bgH * 1000).toFixed(0)} mm backguard`);
  } else {
    const stripY = (cook.panelTop + cook.y[1] - reC) / 2, strip = cook.y[1] - reC - cook.panelTop;
    for (let i = 0; i < nk; i++) knobs.push({ x: cook.x[0] + ((cook.x[1] - cook.x[0]) * (i + 0.5)) / nk, y: stripY, z: zf });
    if (strip < mm(R.knob)) problems.push(`the knobs (${R.knob} mm) don't fit a ${(strip * 1000).toFixed(0)} mm strip`);
  }
  knobs.forEach((k, i) => {
    if (crushed && i % 2 === 0) return;   // guess 25: and every other knob
    const soup = [];
    tube(soup, "z", [k.z, k.z + mm(R.knob / 2)], k.x, k.y, mm(R.knob / 2), knobSides, T.knob, { caps: [false, true] });
    meshes.push([`knob ${i + 1}`, soup, "steel"]);
  });

  // ---------- Damage: crushed from the side (guess 25) ----------
  if (crushed) {
    const dent = (p) => {
      if (p[0] <= 0) return p;
      const across = (p[0] / (W / 2)) ** 1.5, up = Math.max(0, 1 - ((p[1] - 0.55 * H) / (0.5 * H)) ** 2), deep = Math.max(0.3, 1 - ((p[2] - 0.05 * D) / (0.75 * D)) ** 2);
      return [p[0] - 0.2 * W * across * up * deep, p[1] - 0.04 * H * across * (p[1] / H) ** 3, p[2], p[3], p[4]];
    };
    // the spec: the cast iron legs and the grates crack or snap instead of bending. guess 25: each leg stays straight and moves
    // whole with the body above it, cracked at its top.
    for (const m of meshes) {
      if (!m[0].startsWith("leg")) { m[1] = subdivide(m[1], G.crushMax).map((t) => t.map(dent)); continue; }
      const xs = m[1].flat().map((p) => p[0]), zs = m[1].flat().map((p) => p[2]);
      const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, legH, (Math.min(...zs) + Math.max(...zs)) / 2, 0, 0], moved = dent(mid);
      m[1] = m[1].map((t) => t.map((p) => [p[0] + moved[0] - mid[0], p[1], p[2], p[3], p[4]]));
    }
  }

  // ---------- Texture and materials (guess 27) ----------
  const texSize = spec.shared.classTable[cls].texture;
  const vent = slabOn ? { on: "backguard", x: 0, w: 0.4 * W } : (() => { const ob = boxes.find((b) => !b.cooks) || boxes[0]; return { on: ob.cooks ? "cooktop" : "body", x: (ob.x[0] + ob.x[1]) / 2, w: 0.4 * W, box: ob }; })();
  const tint = tintsOf(facts, variant, chosen, tinted);
  const info = { s, W, H, D, ct, g, boxes, panels, slabOn, bgH, P, burners, bs, zb, zf, backBand, onLegs, legH, vent, tint };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, info));
  const mats = {
    steel: new THREE.MeshStandardMaterial({ map: texture, metalness: 0.15, roughness: 0.32, name: "steel" }),
    glass: new THREE.MeshStandardMaterial({ map: texture, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.55, depthWrite: false, name: "glass" }),
    mesh: new THREE.MeshStandardMaterial({ map: texture, metalness: 0.4, roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide, name: "see-through" }),
  };

  const group = new THREE.Group();
  group.name = "range";
  // Each row line at its middle, on the box's front face.
  if (!damage) group.userData.points = rowLines.map(([id, y, b]) => point(id, "body", "row", [(b.x[0] + b.x[1]) / 2, y, zf], { span: [+b.x[0].toFixed(4), +b.x[1].toFixed(4)] }));
  const hingeGroups = new Map();
  for (const [name, soup, mat, hinge] of meshes) {
    if (!hinge) { group.add(meshOf(name, soup, mats[mat])); continue; }
    let h = hingeGroups.get(hinge.name);
    if (!h) { h = Object.assign(new THREE.Group(), { name: hinge.name }); h.position.set(0, hinge.y, hinge.z); h.rotation.x = angle; hingeGroups.set(hinge.name, h); group.add(h); }
    h.add(meshOf(name, soup.map((t) => t.map((p) => [p[0], p[1] - hinge.y, p[2] - hinge.z, p[3], p[4]])), mats[mat]));
  }
  // guess 29: details the spec prints (the vent; the clock, when its switch is on) leave a marker where they are, like a piece a
  // step moves into the texture, so a click still finds them. Each names the part it is printed over.
  if (slabOn) group.add(marker("oven vent", [0, ct + mm(20), zb + bgT], "backguard"));
  else group.add(marker("oven vent", [vent.x, vent.box.y[1], zb + mm(30)], vent.on));
  if (P.clock) group.add(marker("clock", [0, ct + bgH / 2, zb + bgT], "backguard"));

  const material = [].concat(r.material)[0];
  return { group, canvas, texSize, material, sizes: s, named, problems, choices: { cooktop: P.cooktop, burners: P.burners, burnerSize: +(bs * 1000).toFixed(1), knobs: P.knobs, knobCount: nk, backguard: slabOn ? +(bgH * 1000).toFixed(0) : "none", window: P.window, clock: P.clock },
    frontUV: frontUV(0, ct - Math.max(reC, mm(10)) - mm(5)), frontMesh: "body", sideBySide };
}

function rangeOfPoints(soup, axis) { const v = soup.flatMap((t) => t.map((p) => p[axis])); return [Math.min(...v), Math.max(...v)]; }

// Tints, written like picks (format 7): each zone's first color is the default. A variant's own tints replace the object's in those
// zones; a color chosen comes in `tints` (the browser's Texture panel), or among the picks by its zone's name, unless a pick has
// that name: the range's cooktop is both a pick and a zone, so its color comes only in `tints`.
// guess 28: what each color word looks like. Grates iron, the gap dark. Brand letters 25 mm tall.
const COLOR = { white: "#e6e3d8", pastel: "#a8d3cb", coppertone: "#8d5b3a", "harvest gold": "#c99a2e", avocado: "#6f7d3a", almond: "#e2d8c3", black: "#1f1e1d", chrome: "#b9bdc2" };
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(words).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");

function paint(ctx, n, { s, W, H, D, ct, g, boxes, panels, slabOn, bgH, P, burners, bs, zb, vent, tint: zones }) {
  const tint = { body: zones.body, side: shade(zones.body, 0.94), cooktop: zones.cooktop, trim: zones.trim, knobs: zones.knobs, iron: "#2c2a28", gap: "#23211e" };
  const R2 = (rc, color, a = 0, b = 0, c = 1, d = 1) => { const [u0, v0] = inRect(rc, a, b), [u1, v1] = inRect(rc, c, d); ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  // a rectangle given in metres on a rect that maps [x0, x0 + w] by [y0, y0 + h]
  const M = (rc, x0, w, y0, h, color, x, y, dx, dy) => R2(rc, color, (x - x0) / w, (y - y0) / h, (x + dx - x0) / w, (y + dy - y0) / h);
  const front = (color, x, y, dx, dy) => M(T.front, -W / 2, W, 0, H, color, x, y, dx, dy);
  const door = (color, x, y, dx, dy) => M(T.door, -W / 2, W, 0, H, color, x, y, dx, dy);
  const inner = (color, x, y, dx, dy) => M(T.inner, -W / 2, W, 0, H, color, x, y, dx, dy);
  const letters = (rc, x0, w, y0, h, x, y, size, color) => {
    const [u, v] = inRect(rc, (x - x0) / w, (y - y0) / h);
    const sx = ((rc[2] - rc[0]) * n) / (w * 1000), sy = ((rc[3] - rc[1]) * n) / (h * 1000);   // pixels per mm, each way
    ctx.save(); ctx.translate(u * n, v * n); ctx.scale(sx / sy, 1);
    ctx.fillStyle = color; ctx.font = `700 ${(size * 1.35 * sy).toFixed(1)}px sans-serif`; upright(ctx, "PROBE", 0, 0);
    ctx.restore();
  };

  ctx.fillStyle = tint.body; ctx.fillRect(0, 0, n, n);
  R2(T.shell, tint.side);
  R2(T.front, tint.body); R2(T.door, tint.body);
  for (const b of boxes) if (b.toe) front("#77746b", b.x[0], 0, b.x[1] - b.x[0], b.toe.h);
  for (const p of panels) front(tint.gap, p.x[0] - g, p.y[0] - g, p.x[1] - p.x[0] + 2 * g, p.y[1] - p.y[0] + 2 * g);   // the recipe: the face behind each gap printed dark
  R2(T.inner, "#8a877d");
  for (const p of panels) if (p.window) {
    const w = p.window, x = w.x - w.w / 2, y = w.y - w.h / 2, rim = 0.014;
    door(tint.trim, x - rim, y - rim, w.w + 2 * rim, w.h + 2 * rim);
    door("#3a3a3d", x, y, w.w, w.h);                                   // a texture of the inside, under the glass
    for (const f of [0.35, 0.65]) door("#8b8d90", x, y + w.h * f, w.w, 0.008);
    inner(tint.trim, x - rim, y - rim, w.w + 2 * rim, w.h + 2 * rim);
    inner("#26282c", x, y, w.w, w.h);
  }
  const badgeDoor = !slabOn && panels.find((p) => p.name === "oven door");   // the spec: on the backguard, or the oven door where there is none
  if (badgeDoor) letters(T.door, -W / 2, W, 0, H, (badgeDoor.x[0] + badgeDoor.x[1]) / 2, badgeDoor.y[1] - 0.115, 25, "#5b5d62");

  // the top: planar, v up toward the back
  R2(T.top, P.cooktop === "glass" ? "#15161a" : tint.cooktop);
  const top = (color, x, z, dx, dz) => R2(T.top, color, (x + W / 2) / W, (D / 2 - z - dz) / D, (x + dx + W / 2) / W, (D / 2 - z) / D);
  if (!slabOn) top("#201f1d", vent.x - vent.w / 2, zb + 0.02, vent.w, mm(R.ventTall));   // the spec: a printed slot 0.4 of the width across, at the back of the top

  if (slabOn && bgH > 0) {
    const bg = (color, x, y, dx, dy) => M(T.backguard, -W / 2, W, ct, bgH, color, x, y, dx, dy);
    R2(T.backguard, tint.body);
    bg("#201f1d", -vent.w / 2, ct + Math.min(0.012, bgH * 0.1), vent.w, Math.min(mm(R.ventTall), bgH * 0.15));   // the vent, at the foot of the backguard
    const cy = ct + bgH * 0.5;
    if (P.clock) {   // the spec: a round face in the middle of the backguard, half its height across; guess 12: two hands
      const rad = bgH / 4;
      const disc = (rr, color) => { const [u, v] = inRect(T.backguard, 0.5, (cy - ct) / bgH); ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(u * n, v * n, (rr / W) * (T.backguard[2] - T.backguard[0]) * n, (rr / bgH) * (T.backguard[3] - T.backguard[1]) * n, 0, 0, 7); ctx.fill(); };
      disc(rad, tint.knobs); disc(rad * 0.88, "#f4f1e6");
      bg(tint.knobs, -0.003, cy, 0.006, rad * 0.7); bg(tint.knobs, -rad * 0.5, cy - 0.003, rad * 0.5, 0.006);
    }
    if (bgH > 0.17) letters(T.backguard, -W / 2, W, ct, bgH, 0, ct + bgH * 0.86, 25, "#5b5d62");
    else letters(T.backguard, -W / 2, W, ct, bgH, W * 0.3, ct + bgH * 0.8, 25, "#5b5d62");
  }

  R2(T.cavity, "#2d2f36"); R2(T.cavity, "#3c3f47", 0.05, 0.05, 0.95, 0.95);
  R2(T.knob, tint.knobs); R2(T.chrome, tint.trim); R2(T.iron, tint.iron); R2(T.pan, "#9a9c9b"); R2(T.leg, "#2f2d2a");
  R2(T.edge, "#2b2925");   // the recipe: each door's own edges darkened, so the seam reads from above and the side
  R2(T.window, "#0d1216");
  R2(T.coil, "#2a2828");
  for (const v of [0.15, 0.45, 0.75]) R2(T.coil, "#77736e", 0, v, 1, v + 0.12);   // the coil's turns, round the ring: its shape is a normal map
  R2(T.glassTop, "#121317");
  const circle = (rc, a, b, ra, rb, color, width) => { const [u, v] = inRect(rc, a, b); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.ellipse(u * n, v * n, ra * (rc[2] - rc[0]) * n, rb * (rc[3] - rc[1]) * n, 0, 0, 7); ctx.stroke(); };
  if (P.glassArea) {
    const { x, z } = P.glassArea;
    for (const q of burners) circle(T.glassTop, (q.x - x[0]) / (x[1] - x[0]), (z[1] - q.z) / (z[1] - z[0]), (bs * 0.42) / (x[1] - x[0]), (bs * 0.42) / (z[1] - z[0]), "#c9c5bd", 3);
  }

  // see-through panels: nothing but bars (guess 19 and 22)
  const bars = (rc, list) => { const [u0, v0] = inRect(rc, 0, 0), [u1, v1] = inRect(rc, 1, 1); ctx.clearRect(u0 * n - 1, v0 * n - 1, (u1 - u0) * n + 2, (v1 - v0) * n + 2); for (const [a, b, c, d] of list) R2(rc, tint.iron, a, b, c, d); };
  const t = 14 / (bs * 1000);   // 14 mm bars
  bars(T.grate, [[0, 0, 1, t], [0, 1 - t, 1, 1], [0, 0, t, 1], [1 - t, 0, 1, 1], [0, 0.5 - t / 2, 0.38, 0.5 + t / 2], [0.62, 0.5 - t / 2, 1, 0.5 + t / 2], [0.5 - t / 2, 0, 0.5 + t / 2, 0.38], [0.5 - t / 2, 0.62, 0.5 + t / 2, 1]]);
  bars(T.rack, [[0, 0, 1, 0.05], [0, 0.95, 1, 1], [0, 0, 0.03, 1], [0.97, 0, 1, 1], ...[1, 2, 3, 4, 5, 6, 7].map((i) => [i / 8 - 0.01, 0, i / 8 + 0.01, 1])]);
  R2(T.rack, "#b9bdc2", 0, 0.48, 1, 0.52);
}

// ---------- Measuring, from the mesh alone ----------

// Pivot and outline are measured shut (map part 3), so open doors are swung back first. The door angle is read before that, from
// the first oven door's tilt: degrees, not mm, so it is checked within 1 degree.
export function measure(model) {
  const { group } = model;
  const swung = group.children.filter((c) => c.name.endsWith("hinge"));
  const out = {};
  const set = (name, value, part) => (out[name] = { value: value * 1000, part });
  const door = group.getObjectByName("oven door 1");
  if (swung.length && door) {
    group.updateMatrixWorld(true);
    const up = new THREE.Vector3(0, 1, 0).transformDirection(door.matrixWorld);
    out["door angle"] = { value: THREE.MathUtils.radToDeg(Math.acos(Math.min(1, Math.max(-1, up.y)))), part: "oven door 1, its tilt from upright, in degrees" };
  }
  const was = swung.map((h) => h.rotation.x);
  swung.forEach((h) => (h.rotation.x = 0));
  const all = box(group);
  const of = (name) => { const m = group.getObjectByName(name); return m ? box(m) : null; };
  set("width", all.max.x - all.min.x); set("depth", all.max.z - all.min.z);
  // the spec: height is to the top of the backguard or the body; grates stand on the cooktop and aren't counted
  set("height", Math.max(...["body", "backguard", "cooktop"].map(of).filter(Boolean).map((b) => b.max.y)), "body or backguard");
  const top = of("cooktop");
  set("cooktop height", top.max.y, "cooktop");
  // the edge round: how far the flat of the top stops short of the outside, at the right-hand side
  const bodyRight = Math.max(...points(group, (o) => o.name === "body").map((p) => p.x));
  set("edge round", bodyRight - Math.max(...points(group, (o) => o.name === "cooktop").map((p) => p.x)), "body");
  for (const [size, mesh, axis] of [["oven door", "oven door 1", "y"], ["drawer", "drawer 1", "y"], ["window width", "door window 1", "x"]]) {
    const b = of(mesh);
    if (b) set(size, b.max[axis] - b.min[axis], mesh);
  }
  const leg = of("leg 1");
  if (leg) set("leg height", leg.max.y, "leg 1");
  swung.forEach((h, i) => (h.rotation.x = was[i]));
  group.updateMatrixWorld(true);
  return out;
}

// ---------- The ranges ----------

// Given sizes at one corner of the ranges, on the object's own layout: toe kick, drawer, oven door, and the strip left at the top.
export function fits(spec, given) {
  const { sizes: s } = resolve(spec.facts, null, given);
  const problems = [];
  const ct = s["cooktop height"], r = s["edge round"], bgH = s.height - ct;
  if (bgH < R.knob) problems.push(`the backguard is ${bgH.toFixed(0)} mm tall, under a ${R.knob} mm knob`);
  const strip = ct - R.toe - s["oven door"] - s.drawer - 3 * R.gap;
  if (strip - Math.min(r, ct) < R.knob) problems.push(`the strip at the top of the front is ${strip.toFixed(0)} mm, ${(strip - r).toFixed(0)} mm under the edge round: no room for a ${R.knob} mm knob`);
  if (s["oven door"] <= Math.max(s.drawer, strip)) problems.push("the oven door isn't the biggest panel on the front");
  const doorW = s.width - 2 * Math.max(r, R.gap);
  if (s["window width"] > doorW) problems.push(`the window (${s["window width"].toFixed(0)}) is wider than the door (${doorW.toFixed(0)})`);
  if (s["window width"] > s["oven door"] * 2) problems.push("the window is more than twice as wide as it is tall");
  const bodyD = s.depth - R.door - R.handleOff;
  const bs = Math.min(G.burnerMax, 0.85 * Math.min((s.width - 2 * r) / 2, (bodyD - R.slab * s.depth - r - 5) / 2));
  if (bs < 120) problems.push(`burners come out ${bs.toFixed(0)} mm, under 120`);
  return problems;
}

// Named parts, by the layout's front line and the part phrases; repeats numbered from the front left. A burner's grate or drip pan
// is part of the burner (the phrase: "burners ... with their grates or drip pans"); a door's hinge part of the door; the oven inside
// part of the body. The glass top is a piece the cooktop pick makes, so it takes the option's words (map part 3, agreed 2026-12-06).
const PART_OF = (n) => {
  let m;
  if ((m = /^oven door (\d+)(?: hinge)?$/.exec(n))) return ["oven door", m[1]];
  if ((m = /^broiler door (\d+)$/.exec(n))) return ["broiler door", m[1]];
  if ((m = /^(handle|door window|drawer|knob|leg) (\d+)$/.exec(n))) return [m[1], m[2]];
  if ((m = /^(?:burner|grate|drip pan) (\d+)$/.exec(n))) return ["burner", m[1]];
  if ((m = /^rack (\d+)$/.exec(n))) return ["oven rack", m[1]];
  if (n === "glass top") return "smooth glass top";
  if (n === "cavity") return "body";
  return n;
};

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
