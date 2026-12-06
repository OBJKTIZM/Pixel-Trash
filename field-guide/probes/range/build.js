// Probe: kitchen range. Builds every variant, state and two damages from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, points, box, canvasTexture, upright, nameParts, point, detailAt } from "../tools/probe.js";

export const damages = ["crushed from the side", "shattered"];
export const showcase = ["wide 40 inch", "early on legs", "european 60 cm"];   // two ovens, two boxes on legs, no backguard

// Triangle steps, in the shared lists' order. Rule 1 has nothing to take: the knobs, handle, burners and legs are must-haves, and the
// racks and door window are already single faces. Rule 2 has no curve: the only rings are the edge round's, which rule 5 takes.
// Rule 4 has nothing: the oven inside is already five flat faces. Rule 6 can't go down: the burners are at the class's lowest count.
// Rule 5 stops at the bevel: a hard edge would lose the spec's edge round, which is a size the mesh carries.
export const ladder = {
  down: [
    { rule: 3, what: "the knobs drop from 8 sides to 6", set: { knobSides: 6 } },
    { rule: 5, what: "the rounded edges and corners become one flat bevel each", set: { roundSteps: 1 } },
  ],
  up: [
    { rule: 6, what: "the burners and their wells go from 12 sides to the class's top count, 16", set: { burnerSides: 16 } },
    { rule: 5, what: "the rounded edges and corners get 4 steps, a quarter of 16 sides", set: { roundSteps: 4 } },
    // step guess: the rule names no count for small round parts going up; 12 is the class's lowest count for round parts
    { rule: 3, what: "the knobs and the handle bar go to 12 sides, the class's lowest count", set: { knobSides: 12, barSides: 12 } },
  ],
};

// ---------- Guessed numbers, in mm. None of these is in the spec or the shared lists. ----------
const G = {
  gap: 6,              // guess 3: gap round a door or drawer; the thinnest thing the 2 m rule lets into the mesh
  door: 30,            // guess 4: door and drawer thickness
  handleOff: 30,       // guess 5: air between door and handle bar
  bar: 25,             // guess 5: handle bar thickness
  post: 20,            // guess 5: handle post
  barShare: 0.8,       // guess 5: bar length as a share of the door's width
  barDown: 45,         // guess 5: bar's middle below the door's top
  windowShare: 0.45,   // guess 7: window height as a share of the door's height
  knob: 45, knobOut: 30, knobSides: 8,   // guess 9: one size in the shared 30 to 65, and how far it stands out
  backguard: 60,       // guess 10: backguard thickness
  clock: 90,           // guess 12: clock face, printed
  toeBack: 50,         // guess 14: how far the toe kick is recessed
  leg: 50,             // guess 15: square legs
  burnerMax: 230, burnerFill: 0.85, well: 25, burnerSides: 12,   // guess 16 and 17
  ventBand: 60,        // guess 20: clear strip at the back of a top with no backguard
  cavityIn: 40, cavityBack: 100,   // guess 21: oven inside, in from the door's edges and short of the back
  racks: 2,            // guess 22
  crushMax: 0.3,       // guess 25: longest edge on the side that crushes, in metres
};

// ---------- Texture layout (guess 23): [u0, v0, u1, v1] ----------
const T = {
  door: [0.0, 0.5, 0.495, 1.0], front: [0.5, 0.5, 0.745, 1.0], inner: [0.75, 0.5, 1.0, 1.0],
  backguard: [0.0, 0.3, 0.5, 0.48], top: [0.52, 0.3, 0.74, 0.48], cavity: [0.76, 0.3, 0.99, 0.48],
  shell: [0.0, 0.13, 0.74, 0.28],
  window: [0.76, 0.21, 0.87, 0.28], broken: [0.88, 0.21, 0.99, 0.28], glassTop: [0.76, 0.13, 0.99, 0.2],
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
  };
}

// The last year an era reaches: "now", or a decade or year, so the prose's era rules can be applied from the facts.
function eraEnd(era) {
  const end = String(era).split(" to ").at(-1);
  if (end === "now") return 2026;
  const y = Number(end.match(/\d{4}/)?.[0] ?? 2026);
  return end.includes("late") ? y + 9 : y;
}

// "two oven doors (drop-down doors) side by side over drawer (drawer) over toe kick (fixed panel, recessed)"
function rowsOf(line) {
  return line.split(" over ").map((text) => {
    const m = text.trim().match(/^(two )?(.+?) \((.+?)\)( side by side)?$/);
    if (!m) throw new Error(`can't read the layout row "${text}"`);
    return { name: m[1] ? m[2].replace(/s$/, "") : m[2], count: m[1] ? 2 : 1, kind: m[3] };
  });
}

// Picks given in the spec's words, such as the browser sends, in this probe's own short words.
function fromWords(words) {
  const p = {}, w = (k) => words[k] ?? "";
  if (w("cooktop")) p.cooktop = /gas/.test(w("cooktop")) ? "gas" : /coil/.test(w("cooktop")) ? "coil" : "glass";
  if (w("burner count")) p.burners = /six/.test(w("burner count")) ? 6 : 4;
  if (w("knobs")) p.knobs = /front/.test(w("knobs")) ? "front" : "backguard";
  if (w("backguard")) p.backguard = /tall/.test(w("backguard")) ? "tall" : /low/.test(w("backguard")) ? "low" : "none";
  if (w("finish")) p.finish = w("finish");
  return p;
}

// Picks nobody fixed take the first choice listed (guess 1). Two variants say otherwise only in prose, so they go by name.
function picksOf(variant, r, s, chosen) {
  const named = [];
  const p = { cooktop: "gas", burners: 4, knobs: "backguard", backguard: "tall", finish: "enameled" };
  if (r.picks.backguard === "none") p.backguard = "none";
  if (r.picks.knobs === "along the front") p.knobs = "front";
  if (variant === "apartment 20 inch") {   // guess 2
    p.backguard = "low"; p.knobs = "front";
    named.push("apartment 20 inch: low backguard and knobs along the front, said only in the prose");
  }
  if (variant === "wide 40 inch") {   // guess 2
    p.burners = 6;
    named.push("wide 40 inch: six burners (or four with a griddle), said only in the prose");
  }
  Object.assign(p, chosen);
  if (p.backguard === "none") p.knobs = "front";   // Goes together
  const has = (n) => r.switches.includes(n);
  const window = has("oven window") && eraEnd(r.era) >= 1950;   // guess 6: "early and cheap ones don't" read from the era
  const clock = has("clock") && p.backguard === "tall";          // Goes together: only with a tall backguard
  return { ...p, window, clock, named };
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

// A flat ring lying level, facing up.
function annulus(out, y, cx, cz, ro, ri, sides, uv) {
  const o = ringPoints("y", y, cx, cz, ro, sides), n = ringPoints("y", y, cx, cz, ri, sides);
  const at = (p) => [...p, ...inRect(uv, 0.5 + (0.5 * (p[0] - cx)) / ro, 0.5 - (0.5 * (p[2] - cz)) / ro)];
  for (let i = 0; i < sides; i++) { const k = (i + 1) % sides; quad(out, at(o[i]), at(o[k]), at(n[k]), at(n[i]), [0, 1, 0]); }
}

// A box with rounded upright and top edges (guess 8: bottom edges sharp, 3 steps to a quarter round, a quarter of 12 sides).
// `soft` says which sides are rounded. A box that stands against another keeps that side sharp.
// `toe` recesses the front below a height. Returns the shell, and the top cap's outline for the caller to fill.
function roundedBox({ x: [x0, x1], y: [y0, y1], z: [zb, zf], r, soft, toe, H, steps = 3 }) {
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

function buildModel(spec, { variant, state = "closed", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, choose = {}, step = 0 }) {
  const facts = spec.facts;
  const detail = detailAt(ladder, step);
  // step guess: the burners are the range's main round parts (rule 6); the knobs and handle bar its small ones (rule 3)
  const burnerSides = detail.burnerSides ?? G.burnerSides, knobSides = detail.knobSides ?? G.knobSides, barSides = detail.barSides ?? 6;
  const roundSteps = detail.roundSteps ?? 3;   // step guess: going up, a quarter of the class's top count, as the recipe gives a quarter of its count
  const r = resolve(facts, variant, picks, { picks: chosen, switches: flipped });
  const s = { ...r.sizes };
  const { layout, joins } = shapeOf(facts, variant);
  const P = picksOf(variant, r, s, { ...fromWords(chosen), ...choose });   // `choose` is only used by this probe's own extra views
  const named = P.named, problems = [];
  const cls = spec.classes[variant]?.class ?? "medium";
  const open = state === "oven door open";

  const W = mm(s.width), H = mm(s.height), D = mm(s.depth), ct = mm(s["cooktop height"]);
  const g = mm(G.gap), dt = mm(G.door), handleReach = mm(G.handleOff + G.bar);
  const zb = -D / 2, zf = D / 2 - dt - handleReach;   // guess 5: the spec's depth takes in the handle
  const onLegs = joins.includes("on legs"), legH = onLegs ? mm(s["leg height"]) : 0;
  const sideBySide = joins.includes("side by side");
  const slab = joins.includes("raised slab") && P.backguard !== "none";
  const bgT = mm(G.backguard);
  const round = (w, d, h) => Math.min(mm(s["edge round"]), w / 2 - mm(1), d / 2 - mm(1), h / 2 - mm(1));
  const re = round(W, zf - zb, ct - legH);

  // The boxes, from the layout's own lines.
  let boxes;
  if (sideBySide) {   // guess 11: equal halves (the spec's Open says so), left and right as seen from the front
    boxes = layout.boxes.split(";").map((part) => {
      const m = part.trim().match(/^(\w+) box on the (left|right)/);
      const left = m[2] === "left", taller = part.includes("the taller");
      return { id: m[1], x: left ? [-W / 2, 0] : [0, W / 2], y: [legH, taller ? H : ct], soft: { left, right: !left, front: true, back: true }, cooks: !taller };
    });
  } else boxes = [{ id: "body", x: [-W / 2, W / 2], y: [legH, ct], soft: { left: true, right: true, front: true, back: true }, cooks: true }];

  // The front, cut as the layout's front line says.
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
    const toeRow = rows.find((w) => w.kind.startsWith("fixed panel") && w.kind.includes("recessed"));
    const sized = rows.filter((w) => w !== toeRow && s[w.name] != null);
    const free = rows.filter((w) => w !== toeRow && s[w.name] == null);
    const used = sized.reduce((a, w) => a + mm(s[w.name]), 0);
    let top;
    if (toeRow) {   // guess 13: what the sized rows leave is split evenly between the toe kick and a plain strip at the top
      const share = (by1 - by0 - used) / 2 - g;
      b.toe = { h: share, back: mm(G.toeBack) };
      toeRow.h = share;
      top = by1 - share;
    } else if (free.length) {   // a door with no size takes all that is left (guess 13)
      const m = Math.max(re1, g);
      free.forEach((w) => (w.h = (by1 - by0 - used - m - g * rows.length) / free.length));
      top = by1 - m;
    } else top = by0 + g + used + g * (rows.length - 1);   // all sized: the rest is the plain strip at the top
    b.panelTop = top;
    if (toeRow) lineAt(`${toeRow.name} top`, by0 + toeRow.h, b);
    let y = top;
    for (const w of rows) {
      if (w === toeRow) continue;
      const h = w.h ?? mm(s[w.name]);
      lineAt(`${w.name} top`, y, b); lineAt(`${w.name} bottom`, y - h, b);
      const left = b.x[0] + (b.soft.left ? Math.max(re1, g) : g), right = b.x[1] - (b.soft.right ? Math.max(re1, g) : g);
      const wEach = (right - left - g * (w.count - 1)) / w.count;
      for (let i = 0; i < w.count; i++) {
        const x0 = left + i * (wEach + g);
        panels.push({ name: w.name, kind: w.kind, x: [x0, x0 + wEach], y: [y - h, y], box: b });
      }
      y -= h + g;
    }
  }
  const ovenDoors = panels.filter((p) => p.name === "oven door");
  const winW = mm(s["oven window"] ?? 0);
  if (P.window) for (const p of ovenDoors) {
    const room = p.x[1] - p.x[0];
    p.window = { w: winW, h: (p.y[1] - p.y[0]) * G.windowShare, x: (p.x[0] + p.x[1]) / 2, y: (p.y[0] + p.y[1]) / 2 };
    if (winW > room) problems.push(`oven window ${s["oven window"].toFixed(0)} mm wide on a door ${(room * 1000).toFixed(0)} mm wide`);
  } else delete s["oven window"];

  // Burners (guess 16): equal cells in two rows, on the box that cooks.
  const cook = boxes.find((b) => b.cooks);
  const backBand = slab ? bgT : sideBySide ? mm(10) : mm(G.ventBand);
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
    const rb = roundedBox({ x: b.x, y: b.y, z: [zb, zf], r: reB, soft: b.soft, toe: b.toe, H, steps: roundSteps });
    body.push(...rb.shell);
    const holes = [];
    if (open) for (const p of ovenDoors.filter((p) => p.box === b)) {
      const h = { x: [p.x[0] + mm(G.cavityIn), p.x[1] - mm(G.cavityIn)], y: [p.y[0] + mm(G.cavityIn), p.y[1] - mm(G.cavityIn)], z: [zb + mm(G.cavityBack), zf] };
      holes.push([[h.x[0], h.y[0]], [h.x[1], h.y[0]], [h.x[1], h.y[1]], [h.x[0], h.y[1]]]);
      const uv = (a, c) => inRect(T.cavity, a, c);
      const nx = (x) => (x - h.x[0]) / (h.x[1] - h.x[0]), ny = (y) => (y - h.y[0]) / (h.y[1] - h.y[0]), nz = (z) => (z - h.z[0]) / (h.z[1] - h.z[0]);
      rect(cavity, h.x, h.y, (x, y) => [x, y, h.z[0], ...uv(nx(x), ny(y))], [0, 0, 1]);
      rect(cavity, h.x, h.z, (x, z) => [x, h.y[0], z, ...uv(nx(x), nz(z))], [0, 1, 0]);
      rect(cavity, h.x, h.z, (x, z) => [x, h.y[1], z, ...uv(nx(x), nz(z))], [0, -1, 0]);
      rect(cavity, h.z, h.y, (z, y) => [h.x[0], y, z, ...uv(nz(z), ny(y))], [1, 0, 0]);
      rect(cavity, h.z, h.y, (z, y) => [h.x[1], y, z, ...uv(nz(z), ny(y))], [-1, 0, 0]);
      for (let k = 1; k <= G.racks; k++) {   // guess 22
        const y = h.y[0] + ((h.y[1] - h.y[0]) * k) / (G.racks + 1), rack = [];
        rect(rack, [h.x[0], h.x[1]], [h.z[0], h.z[1] - mm(10)], (x, z) => [x, y, z, ...inRect(T.rack, nx(x), nz(z))], [0, 1, 0]);
        meshes.push([`rack ${meshes.filter((m) => m[0].startsWith("rack")).length + 1}`, rack, "mesh"]);
      }
    }
    const yFrom = b.toe ? b.y[0] + b.toe.h : b.y[0];
    face(body, [[rb.flatX[0], yFrom], [rb.flatX[1], yFrom], [rb.flatX[1], b.y[1] - reB], [rb.flatX[0], b.y[1] - reB]], holes, (x, y) => [x, y, zf, ...frontUV(x, y)], [0, 0, 1]);
    if (b.toe) rect(body, rb.flatX, [b.y[0], b.y[0] + b.toe.h], (x, y) => [x, y, zf - b.toe.back, ...frontUV(x, y)], [0, 0, 1]);

    // The top. A box that cooks gets a round well under each gas or coil burner (guess 17); a glass top lies flat over it.
    const wells = b.cooks && P.cooktop !== "glass" ? burners : [];
    // step guess: a well with more sides is cut just round the 12-sided one, its flats at the old corners, so the top's printed
    // spot loses no texel it had; its floor's print is spread to match.
    const wr = burnerSides === G.burnerSides ? bs / 2 : bs / 2 / Math.cos(Math.PI / burnerSides);
    const top = b.cooks ? cooktop : body;
    face(top, rb.capRing, wells.map((q) => ringPoints("y", 0, q.x, q.z, wr, burnerSides).map((p) => [p[0], p[2]])), (x, z) => [x, b.y[1], z, ...topUV(x, z)], [0, 1, 0]);
    for (const q of wells) {
      tube(top, "y", [b.y[1] - mm(G.well), b.y[1]], q.x, q.z, wr, burnerSides, T.pan, { caps: [false, false], inward: true });
      const floor = ringPoints("y", b.y[1] - mm(G.well), q.x, q.z, wr, burnerSides);
      for (let i = 1; i < floor.length - 1; i++) tri(top, ...[floor[0], floor[i], floor[i + 1]].map((p) => [...p, ...inRect(T.iron, 0.5 + (p[0] - q.x) / (2 * wr), 0.5 + (p[2] - q.z) / (2 * wr))]), [0, 1, 0]);
    }
  }
  meshes.push(["body", body, "steel"], ["cooktop", cooktop, "steel"]);
  if (cavity.length) meshes.push(["cavity", cavity, "steel"]);

  // The backguard: a second, thin box on the top. Its height is what the outside height leaves above the cooktop.
  const bgH = H - ct;
  if (slab) {
    if (bgH <= mm(1)) problems.push(`no height left for a backguard (height ${s.height}, cooktop ${s["cooktop height"]})`);
    else {
      const rg = round(W, bgT, bgH);
      const rb = roundedBox({ x: [-W / 2, W / 2], y: [ct, H], z: [zb, zb + bgT], r: rg, soft: { left: true, right: true, front: true, back: true }, H, steps: roundSteps });
      const uv = (x, y) => inRect(T.backguard, (x + W / 2) / W, (y - ct) / bgH);
      const soup = [...rb.shell];
      rect(soup, rb.flatX, [ct, H - rg], (x, y) => [x, y, zb + bgT, ...uv(x, y)], [0, 0, 1]);
      face(soup, rb.capRing, [], (x, z) => [x, H, z, ...inRect(T.shell, (x + W / 2) / W, 0.97)], [0, 1, 0]);   // not the top's spot: a glass top paints that black
      meshes.push(["backguard", soup, "steel"]);
    }
  }

  if (onLegs) {   // guess 15: four straight square legs, flush with the outside of the whole footprint
    const soup = [], w = mm(G.leg);
    for (const sx of [-1, 1]) for (const [z0, z1] of [[zb, zb + w], [zf - w, zf]]) {
      const x = sx < 0 ? [-W / 2, -W / 2 + w] : [W / 2 - w, W / 2];
      block(soup, x, [0, legH], [z0, z1], (side, px, py) => inRect(T.leg, 0.5, py / legH), ["top"]);
    }
    meshes.push(["legs", soup, "steel"]);
  }

  // Doors, drawers, handles and windows. An open oven door swings flat about its bottom edge (guess 24).
  const counts = {};
  const hinges = [];
  for (const p of panels) {
    const id = `${p.name} ${(counts[p.name] = (counts[p.name] || 0) + 1)}`;
    const hinge = open && p.name === "oven door" ? { y: p.y[0], z: zf, name: `${id} hinge` } : null;
    if (hinge) hinges.push(hinge);
    const soup = [];
    block(soup, p.x, p.y, [zf, zf + dt], (side, x, y) => (side === "front" ? doorUV(x, y) : side === "back" ? innerUV(x, y) : inRect(T.edge, 0.5, 0.5)));
    meshes.push([id, soup, "steel", hinge]);
    if (p.name !== "oven door") continue;   // guess 5: only the oven door gets a handle
    const k = counts[p.name], hy = p.y[1] - mm(G.barDown), mid = (p.x[0] + p.x[1]) / 2, len = (p.x[1] - p.x[0]) * G.barShare;
    const handle = [], zc = zf + dt + mm(G.handleOff + G.bar / 2);
    tube(handle, "x", [mid - len / 2, mid + len / 2], hy, zc, mm(G.bar / 2), barSides, T.chrome);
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

  // Burners (guess 17 and 18).
  const crushed = damage === "crushed from the side";
  burners.forEach((q, i) => {
    const n = i + 1;
    if (P.cooktop === "gas") {
      const ring = [], ro = bs * 0.25, y0 = ct - mm(G.well);
      tube(ring, "y", [y0, y0 + mm(18)], q.x, q.z, ro, burnerSides, T.iron, { caps: [false, false] });
      annulus(ring, y0 + mm(18), q.x, q.z, ro, ro * 0.5, burnerSides, T.pan);
      meshes.push([`burner ${n}`, ring, "steel"]);
      if (!crushed) {   // guess 25: a damaged dumped range has lost its grates
        const grate = [], h = bs / 2;
        rect(grate, [q.x - h, q.x + h], [q.z - h, q.z + h], (x, z) => [x, ct + mm(0.5), z, ...inRect(T.grate, (x - q.x) / bs + 0.5, (q.z - z) / bs + 0.5)], [0, 1, 0]);
        meshes.push([`grate ${n}`, grate, "mesh"]);
      }
    } else if (P.cooktop === "coil") {
      const pan = [], ro = bs / 2 - mm(1);
      tube(pan, "y", [ct - mm(20), ct], q.x, q.z, ro, burnerSides, T.pan, { caps: [false, false], inward: true });
      annulus(pan, ct - mm(20), q.x, q.z, ro, mm(8), burnerSides, T.pan);
      meshes.push([`drip pan ${n}`, pan, "steel"]);
      const coil = [];
      annulus(coil, ct + mm(0.5), q.x, q.z, bs * 0.42, bs * 0.1, burnerSides, T.coil);
      meshes.push([`burner ${n}`, coil, "steel"]);
    }
  });
  if (P.cooktop === "glass") {   // the rings are printed on the glass
    const soup = [], ax = rangeOfPoints(cooktop, 0), az = [zb + backBand, rangeOfPoints(cooktop, 2)[1]];
    rect(soup, ax, az, (x, z) => [x, ct + mm(0.8), z, ...inRect(T.glassTop, (x - ax[0]) / (ax[1] - ax[0]), (az[1] - z) / (az[1] - az[0]))], [0, 1, 0]);
    meshes.push(["glass top", soup, "glass"]);
    P.glassArea = { x: ax, z: az };
  }

  // Knobs (guess 9: one for each burner).
  const knobs = [];
  const nk = burners.length;
  if (P.knobs === "backguard" && slab) {
    const half = nk / 2, from = mm(100), to = W / 2 - mm(60), y = ct + bgH * 0.5;
    for (const side of [-1, 1]) for (let i = 0; i < half; i++) knobs.push({ x: side * (from + ((to - from) * (i + 0.5)) / half), y, z: zb + bgT });
    if (bgH < mm(G.knob)) problems.push(`the knobs (${G.knob} mm) don't fit a ${(bgH * 1000).toFixed(0)} mm backguard`);
  } else {
    const stripY = (cook.panelTop + cook.y[1] - reC) / 2, strip = cook.y[1] - reC - cook.panelTop;
    for (let i = 0; i < nk; i++) knobs.push({ x: cook.x[0] + ((cook.x[1] - cook.x[0]) * (i + 0.5)) / nk, y: stripY, z: zf });
    if (strip < mm(G.knob)) problems.push(`the knobs (${G.knob} mm) don't fit a ${(strip * 1000).toFixed(0)} mm strip`);
  }
  knobs.forEach((k, i) => {
    if (crushed && i % 2 === 0) return;   // guess 25: and every other knob
    const soup = [];
    tube(soup, "z", [k.z, k.z + mm(G.knobOut)], k.x, k.y, mm(G.knob / 2), knobSides, T.knob, { caps: [false, true] });
    meshes.push([`knob ${i + 1}`, soup, "steel"]);
  });

  // ---------- Damage: crushed from the side (guess 25) ----------
  if (crushed) {
    const dent = (p) => {
      if (p[0] <= 0) return p;
      const across = (p[0] / (W / 2)) ** 1.5, up = Math.max(0, 1 - ((p[1] - 0.55 * H) / (0.5 * H)) ** 2), deep = Math.max(0.3, 1 - ((p[2] - 0.05 * D) / (0.75 * D)) ** 2);
      return [p[0] - 0.2 * W * across * up * deep, p[1] - 0.04 * H * across * (p[1] / H) ** 3, p[2], p[3], p[4]];
    };
    for (const m of meshes) m[1] = subdivide(m[1], G.crushMax).map((t) => t.map(dent));
  }

  // ---------- Texture and materials (guess 27) ----------
  const texSize = spec.shared.classTable[cls].texture;
  const info = { s, W, H, D, ct, g, boxes, panels, slab, bgH, P, burners, bs, zb, zf, backBand, onLegs, legH };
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
    if (!h) { h = Object.assign(new THREE.Group(), { name: hinge.name }); h.position.set(0, hinge.y, hinge.z); h.rotation.x = Math.PI / 2; hingeGroups.set(hinge.name, h); group.add(h); }
    h.add(meshOf(name, soup.map((t) => t.map((p) => [p[0], p[1] - hinge.y, p[2] - hinge.z, p[3], p[4]])), mats[mat]));
  }

  const material = [].concat(r.material)[0];
  return { group, canvas, texSize, material, sizes: s, named, problems, choices: { cooktop: P.cooktop, burners: P.burners, burnerSize: +(bs * 1000).toFixed(1), knobs: P.knobs, backguard: P.backguard, window: P.window, clock: P.clock },
    frontUV: frontUV(0, ct - Math.max(reC, mm(10)) - mm(5)), frontMesh: "body", sideBySide };
}

function rangeOfPoints(soup, axis) { const v = soup.flatMap((t) => t.map((p) => p[axis])); return [Math.min(...v), Math.max(...v)]; }

// guess 28: tints are placeholders: white enamel, black knobs and grates, chrome trim. Brand letters 25 mm tall.
function paint(ctx, n, { s, W, H, D, ct, g, boxes, panels, slab, bgH, P, burners, bs, zb, backBand }) {
  const tint = { body: "#e6e3d8", side: "#d9d6ca", cooktop: "#e2dfd4", trim: "#b9bdc2", knobs: "#1d1c1b", iron: "#2c2a28", gap: "#23211e" };
  const R = (rc, color, a = 0, b = 0, c = 1, d = 1) => { const [u0, v0] = inRect(rc, a, b), [u1, v1] = inRect(rc, c, d); ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  // a rectangle given in metres on a rect that maps [x0, x0 + w] by [y0, y0 + h]
  const M = (rc, x0, w, y0, h, color, x, y, dx, dy) => R(rc, color, (x - x0) / w, (y - y0) / h, (x + dx - x0) / w, (y + dy - y0) / h);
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
  R(T.shell, tint.side);
  R(T.front, tint.body); R(T.door, tint.body);
  for (const b of boxes) if (b.toe) front("#77746b", b.x[0], 0, b.x[1] - b.x[0], b.toe.h);
  for (const p of panels) front(tint.gap, p.x[0] - g, p.y[0] - g, p.x[1] - p.x[0] + 2 * g, p.y[1] - p.y[0] + 2 * g);
  R(T.inner, "#8a877d");
  for (const p of panels) if (p.window) {
    const w = p.window, x = w.x - w.w / 2, y = w.y - w.h / 2, rim = 0.014;
    door(tint.trim, x - rim, y - rim, w.w + 2 * rim, w.h + 2 * rim);
    door("#3a3a3d", x, y, w.w, w.h);                                   // a texture of the inside, under the glass
    for (const f of [0.35, 0.65]) door("#8b8d90", x, y + w.h * f, w.w, 0.008);
    inner(tint.trim, x - rim, y - rim, w.w + 2 * rim, w.h + 2 * rim);
    inner("#26282c", x, y, w.w, w.h);
  }
  const badgeDoor = !slab && panels.find((p) => p.name === "oven door");
  if (badgeDoor) letters(T.door, -W / 2, W, 0, H, (badgeDoor.x[0] + badgeDoor.x[1]) / 2, badgeDoor.y[1] - 0.115, 25, "#5b5d62");

  // the top: planar, v up toward the back
  R(T.top, P.cooktop === "glass" ? "#15161a" : tint.cooktop);
  const top = (color, x, z, dx, dz) => R(T.top, color, (x + W / 2) / W, (D / 2 - z - dz) / D, (x + dx + W / 2) / W, (D / 2 - z) / D);
  if (!slab) {   // guess 20: the vent, printed at the back of the oven's own top
    const oven = boxes.find((b) => !b.cooks) || boxes[0], w = Math.min(0.3, (oven.x[1] - oven.x[0]) * 0.6);
    top("#201f1d", (oven.x[0] + oven.x[1]) / 2 - w / 2, zb + 0.02, w, 0.018);
  }

  if (slab && bgH > 0) {
    const bg = (color, x, y, dx, dy) => M(T.backguard, -W / 2, W, ct, bgH, color, x, y, dx, dy);
    R(T.backguard, tint.body);
    bg("#201f1d", -0.15, ct + Math.min(0.012, bgH * 0.1), 0.3, Math.min(0.016, bgH * 0.15));   // guess 20: the vent
    const cy = ct + bgH * 0.5;
    if (P.clock) {   // guess 12: a printed face and two hands
      const disc = (rad, color) => { const [u, v] = inRect(T.backguard, 0.5, (cy - ct) / bgH); ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(u * n, v * n, (rad / W) * (T.backguard[2] - T.backguard[0]) * n, (rad / bgH) * (T.backguard[3] - T.backguard[1]) * n, 0, 0, 7); ctx.fill(); };
      disc(G.clock / 2000, tint.knobs); disc(G.clock / 2000 - 0.007, "#f4f1e6");
      bg(tint.knobs, -0.003, cy, 0.006, 0.03); bg(tint.knobs, -0.022, cy - 0.003, 0.022, 0.006);
    }
    if (bgH > 0.17) letters(T.backguard, -W / 2, W, ct, bgH, 0, ct + bgH * 0.82, 25, "#5b5d62");
    else letters(T.backguard, -W / 2, W, ct, bgH, 0, cy + 0.01, 25, "#5b5d62");
  }

  R(T.cavity, "#2d2f36"); R(T.cavity, "#3c3f47", 0.05, 0.05, 0.95, 0.95);
  R(T.knob, tint.knobs); R(T.chrome, tint.trim); R(T.iron, tint.iron); R(T.pan, "#9a9c9b"); R(T.leg, "#c9c6bb"); R(T.edge, "#55524b");   // guess 3: dark door edges, or the printed seam hides behind the door below R(T.broken, "#6a6258");
  R(T.window, "#0d1216");

  const circle = (rc, a, b, ra, rb, color, width) => { const [u, v] = inRect(rc, a, b); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.ellipse(u * n, v * n, ra * (rc[2] - rc[0]) * n, rb * (rc[3] - rc[1]) * n, 0, 0, 7); ctx.stroke(); };
  R(T.coil, "#2a2828");
  for (const k of [0.47, 0.36, 0.25]) circle(T.coil, 0.5, 0.5, k, k, "#77736e", 3);   // a coil's turns would be a normal map
  R(T.glassTop, "#121317");
  if (P.glassArea) {
    const { x, z } = P.glassArea;
    for (const q of burners) circle(T.glassTop, (q.x - x[0]) / (x[1] - x[0]), (z[1] - q.z) / (z[1] - z[0]), (bs * 0.42) / (x[1] - x[0]), (bs * 0.42) / (z[1] - z[0]), "#c9c5bd", 3);
  }

  // see-through panels: nothing but bars (guess 19 and 22)
  const bars = (rc, list) => { const [u0, v0] = inRect(rc, 0, 0), [u1, v1] = inRect(rc, 1, 1); ctx.clearRect(u0 * n - 1, v0 * n - 1, (u1 - u0) * n + 2, (v1 - v0) * n + 2); for (const [a, b, c, d] of list) R(rc, tint.iron, a, b, c, d); };
  const t = 14 / (bs * 1000);   // 14 mm bars
  bars(T.grate, [[0, 0, 1, t], [0, 1 - t, 1, 1], [0, 0, t, 1], [1 - t, 0, 1, 1], [0, 0.5 - t / 2, 0.38, 0.5 + t / 2], [0.62, 0.5 - t / 2, 1, 0.5 + t / 2], [0.5 - t / 2, 0, 0.5 + t / 2, 0.38], [0.5 - t / 2, 0.62, 0.5 + t / 2, 1]]);
  bars(T.rack, [[0, 0, 1, 0.05], [0, 0.95, 1, 1], [0, 0, 0.03, 1], [0.97, 0, 1, 1], ...[1, 2, 3, 4, 5, 6, 7].map((i) => [i / 8 - 0.01, 0, i / 8 + 0.01, 1])]);
  R(T.rack, "#b9bdc2", 0, 0.48, 1, 0.52);
}

// ---------- Measuring, from the mesh alone ----------

// The outline is measured with every door shut, so open doors are swung back first.
export function measure(model) {
  const { group, sideBySide } = model;
  const swung = group.children.filter((c) => c.name.endsWith("hinge"));
  const was = swung.map((h) => h.rotation.x);
  swung.forEach((h) => (h.rotation.x = 0));
  const all = box(group), out = {};
  const of = (name) => { const m = group.getObjectByName(name); return m ? box(m) : null; };
  const set = (name, value, part) => (out[name] = { value: value * 1000, part });
  set("width", all.max.x - all.min.x); set("height", all.max.y); set("depth", all.max.z - all.min.z);
  const top = of("cooktop");
  set("cooktop height", top.max.y, "cooktop");
  // the edge round: how far the flat of the top stops short of the outside, at the right-hand side
  const bodyRight = Math.max(...points(group, (o) => o.name === "body").map((p) => p.x));
  set("edge round", bodyRight - Math.max(...points(group, (o) => o.name === "cooktop").map((p) => p.x)), "body");
  for (const [size, mesh, axis] of [["oven door", "oven door 1", "y"], ["drawer", "drawer 1", "y"], ["oven window", "door window 1", "x"]]) {
    const b = of(mesh);
    if (b) set(size, b.max[axis] - b.min[axis], mesh);
  }
  const legs = of("legs");
  if (legs) set("leg height", legs.max.y, "legs");
  swung.forEach((h, i) => (h.rotation.x = was[i]));
  group.updateMatrixWorld(true);
  return out;
}

// ---------- The ranges ----------

export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks);
  const problems = [];
  const bgH = s.height - s["cooktop height"], r = s["edge round"];
  if (bgH <= 0) problems.push(`the cooktop (${s["cooktop height"]}) is higher than the range (${s.height}): no backguard`);
  else if (bgH < G.clock) problems.push(`the backguard is ${bgH.toFixed(0)} mm tall, too low for the ${G.clock} mm clock the tall backguard needs`);
  if (2 * r > G.backguard) problems.push(`an edge round of ${r} mm can't go round a ${G.backguard} mm thick backguard (thickness guessed)`);
  const doorW = s.width - 2 * Math.max(r, G.gap);
  if (s["oven window"] > doorW) problems.push(`the window (${s["oven window"].toFixed(0)}) is wider than the door (${doorW.toFixed(0)})`);
  const bodyD = s.depth - G.door - G.handleOff - G.bar;
  const bs = Math.min(G.burnerMax, 0.85 * Math.min((s.width - 2 * r) / 2, (bodyD - G.backguard - r - 5) / 2));
  if (bs < 120) problems.push(`burners come out ${bs.toFixed(0)} mm, under 120`);
  const strip = (s["cooktop height"] - s["oven door"] - s.drawer) / 2;
  if (strip - G.gap < r) problems.push(`the edge round (${r}) is bigger than the top strip (${strip.toFixed(0)})`);
  return problems;
}

// Named parts, by the layout's front line and the part phrases; repeats numbered from the front left. A burner's grate is part of
// the burner (the phrase: "burners ... with their grates"); a door's hinge part of the door; the oven inside part of the body.
const PART_OF = (n) => {
  let m;
  if ((m = /^oven door (\d+)(?: hinge)?$/.exec(n))) return ["oven door", m[1]];
  if ((m = /^broiler door (\d+)$/.exec(n))) return ["broiler door", m[1]];
  if ((m = /^(handle|door window|drawer|knob) (\d+)$/.exec(n))) return [m[1], m[2]];
  if ((m = /^(?:burner|grate) (\d+)$/.exec(n))) return ["burner", m[1]];
  if ((m = /^drip pan (\d+)$/.exec(n))) return ["burner", m[1]];   // "burners … with their grates or drip pans"
  if ((m = /^rack (\d+)$/.exec(n))) return ["oven rack", m[1]];
  if (n === "glass top") return "cooktop";   // a piece the cooktop pick makes: named by the pick
  if (n === "cavity") return "body";
  return n;
};

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
